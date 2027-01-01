"""Paints the ink pictures. Every shape here is drawn from scratch; the bleeding, blooms and grain are computed.
   python3 ink.py OUT [name ...]   needs numpy, scipy, pillow"""
import sys,numpy as np
from scipy import ndimage as ni
from PIL import Image
N=900; Y,X=np.mgrid[0:N,0:N].astype(np.float32); S=N/120.0; OFF=10  # drawing units: 0..100 inside a 120 box
G=ni.gaussian_filter
def rng(k): return np.random.default_rng(k)
def noise(r,s):
    n=max(4,int(N/s)+3); a=r.standard_normal((n,n)).astype(np.float32); z=ni.zoom(a,N/(n-1)*1.02,order=3)[:N,:N]
    return (z-z.mean())/z.std()
def fbm(r,s,o=4): return sum(noise(r,max(s/2**i,1.6))/2**i for i in range(o))/1.33
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
U=(X/S-OFF); V=(Y/S-OFF)
def curve(p,n=60):
    p=np.array(p,float)
    if len(p)==2: t=np.linspace(0,1,n)[:,None]; return p[0]+(p[1]-p[0])*t
    q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); out=[]
    for i in range(1,len(q)-2):
        t=np.linspace(0,1,n//(len(p)-1)+2)[:,None]; a,b,c,d=q[i-1],q[i],q[i+1],q[i+2]
        out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t**3))
    return np.vstack(out)
def stroke(p,w,power=1,want=False):
    """signed distance (units) to a brush line whose width runs along w"""
    c=curve(p,260 if want else 60); k=np.linspace(0,1,len(c)); ww=np.interp(k**power,np.linspace(0,1,len(w)),w)/2
    best=np.full((N,N),1e9,np.float32); par=np.zeros((N,N),np.float32)
    for (x,y),r,t in zip(c,ww,k):
        d=np.hypot(U-x,V-y)-r; m=d<best; best[m]=d[m]; par[m]=t
    return (best,par) if want else best
dot=lambda x,y,r,ry=None:(np.hypot((U-x),(V-y)*(r/(ry or r)))-r).astype(np.float32)
def union(*a):
    m=a[0]
    for b in a[1:]:
        h=np.clip(.5+.5*(b-m)/2.2,0,1); m=b*(1-h)+m*h-2.2*h*(1-h)   # shapes melt into each other
    return m
near=lambda x,y,r: np.exp(-((U-x)**2+(V-y)**2)/(r*r))

def paint(seed,sd,wet,pale=None,cut=None,eye=None,line=None,halo=1.,spl=26,drip=(),under=None,rough=1.,wash=1.,core=1.,fade=0):
    """sd: signed distance of the figure. wet: [(x,y,r)] where the paper was soaked. pale: [(x,y,r,amount)] thin ink."""
    r=rng(seed)
    # the hand is never exact: shake the outline at three sizes
    sh=(fbm(r,90)*1.0+fbm(r,26,3)*.55+noise(r,7)*.22+noise(r,3)*.12)*rough
    sd=sd+sh; inside=sd<0
    d,idx=ni.distance_transform_edt(~inside,return_indices=True); d=(d/S).astype(np.float32)
    W=np.clip(sum(a*near(x,y,q) for x,y,q,a in [(*w,1)[:4] if len(w)==3 else w for w in wet]),0,1.25) if wet else np.zeros_like(U)
    # feathering: each point of the edge throws its own hair of ink straight out
    hair=np.clip(.55+.42*noise(r,2.6)+.5*noise(r,9)+.35*noise(r,30),0.05,2.2)
    # ink wanders as it runs, so the hairs bend the further they get from the edge
    k=np.clip(d/5,0,1)*S*2.6; wy=np.clip(Y+k*fbm(r,34,3),0,N-1).astype(int); wx=np.clip(X+k*fbm(r,34,3),0,N-1).astype(int); iy,ix=idx[0][wy,wx],idx[1][wy,wx]
    L=G(hair[iy,ix],1.3)*(.35+7.5*W[iy,ix]**1.4)
    out=np.exp(-(d/np.maximum(L,.12))**1.25)*np.where(d>0,1,0)*(.96-.45*W[iy,ix])
    out=np.maximum(out,np.where(d>0,1,0)*.46*np.clip(W,0,1)**1.2*np.exp(-(d/10.5)**1.4)*(1+.3*fbm(r,50,4)))
    di=(ni.distance_transform_edt(inside)/S).astype(np.float32)
    big=fbm(r,230,3); mid=fbm(r,70,4)
    body=core*(.94+.05*big+.05*mid)
    thin=np.clip(1-W*(.52+.20*mid+.15*big),.16,1)           # soaked ink goes grey
    body=body*thin
    if pale:
        for x,y,q,a in pale: body=body*(1-a*near(x,y,q)*np.clip(1+.5*mid,.3,1.5))
    # blooms: water dropped back in pushes pigment to a cauliflower rim
    for _ in range(5):
        k=r.integers(0,max(1,inside.sum())); yy,xx=np.argwhere(inside)[k]; q=r.uniform(4,11)*S; dd=np.hypot((X-xx)*r.uniform(.7,1.3),Y-yy)*(1+.34*fbm(r,75,5)); a=r.uniform(.08,.34)
        body=body*(1-a*(1-sm(q*.6,q,dd)))+.22*a*np.exp(-((dd-q)/(S*.45))**2)
    rim=np.exp(-(di/.55)**1.2)*(1-np.clip(W*1.5,0,1)); body=body+rim*.16*(body<.8)
    if cut is not None: body=body*(1-np.clip(cut,0,1))
    D=np.where(inside,body,out*np.clip(body_edge(body,idx),0,1))
    D=G(D,.7)
    # a second, paler wash behind, kept off the figure by a dry gap
    if halo:
        z=fbm(r,190,5)+1.5*np.clip(sum(near(x,y,q*1.5) for x,y,q,*_ in wet),0,1.2)-.07*d-.62; gap=sm(.5,1.5,d+.55*noise(r,12)+.3*noise(r,4))
        h=sm(-.02,.9,z)*gap*.30*halo*(1+.25*mid); edge=np.exp(-((z-.05)/.06)**2)*gap*.07*halo; D=np.maximum(D,np.clip(h+edge,0,.5)*wash*(1-sm(20,34,d)))
    if under is not None: D=np.maximum(D,under)
    # splatter and runs
    for _ in range(spl):
        a=r.uniform(0,2*np.pi); c=np.array([50,52])+np.array([np.cos(a),np.sin(a)])*r.uniform(30,56); q=r.exponential(.42)+.16
        if q>2: continue
        e=np.hypot(X/S-OFF-c[0],(Y/S-OFF-c[1])*r.uniform(.8,1.2))+.18*noise(r,5)*q; D=np.maximum(D,(1-sm(q*.86,q*1.06,e))*r.uniform(.35,.95))
    for x,y,l,w in drip:
        p=curve([(x,y),(x+r.uniform(-.5,.5),y+l*.5),(x+r.uniform(-.8,.8),y+l)]); m=stroke(p[::6],[w*1.3,w*.55,w*.5,w*1.25])+.16*noise(r,8); D=np.maximum(D,(1-sm(-.1,.25,m))*.72*(.9+.2*mid))
    if line:
        for p,w,t in line: D=np.maximum(D,(1-sm(-.12,.16,stroke(p,w)+.06*noise(r,6)))*t)
    # paper: cold-pressed grain shows where ink is thin
    grain=G(r.standard_normal((N,N)),1.3); grain/=grain.std(); mot=noise(r,5)
    D=np.clip(D*(1+(.10*grain+.07*mot)*(1-np.clip(D,0,1))*1.6),0,1)
    if eye:
        for x,y,q,a in eye: D=D*(1-a*(1-sm(q*.75,q*1.15,np.hypot(U-x,V-y)+.05*noise(r,4))))
    edge=sm(0,9,np.minimum.reduce([X/S,Y/S,120-X/S,120-Y/S])+1.5*noise(r,40)*.6); D*=edge
    if fade: D=D*(1-sm(72,101,V+6*fbm(r,90,4)))
    # time the ink takes to arrive, for the spreading animation
    seeds=[(x,y) for x,y,*_ in (wet or [(50,50,1)])][:2]+[(50,50)]
    T=np.minimum.reduce([np.hypot(U-x,V-y) for x,y in seeds])/46*(1+.22*fbm(r,60,4))+.05*noise(r,10); T=np.clip(T,0,None); T/=np.percentile(T[D>.05],99.5)
    return np.clip(D,0,1),np.clip(T,0,1),big
def fold(cx,cy,deg,scale):
    """fold the paper along an upright line through (cx,cy) after turning it: both halves then print the same side"""
    global U,V
    x=np.abs(X/S-60)/scale; y=(Y/S-60)/scale; a=np.deg2rad(deg); U=(cx+x*np.cos(a)-y*np.sin(a)).astype(np.float32); V=(cy+x*np.sin(a)+y*np.cos(a)).astype(np.float32)
def unfold():
    global U,V
    U=(X/S-OFF); V=(Y/S-OFF)
def mirror(z): z=z.copy(); h=N//2; z[:,:h]=z[:,N-h:][:,::-1]; return z
def body_edge(body,idx): iy,ix=idx; return G(body,3)[iy,ix]+.12
def turn(deg,cx=50,cy=50):
    a=np.deg2rad(deg); c,z=np.cos(a),np.sin(a); return lambda x,y:(cx+(x-cx)*c-(y-cy)*z,cy+(x-cx)*z+(y-cy)*c)
def color(D,tint,warm=.5):
    """thick ink is black; thin ink splits into a cool grey and a little brown"""
    k=D[...,None]; cool=np.array([74,86,104]); brown=np.array([112,98,88]); blk=np.array([20,18,20]); m=np.clip(.35+.35*tint+ (warm-.5),0,1)[...,None]
    c=(cool*(1-m)+brown*m)*(1-sm(.25,.85,k))+blk*sm(.25,.85,k); a=np.clip(D*1.02,0,1)**.92
    return np.dstack([np.broadcast_to(c,(N,N,3)),a*255]).clip(0,255).astype(np.uint8)

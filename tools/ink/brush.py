"""As few strokes as possible: one brush line around one quiet wash, and a tiny face. Everything else is left to the paper."""
import numpy as np, ink
from ink import *
from PIL import ImageDraw
def noise(r,s):
    n=max(4,int(N/s)+3); a=Image.fromarray(r.standard_normal((n,n)).astype(np.float32)); q=N/(n-1); z=np.asarray(a.resize((N,N),Image.BICUBIC,box=(.5,.5,.5+N/q*.97,.5+N/q*.97))); return (z-z.mean())/z.std()
def fbm(r,s,o=4): return sum(noise(r,max(s/2**i,1.6))/2**i for i in range(o))/1.33
INK=(44,42,45); SOOT=(86,84,90); GREY=(150,152,158); EARTH=(176,142,112); WARM=(216,200,178); MOSS=(154,160,126); BLUSH=(226,172,158); CLAY=(196,128,106); STRAW=(214,178,110)
def loop(p,n=40):                                                  # a closed line through a handful of points
    p=np.array(p,float); m=len(p); t=np.linspace(0,1,n,endpoint=False)[:,None]; o=[]
    for i in range(m): a,b,c,d=p[i-1],p[i],p[(i+1)%m],p[(i+2)%m]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t**3))
    return np.vstack(o)
def oval(x,y,a,b=None,ang=0,n=90): t=np.linspace(0,2*np.pi,n,endpoint=False)-np.pi/2; q=np.deg2rad(ang); u,v=a*np.cos(t),(b or a)*np.sin(t); return np.stack([x+u*np.cos(q)-v*np.sin(q),y+u*np.sin(q)+v*np.cos(q)],1)
def inside(c,dx=0,dy=0):
    im=Image.new('L',(N,N)); ImageDraw.Draw(im).polygon([((x+dx+OFF)*S,(y+dy+OFF)*S) for x,y in c],fill=255); m=np.asarray(im)>0
    return ((ni.distance_transform_edt(~m)-ni.distance_transform_edt(m))/S).astype(np.float32)
class Sheet:
    def __init__(s,seed,full): s.r=rng(seed); s.T=np.ones((N,N,3),np.float32); s.fig=None; s.full=full
    def add(s,D,rgb): s.T=s.T*np.exp(-np.clip(D,0,None)[...,None]*-np.log(np.clip(np.array(rgb,np.float32),6,250)/255))
    def paper(s,sd): m=(1-sm(-.3,.1,sd))[...,None]; s.T=s.T*(1-m)+m; s.fig=sd if s.fig is None else np.minimum(s.fig,sd)
    def wash(s,sd,rgb,d=.8,shade=.4,side=-1,soft=.28,clip=None):
        """one tone laid once, and one darker pass down the side away from the light"""
        r=s.r; z=sd+.35*fbm(r,70,3)+.1*noise(r,7); m=1-sm(-.3,.25,z); ys,xs=np.nonzero(z<0); x0,x1=U[0,xs.min()],U[0,xs.max()]; u=(U-x0)/max(x1-x0,1)*2-1
        e=ni.distance_transform_edt(z<0)/S; b=.72+.10*fbm(r,300,2)+.16*np.exp(-e/.5); cut=u*-side+.13*fbm(r,260,2)+.035*fbm(r,60,3)-.16*(V-55)/45; b=b+shade*(1-sm(-.44-soft*.5,-.44+soft*.5,cut))+shade*.28*np.exp(-((cut+.44-soft*.1)/.035)**2)*(shade>0)
        if clip is not None: m=m*(1-sm(-.3,.2,clip))
        g=G(r.standard_normal((N,N)),1.1); g/=g.std(); s.add(G(m,.7)*np.clip(b,.15,2)*(1+.035*g)*d,rgb)
    def stroke(s,c,w,rgb=INK,d=1.9,dry=.0,always=False,clip=None):
        """a loaded brush: w is its width from the first touch to the lift"""
        if not (s.full or always): return
        c=np.asarray(c,float); c=c if len(c)>24 else curve([tuple(p) for p in c],70); Q=3; k=np.linspace(0,1,len(c)); J=min(.16,.012*np.hypot(*np.diff(c,axis=0).T).sum()); ww=np.interp(k,np.linspace(0,1,len(w)),w)*(1+.055*np.interp(k,np.linspace(0,1,13),s.r.normal(0,1,13))); j=np.interp(k,np.linspace(0,1,9),s.r.normal(0,J,9)); c=(c+np.stack([j,-j],1)+OFF)*S*Q; ww=np.maximum(ww,.12)*S*Q/2
        im=Image.new('L',(N*Q,N*Q)); dr=ImageDraw.Draw(im)
        for (x,y),q in zip(c,ww): dr.ellipse((x-q,y-q,x+q,y+q),fill=255)
        for a,b,q in zip(c[:-1],c[1:],ww): dr.line((*a,*b),fill=255,width=max(1,int(round(q*2))))
        m=np.asarray(im.resize((N,N),Image.LANCZOS)).astype(np.float32)/255; m=m if clip is None else m*(1-sm(-.3,.2,clip)); s.add(m*d*np.clip(1+.10*fbm(s.r,26,3)-dry*sm(.5,1.1,fbm(s.r,16,3)),.3,1.3),rgb)
    def around(s,c,start=0.,gap=.03,w=(.5,1.5,1.9,1.3,1.7,2.1,1.2,.4)): n=len(c); i=int(start*n); c=np.roll(c,-i,0); s.stroke(c[:int(n*(1-gap))],w)
    def dab(s,x,y,a,b=None,rgb=INK,d=2.6,ang=0,always=False):
        if s.full or always: q=np.deg2rad(ang); u=(U-x)*np.cos(q)+(V-y)*np.sin(q); v=-(U-x)*np.sin(q)+(V-y)*np.cos(q); b=b or a; z=(np.hypot(u/a,v/b)-1)*min(a,b)+.05*noise(s.r,14); s.add((1-sm(-.16,.2,z))*d,rgb)
    def dots(s,x1,x2,y,q=2.): [s.dab(x,y,q,q*1.1) for x in (x1,x2)]
    def eyes(s,x1,x2,y,q=4.2,look=.9,p=1.75):
        if s.full:
            for x in (x1,x2): z=np.hypot(U-x,V-y)-q+.05*noise(s.r,20); m=(1-sm(-.15,.2,z))[...,None]; s.T=s.T*(1-m)+m; s.dab(x+look,y+.2,p,p*1.08)
    def shadow(s,x0,x1,y): s.stroke([(x0,y),((x0+x1)/2,y+.5),(x1,y)],[.6,1.9,1.5,.3],GREY,.42,.5,True)
    def out(s,path,px=640):
        C=np.clip(s.T,0,1); ai=1-C.min(-1,keepdims=True); ci=np.where(ai>1e-3,(C-(1-ai))/np.maximum(ai,1e-3),0); aw=(1-sm(-.7,.0,s.fig))[...,None]*.97; a=aw+(1-aw)*ai; c=(aw*C+(1-aw)*ai*ci)/np.maximum(a,1e-3)
        im=Image.fromarray((np.dstack([c,a])*255).clip(0,255).astype(np.uint8)).resize((px,px),Image.LANCZOS); im.save(path+'.webp',quality=84,alpha_quality=80,method=6); im.save(path+'.png')

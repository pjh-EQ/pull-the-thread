"""Nine figures. Each one is a body, a wash, a face and the single mark that tells you who it is."""
import sys
from brush import *
def sheep(s):
    a=np.linspace(0,2*np.pi,540,endpoint=False)+.2; n=9; q=.88+.15*np.abs(np.sin(n*a/2))**.8; c=np.stack([50+39*q*np.cos(a),52+32*q*np.sin(a)],1); s.shadow(26,82,92)
    for x in (41,61): s.stroke([(x,78),(x,91)],[3.4,3.2],SOOT,1.5,always=True)
    sd=inside(c); s.paper(sd); s.wash(sd,WARM,.42,.7); s.around(c,.8,.03,(.5,1.5,1.8,1.4,1.7,1.9,1.3,.4))
    f=oval(43,48,9.5,12.5)
    for k in (1,-1): s.stroke([(43+k*8,42),(43+k*14,42.5),(43+k*18,47)],[2.6,5.4,2.2],SOOT,1.35,always=True)
    f=inside(f); s.paper(f); s.wash(f,SOOT,1.35,0); s.eyes(38.7,47.3,47,2.6,.5,1.3)
def monkey(s):
    s.shadow(24,84,92); s.stroke([(70,87),(82,88),(91,83),(94,74),(90,66),(84,66),(83,71)],[3.6,3.4,3.1,2.9,2.6,2.3,1.6],EARTH,1.5,always=True)
    for x in (21.5,74.5): o=oval(x,37,6.2,6.8); e=inside(o); s.paper(e); s.wash(e,BLUSH,.75,0); s.stroke(o,[1.1,1.6,1.2])
    c=loop([(48,10),(68,19),(74,42),(79,70),(70,90),(48,92),(26,90),(17,70),(22,42),(28,19)]); sd=inside(c); s.paper(sd); s.wash(sd,EARTH,1.05,.5)
    f=inside(loop([(48,27),(58,23),(67,32),(63,45),(48,50),(33,45),(29,32),(38,23)])); s.paper(f); s.wash(f,BLUSH,.42,0); s.around(c,.04)
    s.dots(39.5,56.5,34.5); s.stroke([(43.5,42),(48,43.6),(52.5,42)],[.5,1.1,.5])
def pigeon(s):
    s.shadow(28,78,93)
    for x in (45,56): s.stroke([(x,78),(x,91),(x-5,92)],[1.5,1.5,.9],CLAY,1.7,always=True)
    c=loop([(38,14),(51,22),(56,38),(72,54),(96,70),(76,76),(54,83),(32,76),(22,56),(25,36),(25,22)]); sd=inside(c); s.paper(sd); s.wash(sd,GREY,1.15,.55)
    s.stroke([(24.4,29.6),(20,30.8),(15,33)],[5,3.4,.5],SOOT,1.5,always=True); s.around(c,.36)
    s.stroke([(50,50),(58,64),(84,69)],[.6,1.7,.5]); s.eyes(34.5,34.5,26.5,3.5,-.6,1.6)
def frog(s):
    s.shadow(18,86,91)
    c=loop([(30,24),(41,31),(50,33),(59,31),(70,24),(81,33),(84,50),(91,72),(80,89),(50,91),(20,89),(9,72),(16,50),(19,33)]); sd=inside(c); s.paper(sd); s.wash(sd,MOSS,1.1,.5); s.around(c,.54)
    s.eyes(31,69,36,5,1.1,2.1); s.stroke([(30,55),(50,60.5),(70,55)],[.5,1.5,.5])
    for k in (1,-1): s.stroke([(50+k*12,90),(50+k*15,79),(50+k*24,77)],[1.5,1.2,.4])
def rat(s):
    s.shadow(22,82,92); s.stroke([(70,89),(82,90.5),(92,87),(96.5,78),(94,69),(89,64)],[2.3,2.1,1.9,1.6,1.2,.5],BLUSH,1.9,always=True)
    for x,y in ((27,24),(69,24)): e=oval(x,y,12.2); q=inside(e); s.paper(q); s.wash(q,BLUSH,.7,0); s.stroke(e,[1.2,1.8,1.3])
    c=loop([(48,20),(64,30),(71,52),(74,74),(66,90),(48,92),(30,90),(22,74),(25,52),(32,30)]); sd=inside(c); s.paper(sd); s.wash(sd,GREY,1.05,.5); s.around(c,.04)
    s.dots(39,57,44); s.dab(48,51,2.4,1.8,CLAY,2.)
    for k in (1,-1): s.stroke([(48+k*13,52),(48+k*29,50)],[1,.3]); s.stroke([(48+k*13,55.5),(48+k*28,58.5)],[1,.3])
def panda(s):
    s.shadow(16,84,92)
    for x,a in ((25,-35),(69,35)): s.dab(x,19,8.4,7.4,INK,1.5,a,True)
    c=loop([(47,13),(66,20),(74,38),(78,68),(70,89),(47,92),(24,89),(16,68),(20,38),(28,20)]); sd=inside(c); s.paper(sd); s.wash(sd,WARM,.34,.8); s.around(c,.04)
    s.dab(35.5,38,5,6.4,INK,1.5,28,True); s.dab(58.5,38,5,6.4,INK,1.5,-28,True)
    if s.full:
        for x in (36.6,57.4): m=(1-sm(-.15,.2,np.hypot(U-x,V-37.4)-1.5))[...,None]; s.T=s.T*(1-m)+m
    s.dab(47,46.5,2.8,1.9)
    for k in (1,-1): s.stroke([(47+k*33,54),(47+k*27,64),(47+k*20,69.5),(47+k*11,71)],[10,10.5,9.4,6.4],INK,1.5,always=True,clip=sd-.6)
    s.stroke([(88,92),(90,66),(87,40)],[2.4,2.1,1.5],MOSS,1.9,always=True)
    for p in ([(89,55),(95,48),(103,46)],[(88,43),(82,37),(77.5,28)]): s.stroke(p,[.5,3.6,5,3,.3],MOSS,1.9,always=True)
def zebra(s):
    s.shadow(20,80,92); s.stroke([(74,77),(83,74),(90,78),(92,88)],[1.5,1.5,1.7,4.4],INK,1.7)
    for k in (1,-1): e=loop([(48+k*14,20),(48+k*20,6),(48+k*25,11),(48+k*23,27)]); q=inside(e); s.paper(q); s.wash(q,WARM,.3,0); s.stroke(e,[1.1,1.7,1.2])
    c=loop([(48,13),(66,20),(72,42),(77,70),(69,90),(48,92),(27,90),(19,70),(24,42),(30,20)]); sd=inside(c); s.paper(sd); s.wash(sd,WARM,.34,.7)
    mz=inside(loop([(48,46),(62,50),(63,60),(48,66),(33,60),(34,50)])); s.wash(mz,GREY,1.15,0)
    for k in (1,-1):
        for p,w in (([(48+k*25,30),(48+k*14,25.5)],[4,.4]),([(48+k*31,68),(48+k*22,70),(48+k*14,69)],[5,4.4,.4]),([(48+k*31,79),(48+k*21,81.5),(48+k*11,80.5)],[5,4.6,.4])): s.stroke(p,w,INK,1.6,always=True,clip=sd)
    s.stroke([(48,7.5),(48.6,14),(48,25)],[6,6.6,.5],INK,1.7,always=True); s.around(c,.06)
    s.dots(37.5,58.5,40); s.dab(43.5,55,1.1,1.4); s.dab(52.5,55,1.1,1.4)
def friends(s):
    s.shadow(10,92,92)
    def man(x,t,w,rgb,look):
        c=loop([(x,t),(x+w*.62,t+7),(x+w*.8,t+28),(x+w,92-17),(x+w*.72,91),(x,92),(x-w*.72,91),(x-w,92-17),(x-w*.8,t+28),(x-w*.62,t+7)]); sd=inside(c); s.paper(sd); s.wash(sd,BLUSH,.3,0)
        b=np.maximum(sd,(t+32)-V-.012*(U-x)**2); s.paper(b); s.wash(b,rgb,1.1,.5); s.around(c,.04); s.dots(x-5.6+look,x+5.6+look,t+20,1.6); s.stroke([(x-2.6+look,t+25),(x+look,t+26.2),(x+2.6+look,t+25)],[.4,.9,.4])
    def hat(c,rgb,d): h=inside(c); s.paper(h); s.wash(h,rgb,d,0); s.stroke(c,[1,1.7,1.4,1.1])
    man(67,31,19,GREY,-1); hat(loop([(67,26),(81,30),(85,38),(67,40),(48,40.5),(52,32)]),SOOT,1.2)
    man(33,13,20,EARTH,1); o=oval(33,5,3.8); hat(loop([(33,7.5),(45,11),(49.5,24),(48,28),(33,29.5),(18,28),(16.5,24),(21,11)]),CLAY,1.1); hat(o,CLAY,.7)
def cat(s):
    s.shadow(16,82,92); s.stroke([(68,88),(82,89),(92,84),(97,74),(95,63),(90,56)],[6,5.8,5.6,5.2,4.6,3],INK,1.35,always=True)
    c=loop([(48,25),(57,24),(69,8),(74,30),(75,46),(79,72),(70,90),(48,92),(26,90),(17,72),(21,46),(22,30),(27,8),(39,24)]); sd=inside(c); s.paper(sd); s.wash(sd,SOOT,1.35,.5); s.around(c,.02)
    s.eyes(36.5,59.5,41,5,1.3,2.2); s.dab(48,48.5,2.1,1.5,BLUSH,.0)
    if s.full: m=(1-sm(-.15,.2,(np.hypot((U-48)/2.3,(V-49)/1.6)-1)*1.6))[...,None]; s.T=s.T*(1-m)+m*np.array([.93,.72,.66],np.float32)
    for k in (1,-1): s.stroke([(48+k*26,48),(48+k*40,45)],[1.2,.3]); s.stroke([(48+k*27,52.5),(48+k*40,54)],[1.2,.3])
CAST=dict(sheep=(11,sheep),monkey=(7,monkey),pigeon=(3,pigeon),frog=(5,frog),rat=(8,rat),panda=(2,panda),zebra=(4,zebra),friends=(6,friends),cat=(9,cat))
if __name__=='__main__':
    for n in sys.argv[2:] or [*CAST,*(k+'-wash' for k in CAST)]:
        full=not n.endswith('-wash'); k=n.removesuffix('-wash'); seed,f=CAST[k]; s=Sheet(seed,full); f(s); s.out(f'{sys.argv[1]}/{n}')

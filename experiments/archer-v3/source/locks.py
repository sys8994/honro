"""A brushed scalp, swept layers, temple locks and a tied knot. All curves
are 3D, authored in millimetres in the same space as the face control cage."""
from geo import *
from scipy.interpolate import CubicSpline
import random
r=random.Random(42)
pick=r.uniform
def vec(*v):return np.array(v,float)
def place(p):return np.array(p)*.001+vec(0,1.59,0)
root=vec(0,22,-7)
bone('Wisp','Head',(0,1.664,.09))
bone('Tie','Head',(0,1.696,-.072))
# Directions are transported through each section instead of using a
# Frenet frame which would flip at an inflection.
def lock(p,w,d=None,hint=None,knot=False,fly=0,shade=1,tip=.74,steps=18):
    w=float(w);d=d or w*.31
    n=9 if w>5 else 6 if w>2 else 4
    p=np.array(p,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];s/=s[-1]
    path=CubicSpline(s,p)
    ts=np.linspace(0,1,steps);pts=path(ts);vel=path(ts,1)
    v=[];f=[];colors=[];weights=[];uv=[]
    x=None;uoff=pick(0,1);v0=pick(0,.21);bright=pick(.91,1.07)
    shine=pick(.28,.63)
    for i,(t,a,b) in enumerate(zip(ts,pts,vel)):
        z=unit(b)
        normal=(a-(vec(4,143,-59) if knot else root)) if hint is None else np.array(hint)
        raw=unit(np.cross(normal,z))
        if x is None:x=raw
        else:
            x=unit(x-z*np.dot(z,x))
            if np.dot(raw,x)<0:raw=-raw
            x=unit(.68*x+.32*raw)
        y=np.cross(z,x)
        rad=(.22+.78*min(1,t*4.5))*(1-.15*t)*max(.008,1-t**1.84)**tip
        value=bright*shade*(.83+.43*math.exp(-((t-shine)/.184)**2)+.19*math.exp(-((t-.84)/.103)**2))
        wa=(.84 if knot else fly)*min(1,max(0,(t-.27)/.68))**1.6
        bind={'Head':1-wa,('Tie' if knot else 'Wisp'):wa}
        for j in range(n+1):
            a0=2*pi*j/n
            xx,yy=cos(a0),sin(a0)
            v.append(a+rad*(w*xx*x+d*yy*y))
            colors.append(vec(194,193,199)*value*(.92+.18*yy))
            uv.append([uoff+w*.0039*j/n*8,v0+t*.764])
            weights.append(bind)
            if i and j:
                q=len(v)-1;f.append([q-n-2,q-n-1,q,q-1])
    mesh('Sweep',place(v),f,colors,weights,'tresses',uv)
def wisps(path,normal,spread=4,count=2,fly=.26):
    a=np.array(path,float);t=np.linspace(0,1,len(a))[:,None]
    for k in range(count):
        offset=np.sin(3.8*t+pick(-1.5,1.5))*spread*vec(pick(-1,1),pick(-.8,.8),pick(-1,1))
        offset+=np.sin(2.9*t)*np.array(normal)*spread*pick(.23,1.06)
        lock(a+offset,pick(.34,.83),pick(.28,.52),normal,fly=fly,shade=pick(.94,1.54),steps=13)
# Scalp follows the temporal hairline below the swept locks.
def scalp(a,t,b=0):
    limit=np.interp(abs(a),[0,.19,.45,.69,.87,1.01,1.18,1.26,1.4,1.63,1.84,2.06,2.48,pi],[1.26,1.18,1.12,1.24,1.35,1.51,1.93,1.77,1.69,1.64,1.79,2.16,2.4,2.46])
    q=t*limit
    return root+vec((82+b)*sin(q)*sin(a),(116+b)*cos(q),(114+b)*sin(q)*cos(a))
v=[];f=[];cc=[];uv=[]
for i,t in enumerate(np.linspace(1,0,24)):
    for j,a in enumerate(np.linspace(-pi,pi,73)):
        v.append(scalp(a,t,.84*sin(a*12+t*7)))
        cc.append(vec(173,169,175)*(.76+.17*sin(pi*t)+pick(-.08,.08)))
        uv.append((a*1.22,t))
        if i and j:
            h=len(v)-1;f.append([h-74,h-73,h,h-1])
mesh('Scalp',place(v),f,cc,'Head','tresses',uv)
# Raised rear gathers. Flow from nape and behind the ear into the tie.
for s in [-1,1]:
    for k in range(11):
        a=(1.64+k*.147)*s
        p=[scalp(a,1,-6),scalp(a+s*.075,.87,3),scalp(a+s*.1,.64,pick(3,11)),scalp(.64*a+.36*pi*s,.46,7),[s*28,99,-87],[s*5,120,-66]]
        lock(p,pick(11,20),pick(3,7),tip=.53,steps=16)
    for k in range(6):
        a=s*(1.19+.072*k); y=k*5
        p=[scalp(a-.18*s,.98,-3),[79*s,19+y,34],[86*s,15+y,-9],[77*s,23+y,-62],[53*s,61+y,-87],[13*s,113,-77]]
        lock(p,pick(10,16),4.6,tip=.41)
    for k in range(6):
        a=k*.28+.14
        p=[scalp(s*a,1,-3),scalp(s*(a+.14),.84,8),scalp(s*(a+.48),.67,10),scalp(s*(a+.83),.44,10),[29*s,125,-47],[4*s,113,-75]]
        lock(p,20,6,tip=.41)
    for k in range(5):
        y=pick(-126,-45);z=pick(-62,-29)
        p=[[80*s,22,-4],[82*s,6,-26],[77*s,-21,z],[s*pick(65,83),y*.85,z-15],[s*pick(58,79),y,z-22]]
        lock(p,pick(1,4.9),1.15,(s,0,.2),fly=.46)
        if k==1:wisps(p,(s,0,.2),7,2)
# Part just to the left of centre, then a long lateral sweep above the ears.
# Interleaved base layers fill the part below the top ridges.
for j in range(5):
    x0=(j-2)*6
    p=[[5+x0*.35,60,81],[8+x0,87,91-j],[5+x0,112,74],[8+x0*.92,133,39],[4+x0,139,0],[6,116,-64]]
    lock(p,12,5,shade=.91,steps=20,tip=.32)
for s in (-1,1):
    near=s==-1
    for j in range(6):
        k=5-j
        p=[[6,56+k*5,81-k*7],[6+24*s,83+k*5,91-k*7],[s*55,78+6*k,82-9*k],[s*77,52+9*k,48-9*k],[s*84,36+9*k,6-9*k],[s*71,56+6*k,-43-5*k],[s*41,111+2*k,-72],[5,116,-63]]
        lock(p,pick(13,18),pick(4.4,6.7),tip=.4,shade=1.02+pick(-.18,.18))
        if k in [0,2,3,4]:wisps(p,(s*.6,.62,.42),9,2,0)
    normal=(s*.32,0,1)
    def front(p,w,d,fly=.55,c=1.1):
        q=[[s*x,y,z] for x,y,z in p]
        lock(q,w,d,normal,fly=fly,shade=c,steps=21)
        if w>3:wisps(q,normal,w*.96,2,fly)
    front([(32,74,62),(56,50,70),(66,20,48),(71,-7,37),(66,-34,29)],13,6,.15,.81)
    front([(1,61,82),(21,88,92),(48,74,89),(65,50,70),(72,28,42),(81,16,2),(92,12,-28)],12,5)
    front([(17,75,82),(42,78,91),(58,58,84),(66,30,69),(64,3,61),(66,-22,40)],8,3.6)
    front([(25,72,82),(49,64,94),(64,35,77),(78,13,48),(93,-2,22),(99,-3,-3)],5,2.3)
    if near:
        front([(-7,55,87),(6,81,99),(36,80,104),(53,60,94),(67,31,69),(81,5,42),(96,-10,7)],8.4,4.4)
        front([(-3,62,87),(13,79,102),(29,68,106),(44,44,98),(55,18,82),(64,-8,66),(65,-26,54)],5.6,3.52)
        front([(5,73,90),(21,65,106),(36,43,104),(48,12,92),(53,-17,82),(49,-39,77)],1.47,.96)
        front([(-3,68,93),(17,69,104),(27,50,104),(31,26,99),(37,4,95)],2.8,1.76)
        front([(-7,67,93),(3,71,103),(15,55,107),(18,32,107),(14,12,105),(4,-3,105)],2.86,1.62)
        front([(5,76,96),(24,87,105),(49,69,101),(72,47,78),(91,32,58),(108,32,29)],4.4,2.1)
        front([(20,80,81),(52,81,89),(72,68,75),(84,40,54),(100,6,35),(102,-22,28)],2.5,1.12)
    else:
        front([(4,57,88),(18,77,103),(33,59,105),(41,33,97),(49,8,90),(59,-19,81),(75,-38,69)],5,3.15)
        front([(8,59,90),(19,73,103),(26,53,109),(20,32,106),(12,21,101),(7,13,97)],2.4,1.58)
        front([(10,58,94),(30,80,98),(55,65,90),(76,29,65),(98,-7,61)],4.1,2.1)
        front([(42,48,72),(60,29,82),(67,0,74),(71,-23,61),(84,-47,58)],1.6,.73)
    # Thin plumes crossing the larger gathers above each ear
    for i in range(10):
        e=i*3.6
        path=[[s*9,57+e,82-e],[s*38,80+e*.68,96-e*.44],[s*70,62+e,78-e*.48],[s*pick(87,95),22+e+pick(-3,4),29+pick(-4,6)],[s*82,12+e,-39],[s*56,64+e,-75],[s*22,99,-83]]
        lock(path,pick(1.06,5.5),pick(.72,2.8),shade=pick(.74,1.43),steps=21)
        if i in [0,4,8]:wisps(path,(s,.05,.54),8,3)
    for i in range(7):
        path=[[18*s,85,84],[63*s,75+pick(-12,10),81],[s*pick(86,100),45,48],[s*pick(84,105),12,16],[s*pick(83,103),pick(-45,10),pick(-12,25)]]
        lock(path,pick(.42,1.2),.35,normal,fly=.6,shade=1.25,steps=14)
# Tie binding and a doubled-over loop of hair. Lift the silhouette clear of the crown.
for i in range(6):
    t0=np.linspace(-pi,pi,27)
    pts=[vec(5+41*sin(t),115+i*2-8*cos(t),-57+39*cos(t)+i*.83) for t in t0]
    tube('Braided cord',place(pts),.00256,('#312523','#41302a','#49372e','#584034','#362620','#211e1b')[i],'Head',6,'hair')
for i in range(17):
    a=i*2*pi/17
    p=[vec(5+32*sin(a),112,-59+26*cos(a)),vec(6+45*sin(a),137,-60+33*cos(a)),vec(8+42*sin(a+.23),159,-58+35*cos(a+.23)),vec(8+22*sin(a+.61),171+pick(-5,6),-57+23*cos(a+.61)),vec(4+8*sin(a+1),163,-60+8*cos(a+1)),vec(2,134,-52)]
    lock(p,pick(11,18),pick(4,8),knot=True,tip=.2)
    if i%3==0:wisps(p,(sin(a),.7,cos(a)),11,2,.04)
for s in [-1,1]:
    wisps([[s*12,126,-43],[s*47,144,-35],[s*52,164,-40],[s*31,164,-51],[s*12,158,-65]],(0,1,0),4,2)

# Wind-lifted flyaways. Vary the rhythm and curve across both sides.
for s in (-1,1):
    for i in range(6):
        p=[[s*72,20,-14],[s*80,-12,-25],[s*78,-47,-26],[s*69,-74,-32],[s*pick(57,78),pick(-117,-84),-44]]
        wisps(p,(s,0,.1),11,1,.58)
    for i in range(8):
        k=i*3
        p=[[6,61+k,83-k],[s*30,89+k,98-k],[s*59,83+k,84-k],[s*92,49+k,36-k],[s*94,27+k,-4-k],[s*75,46+k,-64]]
        wisps(p,(s*.7,.2,.3),13,1)
    for i in range(3):
        p=[[s*11,66,88],[s*37,83,94],[s*62,62,78],[s*73,24,67],[s*82,-8,48],[s*79,-44,41]]
        wisps(p,(s,0,.35),8,1,.53)

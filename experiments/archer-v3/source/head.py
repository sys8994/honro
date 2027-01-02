"""Bust, sculpted in mm about the midpoint of the eyes.
The face is a continuous control net from the throat, over the jaw, up
to the vertex of the skull. The mouth and eyes are true apertures.
The painted side is registered by independent lip, eye, nose and jaw landmarks.
"""
from geo import *
from scipy.interpolate import PchipInterpolator as Spline, CubicSpline
import subprocess,json,os
def A(*v):return np.array(v,float)
def xyz(v):return np.array(v)*.001+A(0,1.59,0)
def sat(t):return max(0,min(1,t))
def G(t,r):return math.exp(-(t/r)**2)
def ease(a,b,x):
    t=sat((x-a)/(b-a))
    return t*t*(3-2*t)
def quads(n,m,side=1):
    return [[i,i+1,i+1+n,i+n][::side] for j in range(m-1) for i in range(n*j,n*j+n-1)]
def keys(records):
    return {k:np.array([r.get(k,(0,0,0)) for r in records])*.001 for k in sorted(set().union(*records))}
# Horizontal guide positions. The net rolls under the mandible instead
# of projecting the visible side of the chin onto the neck.
U=[0,8,16,24,32,40,48,56,63,69,73,76,78]
def guide(y,x,z,h):
    assert len(x)==len(z)==len(h)==len(U)
    return (y,np.stack([x,h,z],axis=-1))
def base(y,half,z,delta=0):
    return guide(y,np.array(U)*half/78,z,[y+delta]*len(U))
def lower(y,h,x,z):
    return guide(y,x,z,h)
control=[
lower(-124,[-80,-79,-78,-77,-76,-74,-72,-70,-67,-64,-60,-57,-54],[0,4,8,11,15,18,22,24,27,28,30,31,32],[22,21,20,18,16,13,10,7,4,1,-2,-5,-9]),
lower(-114,[-101,-100,-99,-97,-94,-91,-87,-82,-77,-71,-66,-61,-57],[0,6,11,16,20,25,29,33,36,39,41,42,43],[63,62,60,57,53,49,44,38,31,24,17,9,0]),
lower(-106,[-104,-103.8,-103,-101,-98,-94,-90,-84,-77,-70,-65,-61,-56],[0,6,12,18,24,30,36,42,47,51,53.5,55,55.3],[79,78.8,77,74,70,65,59,53,46,38,29,18,4]),
lower(-100,[-101,-100.8,-100,-98.8,-96,-92,-87,-81,-75,-69,-64,-60,-55],[0,6,12,18,25,32,39,46,51,55,58,60,60.5],[86,85.6,84,80,75,69,63,56,48,39,29,16,3]),
lower(-93,[-94,-94,-93.6,-92.8,-90.5,-87,-83,-78,-73,-68,-63,-59,-53],[0,7,14,21,28,35,42,48,54,58,61,62,62.6],[89.8,89.4,87.4,83,77,71,65,58,50,41,30,17,3]),
lower(-83,[-83,-83,-83,-82.3,-81,-79,-76,-72,-68,-64,-60,-56,-51],[0,7.5,15,22.5,30,37,44,51,56,60,62.5,63.8,64.2],[89.5,89,87,83.6,79,73.8,67.6,60.2,52,42,31,17,3]),
lower(-75,[-75,-75,-75,-74.8,-74.4,-73,-71,-68,-64.5,-61,-57.6,-54,-50],[0,8,16,24,31.6,39.1,46,52.5,57.8,61.6,63.6,64.9,65.4],[88,87.4,86,83.3,79.8,74.6,68.3,60.9,52.5,42,31,17,3]),
lower(-64,[-64,-64,-64,-64,-64,-63.6,-63,-61.9,-60,-57,-54,-50,-47],[0,8,16,24,32,40,47.6,54,59.4,63,65.5,66.8,67.3],[91.1,90.6,88,84.8,80.9,75.6,69.6,62,53,42,31,17,3]),
lower(-53,[-53,-53,-53,-53,-53,-53,-52.8,-52.4,-51.4,-49.5,-47,-44,-41],[0,8,16,24,32,40,48,55,60.6,64.6,67,68.3,68.8],[92.3,91.6,89.5,86,82.5,77,71.5,63.3,54.8,43.6,31.7,17,3]),
lower(-40,[-40,-40,-40,-40,-40,-40,-40,-40,-39.5,-39,-38,-36,-34],[0,8,16,24,32,40,48,55.7,62,66.2,68.8,70.3,70.8],[92,91,88.6,86.5,83.3,79.7,74,65.8,56.6,45,32,17,3]),
lower(-22,[-22]*13,[0,8,16,24,32,40,48,56,62.6,67.7,71.4,73.1,73.7],[89.3,88,85.9,84.4,83.7,82.5,78.7,71.5,61,48,34,18,3]),
lower(-12,[-12]*13,[0,8,16,24,32,40,48,56,63,69,72.6,74.2,74.7],[88.6,86.7,84,82.6,82.4,81.5,78,71,60,47.5,34,17,2]),
lower(1,[1]*13,[0,8,16,24,32,40,48,56,63,69,72.6,74.2,74.7],[86,83.6,81,80,78.8,77.4,74.5,67.5,57,45,32,16,2]),
lower(14,[14]*13,[0,8,16,24,32,40,48,56,63,69,72.6,74.1,74.6],[90,89.3,88.5,87.5,86,84.2,80,72,61,46,32,17,1]),
lower(26,[26]*13,[0,8,16,24,32,40,48,56,63,69,72.6,74,74.5],[92,91.8,91.2,89.9,88.4,85.5,81,73,62,47,32,16,0]),
base(46,75,[91,90.6,89.9,88,86,83.8,79.6,72.8,62.6,50,36,20,0]),
base(68,75,[86,85.6,85,83.6,81.4,78.5,74,67,57,45,32,17,-1]),
base(85,72,[75,74,73.6,72,70,66,62,55,46,36,25,13,-3]),
base(103,62,[56,55.5,54,52,49,45,41,36,29,22,14,6,-6]),
base(118,46,[35,34.6,33,31,29,26,23,19,15,10,3,-3,-9]),
base(126,28,[18,17.8,17,16,15,13,11,8,5,2,-2,-6,-10]),
base(130,.18,[-9.8]*12+[-10])]
profiles=CubicSpline([r[0] for r in control],[r[1] for r in control],axis=0)
def pad(x,points):return np.interp(x,points[0],points[1])
def mouth(x):
    return -.62+1.0*G(x-6,4.8)-1.75*ease(8,25,x)+1.7*ease(24,39,x)
def eye(x):
    t=sat((x-15)/34)
    w=sin(t*pi)**.73
    lo=-2.8+4.8*t-3.09*w-.42*sin(2*pi*t)
    hi=-2.8+4.8*t+3.96*w+1.07*sin(2*pi*t)
    if x<15:lo=hi=-2.8*ease(5,15,x)
    if x>49:lo=hi=2*ease(57,49,x)
    return lo,hi
def eyeZ(x,y):
    return 80.9-.16*(x-31)-.020*(x-31)**2-.024*(y-.5)**2
nose=Spline([-52,-46,-43,-41,-39,-36,-34,-31,-27,-20,-12,-4,3,9,15,26],
            [0,0,1,3,8,16,19.9,21.4,20.9,17.8,14,10.7,8.7,6.4,3.9,0])
def shape(x,h,xv,y,z):
    # Bone planes, pear-shaped cartilage and nasal wing, columella, philtrum
    if -52<h<26:
        br=float(nose(h))
        z+=br*(.79*G(x,9.94+1.5*G(h+29,8))+.21*G(x,15.5))
        z+=8.5*G(x-12.5,5.5)*G(h+34.5,5.3)
        z-=2.6*G(x-8.7,3.3)*G(h+37.2,2.1)
        z-=1.1*G(x-16.8,2.5)*G(h+34,7)
        z-=.67*G(x,3.1)*G(h+48,6.5)
        z+=.89*G(x-4.3,2.5)*G(h+48,5.5)
    # Vermilion volume, soft lower-lip fold and labiomental sulcus
    z+=(3.45*G(h+58.7,4.1)+4.2*G(h+66.1,4.5)-.94*G(h+62,1.4)-1.18*G(h+74,2.6))*G(x,18.8)
    z-=1.86*G(x-24.8,4.6)*G(h+62,5.7)
    z-=.97*G(x-50,15)*G(h+46,13)
    # Orbital rim meets a curved inset eye. The skin covers the globe
    # everywhere except the opening in the control net.
    if -22<h<21:
        lo,hi=eye(x);di=max(0,max(lo-y,y-hi))
        w=ease(10,15,x)*ease(55,49,x)*ease(9.5,1.7,di)
        z+=w*(eyeZ(x,y)+.92+.48*G(di-.95,.85)-z)
        z+=1.15*G(x-33,20)*G(h-12,5.7)
        z-=.67*G(x-30,17)*G(h+7,2.9)
    return z
def expression(x,y,z,h,side,cut):
    d={}
    # Jaw rotation around an axis through both condyles with a pliable cheek.
    lip=G(x,24)*G(h+62,11)
    inner=ease(26,10,x)
    # Carry each lip as one continuous sheet to its own aperture edge.
    # The interior nodes on the upper lip must never follow the mandible.
    split=float(h<-62 or cut=='bottom')
    amount=split*inner+ease(-37,-87,h)*(1-inner)
    amount*=ease(75,45,x)
    v=A(0,y+15,z-3);a=.155
    fall=A(0,cos(a)*v[1]-sin(a)*v[2],sin(a)*v[1]+cos(a)*v[2])-v
    d['open']=amount*fall+A(0,.92*(1-split)*inner*lip+1.2*G(x,15)*G(h+66,6),.87*lip*split*inner)
    d['purse']=A(-side*lip*x*.215,-.16*lip,lip*4.4)
    d['spread']=A(side*lip*x*.225,0,-lip*1.08)
    commissure=G(x-24,16.9)*G(h+63,16)
    cheek=G(x-37,15)*G(h+23,16)
    d['smile']=A(side*(4.35*commissure+.62*cheek),6.22*commissure+1.63*cheek,-commissure*3.2+.94*cheek)
    d['wry']=A(side*commissure*1.62,commissure*(5.45 if side==1 else -.7),-commissure)
    d['sad']=A(0,-4.45*commissure,commissure*.72)
    brow=G(h-16,10)*G(x-30,26)*ease(4,10,h)
    d['browUp']=A(0,7.5*brow,-.56*brow)
    d['knit']=A(-side*brow*2.1,-2.62*brow*ease(42,20,x),.54*brow)
    d['ache']=A(0,brow*(9-12*ease(11,40,x)),0)
    d['query']=A(0,brow*(7.6 if side<0 else -1),0)
    lo,hi=eye(x)
    top=cut=='upper' or (cut!='lower' and h>0)
    dh=hi-lo;w=ease(11,0,abs(y-(hi if top else lo)))
    def move(u):
        t=w*dh*u
        return A(0,t,eyeZ(x,y+t)-eyeZ(x,y)+.42*w*abs(u))
    d['shut']=move(-.79 if top else .21)
    d['narrow']=move(-.225 if top else .24)
    d['wide']=move(.442 if top else -.164)
    # Upper lid follows the limbus, lower lid moves less. Both shapes
    # decay into the canthi and have no influence during lid closure.
    d['lidUp']=move(.252 if top else .042)
    d['lidDown']=move(-.239 if top else -.171)
    return d
# Pixel anchors measured on the supplied painting. The extra points below
# the jaw belong to the throat, not to a duplicated chin.
land=[0,5,10,15,20,25,32,40,49,56,63,69,73,76,78]
px=[
(-114,[548,543,538,532,525,519,510,499,485,469,454,442,430,419,410]),
(-106,[547,541,534,529,523,517,507,492,473,456,440,429,418,410,403]),
(-93,[550,544,537,530,523,514,501,482,462,447,431,420,409,402,396]),
(-75,[555,548,540,532,524,514,500,483,462,445,430,417,407,399,392]),
(-62,[559,552,543,534,525,514,500,484,463,447,430,416,405,399,392]),
(-49,[558,550,541,532,521,511,498,483,463,446,431,416,405,398,391]),
(-39,[560,552,541,530,519,508,496,480,461,445,430,415,404,396,389]),
(-33,[568,556,544,531,518,507,496,480,461,445,430,416,404,397,390]),
(-27,[569,558,545,533,520,508,495,479,461,445,430,416,404,396,389]),
(-14,[560,550,539,528,518,508,495,480,461,445,430,416,404,396,389]),
(0,[551,542,531,520,512,504,494,482,468,453,437,421,408,397,389]),
(13,[552,544,534,524,514,505,493,479,464,449,433,418,405,396,389]),
(33,[556,547,538,529,519,510,498,483,468,451,435,419,405,395,387]),
(65,[558,549,540,531,521,512,500,486,470,453,436,420,405,396,389])]
reg=Spline([x for x,y in px],[y for x,y in px],axis=0)
def register(x,h,y,u_guide,cut):
    u=np.interp(x,land,u_guide)
    v=323.25-y*1.717+x*.139
    if -12<h<10:
        lo,hi=eye(x)
        if cut=='lower' or h<0:
            edge=lo
            pixel=np.interp(x,land,[323,324,328,331,332.4,334,334.8,333.5,328,326,327,326,322,317,316])
        else:
            edge=hi
            pixel=np.interp(x,land,[323,324,328,331,324,322.6,323,324.6,328,326,327,326,322,317,316])
        v+=(pixel-(323.25-edge*1.717+x*.139))*ease(7,0,abs(y-edge))
    if abs(h+62)<14:
        p=np.interp(x,land,[429,428.6,428.9,430,433,435.1,435.4,435,435,435,435,435,435,435,435])
        v+=(p-(323.25-(-62+mouth(x))*1.717+x*.139))*ease(13,0,abs(h+62))
    if h<-70:
        # Dissolve the lower contour before the original outline is reached.
        limit=pad(u,([395,410,420,430,440,460,480,500,523,544,555,560],[395,407,429,444,451,463,474,485,496,499,498,497]))
        a=ease(-73,-99,h)*.9
        v=v*(1-a)+min(limit,v+2)*a
    return u,v
half=[*np.arange(0,50,1.5),50,52,54,56,58,60,62,64,66,68,70,72,73.5,75,76,77,77.7,78]
half=sorted(set(half+[5,7,8,10,12,14,15,16,20,23,24,25,26,32,40,47,48,49]))
xs=[-x for x in half[:0:-1]]+half
N=len(xs)
def rowseq():
    for h in [-124,-120,-116,-113,-110,-108,-106,-104,-102,-100,-97,-94,-91,-88,-85,-82,-79,-76,-74,-72,-70,-68,-66,-64,-63]:yield h,''
    yield -62,'bottom';yield -62,'top'
    for h in [-61,-60,-58,-56,-54,-52,-50,-48,-46,-44,-42,-40,-39,-38,-37,-36,-35,-34,-33,-32,-31,-29,-27,-25,-23,-21,-19,-17,-15,-13,-11,-9,-7,-5,-3,-1.5]:yield h,''
    yield 0,'lower';yield 0,'upper'
    for h in [1.5,3,5,7,9,11,13,15,17,19,21,23,26,30,35,41,47,55,64,73,82,91,100,108,115,120,124,127,129,130]:yield h,''
v=[];c=[];f=[];mm=[];grid=[];index={};edges=[]
for j,(h,k) in enumerate(rowseq()):
    u_guide=reg(max(-114,min(65,h)))
    section=Spline(U,profiles(h),axis=0)(np.abs(xs))
    for l,x0 in enumerate(xs):
        x=abs(x0);side=1 if x0>=0 else -1
        xx,y,z=section[l]
        if -76<h<-47:y+=mouth(x)*ease(13,0,abs(h+62))
        if abs(h)<13:
            lo,hi=eye(x)
            y+=(lo if (h<0 or k=='lower') else hi)*(1-abs(h)/13)**1.22
        z=shape(x,h,xx,y,z)
        # Carry the line of the mandible into a slimmer chin. Ease back
        # into the original zygoma and ear. Keep the lip seam, dental
        # arch and both condyles registered through all facial expressions.
        across=ease(8,37,x)*ease(78,63,x)
        low=G(h+95,26)*ease(-38,-80,h)
        xx+=1.45*G(x-67,9)*G(h+75,12)-1.55*across*low
        xx-=.050*xx*ease(76,58,x)*ease(-52,-97,h)
        y+=(1.96*G(x-27,16)-4.9*G(x-62,17))*G(h+103,16)
        z+=.9*G(x,17)*G(h+93,13)-.67*G(x-37,17)*low
        vv=[side*xx,y,z];v.append(vv)
        mm.append(expression(x,y,z,h,side,k))
        u,py=register(x,h,y,u_guide,k)
        grid.append([x0,h,u,py,xx,y,z])
        c.append(A(255,255,255))
        p=len(v)-1
        if k:index[x0,k]=p
        if l==0:edges.append((xx,y,z))
        if j and l and k not in ('top','upper'):f.append([p-1-N,p-N,p,p-1])
# Smooth joins on the rest of each cheek.
seams={}
for x in xs:
    if abs(x)>=26:seams[index[x,'top']]=index[x,'bottom']
    if not 15<abs(x)<49:seams[index[x,'upper']]=index[x,'lower']
f=[[seams.get(i,i) for i in a] for a in f]
atlas=dict(grid=grid,n=N,m=len(edges))
# The public kit builds directly from the finished UV textures.
# The optional source painting is used only in the local authoring kit.
if os.path.isfile('brief/references/portrait.png'):
    subprocess.run(['node','pigment.cjs'],input=json.dumps(atlas).encode(),check=True)
elif not all(os.path.isfile(name) for name in ('portrait-atlas.png','fibre.png')):
    raise FileNotFoundError('The finished portrait-atlas.png and fibre.png textures are required.')
uv=[((i%N*1019/(N-1)+2.5)/1024,(i//N*1019/(len(edges)-1)+2.5)/1024) for i in range(len(v))]
mesh('Portrait',xyz(v),f,c,'Head','paint',uv,keys(mm))
"""
The back of the skull is occluded by hair except at the ears; the same ring
locations are used to avoid hairline gaps in profile and during head turns.
"""
back=[];tone=[]
# Continue each mandibular row into the occipital section, keeping
# the return inside the overlying nape. Do not repeat a growing curve
# with descending heights beneath the ear.
for i,(w,h,z) in enumerate(edges):
    r=np.interp(h,[-90,-65,-44,-12,20,53,80,105,120,130],[-30,-44,-78,-94,-108,-108,-99,-80,-55,-10])
    for t in np.linspace(pi/2,1.5*pi,27):
        q=-cos(t)
        runout=1-ease(-17,-52,h)*q*q*.76
        back.append([w*sin(t)*(1-.085*ease(-23,-53,h)*ease(.0,.4,q)),h+ease(-19,-53,h)*(18+.32*(h+55))*q,z+(z-r)*cos(t)*runout])
        tone.append(A(153,102,78)*(1-.76*ease(-38,3,h)))
mesh('Cranium',xyz(back),quads(27,len(edges)),tone,'Head','skin')
# The iris and catchlights ride a curved sclera, behind the lid rims.
for s in [-1,1]:
    def scl(x,y,d=0):return [s*x,y,eyeZ(x,y)+d]
    sclera=[];colors=[]
    for y in np.linspace(-7.3,8.7,15):
        for x in np.linspace(14.76,49.24,32):
            sclera.append(scl(x,y))
            c=A(172,147,129)*(1-.39*ease(-2.7,3.2,y)-.33*ease(6,17,abs(x-31)))
            colors.append(c)
    mesh('Bulbar',xyz(sclera),quads(32,15,s),colors,'Head','eyes')
    vv=[];cc=[];mm2=[];ff=[]
    def iris(u,y,c,d):
        x=31.75+s*u
        vv.append(scl(x,y,d));cc.append(c)
        def move(dx,dy):
            return A(dx,dy,eyeZ(x+dx*s,y+dy)-eyeZ(x,y))
        mm2.append(dict(lookL=move(6.65,0),lookR=move(-6.65,0),lookUp=move(0,3.25),lookDn=move(0,-3.65)))
    def disk(x,y,rs,cs,d):
        start=len(vv);n=40
        for r,c0 in zip(rs,cs):
            for a in np.linspace(0,2*pi,n,endpoint=False):
                iris(x+r*cos(a),y+r*sin(a),rgb(c0)*(1-.41*sin(a) if d<.4 else 1),d)
        for i in range(len(rs)-1):
            for j in range(n):
                l=start+i*n+j;k=start+i*n+(j+1)%n
                ff.append([l,l+n,k+n,k])
    disk(0,.31,[.001,2,3.13,3.5,4.8,5.76,6.38],['#100c0a','#130f0d','#17110f','#2f211a','#493127','#2c1f19','#1e1512'],.395)
    disk(-1.95,.74,[.005,.39,.81],['#eddcc7','#b8a592','#694f41'],.573)
    disk(2.86,-1.88,[.001,.33],['#cda77d','#70513c'],.575)
    mesh('Iris',xyz(vv),ff,cc,'Head','eyes',morphs=keys(mm2))
    # Taper at both corners, with a separate thin waterline.
    xlist=[x for x in half if 15<=x<=49]
    for k in ['upper','lower']:
        vv=[];cc=[];mm2=[]
        for t in [0,.29,.77,1]:
            for x in xlist:
                j=index[s*x,k];xx,y,z=v[j];w=sin(pi*(x-15)/34)**.52
                thick=w*(1.72 if k=='upper' else .65)
                vv.append([xx,y+thick*(t-.56),z+.175-.29*abs(t-.5)])
                cc.append(rgb('#241410' if k=='upper' else '#75493b')*(.94+.25*t))
                mm2.append(mm[j])
        mesh('Lash',xyz(vv),quads(len(xlist),4,s),cc,'Head','skin',morphs=keys(mm2))
# The lip edge rolls inward. The occlusal plane belongs to the upper
# skull, so the teeth can never follow a smile or pucker into a V.
lipx=[x for x in xs if abs(x)<=26]
for k in ['bottom','top']:
    vv=[];cc=[];mm2=[]
    for d,pad0,col in [(0,0,'#351916'),(1.2,.16,'#331512'),(3.8,.36,'#250f0d'),(6,.5,'#1c0c0c')]:
        for x in lipx:
            j=index[x,k]
            vv.append(A(*v[j])+A(0,pad0*(1 if k=='top' else -1),-d))
            mm2.append(mm[j]);cc.append(col)
    mesh('InnerLip',xyz(vv),quads(len(lipx),4,1 if k=='top' else -1),cc,'Head','mouth',morphs=keys(mm2))
# Close the mouth all the way round. The back of the opposite cheek
# must be hidden even at grazing views, for any viseme and jaw position.
vv=[];cc=[];mm2=[]
for t in [0,.08,.24,.52,.8,.94,1]:
    for x in lipx:
        lo=index[x,'bottom'];hi=index[x,'top']
        d=6+sin(pi*t)**.69*(1+13.6*ease(26,12,abs(x)))
        vv.append(A(*v[lo])*(1-t)+A(*v[hi])*t+A(0,t-.5,-d))
        mm2.append({e:mm[lo][e]*(1-t)+mm[hi][e]*t for e in mm[hi]})
        cc.append('#1b0b0a' if t<.6 else '#140706')
mesh('InnerLip',xyz(vv),quads(len(lipx),7),cc,'Head','mouth',morphs=keys(mm2))
# The incisal edge is just behind the resting seam.
for kind,rr in [
                ('Teeth',[(-65.35,1,'#603126'),(-64.93,1,'#98745f'),(-64,1,'#ad927f'),(-61,1,'#946f5d'),(-58,0,'#754137')]),
                ('Tongue',[(-79,0,'#32141a'),(-77,1,'#451919'),(-76,1,'#783639'),(-75,1,'#642a26'),(-74,1,'#381413'),(-73,0,'#210e0c')])]:
    vv=[];cc=[]
    for y,q,col in rr:
        for x in np.linspace(-30,30,61):
            front=83.4 if kind=='Teeth' else 78.9
            z=front-.015*x*x-5*(1-q)
            slope=.0044*x*x if kind=='Teeth' else -.003*x*x
            factor=1-.94*ease(9,20,abs(x))
            if kind=='Teeth':
                factor*=1-.10*sum(G(abs(x)-pos,.4) for pos in (0,8,15,21))
            vv.append([x,y+slope,z]);cc.append(rgb(col)*factor)
    mesh(kind,xyz(vv),quads(61,len(rr)),cc,'Head','mouth')
# A folded helix, antihelix and lobule. Ear sits behind the jaw hinge.
for s in (-1,1):
    vv=[];cc=[]
    ring=[(0,.3,'#694132'),(.25,.8,'#774a35'),(.38,3,'#965c44'),(.51,6.3,'#bf8061'),(.64,4,'#a06b50'),(.72,2.9,'#84523b'),(.79,4.8,'#ab7055'),(.86,6.8,'#db9e78'),(.94,6.5,'#ce906b'),(1,3,'#a96f50'),(.96,-1,'#91563e'),(.81,-5,'#864f3a'),(.02,-7,'#85503d')]
    for r,d,col in ring:
        for t in np.linspace(0,-2*pi,37):
            y=27.1*r*sin(t)
            u=18.0*r*cos(t)*(1+.17*sin(t))+.21*y
            lobe=G(y+21,7)
            z=d+2*lobe+4.5*G(u+6,4)*G(y+5,5)-2*G(u+1,4)*G(y+1,3.6)
            vv.append([s*(75+u*.724+z*.698),y-17,4-u*.698+z*.724])
            cc.append(rgb(col)*(.94+.05*cos(t)+.113*lobe))
    mesh('Helix',xyz(vv),quads(37,len(ring),s),cc,'Head','skin')
    def earline(p,rr,c):
        tube('Antihelix',xyz([[s*(75+u*.724+z*.698),y-17,4-u*.698+z*.724] for u,y,z in p]),np.array(rr)*.001,c,'Head',7,'skin')
    earline([(3,17,5),(6,12,5.2),(5,9,5.6),(-1,5.2,5.2),(-4,1,5),(-4,-3,4)],[.12,1,1.35,1.56,1.3,.1],'#bf815b')
    earline([(-9,4,6),(-8,-.5,7),(-8,-6,7.3),(-5,-9,7),(-2,-12,4)],[1,3.8,3,2,.4],'#af7258')
if os.getenv('BALD')!='1':import locks

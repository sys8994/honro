"""Original parametric cutting patterns, shoes and equipment harness for Archer.
Coordinates in metres. Vertex dye includes pleat creases, seams and contact shading.
The same pattern functions drive the trim, cloth and skin bindings.
"""
from geo import *
from math import asin, atan2, exp, hypot, copysign
from functools import lru_cache
import random
_rng=random.Random(3280)
tau = 2*pi
def lerp(a,b,u): return a+(b-a)*u
def cl(t): return min(1,max(0,t))
def ease(a,b,t):
    t=cl((t-a)/(b-a)); return t*t*(3-2*t)
def blend(a,b,v):
    if v<=0: return a
    if v>=1: return b
    if isinstance(a,str): a={a:1}
    if isinstance(b,str): b={b:1}
    r={k:w*(1-v) for k,w in a.items()}
    for k,w in b.items():r[k]=r.get(k,0)+w*v
    return r
def g(x): return exp(-x*x)
def spow(x,k):return copysign(abs(x)**k,x)
def ramp(v,rows):
    if v <= rows[0][0]: return rows[0][1:]
    for i in range(1,len(rows)):
        if v<=rows[i][0]:
            a,b=rows[i-1],rows[i]
            t=cl((v-a[0])/(b[0]-a[0]))
            return tuple(lerp(l,h,t) for l,h in zip(a[1:],b[1:]))
    return rows[-1][1:]
@lru_cache(None)
def pigment(value): return tuple(bytes.fromhex(value.strip('#')))
def dye(c,k=1,n=1.6):
    if isinstance(c,str): c=pigment(c)
    a=_rng.uniform(-n,n)
    return tuple(min(255,max(0,v*k+a)) for v in c)
def panel(name,us,vs,fn,mat='cloth',wrap=False,flip=False):
    if isinstance(us,int): us=np.linspace(0,tau if wrap else 1,us + int(not wrap),endpoint=not wrap)
    if isinstance(vs,int): vs=np.linspace(0,1,vs+1)
    w=len(us); p=[];f=[];c=[];b=[]
    for j,t in enumerate(vs):
        for i,u in enumerate(us):
            pt,color,wt=fn(float(u),t)
            p.append(pt);c.append(color);b.append(wt)
            if j==0 or (i==w-1 and not wrap):continue
            a=(j-1)*w+i; e=(j-1)*w+(i+1)%w
            f.append((a,e,e+w,a+w) if not flip else (e,a,a+w,e+w))
    mesh(name,p,f,c,b,mat)
def ring(name,res,rows,fn,mat="cloth",flip=False):
    panel(name,res,rows,fn,mat,True,flip)
def vec(x):return np.array(x,float)
def norm(v):return v/np.linalg.norm(v)
# Hand dyed colour families, green-black ramie, undyed inner cotton, earthy madder silk.
robe='42493e'; hem='393f35'; piping='776345'; lining='2d302b'; silk='d9c8b5'; bonewhite='f1e0cc'
trouser='393433'; boot='332d2b'; sole='71543b'; binding='886946'; dark='261f1e'; thread='b7905b'
sash='84352b'; red='9d382d'; brown='513a30'; strap='533c32'; brass='a67b53'; oldgold='c7985d'; jade='77805a'
skin='cc9777'
# Softly squared upper body with diagonal gathers running towards waist.
torso=[
 (.938,.133,.090,.000,.61),(.997,.13,.095,.000,.65),(1.051,.132,.094,.000,.69),
 (1.064,.139,.098,.000,.78),(1.081,.148,.102,.001,.84),
 (1.102,.145,.098,.002,.77),(1.128,.141,.099,.003,.94),(1.168,.147,.101,.004,.95),
 (1.204,.154,.105,.004,.98),(1.235,.161,.109,.004,.98),(1.267,.167,.111,.004,1.02),
 (1.305,.172,.111,.003,1.04),(1.347,.181,.104,.002,1.05),
 (1.375,.201,.094,.001,1.02),(1.397,.203,.086,.0,1.01),
 (1.416,.182,.077,0,1.01),(1.429,.148,.066,0,1.0),
 (1.440,.107,.057,0,.94),(1.446,.057,.044,.003,.75),(1.448,.038,.027,.003,.56)]
def wt(x,y):
    w=blend('Hips','Spine',ease(.943,1.081,y))
    w=blend(w,'Chest',ease(1.108,1.284,y))
    k=ease(1.251,1.420,y)*ease(.058,.196,abs(x))
    return blend(w,'ClavL' if x>0 else 'ClavR',k*.84)
# A dart is a tapered ridge beside a compressed trough. The stroke positions
# follow cloth tension, with long diagonal pulls and short folds at the sash.
def dart(x,y,brushes):
    val=0
    for x0,y0,x1,y1,width,strength in brushes:
        vx=x1-x0;vy=y1-y0
        t=((x-x0)*vx+(y-y0)*vy)/(vx*vx+vy*vy)
        if 0<t<1:
            shape=sin(pi*t)**.81
            w=width*(.50+.50*shape)
            d=((x-x0)*vy-(y-y0)*vx)/hypot(vx,vy)/w
            val+=strength*shape*(.67*g(d-1.48)-g(d))
    return val
frontDarts=[
 (.097,1.105,.148,1.348,.009,1.14),(.133,1.156,.153,1.25,.008,1.14),
 (.025,1.104,.137,1.285,.010,.98),(.048,1.05,.125,1.216,.009,.95),
 (.101,1.318,.15,1.436,.006,1.2),(-.165,1.34,-.109,1.182,.008,1.12),
 (-.065,1.09,-.135,1.239,.008,1.20),(-.119,1.322,-.131,1.157,.009,.95),
 (-.084,1.083,.038,1.155,.009,1.11),(-.062,1.085,.027,1.117,.007,.71),
 (.085,1.071,.141,1.118,.008,.91),(.009,1.352,-.048,1.206,.006,.97)]
backDarts=[
 (.02,1.092,.119,1.376,.014,1),(.086,1.141,.143,1.330,.011,1.1),
 (-.127,1.112,-.14,1.346,.014,1.2),(-.113,1.096,-.011,1.211,.009,1),
 (.022,1.136,.113,1.081,.009,.93),(-.01,1.111,.056,1.102,.006,.94)]
def ground(a,y):
    rx,rz,cz,h=ramp(y,torso)
    o=ease(.996,1.091,y)*ease(1.452,1.318,y)
    s=sin(a); z=cos(a)
    # Deep tapered long folds at the flank and smaller bunches tucked in at sash
    wave= a-.42*(y-1.28)*s+.21*sin(a*3+9*y)
    lobe=.63*sin(11*a-3*s*y+2*sin(3*a+6*y))+.37*sin(19*a-2*sin(4*a+6*y)+5*y)
    folds=.63*lobe*abs(s)+.25*sin(7*wave)
    cuts = g((sin(a*3+1.75*y)-.7)*8)
    tucks=g((y-(1.09+.031*sin(3*a+.8)))/.011)-.6*g((y-(1.116+.029*sin(3*a+.9)))/.018)
    d=o*(.008*folds-.003*cuts+.004*tucks)
    x=(rx+d)*spow(s,.90); zz=cz+(rz+d)*spow(z,.90)
    pulls=dart(x,y,frontDarts if z>0 else backDarts)*ease(.03,.68,abs(z))
    zz+=.008*pulls*copysign(1,z)
    return x,zz,h+o*(.22*folds-.095*cuts+.12*tucks)+.29*pulls
def surface(x,y):
    rx,rz,cz,k=ramp(y,torso)
    a=asin(max(-.999,min(.999,spow(x/rx,1/.9))))
    return ground(a,y)[1]
def chest(a,y):
    x,z,h=ground(a,y)
    if z>0 and y>1.254:
        openCut=ease(.034,.009,abs(x)-lap(y))*ease(1.25,1.35,y)
        openCut=max(openCut,ease(.080,.065,abs(x))*ease(1.38,1.444,y))
        z=lerp(z,.015,openCut)
    drop=.009*sin(3*a+16*y)*g((y-1.10)/.074)
    # Contact shadow of the strap and its tie.
    if z>0:
        cover=g((x+.75*(y-1.17))/.025)*ease(1.42,1.336,y)
        cover+=g((x-1.20*(y-1.179))/.021)*ease(1.198,1.157,y)
        h*=1-.23*cover
    h*=1-.25*ease(.118,.169,abs(x))*g((y-1.26)/.09)
    rise=.025*ease(1.37,1.45,y)*ease(.16,.081,abs(x))*ease(.060,.015,z)
    return (x,y+drop+rise,z),dye(robe,h,2.62),wt(x,y)
# V of exposed upper chest and sternomastoid shading. Ends are hidden by turnback.
lapel=[(1.010,-.120),(1.084,-.106),(1.20,-.069),(1.276,-.037),(1.30,-.022),(1.36,.014),(1.398,.036),(1.427,.051),(1.448,.06),(1.46,.066)]
def lap(y): return ramp(y,lapel)[0]
ring('Jeogori',76,sorted(set([v[0] for v in torso]+[1.07,1.09,1.115,1.14,1.15,1.18,1.19,1.221,1.244,1.254,1.273,1.285,1.297,1.314,1.326,1.335,1.362])),chest)
neckTable=[
 (1.258,.043,.036,.063,.0),(1.280,.065,.048,.062,.0),
 (1.300,.073,.055,.057,.00),(1.325,.086,.059,.051,.0),(1.350,.091,.070,.035,.016),
 (1.366,.090,.078,.019,.032),(1.384,.084,.078,.007,.06),
 (1.398,.080,.072,.006,.10),(1.414,.071,.065,.005,.17),
 (1.427,.065,.061,.004,.28),(1.440,.058,.058,.003,.41),
 (1.452,.055,.056,.001,.56),(1.467,.054,.055,.000,.72),
 (1.485,.053,.054,-.001,.85),(1.495,.053,.054,-.002,.89),
 (1.510,.052,.055,-.003,.92),(1.534,.054,.060,-.007,1),(1.550,.055,.063,-.009,1)]
def neck(u,d):
    y,rx,rz,cz,w=d
    angle=abs(atan2(sin(u),cos(u)))
    sinew=g((angle-(.106+1.36*ease(1.30,1.57,y)))/.215)
    hollow=g(angle/.127)*g((y-1.337)/.035)
    muscle=g((y-1.435)/.11)*sinew
    delta=.0038*muscle-.005*hollow-.002*g((angle-.49)/.13)
    delta+=.0028*g((y-1.444)/.011)*g(angle/.28)
    x=sin(u)*(rx+delta);z=cz+cos(u)*(rz+delta)
    z-=.019*ease(1.36,1.329,y)*ease(.076,.039,abs(x))*ease(.02,.08,z)
    density=.927+.141*muscle-.10*g((angle-.54)/.23)-.18*hollow
    density-=.184*g((angle-(.39+1.31*ease(1.30,1.57,y)))/.19)*g((y-1.45)/.085)
    density-=.216*ease(1.41,1.486,y)*ease(1.6,.05,angle)
    density-=.105*ease(.034,.068,abs(x))*ease(1.48,1.411,y)
    density-=.20*ease(1.438,1.523,y)*ease(2.1,.62,angle)+.11*ease(1.386,1.342,y)
    return (x,y,z),dye('c29274',density,3.02),blend('Chest','Neck',w)
dense=[]
for h in sorted(set([r[0] for r in neckTable]+[1.42,1.433,1.446,1.459,1.473,1.48,1.5,1.516,1.526])):dense.append((h,*ramp(h,neckTable)))
ring('Neck and breast',68,dense,neck,'skin')
# Dominant right-over-left edge. A connected strip with separately bevelled linen / hem.
edge=[(-.001,-.037,'67503f'),(-.001,-.014,'947560'),(0,.002,'755950'),(.001,.005,'b99b84'),(.003,.006,bonewhite),(.021,.006,silk),
      (.024,.004,'baa28b'),(.025,.003,'6d5647'),(.0258,.007,'242620'),(.027,.009,hem),
      (.029,.010,'555b4b'),(.045,.010,robe),(.061,.008,hem),(.063,.006,'34382e'),
      (.064,.005,'62553e'),(.065,.004,'322f23'),(.067,.001,lining)]
# One continuous garment from lapel to turned standing collar and
# back to the opposite lapel. All coloured bands share the same edge.
def collar_point(i,row):
    w,d,c=edge[int(i)]
    wrap,s,y=row
    q=ease(1.356,1.456,y)
    fade=1 if s>0 else ease(1.291,1.365,y)
    width=w*(1-.34*q)
    x=s*(lap(y)+width)
    z=surface(x,y)+d+.004-.0035*ease(1.387,1.420,y)
    if s<0:z-=.001+.020*(1-fade)
    z+=.005*ease(1.286,1.331,y)*ease(1.401,1.345,y)
    z+=.0028*sin(y*34+3*width)*ease(1.303,1.144,y)
    arc=wrap>=0
    a=wrap if arc else 0 if s>0 else pi
    ht=1.479+.025*sin(a)
    radius=.063+d*.35+.5*w
    tx=radius*cos(a);tz=.026-(radius+.033)*sin(a)
    ty=ht-.92*w+.18*d
    at=1 if arc else ease(1.359,1.46,y)
    x=lerp(x,tx,at);z=lerp(z,tz,at)
    # Let the edge turn out gradually instead of forming a sharp barb.
    if not arc:
        z+=.021*sin(pi*at)+.005*ease(1.297,1.361,y)*(1-at)
        z+=.003*ease(1.27,1.37,y)*ease(1.45,1.387,y)
    y=lerp(y,ty,at)
    density=(.946+.059*sin(36*y+width*24))*(.84+.16*fade)
    return (x,y,z),dye(c,density),blend(wt(x,y),'Neck',at*.28)
rows=sorted(set([r[0] for r in lapel]+[1.05,1.108,1.138,1.163,1.174,1.19,1.215,1.23,1.246,1.259,1.288,1.312,1.32,1.329,1.34,1.375,1.388,1.397,1.407,1.419,1.43,1.436,1.44,1.451,1.455]))
rows=[(-1,1,h) for h in rows if h<1.46]+[(a,1,1.46) for a in np.linspace(0,pi,33)]+[(-1,-1,h) for h in rows[::-1] if 1.23<=h<1.46]
panel('Overlapping silk collar',range(len(edge)),rows,collar_point)

# Wide cut, lightly gathered over-sleeves, rolled cuffs and overlapping wrist bindings.
outerSleeve=[
(1.222,.054,.055,.000,'20231e'),(1.193,.082,.081,0,'22241f'),(1.174,.091,.087,.12,'272921'),
(1.171,.093,.089,.25,'22251f'),(1.174,.097,.092,.55,'535849'),(1.182,.097,.092,.63,hem),
(1.184,.096,.091,.64,'34392d'),(1.186,.096,.091,.66,robe),
(1.201,.094,.093,.65,'484c40'),(1.224,.089,.089,.68,robe),
(1.246,.087,.086,.74,robe),(1.266,.083,.086,.76,robe),(1.284,.081,.085,.77,robe),
# A continuous set-in sleeve. Last value is the angle of a swept section
# facing into the armhole, measured from the horizontal cutting plane.
(1.302,.080,.085,.78,robe,11),(1.319,.079,.085,.74,robe,22),
(1.336,.078,.084,.68,robe,33),(1.352,.077,.083,.62,robe,44),
(1.368,.076,.082,.56,robe,55),(1.382,.074,.080,.48,robe,65),
(1.397,.072,.078,.35,robe,74),(1.410,.071,.076,.25,robe,82),
(1.424,.068,.071,.16,robe,90),(1.433,.063,.063,.10,robe,97)]
underSleeve=[
(1.037,.035,.032,.00,'6a5846'),(1.034,.052,.050,.2,'886e5c'),(1.038,.064,.064,.3,'c2af98'),
(1.045,.070,.062,.49,'e1d1c1'),(1.057,.070,.066,.67,silk),(1.069,.061,.063,.74,'b8a08a'),
(1.079,.053,.055,.77,'a88c73'),(1.083,.068,.067,.82,'e6d1b9'),(1.090,.073,.067,.92,silk),(1.097,.073,.066,.97,silk),
(1.115,.069,.067,.81,'cebaa6'),(1.120,.064,.062,.74,'bcaa97'),(1.126,.059,.057,.68,'b29984'),
(1.132,.071,.068,.62,'eadccc'),(1.158,.070,.069,.64,'d9c8b5'),(1.19,.063,.068,.4,'a9907a'),(1.271,.058,.057,.0,'55483c')]
forearm=[(.847,.020,.022,.75),(.856,.025,.028,.84),(.895,.029,.030,.76),(.964,.034,.036,.85),(.993,.039,.041,.77),
        (1.005,.038,.040,.87),(1.031,.038,.039,1),(1.049,.036,.038,.91),(1.094,.036,.038,.63)]
bracer=[(.836,.025,.028,.66),(.837,.029,.032,.85),(.843,.030,.033,1),(.873,.030,.033,.83),(.934,.035,.038,.91),
 (.983,.041,.044,.88),(.995,.042,.045,.98),(.998,.041,.044,.96),(.999,.037,.039,.61)]
def arm(s,c):
    bone('Sleeve'+c,'Clav'+c,(.191*s,1.387,0))
    bone('Crown'+c,'Clav'+c,(s*.191,1.387,0))
    bone('Yoke'+c,'Clav'+c,(s*.191,1.387,0))
    A='Arm'+c; E='Elbow'+c; W='Wrist'+c; C='Clav'+c
    def armwt(x,y,z):
        # Protect the outside of the elbow and the compression fold against
        # the volume loss of direct blending between opposing bone frames.
        flex=y-.09*(z-.005)
        w=blend(A,'ArmFold'+c,ease(1.157,1.086,flex))
        w=blend(w,E,ease(1.095,1.024,flex))
        w=blend(w,'Forearm'+c,ease(1.063,.962,y))
        w=blend(w,'Radius'+c,ease(.992,.860,y))
        return blend(w,W,.36*ease(.873,.823,y))
    def sleeve(a,d,outer=True):
        y,rx,rz,r,col=d[:5]
        b=a*s
        if outer:
            t=cl((1.40-y)/.240); low=cl((1.29-y)/.106)
            # Draped folds fan away from the shoulder, shorter under the arm.
            h=.58*sin(6*b+2*t+.6*sin(3*b-1.1*t))+.32*sin(11*b-.3+1.4*t)+.21*sin(17*b-4*t)
            valley=g((sin(b*2.5+.9*t)-.5)/.42)
            lance=g((sin(b)-.35*t+.08)/(.10+.17*t))
            pinch=g((sin(b+.24*t)+.46*t+.06)/(.135+.045*t))
            pull=g((sin(b-.21*t)-.59)/(.08+.04*t))*ease(1.372,1.230,y)
            delta=.015*(.59 if y<=1.193 else r)*(h-.68*valley-.76*lance+.38-.96*pinch-.69*pull)
            y+=low*(.024*sin(b)-.007*cos(3*b+.17))-.003*r*h
            x=s*(.185+.019*t-.006*ease(1.372,1.43,y))+(rx+delta)*sin(a)
            z=(rz+delta)*cos(a)+.005*t
            # Sweep the grain over the deltoid into the back and upper chest.
            # Each side of the sleeve has different seam tension.
            if len(d)>5:
                theta=d[5]*pi/180
                arcR=.097
                edgeRadius=(rx+.72*delta)*sin(b)
                x=s*(.099+(arcR+edgeRadius)*cos(theta))
                y=1.284+(arcR+edgeRadius)*sin(theta)-.002*r*h
                z=(rz+.80*delta)*cos(a)+.002*cos(theta)
            seam=(d[5] if len(d)>5 else 0)/90
            stage=cl(seam+sin(b)*.024*sin(pi*seam))*3
            points=('Sleeve'+c,'Crown'+c,'Yoke'+c,C)
            index=min(2,int(stage))
            w=blend(points[index],points[index+1],stage-index)
            if seam==0:
                # The green hem loosens as the cotton shirt bunches up at the elbow.
                w=blend(w,A,.19*ease(1.293,1.171,d[0]))
                w=blend(w,'ArmFold'+c,.105*ease(1.227,1.153,y))
            if seam>.6:
                w=blend(w,wt(x,y),.8*ease(.65,1.04,seam))
            tone=1+.20*r*h-.095*r*valley-.168*r*lance-.22*r*pinch-.14*r*pull-.20*ease(-.2,-.92,sin(b))-.045*low
        else:
            t=(y-1.032)/.159
            h=.6*sin(7*b+3*t)+.5*sin(5*b+6*t+.3*sin(3*b))-.24*cos(12*b+8*t)
            dartA=g((sin(b+.6)-.12-1.22*(t-.5))/.19)
            dartB=g((sin(b-.7)+1.92*(t-.5))/.20)
            pleat=dartA*ease(.08,.55,t)+dartB*ease(1.1,.56,t)
            delta=.009*r*h-.010*r*pleat
            y+=r*(.021*cos(b+1.8*t)+.006*sin(3*b-.5*t)+.004*h)
            x=s*(.194+.006*sin(3*t))+(rx+delta)*sin(a)
            z=(rz+delta)*cos(a)+.004
            tone=1+.151*r*h-.18*r*pleat-.16*ease(-.36,-.87,sin(b))-.21*ease(1.135,1.193,y)
        return (x,y,z),dye(col,tone,2),w if outer else armwt(x,y,z)
    ring('Over sleeve '+c,42,outerSleeve,sleeve)
    ring('Rolled sleeve '+c,32,underSleeve,lambda a,d:sleeve(a,d,False))
    def bare(a,d):
        y,rx,rz,h=d
        x=.191*s+rx*sin(a); z=.012+.03*(.839-y)+rz*cos(a)
        return (x,y,z),dye(skin,h*(1+.04*sin(4*a)+.025*sin(7*a))),armwt(x,y,z)
    ring('Forearm '+c,20,forearm,bare,'skin')
    def leather(a,d):
        y,rx,rz,h=d
        x=.191*s+rx*sin(a); z=.012+.03*(.839-y)+rz*cos(a)
        return (x,y,z),dye('392c29',h*(1+.04*sin(6*a))),armwt(x,y,z)
    ring('Bow guard '+c,20,bracer,leather,'leather')
    for i,(y,thickness,diagonal,dip,col) in enumerate([
        (.852,.019,.003,.000,'554139'),(.878,.023,.011,.003,'47342d'),(.903,.021,.017,-.005,'523e36'),
        (.924,.019,.014,.001,'483731'),(.945,.021,.009,.000,'503e37'),(.966,.022,-.007,-.005,'493630'),
        (.985,.017,-.003,-.005,'574035'),(.903,.012,-.018,.003,'675044'),(.956,.008,.019,-.003,'725447')]):
        def braid(a,v):
            d,r,shade=v
            yy=y+thickness*d+diagonal*sin(a*s)+dip*cos(a)
            rx,rz,_=ramp(yy,bracer)
            rr=r+(.0023 if i>=7 else 0)
            x=.191*s+(rx+rr)*sin(a);z=.012+.03*(.839-yy)+(rz+rr)*cos(a)
            return (x,yy,z),dye(col,shade+.045*cos(a*3+i)),armwt(x,yy,z)
        ring('Layered guard binding '+c,20,[(-.55,-.001,.64),(-.46,.0018,1.08),(.32,.0015,.95),(.50,.0018,1.11),(.57,-.0004,.68)],braid,'leather')
for s,c in ((1,'L'),(-1,'R')):arm(s,c)

# Skinning is shared at the knee, while split tails below the belt follow each thigh.
def legwt(c,y,z=0):
    t='Thigh'+c; k='Knee'+c; a='Ankle'+c
    w=blend(t,'Hips',ease(.842,.960,y))
    w=blend(w,'KneeFold'+c,ease(.578,.482,y+.09*z))
    w=blend(w,k,ease(.518,.409,y+.09*z))
    return blend(w,a,ease(.159,.044,y))
pants=[
(.261,.035,.038,.000,.55,0),(.279,.053,.057,.001,.65,.18),(.290,.061,.067,.000,.75,.61),
(.300,.072,.077,.001,.97,.88),(.321,.090,.094,.003,1,.98),(.344,.098,.102,.003,1.00,1),
(.369,.098,.102,.003,.93,.90),(.398,.093,.102,.001,.95,.73),(.430,.091,.101,.004,.96,.66),
(.467,.089,.097,.014,.98,.55),(.483,.089,.098,.017,1,.55),(.501,.086,.099,.019,1.02,.55),(.523,.086,.097,.017,.99,.58),(.549,.085,.099,.010,1.00,.58),
(.601,.087,.099,.003,.91,.70),(.680,.089,.096,.001,.87,.7),(.738,.084,.093,.001,.72,.45),
(.786,.081,.091,-.002,.63,.24),(.838,.069,.088,-.003,.62,.12),(.902,.070,.089,.001,.5,.1),(.952,.067,.084,.000,.54,.0)]
def lower(s,c):
    def pant(a,d):
        y,rx,rz,cz,h,r=d
        b=a*s; t=(y-.32)*7
        f=.54*sin(6*b-5*t+sin(2*b+t))+.32*cos(10*b+3*t)+.18*cos(14*b-.42*t)
        q=.6*sin(4*b-1.6*t)+.4*cos(5*b+t)
        slack=r*(.011*f+.005*q)
        x=s*lerp(.099,.065,ease(.728,.921,y)) + (rx+slack)*sin(a)
        z=cz+(rz+slack)*cos(a)
        y+=r*(.017*q+.008*sin(b*2+.3))
        return (x,y,z),dye(trouser,h*(1.0+.15*f+.04*q-.11*ease(-.3,-.94,sin(b)))),legwt(c,y,z)
    ring('Gathered trousers '+c,32,pants,pant)
for s,c in ((1,'L'),(-1,'R')):lower(s,c)
def seat(a,y):
    rx,rz,k=ramp(y,[(.766,.069,.026,.6),(.787,.119,.066,.82),(.810,.136,.084,.84),(.85,.150,.093,.88),(.926,.145,.095,.82),(.973,.134,.094,.64)])
    x=rx*sin(a);z=rz*cos(a)-.002
    return (x,y,z),dye(trouser,k),blend('Hips','ThighL' if x>0 else 'ThighR',.73*ease(.927,.777,y)*(.66+.34*ease(.0,.09,abs(x))))
ring('Gusset',30,[.766,.778,.787,.799,.810,.826,.85,.878,.902,.926,.973],seat)
# Boots built from an asymmetrical last, rolled sole, a throat and paired stirrup straps.
shoe=[
 (.000,.048,.121,.060,.68,'594230'),(.001,.051,.127,.061,.71,'866747'),
 (.006,.052,.129,.061,.76,'97754e'),(.017,.052,.129,.061,.78,'8a6647'),
 (.020,.051,.128,.061,.78,'a18159'),(.021,.050,.127,.061,.77,'392821'),
 (.022,.049,.126,.061,.77,'211b1a'),(.026,.050,.126,.060,.77,'382b25'),
 (.038,.050,.124,.058,.81,'40312c'),(.050,.049,.118,.053,.86,'40312c'),(.056,.048,.110,.047,.87,'3b2e29'),
 (.062,.046,.091,.034,.87,'352e2a'),(.072,.044,.074,.019,.92,'322924'),(.087,.043,.056,.006,.95,'3a302a'),
 (.100,.042,.047,.001,.95,boot),(.112,.042,.046,.001,1,boot),(.127,.041,.045,.002,.98,'42342c'),
 (.144,.043,.045,.003,.97,boot),(.151,.044,.047,.004,.97,'352e28'),(.175,.045,.047,.006,.98,boot),
 (.226,.048,.051,.008,.98,'382e29'),(.250,.051,.055,.009,.99,'423630'),(.272,.052,.056,.010,.99,'382e29'),
 (.286,.055,.058,.010,.99,'211b18'),(.291,.051,.052,.010,.99,'28211e'),(.292,.045,.045,.010,.99,'221b18')]
def shoewt(c,y,z):
    w=blend('Knee'+c,'Ankle'+c,ease(.181,.057,y))
    return blend(w,'Toe'+c,ease(.099,.162,z))
def foot(s,c):
    def last(a,d):
        y,rx,rz,cz,power,col=d
        x=rx*spow(sin(a),power)
        z=cz+rz*spow(cos(a),power)
        x=x*(1-.075*g((z-.034)/.035))-.0028*s*g((z-.157)/.044)
        y+=(.016*ease(.129,.192,z)+.005*ease(-.05,-.068,z))*ease(.092,.026,y)
        x+=.097*s
        k=.96+.055*cos(5*a)+.018*sin(8*a)+.05*sin(3*a+y*51)
        return (x,y,z),dye(col,k),shoewt(c,y,z)
    ring('Leather boot '+c,30,shoe,last,'leather')
    ring('Outsole '+c,30,[(0,.0001,.0001,.061,1,'493324'),(0,.048,.121,.060,.68,'594230')],last,'leather')
    # Crossings climb around each calf, layered from ankle up.
    numbers=[row[:5] for row in shoe]
    for idx,(y,wid,slant,bend,shade) in enumerate([
        (.111,.009,.001,.004,'624932'),(.126,.014,-.006,.004,'8c6b47'),(.144,.011,.013,.002,'896642'),
        (.151,.013,-.017,.003,'75573c'),(.193,.013,.026,.006,'8d6743'),(.204,.013,-.024,-.006,'73573c'),
        (.246,.016,.017,-.002,'896647'),(.257,.015,-.011,.008,'835e3d'),(.277,.013,.003,.003,'785438')]):
        def wind(a,v):
            u,r,q=v
            h=y+wid*u+slant*sin(a*s)+bend*cos(a)
            x,z,cz,p=ramp(h,numbers)
            d=r+.00175*(idx%2)
            xx=.097*s+(x+d)*sin(a)
            zz=cz+(z+d)*cos(a)
            return (xx,h,zz),dye(shade,q+.06*cos(5*a)),shoewt(c,h,zz)
        ring('Leg bindings '+c,20,[(-.57,-.0005,.52),(-.44,.0018,1.04),(.37,.0019,.95),(.49,.0017,1.09),(.57,-.0006,.72)],wind,'leather')
    # Instep and toe wraps conform around the last.
    for k,(zz,angle,width) in enumerate([(.142,.13,.012),(.065,.38,.015),(-.023,-.57,.014)]):
        def instep(u,v):
            dx,dy,q=v
            lo=.019;hi=.119
            for trial in range(16):
                mid=.5*(lo+hi)
                _,rr,cc,_=ramp(mid,numbers)
                if abs(zz+angle*(mid-.03)+dx*width-cc)<rr:lo=mid
                else:hi=mid
            h=.020+(lo-.020)*sin(pi*u)
            z=zz+angle*(h-.03)+dx*width
            rx,rz,cz,p=ramp(h,numbers)
            ca=cl(abs(z-cz)/rz)**(1/p)
            xx=rx*sqrt(max(.00001,1-ca*ca))**p
            xx=xx*(1-.075*g((z-.034)/.035))
            # At the crown of each wrap all lines converge over the vamp.
            xx*=ease(.50,.48,min(u,1-u))
            x=.097*s-.0028*s*g((z-.157)/.044)+copysign(xx+dy*abs(cos(pi*u)),.50-u)
            h+=dy*sin(pi*u)+(.016*ease(.129,.192,z)+.005*ease(-.05,-.068,z))*ease(.092,.026,h)
            return (x,h,z),dye('846341',q+.043*sin(17*u)),shoewt(c,h,z)
        panel('Instep crossing '+c,24,[(-.55,-.001,.65),(-.44,.002,1.12),(.32,.0022,.92),(.46,.002,1.07),(.55,-.001,.59)],instep,'leather')
for s,c in ((1,'L'),(-1,'R')):foot(s,c)

# Two continuous half-skirt patterns. Vents open on the outside of the thighs.
# Every dyed edging uses the same thigh weights as the panel it belongs to.
def tails(s,c):
    bone('Apron'+c,'Thigh'+c,(s*.097,.905,0))
    bone('Fold'+c,'Thigh'+c,(s*.097,.905,0))
    def drape(u,t,layer):
        # s=1 is the over flap. White undercoat and olive gusset are cut longer.
        p=ease(0,1,t)
        a=u*pi

        rise=.024*cos(a)-.019*sin(a*2.3+.6)+s*.006
        start=.990
        end=(.552 if layer==0 else .505)+rise
        if layer==2:end=.489+.029*cos(a)
        y=lerp(start,end,t)
        openSkirt=ease(.991,.713,y)
        hemFlare=cl((.94-y)/.47)
        # Extra width just beyond the hip gives the seated pose room.
        baseX=ramp(y,[(.406,.244),(.550,.233),(.696,.220),(.804,.207),(.867,.198),(.908,.184),(.949,.161),(.990,.141)])[0]
        baseZ=ramp(y,[(.406,.146),(.591,.141),(.760,.136),(.870,.131),(.920,.119),(.990,.101)])[0]
        bias=-.024+.055*p if s==1 else -.009+.080*p
        if layer==1:bias-=.005
        inner=(.044*p-.004) if cos(a)<0 else bias
        if layer==1 and cos(a)>0:inner-=.011+.036*p
        if layer==1 and cos(a)<0:inner-=.006*p

        shift=inner+(baseX-inner)*spow(sin(a),.84)
        x=shift
        zz=spow(cos(a),.84)*baseZ
        zz-=.011*hemFlare*sin(a)
        # A few long pressed pleats and one strong rolled fold along the split.
        fold=.58*sin(9*a+.58*t+.45*s)+.26*cos(17*a+.4*t)-.2*sin(27*a+2*t)
        crease=-.9*g((a-.48+.18*t+.047*s)/.082)-1.04*g((a-2.81+.07*t)/.086)
        crease+=.73*g((a-.61+.12*t+.034*s)/.069)+.52*g((a-2.68+.07*t)/.088)
        r=(.0042+.0026*openSkirt)*fold+.0061*crease
        if layer==1:r-=.010
        if layer==2:r-=.015
        # Pressed fabric shade across the binding, strongest near the tucked waist.
        r+=.003*crease*cl((y-.55)/.27)
        x+=r*sin(a)
        zz+=r*cos(a)
        if cos(a)>0:
            zz+=(.006 if s==1 else -.004)*ease(.12,.02,abs(x))*ease(.71,.91,y)
        if layer==0:
            k=abs(a-pi*.5)
            x+=.007*ease(.36,.04,k)
            zz+=copysign(.028*p,cos(a))*ease(.36,.04,k)
        x*=s
        y+=.006*fold*t+.003*sin(5*a-3*t)*t
        # Waist remains fixed while the front of each panel rides over the knee.
        front=ease(.037,.111,zz)
        w=ease(.957,.783+.071*ease(-.095,.018,zz),y)
        w*=1-.15*ease(-.025,-.137,zz)*ease(.558,.805,y)
        lift=front*cl((y-.671)/.213)
        bend=ease(.026,-.070,zz)*cl((.781-y)/.274)
        right=blend('Thigh'+c,'Apron'+c,lift)
        right=blend(right,'Fold'+c,bend)
        bones=blend('Hips',right,w)
        if layer==1:
            color=silk
            gain=.76+.19*ease(.62,.515,y)
        elif layer==2:
            color='5e5640'; gain=.92
        else:
            color=robe if u<.50 else '3f463c'
            gain=1
        gain*=1.0+.148*fold+.12*crease-.22*ease(.907,.982,y)-.09*ease(.65,.51,y)
        return (x,y,zz),color,gain,bones
    for layer in (1,2,0):
        segments=[(.0,1,34)] if layer==1 else [(.355,.685,12)] if layer==2 else [(0,.493,19),(.507,1,19)]
        for start,end,N in segments:
            def cut(u,t):
                (x,y,z),color,h,bones=drape(u,t,layer)
                edge=min((u-start),(end-u))/((end-start)/N)
                if edge<.095 or t>.997: h*=.65
                elif edge<.23 or t>.986: h*=1.15
                elif edge<.45 or t>.957: h*=.88
                if layer==0 and edge<.56:
                    d=.0015 if edge>.09 else -.0023
                    x+=s*d*sin(pi*u)
                    z+=d*cos(pi*u)
                return (x,y,z),dye(color,h),bones
            widths=[0,.15,.34,.69]+list(range(1,N))+[N-.69,N-.34,N-.15,N]
            ts=[0,.055,.12,.19,.23,.27,.31,.36,.42,.48,.6,.72,.85,.95,.975,.991,1]
            panel('Split robe', [lerp(start,end,i/N) for i in widths],ts,cut,flip=s>0)
for s,c in ((1,'L'),(-1,'R')):tails(s,c)

# Layered wrap belt with diagonal and overlapping bands.
def belt(a,y,r):
    k=cl((1.06-y)/.13)
    rx=lerp(.148,.175,k)+r;rz=lerp(.110,.125,k)+r
    f=.0012*sin(a*5+y*8)+.0009*cos(9*a+12*y)
    x=(rx+f)*spow(sin(a),.89);z=(rz+f)*spow(cos(a),.89)
    return (x,y,z)
def beltw(a,d):
    y,r,h=d
    y+=.007*sin(2*a-.41)-.004*sin(a+.2)
    x,y,z=belt(a,y,r)
    return (x,y,z),dye('392922',h*(1+.03*sin(4*a))),wt(x,y)
ring('Obi',44,[(.943,-.013,.4),(.944,-.002,.69),(.951,.001,.85),(.981,-.001,.96),(1.01,.000,.97),(1.049,.001,.99),(1.061,.001,.88),(1.063,-.006,.72),(1.055,-.017,.6)],beltw)
for i,(center,wide,skew,phase,accent,col) in enumerate([
    (.968,.029,.003,.021,.002,'48332b'),(1.039,.029,.021,.011,.003,'503931'),
    (1.027,.019,-.06,-.005,.006,'723028'),(.992,.036,.009,-.02,.007,'523d31'),
    (.984,.013,.010,.018,.010,'702b25'),(1.051,.018,.023,.007,.007,'7a3026'),
    (.970,.012,-.014,.005,.011,'89322a')]):
    def wrapBelt(a,d):
        t,r,h=d
        y=center+wide*t+skew*.29*sin(a)+phase*.63*cos(a+.9)+.003*sin(a*3+i*.54)
        x,y,z=belt(a,y,r+accent)
        return (x,y,z),dye(col,h+.061*sin(a*7-t*2)-.033*cos(a*14)),wt(x,y)
    ring('Sash',44,[(-.60,-.0035,.64),(-.48,.000,.90),(-.39,.001,1.04),(.06,.002,.97),(.43,.001,1.11),(.55,-.001,.81),(.59,-.004,.60)],wrapBelt)

# Shoulder harness. Centre paths are specified as pattern landmarks in the bind pose.
# Double-burnished raised leather edges keep their highlights at grazing angles.
def band(name,points,width,side=(1,0,0),colour=strap,F=None,edge=False):
    p=vec(points)
    section=[(-.89,-.0030,.45),(-1,-.0019,.58),(-1,.0017,.63),(-.91,.0032,1.15),
             (-.83,.0034,1.04),(-.72,.0029,.80),(-.59,.0037,.99),(0,.004,1.01),
             (.61,.0036,.96),(.72,.003,.75),(.83,.0035,1.12),(.92,.0032,1.19),
             (1,.0016,.83),(1,-.0018,.61),(.9,-.003,.54)]
    data=[]
    for i,q in enumerate(p):
        t=norm(p[min(len(p)-1,i+1)]-p[max(0,i-1)])
        up=vec(side) if np.isscalar(side[0]) else vec(side[i])
        n=norm(np.cross(up,t));e=norm(np.cross(t,n))
        w=width if np.isscalar(width) else width[i]
        data.append((q,n,e*w*.5))
    def cut(u,j):
        i=int(u)
        v,h,k=section[i]
        p,n,e=data[j]; pt=p+e*v+n*h
        w=wt(pt[0],pt[1]) if F is None else F(pt,j)
        return pt,dye(colour,k+.045*cos(3.7*j-v*.44)),w
    panel(name,range(len(section)),range(len(points)),cut,'leather',wrap=True)
    # Soft puckering between the two stitch lines.
    if edge:
        for s in (-1,1):
            path=[p+.0040*n+e*.80*s for p,n,e in data]
            W=[wt(pt[0],pt[1]) if F is None else F(pt,j) for j,pt in enumerate(path)]
            tube(name+' welt',path,.00052,'936c4a',W,5,'leather')
main=[(.116,.982,.108),(.112,.991,.106),(.109,1.015,.101),(.102,1.053,.096),(.090,1.078,.104),(.069,1.104,.108),(.042,1.131,.116),
    (.023,1.151,.122),(.002,1.177,.124),(-.018,1.201,.125),
    (-.033,1.225,.126),(-.052,1.25,.124),(-.071,1.277,.118),
    (-.094,1.308,.104),(-.107,1.330,.097),(-.114,1.353,.090),
    (-.120,1.373,.085),(-.126,1.392,.078),(-.131,1.411,.064),
    (-.136,1.426,.046),(-.140,1.434,.022),(-.142,1.438,-.002),
    (-.142,1.434,-.023),(-.142,1.426,-.048),(-.142,1.410,-.073),
    (-.141,1.389,-.09),(-.139,1.364,-.106),(-.136,1.339,-.118)]
# Seat the leather on the shoulder blades, matching the yoke.
main=[(x,y+.016*ease(15,20,i)*ease(27,22,i),z+.010*ease(10,15,i)*ease(22,18,i)+.014*ease(13,15.6,i)*ease(19.6,17,i)-.012*ease(22,25,i)) for i,(x,y,z) in enumerate(main)]
def shoulder_w(pt,j):
    w=wt(pt[0],pt[1])
    if j>21:w=blend(w,'Chest',ease(22,27,j))
    return w
band('Quiver strap',main,.034,[(1,0,-.66*cl(-p[0]/.125)*ease(21,16,i)+.55*cl(p[0]/.096)) for i,p in enumerate(main)],F=shoulder_w,edge=True)
small=[(-.118,1.021,.041),(-.133,1.047,.042),(-.129,1.063,.059),(-.117,1.081,.081),(-.098,1.098,.097),(-.077,1.117,.11),(-.053,1.133,.119),(-.032,1.151,.125),(-.012,1.171,.129),(.008,1.192,.129)]
band('Side tie',small,.025,[(1,-.60,-.6*cl(-p[0]/.096)) for p in small],colour='422f28')
band('Return tail',[(-.151,1.163,.070),(-.144,1.182,.078),(-.136,1.223,.088),(-.125,1.273,.102),(-.116,1.3,.107),(-.11,1.321,.114),(-.105,1.34,.111)],[.002,.018,.020,.020,.020,.023,.024],(1,0,-.52),colour='583f34')
# A short adjustable attachment winds around the back to the quiver.
band('Back strap',[(.099,1.024,.092),(.124,1.019,.077),(.152,1.021,.052),(.167,1.022,.023),(.170,1.022,-.006),
    (.163,1.019,-.045),(.145,1.017,-.077),(.124,1.015,-.098),(.102,1.012,-.119),(.080,1.006,-.138),(.047,1.009,-.160)],.031,(0,1,0),colour='453029')
def buckle(label,pos,U,V,W,H,rad):
    O=vec(pos);u=norm(vec(U));n=norm(np.cross(u,vec(V)));v=norm(np.cross(n,u))
    b=wt(O[0],O[1])
    pts=[];col=[]
    rr=.0059
    for j,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for k in range(5):
            a=(j+k/4)*pi/2
            pts.append(O+u*((W*.5-rr)*sx+rr*cos(a))+v*((H*.5-rr)*sy+rr*sin(a)))
            col.append(dye(brass,1+.1*sin(2*a)+.18*(k==2)))
    tube(label,pts+pts[:1],rad,col+col[:1],b,9,'metal',ref=n,caps=False)
    tube(label+' bar',[O+u*x*W for x in(-.49,.49)],rad*.78,'996e4b',b,8,'metal')
    tube(label+' pin',[O+n*rad*.64,O+v*H*.28+n*rad*1.1,O+v*H*.54+n*rad*.59],[rad*.64,rad*.74,rad*.39],brass,b,8,'metal')
    for t in (-1,1):
        pos=O+u*t*W*.5
        ball('Stop',pos,(rad*1.17,rad*1.17,rad*1.17),'c18e5f',b,'metal',10,6)
buckle('Cross buckle',(.002,1.177,.134),(.78,.63,.04),(-.63,.78,.0),.043,.048,.0041)
buckle('Adjuster',(-.111,1.33,.122),(.94,.31,.46),(-.31,.96,-.34),.035,.051,.0037)
for pt in ((.075,1.098,.115),(.061,1.112,.120),(-.131,1.404,.103),(-.077,1.285,.126),(-.089,1.301,.123)):
    ball('Brass stud',pt,(.0032,.0032,.0025),'bd9266',wt(pt[0],pt[1]),'metal',10,6)

# Knotted cord, engraved pass and breeze-sensitive silk pendant.
# Pivots are on the belt, with swing angles driven by the thigh (see fabric.js).
anchor=(.116,.963,.123)
tag=(.076,.954,.139)
bone('Tassel','Hips',anchor)
bone('Fringe','Tassel',(.148,.821,.142))
bone('Token','Hips',tag)
def fringe(u,d):
    y,x,z,rx,rz,a,c=d
    side=.5*(1+sin(8*u+y*11.7));v=spow(sin(u),.62)
    t=.7*sin(3*v+y*6)+.3*cos(9*v+y*10)
    xx=cos(a)*rx*v+sin(a)*rz*spow(cos(u),.82)
    zz=-sin(a)*rx*v+cos(a)*rz*spow(cos(u),.82)
    h=.93+.088*side+.119*t+.044*sin(35*u)+.11*cos(u*2.3)
    px=x+xx;pz=z+zz+.004*t
    return (px,y+v*.008*ease(.79,.668,y),pz),dye(c,h),blend('Tassel','Fringe',ease(.876,.763,y))
ring('Silk tail',32,[
(.653,.159,.145,.002,.001,.49,'52231f'),(.654,.159,.145,.029,.005,.49,'571d1a'),
(.656,.159,.145,.030,.006,.49,'7e2721'),(.661,.159,.145,.030,.006,.47,'902f23'),
(.668,.158,.144,.030,.006,.47,'8b2a23'),(.682,.158,.144,.029,.007,.43,'952e25'),
(.72,.156,.143,.029,.007,.42,'923026'),(.77,.153,.144,.028,.008,.43,'8f2c25'),
(.821,.148,.142,.025,.009,.42,'9c342a'),(.866,.142,.140,.020,.010,.46,'a2382b'),
(.898,.133,.139,.015,.010,.57,'912b20'),(.915,.13,.137,.009,.008,.64,'6c201b'),
(.921,.128,.136,.010,.009,.70,'68241e'),(.926,.125,.131,.004,.004,.67,'4e1d18')],fringe)
tube('Pass tie',[(.109,.978,.112),anchor,(.117,.952,.129),(.118,.942,.131),(.122,.929,.134),(.126,.921,.136)],
    [.003,.005,.004,.003,.004,.005],'793126',['Hips','Hips',{'Hips':.58,'Tassel':.42},'Tassel','Tassel','Tassel'],9)
for pos,r,col,mat in [((.121,.938,.133),.008,'7c241c','cloth'),((.123,.930,.134),.006,'a47240','metal'),
    ((.126,.92,.136),.009,'983226','cloth'),((.128,.911,.137),.010,'812719','cloth')]:
    ball('Knot bead',pos,(r,.8*r,r),col,'Tassel',mat,12,7)
# Wrapped sash gathered at the right side of the crossed strap.
tube('Square knot',[(.094,.982,.111),(.094,.995,.120),(.106,1.000,.124),(.123,.992,.113),(.124,.976,.107),(.117,.966,.126),(.099,.966,.131),(.092,.979,.12)],
     [.014,.012,.016,.014,.010,.013,.010,.010],['6a241c','7a291f','8a2d22','742720','632118','73261e','8e2e24','792920'],'Hips',11)
tube('Knot winding',[(.111,1.007,.113),(.114,.993,.132),(.113,.982,.137),(.106,.967,.133),(.10,.964,.122)],
     [(.010,.007),(.015,.011),(.014,.010),(.014,.010),(.012,.008)],['5d1f18','8e3026','893325','76291d','451912'],'Hips',11,ref=(1,.17,-.13))
tube('Token loop',[(.103,.982,.136),(.082,.987,.147),(.073,.978,.145),tag,(.078,.925,.152),(.078,.906,.157),(.079,.897,.158)],
    [.003,.003,.003,.0034,.003,.0027,.0024],'903124',['Hips']*3+[{'Hips':.57,'Token':.43}]+['Token']*3,8)
for y,r,col,mat in [(.944,.004,oldgold,'metal'),(.934,.0077,jade,'wood'),(.924,.0048,'d7af76','metal'),(.916,.004,'872c23','cloth')]:
    ball('Jade bead',(.077,y,.151),(r,r,r),col,'Token',mat,13,8)
O=vec((.079,.870,.155)); U=norm(vec((1,.067,-.19))); N=norm(vec((.19,.014,1))); V=norm(np.cross(N,U)); N=norm(np.cross(U,V))
def stamp(x,y,z):return O+x*U+y*V+z*N
def tablet(u,v):
    p,z,col=v
    pts=[(-.018,-.037),(.018,-.037),(.022,-.033),(.022,.033),(.018,.037),(-.018,.037),(-.022,.033),(-.022,-.033)]
    x,y=pts[int(u)]
    return stamp(x*p,y*p,z),dye(col,1+.06*cos(u*3)), 'Token'
panel('Pass',range(8),[(.001,-.005,'9d754c'),(.88,-.005,'886644'),(1,-.004,'604027'),(1,.003,'67452c'),
    (.93,.005,'bc915e'),(.87,.005,'987047'),(.84,.0046,'70492e'),(.80,.0046,'a87e51'),(.47,.0046,'b88a5b'),(.001,.0046,'ac8051')],tablet,'wood',wrap=True)
for line in [
    [(-15,-7),(-5,12),(4,-5)], [(-6,-8),(4,6),(15,-8)], [(-11,-11),(-5,1),(-1,-7)],
    [(5,-4),(8,-1),(12,-6)], [(-14,-14),(11,-14)], [(-10,-17),(14,-17)]]:
    tube('Mountain stamp',[stamp(x*.001,y*.001,.00468) for x,y in line],.0011 if len(line)>2 else .00048,'382722','Token',6,'wood')
for y in (-.030,.030):
    ball('Pass peg',stamp(0,y,.005),(.003,.003,.0016),oldgold,'Token','metal',10,6)
tube('Token bottom',[stamp(0,-.030,.006),stamp(0,-.038,.005),stamp(0,-.042,.002),stamp(.001,-.047,.002),stamp(.002,-.053,.001)],
    [.0017,.002,.0023,.0036,.0011],'7e271e','Token',8)

"""The bowyer: metric grip sockets, laminated recurve, quiver and hands.

All control points are original, measured against the two supplied paintings.
Use python build.py gear to isolate the equipment while editing.
"""
from geo import *
from functools import lru_cache

V = lambda a: np.asarray(a, dtype=float)
def norm(v): return v/np.linalg.norm(v)
@lru_cache(maxsize=None)
def rgb(h): return V(tuple(bytes.fromhex(h.lstrip('#'))))
def tint(h,f=1): return tuple(np.clip((rgb(h) if isinstance(h,str) else V(h))*f,0,255))
def grid(name, rings, cols, wts, mat='wood', flip=False, caps=True):
    n=len(rings[0]); m=len(rings)
    faces=[]
    for j in range(m-1):
        for k in range(n):
            u=j*n+k; v=j*n+(k+1)%n
            faces.append((u,v,v+n,u+n))
    if caps:
        for k in range(1,n-1):
            u=(m-1)*n
            faces.extend([(0,k+1,k),(u,u+k,u+k+1)])
    if flip: faces=[f[::-1] for f in faces]
    weights=wts if isinstance(wts,(str,dict)) else [w for row in wts for w in row]
    mesh(name,np.array(rings).reshape(-1,3),faces,np.array(cols).reshape(-1,3),weights,mat=mat)
def ring_geom(name, origin, direction, axis, rows, weight, mat='leather', n=16, grain=.03, stripe=0, caps=True):
    """Turned surfaces and hollow rims. Rows (distance,radius1,radius2,color)."""
    k=norm(V(direction)); i=norm(V(axis)-np.dot(k,axis)*k); j=np.cross(k,i)
    rings=[];cols=[]
    for a,b,c,h in rows:
        ps=[];cs=[]
        for l in range(n):
            t=l*2*pi/n
            ps.append(origin+a*k+b*cos(t)*i+c*sin(t)*j)
            f=1+grain*(.7*sin(7*t+a*39)+.3*sin(13*t-a*133)+.66*sin(3*t+a*13)) + stripe*cos(t)
            cs.append(tint(h,f))
        rings.append(ps); cols.append(cs)
    grid(name,rings,cols,weight,mat,caps=caps)

# Anatomical frame. Straight fingers point along +Z, +Y is the thumb edge.
# Ring and finger lengths are authored in millimetres for easier editing.
FINGERS=[
    # name, dorsal X, lateral Y, base Z, segment lengths, radius
    ('Index', 0,30,89,(40,23,19),9.9),
    ('Middle',.9,9,93,(43,26,20),10.2),
    ('Ring',-.1,-12,89,(40,24,19),9.6),
    ('Little',-2.7,-31,81,(32,18,17),8.6),
    ('Thumb',-9,15,21,(34,31,25),12.4),
]
def make_hand(s):
    lr='L' if s>0 else 'R'; wrist='Wrist'+lr; lower='Elbow'+lr
    base=V((s*.191,.839,.012))
    def at(x,y,z): return base+V((s*x,-z,y))*.001
    def w(a,b,t):return {a:1-t,b:t}
    rows=[
        # z, thick, wide, palm offset, shift, glove
        (-15,22,27,0,0,'271c1b'),(-9,25,30,0,0,'42312d'),(-3,26,31,0,0,'584239'),
        (3,25,31,-.5,0,'3c2b29'),(8,24.5,30,-1,0,'281e1b'),(11,24,31,-1,-.2,'44322c'),
        (17,23,33,-1,-.3,'352826'),(25,22,36,-1,0,'44332e'),(37,21,39,-1,-.7,'463530'),
        (51,19,41,.5,-.5,'503e37'),(68,16.5,42,1,-.4,'44352f'),(78,14.5,42,1,-.3,'514039'),
        (84,13,41,.4,0,'60483e'),(88,11,39,.2,.5,'3a2c29'),(91,8,37,0,.5,'251a19')]
    rings=[];cols=[];weights=[]; n=32
    for z,h,r,dx,dy,c in rows:
        ps=[];cs=[];ws=[]
        for a in range(n):
            t=2*pi*a/n
            sx=cos(t); sy=sin(t)
            def pow0(x,p): return np.sign(x)*abs(x)**p
            y=dy+r*pow0(sy,.76)
            # Broad knuckle ridge and individual metacarpal planes.
            f=min(1,max(0,(z-24)/58))
            v=cos((y-9)*pi/10.5)
            x=dx+h*pow0(sx,.86)+f*(max(0,sx)**.4*1.3*v-2.1*(y/40)**2)
            zz=z+f*(-.007*(y-9)**2+1.1*v)
            ps.append(at(x,y,zz))
            cs.append(tint(c,1+.12*sx+.07*sin(6*t+z*.21)+.06*sin(13*t+z*.013)+f*.095*v))
            ws.append(w(lower,wrist,max(0,min(1,.6+z*.045))) if z<11 else wrist)
        rings.append(ps);cols.append(cs);weights.append(ws)
    grid('Wrapped palm '+lr,rings,cols,weights,'leather',s<0)
    # Overlapped leather cuff, biased binding and a worn rolled hem.
    for k in range(2):
        ps=[];cs=[];ws=[]
        for i in range(n+1):
            t=i*2*pi/n
            zz=4+10*k+3*sin(t-.4)+1.1*sin(2*t)
            # Match the cuff's superellipse so the welting never sinks into it.
            width=np.interp(zz,[r[0] for r in rows],[r[2] for r in rows])
            depth=np.interp(zz,[r[0] for r in rows],[r[1] for r in rows])
            dx=np.interp(zz,[r[0] for r in rows],[r[3] for r in rows])
            ps.append(at(dx+(depth+.32)*pow0(cos(t),.86),(width+.32)*pow0(sin(t),.76),zz))
            cs.append(tint('735348' if k==0 else '5a4037',1+.17*cos(t)+.09*sin(i)))
            ws.append(w(lower,wrist,max(0,min(1,.6+zz*.045))) if zz<11 else wrist)
        tube('Cuff welting',ps,.00112,cs,ws,6,mat='leather',caps=False)
    # Fine cut seams picked out along the two side panels of the glove.
    # Their stitches interpolate directly on the rolled hand surface.
    for sign in (-1,1):
        path=[];thread=[]
        for row in (6,7,8,9,10,11,12):
            k=(4*sign)%n
            bias=V((s*.00032,0,sign*.00016))
            path.append(rings[row][k]+bias)
            thread.append(rings[row][(k-sign)%n]+bias)
        tube('Palm seam',path,.00060,'261d1d',wrist,5,'leather')
        for j in range(len(thread)-1):
            a0=thread[j]
            a1=thread[j+1]
            for k in range(2):
                start=a0+(a1-a0)*(.5*k+.055)
                end=a0+(a1-a0)*(.5*k+.362)
                tube('Glove stitch',[start,end],.00040,'8b6951',wrist,4,'leather')
    # Continuous finger sheaths with blended joint rolls and inset nails.
    for order,(finger,x0,y0,z0,lens,rad) in enumerate(FINGERS):
        thumb=finger=='Thumb'; a,b,c=lens
        jnames=[finger+str(j+1)+lr for j in range(3)]
        offsets=(0,a,a+b)
        for j in range(3):
            bone(jnames[j],jnames[j-1] if j else wrist,at(x0,y0,z0+offsets[j]))
        def W(z):
            for j,loc in enumerate(offsets):
                d=6.2 if j==0 else 5.3
                if z<loc+d:
                    if z<=loc-d:return jnames[j-1] if j else wrist
                    return w(jnames[j-1] if j else wrist,jnames[j],.5+.5*(z-loc)/d)
            return jnames[2]
        if thumb:
            start=[(-11,1.15,'352520'),(-2,1.32,'4e3b35'),(9,1.50,'43312c'),
                   (15,1.42,'2e201c'),(17,1.36,'694437'),(19,1.28,'b57a5c'),(24,1.12,'c98d6a')]
        else:
            start=[(-9,.96,'352824'),(-4,1.04,'473733'),(0,1.05,'53423a'),
                   (4,1.02,'6f5449'),(6,.99,'2c1f1d'),(7,.975,'97674f'),
                   (11,.965,'c48b6b'),(18,.92,'cc916e'),(a*.68,.885,'bd8165')]
        f=a+b
        stations=start+[(a-5,.916,'b77b60'),(a-2,.96,'cb8d6b'),(a,.977,'d29570'),
            (a+3,.942,'c68867'),(a+6,.881,'b77a5d'),(a+b*.52,.827,'ca8c69'),
            (f-4,.84,'b77b61'),(f-1,.864,'cd8d6a'),(f+2,.856,'c98a68'),
            (f+5,.812,'be8066'),(f+c*.53,.81,'cf926e'),(f+c*.78,.732,'c98765'),
            (f+c*.91,.534,'c58768'),(f+c,.16,'bd7f64')]
        rings=[];cols=[];weights=[]
        for z,d,h in stations:
            ps=[];cs=[];ws=[]
            for k in range(12):
                t=2*pi*k/12
                radius=rad*d
                tend=.8*max(0,(z-f)/c)
                xx=x0+radius*cos(t)-tend
                yy=y0+radius*sin(t)*(.96 if thumb else .955)
                ps.append(at(xx,yy,z0+z))
                plane=1+.105*cos(t)+.062*sin(3*t+z*.047)-.089*sin(t)**4+.035*sin(k*1.5+z*.2)
                # Dorsal ridges catch a narrow light, while the joint folds
                # stay in warm half-tone on the palmar side.
                crease=1-(.18*max(0,-cos(t))+.075*abs(sin(t))) if z in (a-2,a+3,f-1,f+2) else 1.
                cs.append(tint(h,plane*crease))
                ws.append(W(z))
            rings.append(ps);cols.append(cs);weights.append(ws)
        grid(finger+lr,rings,cols,weights,'skin',s<0)
        # low arched almond nail, slightly brighter at the free edge
        ps=[];cs=[];fs=[]
        for m,(p,r,g) in enumerate([(.27,.36,'b67a61'),(.33,.56,'ca8d74'),(.68,.56,'d3987d'),(.80,.49,'dfaa8d'),(.89,.30,'d1967c')]):
            for i in range(7):
                f0=(i-3)/3
                rr=float(np.interp(f+p*c,[r0[0] for r0 in stations],[r0[1] for r0 in stations]))
                xx=x0-.8*p+rad*sqrt(rr**2-(r*f0)**2)+.45
                ps.append(at(xx,y0+rad*f0*r,z0+f+p*c))
                cs.append(tint(g,1-.13*f0*f0))
                if m>0 and i>0:
                    j=len(ps)-1; fs.append((j-8,j-7,j,j-1) if s==1 else (j-1,j,j-7,j-8))
        mesh('Nail '+finger+lr,ps,fs,cs,jnames[2],mat='skin')
        if s<0 and (thumb or order==0):
            # Matched horn thumb ring and bronze index guard. Thick flared
            # release lip on the thumb, indexed to the second phalanx.
            r=rad*.001
            if thumb:
                proto=[(3,.90,'261e1c'),(4,1.09,'91704d'),(5,1.14,'b8915f'),(6,1.10,'684931'),
                       (7,1.07,'513b2d'),(16,1.08,'755339'),(18,1.12,'af8050'),(20,1.19,'c49a64'),
                       (22,1.17,'8f693e'),(23,.90,'553d2e')]
            else:
                proto=[(7,.79,'523b29'),(8,.96,'a07b51'),(9,.98,'b2885b'),(15,.97,'866241'),(16,.83,'c0a174')]
            zbase=a if thumb else 7
            ring_geom('Gakji' if thumb else 'Bronze guard',at(x0,y0,z0+zbase),(0,-1,0),(1,0,0),
                     [(k*.001,rr*r,rr*r,h) for k,rr,h in proto],jnames[1 if thumb else 0],'metal',20,.075,.05)
for side in (1,-1): make_hand(side)
# Asiatic reflex recurve. Handle remains a solid body. Twelve free beam
# stations per limb receive the inextensible-string solution from gear.js.
grip=V((.162,.767,.012))
bone('Bow',None,grip)
mark=.041
# arclength station y, depth z, half-width x, half-thickness in bend plane (mm)
profile=V([
    (90,0,15.5,16.2),(129,8,17,15),(175,21,19,12),(220,24,18.2,10.5),
    (278,20,17,9.7),(340,6,15.7,9.1),(400,-26,14.4,8.6),(460,-90,13.2,8.4),
    (516,-126,11.7,8.2),(555,-145,10.1,8.8),(589,-154,9.5,9.2),
    (625,-156,8.6,9.1),(658,-138,6.8,7.2)])*.001
idx=np.arange(len(profile))
def interp(i):
    # Cardinal spline through the manually profiled arch.
    j=min(len(profile)-2,max(0,int(i)));t=i-j
    A,B=profile[j],profile[j+1]
    m=(B-profile[j-1])*.5 if j else B-A
    n=(profile[j+2]-A)*.5 if j+2<len(profile) else B-A
    return A+(B-A)*t*t*(3-2*t)+t*((1-t)**2*m-t*(1-t)*n)

for side in (1,-1):
    tag='U' if side>0 else 'D'
    def center(t):
        y,z,_,_=interp(t)
        return grip+V((0,mark+side*y,z))
    def seat(t):
        a=int(t);f=t-a
        return {'Bow'+tag+str(a):1-f,'Bow'+tag+str(a+1):f} if f else 'Bow'+tag+str(a)
    for i in idx: bone('Bow'+tag+str(i),'Bow',center(i))
    # Cross section of a laminated bow. Rounded bevels enclosing a broad
    # black lacquered belly, ox horn pinstripes and a chestnut backing.
    def beam(name,stations,kind='core',mat='wood',caps=True):
        rings=[];cols=[];ws=[]
        for ip,(t,f,h) in enumerate(stations):
            c=center(t); up=norm(center(t+.001)-center(t-.001))
            i=V((1,0,0)); j=np.cross(up,i)
            w,r=interp(t)[2:]
            ps=[];cs=[]
            for k in range(20):
                a=k*pi/10
                x=np.sign(cos(a))*abs(cos(a))**.63
                z=np.sign(sin(a))*abs(sin(a))**.74
                ps.append(c+f*(w*x*i+r*z*j))
                edge=1.17 if k in (1,9,11,19) else .78 if k in (0,10) else 1
                base=h
                if kind=='core' and t<10.25:
                    if k in (0,10): base='493226'
                    if k in (1,9,11,19): base='604332'
                    if side*z>0 and k not in (1,9,11,19): base='261f21'
                cs.append(tint(base,edge*(1+.053*sin(13*t+1.3*k)+.04*sin(t*2+k*1.4))))
            rings.append(ps);cols.append(cs);ws.append([seat(t)]*20)
        grid(name+tag,rings,cols,ws,mat,caps=caps)
    beam('Lacquered limb',[(i,1.,('443029' if i<10.2 else '6e4f3c' if i<11 else 'b79268')) for i in np.arange(0,12,.25)]+[(11.91,.97,'c8a177'),(12,.72,'9e794f')])
    # Warm pale horn panels and dark bindings punctuate both limbs.
    beam('Horn inlay',[(2.34,1.012,'24191a'),(2.37,1.037,'8c6b4d'),(2.40,1.041,'cca77d'),
            (2.47,1.041,'bc9168'),(2.55,1.041,'b88a62'),(2.8,1.045,'c99f77'),
            (3.2,1.04,'b99064'),(3.6,1.038,'cba27a'),(3.81,1.045,'ba9063'),
            (3.85,1.054,'e1c39c'),(3.88,1.023,'8f6b4d'),(3.9,1.018,'372422')],'inlay','wood',False)
    for t,k,f,c1,c2,c3 in [
        (.12,.76,1.09,'231d1b','543a32','7c5141'),
        (.92,.31,1.052,'2c2121','392d2c','746059'),
        (2.19,.17,1.081,'261917','412e27','986b4c'),
        (3.88,.095,1.064,'302120','4b322a','a87042'),
        (9.66,.58,1.14,'241914','6d3026','94422f'),
        (10.31,.31,1.12,'35211e','4c3227','82503d'),
        (10.74,.36,1.09,'2c211f','4a3630','6d5748')]:
        beam('Binding',[(t+k*u,v,c) for u,v,c in [(0,.999,c1),(.08,f,c3),(.15,f+.01,c2),(.81,f,c2),(.9,f,c3),(1,1.,c1)]],
                 'wrap','leather',False)
    anchor=grip+V((0,mark+side*.625,-.165))
    # Wrapped tip loops and served centre. String bones are local +Y lines
    # with a time-varying rotation about the nocking point.
    P=grip+V((-.019,.055,-.165))
    name='String'+tag
    bone(name,'Bow',P)
    axis=anchor-P; ln=np.linalg.norm(axis)
    ring_geom('Silk string',P,axis,(1,0,0),[
        (0,.00135,.00135,'694932'),(.003,.00135,.00135,'be9259'),(.005,.00138,.00138,'422b21'),
        (.007,.0018,.0018,'b78346'),(.009,.0017,.0017,'d6ae72'),(.011,.0014,.0014,'291e1b'),
        (.036,.00133,.00133,'362526'),(.064,.00126,.00126,'50392d'),(.068,.00106,.00106,'18151b'),
        (.25,.00106,.00106,'403733'),(.42,.00105,.00105,'302829'),(ln-.04,.00107,.00107,'403333'),
        (ln-.036,.0013,.0013,'241816'),(ln-.008,.00142,.00142,'5f412e'),(ln,.00195,.00195,'372623')],name,'cloth',8,.08)
    tube('Nock loop',[anchor+V((u*.0092,v*side*.002,z*.011)) for u,v,z in [(0,-1,0),(.9,0,.4),(1,1,1),(.64,1,1.7),(0,1,1.98),(-.64,1,1.7),(-1,1,1),(-.89,0,.4),(0,-1,0)]],
            .00182,'251a18','Bow'+tag+'11',6,'leather',caps=False)

# Sculpted central grip; narrow sight window just above the knuckles.
ring_geom('Gakgung grip',grip,(0,1,0),(1,0,0),[
    (-.053,.013,.014,'2c201e'),(-.049,.015,.016,'3a2821'),(-.047,.0159,.0165,'4e352a'),
    (-.046,.0148,.0155,'2f211e'),(-.031,.0143,.015,'3c2720'),(.011,.0143,.015,'563b30'),
    (.032,.0141,.0149,'694737'),(.045,.0147,.0148,'3e2c24'),(.048,.0143,.0142,'35271f'),
    (.07,.0139,.0151,'402e29'),(.08,.015,.016,'291e21'),(.112,.0159,.017,'45322b'),
    (.127,.0156,.0165,'37251f'),(.132,.014,.014,'211915')],'Bow','leather',20,.065)
# Strip wraps under the palm. Their spiral overlap reveals thin worn seams.
for j in range(9):
    h=-.046+.010*j
    rows=[];cols=[]
    for m,f,t in [(0,.0143,'1d1816'),(.12,.0156,'885e47'),(.20,.0158,'604337'),(.89,.0152,'4f372d'),(1,.0146,'33241f')]:
        ps=[];cs=[]
        for i in range(16):
            a=pi*i/8
            y=h+.010*m-.003*sin(a)
            ps.append(grip+V((f*cos(a),y,-(f+.0008)*sin(a))))
            cs.append(tint(t,1+.075*sin(j*21+i*3)))
        rows.append(ps);cols.append(cs)
    grid('Rawhide spiral',rows,cols,'Bow','leather',caps=False)
for y in (-.050,.085,.103):
    ring_geom('Horn ferrule',grip,(0,1,0),(1,0,0),
        [(y+a*.001,r*.001,(r+.8)*.001,h) for a,r,h in [(0,14,'201917'),(.8,16.7,'433735'),(2.5,17,'605148'),
         (5,17.1,'352e2b'),(13,17.2,'292528'),(14.5,17.5,'896d51'),(16,16.8,'47362e'),(17,15.3,'2f2925')]],'Bow','metal',16,.056)
# Horn rest supporting a shaft of 4.5 mm radius.
tube('Arrow shelf',[grip+V((x,.048,.002)) for x in [-.010,-.018,-.0225,-.024]],
     [(.0036,.006),(.003,.0058),(.0027,.004),(.001,.002)],['3d221b','775038','865639','342820'],'Bow',10,'wood',ref=(0,1,0))
# Vermilion silk pendant. Its axis is suspended under the lower limb.
hanger=grip+V((-.016,mark-.278,.020))
bone('Silk','BowD4',hanger)
tube('Lanyard loop',[grip+V((-.017*cos(t),mark-.278,.020+.011*sin(t))) for t in np.linspace(0,2*pi,17)],.0019,'62271f','BowD4',7,'cloth',caps=False)
tube('Pendant cord',[hanger+V((x,-y,z)) for x,y,z in [(0,0,0),(-.003,.014,.003),(.003,.033,.002),(0,.052,0),(0,.065,0)]],
     [.0018,.0023,.0026,.0024,.003],'802823','Silk',7,'cloth')
for y,r,h,m in [(.038,.006,'7f2d26','cloth'),(.050,.0069,'ba9259','metal'),(.06,.0056,'61261f','cloth')]:
    ball('Pendant knot',hanger+V((0,-y,0)),(r,r*1.06,r),h,'Silk',m,10,6)
rings=[];cols=[]
for z,r,h in [(.061,.004,'641c1e'),(.063,.007,'982f2a'),(.071,.009,'77201d'),(.103,.011,'88261f'),(.175,.0145,'76221e'),(.205,.0168,'641d20'),(.209,.016,'40131a')]:
    ps=[];cs=[]
    for i in range(32):
        t=i*pi/16;f=(z-.061)/.15
        a=t+f*.43
        rr=r*(1+.09*sin(12*t+f)+.045*cos(9*t+f))
        ps.append(hanger+V((rr*cos(a)+.007*f**2,-z-.004*cos(t*5)*f**3,rr*sin(a)+.013*f**1.7)))
        cs.append(tint(h,1+.22*sin(12*t+f)+.15*cos(8*t+f)))
    rings.append(ps);cols.append(cs)
grid('Silk tassel',rings,cols,'Silk','cloth')

# One live arrow controlled at its nock, and a staggered fan of shafts in a
# leather tube. Cross-sections are defined in the shaft's own material frame.
def arrow(start,direction,weight,spin=0,live=False):
    k=norm(V(direction))
    raw=V((1.,0.,0.))
    i=norm(raw-k*np.dot(k,raw)); j=np.cross(k,i)
    def axial(d,r=0,t=0):
        return start+d*k+r*(cos(t)*i+sin(t)*j)
    shaft=[(.002,.0055,.0056,'483328'),(.004,.0057,.0058,'77563b'),(.013,.0052,.0052,'513628'),
           (.015,.0059,.0059,'302422'),(.0168,.0061,.0061,'835e3d'),(.018,.0055,.0055,'bd9868'),
           (.020,.005,.005,'412d23'),(.029,.00465,.0047,'6f4832'),(.047,.0045,.0045,'563828'),
           (.122,.0045,.0045,'6b4630'),(.132,.0048,.0048,'302223'),(.14,.0049,.0049,'7e3225'),
           (.142,.0047,.0047,'c78d50'),(.145,.0045,.0045,'3e2a20')]
    if live:
        shaft.extend([(.17,.0045,.0045,'69432d'),(.32,.00445,.00445,'7b5034'),(.55,.00445,.00445,'64422d'),
                (.716,.00448,.00448,'815c3b'),(.737,.0045,.0045,'4d3023'),(.739,.0049,.0049,'ae783c'),
                (.746,.00495,.00495,'6f2719'),(.750,.00493,.00493,'351e1c'),(.758,.00455,.00455,'825536')])
        for h in (-1,1):
            # Pairs of narrow ears define the slot for the centre serving.
            tube('Nock',[axial(p)+i*h*u for p,u in [(-.004,.0036),(-.002,.0034),(.003,.0033),(.006,.0027)]],
                   [(.0013,.0031),(.0019,.0038),(.0023,.004),(.0025,.004)],['cf9e62','9e6f45','5c402e','503525'],weight,8,'wood',ref=i)
        ring_geom('Broadhead socket',start,k,i,[(.749,.0051,.0051,'423932'),(.752,.0055,.0055,'cabc9e'),
              (.755,.0052,.0052,'655c54'),(.758,.0051,.0051,'7d756a'),(.772,.0047,.0047,'aaa699')],weight,'metal',10,.04)
        rows=[];cols=[]
        for p,w,r in [(.76,.0047,.0047),(.767,.011,.0046),(.77,.0114,.00455),(.802,.005,.0022),(.82,.0004,.00035)]:
            rows.append([axial(p)+w*x*i+r*y*j for x,y in [(1,0),(.8,.16),(.13,.72),(0,1),(-.13,.72),(-.8,.16),(-1,0),(-.8,-.16),(-.13,-.72),(0,-1),(.13,-.72),(.8,-.16)]])
            cols.append([tint(h) for h in ['e5d2b4','c5ad8e','796d5b','d8c39e','9a8f7b','dccdac']*2])
        grid('Broadhead',rows,cols,weight,'metal')
    else:
        shaft.append((.265,.0045,.0045,'3d251d'))
    ring_geom('Arrow',start,k,i,shaft,weight,'wood',12 if live else 8,.09,.12)
    # Hand-cut parabolic feather vanes. Every few barbs a short split in
    # the leading edge casts a shadow against the next row of silk-white.
    for h in range(3):
        t=(h*2*pi/3)+spin
        vs=[];cols=[];fs=[]
        for u in range(17):
            f=u/16; a=t+.093*f
            l=.051+.080*f if live else .031+.099*f
            r=(.005+.011*(1-f**2.35)) if u else .005
            if u==1:r=.013
            if u in [4,9,12]:r-=.002
            c=[axial(l,.004,a),axial(l-.004*(1-f),(.004+r)*.5,a-.032),axial(l-.006*(1-f),r,a-.036)]
            if u==0:c=[axial(l,.0037,a),axial(l+.00045,.0043,a-.032),axial(l+.00075,.0049,a-.036)]
            vs.extend(c)
            cols.extend([tint('765c4b'),tint('d4c3ab',1+.08*cos(u*2.7)),tint('ead7b9',1+.07*cos(u*2.7))])
            for m in range(2):
                j0=u*3+m
                if u:fs.append((j0-3,j0-2,j0+1,j0))
        mesh('Feather',vs,fs,cols,weight,'cloth')
N=grip+V((-.019,.055,-.165))
bone('Arrow',None,N)
arrow(N,(0,0,1),'Arrow',pi,True)
base=V((.166,.77,-.165)); mouth=V((-.181,1.39,-.16)); K=norm(mouth-base)
A=norm(np.cross(K,V((0,0,-1.))))
B=np.cross(K,A)
L=np.linalg.norm(mouth-base)
def leather_tube():
    # The shell, its rim, and the shadowed well are one turned mesh. No
    # transparent disks: the spares terminate inside the quiver.
    skin=[(-.007,.0004,.0004,'31211a'),(-.007,.039,.039,'241f21'),(-.005,.046,.046,'462d25'),(.002,.047,.047,'54372b'),
          (.018,.047,.047,'3d2923'),(.049,.047,.047,'2f201f'),(.077,.048,.048,'51352a'),
          (.15,.049,.049,'55382a'),(.2,.050,.05,'4a3026'),(.31,.052,.052,'432b24'),(.45,.056,.056,'543528'),
          (.56,.058,.058,'493026'),(.62,.059,.059,'55392d'),(L-.046,.06,.06,'382421'),(L-.039,.06,.06,'472b20'),
          (L-.017,.061,.061,'4b2e25'),(L-.005,.061,.061,'5d3b2d'),(L-.002,.061,.061,'271a16'),
          (L,.059,.059,'8f6147'),(L,.056,.056,'6a4a36'),(L-.004,.054,.054,'2b1916'),(L-.04,.053,.053,'1d1111'),
          (L-.15,.051,.051,'171113'),(L-.22,.0004,.0004,'0d0a09')]
    ring_geom('Quiver',base,K,A,skin,'Chest','leather',36,.10,-.04,caps=True)
    # Rolled edges, distal saddle seams, two antique bronze bands.
    for y,r,m in [(.002,.047,'leather'),(.108,.049,'metal'),(L-.084,.060,'metal'),(L-.016,.061,'leather')]:
        colors=['2a1d19','77594a','4a2f26','573527','714836','8f6249','2e1e19'] if m=='leather' else ['38241b','a17b50','8a6444','77583f','987551','c99964','422c21']
        ring_geom('Rim',base,K,A,[(y+h*.001,r+rr*.001,r+rr*.001,c) for h,rr,c in zip(
            [-2,-1,1,4,14,16,18],[-1,2,2.4,1.8,1.7,2,-1],colors)],'Chest',m,28,.095,-.04,False)
    def coord(t,y,r):
        return base+y*K+r*(cos(t)*A+sin(t)*B)
    for t in (-1.79,-1.62):
        line=[coord(t,y,r) for y,r in [(.017,.0468),(.100,.0484),(.15,.049),(.305,.0521),(.45,.056),(.56,.058),(.635,.0598),(L-.017,.061)]]
        tube('Back seam',line,.00124,'79503b','Chest',7,'leather')
    for t in (-2.66,-.69):
        for y,r in [(.115,.049),(L-.077,.060)]:
            ball('Rivet',coord(t,y,r+.001),(.0063,.0063,.0063),'c19967','Chest','metal',10,6)
    # Six fletchings deliberately clear the live arrow's central channel.
    for i,h in enumerate((.13,.155,.14,.124,.156,.136)):
        t=i*pi/3-.16
        q=coord(t,L+h,.0395)
        arrow(q,base-q,'Chest',t+.4)
leather_tube()

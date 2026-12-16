"""Act 1 wildlife. Metres in the original rigs, facing -Y, Z up."""
from math import cos, sin, tau, copysign
from mathutils import Vector as V
from carving import stitch, vein, wash, SIDES
from creatures import Skin, tone, mix, clamp

INK, CHAR, BONE, HORN, GUM = map(tone, ('100e17','272329','e9d8aa','564139','632e30'))
C,H,J='core','head','jaw'
N={C:.46,H:.54}


def sections(s,rows,n=12,power=1):
    """Rump to nose. Set the keel and spine independently of the breadth.
    Rows: distance, bottom, top, half breadth, weights, flank, dorsal, belly."""
    loops=[]
    for y,low,high,w,b,c,top,under in rows:
        ring=[]
        for j in range(n):
            a=tau*j/n
            x,z=cos(a),sin(a)
            col=mix(c,top if z>0 else under,abs(z)**1.5)
            ring.append(s.point((w*copysign(abs(x)**power,x),y,
                                 (high+low+(high-low)*copysign(abs(z)**power,z))/2),col,b))
        loops.append(ring)
    stitch(s,loops,False)


def tuft(s,b,a,end,across,c,tip,depth):
    """Broad folded lock, with a lifted edge on the outward side."""
    a=V(a)
    d=V(end)-a
    u=V(across)
    n=d.cross(u).normalized()*depth
    loops=[]
    for t,w in [(0,.72),(.44,1)]:
        m=a+d*t
        loops.append([s.point(p,col,b) for p,col in [
            (m+u*w,c),(m+n+u*.22,mix(c,tip,.56)),(m-u*w, wash(c,.74)),(m-n*.78,c)]])
    loops.append([s.point(end,tip,b)])
    stitch(s,loops,False)


def socket(s,side,x,y,z,w,h,iris,rim,slope=.22,angle=.58):
    """Orbital plane, dark eye surround, inclined lid and recessed lit iris."""
    a=V((x*side,y,z))
    normal=V((side,-angle,.12)).normalized()
    u=V((side*angle,1,slope)).normalized()*side
    up=normal.cross(u).normalized()
    rings=[]
    for r,d,col in [(1.24,-.48,rim),(1,.12,rim),(.76,.24,INK),(.43,.21,INK),(.29,.26,iris)]:
        loop=[]
        for i in range(8):
            f=tau*i/8
            p=a+u*(cos(f)*w*r)+up*(sin(f)*h*r)+normal*(d*w)
            loop.append(s.point(p,col,H))
        rings.append(loop)
    stitch(s,rings,False)


def pinna(s,side,base,tip,width,outer,inside):
    # Cup the concha around a folded rim. A closed back stays visible from above.
    a=V((side*base[0],*base[1:]))
    d=V((side*tip[0],*tip[1:]))-a
    u=V((width,0,0))
    n=u.cross(d).normalized()*width
    rim=[(-.62,0),(.62,0),(.98,.38),(.68,.68),(0,1),(-.82,.56)]
    edge=[s.point(a+u*x+d*z,outer,H) for x,z in rim]
    mid=a+d*.37
    cup=[s.point(mid+(a+u*x+d*z-mid)*.74+n*.16,inside,H) for x,z in rim]
    back=s.point(mid-n*.65,outer,H)
    inner=s.point(mid-n*.31,INK,H)
    for i,p in enumerate(edge):
        s.faces.extend([(p,edge[i-1],back),(edge[i-1],p,cup[i],cup[i-1]),(cup[i-1],cup[i],inner)])


def legs_and_feet(s,legs,kind,hide,shade,accent):
    for label,(hip,knee,ankle,toe,_,(upper,lower,paw)) in legs.items():
        fore=label.startswith('front')
        side=1 if label.endswith('L') else -1
        a,b,c=map(V,(hip,knee,ankle))
        # The hind metatarsus descends almost vertically after the projecting hock.
        w={'hound':(.091,.121),'stag':(.077,.107),'boar':(.112,.128)}[kind][not fore]
        joint={upper:.54,lower:.46}
        high={C:.58,upper:.42}
        rings=[]
        points=[(a+V((-side*w*.4,0,.082)),.61,.68,high,accent),
                (a.lerp(b,.16),1,1.47,upper,hide),
                (a.lerp(b,.42),.85,1.25,upper,hide),
                (a.lerp(b,.77),.5,.74,upper,shade),
                (b,.45,.66,joint,hide)]
        for t,r,f in [(.22,.38,.53),(.56,.313,.38),(.71,.299,.38),(.92,.24,.29)]:
            p=b.lerp(c,t)
            p.y+=((-.048 if fore else .086)*min(t/.63,(1-t)/.37))
            points.append((p,r,f,lower,hide if t<.7 else shade))
        points.append((c,.36,.39,{lower:.55,paw:.45},shade))
        for p,r,f,key,col in points:
            ring=[]
            for i in range(8):
                ang=tau*i/8
                dx,dy=cos(ang),-sin(ang)
                lit=clamp(.3+side*dx*.49-dy*.24)
                ring.append(s.point(p+V((w*r*dx,w*f*dy,0)),mix(wash(col,.44),col,lit),key))
            rings.append(ring)
        stitch(s,rings,False)
        dog=kind=='hound'
        sole={'hound':.01745 if fore else .01338,'stag':.00777 if fore else .01095,'boar':-.00169 if fore else -.00083}[kind]
        width={'hound':.067,'stag':.04,'boar':.058}[kind]
        # The complete sole is on the paw bone; the toe roll never stretches the pad.
        pads=[]
        for z,dy,r,f,col in [(c.z+.022,0,.46,.48,shade),(sole+.04,-.048 if dog else -.031,1,1.29 if dog else 1.06,hide),
                              (sole,-.047 if dog else -.038,.94,1.25 if dog else 1,CHAR)]:
            pads.append([s.point((c.x+width*r*cos(i*tau/8),c.y+dy-width*f*sin(i*tau/8),z),col,paw)
                         for i in range(8)])
        stitch(s,pads,False)
        for j in ([-1,0,1] if dog else [-1,1]):
            x=c.x+j*width*(.54 if dog else .41)
            y=c.y-(.098 if dog else .065)
            length=(.084 if not j else .066) if dog else .043
            vein(s,paw,[shade,CHAR,INK],[(x,y+.023,sole+.025),(x,y-length*.45,sole+.024),
                 (x+j*.005,y-length,sole+.012)],[width*.45,width*(.38 if dog else .48),.013],5,thin=.68)


def dog(legs):
    s=Skin()
    s.weathered=True
    ash,dust,coal,pale=map(tone,('605446','ad9877','302d31','c9ba97'))
    sections(s,[
        (.615,.63,.783,.065,C,coal,ash,CHAR),(.51,.56,.859,.142,C,ash,dust,coal),
        (.38,.553,.894,.148,C,coal,dust,ash),(.206,.617,.842,.112,C,coal,ash,ash),
        (.098,.604,.834,.119,C,ash,dust,coal),(-.07,.523,.865,.149,C,ash,pale,coal),
        (-.235,.407,.917,.186,C,ash,pale,CHAR),(-.401,.432,.936,.18,C,coal,dust,coal),
        (-.51,.525,.918,.162,C,ash,pale,coal),(-.644,.577,.868,.14,N,ash,dust,CHAR),
        (-.744,.60,.869,.133,H,dust,pale,coal),(-.811,.614,.866,.145,H,pale,BONE,coal),
        (-.88,.65,.84,.128,H,coal,BONE,CHAR),(-.949,.642,.786,.093,H,dust,pale,INK),
        (-1.05,.627,.748,.081,H,pale,dust,INK),(-1.166,.621,.720,.068,H,pale,dust,INK),
        (-1.216,.625,.705,.056,H,ash,pale,INK)],12,.86)
    sections(s,[(-1.165,.65,.72,.06,H,CHAR,coal,INK),(-1.223,.643,.72,.064,H,INK,ash,INK),
                (-1.257,.664,.708,.043,H,INK,coal,INK)],8,.72)
    sections(s,[(-.776,.62,.755,.095,J,ash,CHAR,coal),(-.907,.565,.665,.093,J,ash,GUM,dust),
                (-1.003,.548,.61,.069,J,coal,GUM,dust),(-1.13,.55,.596,.056,J,ash,GUM,pale),
                (-1.205,.566,.603,.036,J,dust,INK,pale)],10,.79)
    sections(s,[(-.915,.598,.657,.069,J,GUM,INK,INK),(-1.05,.578,.61,.048,J,GUM,GUM,INK),
                (-1.16,.581,.601,.036,J,GUM,GUM,INK)],8)
    for d,_ in SIDES:
        pinna(s,d,(.086,-.806,.786),(.154,-.535,1.019 if d>0 else .995),.068,coal,tone('8b6254'))
        socket(s,d,.103,-.917,.765,.070,.022,tone('e4d88c'),coal,.39,.89)
        tuft(s,H,(d*.067,-.978,.779),(d*.143,-.783,.844),(.017*d,0,-.022),pale,BONE,.027)
        tuft(s,H,(d*.085,-.899,.701),(d*.175,-.655,.61),(.024*d,0,.046),dust,ash,.046)
        for i,(y,z,x,l) in enumerate([(-1.144,.651,.052,.08),(-1.079,.649,.068,.041),
                                      (-1.009,.667,.071,.05),(-.969,.674,.073,.044)]):
            vein(s,H,[dust,BONE,BONE],[(x*d,y,z+.018),(x*d,y,z-.021),(d*(x+.004),y+.022,z-l)],
                 [.019,.016 if i==0 else .013,0],5)
        vein(s,J,BONE,[(.047*d,-1.173,.58),(.046*d,-1.18,.601),(.042*d,-1.172,.636)],[.012,.01,0])
        # Long neck ruff, then a much shorter saddle crossing the ribs.
        for i,(y,z,x,w,l) in enumerate([(-.72,.767,.121,.073,.22),(-.641,.806,.102,.079,.311),
                (-.525,.844,.128,.088,.247),(-.43,.893,.095,.056,.32),(-.40,.751,.156,.05,.169),
                (-.282,.795,.142,.062,.215),(-.194,.77,.133,.036,.231),(-.11,.74,.127,.048,.263)]):
            tuft(s,N if not i else C,(d*x,y,z),(d*(x+.053),y+l,z-.121+.07*sin(12*y)),
                 (0,w,.037),coal,ash if i%3 else dust,.035)
        for i in range(4):
            y=-.31+.103*i
            vein(s,C,[coal,ash,dust,coal],[(d*.086,y,.792),(d*(.164-.012*i),y-.029,.759),
                 (d*(.173-.016*i),y+.008,.657),(d*(.094-.009*i),y+.077,.536+.029*i)],
                 [.014,.019,.021,0],5,thin=1.59)
        for i,(y,z,l) in enumerate([(-.62,.873,.32),(-.495,.929,.28),(-.398,.929,.379),(-.254,.874,.17),
                                       (-.189,.883,.355),(.135,.829,.307)]):
            tuft(s,C,(d*.031,y,z-.042),(d*(.093+.021*sin(i)),y+l,z-.014+.035*sin(i*4)),
                 (.059,0,0),ash,dust,.046)
    for i,(y,z,l,h) in enumerate([(-.635,.847,.326,.163),(-.489,.91,.242,.105),(-.405,.92,.34,.047),
                                   (-.245,.89,.271,.071),(-.113,.841,.291,.006),(.19,.821,.318,.075)]):
        vein(s,C,[ash,dust,pale,BONE],[(0,y,z-.024),(0,y+l*.31,z+.032),
             (.013*sin(i),y+l*.62,z+h*.76),(.031*cos(i),y+l,z+h)],[.067,.086,.046,0],6,thin=.48)
    for side,_ in SIDES:
        # Disrupted, wind-swept contour along the rump and underside of tail.
        for i in range(3):
            y=.676+.138*i
            tuft(s,'tail0' if i<2 else 'tail1',(side*.013,y,.712+.017*i),
                 (side*.041,y+.21,.606+.027*i),(.038,0,0),coal,ash,.038)
        tuft(s,C,(side*.081,.377,.819),(side*.127,.599,.753),(0,.055,-.031),ash,dust,.047)
        tuft(s,C,(side*.086,.286,.777),(side*.155,.521,.667),(0,.051,-.068),coal,ash,.045)
    legs_and_feet(s,legs,'hound',ash,coal,dust)
    vein(s,[C,'tail0','tail0','tail1','tail1','tail1'],[coal,ash,coal,coal,CHAR,coal],
         [(0,.524,.71),(0,.738,.697),(.012,.94,.715),(.05,1.143,.789),(.049,1.165,.961),(.015,1.063,1.085)],
         [.067,.066,.076,.062,.039,0],8,thin=1.2)
    # Extend the muzzle and pelvis, dropping the face below the shoulder line.
    for i,(x,y,z) in enumerate(s.vertices):
        neck=clamp((-y-.49)*3.65)*clamp((z-.32)*6)
        s.vertices[i]=(x,y-.127*neck+.071*clamp((y-.16)*3.3)*clamp(z*2),z-.051*neck)
    return s



def plume(s,b,start,end,width,col,light,camber=.02):
    """Asymmetric vane, ridge following the shaft, rolled outer primary."""
    a=V(start)
    d=V(end)-a
    u=V((d.y,-d.x,0)).normalized()*width
    rim=[]
    for t,w in [(0,0),(.29,-.5),(.73,-.42),(.97,-.19),(1,.13),(.72,.36),(.29,.55)]:
        v=a+t*d+u*w
        v.z+=camber*sin(t*3.14)-.014*abs(w)
        rim.append(s.point(v,mix(col,INK,.48*t),b))
    keel=a+d*.47
    upper=s.point(keel+V((0,0,camber+.013)),light,b)
    lower=s.point(keel-V((0,0,.012)),col,b)
    for i,p in enumerate(rim):
        s.faces.extend([(p,rim[i-1],upper),(rim[i-1],p,lower)])


def raven():
    s=Skin()
    s.weathered=True
    blue,slate,iris,plum,black,claw=map(tone,('29334a','65768b','a8cfd0','393951','171620','5c5051'))
    sections(s,[
        (.37,.331,.402,.043,C,black,blue,INK),(.207,.246,.487,.111,C,blue,plum,INK),
        (.034,.224,.555,.161,C,plum,slate,black),(-.115,.216,.566,.175,C,blue,plum,INK),
        (-.227,.27,.592,.146,C,black,blue,plum),(-.285,.358,.623,.116,N,plum,blue,black),
        (-.375,.433,.662,.136,H,blue,slate,INK),(-.43,.468,.658,.128,H,black,blue,black),
        (-.478,.484,.627,.089,H,black,plum,INK),(-.504,.491,.568,.065,H,blue,slate,black)],10,.89)
    # Horn sheath. A convex culmen drops across the tip of the mandible.
    sections(s,[(-.423,.52,.60,.087,H,black,plum,INK),(-.514,.524,.612,.08,H,blue,slate,INK),
                (-.596,.523,.584,.058,H,black,slate,INK),(-.677,.506,.556,.036,H,blue,slate,INK),
                (-.723,.48,.526,.024,H,black,plum,INK),(-.738,.453,.487,.005,H,INK,blue,INK)],8,.83)
    sections(s,[(-.412,.45,.538,.069,H,black,blue,black),(-.54,.47,.516,.061,H,blue,INK,black),
                (-.624,.477,.512,.045,H,slate,black,blue),(-.709,.484,.502,.015,H,blue,INK,INK)],7)
    for i in range(-4,5):
        t=i/4
        plume(s,'tail',(t*.063,.22,.388),(t*.238,.764-.121*t*t,.318-.061*t*t),
              .099,blue if i%3 else plum,slate,.024)
    for d,l in SIDES:
        socket(s,d,.104,-.446,.574,.049,.031,iris,black,.26,.65)
        tuft(s,H,(d*.066,-.489,.591),(d*.116,-.36,.642),(d*.012,0,.011),blue,slate,.021)
        vein(s,H,INK,[(d*.06,-.502,.577),(d*.068,-.537,.574),(d*.039,-.561,.565)],[.006,.011,0])
        for i in range(4):
            tuft(s,H,(d*.084,-.4+.022*i,.52+.03*i),(d*(.124+.009*i),-.26+.041*i,.333+.049*i),
                 (.037,0,.012),black,slate if i==2 else blue,.032)
        for i in range(3):
            tuft(s,C,(d*(.039+.036*i),-.293+.024*i,.45),(d*(.03+.047*i),-.232,.224+.034*i),
                 (.039,.014,0),blue,plum,.045)
        wing,tip,leg,foot='wing'+l,'tip'+l,'leg'+l,'talon'+l
        fold={wing:.56,tip:.44}
        mantle=[]
        for x,y,z,w,h,key in [(.075,-.068,.463,.117,.079,wing),(.172,-.066,.482,.153,.069,wing),
                   (.289,-.019,.476,.164,.057,fold),(.416,.025,.466,.123,.042,tip),
                   (.512,.051,.445,.081,.027,tip),(.571,.071,.446,.032,.018,tip)]:
            ring=[]
            for j in range(8):
                a=j*tau/8
                p=(d*x,y+d*w*cos(a),z+h*sin(a)-.03*d*cos(a))
                ring.append(s.point(p,mix(black,slate,clamp(.2+sin(a)*.56)),key))
            mantle.append(ring)
        stitch(s,mantle,False)
        # Outer fingers and inner fan have different length, sweep and pitch.
        for i,(x,y,z) in enumerate([(.849,.067,.545),(.915,.159,.496),(.857,.266,.459),
                 (.797,.33,.419),(.71,.398,.398),(.626,.431,.377),(.532,.437,.353)]):
            plume(s,tip,(d*(.47-.022*i),.018+.007*i,.466-.004*i),(d*x,y,z),
                  .122,blue if i<4 else plum,slate,.025)
        for i in range(5):
            x=.091+.054*i
            plume(s,wing if i<3 else fold,(d*x,-.092+.016*i,.475),(d*(x+.103),.306+.034*i,.334+.01*i),
                  .121,plum if i%2 else blue,slate,.033)
        for i in range(5):
            x=.118+.065*i
            plume(s,wing if i<2 else fold if i==2 else tip,(d*x,-.13+.022*i,.46),
                  (d*(x+.09),.207+.015*i,.336+.019*i),.133,black,blue,.012)
        for i in range(8):
            x=.11+.048*i
            plume(s,wing if i<3 else fold if i<5 else tip,(d*x,-.14+.021*i,.494),
                  (d*(x+.079+.12*(i/7)**3),.182+.127*sin(.41*i),.416+.007*i),
                  .119,blue,slate if i%3 else plum,.057)
        vein(s,[C,leg,leg,foot],[plum,black,claw,CHAR],[(d*.071,.025,.332),(d*.084,.092,.236),
             (d*.079,.115,.165),(d*.09,.063,.132)],[.054,.041,.017,.017],6)
        for j in [-1,0,1]:
            vein(s,foot,[claw,claw,INK,INK],[(d*.09,.079,.142),(d*.094+.027*j,.01,.135),
                 (d*.095+.04*j,-.029+.012*abs(j),.111),(d*.096+.045*j,-.025,.082)],[.014,.012,.008,0])
    return s

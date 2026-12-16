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
        w={'hound':(.091,.121),'stag':(.082,.109),'boar':(.14,.143)}[kind][not fore]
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
        for z,dy,r,f,col in [(c.z+.022,0,.46,.48,shade),(sole+.04,-.048 if dog else -.017,1,1.29 if dog else 1.06,hide),
                              (sole,-.047 if dog else -.024,.94,1.25 if dog else 1,CHAR)]:
            pads.append([s.point((c.x+width*r*cos(i*tau/8),c.y+dy-width*f*sin(i*tau/8),z),col,paw)
                         for i in range(8)])
        stitch(s,pads,False)
        for j in ([-1,0,1] if dog else [-1,1]):
            x=c.x+j*width*(.54 if dog else .5)
            y=c.y-(.098 if dog else .065)
            length=(.084 if not j else .066) if dog else .059
            vein(s,paw,[shade,CHAR,INK],[(x,y+.023,sole+.025),(x,y-length*.45,sole+.024),
                 (x+j*(.005 if dog else .003),y-length,sole+.012)],[width*.45,width*(.38 if dog else .5),.013 if dog else width*.375],5,thin=.68)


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


def hog(legs,tail):
    s=Skin()
    s.weathered=True
    oak,soot,rust,sand,red=map(tone,('715243','34282b','986044','bf9066','613d3c'))
    sections(s,[
        (.622,.437,.578,.083,C,soot,oak,CHAR),(.534,.326,.681,.17,C,oak,rust,soot),
        (.406,.299,.732,.206,C,oak,rust,CHAR),(.223,.231,.757,.232,C,soot,oak,CHAR),
        (.035,.203,.84,.262,C,oak,soot,CHAR),(-.195,.19,.888,.295,C,rust,soot,CHAR),
        (-.318,.209,.877,.321,C,oak,soot,CHAR),(-.461,.234,.807,.296,C,soot,oak,CHAR),
        (-.535,.242,.743,.253,N,oak,rust,CHAR),(-.624,.254,.674,.216,H,rust,oak,soot),
        (-.716,.245,.58,.198,H,oak,sand,soot),(-.779,.266,.529,.173,H,soot,rust,CHAR),
        (-.851,.287,.471,.131,H,oak,sand,INK),(-.989,.293,.439,.107,H,rust,sand,INK),
        (-1.053,.296,.421,.104,H,soot,rust,INK)],14,.83)
    # Cut the nasal plane back inside a raised, rolled rim.
    sections(s,[(-1.006,.28,.444,.105,H,soot,rust,CHAR),(-1.065,.276,.448,.119,H,red,oak,CHAR),
                (-1.099,.285,.432,.106,H,red,rust,CHAR),(-1.093,.307,.412,.083,H,soot,red,CHAR)],12,.85)
    sections(s,[(-.621,.287,.442,.134,J,oak,red,soot),(-.778,.19,.344,.176,J,soot,INK,CHAR),
                (-.911,.188,.31,.12,J,oak,INK,soot),(-1.018,.231,.298,.083,J,oak,INK,red)],10)
    for d,_ in SIDES:
        vein(s,H,[red,INK,INK],[(d*.053,-1.069,.367),(d*.053,-1.104,.359),(d*.046,-1.108,.365)],
             [.042,.033,.024],7,thin=1.29)
        pinna(s,d,(.177,-.603,.566),(.338,-.474,.769 if d>0 else .715),.118,soot,red)
        socket(s,d,.169,-.735,.49,.072,.028,tone('fff0ba'),soot,.4,.77)
        vein(s,H,[soot,sand,rust,oak],[(d*.096,-.842,.49),(d*.16,-.752,.531),(d*.195,-.682,.566),
             (d*.177,-.635,.61)],[.018,.029,.04,.012],6)
        # Ivory erupts from the mandible. Brown root, chipped enamel and polished tip.
        vein(s,J,[red,oak,HORN],[(d*.109,-.843,.296),(d*.157,-.884,.256),(d*.19,-.907,.252)],
             [.071,.07,.054],8)
        vein(s,J,[HORN,sand,BONE,BONE,BONE,BONE],[(d*.14,-.87,.262),(d*.195,-.936,.257),
             (d*.247,-.995,.298),(d*.267,-1.013,.379),(d*.253,-.994,.456),
             (d*.216,-.946,.517 if d>0 else .492)],[.054,.061,.05,.036,.021,0],9)
        vein(s,H,[oak,sand,BONE],[(d*.105,-.833,.373),(d*.159,-.878,.34),(d*.191,-.88,.366)],
             [.044,.025,0],6)
        # Beard and broken planes across the cheek, following the masseter.
        for i,(x,y,z,l) in enumerate([(.131,-.849,.373,.182),(.163,-.789,.407,.179),
                (.148,-.726,.368,.211),(.177,-.69,.439,.221),(.169,-.661,.521,.203)]):
            tuft(s,H,(d*x,y,z),(d*(x+.091),y+l,z-.126+.029*cos(i*4)),
                 (.011,.044,.048),rust if i%2 else oak,sand if i==1 else soot,.049)
        # Muscle plate over the elbow. Free ends lie back, rather than standing on end.
        for i,(x,y,z,l) in enumerate([(.218,-.556,.556,.253),(.245,-.504,.644,.274),(.264,-.408,.617,.319),
                (.264,-.364,.713,.37),(.224,-.309,.781,.274),(.226,-.112,.648,.322),
                (.18,.263,.59,.262)]):
            tuft(s,C,(d*x,y,z),(d*(x+.017),y+l,z-.187+.055*cos(i*4.74)),
                 (.012,.041,.085),oak if i%3 else soot,rust if i==1 else oak,.047)
        for i,(x,y,z,w,l) in enumerate([(.121,-.559,.678,.097,.29),(.138,-.433,.775,.111,.345),
                 (.102,-.28,.825,.094,.262),(.139,-.154,.799,.073,.309),(.103,-.007,.771,.083,.33),
                 (.083,.266,.67,.066,.228)]):
            tuft(s,C,(d*x,y,z),(d*(x+.065),y+l,z+.008+.06*cos(7.38*i)),
                 (w,0,-d*.036),soot,rust if i in (1,5) else oak,.092)
    # Ridge of the nape is one rising mass with a few irregular parted clumps.
    for i,(y,z,length,rise) in enumerate([(-.655,.627,.374,.292),(-.504,.759,.312,.24),
              (-.393,.825,.328,.215),(-.298,.845,.388,.105),(-.211,.826,.297,.092),
              (-.04,.793,.396,.056),(.124,.693,.368,.063)]):
        x=.023*sin(4*i)
        for d in (-1,1):
            end=(x+d*(.054+.076*cos(i*4+d)),y+length+.074*d,z+rise+.037*sin(i*5+d))
            a=V((x+d*.052,y,z-.026))
            bend=a.lerp(V(end),.42)+V((0,0,.043))
            curl=a.lerp(V(end),.7)+V((d*.012,0,.014))
            vein(s,C,[soot,oak,soot,oak if i%3 else rust],
                 [a,bend,curl,end],[.076,.085,.039,0],5,thin=.57)
    for d,_ in SIDES:
        vein(s,H,[oak,sand,rust,oak],[(d*.033,-.976,.412),(d*.052,-.867,.448),
             (d*.063,-.8,.49),(d*.104,-.721,.551)],[.016,.031,.037,.012],6)
    vein(s,['tail0']+['tail1']*4,[soot,oak,rust,oak,soot],tail,[.041,.026,.024,.022,.011],6)
    legs_and_feet(s,legs,'boar',oak,soot,rust)
    return s


def deer(legs):
    s=Skin()
    s.weathered=True
    pelt,shade,frost,birch,root=map(tone,('77796a','414342','c1c2a7','b49369','704d3a'))
    # Broad ilium, narrow loin and the long keel of the chest.
    sections(s,[(.579,.906,1.049,.068,C,shade,frost,frost),(.479,.815,1.13,.142,C,pelt,frost,frost),
        (.338,.823,1.159,.155,C,shade,pelt,frost),(.207,.844,1.125,.118,C,pelt,pelt,frost),
        (.072,.781,1.12,.145,C,shade,pelt,frost),(-.085,.717,1.151,.171,C,pelt,frost,frost),
        (-.239,.699,1.209,.181,C,shade,pelt,CHAR),(-.364,.764,1.193,.154,C,shade,frost,shade),
        (-.468,.872,1.135,.081,N,pelt,frost,shade)],12)
    def throat(p,i):
        return mix(shade,frost,clamp(-sin(i*tau/12)*.97))
    s.loft([((0,y,z),w,h,b,throat) for y,z,w,h,b in [
        (-.203,.949,.145,.158,C),(-.363,1.063,.14,.189,N),(-.477,1.152,.106,.143,H),
        (-.516,1.252,.084,.104,H),(-.569,1.34,.081,.101,H),(-.664,1.363,.088,.091,H)]],12)
    sections(s,[(-.545,1.254,1.41,.069,H,shade,pelt,shade),(-.643,1.235,1.454,.116,H,pelt,frost,shade),
                (-.713,1.226,1.448,.113,H,shade,BONE,shade),(-.794,1.229,1.392,.084,H,frost,BONE,shade),
                (-.887,1.216,1.334,.055,H,pelt,frost,CHAR),(-.96,1.19,1.292,.05,H,frost,frost,CHAR)],10)
    sections(s,[(-.91,1.21,1.301,.052,H,shade,pelt,INK),(-.972,1.184,1.269,.055,H,CHAR,shade,INK),
                (-.998,1.192,1.25,.032,H,INK,CHAR,INK)],8,.78)
    sections(s,[(-.657,1.208,1.315,.068,J,pelt,shade,frost),(-.769,1.178,1.269,.077,J,pelt,shade,frost),
                (-.911,1.164,1.212,.042,J,frost,CHAR,frost),(-.953,1.169,1.193,.03,J,frost,INK,frost)],8)
    for d,_ in SIDES:
        socket(s,d,.094,-.748,1.352,.057,.038,tone('d9edce'),shade,.16,.57)
        tuft(s,H,(d*.06,-.823,1.375),(d*.117,-.652,1.423),(.008,0,.021),pelt,BONE,.021)
        vein(s,H,[CHAR,shade,pelt],[(d*.107,-.733,1.341),(d*.083,-.788,1.285),
             (d*.045,-.868,1.235)],[.021,.016,0],5)
        pinna(s,d,(.089,-.617,1.358),(.307,-.54,1.478 if d>0 else 1.511),.081,pelt,root)
        for i in range(4):
            tuft(s,N if i==3 else H,(d*(.054+i*.011),-.522+i*.045,1.23-.067*i),
                 (d*(.097+.014*i),-.532+.031*i,1.058-.086*i),(.039,.059,.014),shade,frost,.039)
        for i,(x,y,z) in enumerate([(.07,-.545,1.267),(.076,-.515,1.195),(.102,-.441,1.127),
                                    (.105,-.413,1.048),(.098,-.38,.966)]):
            tuft(s,N if i>1 else H,(d*x,y,z),(d*(x-.027),y-.145,z-.154),
                 (.038,.029,.02),pelt,frost,.039)
        vein(s,H,[CHAR,INK,INK],[(d*.029,-.963,1.239),(d*.044,-.979,1.232),(d*.047,-.993,1.23)],
             [.023,.016,.009],5)
        # Pedicle, burr and beam. Each tine forks away in a different plane.
        burr=(d*.083,-.648,1.442)
        vein(s,H,[root,birch,root],[(d*.062,-.656,1.383),burr,(d*.118,-.63,1.496)],
             [.052,.061,.038],8)
        beam=[burr,(d*.121,-.638,1.512),(d*.202,-.562,1.558),(d*.267,-.526,1.651),
              (d*.348,-.458,1.687),(d*.388,-.379,1.803),(d*.36,-.32,1.925 if d>0 else 1.864)]
        vein(s,H,[root,root,birch,birch,birch,BONE,BONE],beam,[.046,.039,.034,.031,.027,.017,0],8)
        for a,pts in [(1,[(.139,-.777,1.546),(.136,-.879,1.632),(.107,-.916,1.703)]),
               (2,[(.222,-.634,1.651),(.182,-.691,1.773),(.197,-.661,1.825)]),
               (3,[(.321,-.612,1.72),(.328,-.651,1.802),(.31,-.695,1.872)]),
               (4,[(.419,-.504,1.746),(.488,-.506,1.817),(.511,-.46,1.892)]),
               (5,[(.423,-.361,1.872),(.461,-.341,1.902),(.466,-.316,1.963)])]:
            branch=[beam[a]]+[(d*x,y+.032*sin(a*d),z+.031*cos(a+d)) for x,y,z in pts]
            broken=d<0 and a==3
            vein(s,H,[root,birch,BONE,BONE],branch[:2] if broken else branch,
                 [.025,.013] if broken else [.026,.019,.012,0],6)
    vein(s,['tail0','tail0','tail1','tail1'],[pelt,frost,BONE,shade],
         [(0,.442,1.051),(0,.552,1.043),(0,.63,.99),(0,.674,.893)],[.056,.071,.053,0],7)
    legs_and_feet(s,legs,'stag',pelt,shade,frost)
    return s


def horseshoe():
    s=Skin()
    s.weathered=True
    velvet,fur,hide,web,rib,rose=map(tone,('392634','805449','532f40','995766','bc897c','a85059'))
    sections(s,[(.205,.248,.313,.044,C,velvet,fur,CHAR),(.149,.226,.342,.062,C,hide,fur,velvet),
                (.052,.216,.416,.087,C,fur,velvet,hide),(-.063,.228,.469,.117,C,fur,velvet,rib),
                (-.145,.292,.504,.112,N,velvet,fur,hide),(-.209,.357,.545,.107,H,fur,velvet,CHAR),
                (-.266,.372,.533,.097,H,hide,fur,CHAR),(-.321,.398,.488,.07,H,velvet,fur,INK),
                (-.359,.408,.465,.047,H,hide,fur,INK)],10)
    # Lower lip, shadow of open mouth and the upright nose leaf.
    sections(s,[(-.247,.35,.428,.063,H,fur,INK,velvet),(-.331,.349,.412,.06,H,hide,GUM,CHAR),
                (-.365,.372,.394,.042,H,velvet,GUM,hide)],8)
    vein(s,H,[hide,rose,hide,rib],[(0,-.332,.426),(0,-.369,.458),(0,-.358,.493),
         (0,-.36,.551)],[.05,.042,.023,0],6,thin=.52)
    vein(s,'tail',[fur,velvet,hide],[(0,.144,.287),(0,.246,.25),(0,.363,.224)],[.038,.021,0],5)
    for d,l in SIDES:
        pinna(s,d,(.061,-.233,.462),(.209,-.111,.725 if d>0 else .701),.094,fur,rose)
        vein(s,H,[hide,rib,rose],[(d*.082,-.234,.492),(d*.108,-.236,.557),(d*.113,-.211,.621)],
             [.038,.022,0],5,thin=.54)
        socket(s,d,.074,-.301,.466,.046,.021,tone('ffdb84'),velvet,.43,.83)
        vein(s,H,[rose,hide,INK],[(d*.025,-.34,.438),(d*.032,-.379,.44),(d*.026,-.39,.447)],
             [.027,.023,.014],6)
        tuft(s,H,(d*.045,-.327,.467),(d*.122,-.214,.534),(.009,.008,.017),velvet,fur,.022)
        tuft(s,H,(d*.069,-.298,.427),(d*.168,-.204,.383),(.018,0,.022),hide,rib,.028)
        tuft(s,N,(d*.062,-.215,.486),(d*.052,-.084,.537),(.042,0,.01),fur,velvet,.029)
        vein(s,H,BONE,[(d*.036,-.342,.428),(d*.039,-.352,.403),(d*.032,-.342,.367)],
             [.014,.01,0],4)
        for i,(x,y,z) in enumerate([(.073,-.285,.414),(.077,-.231,.425),(.083,-.163,.411),
                                    (.079,-.145,.359),(.044,-.118,.305),(.048,-.06,.295)]):
            tuft(s,H if i<2 else C,(d*x,y,z),(d*(x+.031),y+.116,z-(.099 if i<4 else .049)+.025*sin(i)),
                 (.031,.018,.03),fur if i%2 else velvet,hide if i<4 else rib,.035)
        wing,tip,shin,foot='wing'+l,'tip'+l,'leg'+l,'talon'+l
        elbow={wing:.5,tip:.5}
        upper=V((d*.065,-.066,.404))
        joint=V((d*.288,-.173,.422))
        wrist=V((d*.494,-.206,.445))
        vein(s,[C,wing,elbow,tip,tip],[velvet,fur,hide,rib,hide],
             [upper,(d*.162,-.127,.43),joint,(d*.382,-.198,.448),wrist],[.048,.047,.031,.021,.023],6)
        vein(s,tip,[hide,rib,BONE],[wrist,(d*.485,-.265,.489),(d*.464,-.292,.473)],[.027,.015,0],4)
        vein(s,[C,shin,foot,foot],[fur,hide,rib,CHAR],[(d*.054,.096,.281),(d*.09,.155,.235),
             (d*.097,.191,.199),(d*.113,.25,.167)],[.034,.026,.021,0],5)
        # A continuous opaque membrane. Rays and ribs share skin weights at each knuckle.
        rays=[]
        for i,(x,y,z,w,t) in enumerate([(.876,.033,.389,0,1),(.707,.286,.307,.17,.83),
              (.449,.378,.293,.56,.44),(.212,.312,.247,.75,.18),(.079,.154,.26,.18,0)]):
            end=V((d*x,y,z))
            path=[wrist]
            keys=[tip]
            for f in (.34,.68,1):
                path.append(wrist.lerp(end,f)+V((d*.059-i*.02,-.06 if i<2 else .017,.057))*sin(f*tau/2))
                keys.append({tip:1-f+t*f,wing:w*f,C:(1-t-w)*f})
            rays.append((path,keys))
            vein(s,keys,[rib,hide,rib,hide],path,[.019,.016,.012,0],4)
        pivot=s.point(wrist,hide,tip)
        def panel(*points):
            s.faces.append(points if d==1 else points[::-1])
        prev=None
        for j in range(17):
            i=min(3,j//4)
            f=(j-4*i)*.25
            a,ka=rays[i]
            b,kb=rays[i+1]
            row=[]
            for m in (1,2,3):
                arc=sin(tau*f*.5)
                p=a[m].lerp(b[m],f)
                p=p.lerp(wrist,arc*(.06,.12,.255)[m-1])
                p.z-=arc*(.023,.047,.018)[m-1]
                keys={k:ka[m][k]*(1-f)+kb[m][k]*f for k in (tip,wing,C)}
                row.append(s.point(p,mix(velvet,web,arc*(.44,.97,.62)[m-1]),keys))
            if prev:
                panel(pivot,prev[0],row[0])
                for m in (1,2):
                    panel(prev[m-1],prev[m],row[m],row[m-1])
            prev=row
        a=s.point(upper,fur,C)
        b=s.point(joint,hide,elbow)
        panel(pivot,row[0],b)
        panel(b,row[0],row[1])
        panel(b,row[1],a)
        panel(a,row[1],row[2])
        # Tail membrane wraps between the hind feet and the caudal spine.
        root=s.point((0,.131,.282),fur,C)
        heel=s.point((d*.099,.19,.2),hide,foot)
        fold=s.point((d*.046,.218,.223),web,{'tail':.63,foot:.37})
        tail=s.point((0,.356,.226),velvet,'tail')
        panel(root,row[2],heel)
        panel(root,heel,fold)
        panel(root,fold,tail)
    return s

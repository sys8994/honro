"""Yeonmok masks, garments and architecture. Coordinates in metres, -Y front."""
from math import cos, sin, pi, tau, copysign
from mathutils import Vector
from creatures import Skin, tone, mix, clamp

INK, BONE, BLACK, CLOTH, IRON, OAK, RED, STRAW, BRASS, LIGHT = map(tone, (
    '1c1c24','ded1ac','110f15','a09b8d','42404a','754734','94372a','be9663','ad7340','a6dbce'))
SIDES = ((1,'L'),(-1,'R'))


def wash(c, t):
    return tuple(min(1, v*t) for v in c)


def shell(s, rows, n=12, *, power=1, pleat=0, hem=0, rough=0, flat=False):
    """Horizontal cuts along a bent trunk. First sample faces the viewer."""
    loops=[]
    for i,(z,x,y,w,d,b,c) in enumerate(rows):
        ring=[]
        for j in range(n):
            a=j*tau/n
            fold=sin(7*a+.7*x+z*.52)+.41*sin(11*a-.4*z)
            r=1+pleat*fold+rough*(sin(4*a+z*4)+.6*sin(7*a-z*9))
            u,v=sin(a),-cos(a)
            h=z+rough*w*(sin(4*a+z)+sin(7*a-z*3))
            if i==0:
                h+=hem*(.48+.29*sin(3*a)+.25*cos(7*a)+.18*sin(13*a))
            p=(x+w*copysign(abs(u)**power,u)*r,y+d*copysign(abs(v)**power,v)*r,h)
            ring.append(s.point(p,wash(c,1+pleat*fold*2.7+rough*sin(8*a+z)*2),b))
        loops.append(ring)
    stitch(s,loops,flat)


def stitch(s,loops,flat):
    first=len(s.faces)
    if len(loops[0])>1:
        s.faces.append(tuple(reversed(loops[0])))
    for lo,hi in zip(loops,loops[1:]):
        if len(lo)==1:
            s.faces.extend((lo[0],hi[j],hi[j-1]) for j in range(len(hi)))
        elif len(hi)==1:
            s.faces.extend((lo[j-1],lo[j],hi[0]) for j in range(len(lo)))
        else:
            s.faces.extend((lo[j-1],lo[j],hi[j],hi[j-1]) for j in range(len(lo)))
    if len(loops[-1])>1:
        s.faces.append(tuple(loops[-1]))
    if flat:
        s.facets.update(range(first,len(s.faces)))


def vein(s,b,c,path,r,n=6,*,thin=1,flat=False):
    """Transport the section through bends without a pole flip."""
    # Preserve the path and transport frame. Thin reed ends share a single tip.
    width_max=max(r) if isinstance(r,list) else r
    if getattr(s,"keep_section",False):
        n=min(n,4 if width_max<.038 else 5 if width_max<.068 else n)
    elif n>=4:
        n=min(n,3 if width_max<.027 else 4 if width_max<.062 else 5 if width_max<.09 else n)
    ps=list(map(Vector,path))
    loops=[]
    u=None
    for i,p in enumerate(ps):
        t=(ps[min(i+1,len(ps)-1)]-ps[max(i-1,0)]).normalized()
        if u is None:
            u=Vector((1,0,0) if abs(t.x)<.86 else (0,0,1))
        u=(u-t*t.dot(u)).normalized()
        v=t.cross(u)*thin
        width=r[i] if isinstance(r,list) else r
        col=c[i] if isinstance(c,list) else c
        key=b[i] if isinstance(b,list) else b
        if width<=.007 and width<width_max*.48 and i in (0,len(ps)-1):
            loops.append([s.point(p,col,key)])
            continue
        loops.append([s.point(p+width*(u*cos(j*tau/n)+v*sin(j*tau/n)),col,key) for j in range(n)])
    stitch(s,loops,flat)


def relief(s,b,c,edge,depth,bevel=.16,rise=.012):
    """Carve the front and edge planes of an irregular plaque into its backing."""
    v=list(map(Vector,edge))
    if sum(a.x*q.z-q.x*a.z for a,q in zip(v,v[1:]+v[:1]))<0:
        v.reverse()
    m=sum(v,Vector())/len(v)
    loops=[]
    for f,d,k in [(0,depth,.47),(0,0,.77),(bevel,-rise,1.17)]:
        loops.append([s.point(p.lerp(m,f)+Vector((0,d,0)),wash(c,k),b) for p in v])
    stitch(s,loops,True)


def cord(s,b,c,x,y,z,w,d,r,turn=0,tilt=0,n=12):
    path=[(x+w*sin(a),y-d*cos(a),z+tilt*sin(a)+turn*i/n)
          for i in range(n+1) for a in (i*tau/n,)]
    vein(s,b,c,path,r,5)


def grain(obj,kind):
    """Bake contact shadows and a small repeating dry-brush texture at authoring time."""
    import bpy
    import numpy as np
    from mathutils.bvhtree import BVHTree
    mesh=obj.data
    mesh.update()
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
    colors=mesh.color_attributes['Pigment'].data
    for v in mesh.vertices:
        n=v.normal
        tangent=n.orthogonal().normalized()
        across=n.cross(tangent)
        dark=0
        for a in range(9):
            angle=a*2.39996
            ray=(n*(.36+.16*(a%4))+tangent*cos(angle)+across*sin(angle)).normalized()
            dist=tree.ray_cast(v.co+.003*n,ray,.155)[3]
            if dist is not None:
                dark+=1-dist/.155
        col=colors[v.index]
        col.color=(*wash(col.color[:3],max(.32,1.07-dark*.085)),1)
    # Fibres run up the bark and down the linen, broken by the wider water stain.
    wood=kind in {'warden','pier_warden','summon_earthbound','empty_bier','summon_host','summon_warden'}
    stone=kind=='ferry_warden'
    animal=kind in {'hound','boar','stag','crow','bat'}
    n=128
    y,x=np.mgrid[:n,:n]/n
    rng=np.random.default_rng(435)
    def cloud(u,v):
        a=rng.normal(size=(v,u))
        i,j=(x*u).astype(int),(y*v).astype(int)
        k,l=x*u-i,y*v-j
        return ((1-l)*((1-k)*a[j,i]+k*a[j,(i+1)%u])
                +l*((1-k)*a[(j+1)%v,i]+k*a[(j+1)%v,(i+1)%u]))
    noise=cloud(6,6)*.061+cloud(21,19)*.035+cloud(100,100)*.037
    if animal:
        noise+=cloud(46,8)*.11+cloud(82,15)*.065-.15*(cloud(20,5)>.93)
    elif wood:
        noise+=cloud(53,4)*.074-.22*(np.cos(tau*(x*21+cloud(5,3)*.37))>.91)
    elif stone:
        noise+=cloud(38,42)*.08-.13*(cloud(12,9)>1.26)
    else:
        noise+=cloud(40,10)*.048-.085*(cloud(11,7)>1.29)
    lum=np.clip(.88+noise,.41,1)
    im=bpy.data.images.new('Grain',width=n,height=n,alpha=False)
    im.pixels.foreach_set(np.stack((lum,lum,lum,np.ones_like(lum)),axis=-1).astype('f').ravel())
    im.pack()
    uv=mesh.uv_layers.new(name='Brush')
    # Continuous bias projection for repeated grain. Keep carved creases,
    # but avoid one independent normal/UV per corner on shallow folds.
    for i,loop in enumerate(mesh.loops):
        v=mesh.vertices[loop.vertex_index].co
        if animal:
            uv.data[i].uv=(1.68*(v.z+.32*v.y+.41*abs(v.x)+.022*sin(18*v.y+5*v.z)),1.93*(v.y+.65*v.x))
        else:
            uv.data[i].uv=((v.x+.63*v.y)*1.78,(v.z+.24*v.y)*1.42)
    planes=[p.index for p in mesh.polygons if not p.use_smooth and p.area>.013]
    mesh.set_sharp_from_angle(angle=2.38 if animal else 1.45)
    for i in planes:
        mesh.polygons[i].use_smooth=False
    for mat in mesh.materials:
        nodes,links=mat.node_tree.nodes,mat.node_tree.links
        src=nodes.get('Principled BSDF').inputs['Base Color']
        original=src.links[0].from_socket
        tex=nodes.new('ShaderNodeTexImage')
        tex.image=im
        tint=nodes.new('ShaderNodeMixRGB')
        tint.blend_type='MULTIPLY'
        tint.inputs[0].default_value=1
        links.new(tex.outputs['Color'],tint.inputs[1])
        links.new(original,tint.inputs[2])
        links.new(tint.outputs[0],src)


def maw():
    s=Skin()
    hide,moss,gum,sinew,ivory,grey=map(tone,('293132','545749','592826','8e4533','cfb991','98836a'))
    shell(s,[(.09,0,.12,.14,.12,'core',INK),(.21,0,.14,.30,.23,'core',hide),
             (.48,0,.14,.395,.32,'core',moss),(.72,0,.15,.425,.337,'core',hide),
             (.92,0,.18,.355,.288,'core',moss),(1.07,-.02,.16,.26,.25,'core',hide),
             (1.19,.01,.13,.12,.10,'core',moss)],18,rough=.048)
    # A vaulted palate hangs over a scooped, separately supported lower jaw.
    shell(s,[(.79,0,-.235,.31,.211,'crown',gum),(.86,-.01,-.246,.367,.247,'crown',ivory),
             (.97,0,-.216,.375,.225,'crown',grey),(1.12,.017,-.156,.334,.219,'crown',ivory),
             (1.24,.004,-.109,.246,.184,'crown',grey),(1.278,-.04,-.077,.087,.115,'crown',hide)],
          14,power=.68,rough=.032,flat=True)
    shell(s,[(.18,0,-.117,.138,.131,'core',hide),(.24,0,-.202,.209,.166,'core',grey),
             (.347,.015,-.267,.288,.174,'core',ivory),(.415,.009,-.255,.302,.18,'core',grey),
             (.452,0,-.231,.281,.144,'core',gum)],14,power=.77,rough=.033,flat=True)
    # Recessed black throat, not a closed black muzzle. Connect palate to mandible at the cheeks.
    for sign,name in SIDES:
        root='root'+name
        def line(b,c,pts,r,**kw):
            vein(s,b,c,[(sign*x,y,z) for x,y,z in pts],r,**kw)
        def chip(c,pts,d=.07):
            relief(s,'crown',c,[(sign*x,y,z+(0 if sign==1 else .028*x/.37)) for x,y,z in pts],d)
        line(['core','core',{'core':.5,'crown':.5},'crown','crown'],[gum,BLACK,BLACK,BLACK,gum],
             [(.19,-.23,.37),(.259,-.178,.45),(.31,-.121,.641),(.34,-.196,.783),(.302,-.26,.87)],
             [.087,.076,.08,.077,.092],flat=True)
        line('core',[ivory,grey,grey,moss],[(.161,-.356,.291),(.267,-.309,.382),(.349,-.18,.475),(.355,-.05,.67)],
             [.043,.051,.036,.017],flat=True)
        chip(INK,[(.01,-.442,1.0),(.155,-.45,1.139),(.32,-.383,1.117),(.367,-.362,.925),(.184,-.46,.953)],.15)
        chip(BONE,[(.001,-.471,1.021),(.019,-.394,1.18),(.173,-.323,1.299),(.318,-.302,1.212),(.351,-.348,1.15),(.184,-.439,1.117)],.113)
        chip(ivory,[(.244,-.455,.935),(.397,-.35,1.081),(.355,-.319,.828),(.292,-.361,.776)],.113)
        chip(LIGHT,[(.135,-.47,1.032),(.196 if sign==1 else .172,-.464,1.065),(.17,-.47,.999 if sign==1 else 1.025)],.065)
        line('crown',[grey,ivory,grey,BONE],[(.17,-.216,1.16),(.303,-.14,1.198),(.39,.019,1.292),(.422,.149,1.335+sign*.065)],
             [.09,.079,.042,.002],flat=True)
        chip(grey,[(.023,-.456,.988),(.128,-.472,.949),(.237,-.458,.952),(.299,-.421,.855),(.105,-.494,.879)],.084)
        chip(INK,[(.041,-.503,.909),(.076,-.499,.961),(.127,-.498,.932),(.118,-.49,.904)],.075)
        chip(ivory,[(.208,-.445,.973),(.291,-.415,1.019),(.391,-.365,1.134),(.348,-.43,.953),(.292,-.449,.877)])
        for j in range(4):
            x=.416+j*.029
            line(root,[moss,grey,moss,hide],[(x,-.013,.768-j*.022),(x+.039,-.051,.674-j*.021),(x+.092,-.038,.521-j*.028),(x+.101,-.207,.203+.038*j)],
                 [.049,.042,.022,.005],thin=.68,flat=True)
        for j in range(5):
            x=.133+j*.044
            line('core',[hide,moss,hide,moss,INK],[(x,.018,.947),(x+.028,.192,1.172-.072*j),(x+.092,.412,.926-.081*j),
                 (x+.099,.515,.686-.076*j),(x+.06,.503,.241+.062*sin(j*4))],[.051,.09,.095,.061,.002],thin=.48,flat=True)
        # Elbows thrust out of the mantle. Splayed metacarpals actually bear weight.
        line(root,[hide,moss,hide,hide,moss],[(.25,.09,.84),(.44,.085,.773),(.562,.123,.522),(.534,-.132,.206),(.526,-.239,.098)],
             [.144,.154,.118,.078,.09],n=10)
        for j in range(4):
            x=.416+.062*j
            line(root,[hide,moss,grey,BONE],[(.524,-.192,.141),(x,-.276,.116),(x+.019,-.343-.045*(j%2),.061),(x+.032,-.391-.06*(j%2),.01)],
                 [.052,.039,.026,.002])
        line(root,[hide,hide,moss,hide],[(.154,.12,.37),(.22,.122,.21),(.211,.026,.091),(.223,-.095,.06)],
             [.139,.125,.082,.075],n=8)
        for j in range(3):
            x=.17+j*.052
            line(root,[moss,grey,BONE],[(.211,-.023,.071),(x,-.117,.052),(x,-.18+.02*j,.019)],[.043,.033,.004])
        for j in range(6):
            t=j/5
            line('core',[moss,hide,moss,INK],[(.205,.075,1.05-.059*j),(.341,.057+.23*t,.941-.042*j),
                 (.437,.159+.224*t,.766-.06*j),(.486+.053*sin(j*4),.266+.27*t,.568-.071*j)],
                 [.077,.101,.061,.002],thin=.55,flat=True)
    for j in range(-3,4):
        x=j*.086
        vein(s,'core',[hide,moss,grey,INK],[(x,-.058,1.02-abs(x)*.4),(x,.154,1.23-abs(x)*.47),
              (x,.344,1.17-abs(x)*.47),(x,.506,1.084-abs(x)*.76)],[.07,.049,.037,.002],flat=True)
    shell(s,[(.34,0,-.234,.203,.113,'core',gum),(.442,0,-.173,.268,.098,'core',BLACK),
             (.664,0,-.09,.31,.065,{'core':.58,'crown':.42},BLACK),
             (.808,0,-.148,.311,.12,'crown',BLACK),(.856,0,-.165,.28,.097,'crown',gum)],12)
    for up in (True,False):
        key='crown' if up else 'core'
        f=-1 if up else 1
        path=[]
        for j in range(13):
            a=(j-6)/6
            x=a*(.328 if up else .27)
            y=(-.472 if up else -.409)+.164*a*a
            z=(.839 if up else .406)+.075*a*a+.016*sin(j*6.82)
            path.append((x,y+.024,z))
            length=(.218 if j in (1,11) else .075+.086*(.5+.5*sin(4*j+.8))) if up else .054+.083*(.5+.5*cos(j*2.71))
            r=.04 if up and j in (1,11) else .021+.005*cos(5*j)
            vein(s,key,[grey,ivory,BONE,BONE],[(x,y+.034,z-f*.018),(x,y,z+f*.031),
                 (x*.974,y-.017,z+f*length*.64),(x*.919+.012*sin(j),y+.011,z+f*length)],
                 [r*.89,r,r*.57,.0018],flat=True)
        vein(s,key,[gum if j%3 else sinew for j in range(13)],path,.036)
    vein(s,'core',[gum,gum,sinew,gum],[(0,-.16,.39),(-.045,-.31,.46),(-.071,-.288,.521),(-.114,-.243,.565)],
         [.116,.073,.041,.008],thin=.45)
    # Tip the face out of the mantle and break the bilaterally even upper lip.
    s.vertices=[(x*1.07,y-.064*z,z*.935+.021*sin(x*19+1.2)*clamp((-y-.184)*4)) for x,y,z in s.vertices]
    return s


def mask(s,b,x,y,z,w,h,c,*,grim=False,eyes=LIGHT):
    """Cut cheek, brow and bridge planes on either side of a recessed socket."""
    def p(u,v,d):
        return x+u*w,y+d*w,z+v*h
    shell(s,[(z+h*v,x,y+w*o,w*r,w*l,b,t) for v,o,r,l,t in [
          (-1,.18,.37,.32,wash(c,.42)),(-.6,.07,.73,.51,c),(-.09,.07,.96,.66,c),
          (.55,.11,.96,.66,c),(.94,.13,.66,.54,wash(c,.66)),(1,.12,.26,.34,INK)]],
          10,power=.69,rough=.026,flat=True)
    for sign,_ in SIDES:
        def cut(col,pts,depth=.37):
            relief(s,b,col,[p(sign*a,v,d) for a,v,d in pts],depth*w,.18,.053*w)
        cut(INK,[(.04,.06,-.78),(.73,.29,-.61),(.91,.03,-.53),(.53,-.22,-.71),(.135,-.17,-.75)])
        cut(eyes,[(.175,-.037,-.843),(.701,.112,-.743),(.55,-.027,-.817),(.30,-.091,-.835)],.24)
        cut(wash(c,1.12),[(-.04,.04,-.83),(.08,.628,-.61),(.64,.72,-.49),(.984,.42,-.42),(.75,.25,-.667)])
        cut(c,[(.89,.012,-.45),(.836,-.41,-.5),(.611,-.69,-.47),(.53,-.365,-.65),(.258,-.233,-.75)])
        if grim:
            cut(wash(c,.54),[(.512,-.23,-.7),(.87,-.07,-.519),(.51,-.53,-.68)])
    vein(s,b,c,[p(0,.31,-.59),p(0,-.142,-.83),p(0,-.319,-.91),p(0,-.4,-.61)],
         [w*.16,w*.146,w*.256,w*.13],5,flat=True)
    m=.28 if grim else .11
    relief(s,b,INK,[p(a,v,d) for a,v,d in [(-.56,-.71,-.55),(-.34,-.5,-.695),(.28,-.483,-.7),
        (.58,-.68,-.57),(.11,-.5-m,-.63),(-.25,-.51-m,-.64)]],w*.39,.12,.002)
    if grim:
        for i in range(-2,3):
            a=i*.155
            vein(s,b,BONE,[p(a,-.49,-.64),p(a,-.555,-.706),p(a,-.604-.028*cos(i),-.691)],
                 [w*.068,w*.079,w*.044],4,flat=True)


def tatters(s,b,c,points,widths):
    vein(s,b,c,points,widths,5,thin=.21,flat=True)


def spectral(kind,bones):
    s=Skin()
    s.weathered=True
    echo=kind=='echo'
    keeper=kind=='warden'
    host=kind=='host'
    hammer=kind=='charger'
    s.keep_section=hammer  # crossed bindings need four points of contact
    pale,blue,slate,drift,honey=map(tone,('c2d3c6','435569','273342','718282','ba8454'))
    coat,lining,face=map(tone,{
        'charger':('354d61','86503a','ab7848'),'host':('263a40','498684','d4d6bd'),
        'stalker':('a69b7e','39525e','97b3ad'),'echo':('475466','c9c7af','95cbca'),
        'warden':('604433','32414b','b48753')}[kind])
    W={'charger':.267,'host':.159,'echo':.164,'warden':.239,'stalker':.196}[kind]
    z0=.20 if keeper else .126
    # Tension lines flow from the shoulders to the trailing edge, leaving free pendant strips.
    shell(s,[(z0,.036,.147,W*.32,.048,'hem',INK),(.396,.024,.113,W*.67,.084,'hem',slate),
             (.69,-.015,.061,W*.83,.11,{'hem':.72,'core':.28},lining),
             (.90,-.007,.015,W*.78,.113,'core',slate),(1.087,.012,-.009,W*.75,.126,'core',coat),
             (1.24,0,-.061,W*1.11,.134,'core',coat),(1.336,0,-.063,W*.85,.112,'core',coat),
             (1.428,0,-.083,.079,.086,'core',INK)],24,power=.8,pleat=.098,hem=.204)
    for i in range(12):
        a=i*tau/12+.087
        x,y=sin(a)*W,cos(a)*.139
        hem=z0+.119*(sin(i*3.714)+.56)
        col=lining if i%5==0 else coat
        vein(s,['core','core',{'core':.45,'hem':.55},'hem','hem'],
             [slate,col,wash(col,.91),wash(col,.67),mix(col,INK,.84)],
             [(x*.57,y*.51,1.126),(x*.78,.019+y*.83,.928),(x,.052+y,.718),
              (x*(.86+.26*cos(i)),.105+y,.451+.06*sin(i)),(x*1.19+.095*sin(i*5),.178+y,hem)],
             [.047,.072,.081,.052+.019*sin(i),.002],5,thin=.3,flat=True)
    if host:
        vein(s,'core',[OAK,BRASS,OAK], [(-.404,.083,1.152),(0,.16,1.066),(.404,.083,1.152)],.061,6,flat=True)
    if not host:
        for f in (1,-1):
            a=-.033 if f==1 else .032
            vein(s,'core',[INK,lining,pale if echo else lining,lining,slate],
                 [(f*.048,-.043,1.363),(f*.112,-.164,1.331),(f*.05,-.202+a*.34,1.217+a),
                  (-f*.052,-.168+a*.36,1.108+a),(-f*W*.55,-.062,.953)],
                 [.049,.045,.051,.044,.032],6,thin=.48,flat=True)
        for j in range(3 if keeper else 2):
            cord(s,'core',STRAW if keeper else wash(lining,.91+.33*j),0,.01,.913+.028*j,W*.886,.143,.018,tilt=.028*(-1)**j)
        for j in range(2):
            tatters(s,['core','core','hem','hem'],[BRASS,RED,RED,INK],[(.012,-.099,.942),(.027,-.156,.891),(.076*j,-.123,.632),(.18*j-.051,-.079,.446-.106*j)],[.031,.024,.03,.002])
    else:
        relief(s,'core',LIGHT,[(0,-.172,1.31),(.088,-.17,1.168),(.035,-.149,.83),(0,-.108,.69),(-.055,-.138,.85),(-.08,-.183,1.16)],.153)
    # Each mask has a distinct aspect, cheek cut and backing.
    mw,mh={'host':(.124,.139),'stalker':(.094,.144),'warden':(.176,.206),
           'charger':(.122,.191),'echo':(.091,.132)}[kind]
    mask(s,'head',0,-.145,1.486,mw,mh,face,grim=hammer or kind=='stalker')
    if keeper:
        # Carved, bound crest instead of the charger's brow wrap.
        for j in (-1,0,1):
            x=.088*j
            relief(s,'head',wash(OAK,1.21),[(x-.061,-.164,1.588),(x-.052,-.11,1.737),(x,-.121,1.855-.06*abs(j)),
                (x+.052,-.115,1.727),(x+.059,-.151,1.587)],.123)
        seal(s,'head',.007,-.229,1.704,.051,.104)
    if keeper or hammer:
        shell(s,[(1.288,0,-.064,.115,.105,'head',INK),(1.535,0,-.076,mw,.116,'head',OAK),
             (1.647,0,-.059,mw*1.03,.121,'head',face),(1.685,0,-.049,mw*.91,.112,'head',OAK)],
             10,power=.39,rough=.056,flat=True)
        cord(s,'head',RED,0,-.093,1.615,mw*1.104,.128,.019,tilt=.029)
    else:
        # Folded cowl falls behind the face with tapered separate locks.
        hair=lining if echo else INK
        shell(s,[(1.18,0,.03,.119,.074,'head',slate),(1.422,0,-.025,.137,.126,'head',hair),
             (1.57,0,-.06,.141,.137,'head',hair),(1.658,.006,-.1,.096,.099,'head',hair),
             (1.681,.012,-.09,.031,.045,'head',hair)],14,pleat=.07)
        for f,_ in SIDES:
            for i in range(4):
                tatters(s,'head',[hair,hair,mix(hair,slate,.36),INK],
                    [(f*.041,-.118,1.62),(f*(.092+.008*i),-.182+i*.052,1.542),
                     (f*(.126+.013*i),-.153+i*.057,1.366),
                     (f*(.179+.037*sin(i)),.048+i*.061,1.051+.09*cos(i*4))],[.043,.041,.031,.002])
    for f,n in SIDES:
        arm,fore,hand='arm'+n,'fore'+n,'hand'+n
        if host:
            door(s,f,n)
            continue
        _,a,b,_=next(k for k in bones if k[0]==arm)
        _,_,c,_=next(k for k in bones if k[0]==fore)
        A,B,C=map(Vector,(a,b,c))
        sleeve=lining if echo or kind=='stalker' and f==1 else coat
        w=(.134+.034*f) if echo else .092 if hammer else .081
        vein(s,['core',arm,arm,{arm:.49,fore:.51},fore,fore,fore],
             [slate,sleeve,sleeve,wash(sleeve,.78),sleeve,wash(sleeve,1.25),slate],
             [A*.72+Vector((0,-.036,.377)),A,A.lerp(B,.34),B,B.lerp(C,.73),C,C+Vector((0,0,-.021))],
             [.087,w*1.1,w,w*.79,w*1.03,w*1.05,w*.93],10,thin=.85,flat=True)
        if echo or kind=='stalker':
            for j in range(5 if echo else 3):
                t=(j-2)*.045
                pos=Vector((f*(.17 if echo else .105),t,.096*sin(4*j)))
                vein(s,[arm,arm,fore,fore,fore],[sleeve,wash(sleeve,.92),sleeve,mix(sleeve,slate,.45),slate],
                     [A,A.lerp(B,.36)+pos*.62,B+pos,C+pos*.91,C+Vector((pos.x*1.36,.142+t,-.253+.124*cos(j*3.91)))],
                     [.078,.069,.072,.059,.002],5,thin=.7,flat=True)
        vein(s,hand,[slate,drift,drift], [C+Vector((0,0,.042)),C,C+Vector((0,-.029,-.09))],[.03,.037,.044],7,thin=.62)
        for j in range(0 if hammer and f==1 else 4):
            x=(j-1.5)*.018
            vein(s,hand,[drift,pale,LIGHT],[C+Vector((x,-.022,-.054)),C+Vector((x*1.14,-.054,-.122)),
                C+Vector((x*1.27,-.117,-.164+.021*cos(j*2)))],[.014,.012,.002],5)
        if hammer:
            mantle(s,f,n,keeper)
        elif keeper:
            mantle(s,f,n,True)
    if kind=='stalker':
        for j in range(3):
            tatters(s,['core','core','core','core','hem','hem'],[coat,BONE,coat,coat,lining,INK],
                 [(-.144,.011,1.273),(-.18,-.169,1.298-j*.028),(-.104,-.244,1.241-j*.043),
                  (.147,-.129,1.054-j*.057),(.152,-.101,.643),(.21+.061*j,.159,.216+j*.096)],
                 [.047,.06,.056,.054,.057,.003])
    if hammer:
        mallet(s)
    if echo:
        # A split paper veil sits across the brow; narrow silent face.
        relief(s,'head',BONE,[(0,-.256,1.435),(-.069,-.207,1.511),(-.095,-.177,1.616),
            (0,-.198,1.676),(.093,-.175,1.611),(.072,-.207,1.517)],.086)
        vein(s,'head',RED,[(0,-.179,1.648),(0,-.247,1.536),(0,-.268,1.476)],[.009,.012,.001],4)
        for i in range(2):
            r=.229+i*.048
            path=[(r*cos(j*pi/16),.065,1.384+r*sin(j*pi/16)) for j in range(17)]
            vein(s,'head',BRASS if i else LIGHT,path,.009+i*.003,5)
            for f,n in SIDES:
                vein(s,'head',BRASS,[(f*.075,0,1.314),(f*r,.065,1.384),(f*(r+.034),.073,1.45)],[.025,.019,.001],5)
    return s


def mantle(s,f,n,keeper):
    # Split planks and lacquered lamellae overlap toward the outside of the shoulder.
    for i in range(1 if keeper else 3):
        x=.161+.026*i
        z=1.376-.102*i
        b='arm'+n if not keeper else 'core'
        color=[OAK,tone('875337'),tone('966441')][i]
        relief(s,b,color,[(f*u,y,v) for u,y,v in [
            (x-.059,-.102,z),(x+.053,-.167,z+.021),(x+.171,-.102,z-.143),
            (x+.164,-.088,z-.225),(x-.019,-.168,z-.099)]],.217,.17,.016)
        vein(s,b,BRASS if i==0 else RED,[(f*(x-.02),-.176,z-.048),(f*(x+.043),-.181,z-.088),
             (f*(x+.144),-.127,z-.16)],[.011,.014,.008],5)
    if keeper:
        relief(s,'core',OAK,[(f*x,y,z)for x,y,z in [(.109,-.137,1.325),(.161,-.051,1.469),(.247,-.039,1.538),(.282,-.11,1.182),(.24,-.119,.922),(.148,-.153,1.052)]],.194)
        for i in range(3):
            x=.056+.067*i
            shell(s,[(.238+i*.056,f*(x+.049),.093,.018,.039,'hem',INK),
                     (.407+i*.054,f*(x+.02),.068,.062,.101,'hem',OAK),
                     (.77,f*x,.02,.06,.153,'core',OAK),(.98,f*x,0,.050,.119,'core',IRON),
                     (1.267,f*x,-.061,.067,.117,'core',OAK),
                     (1.386-i*.027,f*(x+.022),-.031,.049,.095,'core',STRAW)],8,power=.39,rough=.043,flat=True)
        for j in range(2):
            cord(s,'core',STRAW,0,0,.872+.051*j,.256,.178,.021,tilt=.068*(-1)**j)
        vein(s,'core',STRAW,[(f*.169,-.059,1.286),(f*.207,-.167,1.241),(f*.144,-.19,1.072),
             (f*.049,-.182,.919),(f*.016,-.168,.857)],.017,5)


def mallet(s):
    b='handL'
    for i in range(4):
        z=.775-i*.023
        vein(s,b,tone('819588'),[(.297,-.168,z),(.321,-.209,z),(.354,-.207,z),(.365,-.163,z)],.013)
    vein(s,b,[INK,OAK,STRAW,OAK,OAK],[(.273,-.168,.436),(.306,-.169,.654),(.332,-.168,.79),
         (.43,-.105,1.332),(.475,-.108,1.559)],[.052,.032,.033,.037,.05],8,flat=True)
    for i in range(5):
        cord(s,b,STRAW,.306+.004*i,-.17,.59+.016*i,.038,.04,.009,n=10)
    for sign,_ in SIDES:
        pts=[(.446,-.097,1.436),(.486,-.091+sign*.142,1.473),(.501,-.083+sign*.217,1.495)]
        vein(s,b,[OAK,OAK,tone('b7885a')],pts,[.162,.145,.114],6,flat=True)
        vein(s,b,[INK,BRASS,IRON],[(.456,-.095+sign*d,1.457)for d in (.061,.085,.099)],
             [.167,.178,.168],6,flat=True)
    for j in range(2):
        relief(s,b,RED if j else BRASS,[(.498+x,-.30-.023*j,1.496+z) for x,z in
             [(0,.08-j*.027),(.071-j*.026,.0),(0,-.08+j*.027),(-.071+j*.026,.0)]],.061)


def door(s,f,n):
    b='panel'+n
    vein(s,'core',OAK,[(f*.099,0,1.26),(f*.253,.017,1.165),(f*.407,.014,1.12)],
         [.079,.061,.059],6,flat=True)
    def fill(c,path,d=.066,y=-.045):
        relief(s,b,c,[(f*u,y+.27*(u-.405),v)for u,v in path],d,.101,.009)
    fill(OAK,[(.212,1.418),(.491,1.661),(.603,1.561),(.609,.636),(.515,.319),(.451,.15),(.331,.367),(.216,.62)],.137)
    fill(tone('c4a679'),[(.266,1.407),(.52,1.559),(.557,1.471),(.55,.631),(.46,.365),(.269,.692)],.052,-.074)
    # Recessed hanji lattice and iron corner bolts on each separately hinged leaf.
    for i in range(4):
        x=.269+i*.094
        high=1.412+i*.041
        low=.644-abs(sin(i))* .19
        fill(wash(OAK,.62),[(x-.011,low),(x-.011,high),(x+.011,high),(x+.011,low)],.046,-.103)
    for i in range(7):
        z=.67+.121*i
        fill(INK if i in {1,5} else OAK,[(.25,z-.009),(.25,z+.016),(.559,z+.076),(.559,z+.048)],.05,-.101)
    for z in (.81,1.29):
        fill(IRON,[(.198,z-.044),(.406,z-.023),(.474,z+.028),(.414,z+.073),(.202,z+.034)],.072,-.119)
        x=.366
        vein(s,b,BRASS,[(f*x,-.099,z+.017),(f*x,-.163,z+.017)],.023)
    for side in (.218,.582):
        vein(s,b,[INK,OAK,BRASS],[(f*side,.003+.27*(side-.405),.607),(f*side,.013+.27*(side-.405),1.448),
             (f*(side+.013),.016+.27*(side-.405),1.59 if side>.3 else 1.49)],[.036,.038,.011],5,flat=True)
    for j in range(3):
        x=.315+.091*j
        fill(tone('55362a'),[(x-.019,.702),(x,.432),(x+.027,1.448),(x-.011,1.472)],.077,.098)


def seal(s,b,x,y,z,w,h):
    relief(s,b,BONE,[(x+w*a,y+.006*cos(v*3),z+v*h)for a,v in [(-1,.98),(.86,1),(.9,.19),
          (1,-.91),(.38,-.76),(.059,-1),(-.98,-.83),(-.84,-.21)]],.048,.05,.007)
    for pts in [[(-.72,.76),(.56,.76)],[(0,.89),(0,.267),(.57,.42),(-.41,.57),(-.64,.218),(.46,.13)],
                [(-.62,-.16),(.47,-.06),(.54,-.33),(-.296,-.29),(.12,-.652)]]:
        vein(s,b,RED,[(x+u*w,y+.006*cos(v*3)-.021,z+v*h)for u,v in pts],w*.119,5)


def roots(s,w,d,h,oak,trim):
    for i in range(11):
        t=tau*i/11
        r=.376+.079*sin(i*3.5)
        if h>.8 and cos(t)<-.55:
            r*=.72
        x,y=sin(t),-cos(t)
        key='rootL' if x>0 else 'rootR'
        lean=.072*cos(i*4)
        vein(s,[ 'core','core',key,key,key,key],[oak,trim,oak,wash(oak,.82),oak,INK],
            [(w*.64*x,d*.76*y,h*(1+.1*sin(i))),(w*x,d*y,h*.57),
             (w*x*1.12,d*y*1.22,.206),(x*r*.74+lean,y*r*.72,.088),(x*r,y*r,.042),
             (x*r*1.32-lean,y*r*(1.12 if y>0 else 1.33),.013)],[.044,.059,.073,.066,.04,.003],7,flat=True)
        vein(s,key,[trim,oak,INK],[(x*r*.74+lean,y*r*.72,.088),(x*r+y*.092,y*r-x*.094,.057),
             (x*r*1.26+y*.139,y*r*1.251-x*.12,.018)],[.039,.031,.002],5,flat=True)


def earth():
    s=Skin()
    s.weathered=True
    c,d=map(tone,('594132','876443'))
    shell(s,[(.02,0,0,.146,.124,'core',INK),(.26,.008,0,.17,.169,'core',c),
             (.596,.042,.01,.128,.131,'core',c),(.882,.012,0,.151,.14,'core',d),
             (1.19,-.03,.008,.167,.143,'core',c),(1.389,-.043,0,.163,.134,'crown',c),
             (1.474,-.057,0,.132,.117,'crown',d)],10,power=.48,rough=.081,flat=True)
    roots(s,.144,.127,.681,c,d)
    vein(s,'core',[c,c,d,c,d],[(.022,.098,.199),(.025,.197,.462),(.044,.164,.89),(-.038,.164,1.276),(-.12,.111,1.497)],[.087,.086,.071,.088,.009],6,flat=True)
    for i in range(9):
        t=i*tau/9
        x,y=sin(t)*.146,-cos(t)*.137
        vein(s,['core','core','core','crown','crown'],[c,INK,c,d,wash(d,1.32)],
             [(x*.74,y*.73,.439),(x+.036,y,.683),(x,y,.941),(x-.043,y,1.26),(x*.91-.041,y*.85,1.562+.103*sin(i*7.59))],
             [.026,.031,.038,.043,.007],6,flat=True)
    seal(s,'core',-.025,-.186,1.01,.115,.351)
    relief(s,'core',CLOTH,[(.053,-.192,1.31),(.157,-.125,1.271),(.217,.029,.878),
           (.192,-.076,.727),(.088,-.187,.874)],.092,.07,.007)
    for i in range(3):
        cord(s,'core',STRAW,.009,-.013,.73+.031*i,.207,.201,.018,tilt=.066*(-1)**i)
    for i in range(2):
        vein(s,'core',STRAW,[(.059,-.2,.771),(.169,-.153,.69),(.204,-.062,.522),
              (.232,-.124,.461-i*.079)],[.026,.018,.022,.002],5)
    return s


def grimace(s,z,w,h,y,c,stone,pier=False):
    ferry=stone and not pier
    # The gaping mouth is the front of a heavy carved cap; not a separate floating head.
    b='crown'
    pit=tone('21191b')
    lichen=tone('737047') if stone else RED
    lip=wash(c,.72) if stone else tone('884235')
    def p(x,v,d):
        return (x*w,y+w*d,z+h*v)
    shell(s,[(z+h*v,0,y+w*d,w*r,w*t,b,col)for v,d,r,t,col in [
        (-.99,.116,.711,.584,wash(c,.64)),(-.711,.02,.893,.792,c),
        (-.219,.0,.984,.819,wash(c,.58)),(.37,.031,1,.874,c),
        (.794,.065,.974,.789,c),(1,.065,.80,.76,lichen if stone else c)]],
        12,power=.54,rough=.042,flat=True)
    if stone:
        shell(s,[(z+h*v,o*w,y,w*rx,w*ry,b,col) for v,o,rx,ry,col in [
            (.441 if ferry else .62,0,1,.88,IRON),(.613 if ferry else .724,0,1.161,1.112,c),(.978,-.04,1.082,.971,wash(c,1.32)),(1.083,-.128,.827,.878,c)]],
            12,power=.36,rough=.061,flat=True)
        for i in range(5):
            x=.81*sin(i*4)
            vein(s,b,lichen,[p(x,.891,.36*cos(i)),p(x,1.035,.45*cos(i)),p(x*.65,1.104,.43*cos(i))],
                 [w*.169,w*.205,w*.087],5,thin=.46,flat=True)
    # Lips, separated uneven teeth and a lower lip rolled away from the mouth.
    # The pier clenches its mouth. The river stone has a hollow howl.
    def edge(x,up):
        if pier:
            return -.39+.134*cos(4*x)+.076*up+.051*x
        if ferry:
            return -.626+.126*cos(4*x)+up*(.369-.43*x*x)
        return -.426-.163*x*x+.129*x+.168*up
    lipline=[i*.149 for i in range(-5,6)]
    for up in (1,-1):
        pts=[]
        for i,x in enumerate(lipline):
            v=edge(x,up)+.016*sin(i*4)
            d=-1.112+.25*x*x
            pts.append(p(x,v,d))
            if i in (0,10) or pier or (i==7 and up<0):
                continue
            tooth=(.109 if ferry else .16)+.033*sin(i*5)
            vein(s,b,wash(c,1.33) if stone else STRAW,[p(x,v,d+.056),p(x,v-up*.085,d-.008),
                 p(x+.016,v-up*tooth,d+.021)],[w*.061,w*.074,w*.057],5,flat=True)
        vein(s,b,lip,pts,w*(.121 if ferry else .084),7)
    relief(s,b,pit,[p(x,edge(x,u),-1.052+.226*x*x) for u in (-1,1)
                    for x in lipline[::u]],.49*w,.125,.018)
    for f,_ in SIDES:
        def bar(col,pts,r,n=6):
            vein(s,b,col,[p(f*x,v,d)for x,v,d in pts],[w*k for k in r],n,flat=True)
        bar(c,[(.821,.22,-.018),(1.091,.186,-.302),(1.109,-.065,-.305),(.984,-.231,-.374)],
            [.18,.16,.112,.084])
        bar(IRON if stone else tone('422827'),[(.111,.175,-.875),(.414,.212,-.941),(.684,.177,-.883),(.882,.239,-.717)],
            [.106,.242,.21,.101])
        if pier:
            bar(wash(c,1.35),[(.18,.15,-.973),(.395,.181,-1.087),(.726,.264,-.947)],
                [.021,.068,.021])
            bar(c,[(.016,.152,-1.101),(.382,.265,-1.137),(.749,.357,-.974),(.963,.548,-.797)],
                [.14,.134,.226,.151],5)
        elif ferry:
            bar(wash(c,1.43),[(.263,.22,-.953),(.436,.169,-1.03),(.625,.241,-.946)],
                [.024,.138,.015],9)
            bar(pit,[(.446,.16,-1.052),(.436,.152,-1.176)],[.09,.065],8)
            bar(c,[(.02,.36,-.965),(.389,.346,-1.096),(.774,.406,-1.042),(.975,.518,-.78)],
                [.233,.131,.192,.172],7)
            bar(c,[(.052,-.031,-1.103),(.246,-.027,-1.312),(.414,-.065,-1.13)],
                [.136,.149,.103])
        else:
            bar(wash(c,1.9),[(.21,.131,-1.011),(.43,.173,-1.044),(.584,.18,-1.038),(.701,.18,-.97)],
                [.04,.152,.132,.016],9)
            bar(pit,[(.436,.171,-1.097),(.431,.173,-1.226)],[.089,.059],8)
            bar(c,[(.014,.182,-.898),(.21,.292,-1.072),(.506,.451,-1.015),(.836,.504,-.893),(.953,.622,-.609)],
                [.154,.149,.158,.127,.026],8)
        bar(wash(c,1.2),[(.32,-.125,-.84),(.593,-.075,-.99),(.761,.026,-.939),(.91,.037,-.714)],
            [.095,.119,.117,.056])
        bar(lip,[(.046,-.038,-.961),(.252,-.11,-1.16),(.375,-.105,-1.095),(.5,-.142,-.913)],
            [.128,.113,.101,.053])
        bar(c,[(.416,-.125,-.91),(.754,-.238,-.949),(.868,-.436,-.81),(.809,-.735,-.634)],
            [.029,.093,.076,.024])
    vein(s,b,wash(c,1.14),[p(0,.34,-.84),p(-.028,.203,-1.024),p(.03,-.076,-1.216),p(.043,-.16,-1.14)],
         [.176*w,.13*w,.241*w,.141*w],9,flat=True)
    for i in range(0 if ferry else 2):
        vein(s,b,wash(c,.68),[p(x,.549+.106*i+.046*cos(x*6),(-.863 if ferry else -.944)+(.12 if stone else .49)*abs(x))for x in [-.81,-.36,0,.38,.88]],
            [.046*w]*5,5)
    vein(s,b,c,[p(-.68,-.814,-.639),p(-.281,-.865,-.828),p(.242,-.852,-.912),p(.68,-.736,-.689)],
        [w*.099,w*.142,w*.144,w*.093],8,flat=True)


def post(variant):
    s=Skin()
    s.weathered=True
    pier=variant=='pier_warden'
    s.keep_section=variant=='warden'
    stone=variant=='ferry_warden'
    timber,dark,weather,rock,shade,lichen=map(tone,('674938','372b24','957458','928c78','5e5d53','636042'))
    if pier:
        for f,name in SIDES:
            b='root'+name
            for i in range(7):
                a=tau*i/7
                x,y=cos(a)*.124,sin(a)*.129
                v=1.443+.201*sin(i*4.09+f)
                col=[timber,weather,wash(timber,.71)][i%3]
                path=[(.428*f+x,.216*f+y,.018+.025*cos(i)),(.368*f+x,.172*f+y,.41),
                      (.318*f+x,.119*f+y,.813),(.249*f+x,.062*f+y,1.176),(.23*f+x,.061*f+y,max(1.201,v)),
                      (.226*f+x*1.302,.064*f+y*1.26,v+.132+.112*cos(i*4))]
                vein(s,[b,b,{b:.41,'core':.59},'core','core','core'],[dark,col,col,col,weather,STRAW],path,
                     [.088,.093,.099,.094,.076,.014],6,flat=True)
            vein(s,[b,b,'core','core'],dark,[(f*.415,.198*f,.045),(.396*f,.171*f,.529),
                 (f*.241,.096*f,1.214),(f*.183,.015,1.381)],[.131,.142,.128,.123],8,flat=True)
            for j in range(3):
                cord(s,b,STRAW,.372*f,.171*f,.36+.034*j,.222,.226,.021,tilt=f*.052)
                cord(s,'core',STRAW,.252*f,.072*f,1.087+.045*j,.237,.225,.024,tilt=-f*.054)
            vein(s,'core',STRAW,[(f*.397,.086*f,1.254),(f*.29,-.159+f*.085,1.106),
                 (.024,-.187,.972),(-.275*f,-.149-.055*f,1.144)],.025)
            tatters(s,'core',CLOTH,[(f*.314,f*.071-.121,1.214),(f*.399,f*.043-.124,.946),
                  (f*.487,f*.072-.084,.684),(f*.527,f*.099,.598+f*.094)],[.045,.049,.034,.001])
        vein(s,'core',dark,[(-.372,-.072,1.27),(0,0,1.292),(.381,.064,1.302)],
             [.089,.143,.094],6,flat=True)
        start=len(s.vertices)
        grimace(s,1.574,.289,.289,-.079,rock,True,pier=True)
        # The narrow crushed jaw is lodged between the timbers.
        for i in range(start,len(s.vertices)):
            x,y,z=s.vertices[i]
            s.vertices[i]=(x*1.044,y+.025,z+.071*clamp((1.51-z)/.139)+.081*x)
        for f,_ in SIDES:
            for j in range(3):
                x=f*(.203+j*.047)
                tatters(s,'core',CLOTH,[(x,-.073+f*.07,1.298),(x,-.22+f*.073,1.201),
                    (x-.04,-.223+f*.05,.973),(x+.05,-.234,.683+.058*j)],[.024,.031,.021,.003])
        return s
    c=shade if stone else timber
    shell(s,[(.006,0,0,.192,.178,'core',dark),(.241,0,0,.186,.163,'core',c),
             (.52,.031,.012,.162,.164,'core',c),(.823,-.043,.019,.169,.167,'core',c),
             (1.049,-.014,0,.184,.168,'core',c),(1.289,.012,.006,.192,.154,'core',c)],
            13,power=.71,rough=.078,flat=True)
    for j in range(13):
        a=tau*j/13
        x,y=.16*cos(a),.158*sin(a)
        col=([rock,shade,lichen] if stone else [timber,weather,wash(RED,.75),dark])[j%(3 if stone else 4)]
        vein(s,'core',[dark,c,col,col,c],[(x*1.174,y*1.15,.033),(x+.039,y,.329),
             (x-.026,y,.757),(x,y,1.053),(x*.864,y,1.29)],[.041,.04,.047,.04,.025],6,flat=True)
    if stone:
        grimace(s,1.345,.261,.325,.003,rock,True)
        for i in range(7):
            a=-1.3+.44*i
            x,y=sin(a)*.212,-cos(a)*.207
            vein(s,'core',[shade,lichen,rock,shade],[(x*.6,y*.6,.032),(x,y,.237),(x,y,.65),(x*.793,y*.81,.98)],
                 [.093,.071,.048,.057],6,flat=True)
        for j in range(11):
            a=tau*j/11
            x,y=.289*cos(a),.268*sin(a)
            h=.217+.119*sin(j*4.8)
            shell(s,[(.009,x,y,.134,.146,'core',shade),(h*.641,x,y,.11,.128,'core',rock),
                     (h,x+.03,y,.068,.065,'core',lichen)],6,power=.69,flat=True)
        for f,_ in SIDES:
            for i in range(3):
                x,y=f*(.283+.021*i),.113*(i-1)
                h=.783+.098*i+.11*f if i!=1 else 1.149-.046*f
                vein(s,'core',[dark,timber,weather,STRAW],[(x*.94,y,.021),(x,y,.312),
                     (x*.988,y-.045,h),(x*1.114,y,h+.091)],[.089,.074,.067,.018],6,flat=True)
            for j in range(2):
                tatters(s,'core',STRAW,[(.17*f,-.06,.959),(.239*f,-.191,.858),(.262*f,-.212,.643),
                     (.207*f,-.209,.452+j*.087)],[.039,.027,.023,.002])
        for j in range(3):
            cord(s,'core',STRAW,0,0,.894+.039*j,.354,.227,.024,tilt=.096*(-1)**j)
    else:
        roots(s,.147,.146,.806,timber,weather)
        vein(s,'core',[dark,weather,timber,dark],[(.03,.083,.09),(.046,.27,.178),(.064,.217,.48),(.01,.12,1.03)],
             [.114,.116,.098,.068],8,flat=True)
        grimace(s,1.369,.203,.331,0,tone('97634c'),False)
        for f,_ in SIDES:
            vein(s,'crown',[dark,timber,weather,dark],[(0,.015,1.509),(f*.234,-.007,1.527),
                 (f*.445,-.034,1.562),(f*.487,-.04,1.589)],[.091,.079,.067,.044],5,flat=True)
            for j in range(3):
                x=.053*f*(.67+j)
                vein(s,'core',[RED,RED,dark],[(x,-.146,.963),(x-.04,-.173,.74),(x+.02,-.196,.336+.08*sin(j*5))],
                     [.019,.026,.002],5,flat=True)
        for i in range(8):
            a=tau*i/8
            x,y=.127*cos(a),.122*sin(a)
            vein(s,'crown',[timber,dark,weather],[(x,.017+y,1.533),(x,y,1.717+.051*cos(3*i)),
                 (x*.826,y,1.799+.062*sin(7*i))],[.074,.062,.011],6,flat=True)
        for i in range(2):
            cord(s,'crown',dark,0,.018,1.649+.035*i,.226,.208,.018,tilt=.021)
    return s


def lantern_body():
    s=Skin()
    s.weathered=True
    frame,light,blush,iron,ash=map(tone,('573a29','ffe3a1','bd7e44','3e3026','645758'))
    shell(s,[(.235,0,0,.084,.081,'core',iron),(.288,0,0,.199,.188,'core',frame),
             (.33,0,0,.226,.224,'core',blush),(.417,0,0,.233,.23,'core',light),
             (.547,0,0,.227,.222,'core',light),(.621,0,0,.216,.209,'core',blush),
             (.742,0,0,.038,.039,'crown',frame)],8,flat=True)
    # Bright core under the paper, soot at the seams and a cold train below.
    s.emission=(range(17,41),tone('efab57'),.42)
    for height,w in [(.285,.194),(.316,.231),(.619,.236),(.737,.058),(.768,.038)]:
        cord(s,'crown' if height>.69 else 'core',iron,0,0,height,w,w,.015,n=8)
    for j in range(8):
        x,y=sin(tau*j/8),cos(tau*j/8)
        vein(s,['core']*4+['crown'],[IRON,OAK,frame,iron,frame],
             [(x*.102,y*.102,.21),(x*.23,y*.226,.313),(x*.238,y*.233,.49),
              (x*.237,y*.225,.626),(x*.018,y*.018,.751)],[.007,.016,.012,.017,.013],5)
        for t in (1,2):
            a=tau*j/8-.096*t
            vein(s,'core',[frame,blush,blush],
                 [(x*.192,y*.192,.286),(.226*sin(a),.221*cos(a),.327),
                  (.222*sin(a+.014),.225*cos(a+.014),.383+.073*cos(5*j+t))],[.024,.018,.002],5,flat=True)
        dx=.035*sin(j*4)
        vein(s,['core','rootL',{'rootL':.36,'rootR':.64},'rootR','rootR'],
             [frame,IRON,ash if j%2 else IRON,wash(ash,.51),INK],
             [(.04*x,.037*y,.284),(.082*x,.07*y,.17),(.08*x+dx,.074*y,.014),
              (.121*x+dx,.083*y+.034,-.032+.057*cos(4*j)),(.127*x-.068,.111*y+.185,-.084-.059*sin(j*7))],
             [.051,.079,.064,.042,.001],5,thin=.63,flat=True)
    vein(s,'crown',iron,[(.054*sin(i*tau/14),0,.832+.082*cos(i*tau/14))for i in range(15)],.012,5)
    return s


def litter(s):
    """Load-bearing floor, hip rafters, ridge caps and overlapping funeral pennants."""
    s.weathered=True
    ebony,tile,wood,cloth,amber=map(tone,('382926','45434a','90623d','c1ad8c','ce873a'))
    for j in range(9):
        x=.094*(j-4)
        vein(s,'core',[ebony,wood,ebony],[(x,-.763,.258),(x,.04,.26),(x,.754,.26)],.074,4,thin=.58,flat=True)
    for f,n in SIDES:
        for j in range(12):
            y=(j-5.5)*.153
            u=abs(y/.88)**5
            path=[(f*x,y,z+d*u)for x,z,d in [(0,1.42,.142),(.17,1.277,.096),(.34,1.102,.076),(.591,1.049,.155)]]
            vein(s,'crown',[tile,IRON,tile,ebony],path,[.048,.039,.043,.047],7,flat=True)
            # Tile ends have a pale cut face and a dark lower lip.
            vein(s,'crown',BRASS,[(f*.566,y,path[-1][2]),(f*.614,y,path[-1][2]+.003)],.022,6,flat=True)
        vein(s,'core',wood,[(f*.442,-.77,.381),(f*.442,0,.377),(f*.442,.77,.381)],.032,5,flat=True)
        vein(s,'core',ebony,[(f*.478,-.727,.92),(f*.495,0,.936),(f*.478,.727,.92)],.064,6,flat=True)
        for j in range(7):
            y=(j-3)*.209
            vein(s,'core',[BRASS,wood,BRASS],[(f*.429,y,.245),(f*.441,y,.339),(f*.443,y,.416)],[.032,.026,.012],5)
            vein(s,'core',[wood,ebony,wood],[(f*.406,y,.846),(f*.484,y,.943),(f*.565,y,1.058)],
                 [.039,.062,.032],6,flat=True)
        for k in (-1,1):
            x=f*.405
            for j in range(3):
                cord(s,'core',STRAW,x,k*.708,.203+.034*j,.092,.085,.019,tilt=.035*(-1)**j,n=10)
            for z in (.137,.433,.783):
                cord(s,'core',BRASS,x,k*.708,z if z>.14 else .176,.063,.061,.023,n=8)
            vein(s,'core',[ebony,wood,ebony],[(x,k*.709,.024),(x,k*.709,.186),(x,k*.709,.312)],[.049,.054,.042],6,flat=True)
            veil=[(0,k*.877,1.528),(f*.159,k*.88,1.397),(f*.338,k*.884,1.19),(f*.598,k*.88,1.197)]
            vein(s,'crown',ebony,veil,.048,7,flat=True)
            vein(s,'crown',BRASS,[(a,b,c+.046)for a,b,c in veil],.018)
            vein(s,'crown',[ebony,BRASS,ebony,amber],[(f*.553,k*.872,z)for z in (1.091,1.225,1.266,1.354)],
                 [.045,.058,.044,.004],7,flat=True)
            for j in range(3):
                dx=j*.022
                vein(s,'crown',[amber,amber,BRASS],[(f*.553,k*.865,1.18),(f*(.539+dx),k*.859,.941),
                     (f*(.541+dx),k*.87,.712+.033*j)],[.011,.022,.003],5)
        # The lintel closes the timber frame but leaves the bed visibly empty.
        vein(s,'core',wood,[(-.475,f*.711,.881),(0,f*.711,.898),(.475,f*.711,.881)],.055,6,flat=True)
        for i in range(-4,5):
            x=i*.085
            tatters(s,'core',[wood,cloth,BONE,cloth],[(x,f*.728,.919),(x,f*.772,.83),
                 (x+.019,f*.787,.735),(x+.027,f*.792,.611+.061*sin(4*i))],[.058,.058,.049,.012])


def revenant(s,wrapped):
    b='hood' if wrapped else 'head'
    c=tone('95826a' if wrapped else 'd7cebb')
    y=-.212 if wrapped else -.145
    # hollow cheeks, narrow jaw and split hairline
    shell(s,[(1.307,0,y-.03,.027,.036,b,c),(1.347,0,y-.017,.061,.068,b,c),
             (1.399,0,y,.091,.09,b,c),(1.43,0,y,.088,.082,b,wash(c,.76)),
             (1.49,0,y+.011,.093,.098,b,c),(1.542,0,y+.016,.073,.076,b,INK)],16)
    for f,n in SIDES:
        def facet(color,points,d=.04):
            relief(s,b,color,[(f*x,y-dy,z) for x,dy,z in points],d,.23,.004)
        facet(BLACK,[(.004,.091,1.434),(.051,.087,1.451),(.081,.057,1.442),
                     (.064,.072,1.409),(.033,.091,1.399),(.013,.091,1.406)])
        facet(tone('dec694' if wrapped else 'e5daca'),
              [(.018,.098,1.424),(.039,.097,1.432),(.061,.087,1.431),(.047,.095,1.42),(.023,.098,1.419)],.02)
        facet(wash(c,.87),[(.003,.096,1.444),(.054,.084,1.464),(.086,.051,1.451),(.042,.089,1.451),(.012,.101,1.433)])
        facet(c,[(.02,.085,1.385),(.071,.075,1.411),(.087,.045,1.398),(.054,.075,1.381),(.034,.081,1.351)])
        vein(s,b,INK,[(0,y-.061,1.535),(.062*f,y-.062,1.504),(.087*f,y-.056,1.421),
                       (.079*f,y-.097,1.34),(.125*f,y-.081,1.244),(.098*f,y-.122,1.09)],
             [.022,.028,.022,.016,.013,.001],6,thin=.61)
    vein(s,b,c,[(0,y-.085,1.448),(0,y-.094,1.4),(0,y-.11,1.379),(0,y-.08,1.372)],
         [.008,.011,.017,.019],5,flat=True)
    relief(s,b,INK,[(-.034,y-.082,1.347),(-.012,y-.091,1.36),(.016,y-.091,1.356),
                    (.029,y-.083,1.342),(0,y-.09,1.338)],.026,.1,.002)
    shell(s,[(1.34,0,y+.08,.108,.1,b,BLACK),(1.47,0,y+.039,.116,.123,b,INK),
             (1.541,0,y+.014,.093,.102,b,BLACK),(1.574,0,y+.019,.046,.063,b,INK)],19,pleat=.045)
    if not wrapped:
        for i in range(-6,7):
            a=i*.021
            back=abs(i)*.016
            u=sin(i*11)
            vein(s,[b,b,{'head':.45,'hair':.55},'hair','hair','hair'],[BLACK,INK,BLACK,INK,BLACK,INK],
                 [(a*.57,-.1,1.527),(a*.82,.01-back,1.42),(a*1.17,.13-back,1.28),
                  (a*1.44+.04*u,.216-back,1.15),(a*1.48+.03*u,.328-back,1.02+.067*u),
                  (a*1.85-.05*u,.384-back,.904+.099*u)],[.031,.044,.036,.028,.015,.001],6,thin=.6)
    else:
        for i in range(-2,3):
            x=(-.052-.009*i) if i<1 else .048+.009*i
            tatters(s,b,INK,[(x,y-.055,1.512),(x*1.14,y-.066,1.46),(x*1.42,y-.079,1.371),
                            (x*1.53+.008,y-.091,1.19+.027*i)],[.009,.008,.005,.001])


def phantom():
    s=Skin()
    s.weathered=True
    revenant(s,False)
    brown,flax,dirt=map(tone,('4e3f32','dad0b8','716451'))
    shell(s,[(.723,0,.06,.113,.08,'core',dirt),(.928,0,0,.132,.104,'core',CLOTH),
             (1.12,0,-.042,.174,.126,'core',INK),(1.225,0,-.067,.195,.118,'core',brown),
             (1.29,0,-.083,.135,.089,'core',INK),(1.383,0,-.106,.057,.058,'head',dirt)],19,pleat=.061)
    for i in range(23):
        a=tau*i/23
        h=.127+.07*sin(i*7)+.066*cos(i*4)+(.18 if i%6<2 else 0)
        u='inside' if cos(a)>.42 else 'trainL' if sin(a)>0 else 'trainR'
        def skirt(r,y,z,t):
            return (sin(a+t)*r,y-.72*r*cos(a+t),z)
        vein(s,['core','core',{'core':.3,u:.7},u,u,u],[dirt,flax if i%2 else CLOTH,CLOTH,dirt,brown,INK],
             [skirt(.122,-.015,1.006,0),skirt(.165,.043,.831,-.08),skirt(.192,.092,.673,-.2),
              skirt(.214,.147,.431,-.34),skirt(.198,.227,.216+h*.63,-.51),skirt(.254,.312,h,-.82)],
             [.036,.056,.051,.068,.043,.004],4,thin=.45)
    for f,n in SIDES:
        ar='arm'+n
        fore='fore'+n
        hand='hand'+n
        vein(s,'core',flax,[(.059*f,-.119,1.311),(.083*f,-.182,1.217),(.032*f,-.19,1.126),
             (-.08*f,-.142 if f>0 else -.092,1.022),(-.138*f,-.036,.927)],[.031,.035,.039,.041,.019],6,thin=.48)
        shell(s,[(.678,.337*f,-.063,.123,.139,fore,brown),(.811,.292*f,-.097,.123,.141,fore,CLOTH),
                 (1.012,.234*f,-.099,.111,.104,{ar:.6,fore:.4},flax),(1.18,.178*f,-.065,.112,.1,ar,CLOTH),
                 (1.25,.132*f,-.057,.088,.08,'core',flax)],18,pleat=.095,hem=.12)
        for k in range(6):
            x=f*(.217+.041*k)
            tatters(s,fore,CLOTH,[(x*.87,-.162,.936),(x,-.204+.009*k,.805),
                 (x+.039*f,-.176+.031*k,.656+.098*sin(k*4))],[.025,.036,.001])
        for i in range(2):
            vein(s,'core',STRAW if i else brown,[(f*.147,.033,1.112),(f*.16,.042,1.248),
                 (f*.154,-.041,1.286+i*.018),(f*.166,-.164,1.246+i*.015),
                 (f*.157,-.197,1.134+i*.016),(f*.134,-.112,1.037)],[.02,.033,.028,.026,.023,.017],7)
        shell(s,[(.72,.261*f,-.145,.069,.081,fore,brown),(.767,.24*f,-.157,.091,.086,fore,INK),
                 (.864,.24*f,-.133,.082,.084,fore,dirt)],14,pleat=.08,hem=.031)
        vein(s,[fore,hand,hand,hand],flax,[(f*.244,-.143,.875),(f*.242,-.189,.784),
             (f*.227,-.227,.725),(f*.222,-.241,.694)],[.045,.029,.043,.037],9,thin=.74)
        for i in range(-2,3):
            x=f*(.227+.018*i)
            z=.593+.008*i*i+(.032 if i==-2 else 0)
            vein(s,hand,flax,[(x,-.228,.717),(x+.004*i*f,-.257,.668),(x+.008*i*f,-.25,z+.022),
                 (x+.007*i*f,-.228,z)],[.013,.01,.007,.002],5)
    cord(s,'core',brown,0,-.012,.972,.145,.115,.018,.036,.027)
    tatters(s,'core',BONE,[(.008,-.136,1.05),(-.032,-.15,.96),(-.109,-.107,.774),(-.187,.036,.552)],[.018,.035,.028,.002])
    return s


def shroud():
    s=Skin()
    s.weathered=True
    revenant(s,True)
    dirt,rot,hemp,old,pale=map(tone,('6e4f46','463630','92714d','ad9380','c6b4a8'))
    blend={'core':.53,'hem':.47}
    shell(s,[(.142,.07,.33,.058,.042,'rag',dirt),(.316,.035,.23,.13,.106,'hem',old),
             (.49,-.023,.12,.154,.117,'hem',old),(.673,-.038,.071,.181,.144,blend,pale),
             (.874,-.013,.015,.145,.129,'core',dirt),(.971,0,-.013,.18,.152,'core',old),
             (1.123,.018,-.051,.21,.178,'core',pale),(1.206,0,-.081,.188,.158,'core',old),
             (1.317,0,-.125,.096,.089,'hood',rot)],26,pleat=.084,hem=.093,rough=.035)
    # The hood frames a deep opening. Wrap from the forward edge to the nape.
    loops=[]
    for t,w,z,h,y,b,c in [(0,.113,1.411,.131,-.318,'hood',rot),
                            (1,.13,1.414,.168,-.334,'hood',pale),
                            (2,.15,1.415,.18,-.296,'hood',old),
                            (3,.167,1.41,.214,-.203,'hood',pale),
                            (4,.169,1.371,.205,-.077,'hood',old),
                            (5,.145,1.247,.137,.061,{'hood':.43,'core':.57},old),
                            (6,.115,1.131,.079,.074,'core',dirt)]:
        ring=[]
        for j in range(24):
            a=tau*j/24
            r=1+.04*cos(9*a+.4*t)
            ring.append(s.point((w*sin(a)*r,y+.031*cos(a+pi),z+h*cos(a)*r),
                                wash(c,1+.21*sin(9*a+.4*t)),b))
        loops.append(ring)
    for l,u in zip(loops,loops[1:]):
        for i in range(len(l)):
            s.faces.append((l[i-1],l[i],u[i],u[i-1]))
    for f,n in SIDES:
        for j in range(4):
            a=j/4
            vein(s,['hood','hood',{'hood':.56,'core':.44},'core','core'],
                 [pale,old,pale,old,dirt],[(f*(.11+.026*a),-.286+.16*a,1.487),
                 (f*(.135+.026*a),-.263+.15*a,1.329),(f*(.145+.056*a),-.187+.087*a,1.212),
                 (f*(.096+.08*a),-.201+.077*a,1.081),(f*(.04+.083*a),-.145+.041*a,.894)],
                 [.019,.044,.054,.041,.023],6,thin=.63)
        for j in range(4):
            z=.923+.014*j
            cord(s,'core',hemp if j%2 else rot,0,-.012,z,.187,.169,.017,j*-.009,f*(.046-.006*j))
    for j in range(3):
        cord(s,'hem',rot if j==2 else hemp,-.031,.11,.534+j*.027,.164,.129,.016,0,-.061)
    for j in range(11):
        a=tau*j/11
        def p(z,r,b,d,t=0):
            return (b+r*sin(a+t),d-r*.78*cos(a+t),z)
        tatters(s,['core','core',blend,'hem'],pale if j%2 else old,
            [p(.93,.14,-.008,-.017),p(.79,.165,-.024,.038,.18),p(.688,.194,-.036,.073,.23),
             p(.528+.058*sin(j*4),.165,-.03,.105,.42)],[.029,.055,.046,.002])
        tatters(s,['hem','hem','hem','rag','rag'],old if j%3 else dirt,
             [p(.551,.14,-.031,.11),p(.417,.166,-.017,.155,-.38),p(.318,.151,.023,.247,-.58),
              p(.207,.133,.072,.308,-.96),p(.108+.051*cos(j*4),.081,.098,.386,-1.19)],
             [.031,.043,.057,.037,.002])
    for f,n in SIDES:
        vein(s,['core','core',blend,'hem','hem','hem'],hemp,[(f*.134,-.095,.949),
             (f*.186,-.034,.871),(f*.226,.041,.776),(f*.202,.154,.622),
             (f*.253,.185,.532),(f*.247,.21,.483)],[.022,.013,.011,.009,.008,.001])
    return s

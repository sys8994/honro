"""Rebuild the Act 1 wooden guardians, procession pieces, ritual props and well."""
import argparse
from io import BytesIO
import json
from math import cos, pi, sin, sqrt
from pathlib import Path
from random import Random
import struct

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[3]
WORLD = ROOT / 'topview/assets/world3d'
WOOD = 'weathered timber'
STONE = 'granite'
PLAIN = 'matte pigment'
CLOTH = 'bleached cloth'


def linear(rgb, shade):
    def channel(value):
        s = min(1, value / 255 * shade)
        return s / 12.92 if s < .04045 else ((s + .055) / 1.055) ** 2.4
    return tuple(channel(int(rgb[i:i+2], 16)) for i in (0, 2, 4))


def unit(a, b, c):
    u, v = [tuple(y-x for x, y in zip(a, p)) for p in (b,c)]
    x, y, z = u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]
    length = sqrt(x*x+y*y+z*z)
    return (x/length,y/length,z/length) if length else (0,1,0)


class Model:
    def __init__(self, name):
        self.name = name
        self.parts = {}
        self.sockets = {}

    def face(self, points, color, material=PLAIN, shade=1):
        key = (self.part, material)
        data = self.parts.setdefault(key,[])
        n = unit(*points[:3])
        rgb = linear(color, shade)
        for i in range(1,len(points)-1):
            for x,y,z in (points[0], points[i], points[i+1]):
                uv = (x*.71+z*.36, -y*.68-z*.43) if material==WOOD else (x*.56+z*.51,-y*.58+z*.63)
                data.append(((x,y,z),n,rgb,uv))

    def box(self, x,y,z,w,h,d,color,material=WOOD):
        a,b,c=x-w/2,y-h/2,z-d/2
        X,Y,Z=x+w/2,y+h/2,z+d/2
        p=[(a,b,c),(X,b,c),(X,b,Z),(a,b,Z),(a,Y,c),(X,Y,c),(X,Y,Z),(a,Y,Z)]
        for k, corners in enumerate(((0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0))):
            self.face([p[j] for j in corners],color,material,(.75,1.04,.92,.83,1,.87)[k])

    def tube(self, path, sides, color, material=WOOD, seed=1):
        rng=Random(seed)
        rings=[]
        for i,(x,y,z,rx,rz) in enumerate(path):
            ring=[]
            for j in range(sides):
                t=2*pi*j/sides
                scale=rng.uniform(.91,1.08)
                ring.append((x+sin(t)*rx*scale,y+rng.uniform(-.045,.045)*rx,z+cos(t)*rz*scale))
            rings.append(ring)
        for i,(low,hi) in enumerate(zip(rings,rings[1:])):
            for j in range(sides):
                k=(j+1)%sides
                self.face((low[j],low[k],hi[k],hi[j]),color,material,rng.uniform(.84,1.15))
        self.face(rings[0][::-1],color,material,.65)
        self.face(rings[-1],color,material,1.14)

    def front_relief(self, center, outline, color, tip, material=WOOD):
        x,y,z=center
        rim=[(x+a,y+b,z) for a,b in outline]
        for i in range(len(rim)):
            self.face((rim[i],rim[(i+1)%len(rim)],(x+tip[0],y+tip[1],z+tip[2])),
                      color,material,(1.06,1.13,.87,1.02,.80)[i%5])


def guardian(kind):
    m=Model(kind)
    worn=kind.endswith('worn')
    quiet=kind.endswith('quiet')
    m.part='split heartwood and bark'
    m.tube([(-.012,0,0,.213,.165),(.006,.22,-.012,.193,.156),(-.013,.80,-.017,.183,.135),
            (.012,1.40,-.018,.190,.140),(.002,1.49,-.004,.202,.168),
            (.02,1.81,-.015,.235 if not quiet else .208,.183),
            (.014,1.97 if worn else 2.09,-.022,.174,.143)],10,'886147' if not quiet else '947653',seed=4+quiet)
    # Old splits lighten on the exposed grain and go dark on the inside.
    m.part='carved front'
    for x,tall,z in [(-.084,.62,.134),(.052,.71,.132),(.144,.52,.109)]:
        y=.26 if x<0 else .55
        m.face(((x,y,z),(x+.012,y+.12,z+.003),(x+.022,y+tall,z),(x+.002,y+.37,z+.008)),
               '4a3527',PLAIN,.92)
    # Carved eye sockets, long nose and lip silhouette remain visible in an oblique view.
    for s in [-1,1]:
        eye_y=1.805+(.024 if s==1 else 0)
        eye_x=s*(.095 if quiet else .108)
        brow=((- .079,-.018),(.054,-.027),(.075,.014),(.018,.042),(-.054,.035))
        m.front_relief((eye_x,eye_y,.153),brow,'423024',(0,0,.061),PLAIN)
        eye=((- .051,-.009),(-.012,-.031),(.036,-.017),(.054,.014),(.006,.026),(-.038,.016))
        m.front_relief((eye_x,eye_y+.003,.208),eye,'9c7951',(.006,0,.014 if quiet else .031))
        if quiet:
            brow=tuple((x,y*.56+s*x*.28) for x,y in brow)
        m.front_relief((eye_x+.008,eye_y+.05,.165),brow,'a98965',(-.005,.017,.053 if quiet else .076))
        cheek=[(-.055,-.024),(.046,-.033),(.056,.037),(-.018,.050)]
        m.front_relief((s*.133,1.665,.130),cheek,'8e674c',(s*.016,.015,.085))
    nose=[(-.090,-.069),(-.038,-.096),(.061,-.087),(.092,-.036),(.051,.114),(-.024,.157),(-.053,.092)]
    m.front_relief((.009,1.735,.167),nose,'ad8359',(.022,-.047,.122 if quiet else .146))
    jaw=((- .144,-.013),(-.109,-.048),(.074,-.044),(.135,-.006),(.106,.019),(-.027,.001),(-.111,.017))
    m.front_relief((-.008,1.583 if quiet else 1.589,.149),jaw,'6b4633',(0,-.043,.101))
    mouth=((- .111,.006),(-.051,-.032),(.072,-.027),(.103,.013),(.084,.019),(-.021,.004),(-.104,.021))
    m.front_relief((-.005,1.588,.209),mouth,'382c27',(.01,0,.021),PLAIN)
    if not quiet:
        for i in range(4):
            m.box(-.058+i*.035,1.592+(i%2)*.006,.233,.025,.018,.013,'a99567',PLAIN)
    m.part='crown'
    if worn:
        m.face([(-.14,1.92,.108),(.075,1.96,.117),(.038,2.087,.047),(-.081,2.01,-.092)],
               'a88357',WOOD)
    else:
        m.tube([(.011,1.98,-.026,.221 if not quiet else .183,.17),
                (.006,2.10 if quiet else 2.14,-.044,.178 if not quiet else .145,.13)],8,
               '715442',seed=8+quiet)
    return m


def cloth_panel(m, x,y,z,w,h,color,billow=.085,side=0):
    for i in range(4):
        a,b=i/4,(i+1)/4
        for j in range(3):
            u,v=j/3,(j+1)/3
            def p(s,t):
                along=(s-.5)*w+t*.09
                lift=y-t*h+sin(s*11)*.025*t
                drape=sin(s*7+t*4)*billow
                return (x+side*drape,lift,z+along) if side else (x+along,lift,z+drape)
            m.face((p(a,u),p(a,v),p(b,v),p(b,u)),color,CLOTH,.85+.11*sin(i*1.65+j*.79))


def bier(kind):
    m=Model(kind)
    stretcher=kind=='field_stretcher'
    empty=kind=='bier_frame'
    length=2.25 if stretcher else 2.66
    width=.91 if stretcher else 1.18
    handle=length/2+.51
    m.part='carrying poles and pads'
    for s in [-1,1]:
        m.box(s*width*.47,.31,0,.082,.087,handle*2,'7d5941')
        for z in (-handle+.17,handle-.17):
            m.sockets[f'grip_{s}_{z:.2f}']=(s*width*.47,.31,z)
            for x in [s*width*.47-.049,s*width*.47+.049]:
                m.box(x,.31,z,.016,.082,.27,'9d8a6d',PLAIN)
        for z in [-length*.34,length*.34]:
            m.box(s*width*.31,.09,z,.108,.18,.14,'6b5239')
    m.part='litter frame'
    for i in range(13):
        z=(i-6)*length*.073
        m.box(0,.359,z,width,.075,length*.070,'90765c' if i%3 else '7d674f')
    if stretcher:
        m.part='worn canvas'
        m.box(.01,.414,0,.70,.042,1.76,'837f68',CLOTH)
        m.box(0,.444,.64,.53,.096,.35,'a69d7f',CLOTH)
        return m
    m.part='lacquered body'
    for y,w,d,c in [(.42,width,2.66,'594238'),(.50,width*1.01,2.65,'6e4240'),(.61,width*.96,2.48,'4d5d53')]:
        m.box(0,y,0,w,.085,d,c,PLAIN)
    for s in [-1,1]:
        for z in (-1.17,-.79,-.39,0,.39,.79,1.17):
            m.box(s*width*.465,.71,z,.05,.24,.053,'8c6841' if z else 'b69554',PLAIN)
        m.box(s*width*.47,.82,0,.068,.055,2.48,'77493a',PLAIN)
    if empty:
        return m
    m.part='covered processional canopy'
    for s in [-1,1]:
        for z in (-1.10,1.1):
            m.box(s*.454,1.09,z,.046,.57,.045,'6d5140')
        for i in range(6):
            z=(i-2.5)*.393
            cloth_panel(m,s*.49,1.38,z,.330,.52,'a4906c' if i in (0,5) else 'cab68e',.043,side=s)
    for s in [-1,1]:
        for i in range(7):
            a=-1.38+i*.394
            b=a+.394
            def roof(z):
                rise=(abs(z)/1.4)**4*.085
                return [(0,1.72+rise,z),(s*.40,1.46+rise,z),(s*.67,1.44+rise,z)]
            start, end=roof(a),roof(b)
            for band in range(2):
                row=(start[band],start[band+1],end[band+1],end[band])
                m.face(row if s>0 else row[::-1],'64746a' if band==0 else '5a6961',CLOTH,
                       (.90,1,.98,1.06,.91,1,.90)[i])
        for z in [-1.38,1.378]:
            m.box(s*.53,1.417,z,.22,.054,.041,'7c5141',PLAIN)
    m.box(0,1.754,0,.10,.069,2.62,'564d3b',WOOD)
    m.sockets['canopy_center']=(0,1.72,0)
    return m


def binding(kind):
    m=Model(kind)
    wood=kind=='binding_wood'
    m.part='old wood'
    if wood:
        m.tube([(-.03,0,0,.25,.182),(.05,.69,0,.20,.174),(-.08,1.39,.021,.22,.175),(-.16,2.02,.05,.124,.111),
                (-.12,2.25,.049,.089,.094)],8,'665840',seed=18)
        m.tube([(-.05,1.30,.025,.119,.098),(.23,1.68,.011,.103,.102),(.39,1.92,.012,.063,.061)],7,'78664c',seed=9)
    else:
        m.tube([(0,0,0,.14,.12),(.005,.58,-.015,.132,.123),(-.018,1.29,-.019,.127,.121),
                (-.041,1.42,-.01,.088,.102)],8,'82654c',seed=33)
    m.part='rope and ritual marks'
    for i in range(7):
        y=(.92 if wood else .77)+i*.042
        r=(.24 if wood else .145)+.014*sin(i*2.3)
        rope=[]
        for j in range(14):
            a=j*pi/7
            b=(j+1)*pi/7
            def p(t, dy):
                return r*cos(t),y+sin(t+i)*.029+dy,r*sin(t)
            rope.append((p(a,-.016),p(a,.016),p(b,.016),p(b,-.016)))
        for edges in rope:
            m.face(edges,'aa9470',PLAIN,.96)
    for x,z,w,h,c in [(-.07,.25 if wood else .16,.115,.27,'be9f6b'),(.066,.25 if wood else .16,.083,.19,'8d6c58')]:
        cloth_panel(m,x,1.2 if wood else 1.1,z,w,h,c,.011)
    m.sockets['binding_center']=(0,1.09 if wood else .94,0)
    return m


def flags(kind):
    m=Model(kind)
    m.part='bamboo and ochre cloth'
    if kind=='funeral_flags':
        m.tube([(0,0,0,.030,.030),(.024,2.32,.004,.020,.021)],7,'9a8562')
        m.box(.17,2.23,.01,.49,.035,.038,'93805e')
        cloth_panel(m,.205,2.24,.026,.354,1.20,'b5a685',.108)
    else:
        for x in (-1.17,1.17):
            m.tube([(x,0,0,.045,.047),(x+.034,1.21,.024,.032,.036)],7,'75644d')
        for i in range(12):
            x=-1.14+i*.19
            def y(x):
                return .92+x*x*.17
            m.face(((x,y(x)-.016,-.01),(x+.19,y(x+.19)-.016,-.01),
                    (x+.19,y(x+.19)+.016,.01),(x,y(x)+.016,.01)),'a89871',CLOTH)
        for i,x in enumerate((-.87,-.46,-.15,.35,.77)):
            cloth_panel(m,x,.92+x*x*.17-.008,.006,.133,.22+(i%3)*.09,
                        ('b2a083','9d6d57','a89b72')[i%3],.051)
        m.box(.52,.861,.027,.118,.164,.026,'9b7550')
        m.box(.515,.858,.042,.019,.097,.004,'604b37',PLAIN)
    return m


def bell_rack():
    m=Model('bell_rack')
    m.part='low wooden rack'
    for x in (-.58,.58):
        m.box(x,.526,0,.102,1.051,.104,'74573d')
        m.box(x,.054,0,.18,.108,.35,'705c49')
    m.box(0,1.04,0,1.46,.11,.105,'8e6950')
    m.part='blackened bronze'
    for i,x in enumerate((-.38,0,.38)):
        m.box(x,.88,.01,.021,.21,.024,'8a775b',PLAIN)
        r=.09+i*.014
        m.tube([(x,.67,.005,r,r*.85),(x,.722,.005,r*.68,r*.59),(x,.825,.005,r*.37,r*.41)],9,'696c55',PLAIN,seed=12+i)
    return m


def well():
    m=Model('well')
    m.part='irregular granite ring'
    rng=Random(177)
    for row in range(3):
        count=(12,11,12)[row]
        y=row*.194
        turns=[2*pi*(i+(row%2)*.43)/count+rng.uniform(-.05,.05) for i in range(count)]
        for i,a in enumerate(turns):
            b=turns[i+1] if i+1<count else turns[0]+2*pi
            lo,hi=a+.013,b-.016
            inside=.655+rng.uniform(-.025,.037)
            outside=.975+rng.uniform(-.072,.083)
            top=y+.19+rng.uniform(-.026,.028)
            def point(t,r,h):
                return (sin(t)*r,h,cos(t)*r*.96)
            c=rng.choice(['aaaa9a','9a9b8f','beb6a4','858b7f','9f9b86'])
            t=(lo+hi)*.5
            for q,k in ((lo,t),(t,hi)):
                m.face((point(q,outside,y),point(k,outside,y),point(k,outside-.021,top),point(q,outside-.02,top)),c,STONE)
                m.face((point(k,inside,y),point(q,inside,y),point(q,inside,top),point(k,inside,top)),c,STONE,.67)
                m.face((point(q,outside-.02,top),point(k,outside-.021,top),point(k,inside,top),point(q,inside,top)),c,STONE,1.09)
            for t,reverse in [(lo,True),(hi,False)]:
                face=(point(t,inside,y),point(t,outside,y),point(t,outside-.02,top),point(t,inside,top))
                m.face(face[::-1] if reverse else face,c,STONE,.74)
    m.part='dark interior and old bucket'
    rim=[(.685*sin(i*pi/16),.012,.656*cos(i*pi/16)) for i in range(32)]
    m.face(rim,'2f2820',PLAIN)
    m.tube([(.23,.58,.51,.109,.105),(.25,.75,.52,.123,.114)],9,'857052',seed=7)
    m.sockets['mouth']=(0,.58,0)
    return m


def wood_texture():
    blob=(WORLD/'props/pine-compact.glb').read_bytes()
    n=struct.unpack_from('<I',blob,12)[0]
    document=json.loads(blob[20:20+n])
    view=document['bufferViews'][document['images'][0]['bufferView']]
    start=28+n+view['byteOffset']
    with Image.open(BytesIO(blob[start:start+view['byteLength']])) as image:
        grain=ImageOps.grayscale(image).resize((192,256),Image.Resampling.LANCZOS)
        # Preserve the existing grain while using it as a light multiplier over cut wood pigment.
        texture=Image.merge('RGB',tuple(grain.point(lambda v: min(247,base+v*.83)) for base in (157,153,145)))
        out=BytesIO()
        texture.save(out,'JPEG',quality=86,optimize=True)
        return out.getvalue()


def export(m, dest):
    doc={'asset':{'version':'2.0','generator':'HONRO Act 1 ritual props'},'scene':0,
         'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],
         'buffers':[{}],'materials':[]}
    binary=bytearray()
    def view(payload,target=None):
        binary.extend(bytes(-len(binary)%4))
        entry={'buffer':0,'byteOffset':len(binary),'byteLength':len(payload)}
        if target:
            entry['target']=target
        doc['bufferViews'].append(entry)
        binary.extend(payload)
        return len(doc['bufferViews'])-1
    def attribute(values,bounds=False):
        size=len(values[0])
        entry={'bufferView':view(b''.join(struct.pack('<'+'f'*size,*v) for v in values),34962),
               'componentType':5126,'count':len(values),'type':f'VEC{size}'}
        if bounds:
            entry.update(min=[min(v[i] for v in values) for i in range(size)],
                         max=[max(v[i] for v in values) for i in range(size)])
        doc['accessors'].append(entry)
        return len(doc['accessors'])-1
    def tex(name,data,mime):
        images=doc.setdefault('images',[])
        textures=doc.setdefault('textures',[])
        images.append({'bufferView':view(data),'mimeType':mime,'name':name})
        textures.append({'source':len(images)-1,'name':name})
        return {'index':len(textures)-1}
    def stone_tex(channel):
        name=f'cc0-granite-{channel}.webp'
        images=doc.setdefault('images',[])
        textures=doc.setdefault('textures',[])
        doc['extensionsUsed']=doc['extensionsRequired']=['EXT_texture_webp']
        images.append({'name':name,'uri':'../materials/'+name,'mimeType':'image/webp'})
        textures.append({'name':name,'extensions':{'EXT_texture_webp':{'source':len(images)-1}}})
        return {'index':len(textures)-1}
    assigned={}
    for material in dict.fromkeys(material for _,material in m.parts):
        pbr={'metallicFactor':0,'roughnessFactor':.87}
        definition={'name':material,'pbrMetallicRoughness':pbr,'doubleSided':material==CLOTH}
        if material==WOOD:
            pbr['baseColorTexture']=tex('HONRO ritual wood',wood_texture(),'image/jpeg')
        if material==STONE:
            pbr['baseColorTexture']=stone_tex('color')
            pbr['metallicRoughnessTexture']=stone_tex('rough')
            definition['normalTexture']={**stone_tex('normal'),'scale':.56}
            pbr['roughnessFactor']=1
        assigned[material]=len(doc['materials'])
        doc['materials'].append(definition)
    def node(name,**attrs):
        doc['scenes'][0]['nodes'].append(len(doc['nodes']))
        doc['nodes'].append({'name':name,**attrs})
    for name in dict.fromkeys(part for part,_ in m.parts):
        primitives=[]
        for (part,material), rows in m.parts.items():
            if part!=name:
                continue
            xyz,norm,rgb,uv=zip(*rows)
            attrs={'POSITION':attribute(xyz,True),'NORMAL':attribute(norm),'COLOR_0':attribute(rgb),'TEXCOORD_0':attribute(uv)}
            primitives.append({'attributes':attrs,'material':assigned[material]})
        node(name,mesh=len(doc['meshes']))
        doc['meshes'].append({'name':name,'primitives':primitives})
    for name,coords in m.sockets.items():
        node(name,translation=coords)
    binary.extend(bytes(-len(binary)%4))
    doc['buffers'][0]['byteLength']=len(binary)
    header=json.dumps(doc,ensure_ascii=True,separators=(',',':')).encode('ascii')
    header+=b' '*(-len(header)%4)
    dest.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(header)+len(binary),len(header),0x4e4f534a)+
                    header+struct.pack('<2I',len(binary),0x004e4942)+binary)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,default=WORLD/'act1')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    groups=((guardian,('jangseung-watch','jangseung-quiet','jangseung-worn')),
            (bier,('funeral-bier','field_stretcher','bier_frame')),
            (binding,('binding_wood','binding_post')),(flags,('ritual_rope','funeral_flags')))
    assets=[create(name) for create,names in groups for name in names]+[bell_rack(),well()]
    for model in assets:
        export(model,args.out/f'{model.name}.glb')


if __name__=='__main__':
    main()

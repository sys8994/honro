"""P4B. Bake the double-crowned village zelkova, its shadow LOD and CTE hulls.

Metres, glTF Y up, +Z faces the yard. The colliding rings below are also
the actual wood vertices. Finer limbs, offerings and foliage carry no hull.
Run from the repo root with Python + Pillow.
"""
import json
import struct
from io import BytesIO
from math import cos, sin, tau, sqrt, pi
from pathlib import Path
from random import Random
from importlib.util import spec_from_file_location, module_from_spec
from PIL import Image, ImageDraw

spec = spec_from_file_location("nature", Path(__file__).with_name("prepare-nature.py"))
art = module_from_spec(spec)
spec.loader.exec_module(art)
add, mul, sub, dot, cross, unit, lerp = art.add, art.mul, art.sub, art.dot, art.cross, art.unit, art.lerp
UP = (0, 1, 0)
KEY = "sacred-zelkova"
OUT = art.WORLD / "props"
CATALOG = art.ROOT / "topview/editable/terrain/doodads.json"
# The thread in Sodan's hand ends in the front knot.
KNOT = (-.55, 3.65, 2.56)


def length(x):
    return sqrt(dot(x, x))


def rounded(x):
    return tuple(round(v, 4) for v in x)


def frame(d, axis):
    u = sub(axis, mul(d, dot(axis, d)))
    if length(u) < .001:
        u = cross(d, (0, 0, 1))
    u = unit(u)
    # The CTE boundary swaps Y and Z, hence the reversed winding.
    return u, cross(u, d)


def bark_color(i, t):
    r = 1.17 + .32*cos(3.5*i) + .12*sin(i*7+t)
    return mul((.99, 1.01, .92), r)


class Tree:
    def __init__(self, far):
        self.far = far
        self.bark = art.Part("bark", "Heartwood and exposed roots")
        self.votives = art.Part("votive", "Five colours, brass, old straw and split wood")
        self.crown = art.Part("leaves", "Rust and old gold")
        self.hulls = []

    def sweep(self, path, sides, color=None, solid=False, furrow=0, scar=False):
        wood = color is None
        part = self.bark if wood else self.votives
        if self.far and not solid:
            sides = max(3, sides//2)
        u = (1, 0, 0)
        rings, centers = [], [p[:3] for p in path]
        travel = [0]
        for i, (x, y, z, radius) in enumerate(path):
            a, b = centers[max(0, i-1)], centers[min(i+1, len(path)-1)]
            u, v = frame(unit(sub(b, a)), u)
            ring = []
            if i:
                travel.append(travel[-1]+length(sub(centers[i], centers[i-1])))
            for j in range(sides):
                th = tau*j/sides
                angle = th+furrow*.12*sin(.27*y+th)
                k = radius*(1+furrow*(.12*sin(5*th+.22*y)+.073*cos(9*th+.36*y)+.055*sin(th*3-i*.26)))
                ring.append(rounded(add((x,y,z),add(mul(u,k*cos(angle)),mul(v,k*sin(angle))))))
            rings.append(ring)
        if solid:
            self.hulls.append(rings)
        repeats = max(1,round(path[0][3]*2.2))
        for i in range(1,len(path)):
            for j in range(sides):
                k = (j+1)%sides
                face = [rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]]
                radial = sub(lerp(face[0],face[2],.5),lerp(centers[i-1],centers[i],.5))
                a,b = (j*repeats/sides,(j+1)*repeats/sides)
                h,g = travel[i-1]*.31,travel[i]*.31
                tint = color or bark_color(j, i)
                if scar:
                    tint = mul((.38,.25,.135),.62+.34*cos(j*3))
                part.face(face,tint,radial,[(a,h),(b,h),(b,g),(a,g)])
        for idx,prev in [(0,1),(-1,-2)]:
            end = rings[idx]
            for j in range(1,sides-1):
                part.face([end[0],end[j],end[j+1]],color or (1.22,.98,.65),sub(centers[idx],centers[prev]))
        return rings

    def root(self, path):
        # Each convex span tapers into the next with rounded, buried shoulders.
        # Build the CTE roof and the visible crest with the same triangulation.
        for i,(a,b) in enumerate(zip(path,path[1:])):
            dx,dz = b[0]-a[0],b[2]-a[2]
            n=sqrt(dx*dx+dz*dz)
            u,v=dx/n,dz/n
            rings=[]
            outline=[(-.14,.33),(-.14,-.36),(.08,-.87),(.55,-1),
                     (.94,-.85),(1.14,-.31),(1.14,.27),(.90,.92),(.38,1),(.06,.93)]
            for scale,drop in [(.76,1.93),(1,.98),(.87,.46),(.6,.17),(.22,0)]:
                ring=[]
                for t,sign in outline:
                    x,y,z,w=lerp(a,b,t)
                    side=w*(sign*scale+.12*cos(i+t*2.5)*(1-drop))
                    ring.append(rounded((x-v*side,y-w*drop-(.73 if drop>1 else 0),z+u*side)))
                rings.append(ring)
            self.hulls.append(rings)
            for r,(low,high) in enumerate(zip(rings,rings[1:])):
                for j in range(len(low)):
                    k=(j+1)%len(low)
                    mid=lerp(low[j],low[k],.5)
                    ext=sub(mid,lerp(a,b,.5)[:3])
                    color=mul((1.14,1.03,.87),.49+.25*r+.14*sin(j*7+i))
                    face=[low[j],low[k],high[k],high[j]]
                    self.bark.face(face,color,(ext[0],.4,ext[2]),
                                   [((x*u+z*v)*.41,(y+.61*(z*u-x*v))*.55) for x,y,z in face])
            for j in range(1,len(outline)-1):
                self.bark.face([rings[-1][q] for q in [0,j,j+1]],(1.25,1.16,.99))
                self.bark.face([rings[0][q] for q in [0,j,j+1]],(.45,.42,.39),(0,-1,0))
        # Corded runners cast small shadows where wood splits around stones.
        for sign in (-1,1):
            strand=[]
            for i,(x,y,z,w) in enumerate(path):
                a,b=path[max(0,i-1)],path[min(len(path)-1,i+1)]
                axis=unit((b[0]-a[0],0,b[2]-a[2]))
                side=sign*w*(.7+.16*sin(i*2.5))
                strand.append((x-axis[2]*side,y-w*(.45+.16*cos(i*2.5)),z+axis[0]*side,w*.27))
            self.sweep(strand,6,solid=True,furrow=.65)

    def trunk(self):
        # Split by lightning. A high living fork throws a long low arm
        # over the west shrine. Leave the sky visible between the two.
        self.sweep([(0,-1.55,0,3.44),(-.14,.14,.14,3.18),(-.32,1.78,.14,2.55),
                    (-.21,3.57,0,2.08),(.16,5.24,-.32,2.18),(.46,7.51,-.6,2.61),
                    (-.22,9.34,-.82,2.18),(-.69,11.2,-1.05,1.59),(-.43,13.1,-1.14,1.12),
                    (.44,15,-1.63,.94),(.35,17.1,-1.7,.59),(-.28,18.29,-1.67,.36)],22,solid=True,furrow=1)
        # A paler torn edge and two jagged splinters on the dead leader.
        self.sweep([(.47,14.7,-1.41,.83),(.29,17,-1.5,.68),(-.41,19,-1.4,.4),
                    (-.39,21,-1.24,.12),(-.82,22,-.99,.03)],9,(.34,.228,.13),furrow=1,scar=True)
        self.sweep([(.68,16,-1.5,.35),(1.4,17.9,-1.8,.21),(1.36,19.1,-1.8,.035)],6,(.28,.172,.086))
        for path in ROOTS:
            self.root(path)
        # Long cambium ridges, with strips of exposed old wood on the wound.
        for i in range(13):
            a = tau*i/13
            path=[]
            for j,(x,y,z,r) in enumerate([(-.08,-.4,.11,3),(-.31,1.11,.15,2.51),
                                          (-.26,2.42,.08,2.23),(-.21,3.6,0,1.96),(.17,5.24,-.32,2),
                                          (.47,7.51,-.6,2.46),(-.22,9.35,-.82,1.98),(-.69,11.2,-1.05,1.41)]):
                th=a+.21*sin(.65*j+a)
                path.append((x+r*cos(th),y,z+r*sin(th),(.5+.16*cos(i*4+j*.5))*(1-.09*j)))
            self.sweep(path,7,furrow=.68,solid=True)
        for i in range(3):
            self.sweep([(1.47+i*.23,4.3,1.15,.03),(1.75+i*.25,6.65,1.3-.17*i,.15),
                        (1.48+i*.26,8.29,1.67-.12*i,.12),(.41+i*.26,10.2,1.07,.085),
                        (-.72+i*.26,12.6,.09,.03)],5,(.32,.19,.087),scar=True)

    def boughs(self):
        for i,path in enumerate(ARMS):
            self.sweep(path,11,solid=True,furrow=.62)
            rng=Random(932+i)
            # Irregular elbows and alternating fans of branchlets.
            for j in range(2,len(path)):
                base=path[j]
                d=unit(sub(base[:3],path[j-1][:3]))
                side=1 if (i+j)%2 else -1
                if j < len(path)-1:
                    s=rng.uniform(2.4,4.3)
                    tip=add(base[:3],(s*(.62*d[0]-side*.81*d[2]),rng.uniform(1.85,4.75),
                                      s*(.52*d[2]+side*.83*d[0])))
                else:
                    tip=add(base[:3],(.4*d[0],.66,.4*d[2]))
                middle=add(lerp(base[:3],tip,.48),(.52*d[0],-.48,.45*d[2]))
                self.sweep([(*base[:3],min(.49,base[3]*.6)),(*middle,.185),(*tip,.072)],7,furrow=.5)
                if j==2 and i%2==1:
                    continue
                self.cloud(tip,rng.uniform(2.6,4.65),i*41+j, i)
                for q in [-1,1]:
                    far=add(tip,(q*rng.uniform(1,3),rng.uniform(-.38,1.96),rng.uniform(-2.6,2.6)))
                    fork=lerp(middle,far,.69)
                    self.sweep([(*middle,.144),(*fork,.096),(*far,.034)],5)
                    self.cloud(far,rng.uniform(1.68,2.65),i*104+j+117*q,i)

    def cloud(self, point, size, seed, arm):
        rng = Random(seed*785+117)
        # One silhouette per small spray, never an opaque crown sphere.
        tint=[(.54,.26,.046),(.72,.35,.064),(.44,.28,.044),(.45,.133,.026),
              (.59,.22,.036),(.31,.218,.038),(.62,.285,.061),(.57,.209,.04)][arm%8]
        n=9 if self.far else 23
        for k in range(n):
            angle=k*2.4+seed
            radius=size*rng.uniform(.27,1.06)
            h=size*(rng.uniform(.05,.7)-.33*(radius/size)**2)
            center=add(point,(radius*cos(angle),h,radius*sin(angle)))
            span=size*rng.uniform(.48,.82)*(1.36 if self.far else 1)
            t=angle+rng.uniform(-1.8,1.8)
            pitch=rng.uniform(.33,1.5)
            u=(cos(t),rng.uniform(-.37,.37),sin(t))
            v=(-sin(t)*cos(pitch),sin(pitch),cos(t)*cos(pitch))
            def at(a,b):
                return add(center,mul(add(mul(u,a),mul(v,b*.87)),span))
            light=rng.uniform(.65,1.16)*(.8+.88*h/size)
            color=mul(tint,light)
            face=[at(-1,-1),at(1,-1),at(1,1),at(-1,1)]
            normal=unit((.48*cos(angle),.76+rng.random()*.34,.48*sin(angle)))
            uv=[(0,1),(1,1),(1,0),(0,0)]
            for a,b,c in ((0,1,2),(0,2,3)):
                self.crown.triangle([face[a],face[b],face[c]],[uv[a],uv[b],uv[c]],
                                    [mul(color,.51) if t<2 else color for t in [a,b,c]],UP,normal)

    def vows(self):
        straw=(.5,.314,.118)
        vermilion=(.52,.041,.019)
        cloth=[vermilion,(.81,.568,.23),(.11,.225,.183),(.077,.12,.19),(.89,.787,.57)]
        rng=Random(117)
        def bind(p,w):
            x,y,z=p
            self.sweep([(x,y-w,z,.58*w),(x,y,z,1.23*w),(x,y+w,z,.69*w)],6,vermilion)

        def hang(p,size,c):
            x,y,z=p
            if c==5:  # bronze bell, its clapper and a plum-blossom tail
                self.sweep([(x,y,z,.019),(x,y-size*.63,z,.018)],4,straw)
                y-=size*.63
                self.sweep([(x,y,z,.042),(x,y-.04,z,.103),(x,y-.18,z,.135),
                            (x,y-.225,z,.173),(x,y-.25,z,.177)],8,(.54,.335,.092))
                self.sweep([(x,y-.24,z,.021),(x,y-.4,z,.012),(x,y-.46,z,.051)],4,(.19,.1,.032))
                return
            if c==6:
                self.sweep([(x,y,z,.016),(x,y-.22,z,.011)],4,straw)
                y-=.21
                self.sweep([(x,y,z,.08),(x,y-.06,z,.136),(x,y-.54,z,.124)],4,(.42,.189,.077))
                for i in range(4):
                    self.votives.face([(x+a,y-.105*i+b,z+.141-abs(a)) for a,b in
                                       [(0,-.071),(.044,-.1),(0,-.147),(-.045,-.09)]],(.073,.029,.01))
                return
            # A loose half twist and a split hem.
            angle=rng.uniform(-1,1)
            w=.088+.032*size
            rows=[]
            for i,t in enumerate([0,.09,.47,.81,1]):
                a=angle+1.1*t
                base=(x+cos(a)*t*.13,y-t*size,z+.04+.24*sin(3.8*t+angle)*t)
                rows.append([add(base,(s*w*cos(a),0,s*w*sin(a))) for s in (-1,1)])
                if i:
                    self.votives.face(rows[-2]+rows[-1][::-1],mul(cloth[c],1-.116*i))
            for u,v in [rows[-1],rows[-1][::-1]]:
                self.votives.face([u,lerp(u,v,.53),add(u,(0,-rng.uniform(.11,.29),0))],mul(cloth[c],.63))

        def line(path,r,twist=False):
            self.sweep([(*p,r) for p in path],7,straw)
            if self.far or not twist:
                return
            # Braid on the girdle visible in close story shots.
            cable=[]
            for n,(a,b) in enumerate(zip(path,path[1:])):
                u,v=frame(unit(sub(b,a)),UP)
                for j in range(5):
                    t=(n+j/5)*pi
                    off=add(mul(u,.89*r*cos(t)),mul(v,.89*r*sin(t)))
                    cable.append((*add(lerp(a,b,j/5),off),.43*r))
            self.sweep(cable,4,(.32,.18,.073))

        belt=[(-.22+2.68*cos(a),3.62+.23*cos(a+.48),2.56*sin(a)) for a in [i*tau/36 for i in range(37)]]
        belt[10]=KNOT
        line(belt,.116,True)
        line([(x,y-.38-.08*sin(x),z) for x,y,z in belt],.057)
        for i in range(0,36,2):
            bind(belt[i],.149)
            hang(belt[i],rng.uniform(.76,2.16),rng.choice([0,1,4,5,6]))
        for sign,end in [(-1,(-10.4,10.6,2.42)),(1,(10.1,13.7,3.2))]:
            span=[]
            for i in range(21):
                t=i/20
                sag=2.75*sin(pi*t)
                p=add(lerp(KNOT,end,t),(0,-sag,.49*sag))
                span.append(p)
                if i in [2,6,10,15,18]:
                    bind(p,.105)
                    k=rng.randrange(5)
                    for q in range(-1,2):
                        if self.far and q: continue
                        hang(add(p,(q*.17,0,.069*q)),rng.uniform(.64,1.88)+i*.052,
                             5 if q==0 and i%2==0 else (k+q)%5)
            line(span,.061)
        bind(KNOT,.29)
        for side,pt in [(-1,(-6.7,11.5,2.1)),(1,(5.8,11.7,2.65))]:
            for i in range(-2,3):
                hang(add(pt,(i*.31,0,i*.07)),rng.uniform(2.8,5.4),[0,4,1,3,0][i])


# (X, crest Y, Z, half width), relative to the foot of the tree
ROOTS=[
    [(-1,3,1,1.78),(-3.4,1.33,3.41,1.26),(-4,.79,5.3,1),(-6.5,.08,6.69,.73),(-8.8,-1.29,7.6,.35)],
    [(-3.5,1.13,4,1),(-6.3,.74,4.22,.78),(-8.4,-.89,3,.27)],
    [(1,3.6,1,1.43),(2,1.43,3.9,1.24),(4.6,1.04,5.24,1.14),(5.8,.11,8.3,.68),(5,-1.59,10.8,.3)],
    [(4.2,1.08,5.3,.8),(7.2,.36,5.9,.7),(9,-1.32,7.36,.33)],
    [(-.41,2.45,1,1.21),(-.32,.62,4.6,.74),(.62,-1.22,6.2,.37)],
    [(-1.5,3.45,.21,1.6),(-4.9,1.21,.48,1.39),(-7.6,.75,1.26,.95),(-10.8,-.55,.94,.32)],
    [(-.89,3,-1.4,1.37),(-1.74,1.01,-3.6,.75),(-.76,.2,-6.8,.41)],
    [(1.2,3.4,-.29,1.66),(4.3,1.27,-.85,1.31),(6.5,.96,.79,1.07),(9.9,-.48,1.4,.46)],
    [(.51,3.19,-1,1.63),(2.68,1.74,-4.19,1.11),(5.66,1.19,-5.39,.95),(6.83,.23,-8.41,.33)]
]
ARMS=[
    [(0,6,-.53,1.93),(-3.3,9.2,1,1.61),(-6.7,11.5,2.1,1.32),(-10.4,10.6,2.42,.93),
     (-14.3,11.7,2.1,.68),(-15.77,14.8,1.48,.44),(-19,16,2.75,.205),(-20.6,18,2.24,.08)],
    [(0,7,-1,2),(2.7,11,-2.65,1.64),(2.33,15.2,-3.7,1.28),(4.78,19,-3,1.06),
     (3.81,23,-2,.72),(6,25,-.7,.48),(5.6,27.6,-2,.17),(6.81,28.7,-1.5,.063)],
    [(-.64,9.5,-.8,1.51),(-3.8,13.66,-1.7,1.23),(-6,14.3,-4,.88),(-8.1,18.5,-5.7,.63),
     (-11,20,-6,.39),(-10.3,22.2,-8,.17),(-12.1,23.6,-8,.09)],
    [(.31,7.3,-.3,1.81),(2.7,9.5,1.25,1.37),(5.8,11.7,2.65,1.13),(10.1,13.7,3.2,.83),
     (13.4,13.1,4.25,.61),(15.7,15,5,.42),(17.6,18.1,4,.14),(19.6,18.9,4.9,.09)],
    [(-3,9.5,1,1.2),(-5.65,12.6,3.47,1),(-5.78,14,7,.69),(-8,16.41,9,.49),
     (-10.5,16,10.35,.34),(-12.3,18,12,.17),(-15,19.1,11,.06)],
    [(2.5,14.6,-3,1.32),(6,17.74,-4.89,1.12),(9.38,19.3,-6.83,.83),(12,19.36,-7.4,.63),
     (13.3,22.6,-8.2,.28),(15.9,24.2,-9.2,.13)],
    [(.8,9.54,-1,1.46),(-.76,11.3,-4.74,1.12),(-3.5,12,-8.6,.76),(-7.11,12.62,-8.9,.44),
     (-9,14.1,-10.4,.29),(-12,14.8,-12.3,.15)],
    [(3.1,10,1.46,1.15),(4.2,13.65,5.5,.74),(4.13,15.4,8.54,.59),(6.75,17.6,9.4,.38),
     (7.5,18.81,12,.18),(10,18.1,13.3,.068)]
]
def spray():
    # Veins and toothed fans in a single reusable cutout, pale edges catch light.
    im=Image.new('RGBA',(256,256),(223,223,223,0))
    rng=Random(698)
    d=ImageDraw.Draw(im)
    for i in range(26):
        a=i*2.4
        r=rng.uniform(34,101)
        x,y=128+cos(a)*r,128+sin(a)*r
        d.line([(128,128),(x,y)],(111,111,111,255),2)
        for j in range(24):
            b=a+rng.uniform(-2.21,2.21)
            k=rng.uniform(0,min(106-r,25))
            s=rng.uniform(6,16)
            g=rng.randint(158,255)
            d.polygon([(x+cos(b)*(k+u*s)-v*s*sin(b),y+sin(b)*(k+u*s)+v*s*cos(b))
                       for u,v in [(0,0),(.28,-.31),(.7,-.22),(1,0),(.6,.27),(.32,.32)]],(g,g,g,255))
    data=BytesIO()
    im.save(data,format='PNG')
    return data.getvalue()


def bake(far):
    tree=Tree(far)
    tree.trunk()
    tree.boughs()
    tree.vows()
    path=OUT/(KEY+('-far' if far else '')+'.glb')
    art.export(path,[tree.bark,tree.votives,tree.crown])
    doc,data=art.glb_data(path)
    doc['images'][0]['uri']='../act1/pine-bark.webp'
    image=spray()
    doc['images'].append({'mimeType':'image/png','bufferView':len(doc['bufferViews'])})
    doc['bufferViews'].append({'buffer':0,'byteOffset':len(data),'byteLength':len(image)})
    doc['textures'].append({'source':1,'sampler':0})
    data+=image+bytes(-len(image)%4)
    doc['buffers'][0]['byteLength']=len(data)
    doc['materials'][1]['doubleSided']=True
    leaves=doc['materials'][2]
    leaves.update(alphaMode='MASK',alphaCutoff=.41)
    leaves['pbrMetallicRoughness']['baseColorTexture']={'index':1}
    header=json.dumps(doc,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(data),len(header),b'JSON')+
                     header+struct.pack('<I4s',len(data),b'BIN\0')+data)
    return tree.hulls


def register(hulls):
    prop=dict(name='성역의 신목 · 느티나무',regionTags=['mountain','temple'],type='landmark',
              width=2193,height=1470,rx=92,ry=63.25,anchor=[.5,.93],movement=True,projectile=True,
              thumbnail='world3d/props/sacred-zelkova.webp',
              physical=dict(material='wood',support=True),surfaces=['grass','dirt','path','rock'],
              act1Model=dict(library='props',axes=[1,1,1],solid=[4.6,4.3,30],threadKnot=KNOT))
    # Preserve formatting and other concurrent entries in the shared registry.
    src=CATALOG.read_text()
    data=json.dumps(prop,indent=2,ensure_ascii=False).replace('\n','\n  ')
    rings=',\n      '.join(json.dumps(h,separators=(',',':')) for h in hulls)
    data=data[:-1].rstrip()+',\n    "collisionRings": [\n      '+rings+'\n    ]\n  }'
    key='  "'+KEY+'": '
    if key in src:
        offset=src.index(key)+len(key)
        _,length=json.JSONDecoder().raw_decode(src[offset:])
        src=src[:offset]+data+src[offset+length:]
    else:
        src=src.rstrip()[:-1].rstrip()+',\n'+key+data+'\n}\n'
    CATALOG.write_text(src)


if __name__=='__main__':
    near=bake(False)
    assert near==bake(True)
    register(near)

"""Author the Act 1 houses, freight, defences and river carpentry in metres."""

import argparse
from collections import defaultdict
from io import BytesIO
import json
from math import cos, pi, sin, sqrt
from pathlib import Path
from random import Random
import struct

from PIL import Image, ImageDraw, ImageEnhance


ROOT = Path(__file__).resolve().parents[3]
WORLD = ROOT / "topview/assets/world3d"
CELLS = {
    "board": (0, 0), "thatch": (1, 0), "white": (2, 0), "iron": (0, 1),
    "moss": (1, 1), "red": (2, 1), "stone": (0, 2), "earth": (1, 2),
    "ochre": (2, 2), "wood": (0, 3), "beam": (1, 3), "slate": (2, 3),
}


def surface_atlas():
    original = (WORLD / "props/structures.glb").read_bytes()
    length, = struct.unpack_from("<I", original, 12)
    gltf = json.loads(original[20:20+length])
    image = next(i for i in gltf["images"] if i["name"] == "HONRO structure colours")
    view = gltf["bufferViews"][image["bufferView"]]
    start = 28 + length + view.get("byteOffset", 0)
    atlas = Image.open(BytesIO(original[start:start+view["byteLength"]])).convert("RGB")
    atlas = atlas.resize((384, 512), Image.Resampling.LANCZOS)
    # The unoccupied cell gets a derivative of the original ochre. These longer strokes
    # describe the straw direction; the big eave, hip curves and ridge are real geometry.
    tile = ImageEnhance.Color(atlas.crop((256, 256, 384, 384))).enhance(.80)
    lines = ImageDraw.Draw(tile)
    rng = Random(32)
    for _ in range(350):
        x, y = rng.randrange(128), rng.randrange(128)
        r, g, b = tile.getpixel((x, y))
        delta = rng.randrange(-17, 19)
        lines.line([(x, y), (x+rng.randrange(-3, 4), y+rng.randrange(9, 39))],
                   fill=tuple(max(0, min(255, c+delta)) for c in (r, g, b)))
    atlas.paste(tile, (128, 0))
    weave = atlas.crop((320, 256, 384, 320)).copy()
    basket = ImageDraw.Draw(weave)
    for y in range(0,64,6):
        for x in range(-8,64,9):
            start=x+(4 if (y//6)%2 else 0)
            basket.line([(start,y+2),(start+6,y),(start+8,y+2)],fill=(137,109,72),width=2)
            basket.line([(start+1,y+3),(start+7,y+3)],fill=(92,74,51))
    atlas.paste(weave,(320,256))
    result = BytesIO()
    atlas.save(result, "JPEG", quality=88, subsampling=0, optimize=True)
    return result.getvalue()


def atlas_uv(material, uv):
    if material == "basket":
        u,v=uv
        return ((2.52+u*.46)/3,(2.02+v*.46)/4)
    x, y = CELLS[material]
    u, v = uv
    if material == "ochre":
        u,v=u*.47,v*.47
    return ((x+.035+u*.93)/3, (y+.035+v*.93)/4)


def subtract(a, b):
    return tuple(x-y for x, y in zip(a, b))


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


def unit(a):
    norm = sqrt(sum(x*x for x in a))
    return tuple(x/norm for x in a)


def product(color, amount):
    if isinstance(color, (int, float)):
        color = (color,)*3
    return tuple(max(0, min(1, c*amount)) for c in color)


class Model:
    def __init__(self, seed):
        self.rng = Random(seed)
        self.parts = defaultdict(list)
        self.origins = {}

    def tri(self, part, points, material, tint=1., uv=None, normals=None):
        normal = cross(subtract(points[1], points[0]), subtract(points[2], points[0]))
        if sum(x*x for x in normal) < 1e-14:
            return
        normals = normals or [unit(normal)]*3
        uv = uv or ((0., 1.), (1., 1.), (1., 0.))
        tint = product(tint, 1.)
        self.parts[part].extend((p, n, atlas_uv(material, t), tint)
                                for p, n, t in zip(points, normals, uv))

    def quad(self, part, points, material, tint=1., uv=None, normals=None):
        uv = uv or ((0., 1.), (1., 1.), (1., 0.), (0., 0.))
        for face in ((0, 1, 2), (0, 2, 3)):
            self.tri(part, [points[i] for i in face], material, tint,
                     [uv[i] for i in face], [normals[i] for i in face] if normals else None)

    def box(self, part, at, size, material, tint=1., yaw=0.):
        x, y, z = at
        w, h, d = (s/2 for s in size)
        pts = ((-w,-h,-d), (w,-h,-d), (w,h,-d), (-w,h,-d),
               (-w,-h,d), (w,-h,d), (w,h,d), (-w,h,d))
        pts = [(x+a*cos(yaw)+c*sin(yaw), y+b, z-a*sin(yaw)+c*cos(yaw)) for a,b,c in pts]
        for face, value in zip(((3,2,1,0),(4,5,6,7),(0,4,7,3),(5,1,2,6),(7,6,2,3),(0,1,5,4)),
                               (.89, .97, .90, .94, 1., .75)):
            uv = ((0.,1.), (1.,1.), (1.,0.), (0.,0.))
            # Long horizontal atlas grain runs along board length.
            if size[1] > max(size[0], size[2])*1.4:
                uv = ((0.,0.), (0.,1.), (1.,1.), (1.,0.))
            self.quad(part, [pts[i] for i in face], material, product(tint, value), uv)

    def tube(self, part, a, b, r0, r1, material, tint=1., sides=7, cap=None, irregular=False):
        axis = unit(subtract(b, a))
        across = unit(cross(axis, (0., 1., 0.) if abs(axis[1]) < .94 else (0., 0., 1.)))
        depth = cross(axis, across)
        profile = [self.rng.uniform(.90, 1.10) if irregular else 1. for _ in range(sides)]
        vectors = [tuple(cos(i*2*pi/sides)*u+sin(i*2*pi/sides)*v for u,v in zip(across,depth))
                   for i in range(sides)]
        ring = lambda p,r: [tuple(q+n*r*profile[i] for q,n in zip(p,vector))
                            for i,vector in enumerate(vectors)]
        lower, upper = ring(a,r0), ring(b,r1)
        for i in range(sides):
            j = (i+1) % sides
            hue = .84+.14*(.5+.5*cos(i*4.2))
            self.quad(part, (lower[i],lower[j],upper[j],upper[i]), material, product(tint,hue),
                      ((.02,.12),(.02,.92),(.98,.92),(.98,.12)))
            self.tri(part, (b,upper[i],upper[j]), cap or material, tint,
                     ((.53,.51),(.20,.22),(.76,.86)))
            self.tri(part, (a,lower[j],lower[i]), material, product(tint,.8))

    def lathe(self, part, rings, material, tint=1., sides=12, striped=False, profile=None, smooth=False):
        # Each ring supplies y, ellipse radii, x/z shift. Reuse the uneven azimuths.
        profile = profile or [self.rng.uniform(.92,1.07) for _ in range(sides)]
        pts = [[(x+rx*profile[i]*cos(i*2*pi/sides), y, z+rz*profile[i]*sin(i*2*pi/sides))
                for i in range(sides)] for y,rx,rz,x,z in rings]
        for k, (base, top) in enumerate(zip(pts, pts[1:])):
            for i in range(sides):
                j=(i+1)%sides
                shade = (.89 if (k+i)%2 else .97) if striped else (.94+.055*sin(k*1.8+i*.67))
                normals=[ring_normal(pts,l,s) for l,s in [(k,j),(k,i),(k+1,i),(k+1,j)]] if smooth else None
                self.quad(part, (base[j],base[i],top[i],top[j]), material, product(tint,shade), normals=normals)
        return pts

    def place(self, original, at, yaw=0., scale=1., prefix=""):
        for key, vertices in original.parts.items():
            for p,n,uv,color in vertices:
                x,y,z=p
                u,v,w=n
                self.parts[prefix or key].append((
                    (at[0]+scale*(x*cos(yaw)+z*sin(yaw)),at[1]+scale*y,at[2]+scale*(-x*sin(yaw)+z*cos(yaw))),
                    (u*cos(yaw)+w*sin(yaw),v,-u*sin(yaw)+w*cos(yaw)), uv, color))


def ring_normal(rows, ring, index):
    count=len(rows[ring])
    across=subtract(rows[ring][(index+1)%count],rows[ring][(index-1)%count])
    along=subtract(rows[min(ring+1,len(rows)-1)][index],rows[max(0,ring-1)][index])
    outward=cross(along,across)
    return unit(outward) if sum(x*x for x in outward)>1e-14 else (0.,1.,0.)


def export(path, model, atlas):
    binary = bytearray()
    gltf = {
        "asset": {"version": "2.0", "generator": "HONRO Act 1 visual carpentry"},
        "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "bufferViews": [],
        "accessors": [], "materials": [{"name":"HONRO Act1 weathered surfaces",
            "pbrMetallicRoughness":{"baseColorTexture":{"index":0},"metallicFactor":0,"roughnessFactor":.87}}],
        "textures":[{"source":0, "sampler":0}], "samplers": [{"wrapS":33071,"wrapT":33071}],
    }

    def view(data, target=None):
        index = len(gltf["bufferViews"])
        entry = {"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)}
        if target:
            entry["target"] = target
        gltf["bufferViews"].append(entry)
        binary.extend(data)
        binary.extend(b"\0"*((-len(binary))%4))
        return index

    def array(values, name):
        width = len(values[0])
        numeric = "H" if name == "INDICES" else "f"
        packed = struct.pack(f"<{len(values)*width}{numeric}", *(x for v in values for x in v))
        accessor = {"bufferView":view(packed,34963 if numeric=="H" else 34962),
                    "componentType":5123 if numeric=="H" else 5126,"count":len(values),
                    "type":"SCALAR" if width==1 else f"VEC{width}"}
        if name in {"POSITION","INDICES"}:
            accessor["min"] = [min(col) for col in zip(*values)]
            accessor["max"] = [max(col) for col in zip(*values)]
        index = len(gltf["accessors"])
        gltf["accessors"].append(accessor)
        return index

    keys = ("POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0")
    points = []
    for part, vertices in model.parts.items():
        unique = list(dict.fromkeys(vertices))
        look_up = {v:i for i,v in enumerate(unique)}
        points.extend(v[0] for v in unique)
        anchor = model.origins.get(part)
        local = [(subtract(p,anchor),n,uv,c) for p,n,uv,c in unique] if anchor else unique
        attr = {key:array(values,key) for key,values in zip(keys,zip(*local))}
        indices = array([(look_up[v],) for v in vertices], "INDICES")
        index = len(gltf["nodes"])
        gltf["scenes"][0]["nodes"].append(index)
        gltf["nodes"].append({"name":part,"mesh":index,**({"translation":anchor} if anchor else {})})
        gltf["meshes"].append({"name":part,
            "primitives":[{"attributes":attr,"indices":indices,"material":0,"mode":4}]})
    gltf["images"] = [{"bufferView":view(atlas), "mimeType":"image/jpeg", "name":"HONRO Act1 weathered surfaces"}]
    gltf["buffers"] = [{"byteLength":len(binary)}]
    encoded = json.dumps(gltf,separators=(",",":"),ensure_ascii=True).encode("ascii")
    encoded += b" "*((-len(encoded))%4)
    path.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(encoded)+len(binary))
                     + struct.pack("<I4s",len(encoded),b"JSON")+encoded
                     + struct.pack("<I4s",len(binary),b"BIN\0")+binary)
    bounds = [[round(f(row),3) for row in zip(*points)] for f in (min,max)]
    size = [round(bounds[1][i]-bounds[0][i],3) for i in (0,2,1)]
    return {"size":size,"bounds":bounds,"draws":len(model.parts),
            "triangles":sum(len(v)//3 for v in model.parts.values())}


def footing(model, w, d, height, front, stoop):
    part = "Stone footing and threshold"
    model.box(part,(0,height*.26,0),(w-.17,height*.52,d-.12),"earth",.76)
    for z in (-d/2,d/2):
        for i in range(7):
            x = (i-3)*(w-.30)/7+model.rng.uniform(-.035,.035)
            y = model.rng.uniform(height*.62,height*.82)
            model.box(part,(x,y/2,z),((w-.14)/7,y,.25),"stone",model.rng.uniform(.69,.96),
                      model.rng.uniform(-.11,.11))
    for x in (-w/2,w/2):
        for i in range(5):
            z = (i-2)*(d-.28)/5
            h = height*model.rng.uniform(.54,.88)
            model.box(part,(x,h/2,z),(.23,h,(d-.10)/5),"stone",model.rng.uniform(.73,.94))
    model.box(part,(0,height-.023,0),(w+.12,.046,d+.12),"stone",.77)
    model.box(part,(front,height*.44,d/2+.20),(stoop,height*.88,.43),"stone",.94,yaw=.028)
    model.box(part,(front-.04,height*.18,d/2+.42),(stoop+.11,height*.36,.25),"stone",.83,yaw=-.04)


def wall_panel(model, part, center, width, height, material, yaw=0., nailed=False):
    x,y,z = center
    if nailed:
        count=max(1, round(width/.23))
        for j in range(count):
            u = width*((j+.5)/count-.5)
            pos=(x+u*cos(yaw),y,z-u*sin(yaw))
            h=height-model.rng.uniform(0,.017)
            model.box(part,pos,(width/count-.006,h,.085),material,model.rng.uniform(.67,1.),yaw)
        return
    model.box(part,center,(width,height,.110),material,(.97,.98,.94),yaw)
    for offset in (-width/2,width/2):
        pos=(x+offset*cos(yaw),y,z-offset*sin(yaw))
        model.box(part,pos,(.12,height+.07,.15),"beam",.93,yaw)
    for level in (-height/2,height/2):
        model.box(part,(x,y+level,z),(width+.10,.13,.15),"beam",.91,yaw)


def thatch_roof(model, w, d, eave):
    part = "Swept thatch, eaves and bound ridge"
    # Ten stations along the ridge; sloped hip and continuous corners survive far zoom.
    shape = [(-1,-.75),(-.91,-1),(-.54,-1),(-.18,-1),(.22,-1),(.56,-1),(.91,-1),(1,-.75),
             (1,.74),(.91,1),(.55,1),(.18,1),(-.23,1),(-.58,1),(-.91,1),(-1,.74)]
    sections = [( .974,.986,-.145), (1.,1.,-.065), (.999,1.,.027),
                (.973,.955,.135),(.91,.77,.37),(.83,.58,.62),(.735,.40,.83),
                (.646,.20,1.005),(.58,.043,1.083),(.55,.006,1.117)]
    rings = [[(x*sx*w/2+(1-sz)*.066,
               eave+y+.092*abs(x)**3-.028*abs(z)+.014*sin(i*.89)*(1-y*.65),
               z*sz*d/2+(1-sz)*.02) for i,(x,z) in enumerate(shape)]
             for sx,sz,y in sections]
    for k,(lower,upper) in enumerate(zip(rings,rings[1:])):
        for i in range(len(shape)):
            j=(i+1)%len(shape)
            if k==0:
                material, tint = "beam", .82
            else:
                material, tint = "thatch", (.66 if k==1 else .93)+.06*sin(i*1.4+k*.67)
            normals = [ring_normal(rings,a,b) for a,b in ((k,i),(k+1,i),(k+1,j),(k,j))] if k>=2 else None
            model.quad(part,(lower[i],upper[i],upper[j],lower[j]),material,tint,
                       ((.06,.95),(.06,.08),(.94,.08),(.94,.95)),normals)
    x = w*.271
    model.tube(part,(-x,eave+1.14,0),(x+.07,eave+1.153,.02),.115,.09,"thatch",.97,7)
    model.tube(part,(-x-.08,eave+1.105,0),(-x+.08,eave+1.145,0),.061,.107,"ochre",.86,6)


def wood_roof(model, w, d, eave, rise, part="Split-board roof", rows=6, count=12):
    for facing in (-1,1):
        for i in range(7):
            x0,x1=w*(i/7-.5),w*((i+1)/7-.5)
            back=((x0,eave-.046,facing*d/2),(x1,eave-.046,facing*d/2),
                  (x1,eave+rise-.046,0),(x0,eave+rise-.046,0))
            model.quad(part,back[::-1] if facing==1 else back,"beam",.78)
        for i in range(rows):
            for j in range(count):
                left = -w/2+w*j/count
                width = w/count-.009
                shift = .045*sin(j*1.04+i*2.38)
                start = max(0.,i/rows-.020)
                end = min(1.02,(i+1)/rows+.051+shift)
                def slope(x,t,lower=False):
                    return (x,eave+rise*t**1.16+.071*abs(2*x/w)**4+i*.008-(.062 if lower else 0),
                            facing*d*.5*(1-t))
                patch = [slope(left,start),slope(left+width,start),
                         slope(left+width,end),slope(left,end)]
                face=patch if facing==1 else patch[::-1]
                value = model.rng.uniform(.58,.94)
                model.quad(part,face,"wood",value,((.07,.05),(.07,.94),(.96,.94),(.96,.05)))
                strip = [slope(left,start,True),slope(left+width,start,True),patch[1],patch[0]]
                model.quad(part,strip if facing==1 else strip[::-1],"beam",value*.88)
    model.tube(part,(-w/2+.020,eave+rise+.036,0),(w/2-.026,eave+rise+.049,0),
               .073,.094,"beam",.91,6)


def hut():
    model=Model(710)
    wall="Earth infill and pine frame"
    w,d,base,y = 3.74,2.82,.28,2.28
    footing(model,w,d,base,-.43,1.22)
    wh=y-base
    wall_panel(model,wall,(0,base+wh/2,-d/2),w,wh,"earth")
    for side in (-1,1):
        wall_panel(model,wall,(side*w/2,base+wh/2,0),d,wh,"earth",pi/2)
    for lo,hi in ((-w/2,-.89),(.03,w/2)):
        wall_panel(model,wall,((lo+hi)/2,base+wh/2,d/2),hi-lo,wh,"earth")
    model.box(wall,(0,2.28,0),(w+.18,.185,d+.16),"beam",1.)
    for x in (-1.59,-1.12,-.61,0,.55,1.14,1.61):
        model.box(wall,(x,2.25,d/2+.15),(.075,.095,.62),"wood",.89)
    opening="Door, lintel and paper window"
    cx=-.43
    wall_panel(model,opening,(cx,base+wh/2,d/2+.018),.92,wh,"wood",nailed=True)
    for x in (cx-.45,cx+.45):
        model.box(opening,(x,base+.97,d/2+.07),(.12,1.94,.14),"beam",.99)
    for h in (.39,2.22):
        model.box(opening,(cx,h,d/2+.07),(1.03,.11,.15),"beam",.97)
    model.box(opening,(cx+.12,1.08,d/2+.083),(.085,.091,.034),"iron",.89)
    for x in (1.06,-.96):
        z = d/2+.07 if x>0 else -d/2-.07
        model.box(opening,(x,1.38,z),(.91,.69,.085),"beam",.89)
        model.box(opening,(x,1.38,z+(.055 if x>0 else -.055)),(.78,.55,.033),"white",(.52,.48,.34))
        for step in (-.27,-.09,.09,.27):
            model.box(opening,(x+step,1.38,z+(.08 if x>0 else -.08)),(.043,.58,.034),"wood",.93)
        model.box(opening,(x,1.38,z+(.08 if x>0 else -.08)),(.81,.051,.035),"wood",.87)
    thatch_roof(model,4.70,3.68,2.38)
    return model


def shed():
    model=Model(743)
    wall="Split pine plank walls and carrying frame"
    w,d,base,y=4.63,2.75,.25,2.25
    footing(model,w,d,base,0.,2.05)
    model.box(wall,(0,base+.040,0),(w-.14,.079,d-.12),"wood",.82)
    wh=y-base
    for x in (-w/2,w/2):
        wall_panel(model,wall,(x,base+wh/2,0),d,wh,"board",pi/2,nailed=True)
    wall_panel(model,wall,(0,base+wh/2,-d/2),w,wh,"board",nailed=True)
    for lo,hi in ((-w/2,-.94),(.94,w/2)):
        wall_panel(model,wall,((lo+hi)/2,base+wh/2,d/2),hi-lo,wh,"board",nailed=True)
    for x in (-w/2,-1.015,1.015,w/2):
        for z in (-d/2,d/2):
            model.tube(wall,(x,base,z),(x+.022,y+.18,z-.021),.118,.086,"beam",.96,6,cap="wood",irregular=True)
    for x in (-w/2,w/2):
        model.box(wall,(x,y,0),(.15,.16,d+.14),"beam",.99)
        # Close the roof ends with split boards, leaving the front loading bay open.
        # These outward faces also read from the low, rotating game camera.
        def top(z):
            return 2.37+.78*(1-abs(z)/1.805)**1.16-.048
        for j in range(14):
            a=d*(j/14-.5)
            b=a+d/14-.006
            points=((x,y,a),(x,y,b),(x,top(b),b),(x,top(a),a))
            model.quad(wall,points if x<0 else points[::-1],"board",.77+.09*sin(j*2.7))
    for z in (-d/2,d/2):
        model.box(wall,(0,y+.09,z),(w+.24,.209,.17),"beam",.99)
    # Hollow opening with the carriage pins, threshold and both rear stock panels modelled.
    front="Open loading bay"
    for x,s in ((-1.06,-1),(1.06,1)):
        model.box(front,(x+s*.44,1.26,d/2+.10),(.84,1.83,.095),"wood",.93)
        for h in (.51,1.62):
            model.box(front,(x+s*.44,h,d/2+.159),(.89,.095,.055),"beam",1.)
    model.box(front,(0,.27,d/2+.050),(1.88,.088,.22),"wood",.96)
    wood_roof(model,5.35,3.61,2.37,.78)
    return model


def crate():
    model=Model(800)
    part="Joined freight crate"
    w,d,h=.77,.60,.54
    model.box(part,(0,h/2,0),(w-.027,h-.04,d-.018),"wood",.71)
    for z in (-d/2,d/2):
        for i in range(4):
            model.box(part,(0,.084+i*.119,z),(w,.115,.025),"wood",model.rng.uniform(.70,.99))
        for x in (-w*.39,w*.36):
            model.box(part,(x,h/2,z*1.055),(.079,h,.045),"beam",.94)
        for x in (-w*.39,w*.36):
            for y in (.07,.465):
                model.box(part,(x,y,z*1.136),(.017,.014,.012),"iron",.97)
    for x in (-w/2,w/2):
        for y in (.089,.26,.431):
            model.box(part,(x,y,0),(.029,.165,d),"board",model.rng.uniform(.70,.92))
    for i in range(5):
        model.box(part,(0,h-.024,(i-2)*(d-.006)/5),(w,.045,d/5-.008),"wood",model.rng.uniform(.78,.99))
    return model


def sack():
    model=Model(818)
    part="Folded hemp grain sack"
    rings = [(0,.15,.117,0,0),(.04,.236,.17,.01,0),(.18,.249,.183,.007,.005),
             (.36,.215,.16,-.008,.006),(.47,.127,.105,.009,-.018),(.52,.083,.070,.019,-.019),
             (.56,.081,.051,.029,-.022),(.58,.028,.022,.031,-.021),(.58,0,0,.030,-.021)]
    model.lathe(part,rings,"ochre",(.92,.88,.80),11,smooth=True)
    cinch=[(.51,.094,.074,.020,-.020),(.528,.092,.073,.021,-.021)]
    model.lathe(part,cinch,"beam",.80,10)
    model.tube(part,(.089,.521,-.006),(.139,.554,.036),.022,.009,"ochre",.74,4)
    model.tube(part,(.078,.521,-.002),(.117,.531,.062),.017,.008,"ochre",.78,4)
    return model


def basket():
    model=Model(817)
    part="Woven basket, open cavity and rope loops"
    rings=[(0,0,0,0,0),(0,.233,.19,0,0),(.068,.273,.217,-.005,0),
           (.17,.313,.252,-.003,0),(.29,.349,.282,.008,0),(.36,.357,.29,.007,0),
           (.373,.338,.272,.007,0),(.32,.325,.259,.007,0),(.14,.244,.199,0,0),
           (.076,.193,.163,0,0),(.076,0,0,0,0)]
    profile=[model.rng.uniform(.96,1.04) for _ in range(14)]
    model.lathe(part,rings,"basket",(.97,.92,.83),14,striped=True,profile=profile)
    for y,rx,rz in ((.052,.264,.212),(.142,.304,.246),(.231,.336,.267),(.328,.365,.296),(.366,.360,.300)):
        lips=[(y-.016,rx-.005,rz-.005,.006,0),(y,rx,rz,.006,0),
              (y+.013,rx-.004,rz-.004,.006,0)]
        model.lathe(part,lips,"wood",(.95,.93,.81),14,profile=profile)
    for x in (-.277,.277):
        points=[(x,.313,-.143),(x*1.23,.473,-.110),(x*1.27,.522,-.01),
                (x*1.22,.465,.095),(x,.313,.158)]
        for a,b in zip(points,points[1:]):
            model.tube(part,a,b,.018,.018,"ochre",.91,5)
    return model


def cargo():
    model=Model(810)
    part="Cargo crate, tied sacks and basket"
    model.place(crate(),(-.36,0,-.20),-.105,prefix=part)
    model.place(sack(),(.27,0,.26),.71,.94,prefix=part)
    model.place(sack(),(-.32,.537,-.20),-1.09,.85,prefix=part)
    model.place(basket(),(.51,0,-.34),.21,.95,prefix=part)
    return model


def raw_post(model, part, at, height, radius, lean=(0.,0.), sharpen=True):
    x,y,z=at
    dx,dz=lean
    shoulder = height-(radius*1.44 if sharpen else 0.)
    up=(x+dx,y+shoulder,z+dz)
    model.tube(part,at,up,radius,radius*.80,"board",model.rng.uniform(.70,1.),7,cap="ochre",irregular=True)
    if sharpen:
        tip=(up[0]+radius*.21,y+height,up[2]-radius*.14)
        model.tube(part,up,tip,radius*.81,radius*.11,"wood",.94,7,cap="ochre")


def palisade():
    model=Model(920)
    part="Rough-hewn stakes, horizontal ties and rear braces"
    for i in range(12):
        x=-1.61+i*.293
        z=.022*sin(i*.98)
        h=1.75+.25*sin(i*1.37)+model.rng.uniform(-.11,.11)
        raw_post(model,part,(x,0,z),h,.145,(.045*sin(i*2),.06*cos(i*1.7)))
    for y in (.73,1.42):
        model.tube(part,(-1.74,y,-.148),(1.74,y+.05,-.15),.069,.057,"beam",.96,5)
    for x in (-1.25,.84):
        model.tube(part,(x,.018,-.62),(x+.064,1.10,-.078),.074,.055,"wood",.92,5)
        model.box(part,(x,.069,-.56),(.24,.135,.26),"stone",.91,yaw=.285)
    return model


def gate_leaf(model, hinge, direction, part, leaf_w):
    hx,hz=hinge
    model.origins[part]=(hx,0.,hz)
    height=1.89
    dx,dz=cos(direction),sin(direction)
    board_count=round(leaf_w/.25)
    for a in range(board_count):
        s=(a+.5)*leaf_w/board_count
        model.box(part,(hx+s*dx,.15+height/2,hz+s*dz),(leaf_w/board_count-.011,height,.081),
                  "wood",model.rng.uniform(.74,.94),-direction)
    for y in (.47,1.58):
        model.box(part,(hx+leaf_w/2*dx,y,hz+leaf_w/2*dz),(leaf_w+.047,.119,.127),
                  "beam",.98,-direction)
        model.box(part,(hx+.074*dx,y,hz+.074*dz),(.19,.091,.16),"iron",.89,-direction)


def refuge_gate():
    model=Model(911)
    part="Portal frame and timber cap"
    # Chapter 4 leaves at least 4m between even the widest parts of the stone feet.
    x=2.31
    for sign in (-1,1):
        model.box(part,(sign*x,.135,0),(.53,.27,.48),"stone",.86,yaw=sign*.087)
        model.box(part,(sign*x,1.66,0),(.37,2.79,.369),"beam",.99,yaw=sign*.029)
        model.box(part,(sign*x,2.75,0),(.52,.18,.51),"wood",.96)
        model.tube(part,(sign*x,2.14,0),(sign*(x-.46),2.66,.003),.077,.058,"beam",1.,5)
        model.tube(part,(sign*(x+.13),.12,-.49),(sign*(x+.03),1.76,-.13),.089,.068,"wood",.93,5)
    model.box(part,(0,2.841,0),(2*x+1.07,.260,.35),"beam",1.)
    model.box(part,(0,3.02,0),(2*x+1.16,.13,.49),"wood",.95)
    model.box(part,(0,3.10,0),(2*x+.56,.094,.37),"beam",.90)
    for s in (-1,1):
        for i in range(2):
            raw_post(model,part,(s*(x+.46+i*.27),0,-.05),1.78+i*.16,.143,(.035*s,-.041))
        model.box(part,(s*(x+.50),1.06,-.18),(.67,.15,.12),"beam",.98)
    gate_leaf(model,(-x,-.098),-1.89,"West gate leaf and hinge",x-.10)
    gate_leaf(model,(x,-.098),-1.25,"East gate leaf and hinge",x-.10)
    return model


def lookout():
    model=Model(919)
    part="Footstones, posts, diagonal braces"
    for x in (-.90,.90):
        for z in (-.78,.78):
            model.box(part,(x,.105,z),(.41,.21,.40),"stone",.84,yaw=.091)
            model.tube(part,(x,.18,z),(x*.91,4.24,z*.91),.125,.092,"beam",.98,6,cap="wood",irregular=True)
    for f in (-1,1):
        z=-.73
        model.tube(part,(f*.82,.96,z),(-f*.82,2.83,z),.069,.061,"wood",.97,5)
        model.tube(part,(f*.84,1.,-.74),(f*.84,2.83,.74),.068,.060,"wood",.90,5)
        model.tube(part,(f*.84,.99,.73),(f*.84,2.83,-.74),.064,.055,"wood",.95,5)
    platform="Deck, handrails and outside ladder"
    for z in (-.76,.76):
        model.box(platform,(0,2.87,z),(2.21,.20,.16),"beam",.97)
    for i in range(9):
        x=(i-4)*.24
        model.box(platform,(x,3.01,0),(.228,.108,1.97),"wood",model.rng.uniform(.77,.96))
    for x in (-.91,.91):
        model.box(platform,(x,3.78,0),(.12,.092,1.97),"wood",.99)
        model.box(platform,(x,3.46,0),(.105,.072,1.97),"beam",.97)
    model.box(platform,(0,3.78,-.917),(1.89,.098,.11),"wood",.99)
    model.box(platform,(0,3.46,-.917),(1.89,.077,.11),"beam",.97)
    # A true void remains over the ladder entrance.
    for x in (-.34,.34):
        model.tube(platform,(x,.02,1.61),(x,3.38,.89),.069,.054,"beam",.99,6)
    for i in range(11):
        t=(i+1)/12
        z=1.61-.72*t
        model.tube(platform,(-.347,3.38*t,z),(.348,3.38*t,z),.040,.039,"wood",.96,6)
    for z in (-.71,.71):
        model.box(platform,(0,4.20,z),(2.20,.15,.12),"beam",.97)
    wood_roof(model,2.68,2.39,4.28,.54,"Small split-board shelter",4,7)
    return model


def pier(broken=False):
    model=Model(1003 if broken else 1000)
    w,length=(2.75,3.12) if broken else (1.78,4.57)
    part="Bridge beams, piles and wet cross braces"
    pilings=(.31,1.64,2.63) if broken else (.37,2.06,4.10)
    for z in pilings:
        for side in (-1,1):
            x=side*w*.41
            end=.34 if broken and z==pilings[-1] and side>0 else -.175
            model.tube(part,(x+.062*side,-1.39,z-.03),(x,end,z),.138,.131,"board",.86,7,"ochre",True)
        model.box(part,(0,-.291,z),(w+.14,.17,.18),"beam",.98)
        model.tube(part,(-w*.41,-1.08,z),(w*.41,-.31,z+.02),.071,.058,"beam",.87,5)
    for i,s in enumerate((-1.,.0,1.)):
        x=s*w*.31
        far=length+(.49-.15*i if broken else -.03)
        if broken:
            # Split joists protrude beyond the extant deck and end at different lengths.
            a=(x,-.20,.082)
            b=(x+.056*(i-1),-.36-.075*i,far)
            model.tube(part,a,b,.118,.058,"beam",1.,5,"ochre",True)
            model.tube(part,b,(b[0]+.07,b[1]+.079,b[2]+.19-.047*i),.052,.013,"ochre",.96,5)
        else:
            model.box(part,(x,-.182,length/2),( .16,.19,far),"beam",.95)
    deck="Walking deck" if not broken else "Broken decking with exposed tear"
    count=16 if not broken else 9
    step=length/count
    for i in range(count):
        z=(i+.5)*step
        half=w/2*model.rng.uniform(.98,1.03)
        if broken and i>=count-3:
            half *= (.95,.69,.38)[i-(count-3)]
            x=(-.10,-.35,-.66)[i-(count-3)]
        else:
            x=.015*sin(i)
        material="wood"
        model.box(deck,(x,-.052,z),(half*2,.104,step-.009),material,
                  model.rng.uniform(.69,.98),yaw=(.087 if broken and i>=count-3 else .017)*sin(i*1.57))
    if broken:
        model.tube(part,(.82,-.31,2.54),(1.31,-.55,3.34),.098,.067,"board",.83,5,"ochre",True)
        model.tube(part,(-.82,-.14,3.24),(-1.08,-.28,3.76),.093,.047,"wood",.91,5,"ochre")
    rails="Low handling rail"
    for s in (-1,1):
        x=w*.49*s
        if broken and s>0:
            ends=(.32,.96)
        else:
            ends=(.36,(1.47 if broken else 2.13),(2.33 if broken else 4.16))
        for i,z in enumerate(ends):
            height=.66-.045*(i%2)
            model.tube(rails,(x,-.111,z),(x+.027*s,height,z),.069,.061,"beam",.94,6,"wood")
        for a,b in zip(ends,ends[1:]):
            model.box(rails,(x,.51,(a+b)/2),(.092,.10,b-a+.071),"wood",.97)
    return model


MODELS={
    "hut":hut, "shed":shed, "cargo_crate":crate, "cargo_sack":sack, "cargo_basket":basket, "cargo":cargo,
    "palisade":palisade, "refuge_gate":refuge_gate, "lookout":lookout, "pier":pier,
    "broken_pier":lambda: pier(True),
}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=WORLD/"act1")
    parser.add_argument("--assets", nargs="+", choices=tuple(MODELS))
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    atlas=surface_atlas()
    stats={name:export(args.out/(name+".glb"),MODELS[name](),atlas)
           for name in (args.assets or MODELS)}
    print(json.dumps(stats,indent=2))


if __name__=="__main__":
    main()

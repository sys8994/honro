"""Author the Act I stone, undergrowth, forestry and guardian-tree kit."""

import argparse
from importlib.util import module_from_spec, spec_from_file_location
from io import BytesIO
import json
from math import atan2, cos, sin, sqrt, tau
from pathlib import Path
from random import Random
import struct

from PIL import Image


ROOT = Path(__file__).resolve().parents[3]
WORLD = ROOT / 'topview/assets/world3d'
SOURCE = Path(__file__).resolve().parents[1] / 'art-review/prepare-q-props.py'
spec = spec_from_file_location('q2_nature', SOURCE)
q2 = module_from_spec(spec)
spec.loader.exec_module(q2)
cross, sub = q2.cross, q2.minus


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def mul(a, s):
    return tuple(x * s for x in a)


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def unit(v):
    return mul(v, 1 / sqrt(dot(v, v)))


def lerp(a, b, t):
    return add(mul(a, 1 - t), mul(b, t))


UP = (0, 1, 0)


class Part(q2.Mesh):
    def __init__(self, material, name=None):
        super().__init__(((-100, -100, -100), (100, 100, 100)))
        self.material = material
        self.name = name or material

    def face(self, points, color, outward=UP, uv=None):
        if uv is None:
            uv = [(x*.71, (z if abs(outward[1]) > .21 else y)*.71) for x, y, z in points]
        if isinstance(color[0], (float, int)):
            color = [color] * len(points)
        for indexes in ((0, 1, 2), (0, 2, 3))[:len(points)-2]:
            self.triangle([points[i] for i in indexes], [uv[i] for i in indexes],
                          [color[i] for i in indexes], outward)


def stone_plate(part, width, depth, height, origin=(0, 0, 0), angle=0, tint=(1, 1, 1)):
    """A broad, inclined cleavage face, toothed outer ledges and a flush sole."""
    base = [(-.50, .21), (-.39, .43), (-.07, .50), (.19, .42), (.40, .31),
            (.50, .05), (.43, -.33), (.12, -.47), (-.28, -.50), (-.46, -.21)]
    top = [(-.46, .15, .47), (-.31, .37, .76), (-.08, .39, .93), (.21, .35, .80),
           (.39, .20, .65), (.42, -.01, .61), (.31, -.28, .80), (.08, -.38, 1.0),
           (-.27, -.36, .92), (-.38, -.15, .57)]

    def at(x, z, y):
        x, z = x*width, z*depth
        return add(origin, (x*cos(angle) + z*sin(angle), y*height, z*cos(angle) - x*sin(angle)))

    skin = [at(x*.91, z*.90, 0) for x, z in base]
    foot = [at(x, z, .11 + .04*sin(i*2.7)) for i, (x, z) in enumerate(base)]
    split = [at(x*.974, z*1.016, .25 + .065*sin(i*1.92) + .049*cos(i*.6))
             for i, (x, z) in enumerate(base)]
    lip = [at(x*1.01, z*.99, .34 + .070*sin(i*1.92) + .055*cos(i*.6))
           for i, (x, z) in enumerate(base)]
    edge = [at(x, z, y) for x, z, y in top]
    bands = (skin, foot, split, lip, edge)
    colors = ((.45, .48, .44), (.64, .67, .63), (.56, .59, .55), (.79, .82, .78))
    for i in range(len(edge)):
        j = (i + 1) % len(edge)
        x, _, z = sub(lip[i], origin)
        for k, (lower, upper) in enumerate(zip(bands, bands[1:])):
            color = tuple(value * shade * (.93 + .07*cos(i*1.5)) for value, shade in zip(colors[k], tint))
            points = (lower[i], lower[j], upper[j], upper[i])
            length = sqrt(dot(sub(upper[j], upper[i]), sub(upper[j], upper[i])))
            u0 = .566*i
            uv = [(u0+offset*length*.75, p[1]*.77) for p, offset in zip(points, (0, 1, 1, 0))]
            part.face(points, color, (x, 0, z), uv)
        part.face((origin, skin[i], skin[j]), (.38, .42, .37), (0, -1, 0))
    # Two diagonal facets follow the exposed plane rather than a fan to a point.
    for ring, spine, tone in (
            ((9, 0, 1, 2, 3, 4, 5), at(.02, .095, .836), (.93, .96, .91)),
            ((5, 6, 7, 8, 9), at(.00, -.18, .917), (.76, .81, .80))):
        for i, j in zip(ring, (*ring[1:], ring[0])):
            part.face((edge[i], edge[j], spine), tuple(v*t for v, t in zip(tone, tint)))


def q2_fragment(part, x, y, z, extent, angle, variation=1):
    source = STOCK_ROCK
    low, high = STOCK_BOUNDS
    origin = ((low[0]+high[0])*.5, low[1], (low[2]+high[2])*.5)
    factors = tuple(scale/(b-a) for a, b, scale in zip(low, high, extent))

    def rotate(p):
        a, b, c = p
        return (a*cos(angle) + c*sin(angle), b, c*cos(angle) - a*sin(angle))

    for start in range(0, len(source.xyz), 3):
        section = slice(start, start+3)
        points = [add(rotate(tuple((a-b)*k for a, b, k in zip(p, origin, factors))), (x, y, z))
                  for p in source.xyz[section]]
        outward = rotate(tuple(v/k for v, k in zip(source.normals[start], factors)))
        colors = [mul(c, variation) for c in source.color[section]]
        part.face(points, colors, outward, source.uv[section])


def fern():
    leaves = Part('leaves', 'fern-fronds')
    rng = Random(40)
    for number, (angle, reach, lift) in enumerate(zip(
            (.35, 1.46, 2.14, 3.2, 4.21, 5.02, 5.73),
            (.51, .43, .65, .60, .48, .66, .57), (.55, .44, .44, .52, .40, .55, .45))):
        forward = (cos(angle), 0, sin(angle))
        side = (-sin(angle), 0, cos(angle))
        tone = (.162, .260, .075) if number % 3 == 2 else (.115, .199, .059)

        def stem(t):
            height = lift*(1.6*t - .88*t*t + .54*sin(t*2.6))
            return add(mul(forward, reach*(t*t*.57 + .43*t)), (0, height, 0))

        for i in range(8):
            t = i/8
            near, far = stem(t), stem((i+1)/8)
            stem_width = .007 - t*.004
            leaves.face((add(near, mul(side, -stem_width)), add(near, mul(side, stem_width)),
                         add(far, mul(side, stem_width*.63)), add(far, mul(side, -stem_width*.63))),
                        (.145, .222, .068))
            if not i:
                continue
            length = (.031 + .135*sin(t*2.77))*rng.uniform(.88, 1.14)
            for sign in (-1, 1):
                base = stem(t + .021*sign)
                middle = add(base, add(mul(side, sign*length*.54), mul(forward, .04)))
                tip = add(base, add(mul(side, sign*length), (.061*forward[0], -.019, .061*forward[2])))
                lobe = mul(forward, .032*(1.2 - .74*t))
                edge_a = add(middle, lobe)
                edge_b = sub(middle, lobe)
                ridge = add(middle, (0, .014, 0))
                rgba = mul(tone, .81 + .31*t + rng.uniform(-.09,.09))
                leaves.face((edge_a, tip, ridge, base), mul(rgba, 1.14))
                leaves.face((edge_b, tip, ridge, base), mul(rgba, .88))
        left, right = add(stem(.85), mul(side,.028)), add(stem(.87), mul(side,-.027))
        leaves.face((stem(.79), left, stem(1.05), right), mul(tone, 1.16))
    return [leaves]


def mountain_grass():
    blades = Part('leaves', 'sedge-blades')
    rng = Random(167)
    for center, count, length in (((-.20, 0, .04), 7, .48), ((.07, 0, -.12), 9, .76), ((.19, 0, .17), 7, .56)):
        for i in range(count):
            angle = (i/count + rng.uniform(-.14,.14))*tau
            along, side = (cos(angle), 0, sin(angle)), (-sin(angle), 0, cos(angle))
            root = add(center, (rng.uniform(-.058,.058), 0, rng.uniform(-.058,.058)))
            height = length*rng.uniform(.59, 1.04)
            arc = rng.uniform(.18, .52)*height
            hue = (.205, .240, .092) if i%4 == 0 else (.133, .216, .081)
            scales = (.17, .93, .64, .34, 0)
            steps = (0, .27, .59, .87, 1)
            rows = []
            for t, scale in zip(steps, scales):
                p = add(root, add((0, height*(1.25*t-.25*t*t), 0), mul(along, arc*t*t)))
                width = (.025 + .013*cos(i))*scale
                rows.append((sub(p, mul(side, width)), add(p,mul(along,width*.31)), add(p,mul(side,width))))
            for j, (before, after) in enumerate(zip(rows, rows[1:])):
                for k in (0, 1):
                    color = mul(hue, (.57 + .19*j) * (1.18 if k else .90))
                    blades.face((before[k], before[k+1], after[k+1], after[k]), color, along)
    return [blades]


def showpiece_stone(kind):
    stone = Part('stone', kind)
    if kind == 'bedrock-slab':
        stone_plate(stone, 2.74, 1.47, .95, angle=.146)
    elif kind == 'seonang-cairn':
        for n, (x,y,z,w,h,d,angle) in enumerate((
                (-.15, 0, .07, .69, .23, .57, .24), (.17, 0, -.075, .60, .22, .51, -.65),
                (.046, .15, .012, .55, .22, .48, 1.0), (-.09, .31, .048, .48, .15, .37, -.47),
                (-.01, .43, .032, .38, .16, .29, 2.42), (-.062, .56, -.01, .26, .15, .22, -.16),
                (-.021, .685, -.037, .19, .13, .15, 1.41), (.46, 0, .18, .22, .083, .17, .31),
                (-.48, 0, -.24, .24, .096, .19, -.19))):
            q2_fragment(stone, x,y,z, (w,h,d),angle, .86 + .21*cos(n*1.84)**2)
    else:
        for x, y, z, w, h, d, angle in ((-.43,0,-.055,.58,.31,.60,-.49),(.42,0,-.028,.52,.30,.55,.66),
                                         (.09,.02,-.19,.57,.29,.49,1.09),(-.62,0,.36,.24,.16,.19,.91)):
            q2_fragment(stone, x,y,z,(w,h,d),angle,1)
        stone_plate(stone, 1.48, .86, .226, (-.015,.25,.002), -.06)
    return [stone]


def bough(bark, endgrain, joints, seed, sides=9, cut=False):
    """Sweep a tapered, uneven bark section along an authored set of bends."""
    rng = Random(seed)
    shape = [rng.uniform(.79,1.15) for _ in range(sides)]
    joints, radii = zip(*[(row[:3],row[3]) for row in joints])
    sides_color = [rng.uniform(.65, .98) for _ in range(sides)]
    guide = UP if abs(unit(sub(joints[-1],joints[0]))[1])<.70 else (0, 0, 1)
    rings, walk = [], [0]
    axes = []
    for i, (center, radius) in enumerate(zip(joints,radii)):
        direction = unit(sub(joints[min(i+1,len(joints)-1)],joints[max(i-1,0)]))
        axes.append(direction)
        side = unit(cross(guide if abs(dot(guide,direction)) < .98 else (1,0,0),direction))
        rise = cross(direction,side)
        row = []
        for n in range(sides):
            angle = tau*n/sides + .113*sin(i*.9+seed)
            p = add(mul(side,cos(angle)),mul(rise,sin(angle)))
            point = add(center, mul(p,radius*shape[n]*(.94+.06*sin(n*2.4+i*1.2))))
            row.append((point[0],max(0,point[1]),point[2]))
        rings.append(row)
        if i:
            delta = sub(center,joints[i-1])
            walk.append(walk[-1] + sqrt(dot(delta,delta)))

    repeats = max(1,round(max(radii)*4))
    for ring, (first,second) in enumerate(zip(rings,rings[1:])):
        for i in range(sides):
            j = (i+1)%sides
            points = (first[i],first[j],second[j],second[i])
            u, v = repeats*i/sides, repeats*(i+1)/sides
            color = sides_color[i]*(.88+.12*sin(i+ring*.36)**2)
            bark.face(points,(color, color, color*.94),sub(first[i],joints[ring]),
                      [(u,walk[ring]*.56),(v,walk[ring]*.56),
                       (v,walk[ring+1]*.56),(u,walk[ring+1]*.56)])
    for end, outward in ((0,mul(axes[0],-1)),(-1,axes[-1])):
        center = joints[end]
        rim = rings[end]
        if cut:
            rings_grain(endgrain,rim,center,outward,seed,end,cut=='stack')
        else:
            wood = (.21,.15,.087) if endgrain and end==-1 else (.53,.51,.46)
            face = endgrain if endgrain and end==-1 else bark
            for i, point in enumerate(rim):
                tip = add(center, mul(outward, (.068 + .035*sin(i*2.47+seed))*max(.36,radii[end]*6)))
                tip = (tip[0],max(0,tip[1]),tip[2])
                face.face((point,rim[(i+1)%sides],tip),mul(wood,.85+.15*cos(i)**2),outward)


def rings_grain(part,rim,center,outward,seed,end,compact=False):
    """Four broken rings on a pale cut, sharing the actual log circumference."""
    heart = (.30,.19,.087)
    sap = (.52,.366,.183)
    layers = (1,.77,.67,.38) if compact else (1, .88, .77, .68, .51, .46, .27)
    knots = [lerp(center,p,.13) for p in rim]
    light = [1+.15*sin(i*1.8+seed+end) for i in range(len(rim))]
    bands = [rim] + [[lerp(c,p,t+.047*sin(i*1.81+t*9+seed)) for i,(c,p) in enumerate(zip(knots,rim))]
                     for t in layers[1:]]
    for index,(outer,inner) in enumerate(zip(bands,bands[1:])):
        color = sap if index in (0, 2) else heart if index in (1, 4) else (.409,.273,.135)
        for i in range(len(rim)):
            j = (i+1)%len(rim)
            part.face((outer[i],outer[j],inner[j],inner[i]),mul(color,light[i]),outward)
    for i in range(len(rim)):
        part.face((bands[-1][i],bands[-1][(i+1)%len(rim)],center),heart,outward)


def deadwood(kind):
    bark, ends = Part('bark',kind+'-bark'), Part('cut-wood',kind+'-grain')
    if kind=='deadfall':
        bough(bark,ends,[(-.12,.29,-1.66,.31),(.07,.276,-1.20,.283),(.21,.23,-.57,.237),
                         (.17,.224,.12,.202),(-.14,.275,.84,.145),(-.41,.32,1.35,.09),
                         (-.53,.40,1.76,.066)],119,12)
        for n, branch in enumerate((
                ((.10,.31,-.47,.179),(.43,.49,-.26,.13),(.67,.52,-.02,.067),(.93,.55,.33,.021)),
                ((.13,.25,-.46,.174),(-.03,.42,-.15,.121),(-.42,.42,.04,.080),(-.68,.27,.15,.036)),
                ((-.17,.27,.71,.157),(-.11,.42,1.13,.098),(-.26,.57,1.46,.062),(-.36,.77,1.59,.025)),
                ((-.13,.29,-1.55,.195),(-.37,.41,-1.70,.113),(-.62,.56,-1.69,.026)))):
            bough(bark,ends,branch,592+n*3,8)
    elif kind=='cut-log':
        bough(bark,ends,[(-.024,.206,-.66,.24),(-.03,.213,-.33,.232),(.017,.197,.28,.215),
                         (.039,.189,.67,.217)],61,12,True)
    else:
        for n,(x,y,z,length,radius) in enumerate((
                (-.39,.17,0,.95,.199),(-.10,.15,-.09,.87,.174),(.21,.165,.08,1.11,.164),
                (.43,.116,-.023,.74,.125),(-.235,.41,-.085,1.05,.158),(.055,.438,-.019,.90,.169),
                (.304,.369,.08,.83,.146),(-.105,.66,.062,.82,.131),(.13,.602,-.07,.94,.124))):
            bough(bark,ends,[(x,y,z-length*.52,radius),(x+.038*sin(n),y+.025,z+.035,radius*.94),
                             (x+.077*cos(n),y+.012,z+length*.48,radius*.90)],
                  288+n*7,7,'stack')
    return [bark, ends]


def leaves_cloud(foliage, center, extent, amount, seed):
    rng = Random(seed)
    hue = [(.090,.182,.054),(.123,.214,.066),(.158,.232,.073),(.204,.257,.091)]
    for _ in range(round(amount*.70)):
        while True:
            x,y,z = (rng.uniform(-1,1) for _ in range(3))
            if x*x+y*y+z*z <= 1:
                break
        # Wide side sprays and smaller folded terminal clusters collect light.
        point = add(center,(x*extent[0],y*extent[1],z*extent[2]))
        bearing = atan2(z,x) + rng.uniform(-1.13,1.13)
        a = (cos(bearing),rng.uniform(-.55,.57),sin(bearing))
        b = (-a[2],0,a[0])
        length = rng.uniform(.23,.46)
        breadth = length*rng.uniform(.28,.44)
        fold = length*rng.uniform(.049,.129)
        base, tip = add(point,mul(a,-length*.53)),add(point,mul(a,length*.53))
        crest = add(point,(0,fold,0))
        color = hue[min(3,max(0,int((y+1)*1.14+rng.random()*1.9)))]
        for sign, light in ((1,1.07),(-1,.88)):
            lower = add(point,add(mul(a,-length*.23),mul(b,sign*breadth*.73)))
            upper = add(point,add(mul(a,length*.13),mul(b,sign*breadth)))
            for edge in ((base,lower),(lower,upper),(upper,tip)):
                foliage.face((*edge,crest),mul(color,light))


def guardtree():
    bark, foliage = Part('bark','guardtree-trunk-and-roots'),Part('leaves','guardtree-broadleaf-crown')
    bough(bark,None,[(.02,.06,0,.865),(-.04,.63,.04,.696),(.041,1.62,-.019,.561),
                     (-.15,2.31,.03,.633),(-.42,3.21,.04,.462),(-.41,4.07,-.06,.385),
                     (-.20,4.84,-.19,.266),(.13,5.48,-.23,.163),(.22,6.03,-.17,.055)],833,15)
    roots = ((.09,2.30,.39),(.91,1.41,.36),(2.02,1.64,.43),(3.00,2.01,.55),
             (3.86,1.25,.38),(4.74,1.20,.40),(5.58,1.58,.39))
    for i,(angle,length,diameter) in enumerate(roots):
        steer = .125*sin(i*2.93)
        bough(bark,None,[(.38*cos(angle),.83,.43*sin(angle),diameter),
                         (.70*cos(angle),.52,.68*sin(angle),diameter*.93),
                         (length*.72*cos(angle+steer),.19,length*.72*sin(angle+steer),diameter*.60),
                         (length*cos(angle+steer*.45),.018,length*sin(angle+steer*.45),diameter*.205)],
              941+i*19,9)

    branches = (
        ((-.38,2.22,.06,.49),(-1.14,3.07,-.14,.367),(-1.88,3.81,-.31,.247),
         (-2.67,4.52,-.38,.157),(-3.42,4.88,-.25,.07)),
        ((.16,2.22,-.03,.47),(.72,3.27,-.53,.366),(1.11,4.36,-.66,.285),
         (2.05,5.19,-.89,.175),(2.80,5.63,-1.12,.075)),
        ((-.084,2.59,.11,.40),(.43,3.16,.68,.316),(1.19,3.78,1.14,.211),
         (1.84,4.19,1.66,.145),(2.55,4.53,2.03,.074)),
        ((-.24,3.06,-.23,.41),(-.78,3.71,-1.18,.30),(-.83,4.38,-1.74,.189),
         (-1.08,4.91,-2.33,.156),(-1.44,5.19,-2.89,.062)),
        ((-.21,2.86,.21,.35),(-.81,3.69,.83,.26),(-1.34,4.22,1.34,.16),(-1.76,4.58,1.99,.08)),
    )
    for n, path in enumerate(branches):
        bough(bark,None,path,133+n*7,10)
        bend, upper, tip = path[-3:]
        for i, turn in enumerate((-1,1)):
            angle = atan2(tip[2]-bend[2],tip[0]-bend[0]) + turn*.76
            end = add(upper[:3],(cos(angle)*(.76+i*.18),.45+.29*i,sin(angle)*(.76+i*.18)))
            connector = lerp(upper[:3],end,.55)
            bough(bark,None,[(*upper[:3],.118),(*connector,.068),(*end,.028)],517+n*3+i,8)
            leaves_cloud(foliage,add(end,(0,.215,0)),(.91,.47,.79),37,105+n*5+i)
        leaves_cloud(foliage,add(tip[:3],(0,.29,0)),(1.06,.64,.92),81,n*11+549)

    for n,(point,extent) in enumerate((
            ((.02,6.10,-.13),(1.52,.74,1.09)),((.72,5.72,.53),(1.38,.63,1.14)),
            ((-1.31,5.53,.20),(1.43,.70,1.07)),((.77,5.70,-1.79),(1.13,.59,1.11)),
            ((-1.45,4.90,1.44),(1.14,.58,.95)))):
        leaves_cloud(foliage,point,extent,89,n*13+931)
    q2.soften_weathered_normals(bark)
    return [bark,foliage]


def glb_data(path):
    binary = path.read_bytes()
    length, = struct.unpack_from('<I', binary, 12)
    return json.loads(binary[20:20+length]), binary[28+length:]


def pine_bark(out):
    info, binary = glb_data(WORLD/'props/pine-compact.glb')
    image = next(image for image in info['images'] if image['name'] == 'weathered-red-pine-bark')
    view = info['bufferViews'][image['bufferView']]
    start = view.get('byteOffset', 0)
    with Image.open(BytesIO(binary[start:start+view['byteLength']])) as original:
        original.convert('RGB').save(out/'pine-bark.webp', 'WEBP', quality=92, method=6)


def export(path, parts):
    data = bytearray()
    views, attributes, mats, images, textures = [], [], [], [], []

    def attribute(items):
        size = len(items[0])
        flat = [value for item in items for value in item]
        offset = len(data)
        data.extend(struct.pack(f'<{len(flat)}f', *flat))
        views.append({'buffer':0, 'byteOffset':offset, 'byteLength':len(data)-offset, 'target':34962})
        attributes.append({'bufferView':len(views)-1, 'componentType':5126, 'count':len(items),
                           'type':f'VEC{size}', 'min':list(map(min,zip(*items))), 'max':list(map(max,zip(*items)))})
        return len(attributes)-1

    def texture(uri, **fields):
        images.append({'uri':uri, 'mimeType':'image/webp'})
        textures.append({'sampler':0, 'extensions':{'EXT_texture_webp':{'source':len(images)-1}}})
        return {'index':len(textures)-1, **fields}

    def material(name):
        pbr = {'metallicFactor':0, 'roughnessFactor':.94}
        props = {'name':name, 'pbrMetallicRoughness':pbr}
        if name == 'stone':
            pbr['baseColorTexture'] = texture('../materials/cc0-granite-color.webp')
            pbr['metallicRoughnessTexture'] = texture('../materials/cc0-granite-rough.webp')
            props['normalTexture'] = texture('../materials/cc0-granite-normal.webp', scale=.56)
        elif name == 'bark':
            pbr['baseColorTexture'] = texture('pine-bark.webp')
        elif name == 'leaves':
            props['doubleSided'] = True
        return props

    nodes, meshes = [], []
    for part in parts:
        if not part.xyz:
            continue
        mats.append(material(part.material))
        attrs = {'POSITION':attribute(part.xyz), 'NORMAL':attribute(part.normals),
                 'TEXCOORD_0':attribute(part.uv), 'COLOR_0':attribute(part.color)}
        nodes.append({'name':part.name, 'mesh':len(meshes)})
        meshes.append({'name':part.name, 'primitives':[{'attributes':attrs,'material':len(mats)-1,'mode':4}]})

    info = {'asset':{'version':'2.0','generator':'HONRO ART-A1'}, 'scene':0,
            'scenes':[{'nodes':list(range(len(nodes)))}], 'nodes':nodes, 'meshes':meshes,
            'buffers':[{'byteLength':len(data)}], 'bufferViews':views, 'accessors':attributes, 'materials':mats}
    if images:
        info.update(images=images, textures=textures, samplers=[{'magFilter':9729, 'minFilter':9987}],
                    extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp'])
    encoded = json.dumps(info,separators=(',',':')).encode('utf-8')
    encoded += b' ' * ((-len(encoded)) % 4)
    path.write_bytes(struct.pack('<4sIII4s', b'glTF',2,28+len(encoded)+len(data),len(encoded),b'JSON') +
                     encoded + struct.pack('<I4s',len(data),b'BIN\0') + data)
    points = [p for part in parts for p in part.xyz]
    bounds = [tuple(round(f(values), 3) for values in zip(*points)) for f in (min, max)]
    dims = [round(bounds[1][i] - bounds[0][i],3) for i in (0,2,1)]
    print(path.stem, dims, 'm, base', bounds[0][1], 'm,',len(points)//3,'triangles;',len(meshes),'draws')


STOCK_ROCK = None
STOCK_BOUNDS = None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=WORLD/'act1')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    global STOCK_ROCK, STOCK_BOUNDS
    STOCK_ROCK = q2.rock(q2=True)
    STOCK_BOUNDS = list(tuple(f(values) for values in zip(*STOCK_ROCK.xyz)) for f in (min, max))
    for name in ('bedrock-slab', 'seonang-cairn', 'stone-offering-altar'):
        export(args.out/f'{name}.glb', showpiece_stone(name))
    export(args.out/'fern.glb', fern())
    export(args.out/'mountain-grass.glb', mountain_grass())
    pine_bark(args.out)
    for name in ('deadfall','cut-log','firewood-stack'):
        export(args.out/f'{name}.glb', deadwood(name))
    export(args.out/'guardtree.glb', guardtree())


if __name__ == '__main__':
    main()

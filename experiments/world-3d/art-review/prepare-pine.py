"""Build two bounded canopy derivatives around the registered red-pine shoots."""

import argparse
import ast
from io import BytesIO
import json
from math import atan2, cos, hypot, sin, sqrt
from pathlib import Path
from random import Random
import struct
import subprocess

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[3]
PROPS = ROOT / "topview/assets/world3d/props"
SOURCE = "experiments/environment-3d/scripts/nature.py"
SOURCE_COMMIT = "045d558d920f134024963b82b6f6cb223aebbd8a"


def branch_data():
    source = subprocess.check_output(["git", "show", f"{SOURCE_COMMIT}:{SOURCE}"], cwd=ROOT)
    for declaration in ast.parse(source).body:
        if isinstance(declaration, ast.Assign) and any(
            isinstance(name, ast.Name) and name.id == "_BOUGHS" for name in declaration.targets
        ):
            return ast.literal_eval(declaration.value)
    raise ValueError("Missing registered pine bough coordinates")


def card_atlas():
    width, height, scale = 256, 128, 3
    sheet = Image.new("RGBA", (width * scale, height * scale), (34, 53, 30, 0))
    draw = ImageDraw.Draw(sheet)
    for tile in range(2):
        rng = Random(548 + tile * 23)

        def stroke(points, color, thickness):
            draw.line([((x + tile * 128) * scale, y * scale) for x, y in points],
                      fill=color, width=round(thickness * scale), joint="curve")

        root_x = 61 + tile * 9
        stroke([(root_x, 120), (root_x - 6, 84), (root_x + 3, 53), (root_x + 9, 24)],
               (79, 69, 39, 255), 3.7)
        for shoot in range(9):
            y = 97 - shoot * 8.7
            side = (-1) ** (shoot + tile)
            x = root_x - 6 + max(0, shoot - 2) * 2
            reach = (44 - shoot * 3) * rng.uniform(.77, 1.04)
            tip = (x + side * reach, y - rng.uniform(9, 18))
            stroke([(x, y), (x + side * reach * .52, y - 7), tip], (76, 74, 47, 255), 2.1)
            for i in range(6):
                t = .17 + i * .129
                bx = x + (tip[0] - x) * t
                by = y + (tip[1] - y) * t
                for needle in range(4):
                    length = rng.uniform(9, 26) * (1.06 - .40 * t)
                    angle = (1 - needle / 3) * 1.76 - .23 + rng.uniform(-.14, .14)
                    vx = side * cos(angle) * length
                    vy = -sin(angle) * length
                    shade = rng.uniform(.77, 1.16)
                    color = tuple(int(v * shade) for v in (62, 85, 49)) + (255,)
                    stroke([(bx, by), (bx + vx * .55, by + vy * .47 - 1.3),
                            (max(4,min(123,bx + vx)), max(4,by + vy))], color, rng.uniform(1.6, 2.8))
        for needle in range(13):
            vx = (needle - 6) * 3.3
            stroke([(root_x + 4, 43), (root_x + 6 + vx * .55, 22),
                    (root_x + 8 + vx, 5 + abs(vx) * .23)], (77, 96, 57, 255), 1.9)
    encoded = BytesIO()
    sheet.resize((width, height), Image.Resampling.LANCZOS).save(encoded, format="PNG", optimize=True)
    return encoded.getvalue()


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


def minus(a, b):
    return tuple(x-y for x,y in zip(a,b))


class Surface:
    def __init__(self, bounds):
        self.bounds = bounds
        self.xyz, self.normals, self.colors, self.uvs = [], [], [], []

    def triangle(self, points, colors=None, uvs=None):
        lo, hi = self.bounds
        points = [tuple(max(a,min(b,c)) for a,b,c in zip(lo,hi,p)) for p in points]
        normal = cross(minus(points[1], points[0]), minus(points[2], points[0]))
        length = sqrt(sum(x*x for x in normal))
        if length < 1e-7:
            return
        if normal[1] < 0:
            points.reverse()
            normal = tuple(-n for n in normal)
            if colors is not None: colors = colors[::-1]
            if uvs is not None: uvs = uvs[::-1]
        self.xyz.extend(points)
        # The bend is visible under real light without making every ridge a hard highlight.
        self.normals.extend([tuple(n/length for n in normal)] * 3)
        if colors is not None: self.colors.extend(colors)
        if uvs is not None: self.uvs.extend(uvs)


def local(origin, angle):
    cx, cy, cz = origin
    u, v = cos(angle), sin(angle)
    return lambda along, side, lift: (cx+u*along-v*side, cy+lift, cz-v*along-u*side)


def frond(surface, origin, angle, length, width, lift, rng):
    at = local(origin, angle)
    rows = []
    for t, spread in ((0,.10),(.24,.73),(.53,1),(.78,.64),(1,.035)):
        s = sin(t * 2.61) * lift
        d = width * spread * .50
        bias = (t-.4)*width*.31
        rows.append((at(t*length,bias-d,s-lift*.15),at(t*length,bias,s+lift*.22),
                     at(t*length,bias+d*rng.uniform(.71,1.14),s-lift*.21)))
    shade = rng.uniform(.82,1.19)
    dark = tuple(x*shade for x in (.045,.071,.030))
    green = tuple(x*shade for x in (.077,.122,.049))
    for a,b in zip(rows,rows[1:]):
        for j in (0,1):
            surface.triangle([a[j],b[j],a[j+1]],[dark,green,green])
            surface.triangle([a[j+1],b[j],b[j+1]],[green,green,dark])


def card(surface, origin, angle, length, width, lift, tilt, tile):
    at = local(origin, angle)
    u0, u1 = tile * .5 + .025, tile * .5 + .475
    a = at(-length*.07,-width*.45,-width*tilt)
    b = at(-length*.07,width*.45,width*tilt)
    c = at(length,width*.54,lift+width*tilt)
    d = at(length,-width*.54,lift-width*tilt)
    surface.triangle([a,b,d],uvs=[(u0,.97),(u1,.97),(u0,.035)])
    surface.triangle([b,c,d],uvs=[(u1,.97),(u1,.035),(u0,.035)])


def canopy(bounds, hybrid):
    solid, needles = Surface(bounds), Surface(bounds)
    for i,(branch,fans) in enumerate(branch_data()):
        for j,(x,y,z,length,width,rise) in enumerate(fans):
            seed=731+i*30+j
            rng=Random(seed)
            ax,ay,_=(branch[-2] if j<2 else branch[len(branch)//2])[0]
            angle=atan2(y-ay,x-ax)
            origin=(x,z,-y)
            at=local(origin,angle)
            for k,(along,across,turn) in enumerate(((-.40,-.13,-.52),(-.28,.10,.21),(-.12,.17,.73))):
                scale=rng.uniform(.79,1.15)
                start=at(along*length,across*width,(k-1)*rise*.08)
                frond(solid,start,angle+turn,length*scale*(.78 if hybrid else .90),
                      width*scale*(.69 if hybrid else .93),rise*.53,rng)
            if hybrid:
                for k,(along,across,turn,tilt) in enumerate((
                    (-.04,-.23,-.43,-.16),(.10,.19,.36,.14),
                )):
                    start=at(along*length,across*width,rise*rng.uniform(-.38,.34))
                    card(needles,start,angle+turn,length*rng.uniform(.77,1.03),
                         width*rng.uniform(.89,1.17),rise*rng.uniform(.42,.94),tilt,(i+j+k)%2)
    return [solid,needles] if hybrid else [solid]


def export(path, surfaces):
    spec={"asset":{"version":"2.0","generator":"HONRO ART-4 canopy"},
          "scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"name":"pine_needle_cohorts","mesh":0}],
          "meshes":[{"name":"pine_needle_cohorts","primitives":[]}],"buffers":[],
          "bufferViews":[],"accessors":[],"materials":[{
             "name":"opaque pine fans","doubleSided":True,
             "pbrMetallicRoughness":{"metallicFactor":0,"roughnessFactor":.93}
          }]}
    binary=bytearray()

    def view(data):
        start=len(binary)
        binary.extend(data)
        binary.extend(b"\x00"*((-len(binary))%4))
        index=len(spec["bufferViews"])
        spec["bufferViews"].append({"buffer":0,"byteOffset":start,"byteLength":len(data)})
        return index

    def attrib(values):
        dim=len(values[0])
        data=struct.pack("<"+"f"*(len(values)*dim),*(v for group in values for v in group))
        index=len(spec["accessors"])
        spec["accessors"].append({"bufferView":view(data),"componentType":5126,"count":len(values),
            "type":f"VEC{dim}","min":list(map(min,zip(*values))),"max":list(map(max,zip(*values)))})
        return index

    for i,mesh in enumerate(surfaces):
        attributes={"POSITION":attrib(mesh.xyz),"NORMAL":attrib(mesh.normals)}
        if mesh.colors:attributes["COLOR_0"]=attrib(mesh.colors)
        if mesh.uvs:attributes["TEXCOORD_0"]=attrib(mesh.uvs)
        spec["meshes"][0]["primitives"].append({"attributes":attributes,"material":i,"mode":4})
    if len(surfaces)>1:
        spec["materials"].append({"name":"pine needle cards","doubleSided":True,"alphaMode":"MASK","alphaCutoff":.34,
            "pbrMetallicRoughness":{"baseColorTexture":{"index":0},"metallicFactor":0,"roughnessFactor":.95}})
        spec["images"]=[{"bufferView":view(card_atlas()),"mimeType":"image/png"}]
        spec["textures"]=[{"source":0,"sampler":0}]
        spec["samplers"]=[{"magFilter":9729,"minFilter":9987,"wrapS":33071,"wrapT":33071}]
    spec["buffers"]=[{"byteLength":len(binary)}]
    text=json.dumps(spec,separators=(",",":")).encode()
    text+=b" "*((-len(text))%4)
    path.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(text)+len(binary))+
                     struct.pack("<I4s",len(text),b"JSON")+text+
                     struct.pack("<I4s",len(binary),b"BIN\0")+binary)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",type=Path,default=PROPS)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    original=(PROPS/"pine-compact.glb").read_bytes()
    length=struct.unpack_from("<I",original,12)[0]
    meta=json.loads(original[20:20+length])
    position=meta["meshes"][1]["primitives"][0]["attributes"]["POSITION"]
    box=meta["accessors"][position]
    for kind in ("mesh","hybrid"):
        surfaces=canopy((box["min"],box["max"]),kind=="hybrid")
        out=args.out/f"pine-canopy-{kind}.glb"
        export(out,surfaces)
        print(out.name,[len(part.xyz)//3 for part in surfaces],out.stat().st_size)


if __name__=="__main__":
    main()

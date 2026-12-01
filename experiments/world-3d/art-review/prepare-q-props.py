"""Build the ART-Q and ART-Q2 pine and jointed-rock runtime assets."""

import argparse
from io import BytesIO
from importlib.util import module_from_spec, spec_from_file_location
import json
from math import atan2, cos, hypot, sin, sqrt
from pathlib import Path
from random import Random
import struct

from PIL import Image, ImageDraw

baseline_spec = spec_from_file_location("art4_pine", Path(__file__).with_name("prepare-pine.py"))
baseline = module_from_spec(baseline_spec)
baseline_spec.loader.exec_module(baseline)
PROPS = baseline.PROPS
branch_data, cross, local, minus = baseline.branch_data, baseline.cross, baseline.local, baseline.minus


def bounds(name):
    data = (PROPS / name).read_bytes()
    length, = struct.unpack_from("<I", data, 12)
    header = json.loads(data[20:20 + length])
    parts = header["meshes"][1]["primitives"] if name.startswith("pine") else [
        part for mesh in header["meshes"] for part in mesh["primitives"]
    ]
    boxes = [header["accessors"][part["attributes"]["POSITION"]] for part in parts]
    return ([min(b["min"][i] for b in boxes) for i in range(3)],
            [max(b["max"][i] for b in boxes) for i in range(3)])


def atlas(q2=False):
    side, oversample = 128, 3
    image = Image.new("RGBA", (side * 4 * oversample, side * oversample), (46, 57, 37, 0))
    draw = ImageDraw.Draw(image)
    shades = [(52, 69, 52), (69, 85, 63), (84, 96, 66), (102, 111, 76), (117, 124, 87)]
    if q2:
        shades = [(46, 64, 49), (61, 80, 62), (77, 94, 70), (97, 110, 82), (115, 125, 93)]
    for tile in range(4):
        rng = Random(173 + tile * 37)
        lean = (-8, 4, -1, 9)[tile]
        lower, tip = (59, 125), (59 + lean, 12)

        def stroke(points, color, weight):
            draw.line([((tile * side + x) * oversample, y * oversample) for x, y in points],
                      fill=(*color, 255), width=max(1, round(weight * oversample)), joint="curve")

        stem = (85, 77, 60) if q2 else (86, 73, 49)
        twig = (72, 80, 60) if q2 else (82, 82, 58)
        stroke([lower, (57 + lean * .33, 83), (62 + lean * .70, 43), tip], stem, 2.3)
        # Each side branchlet directs paired needles toward light. Opaque
        # inner boughs survive mipmapping; the rim remains interrupted.
        for j in range(17):
            t = (j + 1) / 19
            side_sign = -1 if (j + tile) % 2 else 1
            root_x = 59 + lean * t
            root_y = 117 - 96 * t
            reach = (10 + 39 * sin(t * 2.80)) * rng.uniform(.77, 1.11)
            tip_x = root_x + side_sign * reach
            tip_y = root_y - rng.uniform(14, 25)
            bend = (root_x + side_sign * reach * .44, root_y - 5)
            stroke([(root_x, root_y), bend, (tip_x, tip_y)], twig, 1.8)
            for k in range(12):
                a = k / 12
                # Sample along the two twig segments before fanning both needles.
                if a < .5:
                    bx = root_x + (bend[0] - root_x) * a * 2
                    by = root_y + (bend[1] - root_y) * a * 2
                else:
                    bx = bend[0] + (tip_x - bend[0]) * (a - .5) * 2
                    by = bend[1] + (tip_y - bend[1]) * (a - .5) * 2
                length = rng.uniform(7, 19) * (1.07 - .43 * a)
                for phi in (-.66, .60):
                    bearing = -.78 + phi + rng.uniform(-.34, .32)
                    dx = side_sign * cos(bearing) * length
                    dy = sin(bearing) * length
                    light = min(4, int(rng.random() * 3.4 + max(0, .86 - t)))
                    shade = shades[light]
                    if q2:
                        # Warm the outer needles; the silhouette uses the original strokes.
                        outer = max(0.0, (a-.48)/.52)
                        shade = tuple(round(c + lift*outer) for c, lift in zip(shade, (12, 10, 6)))
                    stroke([(bx, by), (bx + dx * .50, by + dy * .43 - 1.9),
                            (bx + dx, by + dy)], shade, rng.uniform(1.2, 2.6))
        for i in range(14):
            root_x = 58 + lean * .80 + rng.uniform(-7, 7)
            root_y = rng.uniform(29, 50)
            dx = rng.uniform(-16, 19)
            stroke([(root_x, root_y), (root_x + dx * .46, root_y - 11),
                    (root_x + dx, root_y - rng.uniform(15, 25))], shades[rng.randrange(1, 5)], 1.8)
    out = BytesIO()
    image.resize((512, 128), Image.Resampling.LANCZOS).save(out, format="PNG", optimize=True)
    return out.getvalue()


class Mesh:
    def __init__(self, limits):
        self.limits = limits
        self.xyz, self.normals, self.uv, self.color = [], [], [], []

    def triangle(self, xyz, uv, color, exterior, normal=None):
        lo, hi = self.limits
        xyz = [tuple(max(a, min(b, p)) for p, a, b in zip(point, lo, hi)) for point in xyz]
        n = cross(minus(xyz[1], xyz[0]), minus(xyz[2], xyz[0]))
        length = sqrt(sum(x*x for x in n))
        if length < 1e-8:
            return
        if sum(a*b for a,b in zip(n, exterior)) < 0:
            xyz, uv, color = xyz[::-1], uv[::-1], color[::-1]
            n = tuple(-v for v in n)
        if normal is not None:
            n = normal
            if sum(a*b for a,b in zip(n, exterior)) < 0:
                n = tuple(-v for v in n)
            length = sqrt(sum(x*x for x in n))
        self.normals.extend([tuple(v / length for v in n)] * 3)
        self.xyz.extend(xyz)
        self.uv.extend(uv)
        self.color.extend(color)


def spray(mesh, origin, angle, length, width, rise, roll, tile, value):
    at = local(origin, angle)
    u0, u1 = (tile + .035) / 4, (tile + .965) / 4
    bands = []
    for along, left, right, lift in ((-.03, .86, .92, 0), (.43, 1, .94, .69), (1, .91, .87, 1)):
        a, b = -width * left / 2, width * right / 2
        bands.append((at(along*length, a, rise*lift + a*roll), at(along*length, b, rise*lift + b*roll)))
    for i, (near, far) in enumerate(zip(bands, bands[1:])):
        v0, v1 = (.98, .55, .025)[i:i+2]
        inner, outer = (value, value, value), (value*.92, value*.97, value)
        mesh.triangle([near[0], near[1], far[0]], [(u0, v0),(u1, v0),(u0,v1)],
                      [outer,inner,inner], (0,1,0))
        mesh.triangle([near[1], far[1], far[0]], [(u1,v0),(u1,v1),(u0,v1)],
                      [inner,outer,inner], (0,1,0))


def pine():
    mesh = Mesh(bounds("pine-compact.glb"))
    for i, (branch, fans) in enumerate(branch_data()):
        # The lower two arcs sag. Upper cohorts lean out from the trunk.
        elevation = (0.90, .96, .85, .98, 1.01, 1.06, .83)[i]
        for j, (x, y, z, length, width, rise) in enumerate(fans):
            rng = Random(5163 + 34*i + 9*j)
            ax, ay, _ = (branch[-2] if j < 2 else branch[len(branch)//2])[0]
            heading = atan2(y-ay, x-ax)
            at = local((x,z,-y), heading)
            # Wide top sprays overlap over the bough; the tilted flank breaks
            # the flat-card outline from the native 44-degree camera.
            layout = (
                (-.52,-.12,-.24,1.43,1.41,.62,.19),
                (-.31,.12,.56,1.14,1.13,.40,-.46),
                (-.13,-.31,-.61,.94,1.29,.54,.46),
                (-.30,.15,.08,1.18,1.32,.42,.80),
                (-.24,-.03,.23,.86,1.39,.19,-.74),
            )
            for k,(along,across,turn,stretch,spread,lift,roll) in enumerate(layout):
                if k == 4 and j == len(fans)-1:
                    continue
                height = rise * (rng.uniform(-.22,.34) + (k%2) * .17)
                origin = at(along*length, across*width, height)
                value = min(1., elevation*rng.uniform(.73, .98) + (.10 if k == 0 else 0))
                spray(mesh, origin, heading+turn*rng.uniform(.83,1.14), length*stretch*rng.uniform(.82,1.07),
                      width*spread*rng.uniform(.86,1.18), rise*lift, roll, (i+2*j+k)%4, value)
    return mesh


def soften_weathered_normals(mesh):
    # Spread light between bevels and adjacent broad planes. Preserve sharp
    # changes at the major joints by averaging neighbors within 43 degrees.
    corners = {}
    for i in range(0, len(mesh.xyz), 3):
        a, b, c = mesh.xyz[i:i+3]
        area = sqrt(sum(v*v for v in cross(minus(b,a),minus(c,a))))
        for j in range(i,i+3):
            corners.setdefault(mesh.xyz[j], []).append((mesh.normals[j], area))
    for i, point in enumerate(mesh.xyz):
        face = mesh.normals[i]
        subtotal = [0.,0.,0.]
        for around, area in corners[point]:
            if sum(a*b for a,b in zip(face,around)) >= .73:
                for j in range(3):
                    subtotal[j] += around[j]*area
        length = sqrt(sum(x*x for x in subtotal))
        normal = [face[j]*.32+subtotal[j]*.68/length for j in range(3)]
        length = sqrt(sum(x*x for x in normal))
        mesh.normals[i] = tuple(x/length for x in normal)


def rock(q2=False):
    mesh = Mesh(bounds("rock.glb"))
    # The crest is wide and split diagonally. Lower slabs sit tight to the
    # source datum. Entries are ring vertices in Three's Y-up metre space.
    profiles = (
        (
            [(-.90,-.05,-.52),(.46,-.04,-.73),(1.,-.04,-.21),(.94,-.05,.58),(.19,-.04,.80),(-.85,-.05,.63),(-1.03,-.04,.08)],
            [(-.91,.64,-.61),(.38,.54,-.70),(.98,.45,-.17),(.87,.51,.52),(.10,.80,.78),(-.82,.75,.60),(-1.02,.54,.01)],
            [(-.70,1.30,-.43),(.24,1.46,-.53),(.64,1.06,-.12),(.51,1.27,.39),(-.20,1.58,.62),(-.73,1.28,.50),(-.90,.94,.04)],
            ((-.28,1.39,-.23),(.02,1.50,.39)),
        ),
        (
            [(-1.23,-.04,-.71),(-.55,-.04,-1.02),(.05,-.04,-.77),(-.31,-.04,-.18),(-1.10,-.04,-.24)],
            [(-1.24,.29,-.67),(-.55,.26,-1.02),(.04,.33,-.78),(-.41,.41,-.25),(-1.11,.43,-.31)],
            [(-1.02,.64,-.54),(-.52,.54,-.85),(-.12,.56,-.73),(-.36,.81,-.32),(-.96,.81,-.42)],
            (-.64,.73,-.60),
        ),
        (
            [(.20,-.025,-1.00),(.73,-.025,-1.05),(1.06,-.025,-.63),(.70,-.025,-.48),(.24,-.025,-.62)],
            [(.21,.18,-1.),(.68,.19,-1.04),(1.04,.16,-.67),(.72,.18,-.53),(.22,.21,-.63)],
            [(.37,.37,-.89),(.62,.30,-.94),(.88,.34,-.72),(.72,.49,-.60),(.39,.41,-.68)],
            (.64,.40,-.77),
        ),
    )

    def panel(points, direction, tone, normal=None):
        n = normal or cross(minus(points[1],points[0]),minus(points[2],points[0]))
        # The dominant joint axis gives the neighbouring triangles one grain direction.
        axis = max(range(3),key=lambda i:abs(n[i]))
        axes = ((2,1),(0,2),(0,1))[axis]
        uv = [(p[axes[0]]*.68+.35,p[axes[1]]*.73+.58) for p in points]
        mesh.triangle(points, uv, tone, direction, normal)

    def band(lo, hi, direction, low_tone, high_tone, smooth):
        a,b = lo
        c,d = hi
        common = None
        if smooth:
            n0 = cross(minus(b,a),minus(d,a))
            n1 = cross(minus(d,a),minus(c,a))
            common = tuple(x+y for x,y in zip(n0,n1))
            if sum(x*x for x in common) < 1e-10:
                common = None
        panel([a,b,d],direction,[*low_tone,high_tone[1]],common)
        panel([a,d,c],direction,[low_tone[0],high_tone[1],high_tone[0]],common)

    tone = ((.83,.85,.79),(.96,.98,.93),(1.,1.,1.))
    damp = (.58,.69,.53)
    shelf = (.72,.80,.61)
    if q2:
        tone = ((.78,.83,.83),(.89,.92,.91),(.96,.98,.97))
        damp = (.64,.69,.65)
        shelf = (.73,.79,.71)
    for group, (bottom, knee, crest, cap) in enumerate(profiles):
        cx = sum(p[0] for p in bottom)/len(bottom)
        cz = sum(p[2] for p in bottom)/len(bottom)
        shoulder = []
        if group == 0:
            if q2:
                crest = [(x,y-drop,z) for (x,y,z),drop in zip(crest,(.02,.06,0,.03,.09,.02,0))]
                cap = ((-.28,1.35,-.23),(.02,1.42,.39))
            # Wear follows the upper joint. Vary how much rim chips away,
            # leaving a few quiet large faces between those shoulders.
            for i, (lower, upper) in enumerate(zip(knee,crest)):
                ratio = (.80,.91,.76,.92,.84,.79,.93)[i]
                x,y,z = (a+(b-a)*ratio for a,b in zip(lower,upper))
                length = hypot(x-cx,z-cz)
                reveal = (.075,.082,.043,.058,.088,.035,.070)[i]
                if q2:
                    reveal *= .66
                shoulder.append((x+reveal*(x-cx)/length,y-.012,z+reveal*(z-cz)/length))
        if q2 and shoulder:
            # Keep the registered foot. Add two uneven rings where the old
            # continuous facets met the foot and crest at a single sharp fold.
            toe = []
            brow = []
            for i, (lower, mid, upper, cap_point) in enumerate(zip(bottom,knee,shoulder,crest)):
                radius = hypot(mid[0]-cx,mid[2]-cz)
                dx,dz = (mid[0]-cx)/radius,(mid[2]-cz)/radius
                t = (.48,.79,.60,.68,.51,.73,.64)[i]
                x,y,z = (a+(b-a)*t for a,b in zip(lower,mid))
                bulge = (.044,.063,.050,.072,.038,.058,.040)[i]
                toe.append((x+dx*bulge,y,z+dz*bulge))
                t = (.55,.61,.37,.64,.46,.57,.63)[i]
                x,y,z = (a+(b-a)*t for a,b in zip(upper,cap_point))
                # A shallow convex easing avoids the concave groove that
                # ran along the front between the shoulder and the crest.
                easing = (.017,.004,.011,.007,.014,.002,.010)[i]
                brow.append((x+dx*easing,y-.007,z+dz*easing))
        for i,(a,b) in enumerate(zip(bottom,bottom[1:]+bottom[:1])):
            j = (i+1)%len(bottom)
            outward = ((a[0]+b[0])/2-cx,0,(a[2]+b[2])/2-cz)
            lower = damp if (i+group)%4!=1 else tone[0]
            face = shelf if i in (0,4) else tone[(i+group)%2]
            upper = (tone[(i+1)%3],tone[(j+1)%3])
            if q2 and shoulder:
                band((a,b),(toe[i],toe[j]),outward,(lower,lower),(face,face),True)
                band((toe[i],toe[j]),(knee[i],knee[j]),outward,(face,face),(face,face),True)
            else:
                band((a,b),(knee[i],knee[j]),outward,(lower,lower),(face,face),True)
            if shoulder:
                band((knee[i],knee[j]),(shoulder[i],shoulder[j]),outward,(face,face),upper,True)
                if q2:
                    band((shoulder[i],shoulder[j]),(brow[i],brow[j]),outward,upper,upper,True)
                    band((brow[i],brow[j]),(crest[i],crest[j]),outward,upper,(tone[2],tone[2]),True)
                else:
                    band((shoulder[i],shoulder[j]),(crest[i],crest[j]),outward,upper,(tone[2],tone[2]),True)
            else:
                band((knee[i],knee[j]),(crest[i],crest[j]),outward,(face,face),upper,True)
                panel([crest[i],crest[j],cap],(0,1,0),[tone[2],tone[2],tone[2]])
        if group == 0:
            # Two crest basins meet on the slanting exposed seam, rather than
            # assigning the full roof to a faceted fan from one high corner.
            rings = ((5,6,0,1,2),(2,3,4,5))
            for index,(ring, center) in enumerate(zip(rings,cap)):
                top_tone = tone[1+index]
                for i,j in zip(ring,ring[1:]+ring[:1]):
                    panel([crest[i],crest[j],center],(0,1,0),[top_tone,tone[2],top_tone])
    if q2:
        soften_weathered_normals(mesh)
    return mesh


def export(path, mesh, name, raster=None):
    binary = bytearray()
    views, accessors = [], []

    def view(data):
        start = len(binary)
        binary.extend(data)
        binary.extend(b"\0"*((-len(binary))%4))
        views.append({"buffer":0,"byteOffset":start,"byteLength":len(data)})
        return len(views)-1

    def attr(items):
        size = len(items[0])
        blob = struct.pack(f"<{len(items)*size}f", *(v for item in items for v in item))
        accessors.append({"bufferView":view(blob),"componentType":5126,"count":len(items),
                          "type":f"VEC{size}","min":list(map(min,zip(*items))),"max":list(map(max,zip(*items)))})
        return len(accessors)-1

    attributes = {"POSITION":attr(mesh.xyz),"NORMAL":attr(mesh.normals),"TEXCOORD_0":attr(mesh.uv),"COLOR_0":attr(mesh.color)}
    material = {"name":name,"pbrMetallicRoughness":{"metallicFactor":0,"roughnessFactor":.96}}
    info = {"asset":{"version":"2.0","generator":"HONRO ART-Q form study"},
            "scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"name":name,"mesh":0}],
            "meshes":[{"name":name,"primitives":[{"attributes":attributes,"material":0,"mode":4}]}],
            "bufferViews":views,"accessors":accessors,"materials":[material]}
    if raster:
        info["images"] = [{"bufferView":view(raster),"mimeType":"image/png"}]
        info["textures"] = [{"source":0,"sampler":0}]
        info["samplers"] = [{"magFilter":9729,"minFilter":9987,"wrapS":33071,"wrapT":33071}]
        material.update({"alphaMode":"MASK","alphaCutoff":.31,"doubleSided":True})
        material["pbrMetallicRoughness"]["baseColorTexture"] = {"index":0}
    info["buffers"] = [{"byteLength":len(binary)}]
    source = json.dumps(info, separators=(",",":")).encode()
    source += b" "*((-len(source))%4)
    path.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(source)+len(binary)) +
                     struct.pack("<I4s",len(source),b"JSON") + source +
                     struct.pack("<I4s",len(binary),b"BIN\0") + binary)
    print(path.name,len(mesh.xyz)//3,path.stat().st_size)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",type=Path,default=PROPS)
    parser.add_argument("--q2",action="store_true",help="Build the Q2 needle grade and beveled rock")
    args = parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    suffix = "q2" if args.q2 else "q"
    export(args.out/f"pine-canopy-{suffix}.glb", pine(), "pine_needle_cohorts", atlas(args.q2))
    export(args.out/f"rock-{suffix}.glb", rock(args.q2), "jointed_granite")


if __name__ == "__main__":
    main()

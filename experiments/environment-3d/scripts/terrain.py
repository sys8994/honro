"""One terraced granite outcrop and matching river module. Blender coordinates are metres."""

import math
from pathlib import Path
import struct
import zlib

import bpy


TEXTURES = Path(__file__).resolve().parents[1] / "assets" / "textures"
WATER_Z = -0.09
RIVER_SECTIONS = (
    (-4.30, -1.03, 0.98), (-3.60, -1.48, 1.30), (-2.50, -1.78, 1.62),
    (-1.20, -1.90, 1.52), (0.40, -1.69, 1.47), (2.00, -1.58, 1.55),
    (3.80, -1.46, 1.71), (5.50, -1.63, 1.84), (7.50, -1.86, 1.56),
    (10.00, -1.55, 1.45), (13.00, -1.45, 1.81), (17.00, -1.65, 1.53),
    (22.00, -1.75, 1.33),
)

# Cross sections at crests, vertical joints, and angled planes of one outcrop.
# Each row gives Y, crest X, joint X displacement, and toe X displacement.
OUTCROP = (
    (-4.24, -5.49, -.04, .23), (-3.80, -4.80, .15, .22),
    (-3.23, -4.34, .16, .64), (-2.84, -4.07, -.11, .34),
    (-2.33, -4.02, -.18, .43), (-2.14, -4.31, -.13, .22),
    (-1.88, -4.17, .20, .48), (-1.46, -3.92, .20, .38),
    (-1.06, -3.98, -.12, .27), (-.76, -4.12, -.19, .16),
    (-.58, -4.02, -.25, .11), (-.37, -4.00, -.31, .13),
    (-.15, -4.02, -.29, .19), (.08, -4.00, -.31, .12),
    (.31, -4.01, -.26, .17), (.54, -4.00, -.29, .13),
    (.70, -4.07, -.28, .13), (.91, -4.16, -.29, .15),
    (1.17, -4.23, -.09, .44), (1.51, -3.94, .05, .70),
    (1.94, -3.85, .06, .66), (2.44, -4.15, -.14, .43),
    (2.58, -4.45, -.23, .35), (2.92, -4.35, .26, .46),
    (3.32, -4.46, .05, .41), (3.82, -4.75, -.10, .49),
    (4.16, -5.42, .03, .74), (4.31, -5.97, .18, .58),
)
UPPER_CHANNEL = (
    (-9.85, 0.43, .03), (-9.54, .42, .11), (-9.11, .37, .31), (-8.22, .22, .43),
    (-7.34, -.12, .45), (-6.61, -.18, .49), (-5.85, -.12, .52),
    (-5.13, .03, .50), (-4.58, .07, .56), (-4.01, .02, .56),
)
FLANK_PROFILES = (
    (-10.5, .18, .02), (-9.3, .37, -.08), (-8.7, .11, -.26),
    (-7.8, .16, -.13), (-7.1, .73, .26), (-6.4, .48, .06), (-5.5, .21, .03),
)


def _smooth(value):
    value = max(0.0, min(1.0, value))
    return value * value * (3.0 - 2.0 * value)


def _lerp(first, second, amount):
    return first + (second - first) * amount


def _sample(sections, x):
    for left, right in zip(sections, sections[1:]):
        if x <= right[0]:
            t = max(0, (x - left[0]) / (right[0] - left[0]))
            return tuple(_lerp(a, b, t) for a, b in zip(left[1:], right[1:]))
    return sections[-1][1:]


def _grain(x, y, sx, sy, seed):
    """Repeatable, periodic interpolated grain without a noise dependency."""
    x *= sx
    y *= sy
    bx, by = math.floor(x), math.floor(y)
    u, v = _smooth(x - bx), _smooth(y - by)

    def corner(ix, iy):
        value = ((ix % sx) * 374761393 + (iy % sy) * 668265263 + seed * 69069)
        value = ((value ^ (value >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((value ^ (value >> 16)) & 65535) / 65535 - .5

    return _lerp(_lerp(corner(bx, by), corner(bx + 1, by), u),
                 _lerp(corner(bx, by + 1), corner(bx + 1, by + 1), u), v)


def _pigment(kind, u, v):
    if kind == "granite":
        bedding = _grain(u + .04 * math.sin(2*math.pi*v),
                         v + .18 * math.sin(2*math.pi*u), 7, 32, 11)
        clusters = _grain(u, v, 8, 6, 5)
        grit = _grain(u, v, 78, 91, 13)
        tone = 17 * bedding + 29 * clusters + 23 * grit
        oxide = 12 * _grain(u, v, 5, 7, 2)
        return (141 + tone + oxide, 135 + tone, 123 + tone - oxide*.42, 255)
    if kind == "talus":
        soil = _grain(u, v, 9, 9, 23)
        moss = _grain(u + .03, v, 17, 22, 41)
        grit = _grain(u, v, 83, 91, 14)
        tone = 25 * soil + 34 * moss + 31 * grit
        return (101 + tone - moss*9, 100 + tone + moss*8, 77 + tone*.75, 255)
    if kind == "current":
        warp = .024 * math.sin(2*math.pi * (u + v))
        broad = _grain(u, v + warp, 7, 13, 19)
        streak = _grain(u, v + warp, 14, 54, 33)
        glint = max(0, streak - .26) * 35
        tone = 24 * broad + glint
        return (52 + tone*.8, 85 + tone, 84 + tone*1.2, 255)
    if kind == "veil":
        filaments = _grain(u + .015*math.sin(2*math.pi*v), v, 46, 5, 31)
        folds = _grain(u, v, 8, 4, 57)
        tone = 81 * filaments + 52 * folds
        alpha = 241 * _smooth(u/.12) * _smooth((1-u)/.15)
        return (150 + tone*.91, 170 + tone, 164 + tone, alpha)
    stipple = _grain(u, v, 31, 42, 37)
    spread = _grain(u, v, 9, 14, 51)
    edge = (_smooth(u/.19) * _smooth((1-u)/.56)
            * _smooth(v/.15) * _smooth((1-v)/.23))
    alpha = 162 * edge * _smooth((stipple*.7 + spread*.7 + .28)/.54)
    return (188 + stipple*44, 199 + stipple*36, 190 + stipple*28, alpha)


def _image(kind):
    filename = TEXTURES / f"terrain-{kind}.png"
    if filename.name in bpy.data.images:
        return bpy.data.images[filename.name]

    def chunk(name, data):
        return (struct.pack(">I", len(data)) + name + data
                + struct.pack(">I", zlib.crc32(name + data)))

    size = 128
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            channels = _pigment(kind, (x + .5)/size, (y + .5)/size)
            rows.extend(max(0, min(255, round(channel))) for channel in channels)
    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">2I5B", size, size, 8, 6, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))
    filename.parent.mkdir(parents=True, exist_ok=True)
    if not filename.exists() or filename.read_bytes() != png:
        filename.write_bytes(png)
    image = bpy.data.images.load(str(filename), check_existing=True)
    image.pack()
    return image


def _material(name, color, roughness, *, texture=None, specular=.32, alpha=False):
    material = bpy.data.materials.get(name)
    if material is not None:
        return material
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = (*color, 1)
    graph = material.node_tree
    shader = graph.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Specular IOR Level"].default_value = specular
    attribute = graph.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = "Tint"
    if texture:
        image_node = graph.nodes.new("ShaderNodeTexImage")
        image_node.image = _image(texture)
        mix = graph.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        graph.links.new(image_node.outputs["Color"], mix.inputs[6])
        graph.links.new(attribute.outputs["Color"], mix.inputs[7])
        graph.links.new(mix.outputs[2], shader.inputs["Base Color"])
        if alpha:
            graph.links.new(image_node.outputs["Alpha"], shader.inputs["Alpha"])
    else:
        graph.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    return material


def _mesh(name, vertices, faces, material, tints, uv=None, *, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    for color, tint in zip(colors.data, tints):
        color.color = (*tint, 1)
    if uv is not None:
        layer = mesh.uv_layers.new(name="UVMap")
        for loop in mesh.loops:
            layer.data[loop.index].uv = uv[loop.vertex_index]
    for face in mesh.polygons:
        face.use_smooth = smooth
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj


def _grid_faces(rows, columns, *, invert=False, split=None):
    faces = []
    for row in range(rows - 1):
        for column in range(columns - 1):
            a = row * columns + column
            b = a + columns
            corners = (a, a + 1, b + 1, b)
            if invert:
                corners = corners[::-1]
            if split is not None and split(row, column):
                faces.extend((corners[:3], (corners[0], corners[2], corners[3])))
            else:
                faces.append(corners)
    return faces


def _plateau_z(x, y, height):
    center, width = _sample(UPPER_CHANNEL, x)
    cut = _smooth((width + .12 - abs(y - center))/.27)
    head = _smooth((x + 9.92)/.52)
    bed = head * cut * (.19 + .023 * math.sin(x*1.4 + y*5))
    border = .12 * _smooth((abs(y) - 3.64)/.7)
    rough = .018*math.sin(2*x+y) + .011*math.sin(3*y-x)
    return height - bed - border + rough


def _granite_tone(y, z):
    facet = .07 * math.sin(y*5.1 - z*1.4) + .045 * math.sin(y*12.8 + z*3.8)
    wet = .36 * _smooth((1.38-abs(y))/.7)
    shelf = _smooth(z/.65)
    mica = max(0, math.cos(y*5 + z*10) - .37)*.17*shelf
    moss = max(0, math.sin(y*2.7+z*10.4) - .42) * .42
    light = (.53 + .37*shelf + facet + mica) * (1-wet)
    return (light * (1-moss*.32), light * (1+moss*.08), light * (1-moss*.42))


def cliff(height=1.5):
    """Generate walkable shoulders, a cut upper stream bed, and graded toe."""
    if height < .65:
        raise ValueError("The waterfall terrace needs at least 0.65 m of relief")
    granite = _material("Weathered granite", (.53, .48, .41), .90, texture="granite")
    soil = _material("Exposed high ground", (.38, .36, .25), .96, texture="talus")

    top, top_uv, top_color, face, face_uv, face_color = [], [], [], [], [], []
    ledges = (.0, .12, .34, .55, .77, 1.0)
    distance_steps = (0., .08, .19, .34, .51, .64, .76, .85, .93, 1.)
    for y, rim, joint, toe in OUTCROP:
        back = -10.16 + .32*math.sin(y*.64 + .9) + .75*_smooth((abs(y)-3.45)/.9)
        for t in distance_steps:
            x = _lerp(back, rim, t)
            shoulder = (.18*math.sin(x*1.8+.41*y)
                        + .13*math.sin(x*.77))*_smooth((abs(y)-3.6)/.6)
            yy = y + math.sin(t*math.pi)*shoulder
            z = _plateau_z(x, yy, height)
            top.append((x, yy, z))
            top_uv.append((x/2.4, yy/2.4))
            bright = .66 + .14*math.sin(x*.77+yy*.88) + .07*math.sin(x*2.9-yy*1.6)
            exposed = .12*_smooth((t-.75)/.22)
            top_color.append((bright+exposed, bright+exposed*.73, bright+exposed*.27))
        crest_z = _plateau_z(rim, y, height)
        x_offsets = (0, .06, joint, joint*.82 + .07, toe*.76-.04, toe)
        for ring, (down, shift) in enumerate(zip(ledges, x_offsets)):
            band_break = math.sin(y*3.3 + ring*.9)*math.sin(math.pi*down)*.12
            level = max(0, min(1, down + band_break))
            x, z = rim + shift, _lerp(crest_z, -.15, level)
            y_offset = .08*math.sin(y*2.5 + down*3)*math.sin(down*math.pi)
            face.append((x, y+y_offset, z))
            face_uv.append((y/2.4, z/1.45 + .06*y))
            face_color.append(_granite_tone(y, z))

    columns = len(distance_steps)
    rows = len(OUTCROP)
    _mesh("Terrace • meadow and eroded stream bed", top,
          _grid_faces(rows, columns, split=lambda r, c: (r + c) % 3 == 0),
          soil, top_color, top_uv)
    _mesh("Terrace • jointed granite face", face,
          _grid_faces(rows, len(ledges), split=lambda r, c: (r*3 + c) % 5 == 0),
          granite, face_color, face_uv)

    # Taper the rear and flanks into the ground. The upper front shares exact vertices.
    perimeter = (top[:columns] + [top[row*columns+columns-1] for row in range(1, rows)]
                 + top[(rows-1)*columns:(rows-1)*columns+columns-1][::-1]
                 + [top[row*columns] for row in range(rows-2, 0, -1)])
    sides, side_uv, side_color = [], [], []
    first = columns + rows - 2
    last = len(perimeter) + columns - 1
    for index in range(first, last + 1):
        x, y, z = perimeter[index % len(perimeter)]
        side = -1 if y < 0 else 1
        flare, fracture = _sample(FLANK_PROFILES, x + .19*side)
        flank = _smooth((abs(y)-3.2)/1.02)
        span = .31 + flare * flank
        x_toe = x - span * _smooth((-6.9-x)/2.3)
        y_toe = y + side * span * _smooth((abs(y)-3.25)/1.07)
        for ring, t in enumerate(ledges):
            broken_layer = .12 * math.sin(x*2.1+side*.6) * math.sin(t*math.pi)
            local_t = t + broken_layer
            raised = _lerp(z, -.15, local_t)
            px, py = _lerp(x, x_toe, t), _lerp(y, y_toe, t)
            px += .07 * math.sin(x*2.2+y+ring) * math.sin(t*math.pi)
            py += .06 * math.sin(x*3.3+ring*.8) * math.sin(t*math.pi)
            py += flank*side*fracture*math.sin(t*math.pi)*(1.2 if ring == 2 else -.7)
            if index == first or index == last:
                front_index = (rows-1)*len(ledges)+ring if index == first else ring
                px, py, raised = face[front_index]
            sides.append((px, py, raised))
            side_uv.append(((px+py)/2.4, raised/1.45))
            tint = _granite_tone(py+2.9+px*.58, raised)
            wet_toe = .54 + .46 * _smooth((raised+.11)/.67)
            moss = .17 * _smooth(.6 + .6*math.sin(px*2.3-py))
            side_color.append((tint[0]*wet_toe*(1-moss),
                               tint[1]*wet_toe, tint[2]*wet_toe*(1-moss*.48)))
    _mesh("Terrace • rear and flank grade", sides,
          _grid_faces(last-first+1, len(ledges)), granite, side_color, side_uv)

    # Dislodged blocks share the outcrop's dip. Their buried bases anchor the toe.
    blocks = (
        (-3.81, -3.29, .51, .81, .49, -.29),
        (-3.86, -2.91, .33, .41, .26, .32),
        (-3.83, -1.45, .54, .61, .42, -.22),
        (-3.21, 1.36, .67, .72, .37, -.25),
        (-3.73, 2.22, .44, .59, .58, .28),
        (-4.05, 3.53, .67, .81, .34, -.16),
        (-7.33, 4.67, 1.35, 1.01, .52, -.39),
        (-8.71, 4.38, 1.74, .98, .48, .15),
        (-7.00, -4.49, 1.24, .89, .40, -.18),
    )
    _toe_blocks(blocks, granite)
    spring = (
        (-9.41, .69, 1.14, .82, .47, -.38),
        (-9.42, .09, .91, .49, .28, .28),
        (-9.06, 1.01, .64, .64, .17, -.06),
    )
    _toe_blocks(spring, granite, ground=height, name="Terrace • fractured spring head")


def _toe_blocks(blocks, granite, *, ground=0, name="Terrace • detached talus"):
    coords, faces, uv, tints = [], [], [], []
    for index, (x, y, depth, width, rise, angle) in enumerate(blocks):
        base = len(coords)
        profile = ((-.62, -.28), (-.09, -.58), (.57, -.35), (.52, .39), (-.28, .51))
        for layer, (scale, z) in enumerate(((1.08, -.13), (1., rise*.42), (.72, rise))):
            for i, (a, b) in enumerate(profile):
                xx, yy = depth*a*scale, width*b*scale
                px = x + xx*math.cos(angle)-yy*math.sin(angle)-.17*layer*depth
                py = y + xx*math.sin(angle)+yy*math.cos(angle)
                pz = z + ground + rise*.21*math.sin(i*2.8+layer+index)
                coords.append((px, py, pz))
                uv.append(((px+py)/1.8, pz/1.3))
                tints.append(_granite_tone(py, pz - ground + .12))
        for ring in range(2):
            for i in range(5):
                a, b = base+ring*5+i, base+ring*5+(i+1)%5
                faces.append((a, b, b+5, a+5))
        faces.append(tuple(base+10+i for i in range(5)))
    _mesh(name, coords, faces, granite, tints, uv)


def _upper_water_z(x, height):
    return height - .064 - .008 * _smooth((x+9.85)/5.8)


def _flowing_surface(sections, material, name, height=None):
    vertices, colors, uv = [], [], []
    extent = (0, .09, .22, .38, .55, .72, .86, .95, 1.)
    for x, low, high in sections:
        for s in extent:
            overlap = .115 if height is None else .08
            y = _lerp(low-overlap, high+overlap, s)
            on_bank = (1 - min(s, 1-s)*2)**3
            cross_current = .008 * math.sin(x*3.4 + y*6.6) * (1-on_bank)
            z = WATER_Z if height is None else _upper_water_z(x, height)
            vertices.append((x, y, z + cross_current))
            uv.append((x/2.65, y/1.45))
            riffle = .06 * math.sin(x*.92 + s*4)
            c = .86 + riffle
            colors.append((c + .43*on_bank, c + .23*on_bank, c - .09*on_bank))
    return _mesh(name, vertices, _grid_faces(len(sections), len(extent), invert=True),
                 material, colors, uv, smooth=True)


def river(height=1.5):
    """Two water surfaces, a curved fall sheet, and short broken impact and flow traces."""
    water = _material("Current", (.08, .17, .18), .32, texture="current", specular=.35)
    veil = _material("Fall veil", (.38, .55, .54), .46, texture="veil", specular=.25, alpha=True)
    splash = _material("Aerated water", (.40, .57, .54), .49, specular=.22)
    foam = _material("Foam flecks", (.40, .57, .54), .54,
                     texture="foam", specular=.22, alpha=True)
    _flowing_surface(RIVER_SECTIONS, water, "River • plunge pool and lower reach")
    upper_sections = [(x, center-width, center+width) for x, center, width in UPPER_CHANNEL]
    _flowing_surface(upper_sections, water, "River • upper feeder", height)

    rows = (
        (-4.23, height-.073, .59), (-4.04, height-.069, .58),
        (-3.92, height-.099, .57), (-3.83, height-.193, .56),
        (-3.78, height*.70, .53), (-3.74, height*.41, .54),
        (-3.69, height*.174, .58), (-3.59, WATER_Z-.018, .65),
    )
    vertices, tints, uv = [], [], []
    fibres = 19
    for row, (x, z, spread) in enumerate(rows):
        t = row/(len(rows)-1)
        for column in range(fibres):
            u = column/(fibres-1)
            offset = math.sin(u*17.5+t*1.8) + .42*math.cos(u*38.1)
            bulge = .042*offset*math.sin(math.pi*t)
            y = .023 + (2*u-1)*spread + .035*math.sin(t*2.8+u*9)*t
            vertices.append((x + bulge, y, z + .016*offset))
            uv.append((u, (z-WATER_Z)/height))
            lit = .73 + .15*math.sin(u*26.7 + .5) + .12*math.cos(u*9.7)
            aeration = .19*t*t
            tints.append((lit+.56*aeration, lit+aeration, lit+aeration))
    _mesh("River • folded water sheet", vertices, _grid_faces(len(rows), fibres, invert=True),
          veil, tints, uv, smooth=True)
    _flow_traces(splash)
    _impact_foam(foam)


def _impact_foam(material):
    vertices, tints, uv = [], [], []
    for row in range(11):
        v = row/10
        y = -.72 + 1.42*v
        swell = math.sin(math.pi*v)*(.35+.09*math.sin(v*10))
        for col in range(6):
            u = col/5
            x = -3.79 + .14*math.sin(v*5) + u*(.46+swell)
            vertices.append((x, y+.08*u*math.sin(v*7), WATER_Z+.020))
            uv.append((u, v))
            tone = .74 + .14*math.sin(v*5)*math.sin(u*7)
            tints.append((tone*.88, tone, tone*.98))
    _mesh("River • irregular impact foam", vertices, _grid_faces(11, 6),
          material, tints, uv)


def _flow_traces(material):
    verts, faces, tints = [], [], []
    # Short streaks describe forward flow along wakes; two broken arcs mark rebound.
    ribbons = (
        (-3.56, -.48, .47, .025, .09, .43), (-3.52, -.31, .62, .055, -.05, .52),
        (-3.60, -.16, .34, .034, -.15, .57), (-3.54, .08, .49, .044, .08, .58),
        (-3.48, .23, .27, .023, .17, .48), (-3.58, .44, .39, .039, .11, .52),
        (-3.05, -.48, .46, .023, -.18, .38), (-3.03, .43, .42, .018, .17, .39),
        (-2.70, .23, .34, .024, .07, .31), (-2.29, -.35, .74, .016, .05, .25),
        (-1.08, .43, .60, .026, -.12, .25), (-.67, -1.24, .41, .020, -.10, .23),
        (1.11, -.64, .66, .021, .07, .24), (2.20, 1.24, .43, .012, -.04, .29),
        (3.24, .48, .55, .019, .08, .26), (4.11, -.82, .41, .034, .06, .26),
        (5.86, 1.33, .74, .013, -.05, .20), (7.44, -.25, .65, .018, -.12, .25),
    )
    for x, y, length, width, curve, value in ribbons:
        start = len(verts)
        for i in range(6):
            t = i/5
            middle = y + curve*t + curve*.23*math.sin(t*math.pi)
            w = max(.001, (math.sin(math.pi*t)**.66)*width)
            vx = x + t*length
            for vy in (middle-w, middle+w):
                verts.append((vx, vy, WATER_Z+.014+.004*math.sin(t*math.pi)))
                tone = value*(.58 + .42*math.sin(t*math.pi))
                if x > -2.8:
                    tone *= .78
                tints.append((tone*.80, tone, tone*.98))
        faces.extend(tuple(start+i for i in face) for face in _grid_faces(6, 2, invert=True))
    for ax, ay, r, angle0, angle1 in ((-3.44,-.13,.50,-1.22,-.31),
                                    (-3.39,.11,.68,.24,1.08), (-3.34,-.09,.80,-.37,.31)):
        start = len(verts)
        for i in range(12):
            t = i/11
            angle = _lerp(angle0, angle1, t)
            dx, dy = math.cos(angle)*r*.67, math.sin(angle)*r
            width = (.018 + .017*math.sin(t*18.6)**2)*math.sin(math.pi*t)**.7
            for amount in (1-width/r, 1+width/r):
                verts.append((ax + dx*amount, ay + dy*amount, WATER_Z+.028))
                tone = (.19 + .15*math.sin(math.pi*t)) * (1.09-r*.31)
                tints.append((tone*.82, tone, tone*.98))
        faces.extend(tuple(start+i for i in face) for face in _grid_faces(12, 2))
    _mesh("River • mottled foam and wakes", verts, faces, material, tints)

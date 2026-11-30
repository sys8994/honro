"""Sculpted Korean red pine and jointed granite, authored in metres (Z up)."""

from math import atan2, cos, floor, sin, tau
from pathlib import Path
from random import Random
from struct import pack
from tempfile import TemporaryDirectory
from zlib import compress, crc32

import bpy
from mathutils import Vector


class Surface:
    """Collect face UVs alongside geometry to keep materials editable in Blender."""

    def __init__(self):
        self.vertices = []
        self.faces = []
        self.uvs = []
        self.materials = []

    def vertex(self, point):
        self.vertices.append(tuple(point))
        return len(self.vertices) - 1

    def face(self, indices, uvs, material=0):
        self.faces.append(indices)
        self.uvs.append(uvs)
        self.materials.append(material)

    def object(self, name, materials, smooth=False):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        uv_map = mesh.uv_layers.new(name="Surface")
        for material in materials:
            mesh.materials.append(material)
        for polygon, uvs, material in zip(mesh.polygons, self.uvs, self.materials):
            polygon.use_smooth = smooth
            polygon.material_index = material
            for loop, uv in zip(polygon.loop_indices, uvs):
                uv_map.data[loop].uv = uv
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def _noise(seed, width, height):
    """Tileable, C1 interpolated noise with independent directional scales."""
    rng = Random(seed)
    grid = [[rng.random() for _ in range(width)] for _ in range(height)]

    def sample(u, v):
        x, y = u * width, v * height
        i, j = floor(x), floor(y)
        a, b = x - i, y - j
        a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
        row, next_row = grid[j % height], grid[(j + 1) % height]
        left, right = i % width, (i + 1) % width
        low = row[left] * (1 - a) + row[right] * a
        high = next_row[left] * (1 - a) + next_row[right] * a
        return low * (1 - b) + high * b

    return sample


def _packed_texture(name, sampler, size=256):
    existing = bpy.data.images.get(name)
    if existing:
        return existing

    def chunk(code, data):
        return pack(">I", len(data)) + code + data + pack(">I", crc32(code + data))

    pixels = bytearray()
    for y in range(size):
        pixels.append(0)  # PNG filter type "None"
        for x in range(size):
            pixels.extend(
                min(255, max(0, round(channel)))
                for channel in sampler(x / size, y / size)
            )
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", compress(pixels, 9)) + chunk(b"IEND", b"")
    with TemporaryDirectory(prefix="honro-nature-") as folder:
        path = Path(folder) / f"{name}.png"
        path.write_bytes(png)
        image = bpy.data.images.load(str(path))
        image.name = name
        image.pack()
        image.filepath = f"//textures/{name}.png"
    return image


def _material(name, color, sampler):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .94
    shader.inputs["Specular IOR Level"].default_value = .24
    image = mat.node_tree.nodes.new("ShaderNodeTexImage")
    image.image = _packed_texture(name, sampler)
    mat.node_tree.links.new(image.outputs["Color"], shader.inputs["Base Color"])
    return mat


def _bark():
    warp = _noise(194, 4, 3)
    plates = _noise(32, 17, 7)
    fissures = _noise(998, 31, 6)
    grain = _noise(82, 91, 79)

    def sample(u, v):
        shifted = u + (warp(u, v) - .5) * .09
        plate = plates(shifted, v)
        ridge = max(0, (fissures(shifted, v) - .67) * 3)
        tone = 22 * (plate - .35) - 36 * ridge + 13 * (grain(u, v) - .5)
        return (78 + tone + 9 * plate, 61 + tone, 47 + .89 * tone)

    return _material("weathered-red-pine-bark", (.09, .052, .031), sample)


def _needles():
    warp = _noise(77, 6, 5)
    cohort = _noise(117, 12, 10)
    fine = _noise(494, 72, 92)
    streak = _noise(82, 15, 84)

    def sample(u, v):
        lay = warp(u, v) - .5
        flank = cohort(u + .10 * lay, v)
        needle = max(0, streak(u, v + .43 * u + .027 * lay) - .38)
        tone = 36 * (flank - .5) + (34 + 22 * flank) * needle + 11 * (fine(u, v) - .5)
        return (56 + .97 * tone, 73 + tone, 62 + .86 * tone)

    return _material("pine-needle-mat", (.038, .054, .041), sample)


def _granite(name, lichen=False):
    patches = _noise(441, 5, 5)
    minerals = _noise(702, 20, 21)
    fine = _noise(37, 72, 93)
    glints = _noise(109, 119, 123)
    wet_streaks = _noise(722, 12, 5)

    def sample(u, v):
        mineral = minerals(u + .49 * v, v)
        relief = 30 * (mineral - .5) + 20 * (fine(u, v) - .5)
        tone = relief + 18 * (patches(u, v) - .5) + 13 * (wet_streaks(u, v) - .5)
        tone += 27 * max(0, (glints(u, v) - .66) * 2.9)
        coverage = max(0, min(.91, (patches(u, v) - .39) * 2.9 + .78 * (mineral - .5)))
        coverage *= 1 if lichen else .10
        return (104 + tone - 18 * coverage, 108 + .96 * tone - 9 * coverage, 103 + .97 * tone - 35 * coverage)

    return _material(name, (.15, .16, .13), sample)


def _tapered_bough(surface, joints, seed, sides=10):
    """Sweep irregular elliptical rings perpendicular to the curved bough."""
    rng = Random(seed)
    centers = [Vector(p) for p, _ in joints]
    axis = (centers[-1] - centers[0]).normalized()
    anchor = Vector((0, 0, 1)) if abs(axis.z) < .74 else Vector((1, 0, 0))
    ribs = [rng.uniform(.89, 1.12) for _ in range(sides)]
    rings = []
    distances = [0.]
    for ordinal, ((_, radius), center) in enumerate(zip(joints, centers)):
        before = centers[max(0, ordinal - 1)]
        tangent = (centers[min(ordinal + 1, len(centers) - 1)] - before).normalized()
        normal = tangent.cross(anchor).normalized()
        binormal = tangent.cross(normal)
        if ordinal:
            distances.append(distances[-1] + (center - before).length)
        ring = []
        for i in range(sides):
            angle = tau * i / sides + .09 * sin(ordinal * .69 + seed)
            point = center + radius * ribs[i] * (cos(angle) * normal + .92 * sin(angle) * binormal)
            # The root rosette is cut at the terrain datum rather than floating above it.
            point.z = max(-.018, point.z)
            ring.append(surface.vertex(point))
        rings.append(ring)
    for index, (lower, upper) in enumerate(zip(rings, rings[1:])):
        v1, v2 = distances[index] * .72, distances[index + 1] * .72
        for i in range(sides):
            after = (i + 1) % sides
            u1, u2 = i / sides, (i + 1) / sides
            surface.face((lower[i], lower[after], upper[after], upper[i]), ((u1, v1), (u2, v1), (u2, v2), (u1, v2)))
    surface.face(tuple(reversed(rings[0])), [(i / sides, 0) for i in range(sides)])
    surface.face(tuple(rings[-1]), [(i / sides, 1) for i in range(sides)])


def _needle_fan(surface, center, bearing, length, width, rise, seed, segments=16, compact=False):
    """Build a narrow, sloping cluster along the axis of a new shoot."""
    rng = Random(seed)
    cu, su = cos(bearing), sin(bearing)
    uv_center = (rng.random(), rng.random())
    uv_by_vertex = {}

    def point(x, y, z):
        index = surface.vertex(
            (center[0] + x * cu - y * su, center[1] + x * su + y * cu, center[2] + z + .14 * x)
        )
        uv_by_vertex[index] = (uv_center[0] + 1.6 * x + .38 * y, uv_center[1] + 1.5 * y)
        return index

    def face(indices):
        surface.face(indices, [uv_by_vertex[i] for i in indices])

    upper = point(-.18 * length, 0, rise)
    underside = point(-.18 * length, 0, -rise * .46)
    crown = []
    edge = []
    phase = rng.uniform(0, tau)
    for i in range(segments):
        angle = tau * i / segments
        tooth = rng.uniform(.94, 1.06)
        swell = 1 + .12 * cos(3 * angle + phase) + .08 * cos(5 * angle - phase)
        x = cos(angle) * length * tooth * swell
        y = sin(angle) * width * tooth * swell
        z = rise * rng.uniform(-.17, .16)
        edge.append(point(x, y, z))
        crown_z = z + rise * rng.uniform(.62, .87)
        if not compact:
            crown.append(point(x * .64 - .05 * length, y * .66, crown_z))
    if compact:
        for i in range(segments):
            following = (i + 1) % segments
            face((upper, edge[i], edge[following]))
            face((underside, edge[following], edge[i]))
        return
    for i in range(segments):
        following = (i + 1) % segments
        face((upper, crown[i], crown[following]))
        face((crown[i], edge[i], edge[following]))
        face((crown[i], edge[following], crown[following]))
        face((underside, edge[following], edge[i]))

    # Thin paired needles break up the rim without creating large spikes.
    for i in range(7):
        angle = rng.uniform(-1.9, 1.9)
        dx, dy = cos(angle), sin(angle)
        x, y = dx * length, dy * width
        root_x, root_y = .79 * x, .79 * y
        a = point(root_x - dy * .009, root_y + dx * .009, .18 * rise)
        b = point(root_x + dy * .008, root_y - dx * .008, .20 * rise)
        tip = point(x + dx * .045, y + dy * .036, rise * rng.uniform(.14, .43))
        face((a, b, tip))


# Each row contains the major branch's load path, then exposed terminal fans.
# The older downhill limbs sag before turning upwards to light. The summit
# follows the leaning leader, so the tiers do not repeat around a vertical axis.
_BOUGHS = (
    (
        (((-.28, .22, 1.80), .138), ((-.71, .49, 2.01), .11), ((-1.13, .77, 1.99), .081), ((-1.59, 1.00, 2.21), .043), ((-1.91, 1.18, 2.57), .018)),
        ((-1.89, 1.17, 2.59, .83, .49, .24), (-1.24, 1.49, 2.55, .61, .47, .21), (-1.51, .43, 2.73, .62, .42, .26), (-.78, 1.42, 2.37, .54, .38, .14)),
    ),
    (
        (((-.13, .25, 2.53), .12), ((.36, -.19, 2.38), .089), ((.76, -.48, 2.49), .061), ((1.25, -.89, 2.75), .038), ((1.60, -1.02, 3.11), .017)),
        ((1.60, -1.01, 3.14, .87, .51, .25), (1.39, -.52, 3.15, .64, .51, .25), (.90, -1.42, 3.06, .69, .40, .24), (.56, -.94, 2.95, .53, .39, .21)),
    ),
    (
        (((-.08, .24, 2.82), .107), ((.03, .65, 2.75), .07), ((.25, 1.04, 2.79), .048), ((.62, 1.36, 3.03), .027)),
        ((.62, 1.41, 3.06, .75, .46, .24), (.99, 1.14, 3.24, .59, .44, .21), (.06, 1.64, 3.05, .61, .39, .19), (.25, .94, 3.35, .53, .47, .19)),
    ),
    (
        (((.14, .19, 3.08), .101), ((-.36, -.28, 3.27), .073), ((-.79, -.69, 3.34), .049), ((-1.15, -.99, 3.70), .023)),
        ((-1.19, -1.01, 3.73, .72, .52, .23), (-.65, -1.35, 3.80, .63, .46, .19), (-1.19, -.42, 3.72, .61, .47, .19), (-.44, -.75, 3.69, .53, .45, .20)),
    ),
    (
        (((.31, .04, 3.52), .079), ((.10, .18, 3.82), .047), ((-.50, .50, 4.01), .027), ((-.75, .79, 4.21), .013)),
        ((-.77, .80, 4.23, .69, .51, .24), (-.84, .31, 4.26, .51, .41, .23), (-.29, .81, 4.31, .50, .45, .18)),
    ),
    (
        (((.46, -.12, 4.05), .068), ((.79, -.26, 4.28), .045), ((1.02, -.37, 4.51), .016)),
        ((1.01, -.37, 4.55, .64, .47, .23), (.66, -.76, 4.60, .52, .44, .25), (.69, .06, 4.76, .54, .38, .24), (.32, -.19, 4.88, .58, .46, .26)),
    ),
    (
        (((-.27, .17, 1.47), .086), ((-.02, .39, 1.66), .049), ((.35, .67, 1.77), .028),
         ((.54, .81, 1.99), .012)),
        ((.54, .81, 2.03, .49, .34, .18), (.45, 1.09, 2.15, .40, .30, .13),
         ((.02, .71, 2.12, .42, .27, .13))),
    ),
)


def pine(compact=False):
    """Return a rooted pine with one timber mesh and one needle mesh."""
    wood, needles = Surface(), Surface()
    _tapered_bough(
        wood,
        [
            ((0, 0, -.016), .285), ((-.035, .013, .23), .238),
            ((-.14, .07, .69), .208), ((-.27, .14, 1.32), .173),
            ((-.28, .22, 1.82), .159), ((-.20, .26, 2.29), .143),
            ((-.06, .24, 2.86), .125), ((.18, .17, 3.19), .105),
            ((.33, .015, 3.58), .082), ((.46, -.12, 4.05), .064),
            ((.48, -.15, 4.42), .048), ((.34, -.17, 4.78), .013),
        ],
        58,
        12 if compact else 15,
    )
    roots = ((.52, .19, .103), (-.44, .43, .098), (.04, -.51, .112), (.34, .45, .086), (-.40, -.25, .083))
    for i, (x, y, radius) in enumerate(roots):
        route = [
            ((-.02, 0, .18), radius),
            ((x * .49, y * .48, .051), radius * .74),
            ((x * .78, y * .76, -.006), radius * .49),
            ((x, y, -.018), .030),
        ]
        _tapered_bough(wood, route, 16 + i, 6 if compact else 8)
    for branch_index, (branch, fans) in enumerate(_BOUGHS):
        _tapered_bough(wood, branch, 24 + branch_index, 8 if compact else 10)
        for fan_index, fan in enumerate(fans):
            x, y, z, length, width, rise = fan
            attachment = branch[-2][0] if fan_index < 2 else branch[len(branch) // 2][0]
            heading = atan2(y - attachment[1], x - attachment[0])
            center = (x, y, z)
            mid = Vector(attachment).lerp(Vector(center), .63)
            mid.z -= .11
            _tapered_bough(wood, [(attachment, .038 - .004 * fan_index), (mid, .021), (center, .009)], 300 + 6 * branch_index + fan_index, 5 if compact else 6)
            seed = 831 + 7 * branch_index + fan_index
            _needle_fan(needles, center, heading, length * .72, width * .88, rise * .66, seed, 10 if compact else 16, compact)
            shoots = (
                (-.58, .13, .43, -.22, .32), (-.19, -.53, .54, -.66, .21),
                (.29, .49, .58, .65, .16), (.52, -.14, .55, -.32, .47),
                (.05, .15, .41, .38, .68), (-.30, .44, .47, .54, .37),
            )
            for ordinal, (along, normal, size, turn, layer) in enumerate(shoots):
                if compact and ordinal in (4, 5):
                    continue
                xx = x + length * along * cos(heading) - width * normal * sin(heading)
                yy = y + length * along * sin(heading) + width * normal * cos(heading)
                _needle_fan(
                    needles, (xx, yy, z + rise * layer), heading + turn,
                    length * size, width * size * .83, rise * .36,
                    seed + 300 * (ordinal + 1), 7 if compact else 10, compact,
                )
    return (
        wood.object("Korean red pine — trunk, roots and branches", [_bark()], smooth=True),
        needles.object("Korean red pine — needle cohorts", [_needles()], smooth=True),
    )


def _stone_piece(name, profiles, dressed_corners, lichen_faces, materials):
    """Build the main joint faces and cut irregular chips at exposed corners."""
    surface = Surface()
    rings = []
    sides = []
    for index, profile in enumerate(profiles):
        points = [Vector(point) for point in profile]
        ring = []
        sides = []
        for corner, point in enumerate(points):
            if corner in dressed_corners:
                # Faces weather at different rates across a joint. Chips stay
                # widest at the shoulder and nearly vanish where earth covers them.
                reach = dressed_corners[corner][index]
                back = point.lerp(points[corner - 1], reach * .75)
                across = point.lerp(points[(corner + 1) % len(points)], reach)
                ring.extend((surface.vertex(back), surface.vertex(across)))
                sides.extend(((corner, True), (corner, False)))
            else:
                ring.append(surface.vertex(point))
                sides.append((corner, False))
        rings.append(ring)

    def face(indices, lichen=0):
        points = [Vector(surface.vertices[i]) for i in indices]
        normal = (points[1] - points[0]).cross(points[-1] - points[0]).normalized()
        axis = Vector((.91, -.41, .16))
        v = normal.cross(axis).normalized()
        u = v.cross(normal).normalized()
        surface.face(indices, [(p.dot(u) * 1.03 + .31, p.dot(v) * 1.03 + .7) for p in points], lichen)

    count = len(rings[0])
    face(tuple(reversed(rings[0])))
    for tier, (lower, upper) in enumerate(zip(rings, rings[1:])):
        for index, (corner, chip) in enumerate(sides):
            following = (index + 1) % count
            a, b, c, d = lower[index], lower[following], upper[following], upper[index]
            ledge = (tier, corner) in lichen_faces and not chip
            if not chip and (tier + corner) % 4 == 1:
                face((a, b, d), ledge)
                face((b, c, d), ledge)
            else:
                face((a, b, c, d), ledge)
    crown = [Vector(surface.vertices[p]) for p in rings[-1]]
    crest = (sum(crown, Vector()) / count) + Vector((.11, -.16, .14))
    ridge = surface.vertex(crest)
    for i, (corner, chip) in enumerate(sides):
        face((rings[-1][i], rings[-1][(i + 1) % count], ridge), (2, corner) in lichen_faces and not chip)
    return surface.object(name, materials)


def rock():
    """A tall granite block with two attached fracture fragments."""
    materials = (_granite("granite-feldspar"), _granite("lichen-bearing-granite", lichen=True))
    main = _stone_piece(
        "Granite — exposed upper mass",
        [
            [(-.89, -.41, -.05), (-.60, -.72, -.05), (.31, -.70, -.05), (.85, -.34, -.04),
             (.62, .41, -.04), (.16, .72, -.05), (-.64, .53, -.05)],
            [(-1.04, -.55, .32), (-.69, -.85, .83), (.33, -.82, .64), (1.05, -.41, .50),
             (.91, .27, .50), (.18, .73, .33), (-.76, .58, .39)],
            [(-.72, -.42, .96), (-.58, -.57, 1.25), (.39, -.72, 1.62), (.71, -.45, 1.43),
             (.58, .07, 1.24), (.21, .58, .80), (-.49, .44, .87)],
        ],
        {1: (.13, .20, .32), 2: (.10, .14, .21), 3: (.07, .22, .18), 4: (.11, .15, .24), 6: (.12, .17, .06)},
        {(0, 4), (0, 5), (1, 6), (2, 3), (2, 4), (2, 5), (2, 6)},
        materials,
    )
    flank = _stone_piece(
        "Granite — fractured front slab",
        [
            [(-1.16, .33, -.03), (-1.00, .03, -.03), (-.43, .11, -.04), (-.12, .46, -.03),
             (-.43, 1.01, -.02), (-.95, .87, -.03)],
            [(-1.29, .35, .35), (-1.16, -.12, .36), (-.54, .10, .54), (-.13, .53, .29),
             (-.36, 1.05, .22), (-1.06, .93, .33)],
            [(-1.15, .37, .65), (-1.05, .08, .75), (-.57, .14, .88), (-.36, .38, .71),
             (-.54, .78, .61), (-.98, .80, .53)],
        ],
        {0: (.06, .21, .24), 3: (.19, .05, .26), 4: (.14, .18, .11)},
        {(0, 1), (0, 4), (1, 5), (2, 1), (2, 2)},
        materials,
    )
    toe = _stone_piece(
        "Granite — weathered toe chip",
        [
            [(.04, .50, -.02), (.27, .34, -.02), (.66, .36, -.03), (1.07, .66, -.02),
             (.75, 1.07, -.03), (.20, 1.00, -.03)],
            [(.01, .55, .13), (.24, .31, .22), (.72, .35, .27), (1.15, .64, .18),
             (.81, 1.07, .13), (.16, 1.02, .12)],
            [(.14, .55, .29), (.35, .36, .45), (.71, .44, .42), (.94, .64, .34),
             (.62, .92, .27), (.28, .90, .21)],
        ],
        {1: (.08, .12, .25), 3: (.20, .26, .13), 4: (.21, .11, .20)},
        {(0, 0), (1, 0), (1, 5), (2, 0), (2, 1)},
        materials,
    )
    return main, flank, toe

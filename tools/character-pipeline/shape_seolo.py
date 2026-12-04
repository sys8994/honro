"""Refit Seolo from the Blender 4.3.2 import of the approved baseline GLB.

blender --background --python-exit-code 1 --python shape_seolo.py -- \
    baseline-import.blend shape.blend

The editable mesh islands retain the source topology, skin groups and actions.
The socket coordinates and sculpt parameters are in Blender meters.
"""

import argparse
from collections import defaultdict
import json
from math import cos, exp, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector, geometry
from mathutils.bvhtree import BVHTree


# The connected islands are identified by their first imported vertex. Coincident
# seam points are used only for classification. They are kept in each new mesh.
PARTS = {
    "Face and throat": (0,),
    "Hands": (549, 1757),
    "Eyes": (2472, 2544),
    "Jacket": (2616,),
    "Inner neckline": (2962, 3014, 3089),
    "Jacket cuff facings": (3139, 3173),
    "Waist sash": (3207, 3354, 3516),
    "Underskirt": (3682,),
    "Right robe panel": (4096,),
    "Left robe panel": (4511,),
    "Back robe panel": (4930,),
    "Sash ties and charm": (5317, 5412, 5507),
    "Linen sleeves": (5602, 7776),
    "Forearm wraps": (5866, 6134, 8041, 8308),
    "Trousers": (6286, 8460),
    "Boots": (6684, 7085, 7201, 7316, 7556, 7684, 7730, 8856, 9257,
              9374, 9489, 9729, 9854, 9900),
    "Quiver harness": (9946, 10036, 12895),
    "SeoloQuiver": (10126, 10358, 10590, 10822, 10854, 10868, 10880, 10894,
                    10906, 10920, 10932, 10946, 10958, 10972, 10984,
                    10998, 11010, 11024),
    "SeoloBow": (11036, 11149, 11215, 11328, 11394),
    "SeoloBowString": (11203, 11382),
    "SeoloArrow": (11430, 11444, 12935),
    "Crown and nape": (11456,),
    "Asymmetric forelock": (12425, 12519),
    "Hair tie and knot": (12613, 12707, 12801),
}

BOW_SOCKETS = {
    "SeoloBowGrip": ("Bow", (0, 0, 0)),
    "SeoloBowForward": ("Bow", (0, -.10, 0)),
    "SeoloBowUp": ("Bow", (0, .0869, .5352)),
    "SeoloBowDown": ("Bow", (0, .0869, -.5352)),
    "SeoloBowShelf": ("Bow", (.016, 0, .032)),
    "SeoloArrowNock": ("Arrow", (0, 0, 0)),
    "SeoloArrowTip": ("Arrow", (0, -.696, 0)),
    "SeoloStringNock": ("Nock", (0, 0, 0)),
    "SeoloGripContact": ("hand_l", (.46759656, -.25572109, 1.04292393)),
    "SeoloDrawContact": ("index_02_r", (-.48954561, -.26033548, 1.05045915)),
    "SeoloQuiverSocket": ("spine_03", (-.140, .139, 1.396)),
    "SeoloCharmSocket": ("pelvis", (-.044, -.106, 1.056)),
}

EQUIPMENT_REGIONS = {
    "SeoloBow": {
        "wood limbs": (11036, 11215),
        "limb inlay and tips": (11149, 11328),
        "leather grip": (11394,),
    },
    "SeoloBowString": {"string": (11203, 11382)},
    "SeoloQuiver": {
        "quiver leather": (10126, 10822),
        "quiver bindings": (10358, 10590),
        "quiver shafts": (10854, 10880, 10906, 10932, 10958, 10984, 11010),
        "quiver fletching": (10868, 10894, 10920, 10946, 10972, 10998, 11024),
    },
    "SeoloArrow": {"shaft": (11430,), "fletching": (11444,), "arrowhead": (12935,)},
}

# Tunic and trouser parameters use the inherited bind joints as the anchor.
HEIGHT = 1.72
WAIST_EASE = .008
THORAX_DEPTH = .010
SHOULDER_EASE = .008
PANELS = (3682, 4096, 4511, 4930)
HEM_LENGTH = {3682: -.046, 4096: -.028, 4511: .032, 4930: -.041}
PANEL_CLEARANCE = {3682: .037, 4096: .061, 4511: .061, 4930: .041}
ROBE_HIP_EASE = .044
ROBE_THIGH_EASE = .037
CUFF_EASE = .012
TROUSER_EASE = .014

INK_GREEN = (.269, .292, .234)
GREEN_HEM = (.246, .264, .211)
INNER_LINEN = (.683, .636, .540)
DARK_LINEN = (.628, .580, .494)
HAIR = (.124, .119, .114)
HAIR_LIGHT = (.192, .173, .154)
SKULL_CENTER = Vector((0, -.033, 1.617))
SCALP_CLEARANCE = .0035
# Interior crown opening in the imported cap. The lower hairline is a separate boundary.
CROWN_OPENING = range(11472, 11455, -1)

BODY_COLLECTION = "Seolo • tailoring"
HAIR_COLLECTION = "Seolo • hair"
GEAR_COLLECTION = "Seolo • equipment"


def clamp(x):
    return min(1.0, max(0.0, x))


def smooth(low, high, x):
    t = clamp((x - low) / (high - low))
    return t * t * (3 - 2 * t)


def mound(x, center, radius):
    return exp(-((x - center) / radius) ** 2)


def color_mix(first, second, amount):
    return tuple(a + amount * (b - a) for a, b in zip(first, second))


def split_components(mesh):
    """Group faces across glTF vertex splits while preserving the original islands."""
    parent = list(range(len(mesh.vertices)))

    def find(idx):
        while idx != parent[idx]:
            parent[idx] = parent[parent[idx]]
            idx = parent[idx]
        return idx

    def join(left, right):
        a, b = sorted((find(left), find(right)))
        parent[b] = a

    coincident = {}
    for vertex in mesh.vertices:
        point = tuple(round(value, 5) for value in vertex.co)
        join(vertex.index, coincident.setdefault(point, vertex.index))
    for polygon in mesh.polygons:
        for vertex in polygon.vertices[1:]:
            join(polygon.vertices[0], vertex)

    components = defaultdict(list)
    for polygon in mesh.polygons:
        components[find(polygon.vertices[0])].append(polygon)
    return components


def normalize_weights(weights):
    weights = sorted(
        ((name, value) for name, value in weights.items() if value > .0001),
        key=lambda item: item[1], reverse=True,
    )[:4]
    total = sum(weight for _, weight in weights)
    return {name: weight / total for name, weight in weights}


def source_weights(source, vertex):
    return {source.vertex_groups[g.group].name: g.weight for g in vertex.groups}


def directions(co, rig):
    side = "l" if co.x > 0 else "r"
    elbow = rig.data.bones[f"lowerarm_{side}"]
    along = (elbow.tail_local - elbow.head_local).normalized()
    delta = co - elbow.head_local
    t = along.dot(delta)
    return side, t, delta - along * t


def shape_point(island, co, rig, height_delta):
    x, y, z = co
    a = abs(x)
    side = 1 if x > 0 else -1
    if island == 0:
        # Face planes share the skin's existing topology and scalp seam.
        cheek = mound(z, 1.582, .043) * mound(a, .060, .024)
        jaw_angle = mound(z, 1.516, .031) * smooth(.030, .071, a)
        under_jaw = mound(z, 1.505, .023) * mound(a, .040, .026)
        front = 1 - smooth(-.100, -.019, y)
        x += side * (-.0035 * cheek - .0035 * jaw_angle + .003 * under_jaw)
        y += front * (.0033 * cheek + .003 * mound(z, 1.558, .021)
                      * mound(a, .013, .026))
        y -= front * .0025 * mound(z, 1.531, .012) * mound(a, .017, .014)
        # More even neck into the collar without thinning the face from the front.
        x += side * .0045 * mound(z, 1.472, .042) * mound(a, .042, .026)
        y += .0040 * mound(z, 1.483, .041) * (1 - smooth(-.083, -.036, y))
        z += (height_delta * smooth(1.62, 1.715, z)
              + .0055 * mound(z, 1.493, .022) * front * (1 - smooth(.018, .058, a)))
    elif island == 2616:
        waist = mound(z, 1.082, .086) * smooth(.057, .131, a)
        shoulder = mound(z, 1.365, .060) * mound(a, .200, .072)
        thorax = mound(z, 1.280, .130) * (1 - smooth(.18, .34, a))
        x += side * (WAIST_EASE * waist + SHOULDER_EASE * shoulder)
        y += THORAX_DEPTH * thorax * (-1 if y < -.012 else 1)
        # Exterior sleeve widens from the deltoid to its flattened facing.
        if a > .20:
            _, t, radial = directions(co, rig)
            extra = CUFF_EASE * smooth(.20, .31, a) * (1 - smooth(.03, .10, t))
            point = Vector((x, y, z)) + radial.normalized() * extra
            return point
    elif island in {3139, 3173}:
        _, _, radial = directions(co, rig)
        return co + radial.normalized() * CUFF_EASE
    elif island in {5602, 7776}:
        _, t, radial = directions(co, rig)
        # Keep the lining under the outer cuff where they overlap and let the
        # exposed linen roll out before it meets the hard forearm wrap.
        extra = -.023 * (1 - smooth(.018, .056, t)) + .004 * mound(t, .070, .031)
        return co + radial.normalized() * extra
    elif island in {3207, 3354, 3516, 5317, 5412, 5507}:
        x += side * WAIST_EASE * smooth(.056, .127, a) * smooth(.82, 1.04, z)
    elif island in PANELS:
        fall = smooth(1.030, .515, z)
        free = smooth(1.041, .873, z)
        hip = mound(z, .926, .087) * smooth(.069, .166, a)
        flank = mound(z, .75, .154) * smooth(.085, .180, a)
        # Panel-specific length, common overlap space. Carry width out of waist.
        z += HEM_LENGTH[island] * fall
        x += side * (WAIST_EASE * smooth(.054, .126, a) * (1 - .75 * fall)
                     + ROBE_HIP_EASE * hip + ROBE_THIGH_EASE * flank)
        front = 1 - smooth(-.045, .020, y)
        rear = smooth(.035, .102, y)
        if island == 3682:
            x *= 1 - .12 * free * front - .08 * flank
            # Give the lining clear space from the trouser legs at the overlap.
            y += .010 * front * free * smooth(.080, .175, a)
            # The flanks turn back under the outer skirt near its free hem.
            y += .043 * front * smooth(.053, .145, a) * smooth(.657, .458, z)
        y += PANEL_CLEARANCE[island] * ((.70 * rear) - front) * free
        if island == 4096:
            x -= .012 * fall
        if island == 4511:
            x += .013 * fall
    elif island in {6286, 8460}:
        # Room belongs in the knees/thighs; gather it into the existing gaiters.
        centre = rig.data.bones["calf_l" if x > 0 else "calf_r"].head_local
        full = mound(z, .552, .162) * smooth(.312, .402, z)
        waist = mound(z, .943, .069)
        x += (TROUSER_EASE * full - .039 * waist) * clamp(abs(x - centre.x) / .076) * (
            1 if x > centre.x else -1
        )
        y += (TROUSER_EASE * full - .018 * waist) * (y - centre.y) / .11
    elif island in {9946, 10036, 12895}:
        thorax = mound(z, 1.280, .130) * (1 - smooth(.18, .34, a))
        y += .013 * thorax * (-1 if y < -.012 else 1)
    elif island == 11456:
        # Sweep the larger mass toward the rear tie and leave one ear visible.
        sweep = smooth(1.594, 1.748, z)
        x -= .008 * sweep * (1 - smooth(.038, .078, a))
        y += .010 * sweep * smooth(-.060, .070, y)
        z -= .005 * sweep * mound(a, .063, .026)
    elif island in {12425, 12519}:
        fall = 1 - smooth(1.600, 1.718, z)
        x += (-.005 if island == 12425 else .006) * fall
        z -= (.016 if island == 12425 else .004) * fall
        y += (.006 if island == 12425 else .011) * fall
    elif island in {12613, 12707, 12801}:
        knots = {
            12613: ((-.012, .048, 1.721), (.008, .011, .010), 1.02),
            12707: ((-.018, .052, 1.713), (.005, .020, .018), 1.18),
            12801: ((.006, .054, 1.704), (-.002, .010, .008), 1.03),
        }
        center, offset, volume = knots[island]
        return Vector(center) + (co - Vector(center)) * volume + Vector(offset)
    return Vector((x, y, z))


def tailor_weights(island, co, rig, original):
    if island in PANELS:
        x, y, z = co
        hip = smooth(1.011, .689, z) * .91
        lumbar = smooth(.950, 1.047, z) * .36
        left = smooth(-.034, .036, x)
        # The back overlapping panel should hang from the opposite side too,
        # rather than crossing in front of one thigh when the feet separate.
        return {
            "spine_01": lumbar,
            "pelvis": 1 - hip - lumbar,
            "thigh_l": hip * left,
            "thigh_r": hip * (1 - left),
        }
    if island in {5602, 7776}:
        side, t, _ = directions(co, rig)
        forearm = smooth(-.033, .094, t)
        return {f"lowerarm_{side}": forearm, f"upperarm_{side}": 1 - forearm}
    if island in {6286, 8460}:
        overlap = smooth(.677, .933, co.z)
        fitted = tailor_weights(3682, co, rig, {})
        return {name: original.get(name, 0) * (1 - overlap) + fitted.get(name, 0) * overlap
                for name in original.keys() | fitted.keys()}
    return original


def tailor_color(island, co, rgb):
    x, y, z = co
    if island in {2472, 2544}:
        center = .0312 if x > 0 else -.0312
        radial = ((x - center) ** 2 + (z - 1.6075) ** 2) ** .5
        iris = (1 - smooth(.0045, .0075, radial)) * (1 - smooth(-.134, -.125, y))
        return color_mix((.586, .507, .427), (.126, .110, .093), iris)
    if island in {2616, 3139, 3173, 4096, 4511, 4930}:
        green = INK_GREEN
        if island in {3139, 3173}:
            green = GREEN_HEM
        if island in PANELS:
            # The existing edge faces are the inside of the heavier outer cloth.
            reverse = rgb[0] > .45
            green = color_mix(GREEN_HEM, INK_GREEN, smooth(.47, .98, z))
            if reverse:
                green = color_mix(green, DARK_LINEN, .26)
        return green
    if island in {2962, 3014, 3089, 3682, 5602, 7776}:
        return INNER_LINEN if island in {2962, 5602, 7776} else DARK_LINEN
    if island in {11456, 12425, 12519, 12707, 12801}:
        relief = smooth(1.60, 1.74, z) * (.25 + .65 * smooth(.04, -.10, y))
        return color_mix(HAIR, HAIR_LIGHT, relief)
    return rgb


def create_object(name, collection, coords, faces, colors, materials,
                  weights=None, indices=None, smooth_faces=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coords, [], faces)
    mesh.update()
    for material in materials:
        mesh.materials.append(material)
    layer = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for face in mesh.polygons:
        face.use_smooth = True if smooth_faces is None else smooth_faces[face.index]
        if indices:
            face.material_index = indices[face.index]
        for loop_index, color in zip(face.loop_indices, colors[face.index]):
            layer.data[loop_index].color_srgb = (*color, 1)
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if weights:
        groups = {
            name: obj.vertex_groups.new(name=name)
            for name in sorted({name for entries in weights for name in entries})
        }
        for vertex, entries in enumerate(weights):
            for name, weight in entries.items():
                groups[name].add([vertex], weight, "REPLACE")
    return obj


def skin(obj, rig):
    obj.parent = rig
    modifier = obj.modifiers.new("Seolo deformation", "ARMATURE")
    modifier.object = rig


def attach(obj, rig, bone, world_matrix):
    obj.parent = rig
    obj.parent_type = "BONE"
    obj.parent_bone = bone
    bpy.context.view_layer.update()
    obj.matrix_world = world_matrix


def shape_islands(source, components, rig, shelves, height_delta):
    source_mesh = source.data
    attribute = source_mesh.color_attributes["Color"]
    edited = {}
    for part, islands in PARTS.items():
        shelf = BODY_COLLECTION
        if part in {"Crown and nape", "Asymmetric forelock", "Hair tie and knot"}:
            shelf = HAIR_COLLECTION
        if part.startswith("Seolo"):
            shelf = GEAR_COLLECTION
        polygons = [(island, p) for island in islands for p in components[island]]
        order = list(dict.fromkeys(v for _, p in polygons for v in p.vertices))
        address = {old: new for new, old in enumerate(order)}
        island_at = {v: island for island, p in polygons for v in p.vertices}
        vertices = [source_mesh.vertices[i] for i in order]
        basis = [v.co.copy() for v in vertices]
        changed = [shape_point(island_at[v.index], v.co, rig, height_delta)
                   for v in vertices]
        weights = [
            normalize_weights(tailor_weights(
                island_at[v.index], v.co, rig, source_weights(source, v),
            ))
            for v in vertices
        ]
        faces = [[address[v] for v in p.vertices] for _, p in polygons]
        colors = [
            [tailor_color(island, source_mesh.vertices[source_mesh.loops[li].vertex_index].co,
                          attribute.data[li].color_srgb[:3]) for li in p.loop_indices]
            for island, p in polygons
        ]
        material_indices = [p.material_index for _, p in polygons]
        smooth_faces = [p.use_smooth for _, p in polygons]
        if part == "Crown and nape":
            loop = [address[original_index] for original_index in CROWN_OPENING]
            if geometry.normal([basis[i] for i in loop]).z < 0:
                loop.reverse()
            for triangle in geometry.tessellate_polygon([[basis[i] for i in loop]]):
                face = [loop[i] for i in triangle]
                faces.append(face)
                colors.append([tailor_color(11456, basis[i], HAIR) for i in face])
                material_indices.append(0)
                smooth_faces.append(True)
        obj = create_object(
            part, shelves[shelf], basis, faces, colors, list(source_mesh.materials),
            None if part == "SeoloBow" else weights,
            material_indices, smooth_faces,
        )
        edges = {
            tuple(sorted(address[v] for v in edge.vertices))
            for edge in source_mesh.edges if edge.use_edge_sharp
            and all(v in address for v in edge.vertices)
        }
        for edge in obj.data.edges:
            edge.use_edge_sharp = tuple(sorted(edge.vertices)) in edges
        if any((old - new).length_squared > 1e-14 for old, new in zip(basis, changed)):
            obj.shape_key_add(name="Recovered topology")
            fit = obj.shape_key_add(name=f"{part} sculpt and fit")
            for vertex, co in zip(fit.data, changed):
                vertex.co = co
            fit.value = 1
        if part == "SeoloBow":
            attach(obj, rig, "Bow", Matrix.Identity(4))
        else:
            skin(obj, rig)
        obj["source_islands"] = ", ".join(map(str, islands))
        if part in EQUIPMENT_REGIONS:
            obj["palette_regions"] = json.dumps({
                region: [
                    list(color)
                    for color in sorted({
                        tuple(round(c, 5) for c in attribute.data[li].color_srgb[:3])
                        for island in region_islands
                        for polygon in components[island]
                        for li in polygon.loop_indices
                    })
                ]
                for region, region_islands in EQUIPMENT_REGIONS[part].items()
            })
        edited[part] = obj
    return edited


def face_surface(obj):
    coords = [v.co.copy() for v in obj.data.vertices]
    if obj.data.shape_keys:
        coords = [v.co.copy() for v in obj.data.shape_keys.key_blocks[-1].data]
    polygons = [tuple(p.vertices) for p in obj.data.polygons]
    return BVHTree.FromPolygons(coords, polygons, all_triangles=True)


def fit_hair_cap(edited):
    """Refit the inherited cap to the fitted skull while keeping its hairline."""
    surface = face_surface(edited["Face and throat"])
    cap = edited["Crown and nape"].data.shape_keys.key_blocks[-1]
    for vertex in cap.data:
        direction = vertex.co - SKULL_CENTER
        distance = direction.length
        axis = direction / distance
        hit, _, _, skull_distance = surface.ray_cast(SKULL_CENTER, axis, .21)
        if hit is not None:
            gap = skull_distance + SCALP_CLEARANCE - distance
            vertex.co += axis * max(0, gap)


def sample_profile(controls, steps=5):
    """Sample each designer-controlled segment with smooth tangent continuity."""
    points = [Vector(point) for point in controls]
    result = []
    for i, (start, end) in enumerate(zip(points, points[1:])):
        tangent_a = (end - points[max(0, i - 1)]) / 2
        tangent_b = (points[min(i + 2, len(points) - 1)] - start) / 2
        for j in range(steps):
            t = j / steps
            t2, t3 = t * t, t * t * t
            result.append(
                (2 * t3 - 3 * t2 + 1) * start + (t3 - 2 * t2 + t) * tangent_a
                + (-2 * t3 + 3 * t2) * end + (t3 - t2) * tangent_b
            )
    return [*result, points[-1]]


def material_ribbon(name, collection, rig, surface, control, width, palette,
                    material, group, forward_offset):
    """Lay a tapered band on the fitted shell, with a narrow rolled edge."""
    coords, weights, colors, faces = [], [], [], []
    profile = sample_profile(control)
    for i, point in enumerate(profile):
        tangent = profile[min(i + 1, len(profile) - 1)] - profile[max(i - 1, 0)]
        across = Vector((tangent.y, -tangent.x)).normalized()
        half = width * point.z / 2
        for across_fraction in (-1, -.76, .76, 1):
            flat = point.xy + across * half * across_fraction
            hit, _, triangle, _ = surface.ray_cast((flat.x, -.34, flat.y), (0, 1, 0))
            if hit is None:
                raise ValueError(f"{name} band leaves the reference surface at {tuple(flat)}")
            roll = (1 - across_fraction ** 2) * .0010
            coords.append(Vector((flat.x, hit.y - forward_offset - roll, flat.y)))
            weights.append(group(hit, triangle))
    for row in range(len(profile) - 1):
        a, b = row * 4, (row + 1) * 4
        for column in range(3):
            faces.append((a + column, b + column, b + column + 1, a + column + 1))
            colors.append([palette[0 if column != 1 else 1]] * 4)
    obj = create_object(name, collection, coords, faces, colors, [material], weights)
    skin(obj, rig)
    return obj


def add_brows(edited, rig, shelf, material):
    face = face_surface(edited["Face and throat"])
    brows = []
    for side, sign in (("Left", 1), ("Right", -1)):
        controls = [
            (sign * .012, 1.6277, .44),
            (sign * .022, 1.6303, 1.00),
            (sign * .038, 1.6321, .89),
            (sign * .050, 1.6308, .60),
            (sign * .059, 1.6272, .20),
        ]
        brows.append(material_ribbon(
            f"{side} brow", shelf, rig, face, controls, .005,
            ((.225, .173, .137), (.176, .140, .115)),
            material, lambda _point, _face: {"head": 1}, .00065,
        ))
    return brows


def add_lapels(edited, rig, shelf, material):
    # The ivory neckline above the chest is inherited. The overlap below its
    # turn now follows one deliberate wrap from the left clavicle to the waist.
    jacket = edited["Jacket"]
    surface = face_surface(jacket)
    controls = [
        (.070, 1.440, .68), (.035, 1.379, 1.0),
        (-.013, 1.321, .95), (-.060, 1.233, .65), (-.097, 1.112, .30),
    ]
    fitted = coordinates(jacket)

    def weights(point, face_index):
        triangle = jacket.data.polygons[face_index].vertices
        a, b, c = [fitted[v] for v in triangle]
        amounts = geometry.barycentric_transform(
            point, a, b, c, Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
        )
        combined = defaultdict(float)
        for vertex, amount in zip(triangle, amounts):
            for name, weight in source_weights(jacket, jacket.data.vertices[vertex]).items():
                combined[name] += clamp(amount) * weight
        return normalize_weights(combined)

    return material_ribbon(
        "Crossed lapel facing", shelf, rig, surface, controls, .022,
        ((.467, .443, .373), (.602, .566, .483)), material, weights, .0095,
    )


def add_knot(rig, shelf, material):
    # Cross sections describe two sweeping clumps joined into one tied mass.
    rings = (
        (-.011, .051, 1.716, .013, .013),
        (-.016, .061, 1.730, .026, .021),
        (-.020, .070, 1.747, .026, .023),
        (-.021, .075, 1.763, .020, .019),
        (-.018, .082, 1.775, .009, .012),
        (-.015, .090, 1.781, .001, .002),
    )
    cols = 12
    coords = []
    for x, y, z, rx, ry in rings:
        for col in range(cols):
            angle = col * 2 * pi / cols
            scallop = 1 + .14 * cos(3 * angle + 29 * (z - 1.716))
            coords.append((x + rx * cos(angle) * scallop, y + ry * sin(angle) * scallop,
                           z + .004 * sin(angle)))
    faces, colors = [], []
    for row in range(len(rings) - 1):
        for col in range(cols):
            following = (col + 1) % cols
            faces.append((row * cols + col, row * cols + following,
                          (row + 1) * cols + following, (row + 1) * cols + col))
            tone = color_mix(HAIR, HAIR_LIGHT, .25 + .25 * cos(col * pi / 3))
            colors.append([tone] * 4)
    faces.extend((tuple(reversed(range(cols))), tuple(range((len(rings) - 1) * cols, len(coords)))))
    colors.extend(([HAIR] * cols, [HAIR] * cols))
    obj = create_object("Swept topknot", shelf, coords, faces, colors, [material],
                        [{"head": 1}] * len(coords))
    skin(obj, rig)
    return obj


def add_sockets(rig, shelf):
    for name, (bone, point) in BOW_SOCKETS.items():
        obj = bpy.data.objects.new(name, None)
        shelf.objects.link(obj)
        obj.empty_display_type = "PLAIN_AXES"
        obj.empty_display_size = .024
        attach(obj, rig, bone, Matrix.Translation(point))


def bounds(coords):
    return [[round(float(stat(p[axis] for p in coords)), 6) for axis in range(3)]
            for stat in (min, max)]


def coordinates(obj):
    return [v.co for v in (obj.data.shape_keys.key_blocks[-1].data
                           if obj.data.shape_keys else obj.data.vertices)]


def measure(edited, rig, sole, base_crown):
    face = coordinates(edited["Face and throat"])
    crown = max(co.z for co in face)
    surface = face_surface(edited["Face and throat"])
    chin = next(z / 10000 for z in range(14700, 15300)
                if surface.ray_cast((0, -.30, z / 10000), (0, 1, 0))[0].y < -.105)
    body = {
        "sole_z_m": round(sole, 6),
        "baseline_crown_z_m": round(base_crown, 6),
        "crown_z_m": round(crown, 6),
        "crown_to_boot_m": round(crown - sole, 6),
        "chin_landmark_z_m": round(chin, 6),
        "head_units": round((crown - sole) / (crown - chin), 3),
        "chin_landmark": "First forward surface past y=-0.105m on the fitted centerline",
        "shoulder_joint_span_m": round(
            (rig.data.bones["upperarm_l"].head_local - rig.data.bones["upperarm_r"].head_local).length,
            6,
        ),
        "hip_joint_span_m": round(
            (rig.data.bones["thigh_l"].head_local - rig.data.bones["thigh_r"].head_local).length,
            6,
        ),
        "leg_chain_m": round(sum(rig.data.bones[name].length for name in ("thigh_l", "calf_l")), 6),
        "rig_bones": len(rig.data.bones),
        "retained_nla_tracks": len(rig.animation_data.nla_tracks),
        "part_bounds_blender_m": {name: bounds(coordinates(obj)) for name, obj in edited.items()},
        "part_triangles": {
            name: sum(len(p.vertices) - 2 for p in obj.data.polygons) for name, obj in edited.items()
        },
    }
    if abs(body["crown_to_boot_m"] - HEIGHT) > .00001:
        raise ValueError("Crown-to-boot height drifted")
    return body


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])

    bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    source = bpy.data.objects["Party | skinned surface"]
    rig = source.parent
    if len(source.data.vertices) != 12943 or len(source.data.polygons) != 22391:
        raise ValueError("Expected the Blender 4.3.2 baseline-seolo topology")
    components = split_components(source.data)
    if components.keys() != {index for indices in PARTS.values() for index in indices}:
        raise ValueError("The imported component layout differs from Seolo's pinned baseline")

    scene = bpy.context.scene
    studio = scene.collection
    shelves = {name: bpy.data.collections.new(name) for name in
               (BODY_COLLECTION, HAIR_COLLECTION, GEAR_COLLECTION)}
    for shelf in shelves.values():
        studio.children.link(shelf)
    idle = rig.animation_data.action
    rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    material = source.data.materials[0]
    face = {i for p in components[0] for i in p.vertices}
    base_crown = max(source.data.vertices[i].co.z for i in face)
    boots = {i for island in PARTS["Boots"] for p in components[island] for i in p.vertices}
    sole = min(source.data.vertices[i].co.z for i in boots)
    edited = shape_islands(source, components, rig, shelves, HEIGHT + sole - base_crown)
    fit_hair_cap(edited)
    brows = add_brows(edited, rig, shelves[BODY_COLLECTION], material)
    lapel = add_lapels(edited, rig, shelves[BODY_COLLECTION], material)
    knot = add_knot(rig, shelves[HAIR_COLLECTION], material)
    edited.update({obj.name: obj for obj in [*brows, lapel, knot]})
    add_sockets(rig, shelves[GEAR_COLLECTION])

    report = measure(edited, rig, sole, base_crown)
    report["socket_bind_blender_m"] = {
        name: {"parent_bone": bone, "coordinate": point}
        for name, (bone, point) in BOW_SOCKETS.items()
    }
    report["equipment_palette_srgb"] = {
        name: json.loads(edited[name]["palette_regions"]) for name in EQUIPMENT_REGIONS
    }
    for obj in list(scene.objects):
        if obj.name in {"Icosphere", "Party | skinned surface"}:
            bpy.data.objects.remove(obj, do_unlink=True)
    rig.animation_data.action = idle
    scene.frame_set(1)
    bpy.context.view_layer.update()
    grip = bpy.data.objects["SeoloBowGrip"].matrix_world.translation
    hand_contact = bpy.data.objects["SeoloGripContact"].matrix_world.translation
    report["baseline_idle_grip_error_m"] = round((grip - hand_contact).length, 8)
    if report["baseline_idle_grip_error_m"] > .00001:
        raise ValueError("The rigid bow and the neutral hand grip diverged")
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = rig
    bpy.context.preferences.filepaths.save_version = 0
    args.output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))
    args.output.with_suffix(".json").write_text(json.dumps(report, indent=2) + "\n")


if __name__ == "__main__":
    main()

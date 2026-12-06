"""Fit the Blender Studio realistic head to the shipped neck and head rig in metres."""

import argparse
import hashlib
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from q2_shape_seolo import Tailor, blend, gaussian, head, mix

STUDIO_SHA = "3c121505651140ceb4d69fd1d8923f7788ffadd81672f5be14845a5f2c75c137"
SOURCE = "GEO-head_animation_realistic"
FACE_NAME = "Face Fit | Studio head and neck"
PROTECTED = "Face Fit | feature loops"

SEOLO = {
    "width": 1.005,
    "depth": 0.915,
    "height": 1.018,
    "crown": 1.720,
    "forward": 0.002,
    "chinWidth": -0.095,
    "cheekDepth": 0.0026,
    "noseWidth": -0.058,
    "brow": (0.151, 0.111, 0.086),
    "skin": (0.752, 0.602, 0.505),
    "eyeShift": (0.158, 0.035),
    "eyeInset": 0.00015,
    "lidLoad": 0.00065,
    "browLine": [
        (0.0052, 1.5330, 0.0023),
        (0.0118, 1.5360, 0.0054),
        (0.023, 1.5392, 0.0051),
        (0.032, 1.5404, 0.0048),
        (0.041, 1.5406, 0.0041),
        (0.050, 1.5398, 0.0028),
        (0.060, 1.5377, 0.0006),
    ],
    "scar": ((-0.065, 1.482), (-0.049, 1.505), (-0.024, 1.516)),
}
HWIGYEOM = {
    "width": 1.062,
    "depth": 0.954,
    "height": 1.055,
    "crown": 1.800,
    "forward": -0.0053,
    "chinWidth": -0.066,
    "cheekDepth": 0.0028,
    "noseWidth": -0.032,
    "brow": (0.142, 0.098, 0.070),
    "skin": (0.727, 0.544, 0.423),
    "eyeShift": (-0.035, 0.004),
    "eyeInset": 0.00000,
    "lidLoad": 0.0014,
    "browLine": [
        (0.008, 1.5315, 0.0044),
        (0.014, 1.5357, 0.0063),
        (0.022, 1.5387, 0.0063),
        (0.033, 1.5411, 0.0055),
        (0.043, 1.5425, 0.0048),
        (0.052, 1.5418, 0.0030),
        (0.061, 1.5400, 0.0008),
    ],
    "beard": True,
}

UPPER_LID = (
    (0.014, 1.527),
    (0.019, 1.528),
    (0.024, 1.5314),
    (0.030, 1.5327),
    (0.037, 1.5320),
    (0.044, 1.5302),
    (0.050, 1.5285),
)


def refine_seolo_planes(p, x, y, z, front, jaw_angle, cheek, fit):
    # Carry the malar plane into the cheek and keep the rear mandibular turn.
    side = abs(p.x)
    lower_cheek = gaussian(side, 0.052, 0.026) * gaussian(p.z, 1.477, 0.024)
    jaw_body = gaussian(side, 0.042, 0.018) * gaussian(p.z, 1.439, 0.019)
    chin = (1 - blend(side, 0.014, 0.034)) * gaussian(p.z, 1.433, 0.016) * front
    chin_side = gaussian(side, 0.023, 0.013) * gaussian(p.z, 1.427, 0.011) * front
    x *= 1 - 0.024 * jaw_angle - 0.052 * cheek * front - 0.049 * jaw_body * front
    y -= (0.0048 + fit("lowerCheek")) * lower_cheek * front
    z += 0.0004 * jaw_angle + (0.0011 + fit("chinHeight")) * chin + 0.0024 * chin_side
    y -= (0.0025 + fit("chinDepth")) * chin
    # Place the directional break higher and farther back than the cheek bulge.
    malar = gaussian(side, 0.051, 0.015) * gaussian(p.z, 1.512, 0.011) * blend(-p.y, 0.056, 0.111)
    rear_turn = gaussian(side, 0.064, 0.015) * gaussian(p.z, 1.450, 0.013) * gaussian(p.y, -0.045, 0.024)
    x += ((0.0016 + fit("malarWidth")) * malar + 0.0020 * rear_turn) * (1 if p.x > 0 else -1)
    y -= (0.0024 + fit("malarDepth")) * malar
    z += fit("malarHeight") * malar - 0.0013 * rear_turn

    # Move the perioral pad as one volume. Retain the seam and lower lip roll.
    mouth = gaussian(p.x, 0, 0.030) * gaussian(p.z, 1.461, 0.019) * front
    philtrum = gaussian(p.x, 0, 0.012) * gaussian(p.z, 1.471, 0.007) * front
    lower_lip = gaussian(p.x, 0, 0.015) * gaussian(p.z, 1.456, 0.0038) * front
    x += fit("mouthWidth") * p.x * mouth
    y += (0.0046 + fit("mouthDepth")) * mouth + 0.0012 * philtrum - (0.0016 + fit("lipRoll")) * lower_lip
    z += fit("mouthHeight") * mouth
    z -= 0.0010 * gaussian(side, 0.006, 0.004) * gaussian(p.z, 1.465, 0.006) * front
    nasal_tip = gaussian(side, 0, 0.010) * gaussian(p.z, 1.494, 0.006) * blend(-p.y, 0.146, 0.159)
    y += (0.0011 + fit("noseTipDepth")) * nasal_tip
    z += 0.0009 * nasal_tip
    return x, y, z


def refine_seolo_lids(p, y, z, fit):
    side = abs(p.x)
    margin, arc = upper_lid(p.x, p.y)
    outside = gaussian(side, 0.046, 0.010) * blend(-p.y, 0.106, 0.124)
    z -= (0.00135 + fit("outerLid")) * outside * gaussian(p.z, 1.530, 0.0063)
    z -= (0.00062 + fit("upperLid")) * arc * gaussian(p.z, margin + 0.0012, 0.0042)
    z -= (0.0011 + fit("lowerLid")) * arc * gaussian(p.z, 1.525, 0.0030)
    roll = gaussian(p.z, margin + 0.0017, 0.0027)
    fold = gaussian(p.z, margin + 0.0060, 0.0020)
    y += arc * (0.0010 * fold - 0.00165 * roll)
    return y, z


def refine_hwigyeom_planes(p, x, y, z, front, fit):
    side = abs(p.x)
    malar = gaussian(side, 0.054, 0.016) * gaussian(p.z, 1.512, 0.014) * blend(-p.y, 0.056, 0.111)
    lower_cheek = gaussian(side, 0.049, 0.020) * gaussian(p.z, 1.471, 0.023) * front
    jaw_front = gaussian(side, 0.030, 0.021) * gaussian(p.z, 1.430, 0.021) * blend(-p.y, 0.063, 0.120)
    chin = gaussian(side, 0, 0.024) * gaussian(p.z, 1.429, 0.015) * front
    chin_corner = gaussian(side, 0.024, 0.014) * gaussian(p.z, 1.425, 0.014) * front
    x *= 1 + 0.019 * malar - 0.055 * jaw_front
    x += fit("malarWidth") * malar * (1 if p.x > 0 else -1)
    y -= (0.0025 + fit("malarDepth")) * malar + (0.0026 + fit("lowerCheek")) * lower_cheek
    y += (0.00225 - fit("chinDepth")) * chin
    z += (0.0015 + fit("chinHeight")) * chin + 0.0024 * chin_corner + fit("malarHeight") * malar

    bridge = gaussian(p.x, 0, 0.013) * gaussian(p.z, 1.512, 0.024) * front
    tip = gaussian(side, 0, 0.010) * gaussian(p.z, 1.495, 0.007) * blend(-p.y, 0.146, 0.160)
    mouth = gaussian(p.x, 0, 0.028) * gaussian(p.z, 1.463, 0.015) * front
    lip_roll = gaussian(p.x, 0, 0.014) * gaussian(p.z, 1.456, 0.0040) * front
    x += fit("mouthWidth") * p.x * mouth
    y += (0.0031 + fit("mouthDepth")) * mouth - (0.00105 + fit("lipRoll")) * lip_roll
    y += (0.0016 + fit("noseTipDepth")) * tip - 0.0052 * bridge
    z += fit("mouthHeight") * mouth
    return x, y, z


def refine_hwigyeom_lids(p, y, z, fit):
    margin, arc = upper_lid(p.x, p.y)
    outer = gaussian(abs(p.x), 0.046, 0.011) * blend(-p.y, 0.103, 0.123)
    z -= (0.0009 + fit("outerLid")) * outer * gaussian(p.z, 1.5275, 0.007)
    z -= (0.00072 + fit("upperLid")) * arc * gaussian(p.z, margin + 0.001, 0.0047)
    z += (0.0001 - fit("lowerLid")) * arc * gaussian(p.z, 1.524, 0.0039)
    y -= arc * (0.0012 * gaussian(p.z, margin + 0.0016, 0.0026) + 0.00055 * gaussian(p.z, 1.5225, 0.0036))
    return y, z


BEARD_JAW = (
    (-0.144, 1.438),
    (-0.133, 1.432),
    (-0.122, 1.430),
    (-0.105, 1.434),
    (-0.087, 1.440),
    (-0.067, 1.449),
    (-0.049, 1.458),
    (-0.034, 1.469),
)


def height_along(stations, at):
    if at <= stations[0][0]:
        return stations[0][1]
    for (start, low), (end, high) in zip(stations, stations[1:]):
        if at <= end:
            return mix(low, high, (at - start) / (end - start))
    return stations[-1][1]


def upper_lid(x, y):
    reach = blend(abs(x), 0.013, 0.021) * (1 - blend(abs(x), 0.045, 0.052))
    return height_along(UPPER_LID, abs(x)), reach * blend(-y, 0.109, 0.125)


def beard_coverage(p):
    x, y, z = p
    face = blend(-y, 0.085, 0.133)
    side = abs(x)
    jaw_height = height_along(BEARD_JAW, y)
    # Grow density up from the actual underside of the jaw. Fade along the
    # sideburn and into the cheek so the beard has a single upper boundary.
    rear_fade = blend(-y, 0.036, 0.081)
    chinward = blend(-y, 0.075, 0.134)
    neck_clearance = blend(z, jaw_height - 0.023, jaw_height - 0.008)
    cheek_fade = 1 - blend(z, jaw_height - 0.0012, jaw_height + 0.0078)
    jaw_band = rear_fade * neck_clearance * cheek_fade * blend(side, 0.003, 0.013)
    jaw_density = 0.40 + 0.40 * chinward
    chin_width = 0.005 + 0.010 * blend(z, 1.421, 1.435)
    chin = (
        blend(z, 1.419, 1.424)
        * (1 - blend(z, 1.435, 1.440))
        * (1 - blend(side, chin_width - 0.002, chin_width + 0.004))
    )
    chin *= blend(-y, 0.108, 0.125)
    soul = gaussian(x, 0, 0.007) * gaussian(z, 1.445, 0.0034) * face
    # Follow the upper lip with a tapered falloff and a clean vermilion edge.
    t = min(1.0, side / 0.033)
    shape_z = 1.4740 - 0.0081 * t**1.5
    width = mix(0.0028, 0.0012, blend(t, 0.48, 1))
    upper_lip_edge = 1.4690 - 0.0060 * blend(side, 0.008, 0.026)
    moustache = gaussian(z, shape_z, width) * blend(z, upper_lip_edge, upper_lip_edge + 0.0019)
    moustache *= (0.39 + 0.61 * blend(side, 0.001, 0.006)) * (1 - blend(t, 0.77, 1))
    moustache *= blend(-y, 0.117, 0.143)
    return max(0.69 * chin, jaw_density * jaw_band, 0.70 * soul, 0.85 * moustache)


def studio_space(v):
    return Vector((v.x * 0.876, v.y, 1.530 + (v.z - 0.310) * 0.853))


def fit_source(path):
    with bpy.data.libraries.load(str(path.resolve()), link=False) as (source, loaded):
        loaded.objects = [SOURCE, *(SOURCE + ".sclera." + s for s in "LR")]
    donor, *eyes = loaded.objects
    points = [studio_space(v.co) for v in donor.data.vertices]
    faces = [tuple(f.vertices) for f in donor.data.polygons]
    centers = [studio_space(donor.matrix_basis.inverted() @ eye.location) for eye in eyes]
    for obj in loaded.objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    return points, faces, centers


def relax_nose_base(points, faces):
    # Remove the scan base's sharply pinched crease along each nostril while
    # retaining the nostril cavity and the support loops for the wing.
    neighbours = [set() for _ in points]
    for face in faces:
        for a, b in zip(face, face[1:] + face[:1]):
            neighbours[a].add(b)
            neighbours[b].add(a)
    affected = {
        i: 0.47 * gaussian(abs(p.x), 0.015, 0.009) * gaussian(p.z, 1.492, 0.008) * blend(-p.y, 0.112, 0.135)
        for i, p in enumerate(points)
        if abs(p.x) < 0.030 and 1.477 < p.z < 1.508 and p.y < -0.113
    }
    for _ in range(6):
        moved = {}
        for i, weight in affected.items():
            p = points[i]
            average = sum((points[n] for n in neighbours[i]), Vector()) / len(neighbours[i])
            moved[i] = p.lerp(average, weight)
        for i, p in moved.items():
            points[i] = p


def mapping(profile, crown, offsets=None):
    offsets = offsets or {}

    def offset(name):
        return offsets.get(name, 0)

    def fit(p, sculpt_lids=True):
        x, y, z = p
        frontal = blend(-y, 0.042, 0.122)
        jaw = gaussian(z, 1.438, 0.038)
        angle = gaussian(abs(x), 0.054, 0.026) * gaussian(z, 1.445, 0.028) * gaussian(y, -0.049, 0.038)
        cheek = gaussian(abs(x), 0.051, 0.027) * gaussian(z, 1.505, 0.023)
        under_cheek = gaussian(abs(x), 0.051, 0.025) * gaussian(z, 1.480, 0.022)
        neck = 1 - blend(z, 1.360, 1.431)
        x *= profile["width"] * (
            1
            + (profile["chinWidth"] + offset("jawWidth")) * jaw
            + (0.132 + offset("jawAngle")) * angle
            - 0.064 * under_cheek
        )
        x *= 1 + (profile["noseWidth"] + offset("noseWidth")) * gaussian(z, 1.491, 0.018) * blend(
            -y, 0.112, 0.146
        )
        y = profile["depth"] * y + profile["forward"]
        y += (0.0033 * under_cheek - profile["cheekDepth"] * cheek) * frontal
        z -= 0.0046 * angle
        x *= 1 - 0.35 * neck
        y = mix(y, -0.007, 0.40 * neck)
        # Smooth reductions near the occiput seat it under the inherited
        # hairstyle. Avoid a hard clamp against individual old triangles.
        rear = blend(p.y, -0.035, 0.076) * blend(p.z, 1.482, 1.557)
        y -= 0.021 * rear
        x *= 1 - 0.081 * blend(p.z, 1.539, 1.585) * blend(p.y, -0.106, -0.018)
        x *= 1 - 0.083 * gaussian(p.z, 1.553, 0.023) * gaussian(p.y, -0.007, 0.040) * blend(
            abs(p.x), 0.041, 0.069
        )
        lid = gaussian(abs(p.x), 0.033, 0.021) * blend(-p.y, 0.105, 0.127)
        z -= profile["lidLoad"] * lid * gaussian(p.z, 1.535, 0.0075)
        z += 0.00085 * lid * gaussian(p.z, 1.522, 0.0044)
        y -= 0.00115 * lid * gaussian(p.z, 1.5235, 0.0045)
        alar = gaussian(abs(p.x), 0.013, 0.007) * gaussian(p.z, 1.492, 0.007)
        y -= 0.0015 * alar * blend(-p.y, 0.099, 0.132) * (1 - blend(-p.y, 0.140, 0.156))
        z += 0.0015 * gaussian(p.x, 0, 0.009) * gaussian(p.z, 1.496, 0.009) * blend(-p.y, 0.148, 0.161)
        cupid = gaussian(abs(p.x), 0.0058, 0.0039) - 0.24 * gaussian(p.x, 0, 0.003)
        z += 0.0015 * cupid * gaussian(p.z, 1.465, 0.007) * frontal
        z += 0.0011 * (p.x / 0.027) * gaussian(abs(p.x), 0.021, 0.007) * gaussian(p.z, 1.463, 0.008) * frontal
        if profile.get("beard"):
            x, y, z = refine_hwigyeom_planes(p, x, y, z, frontal, offset)
            throat = gaussian(p.z, 1.390, 0.028)
            x *= 1 - 0.090 * throat
            y += 0.010 * throat * frontal
            y -= 0.0044 * gaussian(abs(p.x), 0.026, 0.019) * gaussian(p.z, 1.540, 0.010) * frontal
            if sculpt_lids:
                y, z = refine_hwigyeom_lids(p, y, z, offset)
            ear = blend(abs(p.x), 0.062, 0.083) * gaussian(p.z, 1.507, 0.033) * gaussian(p.y, -0.034, 0.043)
            y += 0.0109 * ear
            x += 0.0053 * ear * (1 if p.x > 0 else -1)
            z -= 0.0030 * ear
        else:
            x, y, z = refine_seolo_planes(p, x, y, z, frontal, angle, cheek, offset)
            y -= 0.0056 * gaussian(abs(p.x), 0.017, 0.022) * gaussian(p.z, 1.540, 0.0092) * frontal
            y += 0.00185 * gaussian(abs(p.x), 0, 0.007) * gaussian(p.z, 1.545, 0.008) * frontal
            if sculpt_lids:
                y, z = refine_seolo_lids(p, y, z, offset)
        return Vector((x, y, profile["crown"] + (z - crown) * profile["height"]))

    return fit


def skin_color(p, profile):
    x, y, z = p
    face = blend(-y, 0.085, 0.133)
    cheek = gaussian(abs(x), 0.044, 0.024) * gaussian(z, 1.494, 0.030) * face
    corner = gaussian(abs(x), 0.024, 0.0062) * gaussian(z, 1.455, 0.007) * face
    socket = gaussian(abs(x), 0.033, 0.020) * gaussian(z, 1.528, 0.009) * face
    lip = gaussian(z, 1.463, 0.0079) * (1 - blend(abs(x), 0.020, 0.028)) * face
    line_height = 1.4616 + 0.0008 * gaussian(abs(x), 0.005, 0.004) - 0.0006 * blend(abs(x), 0.015, 0.026)
    line = gaussian(z, line_height, 0.0016) * (1 - blend(abs(x), 0.020, 0.027)) * face
    ear = blend(abs(x), 0.067, 0.092) * gaussian(z, 1.505, 0.040)
    margin, arc = upper_lid(x, y)
    upper = gaussian(z, margin + 0.0012, 0.00195) * arc
    fold = gaussian(z, margin + 0.0055, 0.0018) * arc
    lower = gaussian(z, 1.524, 0.0031) * gaussian(abs(x), 0.031, 0.018) * face
    inner_orbit = gaussian(z, 1.536, 0.0086) * gaussian(abs(x), 0.017, 0.013) * face
    cheek_hollow = gaussian(abs(x), 0.045, 0.018) * gaussian(z, 1.474, 0.016) * face
    light = (
        0.049 * cheek
        - 0.048 * socket
        - 0.147 * upper
        - 0.044 * fold
        - 0.019 * lower
        - 0.051 * inner_orbit
        - 0.031 * corner
        - 0.038 * cheek_hollow
    )
    base = [value + light for value in profile["skin"]]
    warmth = (0.016, -0.026, -0.027)
    base = [v + warmth[i] * (0.8 * cheek + ear) for i, v in enumerate(base)]
    lipstick = (0.566, 0.372, 0.303)
    seam = (0.278, 0.176, 0.142)
    upper_lip = blend(z, 1.461, 1.465)
    painted = tuple(
        mix(mix(a, b, (0.47 + 0.38 * upper_lip) * lip), c, 0.73 * line)
        for a, b, c in zip(base, lipstick, seam)
    )
    # The scalp below the cap carries the dark roots around the ear and nape.
    # Select the skin on the skull side of the ear, leaving the helix bare.
    behind = blend(y, -0.022, 0.027)
    scalp = behind * blend(z, 1.477, 1.505) * (1 - blend(abs(x), 0.057, 0.078) * gaussian(z, 1.501, 0.028))
    temple_hair = blend(z, 1.520, 1.548) * blend(y, -0.044, -0.018) * blend(abs(x), 0.043, 0.064)
    scalp = max(scalp, temple_hair)
    if profile.get("beard"):
        grain = 0.009 * sin(379 * x + 67 * z) * sin(281 * z)
        beard = beard_coverage(p)
        painted = tuple(mix(a, b + grain, beard) for a, b in zip(painted, (0.158, 0.104, 0.079)))
    return tuple(mix(a, b, scalp * 0.95) for a, b in zip(painted, (0.174, 0.138, 0.108)))


def feature_weight(p):
    x, y, z = p
    front = blend(-y, 0.089, 0.123)
    orbital = gaussian(z, 1.530, 0.017) * gaussian(abs(x), 0.029, 0.028) * front
    nose = gaussian(z, 1.499, 0.031) * gaussian(x, 0, 0.021) * front
    mouth = gaussian(z, 1.456, 0.016) * gaussian(x, 0, 0.029) * front
    ears = blend(abs(x), 0.061, 0.079) * gaussian(z, 1.504, 0.043)
    jaw = gaussian(z, 1.433, 0.016) * gaussian(abs(x), 0.044, 0.026) * blend(-y, 0.037, 0.10)
    visible_face = blend(-y, 0.033, 0.090) * blend(z, 1.340, 1.406) * (1 - blend(z, 1.556, 1.597))
    neck = gaussian(z, 1.391, 0.032) * blend(abs(x), 0.030, 0.051)
    return max(orbital, nose, mouth, ears, jaw, visible_face, neck)


def fitted_skin_topology(points, faces, profile):
    visible = [f for f in faces if all(points[i].z >= 1.291 and abs(points[i].x) < 0.123 for i in f)]
    indexes = sorted({i for f in visible for i in f})
    local = {i: t for t, i in enumerate(indexes)}
    raw = [points[i] for i in indexes]
    topology = [tuple(local[i] for i in f) for f in visible]
    if profile.get("beard"):
        # Extra colour samples on the mouth/jaw only. Linear subdivision
        # retains the fitted scan surface and all its crease loops.
        staging = bpy.data.meshes.new("Face Fit colour scratch")
        staging.from_pydata(raw, [], topology)
        mesh = bmesh.new()
        mesh.from_mesh(staging)
        edges = []
        for edge in mesh.edges:
            first, second = (vertex.co for vertex in edge.verts)
            middle = (first + second) * 0.5
            if not (middle.y < -0.025 and 1.415 < middle.z < 1.480):
                continue
            if abs(beard_coverage(middle) - 0.5 * (beard_coverage(first) + beard_coverage(second))) > 0.057:
                edges.append(edge)
        bmesh.ops.subdivide_edges(mesh, edges=edges, cuts=1, use_grid_fill=True)
        mesh.verts.index_update()
        raw = [v.co.copy() for v in mesh.verts]
        topology = [tuple(v.index for v in f.verts) for f in mesh.faces]
        mesh.free()
        bpy.data.meshes.remove(staging)
    return raw, topology


def draw_skin(tailor, points, faces, fit, profile, neck_weights):
    raw, topology = fitted_skin_topology(points, faces, profile)
    form = [fit(p) for p in raw]
    obj = tailor.part(
        FACE_NAME, form, topology, lambda _i, p: neck_weights(p), lambda i, _p: skin_color(raw[i], profile)
    )
    obj["face_fit_skin"] = True
    obj["face_fit_input"] = "Blender Studio Human Base Meshes 1.4.1, Realistic Head (Animation), CC0"
    protected = obj.vertex_groups.new(name=PROTECTED)
    for i, p in enumerate(raw):
        value = blend(feature_weight(p), 0.18, 0.55)
        if value > 0.18:
            protected.add([i], value, "REPLACE")
    return obj


def draw_eye(tailor, source_center, fit, profile, side):
    # At neutral, both pupils follow the same world direction. The upper and
    # lower native eyelids mask this convex globe from every yaw.
    center = source_center.copy()
    center.y += profile["eyeInset"]
    direction = Vector((profile["eyeShift"][0], -1, profile["eyeShift"][1])).normalized()
    tangent = direction.cross(Vector((0, 0, 1))).normalized()
    vertical = tangent.cross(direction).normalized()
    rings = (0.0, 0.148, 0.182, 0.257, 0.329, 0.392, 0.438, 0.54, 0.75, 1.03, 1.50, pi)
    tones = (
        (0.078, 0.062, 0.050),
        (0.093, 0.072, 0.057),
        (0.168, 0.115, 0.078),
        (0.244, 0.164, 0.109),
        (0.239, 0.162, 0.109),
        (0.140, 0.103, 0.080),
        (0.531, 0.478, 0.409),
        (0.601, 0.557, 0.496),
        (0.624, 0.579, 0.508),
        (0.600, 0.542, 0.484),
        (0.565, 0.508, 0.471),
        (0.565, 0.508, 0.471),
    )
    count = 20
    vertices = [fit(center + direction * 0.01345, sculpt_lids=False)]
    palette = [tones[0]]
    for t, shade in zip(rings[1:-1], tones[1:-1]):
        for j in range(count):
            a = 2 * pi * j / count
            v = direction * cos(t) + (tangent * cos(a) + vertical * sin(a)) * sin(t)
            vertices.append(fit(center + 0.01345 * v, sculpt_lids=False))
            palette.append(shade)
    vertices.append(fit(center - direction * 0.01345, sculpt_lids=False))
    palette.append(tones[-1])
    faces = [(0, 1 + (i + 1) % count, 1 + i) for i in range(count)]
    for j in range(len(rings) - 3):
        for i in range(count):
            a, b = (1 + j * count + i, 1 + j * count + (i + 1) % count)
            faces.append((a, b, b + count, a + count))
    end = len(vertices) - 1
    faces.extend((end, end - count + i, end - count + (i + 1) % count) for i in range(count))
    obj = tailor.part("Face Fit | eye " + side, vertices, faces, head, lambda i, _p: palette[i])
    probe = min(obj.data.polygons, key=lambda f: f.center.y)
    if probe.normal.y > 0:
        for poly in obj.data.polygons:
            poly.flip()
    obj["face_fit_surface"] = "eye"
    return center


def skin_surface(obj):
    return BVHTree.FromPolygons([v.co for v in obj.data.vertices], [p.vertices for p in obj.data.polygons])


def draw_brows(tailor, surface, fit, profile):
    for side in (-1, 1):
        vertices = []
        tones = []
        guide = profile["browLine"]
        guides = [
            tuple(mix(a, b, t) for a, b in zip(first, second))
            for first, second in zip(guide, guide[1:])
            for t in (0.0, 0.5)
        ] + [guide[-1]]
        for i, (x, z, width) in enumerate(guides):
            for row in (-0.5, -0.23, 0.19, 0.5):
                p = fit(Vector((side * x, -0.14, z + row * width)))
                at, normal, _, _ = surface.ray_cast(Vector((p.x, -0.5, p.z)), Vector((0, 1, 0)), 0.6)
                if at is None:
                    raise ValueError("Eyebrow guide is outside the fitted skin")
                vertices.append(at + normal * 0.00092)
                weight = (0.66 if abs(row) == 0.5 else 0.98) * min(
                    1, 0.45 + 0.25 * min(i, len(guides) - 1 - i)
                )
                tones.append(tuple(mix(a, b, weight) for a, b in zip(profile["skin"], profile["brow"])))
        faces = [
            (j * 4 + i, j * 4 + i + 1, (j + 1) * 4 + i + 1, (j + 1) * 4 + i)
            for j in range(len(guides) - 1)
            for i in range(3)
        ]
        if side > 0:
            faces = [tuple(reversed(f)) for f in faces]
        obj = tailor.part("Face Fit | eyebrow " + str(side), vertices, faces, head, lambda i, _p: tones[i])
        obj["face_fit_surface"] = "eyebrow"


def draw_scar(tailor, surface, fit, profile):
    a, b, c = [Vector(p) for p in profile["scar"]]
    vertices, tones = [], []
    for i in range(15):
        t = i / 14
        x, z = a.lerp(b, t).lerp(b.lerp(c, t), t)
        width = 0.00151 * sin(pi * t) + 0.00026
        for row in (-1.0, -0.29, 0.30, 1.0):
            p = fit(Vector((x, -0.14, z + row * width)))
            hit, normal, _, _ = surface.ray_cast(Vector((p.x, -0.5, p.z)), Vector((0, 1, 0)), 0.6)
            vertices.append(hit + normal * 0.00061)
            opacity = sin(pi * t) ** 0.63 * (0.42 if abs(row) < 0.5 else 0.0)
            tones.append(tuple(mix(x, y, opacity) for x, y in zip(profile["skin"], (0.570, 0.388, 0.310))))
    faces = [
        (j * 4 + i, (j + 1) * 4 + i, (j + 1) * 4 + i + 1, j * 4 + i + 1) for j in range(14) for i in range(3)
    ]
    tailor.part("Face Fit | healed cheek scar", vertices, faces, head, lambda i, _p: tones[i])


def project_front(surface, fit, x, z, offset):
    p = fit(Vector((x, -0.14, z)))
    hit, normal, _, _ = surface.ray_cast(Vector((p.x, -0.5, p.z)), Vector((0, 1, 0)), 0.6)
    if hit is None:
        raise ValueError(f"Unseated detail at {x:.3f}, {z:.3f}")
    return hit + normal * offset


def hwigyeom_forehead(tailor, surface, fit):
    points, tones = [], []
    for i in range(27):
        x = 0.059 * (2 * i / 26 - 1)
        for j, t in enumerate((0.0, 0.21, 0.55, 0.83, 1.0)):
            z = 1.564 + 0.002 * gaussian(x, 0, 0.039) + 0.021 * t
            points.append(project_front(surface, fit, x, z, 0.00138))
            dark = 0.119 + 0.018 * sin(pi * t) + 0.004 * (i % 3)
            tones.append((dark, dark * 0.88, dark * 0.78))
    faces = [
        (j * 5 + i, (j + 1) * 5 + i, (j + 1) * 5 + i + 1, j * 5 + i + 1) for j in range(26) for i in range(4)
    ]
    obj = tailor.part("Face Fit | forehead wrap edge", points, faces, head, lambda i, _p: tones[i])
    obj["face_fit_cover"] = True
    for side, tracks in (
        (
            -1,
            [
                (0.057, 1.589, 0.0055),
                (0.057, 1.574, 0.0065),
                (0.054, 1.558, 0.0052),
                (0.048, 1.542, 0.0018),
                (0.046, 1.532, 0.0003),
            ],
        ),
        (1, [(0.058, 1.586, 0.0053), (0.058, 1.573, 0.0057), (0.057, 1.557, 0.0033), (0.054, 1.545, 0.0004)]),
    ):
        points = []
        for x, z, w in tracks:
            for t in (-0.50, 0, 0.50):
                points.append(
                    project_front(surface, fit, side * (x + t * w), z, 0.0023 + (0.0012 if not t else 0))
                )
        faces = [
            (j * 3 + i, j * 3 + i + 1, (j + 1) * 3 + i + 1, (j + 1) * 3 + i)
            for j in range(len(tracks) - 1)
            for i in range(2)
        ]
        if side > 0:
            faces = [tuple(reversed(f)) for f in faces]
        obj = tailor.part(
            "Face Fit | temple lock " + str(side),
            points,
            faces,
            head,
            lambda i, _p: (0.096 + i % 3 * 0.018, 0.086 + i % 3 * 0.013, 0.076 + i % 3 * 0.011),
        )
        obj["face_fit_cover"] = True


def seat_seolo_hairline(tailor, surface):
    # Cover the narrow join behind the ear from the old cap to the new scalp.
    # Trace the existing hair silhouette and leave the pinna entirely below.
    stations = [
        (-0.042, 1.654),
        (-0.025, 1.653),
        (-0.012, 1.642),
        (0.001, 1.636),
        (0.016, 1.628),
        (0.031, 1.624),
        (0.046, 1.618),
        (0.056, 1.611),
    ]
    for side in (-1, 1):
        vertices = []
        paint = []
        for y, low in stations:
            for k, t in enumerate((0.0, 0.21, 0.47, 0.76, 1.0)):
                z = mix(low, 1.676, t)
                root = mix(y, -0.008, 0.58 * t**3)
                point, _, _, _ = surface.ray_cast(Vector((side * 0.30, root, z)), Vector((-side, 0, 0)), 0.40)
                if point is None:
                    point, _, _, _ = surface.find_nearest(Vector((side * 0.060, root, z)), 0.065)
                if point is None:
                    raise ValueError("No skin under the original temple hair")
                vertices.append(point + Vector((side * (0.0014 + 0.0010 * t), 0, 0)))
                shade = 0.014 * (1 - t) + 0.008 * sin(y * 138) + 0.003 * k
                paint.append((0.123 + shade, 0.109 + shade, 0.093 + shade))
        quads = [
            (j * 5 + i, (j + 1) * 5 + i, (j + 1) * 5 + i + 1, j * 5 + i + 1)
            for j in range(len(stations) - 1)
            for i in range(4)
        ]
        if side < 0:
            quads = [tuple(reversed(f)) for f in quads]
        obj = tailor.part(
            "Face Fit | temple hairline " + str(side), vertices, quads, head, lambda i, _p: paint[i]
        )
        obj["q3_region"] = "hair"


def split_hwigyeom(scene, rig):
    body = next(o for o in scene.objects if o.name.startswith("Hwigyeom | fitted 07 body"))
    # Apply the previous export reduction before cutting face islands. The
    # remaining garment topology therefore has the same reduction history.
    archive = bpy.data.scenes.new("Face Fit | original 07 source")
    archived_rig = rig.copy()
    archived_rig.data = rig.data.copy()
    archive.collection.objects.link(archived_rig)
    high = body.copy()
    high.data = body.data.copy()
    high.parent = archived_rig
    for modifier in high.modifiers:
        if modifier.type == "ARMATURE" and modifier.object == rig:
            modifier.object = archived_rig
    archive.collection.objects.link(high)
    bpy.context.view_layer.objects.active = body
    reduce = body.modifiers.new("Original export topology budget", "DECIMATE")
    reduce.ratio = 0.62
    reduce.use_collapse_triangulate = True
    bpy.ops.object.modifier_move_up(modifier=reduce.name)
    bpy.ops.object.modifier_apply(modifier=reduce.name)
    body["face_fit_keep_existing_detail"] = True

    mesh = bmesh.new()
    mesh.from_mesh(body.data)
    mesh.verts.ensure_lookup_table()
    pending = set(mesh.verts)
    discard = set()
    headwear = set()
    primary = 0
    while pending:
        todo = [pending.pop()]
        island = []
        while todo:
            vertex = todo.pop()
            island.append(vertex)
            for edge in vertex.link_edges:
                other = edge.other_vert(vertex)
                if other in pending:
                    pending.remove(other)
                    todo.append(other)
        z0 = min(v.co.z for v in island)
        z1 = max(v.co.z for v in island)
        lateral = max(abs(v.co.x) for v in island)
        front = min(v.co.y for v in island)
        ids = {v.index for v in island}
        if 1.40 < z0 < 1.50 and 1.78 < z1 < 1.83 and len(ids) > 450:
            discard.update(ids)
            primary += 1
        elif lateral < 0.052 and front < -0.106 and (1.656 < z0 < 1.70 or 1.53 < z0 < 1.614) and z1 < 1.713:
            discard.update(ids)
        elif 0.065 < lateral < 0.100 and 1.53 < z0 < 1.568 and 1.765 < z1 < 1.798:
            # Withdraw the two embedded 07 cords which duplicate the
            # current dedicated gat cords and intersect the new cheek.
            discard.update(ids)
        elif z0 > 1.53 and z1 > 1.62:
            headwear.update(ids)
            if lateral < 0.104 and 1.781 < z0 < 1.796 and z1 < 1.821:
                # Seat the existing outer gat band clear of the crown mesh.
                for v in island:
                    v.co.x *= 1.059
                    v.co.y = -0.029 + (v.co.y + 0.029) * 1.059
            elif len(ids) > 170 and lateral < 0.105 and z0 < 1.658:
                for v in island:
                    x, y, z = v.co
                    ear = blend(abs(x), 0.054, 0.084) * gaussian(y, -0.049, 0.028) * gaussian(z, 1.659, 0.026)
                    v.co.z += 0.023 * ear
                    v.co.y -= 0.021 * ear
                    clearance = (
                        blend(abs(x), 0.051, 0.071) * gaussian(y, -0.025, 0.047) * gaussian(z, 1.673, 0.034)
                    )
                    v.co.x *= 1 - 0.27 * clearance
    if primary != 1 or len(discard) < 850 or not headwear:
        raise ValueError("The expected face and headwear islands did not match")
    cover = body.copy()
    cover.data = body.data.copy()
    cover.name = "Hwigyeom | hair and gat"
    cover["face_fit_cover"] = True
    scene.collection.objects.link(cover)
    bmesh.ops.delete(mesh, geom=[v for v in mesh.verts if v.index not in headwear], context="VERTS")
    mesh.to_mesh(cover.data)
    mesh.free()
    mesh = bmesh.new()
    mesh.from_mesh(body.data)
    bmesh.ops.delete(
        mesh, geom=[v for v in mesh.verts if v.index in discard or v.index in headwear], context="VERTS"
    )
    mesh.to_mesh(body.data)
    mesh.free()
    return body.data.materials[0]


def skull_weights(z):
    turn = blend(z, 1.467, 1.525)
    neck = blend(z, 1.374, 1.463)
    return {"head": turn, "neck_01": (1 - turn) * neck, "spine_03": (1 - turn) * (1 - neck)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("input", "studio", "output"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.add_argument("--actor", choices=["seolo", "hwigyeom"], default="seolo")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    with args.studio.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != STUDIO_SHA:
            raise ValueError("Use the pinned CC0 Blender Studio blend")
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    points, faces, eyes = fit_source(args.studio)
    relax_nose_base(points, faces)
    crown = max(p.z for p in points)
    scene = bpy.context.scene
    rig = next(o for o in scene.objects if o.type == "ARMATURE")
    profile = SEOLO if args.actor == "seolo" else HWIGYEOM
    if args.actor == "seolo":
        original = scene.objects["Q3 | Refit anatomical head"]
        material = original.data.materials[0]
        for obj in tuple(scene.objects):
            if obj == original or obj.name.startswith(
                ("Q3 | Orbital", "Q3 | Gathered brow", "Q3 | Resting lip", "Q3v2 | Eyelid")
            ):
                bpy.data.objects.remove(obj, do_unlink=True)
    else:
        material = split_hwigyeom(scene, rig)
    fit = mapping(profile, crown)
    tailor = Tailor(rig, material)
    offset = profile["crown"] - SEOLO["crown"]
    skin = draw_skin(tailor, points, faces, fit, profile, lambda p: skull_weights(p.z - offset))
    for side, center in zip(("l", "r"), eyes):
        draw_eye(tailor, center, fit, profile, side)
    surface = skin_surface(skin)
    draw_brows(tailor, surface, fit, profile)
    if "scar" in profile:
        draw_scar(tailor, surface, fit, profile)
        seat_seolo_hairline(tailor, surface)
    if profile.get("beard"):
        hwigyeom_forehead(tailor, surface, fit)
    print("Edit face:", len(skin.data.vertices), len(skin.data.polygons), flush=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()), compress=True)


if __name__ == "__main__":
    main()

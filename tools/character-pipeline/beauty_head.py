"""Prepare and audition isolated human heads from the existing CC0 sources."""

import argparse
from hashlib import file_digest
from math import radians
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from face_fit import STUDIO_SHA, draw_eye
from face_fit_v3_blender import mesh_points, poly_faces
from q2_shape_seolo import Tailor
from review.render_face_fit import ANGLES, FRAMING, setup_camera

STUDIO_HEADS = {
    "sculpt": ("GEO-head_sculpting_realistic", ".sclera."),
    "stylized": ("GEO-head_stylized", ".eye."),
    "body": ("GEO-body_male_realistic", ".eye."),
    "body-female": ("GEO-body_female_realistic", ".eye."),
}


def studio_head(path, mode):
    with path.open("rb") as f:
        if file_digest(f, "sha256").hexdigest() != STUDIO_SHA:
            raise ValueError("Expected the pinned CC0 Studio asset bundle")
    name, suffix = STUDIO_HEADS[mode]
    with bpy.data.libraries.load(str(path.resolve())) as (source, target):
        target.objects = [name, name + suffix + "R", name + suffix + "L"]
    donor, *eyes = target.objects
    inverse = donor.matrix_basis.inverted()
    pivots = np.array([tuple(inverse @ eye.location) for eye in eyes])
    size = np.array(
        [tuple((mesh_points(eye).max(0) - mesh_points(eye).min(0)) * 0.5 * eye.scale.x) for eye in eyes]
    )
    points, faces = mesh_points(donor), poly_faces(donor)
    if mode in {"body", "body-female"}:
        cut = 1.346 if mode == "body" else 1.310
        faces = [f for f in faces if all(points[i, 2] > cut and abs(points[i, 0]) < 0.123 for i in f)]
        used = np.unique([i for f in faces for i in f])
        faces = [np.searchsorted(used, f).tolist() for f in faces]
        points = points[used]
        if mode == "body-female":
            # The displayed eye objects are laid out left of the symmetric
            # face centre in this asset. Keep their measured separation.
            pivots[:, 0] -= pivots[:, 0].mean()
    data = points, faces, pivots, size
    for obj in target.objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    return data


def hm08(path):
    data = np.load(path, allow_pickle=False)
    points = data["points"]
    quads = data["quads"]
    # Remove shoulders from the HM08 neck extraction.
    quads = quads[(np.abs(points[quads, 0]).max(1) < 0.109) & (points[quads, 2].min(1) > 0.528)]
    ids = np.unique(quads)
    return points[ids], np.searchsorted(ids, quads).tolist(), data["eyes"][::-1], np.full((2, 3), 0.0135)


def smoothstep(value, a, b):
    u = np.clip((value - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def actor_shape(points, pivots, actor):
    """Character-specific volume sculpt in actor space, before any portrait fit."""
    x, y, z = points.T
    eye = pivots.mean(0)
    forward = smoothstep(-y + eye[1], -0.088, -0.012)
    near_mouth = np.exp(-((x / 0.034) ** 2 + ((z - eye[2] + 0.067) / 0.024) ** 2)) * forward
    jaw_side = np.exp(-(((np.abs(x) - 0.050) / 0.024) ** 2) - ((z - eye[2] + 0.084) / 0.042) ** 2) * forward
    cheek = np.exp(-(((np.abs(x) - 0.054) / 0.025) ** 2) - ((z - eye[2] + 0.034) / 0.029) ** 2) * forward
    # Avoid bulbous lateral cheek and projected dentoalveolar pad in both
    # faces. Retain different jaw angles and jaw widths for the two actors.
    if actor == "seolo":
        return points + np.column_stack(
            (
                -np.sign(x) * (0.0025 * cheek + 0.0028 * jaw_side),
                0.0023 * near_mouth + 0.002 * cheek,
                0.0018 * jaw_side,
            )
        )
    return points + np.column_stack(
        (
            np.sign(x) * (0.0042 * jaw_side - 0.0014 * cheek),
            0.0020 * near_mouth + 0.0014 * cheek,
            -0.0021 * jaw_side,
        )
    )


def align(data, baseline, actor, mode):
    points, faces, pivots, radius = data
    center = pivots.mean(0)
    goal = baseline["pivots"].mean(0)
    crown = baseline["points"][:, 2].max()
    vertical = (crown - goal[2]) / (points[:, 2].max() - center[2])
    transverse = np.ptp(baseline["pivots"][:, 0]) / np.ptp(pivots[:, 0])
    depth = (0.041 if actor == "seolo" else 0.045) / (center[1] - points[:, 1].min())
    scale = np.array((transverse, depth, vertical))
    points = (points - center) * scale + goal
    pivots = (pivots - center) * scale + goal
    radius = radius * scale
    if mode == "stylized":
        # Preserve the donor's surrounding brow/orbit while bringing the wide
        # animated eye opening closer to the scale of the game head.
        for eye in pivots:
            d = points - eye
            influence = np.exp(-((d[:, 0] / 0.032) ** 4 + (d[:, 2] / 0.034) ** 4 + (d[:, 1] / 0.043) ** 4))
            points[:, 2] -= 0.28 * influence * d[:, 2]
        radius[:, 2] *= 0.72
    return actor_shape(points, pivots, actor), faces, pivots, radius


def save_head(points, faces, eyes, radii, actor):
    material = bpy.data.materials.new("Beauty | Review")
    tailor = Tailor(None, material)
    skin = tailor.part(
        "Beauty | neutral head", points, faces, lambda _i, _p: {}, lambda _i, _p: (0.73, 0.56, 0.47)
    )
    skin["face_fit_skin"] = True
    for i, (pivot, radius) in enumerate(zip(eyes, radii)):

        def fit(p, sculpt_lids=False):
            return Vector(pivot + (np.array(p) - pivot) * radius / 0.01345)

        draw_eye(tailor, Vector(pivot), fit, dict(eyeInset=0, eyeShift=(0, 0)), "rl"[i])
    return skin


def save_basis(mesh_path, output):
    """Four small signed controls on the selected head's own vertex order."""
    mesh = np.load(mesh_path, allow_pickle=False)
    points, pivot = mesh["points"], mesh["pivots"].mean(0)
    x, y, z = points.T
    height = z - pivot[2]
    front = smoothstep(pivot[1] - y, -0.033, 0.018)
    lateral = np.abs(x)
    jaw = np.exp(-(((lateral - 0.045) / 0.021) ** 2) - ((height + 0.091) / 0.034) ** 2) * front
    malar = np.exp(-(((lateral - 0.050) / 0.020) ** 2) - ((height + 0.032) / 0.022) ** 2) * front
    lip = np.exp(-((x / 0.033) ** 2) - ((height + 0.069) / 0.022) ** 2) * front
    nose = np.exp(-((x / 0.017) ** 2) - ((height + 0.038) / 0.028) ** 2) * front
    vectors = np.zeros((4, len(x), 3))
    vectors[0, :, 0] = np.sign(x) * jaw * 0.002
    vectors[1, :, 1] = malar * 0.0019
    vectors[2, :, 1] = lip * 0.0019
    vectors[3, :, 1] = nose * 0.0017
    np.savez_compressed(
        output,
        points=points,
        morphs=np.stack((-vectors, vectors), axis=1),
        names=np.array(["jawWidth", "malarDepth", "lipDepth", "noseDepth"]),
    )


def audition(input_path, actor, output):
    """Render bare heads for the first art review, with shared cameras."""
    bpy.ops.wm.open_mainfile(filepath=str(input_path.resolve()))
    scene = bpy.context.scene
    for obj in scene.objects:
        if obj.type == "ARMATURE":
            obj.data.pose_position = "REST"
        if obj.type in {"MESH", "CURVE"}:
            obj.hide_render = not (obj.get("face_fit_skin") or obj.get("face_fit_surface") == "eye")
    camera, shading = setup_camera(scene)
    scene.render.resolution_x = scene.render.resolution_y = 540
    shading.color_type = "SINGLE"
    shading.show_cavity = True
    shading.cavity_type = "WORLD"
    shading.cavity_ridge_factor = 0.66
    shading.cavity_valley_factor = 0.55
    center = Vector(FRAMING[actor][0])
    camera.data.ortho_scale = 0.326
    output.mkdir(parents=True, exist_ok=True)
    for view in ("front", "three-quarter", "side", "right"):
        yaw, pitch = map(radians, ANGLES[view])
        import math

        direction = Vector(
            (math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch))
        )
        camera.location = center + direction * 1.4
        camera.rotation_quaternion = (-direction).to_track_quat("-Z", "Y")
        scene.render.filepath = str(output / f"{view}.png")
        bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("actor", choices=("seolo", "hwigyeom"))
    parser.add_argument("--source", choices=(*STUDIO_HEADS, "mpfb"))
    for name in ("input", "baseline", "studio", "mpfb", "output", "renders", "basis-from"):
        parser.add_argument("--" + name, type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if args.basis_from:
        save_basis(args.basis_from, args.output)
        return
    if args.source:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        data = hm08(args.mpfb) if args.source == "mpfb" else studio_head(args.studio, args.source)
        points, faces, pivots, radius = align(
            data, np.load(args.baseline, allow_pickle=False), args.actor, args.source
        )
        skin = save_head(points, faces, pivots, radius, args.actor)
        skin["beauty_source"] = args.source
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()), compress=True)
    if args.renders:
        audition(args.input or args.output, args.actor, args.renders)


if __name__ == "__main__":
    main()

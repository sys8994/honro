"""Author neutral RPG head priors and tune the shipped FACE-FIT topology."""

import argparse
import json
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from beauty_head import save_head, smoothstep, studio_head
from face_fit import draw_brows
from face_fit_v3_blender import mesh_points, poly_faces, surface
from face_fit_v4_blender import actor_parts, unpainted_head, vertex_colors, write_points
from paint_face_v4 import write_colors
from q2_shape_seolo import Tailor

PROFILES = Path(__file__).resolve().parents[2] / "art/characters3d/aesthetic-priors/profiles.json"


def shape_head(points, faces, eyes, radii, controls):
    """Soft local morphs in metres, with tangent motion on the eyelids."""
    c = {key: value * 0.001 for key, value in controls.items()}
    x, y, z = points.T
    focus = eyes.mean(0)
    age_height = z - focus[2]
    s = np.abs(x)
    front = smoothstep(focus[1] - y, -0.075, 0.013)
    # Blend into the unchanged neck and hairline with a clear lateral falloff.
    editable = (1 - smoothstep(s, 0.060, 0.082)) * smoothstep(age_height, -0.132, -0.103)
    editable *= 1 - smoothstep(age_height, 0.019, 0.047)
    shape = points.copy()
    cheek = np.exp(-(((s - 0.049) / 0.021) ** 2) - ((age_height + 0.032) / 0.021) ** 2) * front
    underside = np.exp(-(((s - 0.048) / 0.024) ** 2) - ((age_height + 0.056) / 0.025) ** 2) * front
    jaws = np.exp(-(((s - 0.050) / 0.022) ** 2) - ((age_height + 0.091) / 0.023) ** 2) * front
    chin = np.exp(-(((s - 0.018) / 0.022) ** 2) - ((age_height + 0.109) / 0.022) ** 2) * front
    chin_tip = np.exp(-((s / 0.025) ** 2) - ((age_height + 0.105) / 0.017) ** 2) * front
    mouth = np.exp(-((s / 0.036) ** 2) - ((age_height + 0.065) / 0.023) ** 2) * front
    upper_lip = np.exp(-((s / 0.027) ** 2) - ((age_height + 0.062) / 0.0065) ** 2) * front
    mouth_side = np.exp(-(((s - 0.023) / 0.017) ** 2) - ((age_height + 0.067) / 0.015) ** 2) * front
    nose = np.exp(-(((s - 0.013) / 0.010) ** 2) - ((age_height + 0.038) / 0.015) ** 2) * front

    shape[:, 0] += (
        np.sign(x)
        * editable
        * (
            c["malarWidth"] * cheek
            + c["jawWidth"] * jaws
            + c["chinWidth"] * chin
            + c["mouthWidth"] * mouth_side
            + c["noseWidth"] * nose
        )
    )
    shape[:, 1] += editable * (
        c["mouthSetback"] * mouth
        + c["upperLipSetback"] * upper_lip
        - c["cheekSupport"] * underside
        - c["malarProjection"] * cheek
        - c["chinProjection"] * chin_tip
    )
    shape[:, 2] += editable * c["chinLift"] * chin_tip

    # Fair the front of the malar plane across its lower-orbit transition.
    # Do not smooth the lip rim, nostrils, pinna, or contact edge of the eye.
    wrapped = (points[None, :, :] - eyes[:, None, :]) / radii[:, None, :]
    near_globe = np.min(np.abs(np.linalg.norm(wrapped, axis=2) - 1), axis=0)
    mask = editable * np.maximum(cheek, underside) * smoothstep(s, 0.031, 0.050)
    mask *= smoothstep(near_globe, 0.12, 0.45)
    pairs = sorted({tuple(sorted((a, b))) for f in faces for a, b in zip(f, (*f[1:], f[0]))})
    l, r = np.asarray(pairs).T
    row, col = np.r_[l, r], np.r_[r, l]
    length = np.maximum(np.linalg.norm(points[row] - points[col], axis=1), 0.0007)
    weight = 1 / length
    total = np.bincount(row, weights=weight, minlength=len(points))
    for _ in range(4):
        center = np.column_stack(
            [np.bincount(row, weights=weight * shape[col, j], minlength=len(points)) for j in range(3)]
        )
        shape += 0.30 * mask[:, None] * (center / np.maximum(total[:, None], 1) - shape)

    # Keep eyelid points at the same radial clearance from their globe.
    # Opening is adjusted around the central rim, outer canthus and lower lid.
    for side, (eye, radius) in enumerate(zip(eyes, radii)):
        d = shape - eye
        xx, yy, zz = d.T
        shell = np.linalg.norm(d / radius, axis=1)
        contact = (1 - smoothstep(np.abs(shell - 1), 0.11, 0.31)) * smoothstep(-yy, 0.001, 0.006)
        across = 1 - smoothstep(np.abs(xx), 0.005, 0.018)
        outer = smoothstep(xx * (-1 if side == 0 else 1), 0.003, 0.013)
        lid = np.exp(-(((np.abs(zz) - 0.0046) / 0.0054) ** 2))
        move = (
            contact
            * lid
            * (across * np.where(zz >= 0, c["upperLidLift"], c["lowerLidLift"]) + outer * c["outerLidTilt"])
        )
        valid = (np.abs(move) > 1e-7) & (yy < -0.001)
        z_next = zz[valid] + move[valid]
        available = yy[valid] ** 2 + (zz[valid] * radius[1] / radius[2]) ** 2
        target = available - (z_next * radius[1] / radius[2]) ** 2
        okay = np.flatnonzero(valid)[target > 1e-7]
        shape[okay, 1] = eye[1] - np.sqrt(target[target > 1e-7])
        shape[okay, 2] = eye[2] + z_next[target > 1e-7]
    return shape


def socket_clearance(points, eyes, radii):
    local = (points[None, :, :] - eyes[:, None, :]) / radii[:, None, :]
    signed = (np.linalg.norm(local, axis=2) - 1) * radii.min(axis=1)[:, None]
    return signed


def eye_points(objects):
    meshes = np.asarray([mesh_points(o) for o in objects])
    eyes = (meshes.min(1) + meshes.max(1)) * 0.5
    radii = (meshes.max(1) - meshes.min(1)) * 0.5
    return eyes, radii


def seat_face_details(scene, old, new, faces):
    prior, edited = surface(old, faces), surface(new, faces)
    direction = Vector((0, 1, 0))
    for obj in scene.objects:
        if obj.type != "MESH" or not obj.name.startswith(
            ("Face Fit | eyebrow", "Face Fit | healed cheek scar")
        ):
            continue
        for v in obj.data.vertices:
            x, y, z = v.co
            ray = Vector((x, -0.43, z))
            p, _, _, _ = prior.ray_cast(ray, direction, 0.55)
            q, _, _, _ = edited.ray_cast(ray, direction, 0.55)
            if p is not None and q is not None and abs(y - p.y) < 0.012:
                v.co.y += q.y - p.y
        obj.data.update()


def tint(weights, source, color):
    return source + weights[:, None] * (np.asarray(color) - source)


def style_actor(scene, skin, globes, points, eyes, radii, actor, bare):
    x, y, z = points.T
    focus = eyes.mean(0)
    dz = z - focus[2]
    s = np.abs(x)
    forward = smoothstep(focus[1] - y, 0.004, 0.031)
    base = vertex_colors(skin)
    mask = (1 - smoothstep(s, 0.059, 0.075)) * smoothstep(dz, -0.131, -0.103)
    mask *= 1 - smoothstep(dz, 0.037, 0.065)
    # Use a controlled chroma gradient across the face instead of a flat
    # mask in portrait space. Restore the original nape and ear palette.
    cheek = np.exp(-(((s - 0.048) / 0.030) ** 2) - ((dz + 0.040) / 0.037) ** 2)
    bare = tint(
        0.16 * cheek * forward, bare, (0.626, 0.471, 0.411) if actor == "seolo" else (0.649, 0.467, 0.379)
    )
    # Keep a small darker margin above the orbit with a soft under-eye transition.
    radius_x = radii[:, 0].mean()
    upper_rim = np.exp(-(((s - np.abs(eyes[:, 0]).mean()) / radius_x) ** 4) - ((dz - 0.0048) / 0.0027) ** 2)
    bare = tint(0.19 * upper_rim * forward, bare, (0.330, 0.229, 0.190))
    lips = np.exp(-((s / 0.026) ** 6) - ((dz + 0.066) / 0.0077) ** 4) * forward
    lip_tone = (0.585, 0.389, 0.342) if actor == "seolo" else (0.571, 0.364, 0.302)
    bare = tint(0.48 * lips, bare, lip_tone)
    if actor == "hwigyeom":
        taper = 1 - smoothstep(s, 0.018, 0.031)
        lip_z = -0.0645 - 0.010 * smoothstep(s, 0.010, 0.032)
        band = np.exp(-(((dz - lip_z - 0.0064) / 0.0032) ** 2))
        moustache_front = smoothstep(focus[1] - y, -0.004, 0.015)
        moustache = band * taper * moustache_front * smoothstep(s, 0.001, 0.005)
        moustache *= smoothstep(dz - lip_z, 0.0007, 0.0024)
        # Chin and the short jaw beard are distinct regions. Their gradients
        # overlap along the mandible and end forward of the ear.
        rear = smoothstep(y, focus[1] - 0.020, focus[1] + 0.047)
        jaw = np.exp(-(((dz + 0.109 - 0.015 * rear) / 0.0075) ** 2))
        jaw *= smoothstep(s, 0.009, 0.037) * smoothstep(y, focus[1] - 0.048, focus[1] - 0.015)
        jaw *= 1 - smoothstep(y, focus[1] + 0.038, focus[1] + 0.063)
        chin_front = smoothstep(focus[1] - y, -0.009, 0.014)
        chin = np.exp(-((s / 0.023) ** 4) - ((dz + 0.111) / 0.0108) ** 2) * chin_front
        soul = np.exp(-((s / 0.009) ** 2) - ((dz + 0.089) / 0.0055) ** 2) * forward
        grain = 0.94 + 0.06 * np.sin(675 * x + 1039 * z + 405 * y)
        jaw_beard = 1 - (1 - 0.65 * jaw) * (1 - 0.71 * chin)
        density = np.maximum.reduce([0.89 * moustache, jaw_beard, 0.46 * soul]) * grain
        bare = tint(density, bare, (0.202, 0.146, 0.105))
    write_colors(skin, tint(mask, base, bare))
    for globe, eye in zip(globes, eyes):
        color = vertex_colors(globe)
        pos = mesh_points(globe) - eye
        white = color.mean(1) > 0.40
        shade = smoothstep(pos[:, 2], 0.0007, 0.010) * white
        color[:, 0] -= 0.065 * shade
        color[:, 1] -= 0.070 * shade
        color[:, 2] -= 0.073 * shade
        write_colors(globe, np.clip(color, 0, 1))
    for brow in scene.objects:
        if brow.type == "MESH" and brow.get("face_fit_surface") == "eyebrow":
            color = vertex_colors(brow)
            wash = 0.16 if actor == "seolo" else 0.11
            write_colors(brow, tint(np.full(len(color), wash), color, (0.314, 0.230, 0.178)))


def save(output):
    bpy.context.preferences.filepaths.save_version = 0
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output.resolve()), compress=True)


def standard(args, profile):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    points, faces, eyes, radii = studio_head(args.studio, profile["source"])
    center = eyes.mean(0)
    scale = np.array(
        (
            profile["eyeSeparationMm"] * 0.001 / np.ptp(eyes[:, 0]),
            profile["noseProjectionMm"] * 0.001 / (center[1] - points[:, 1].min()),
            profile["eyeToCrownMm"] * 0.001 / (points[:, 2].max() - center[2]),
        )
    )
    pivot = np.array((0.0, -0.105, 1.610))
    points = (points - center) * scale + pivot
    eyes = (eyes - center) * scale + pivot
    radii *= scale
    tuned = shape_head(points, faces, eyes, radii, profile["shape"])
    head = save_head(points, faces, eyes, radii, args.standard)
    head.shape_key_add(name="Studio neutral")
    refined = head.shape_key_add(name="Aesthetic Prior")
    refined.data.foreach_set("co", tuned.astype(np.float32).ravel())
    refined.value = 1
    palette = np.asarray(profile["skin"])
    colors = np.tile(palette, (len(points), 1))
    write_colors(head, colors)
    head["studio_asset"] = profile["source"]
    head["profile"] = args.standard
    face_surface = surface(tuned, faces)
    width = {"male-young": 0.0041, "male-mature": 0.0050, "female-adult": 0.0032}[args.standard]
    brow = [
        (x, pivot[2] + z, width * w)
        for x, z, w in (
            (0.010, 0.012, 0.49),
            (0.018, 0.014, 0.95),
            (0.027, 0.016, 1.0),
            (0.036, 0.017, 0.90),
            (0.044, 0.017, 0.72),
            (0.052, 0.0155, 0.45),
            (0.059, 0.0125, 0.12),
        )
    ]
    draw_brows(
        Tailor(None, head.data.materials[0]),
        face_surface,
        lambda q: q,
        {"skin": palette, "brow": (0.204, 0.137, 0.105), "browLine": brow},
    )
    scene = bpy.context.scene
    scene["aestheticStandard"] = args.standard
    collection = bpy.data.collections.new(args.standard.replace("-", " ").title())
    scene.collection.children.link(collection)
    for obj in tuple(scene.collection.objects):
        collection.objects.link(obj)
        scene.collection.objects.unlink(obj)
    collection.asset_mark()
    save(args.output)


def tune(args, profile):
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    scene, skin, globes = actor_parts()
    points, faces = mesh_points(skin), poly_faces(skin)
    eyes, radii = eye_points(globes)
    shape = shape_head(points, faces, eyes, radii, profile["shape"])
    bare = unpainted_head(args.studio, args.actor, np.load(args.neutral_basis, allow_pickle=False)["points"])
    seat_face_details(scene, points, shape, faces)
    write_points(skin, shape)
    style_actor(scene, skin, globes, shape, eyes, radii, args.actor, bare)
    skin["aestheticPrior"] = profile["prior"]
    skin.data.calc_loop_triangles()
    tri = np.asarray([tuple(t.vertices) for t in skin.data.loop_triangles])

    def normals(form):
        a, b, c = form[tri].transpose(1, 0, 2)
        return np.cross(b - a, c - a)

    old, new = normals(points), normals(shape)
    near = socket_clearance(points, eyes, radii)
    changed = socket_clearance(shape, eyes, radii) - near
    eyes_max = float(np.abs(changed[np.abs(near) < 0.0013]).max() * 1000)
    area = np.linalg.norm(old, axis=1) > 1e-6
    stats = dict(
        profile=profile["prior"],
        vertexCount=len(points),
        maxDisplacementMm=float(np.linalg.norm(shape - points, axis=1).max() * 1000),
        flippedTriangles=int(np.count_nonzero(area & ((old * new).sum(1) < 0))),
        eyeClearanceDeltaMaxMm=eyes_max,
        collarMaxMm=float(
            np.linalg.norm((shape - points)[points[:, 2] < eyes[:, 2].mean() - 0.132], axis=1).max() * 1000
        ),
    )
    if args.report:
        args.report.write_text(json.dumps(stats, indent=2) + "\n")
    save(args.output)


def main():
    profiles = json.loads(PROFILES.read_text())
    cli = argparse.ArgumentParser(description=__doc__)
    mode = cli.add_mutually_exclusive_group(required=True)
    mode.add_argument("--standard", choices=profiles["standards"])
    mode.add_argument("--actor", choices=profiles["actors"])
    cli.add_argument("--studio", type=Path, required=True)
    cli.add_argument("--output", type=Path, required=True)
    for n in ("input", "neutral-basis", "report"):
        cli.add_argument("--" + n, type=Path)
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if args.standard:
        standard(args, profiles["standards"][args.standard])
    else:
        if not args.input or not args.neutral_basis:
            cli.error("--actor requires --input and --neutral-basis")
        tune(args, profiles["actors"][args.actor])


if __name__ == "__main__":
    main()

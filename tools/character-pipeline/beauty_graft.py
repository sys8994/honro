"""Graft a selected Beauty First head above the actor's existing neck."""

import argparse
import json
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

from beauty_head import smoothstep
from face_fit import HWIGYEOM, PROTECTED, SEOLO, draw_brows, seat_seolo_hairline, skull_weights
from face_fit_v3_blender import mesh_points, paint_lookup, poly_faces, reseat, surface
from face_fit_v4_blender import actor_parts, vertex_colors
from q2_shape_seolo import Tailor, head

NECK = {"seolo": 1.449, "hwigyeom": 1.525}


def cut(points, faces, height, keep_top):
    data = bpy.data.meshes.new("Neck cut")
    data.from_pydata(points, [], faces)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.bisect_plane(
        bm,
        geom=[*bm.verts, *bm.edges, *bm.faces],
        dist=0.00001,
        plane_co=(0, 0, height),
        plane_no=(0, 0, 1),
        clear_inner=keep_top,
        clear_outer=not keep_top,
    )
    bpy.data.meshes.remove(data)
    bm.verts.index_update()
    positions = np.asarray([tuple(v.co) for v in bm.verts])
    trimmed = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return positions, trimmed


def hair_shell(scene):
    points, faces = [], []
    for obj in scene.objects:
        if obj.type != "MESH" or not (
            "Directed scalp planes" in obj.name or obj.name == "Hwigyeom | hair and gat"
        ):
            continue
        faces.extend(tuple(i + len(points) for i in face) for face in poly_faces(obj))
        points.extend(mesh_points(obj))
    if not faces:
        raise ValueError("The actor's original scalp cover is absent")
    return surface(points, faces)


def seat_scalp(points, eye, old_surface, cover):
    """Seat the hidden crown and back of the skull under the original wrap."""
    output = points.copy()
    for i, p in enumerate(output):
        x, y, z = p
        cap = smoothstep(z, eye[2] + 0.026, eye[2] + 0.069)
        back = smoothstep(y, eye[1] + 0.067, eye[1] + 0.114)
        weight = max(cap, back * smoothstep(z, eye[2] - 0.058, eye[2] + 0.024))
        anchor = Vector((0, eye[1] + 0.077, z))
        ray = Vector((x, y, z)) - anchor
        if ray.length < 0.001:
            continue
        unit = ray.normalized()
        hit, _, _, distance = old_surface.ray_cast(anchor, unit, 0.235)
        if hit is not None and ray.length > distance - 0.0008:
            output[i] -= np.array(unit) * weight * min(0.029, ray.length - distance + 0.0008)
        if z > eye[2] + 0.018 and y > eye[1] + 0.045:
            at, _, _, depth = cover.ray_cast(anchor, unit, 0.235)
            allowance = smoothstep(z, eye[2] + 0.018, eye[2] + 0.032)
            if at is not None and depth > 0.022 and ray.length - depth < 0.029:
                seated = np.linalg.norm(output[i] - np.array(anchor))
                penetration = max(0, seated - depth + 0.0013)
                output[i] -= np.array(unit) * allowance * penetration
    return output


def join_neck(old, old_faces, new, new_faces, height, old_surface):
    upper_z = height + 0.010
    lower, lower_faces = cut(old, old_faces, height, False)
    upper, upper_faces = cut(new, new_faces, upper_z, True)
    # Match the incoming donor ring to the original neck in its own horizontal
    # frame. Blend out above the join before reaching the visible jaw.
    ring = lower[np.abs(lower[:, 2] - height) < 0.00005]
    if len(ring) < 5:
        raise ValueError("The authored neck has no continuous joining ring")
    center = ring[:, :2].mean(0)
    for p in upper:
        weight = 1 - smoothstep(p[2], upper_z + 0.003, upper_z + 0.041)
        if weight < 0.01:
            continue
        direction = p[:2] - center
        length = np.linalg.norm(direction)
        if length < 0.001:
            continue
        direction /= length
        _, _, _, hit = old_surface.ray_cast(Vector((*center, p[2])), Vector((*direction, 0)), 0.21)
        if hit is not None:
            p[:2] += (hit - length) * weight * direction
    offset = len(lower)
    rows = np.concatenate([lower, upper])
    faces = lower_faces + [tuple(i + offset for i in f) for f in upper_faces]
    data = bpy.data.meshes.new("Neck joined")
    data.from_pydata(rows, [], faces)
    bm = bmesh.new()
    bm.from_mesh(data)
    edges = [
        edge
        for edge in bm.edges
        if edge.is_boundary
        and any(all(abs(v.co.z - z) < 0.00005 for v in edge.verts) for z in (height, upper_z))
    ]
    bridge = bmesh.ops.bridge_loops(bm, edges=edges)
    if not bridge["faces"] or any(e.is_boundary for e in edges):
        raise ValueError("The fitted neck rim failed to connect")
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bpy.data.meshes.remove(data)
    bm.verts.index_update()
    points = np.asarray([tuple(v.co) for v in bm.verts])
    faces = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return points, faces


def lip_height(curve, x):
    order = np.argsort(curve[:, 0])
    return np.interp(x, curve[order, 0], curve[order, 2])


def facial_palette(points, eyes, features, actor):
    x, y, z = points.T
    eye = eyes.mean(0)
    p = HWIGYEOM if actor == "hwigyeom" else SEOLO
    colors = np.tile(p["skin"], (len(points), 1))

    def tint(tone, amount):
        colors[:] = colors * (1 - amount[:, None]) + np.array(tone) * amount[:, None]

    seal = np.asarray(features["lip_seam_upper"])
    ridge = np.asarray(features["upper_lip"])
    foot = np.asarray(features["lower_lip"])
    mid_x = 0.5 * (seal[:, 0].min() + seal[:, 0].max())
    half = 0.5 * np.ptp(seal[:, 0])
    fade = 1 - smoothstep(np.abs(x - mid_x), half - 0.006, half + 0.004)
    forward = smoothstep(eye[1] - y, 0.011, 0.022)
    up, down = lip_height(ridge, x), lip_height(foot, x)
    lips = smoothstep(z, down - 0.0017, down + 0.0007) * (1 - smoothstep(z, up - 0.001, up + 0.0017))
    tint((0.49, 0.305, 0.265) if actor == "seolo" else (0.47, 0.29, 0.235), 0.42 * lips * fade * forward)
    cheek = np.exp(-(((np.abs(x) - 0.051) / 0.033) ** 2) - ((z - eye[2] + 0.031) / 0.047) ** 2)
    tint((0.64, 0.438, 0.366), 0.22 * cheek * smoothstep(eye[1] - y, -0.055, 0.015))
    upper_lid = np.concatenate([np.asarray(features[n]) for n in ("near_upper", "far_upper")])
    for half in (upper_lid[upper_lid[:, 0] < 0], upper_lid[upper_lid[:, 0] > 0]):
        if len(half):
            dist = np.linalg.norm(points[:, None, :] - half[None, :, :], axis=-1).min(axis=1)
            tint((0.40, 0.258, 0.213), 0.27 * (1 - smoothstep(dist, 0.001, 0.004)))
    if actor == "hwigyeom":
        lip = lip_height(ridge, np.abs(x) * np.sign(mid_x or 1))
        side = np.abs(x)
        fade = (1 - smoothstep(side, 0.017, 0.032)) * smoothstep(side, 0.0018, 0.005)
        off = z - lip
        mustache = smoothstep(off, 0.0015, 0.0032) * (1 - smoothstep(off, 0.007, 0.010)) * fade * forward
        tint((0.235, 0.174, 0.134), 0.34 * mustache)
        # Define beard on the actual actor-local chin and mandible, so the
        # boundary follows a real surface behind the portrait plane.
        rear = smoothstep(y, eye[1] - 0.001, eye[1] + 0.093)
        jaw_height = z - eye[2] + 0.110 - 0.036 * rear
        jaw = np.exp(-((jaw_height / (0.0085 + 0.002 * (1 - rear))) ** 2))
        jaw *= smoothstep(side, 0.009, 0.029) * smoothstep(y, eye[1] - 0.034, eye[1] - 0.006)
        jaw *= 1 - smoothstep(y, eye[1] + 0.070, eye[1] + 0.097)
        chin = np.exp(-((side / 0.023) ** 4) - ((z - eye[2] + 0.110) / 0.015) ** 2) * forward
        grain = 0.92 + 0.07 * np.sin(z * 1250 + x * 530 + y * 280)
        tint((0.285, 0.210, 0.163), 0.78 * np.maximum(jaw, chin) * grain)
    return colors


def reduce_hidden_skin(obj, eye, actor, original_triangles):
    # Blender's protected collapse vetoes edges with a zero group weight.
    # The facial loops and collar therefore stay outside the reduction zone.
    crown_height, rear_depth = (0.043, 0.086) if actor == "seolo" else (0.019, 0.065)
    group = obj.vertex_groups.new(name="Beauty | covered scalp")
    for v in obj.data.vertices:
        _, y, z = v.co
        if (
            z > eye[2] + crown_height
            and y > eye[1] + 0.006
            or (y > eye[1] + rear_depth and z > eye[2] - 0.052)
        ):
            group.add([v.index], 1, "REPLACE")
    obj.data.calc_loop_triangles()
    allowance = 110 if actor == "seolo" else 222
    ratio = (original_triangles - allowance) / len(obj.data.loop_triangles)
    if ratio < 1:
        modifier = obj.modifiers.new("Beauty | reduce covered scalp", "DECIMATE")
        modifier.ratio = ratio
        modifier.vertex_group = group.name
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_move_up(modifier=modifier.name)
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    temporary = obj.vertex_groups.get("Beauty | covered scalp")
    if temporary is not None:
        obj.vertex_groups.remove(temporary)


def seat_lids(points, globes, actor):
    """Narrow the primary gaze by moving the upper rim along the same globe."""
    for globe, _, _ in globes:
        lo, hi = globe.min(0), globe.max(0)
        eye = (lo + hi) * 0.5
        radius = (hi - lo) * 0.5
        d = points - eye
        x, y, z = d.T
        distance = np.abs(np.linalg.norm(d / radius, axis=1) - 1)
        contact = 1 - smoothstep(distance, 0.08, 0.35)
        face = smoothstep(-y, 0.001, 0.006)
        outer = 1 - smoothstep(np.abs(x), 0.006, 0.018)
        upper = np.exp(-(((z - 0.0058) / 0.0052) ** 2)) * smoothstep(z, 0.0015, 0.003)
        lower = np.exp(-(((z + 0.0046) / 0.0035) ** 2)) * (1 - smoothstep(z, -0.003, -0.001))
        change = (
            contact * face * outer * (0.00032 * lower - (0.00127 if actor == "seolo" else 0.00155) * upper)
        )
        move = np.abs(change) > 1e-7
        ratio = radius[1] / radius[2]
        before = y[move] ** 2 + (z[move] * ratio) ** 2
        z_after = z[move] + change[move]
        shell_y = -np.sqrt(np.maximum(1e-7, before - (z_after * ratio) ** 2))
        points[move, 1] = eye[1] + shell_y
        points[move, 2] = eye[2] + z_after


def moustache_ribbons(tailor, head_surface, features):
    upper = np.asarray(features["upper_lip"])
    for side in (-1, 1):
        coords = []
        tones = []
        for t in np.linspace(0, 1, 11):
            x = side * (0.004 + 0.025 * t)
            # Run outward from the philtrum, clear the vermilion, and taper.
            actual = lip_height(upper, x)
            mean = 0.5 * (actual + lip_height(upper, -x))
            height = max(actual + 0.0038, mean + 0.0057 - 0.0019 * t)
            width = 0.0039 * np.sin(np.pi * (0.13 + 0.87 * t)) ** 0.62 + 0.00019
            for f in (-0.5, -0.14, 0.21, 0.5):
                ray = Vector((x, -0.40, height + f * width))
                p, normal, _, _ = head_surface.ray_cast(ray, Vector((0, 1, 0)), 0.37)
                if p is None:
                    raise ValueError("Mustache guide misses the authored philtrum")
                coords.append(p + normal * 0.00071)
                blend = (0.45 if abs(f) > 0.45 else 0.88) * (1 - 0.76 * t**4)
                tones.append(
                    tuple(
                        a * (1 - blend) + b * blend for a, b in zip(HWIGYEOM["skin"], (0.247, 0.175, 0.133))
                    )
                )
        faces = [
            (j * 4 + k, (j + 1) * 4 + k, (j + 1) * 4 + k + 1, j * 4 + k + 1)
            for j in range(10)
            for k in range(3)
        ]
        grooming = tailor.part(
            f"Beauty | mustache {side}",
            coords,
            faces if side < 0 else [f[::-1] for f in faces],
            head,
            lambda i, _: tones[i],
        )
        grooming["face_fit_surface"] = "groom"


def append_head(path):
    with bpy.data.libraries.load(str(path.resolve())) as (source, dest):
        dest.objects = [
            n for n in source.objects if n.startswith(("Beauty | neutral head", "Face Fit | eye "))
        ]
    head_obj = next(o for o in dest.objects if o.name.startswith("Beauty | neutral head"))
    eyes = sorted((o for o in dest.objects if o is not head_obj), key=lambda o: mesh_points(o)[:, 0].mean())
    assert len(eyes) == 2
    data = mesh_points(head_obj), poly_faces(head_obj)
    globes = [(mesh_points(o), poly_faces(o), vertex_colors(o)) for o in eyes]
    for o in dest.objects:
        bpy.data.objects.remove(o, do_unlink=True)
    return data, globes


def integrate(actor, candidate, fit, output):
    scene, old_skin, original_eyes = actor_parts()
    old, old_faces = mesh_points(old_skin), poly_faces(old_skin)
    old_skin.data.calc_loop_triangles()
    original_triangles = len(old_skin.data.loop_triangles)
    (new, new_faces), globes = append_head(candidate)
    seat_lids(new, globes, actor)
    eye_centers = np.asarray([(p.min(0) + p.max(0)) * 0.5 for p, _, _ in globes])
    rig = next(obj for obj in scene.objects if obj.type == "ARMATURE")
    tailor = Tailor(rig, old_skin.data.materials[0])
    old_surface = surface(old, old_faces)
    lookup = paint_lookup(old_skin, old)
    fitted = seat_scalp(new, eye_centers.mean(0), old_surface, hair_shell(scene))
    points, faces = join_neck(old, old_faces, fitted, new_faces, NECK[actor], old_surface)
    colors = facial_palette(points, eye_centers, fit["featureCurvesM"], actor)
    weight_offset = HWIGYEOM["crown"] - SEOLO["crown"] if actor == "hwigyeom" else 0
    new_skin = tailor.part(
        "Beauty | grafted face",
        points,
        faces,
        lambda _i, p: skull_weights(p.z - weight_offset),
        lambda i, p: lookup(i, p) if p.z <= NECK[actor] + 0.00008 else colors[i],
    )
    new_skin["face_fit_skin"] = True
    new_skin["face_fit_input"] = candidate.name
    protection = new_skin.vertex_groups.new(name=PROTECTED)
    for vertex in new_skin.data.vertices:
        _, y, z = vertex.co
        if eye_centers[:, 2].mean() - 0.126 < z < eye_centers[:, 2].mean() + 0.035 and y < -0.070:
            protection.add([vertex.index], 1, "REPLACE")

    reduce_hidden_skin(new_skin, eye_centers.mean(0), actor, original_triangles)

    for obj in (*original_eyes, *(o for o in scene.objects if o.get("face_fit_surface") == "eyebrow")):
        bpy.data.objects.remove(obj, do_unlink=True)
    for side, (rows, polys, palette) in zip("rl", globes):
        whites = palette.mean(axis=1) > 0.42
        palette[whites] *= (0.96, 0.95, 0.94)
        eye = tailor.part("Face Fit | eye " + side, rows, polys, head, lambda i, _p: palette[i])
        eye["face_fit_surface"] = "eye"
    reseat(scene, old, old_faces, points, faces)
    bpy.data.objects.remove(old_skin, do_unlink=True)
    z = eye_centers[:, 2].mean()
    w = 0.0047 if actor == "seolo" else 0.0057
    inner = (0.009, 0.0065, 0.48) if actor == "hwigyeom" else (0.009, 0.010, 0.48)
    brow = [
        (x, z + h, w * s)
        for x, h, s in (
            inner,
            (0.016, 0.0105, 0.98),
            (0.026, 0.0137, 1),
            (0.037, 0.0165, 0.91),
            (0.046, 0.0178, 0.71),
            (0.055, 0.016, 0.47),
            (0.061, 0.0125, 0.13),
        )
    ]
    profile = dict(
        SEOLO if actor == "seolo" else HWIGYEOM,
        browLine=brow,
        brow=(0.19, 0.13, 0.10) if actor == "seolo" else (0.16, 0.107, 0.078),
    )
    updated = surface(points, faces)
    draw_brows(tailor, updated, lambda p: p, profile)
    if actor == "seolo":
        for obj in tuple(scene.objects):
            if obj.name.startswith("Face Fit | temple hairline"):
                bpy.data.objects.remove(obj, do_unlink=True)
        seat_seolo_hairline(tailor, updated)
    else:
        moustache_ribbons(tailor, updated, fit["featureCurvesM"])
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output.resolve()), compress=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("actor", choices=NECK)
    for k in ("input", "candidate", "fit", "output"):
        parser.add_argument("--" + k, type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    integrate(args.actor, args.candidate, json.loads(args.fit.read_text()), args.output)


if __name__ == "__main__":
    main()

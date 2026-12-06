"""Build or update an editable head on the existing campaign actor in Blender."""

import argparse
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from face_fit import (
    HWIGYEOM,
    SEOLO,
    STUDIO_SHA,
    fit_source,
    fitted_skin_topology,
    mapping,
    relax_nose_base,
    skull_weights,
)
from q2_shape_seolo import Tailor
import hashlib

STUDIO_CONTROLS = {
    "jawWidth": 0.13,
    "jawAngle": 0.14,
    "chinDepth": 0.009,
    "chinHeight": 0.011,
    "malarDepth": 0.009,
    "malarWidth": 0.009,
    "malarHeight": 0.009,
    "lowerCheek": 0.009,
    "mouthDepth": 0.011,
    "mouthWidth": 0.22,
    "mouthHeight": 0.006,
    "lipRoll": 0.003,
    "noseWidth": 0.095,
    "noseTipDepth": 0.008,
    "outerLid": 0.005,
    "upperLid": 0.006,
    "lowerLid": 0.005,
}


def mesh_points(obj):
    data = np.empty(3 * len(obj.data.vertices), dtype=np.float32)
    obj.data.vertices.foreach_get("co", data)
    return data.reshape(-1, 3).astype(float)


def surface(points, faces):
    return BVHTree.FromPolygons([Vector(p) for p in points], faces)


def poly_faces(obj):
    return [tuple(face.vertices) for face in obj.data.polygons]


def paint_lookup(obj, points):
    tree = KDTree(len(points))
    for i, coordinate in enumerate(points):
        tree.insert(coordinate, i)
    tree.balance()
    colors = np.zeros((len(points), 3))
    layer = obj.data.color_attributes.active_color.data
    for loop in obj.data.loops:
        colors[loop.vertex_index] = layer[loop.index].color_srgb[:3]

    def sample(_index, coordinate):
        nearest = tree.find_n(coordinate, 3)
        weights = np.asarray([1 / max(0.00025, hit[2]) ** 2 for hit in nearest])
        return np.average(colors[[hit[1] for hit in nearest]], axis=0, weights=weights)

    return sample


def raw_basis(asset, eyes, crown):
    old_eye_pivots = np.array([(mesh_points(obj).min(0) + mesh_points(obj).max(0)) * 0.5 for obj in eyes])
    center = asset["eyes"].mean(0)
    target = old_eye_pivots.mean(0)
    scale = (crown - target[2]) / (asset["points"][:, 2].max() - center[2])
    transform = target - center * scale
    points = asset["points"] * scale + transform
    # All actor-local neck dimensions stay with the existing collar and neck.
    # This freezes the lowest seam and avoids attaching the native shoulder.
    radius = np.abs(asset["points"][:, 0])
    faces = asset["quads"][np.max(radius[asset["quads"]], axis=1) < 0.099]
    ids = np.unique(faces)
    return dict(
        points=points[ids],
        quads=np.searchsorted(ids, faces),
        eyes=asset["eyes"] * scale + transform,
        eye_delta=asset["eye_delta"] * scale,
        morphs=asset["morphs"][:, :, ids] * scale,
        names=asset["names"],
        indices=asset["indices"][ids],
    )


def match_neutral_order(expected, authored):
    """Match exact neutral points if Blender's decimation reorders vertices."""
    if expected.shape != authored.shape:
        raise ValueError("The Studio head vertex count changed")
    if np.max(np.abs(expected - authored)) <= 1e-6:
        return np.arange(len(authored))
    tree = KDTree(len(expected))
    for i, point in enumerate(expected):
        tree.insert(Vector(point), i)
    tree.balance()
    matches = [tree.find(Vector(point)) for point in authored]
    permutation = np.array([index for _, index, _ in matches])
    if max(distance for _, _, distance in matches) > 1e-6 or len(np.unique(permutation)) != len(authored):
        raise ValueError("The V2 neutral vertices do not map one to one to Studio")
    return permutation


def studio_basis(path, skin, eyes, profile):
    with path.open("rb") as source:
        if hashlib.file_digest(source, "sha256").hexdigest() != STUDIO_SHA:
            raise ValueError("Expected the existing pinned CC0 Studio head")
    points, polygons, _ = fit_source(path)
    relax_nose_base(points, polygons)
    raw, _ = fitted_skin_topology(points, polygons, profile)
    crown = max(p.z for p in points)
    base = mesh_points(skin)

    def positions(offsets=None):
        shape = mapping(profile, crown, offsets)
        return np.array([tuple(shape(v)) for v in raw])

    neutral = positions()
    permutation = match_neutral_order(neutral, base)
    morphs = np.array(
        [
            [positions({name: sign * amount}) - neutral for sign in (-1, 1)]
            for name, amount in STUDIO_CONTROLS.items()
        ]
    )
    morphs = morphs[:, :, permutation]
    raw_z = np.array([v.z for v in raw])[permutation]
    collar = np.clip((raw_z - 1.395) / 0.032, 0, 1)
    globes = [surface(mesh_points(obj), poly_faces(obj)) for obj in eyes]
    distances = []
    for point in base:
        hits = [globe.find_nearest(Vector(point), 0.02)[3] for globe in globes]
        distances.append(min((distance for distance in hits if distance is not None), default=0.02))
    # Keep the authored eyelid-to-sclera contact seated as a cheek morph moves.
    orbit = np.clip((np.asarray(distances) - 0.0026) / 0.0055, 0, 1)
    mask = collar**2 * (3 - 2 * collar) * orbit**2 * (3 - 2 * orbit)
    morphs *= mask[None, None, :, None]
    skin.data.calc_loop_triangles()
    triangles = np.array([list(tri.vertices) for tri in skin.data.loop_triangles])
    return dict(points=base, triangles=triangles, morphs=morphs, names=np.array(list(STUDIO_CONTROLS)))


def reseat(scene, old_points, old_faces, new_points, new_faces):
    old_surface = surface(old_points, old_faces)
    new_surface = surface(new_points, new_faces)
    names = (
        "Face Fit | eyebrow",
        "Face Fit | healed cheek scar",
        "Face Fit | forehead wrap edge",
        "Face Fit | temple lock",
    )
    moved = 0
    for obj in scene.objects:
        if not obj.name.startswith(names):
            continue
        for v in obj.data.vertices:
            x, y, z = v.co
            ray = Vector((x, -0.50, z))
            direction = Vector((0, 1, 0))
            before, _, _, _ = old_surface.ray_cast(ray, direction, 0.54)
            after, _, _, _ = new_surface.ray_cast(ray, direction, 0.54)
            if before is not None and after is not None and abs(y - before.y) < 0.012:
                v.co.y += after.y - before.y
                moved += 1
    return moved


def write_native(scene, rig, skin, eyes, asset, result, crown):
    before = mesh_points(skin)
    before_faces = poly_faces(skin)
    paint = paint_lookup(skin, before)
    points, quads = result["points"], asset["quads"]
    offset = crown - SEOLO["crown"]
    tailor = Tailor(rig, skin.data.materials[0])
    head = tailor.part(
        "Face Fit | HM08 numerical head", points, quads, lambda _i, p: skull_weights(p.z - offset), paint
    )
    head["face_fit_skin"] = True
    head["face_fit_input"] = "MPFB CC0 HM08 numerical morph fit"
    # Protect all native feature loops. Existing exporter batches the mesh.
    protection = head.vertex_groups.new(name="Face Fit | feature loops")
    protection.add(list(range(len(points))), 1, "REPLACE")
    for eye, pivot in zip(eyes, result["eyes"]):
        rows = mesh_points(eye)
        existing = (rows.min(0) + rows.max(0)) * 0.5
        for vertex in eye.data.vertices:
            vertex.co += Vector(pivot - existing)
    reseated = reseat(scene, before, before_faces, points, quads.tolist())
    bpy.data.objects.remove(skin, do_unlink=True)
    print(f"Native head {len(points)} vertices; {reseated} attached detail vertices reseated")


def write_studio(scene, skin, asset, result):
    old = mesh_points(skin)
    if old.shape != result["points"].shape or np.max(np.abs(old - asset["points"])) > 0.000001:
        raise ValueError("The Studio solution is not bound to the supplied actor source")
    faces = poly_faces(skin)
    final = result["points"]
    moved = reseat(scene, old, faces, final, faces)
    skin.data.vertices.foreach_set("co", final.astype(np.float32).ravel())
    skin.data.update()
    skin["face_fit_v3"] = "Fixed-camera numerical fit of V2 Studio controls"
    print(f"V2 topology preserved; {moved} attached detail vertices reseated")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--actor", choices=("seolo", "hwigyeom"), required=True)
    cli.add_argument("--input", type=Path, required=True)
    inputs = cli.add_mutually_exclusive_group()
    inputs.add_argument("--native", type=Path)
    inputs.add_argument("--studio", type=Path)
    cli.add_argument("--basis", type=Path, required=True)
    cli.add_argument("--fit", type=Path)
    cli.add_argument("--output", type=Path)
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    scene = bpy.context.scene
    rig = next(obj for obj in scene.objects if obj.type == "ARMATURE")
    skin = next(obj for obj in scene.objects if obj.get("face_fit_skin"))
    eyes = [scene.objects["Face Fit | eye " + side] for side in ("l", "r")]
    profile = HWIGYEOM if args.actor == "hwigyeom" else SEOLO
    if args.native:
        world = raw_basis(np.load(args.native), eyes, profile["crown"])
        np.savez_compressed(args.basis, **world)
    elif args.studio:
        world = studio_basis(args.studio, skin, eyes, profile)
        np.savez_compressed(args.basis, **world)
    else:
        world = np.load(args.basis)
    if args.output is None:
        return
    if "eyes" in world:
        result = np.load(args.fit) if args.fit else world
        write_native(scene, rig, skin, eyes, world, result, profile["crown"])
    elif args.fit:
        write_studio(scene, skin, world, np.load(args.fit))
    else:
        cli.error("Studio authoring requires a --fit solution")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()), compress=True)


if __name__ == "__main__":
    main()

"""Read the V3 head and apply a bound V4 face without replacing its rig or topology."""

import argparse
import hashlib
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from face_fit_v3_blender import match_neutral_order, mesh_points, poly_faces, reseat, surface
from face_fit import (
    HWIGYEOM,
    SEOLO,
    STUDIO_SHA,
    fit_source,
    fitted_skin_topology,
    mapping,
    relax_nose_base,
    skin_color,
)


def actor_parts():
    scene = bpy.context.scene
    skin = next(obj for obj in scene.objects if obj.get("face_fit_skin"))
    eyes = [scene.objects["Face Fit | eye " + side] for side in ("r", "l")]
    return scene, skin, eyes


def write_points(obj, points):
    if len(points) != len(obj.data.vertices):
        raise ValueError(f"V4 topology differs for {obj.name}")
    obj.data.vertices.foreach_set("co", np.asarray(points, dtype=np.float32).ravel())
    obj.data.update()


def vertex_colors(obj):
    color = obj.data.color_attributes.active_color.data
    values = np.empty((len(obj.data.vertices), 3))
    for loop in obj.data.loops:
        values[loop.vertex_index] = color[loop.index].color_srgb[:3]
    return values


def unpainted_head(studio, actor, neutral):
    with studio.open("rb") as handle:
        if hashlib.file_digest(handle, "sha256").hexdigest() != STUDIO_SHA:
            raise ValueError("Expected the pinned Blender Studio face source")
    profile = HWIGYEOM if actor == "hwigyeom" else SEOLO
    points, polygons, _ = fit_source(studio)
    relax_nose_base(points, polygons)
    raw, _ = fitted_skin_topology(points, polygons, profile)
    fit = mapping(profile, max(p.z for p in points))
    order = match_neutral_order(np.array([tuple(fit(p)) for p in raw]), neutral)
    bare = dict(profile, beard=False)
    return np.array([skin_color(raw[i], bare) for i in order])


def prepare(path, skin, eyes, studio, actor, v2_basis):
    points = mesh_points(skin)
    skin.data.calc_loop_triangles()
    triangles = np.array([tuple(triangle.vertices) for triangle in skin.data.loop_triangles])
    eye_points = np.array([mesh_points(eye) for eye in eyes])
    pivots = (eye_points.max(axis=1) + eye_points.min(axis=1)) * 0.5
    tree = [surface(mesh_points(eye), poly_faces(eye)) for eye in eyes]
    distance = np.full((len(points), 2), 0.025)
    normal = np.zeros((len(points), 2, 3))
    clearance = np.full((len(points), 2), 0.025)
    for side, globe in enumerate(tree):
        for i, p in enumerate(points):
            contact, direction, _, separation = globe.find_nearest(Vector(p), 0.025)
            if separation is not None:
                distance[i, side] = separation
                normal[i, side] = direction
                clearance[i, side] = (Vector(p) - contact).dot(direction)
    data = dict(
        points=points,
        triangles=triangles,
        eyes=eye_points,
        pivots=pivots,
        eye_distance=distance,
        eye_normal=normal,
        eye_clearance=clearance,
        skin_colors=vertex_colors(skin),
    )
    if studio:
        data["bare_colors"] = unpainted_head(studio, actor, np.load(v2_basis, allow_pickle=False)["points"])
    np.savez_compressed(path, **data)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--input", type=Path, required=True)
    action = cli.add_mutually_exclusive_group(required=True)
    action.add_argument("--prepare", type=Path)
    action.add_argument("--fit", type=Path)
    cli.add_argument("--appearance", type=Path, help="Optional V4 appearance field exported by the fitter")
    cli.add_argument("--studio", type=Path, help="Pinned Studio CC0 source for removing V3 facial hair paint")
    cli.add_argument("--v2-basis", type=Path, help="Authored V2 coordinate order for Studio donor colors")
    cli.add_argument("--actor", choices=("seolo", "hwigyeom"))
    cli.add_argument("--output", type=Path)
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    scene, skin, eyes = actor_parts()
    if args.prepare:
        if args.studio and not (args.actor and args.v2_basis):
            cli.error("--studio requires --actor and --v2-basis")
        prepare(args.prepare, skin, eyes, args.studio, args.actor, args.v2_basis)
        return
    if not args.output:
        cli.error("--fit requires --output")
    fit = np.load(args.fit, allow_pickle=False)
    before, after = mesh_points(skin), fit["points"]
    if before.shape != fit["base"].shape or np.max(np.abs(before - fit["base"])) > 0.000001:
        raise ValueError("V4 solution was not computed for the supplied V3 artist head")
    polygons = poly_faces(skin)
    reseat(scene, before, polygons, after, polygons)
    write_points(skin, after)
    skin["face_fit_v4"] = "Dense curves, fixed neck and tangent eyelid contacts"
    if args.appearance:
        from paint_face_v4 import apply_appearance

        apply_appearance(scene, skin, eyes, np.load(args.appearance, allow_pickle=False))
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()), compress=True)


if __name__ == "__main__":
    main()

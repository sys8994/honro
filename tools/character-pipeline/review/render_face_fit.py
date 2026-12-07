"""Render fixed colour and bare-clay face views from Blender or a decoded GLB."""

import argparse
import json
from math import cos, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from skinned_export import reduce_fitted_face

FRAMING = {
    "seolo": ((0, -0.034, 1.609), (-31, 4)),
    "hwigyeom": ((0, -0.046, 1.691), (-32, 1)),
}
ANGLES = {"front": (0, 0), "left": (-42, 3), "right": (42, 3), "side": (90, 0), "three-quarter": (-45, 0)}
DEFAULT_VIEWS = ("registered", "portrait", *ANGLES, "clay-front", "clay-left", "clay-right", "clay-side", "clay-three-quarter")


def load_actor(path, optimized, bare_head=False):
    if path.suffix == ".glb":
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
    else:
        bpy.ops.wm.open_mainfile(filepath=str(path.resolve()))
    if optimized:
        reduce_fitted_face()
    scene = bpy.context.scene
    rig = next((obj for obj in scene.objects if obj.type == "ARMATURE"), None)
    if rig is not None:
        rig.data.pose_position = "REST"
    elif not bare_head:
        raise ValueError("An isolated head requires --bare-head")
    for obj in scene.objects:
        if obj.type not in {"MESH", "CURVE"}:
            continue
        attached = obj.parent == rig or any(
            modifier.type == "ARMATURE" and modifier.object == rig for modifier in obj.modifiers
        )
        if bare_head:
            attached = obj.get("face_fit_skin") or obj.get("face_fit_surface") == "eye"
            if scene.get("aestheticStandard"):
                attached = attached or obj.get("face_fit_surface") == "eyebrow"
        obj.hide_render = not attached
    return scene


def setup_camera(scene):
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 600
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    scene.world = bpy.data.worlds.new("Face fit review world")
    scene.world.color = (0.10, 0.105, 0.12)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.studio_light = "paint.sl"
    shading.background_type = "WORLD"
    shading.show_shadows = False
    shading.show_specular_highlight = False
    shading.single_color = (0.53, 0.49, 0.44)
    scene.display.render_aa = "8"
    camera = bpy.data.objects.new("Face fit fixed review", bpy.data.cameras.new("Face fit fixed review"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.rotation_mode = "QUATERNION"
    camera.data.type = "ORTHO"
    return camera, shading


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("actor", choices=FRAMING)
    parser.add_argument("output", type=Path)
    parser.add_argument("--views", nargs="+", choices=DEFAULT_VIEWS, default=DEFAULT_VIEWS)
    parser.add_argument(
        "--fit-camera", type=Path, help="Reuse the frozen portrait camera from V3 fit metrics"
    )
    parser.add_argument(
        "--optimized", action="store_true", help="Apply the export reduction to an editable blend"
    )
    parser.add_argument("--bare-head", action="store_true", help="Isolate skin and eyes for the first art review")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if args.input.suffix == ".glb" and any(view.startswith("clay-") for view in args.views):
        parser.error("Specify colour-only views for the batched GLB. Bare clay requires the editable blend.")
    scene = load_actor(args.input, args.optimized, args.bare_head)
    camera, shading = setup_camera(scene)
    repo = Path(__file__).resolve().parents[3]
    card = repo / "art" / "characters3d" / args.actor / "face-reference.v1.json"
    reference = json.loads(card.read_text())
    registration = reference["registration"]
    fitted = json.loads(args.fit_camera.read_text())["portraitCamera"] if args.fit_camera else None
    crop = reference["crop"]
    center, portrait = FRAMING[args.actor]
    cover = [
        obj
        for obj in scene.objects
        if obj.get("q3_region") == "hair"
        or obj.get("face_fit_cover")
        or obj.get("face_fit_surface") in {"eyebrow", "groom"}
        or obj.name.startswith("Face Fit | healed cheek scar")
        or obj.name.startswith("Hwigyeom | black hat")
    ]
    args.output.mkdir(exist_ok=True, parents=True)
    for name in args.views:
        clay = name.startswith("clay-")
        base = name.removeprefix("clay-")
        if base == "registered":
            yaw, pitch = registration["portraitYawDegrees"], registration["pitchDegrees"]
            look, span, roll = registration["focusM"], registration["spanM"], registration["rollDegrees"]
            if fitted:
                yaw, pitch, roll = fitted["angles"]
                look = fitted["focus"]
                span = max(crop[2] - crop[0], crop[3] - crop[1]) / fitted["scale"]
        else:
            yaw, pitch = portrait if base == "portrait" else ANGLES[base]
            look, span, roll = center, 0.326, 0
        yaw, pitch = radians(yaw), radians(pitch)
        offset = Vector((sin(yaw) * cos(pitch), -cos(yaw) * cos(pitch), sin(pitch)))
        camera.rotation_quaternion = (-offset).to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), radians(roll))
        camera.location = Vector(look) + offset * 1.4
        if base == "registered" and fitted:
            x = ((crop[0] + crop[2]) / 2 - fitted["center"][0]) / fitted["scale"]
            y = ((crop[1] + crop[3]) / 2 - fitted["center"][1]) / fitted["scale"]
            camera.location += camera.rotation_quaternion @ Vector((x, -y, 0))
        camera.data.ortho_scale = span
        for obj in cover:
            obj.hide_render = clay or (args.bare_head and not scene.get("aestheticStandard"))
        shading.color_type = "SINGLE" if clay else "VERTEX"
        shading.show_cavity = clay
        shading.cavity_type = "WORLD"
        shading.cavity_ridge_factor = 0.78
        shading.cavity_valley_factor = 0.69
        scene.render.filepath = str(args.output / f"{name}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()

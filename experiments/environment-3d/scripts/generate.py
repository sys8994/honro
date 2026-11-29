"""Blender entry point for environment 3D models, GLBs and fixed-camera renders."""
import argparse
import importlib
import json
import math
import sys
import time
from pathlib import Path

import bpy
from mathutils import Euler, Vector

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))
LAYOUT = json.loads((ROOT / "layout.json").read_text())
MODULES = {
    "cliff": "terrain", "river": "terrain",
    "pine": "nature", "rock": "nature",
    "shrine": "architecture", "bridge": "architecture",
    "ground": "ground",
}
VIEWS = {
    "cliff": ((-6.8, 0, .55), 11.7),
    "river": ((-.4, 0, .25), 15.7),
    "pine": ((0, 0, 2.55), 7.3),
    "rock": ((0, 0, .55), 3.8),
    "shrine": ((0, 0, 1.5), 6.6),
    "bridge": ((0, 0, .23), 5.6),
}


def new_meshes(name, options):
    before = set(bpy.context.scene.objects)
    build = getattr(importlib.import_module(MODULES[name]), name)
    if name in {"cliff", "river"}:
        build(height=options.height)
    elif name == "bridge":
        build(length=options.bridge_length, width=options.bridge_width)
    elif name == "ground":
        from terrain import RIVER_SECTIONS
        build(RIVER_SECTIONS)
    else:
        build()
    return [ob for ob in bpy.context.scene.objects if ob not in before and ob.type == "MESH"]


def load_scene(options):
    for name, placements in LAYOUT["models"].items():
        if name == "seolo":
            if not options.character:
                continue
            bpy.ops.import_scene.gltf(filepath=str(ROOT / "assets/runtime/seolo.glb"))
            roots = list(bpy.context.selected_objects)
            objects = [o for o in roots if not o.parent]
        else:
            objects = new_meshes(name, options)
        for i, placement in enumerate(placements):
            x, y, z = placement["at"]
            if name == "pine" and z == 1.5:
                z = options.height
            angle = math.radians(placement.get("angle", 0))
            scale = placement.get("scale", 1)
            transform = Euler((0, 0, angle)).to_matrix().to_4x4()
            transform.translation = (x, y, z)
            for source in objects:
                obj = source if i == len(placements) - 1 else source.copy()
                if obj is not source:
                    bpy.context.collection.objects.link(obj)
                obj.matrix_world = transform @ obj.matrix_world
                obj.scale *= scale
                obj.location = Vector((x, y, z)) + (obj.location - Vector((x, y, z))) * scale


def render_environment(target, width, output, azimuth, samples, shot, view, image_scale):
    scene = bpy.context.scene
    camera = bpy.data.cameras.new("HONRO orthographic • 30 degrees")
    cam = bpy.data.objects.new("HONRO orthographic", camera)
    bpy.context.collection.objects.link(cam)
    az, el = math.radians(azimuth), math.radians(LAYOUT["camera"]["elevation"])
    direction = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
    cam.location = Vector(target) + direction * 36
    cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    camera.type = "ORTHO"
    camera.ortho_scale = width
    scene.camera = cam
    world = bpy.data.worlds.new("Clouded sky • pale ambient")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (.48, .57, .64, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = .33
    scene.world = world
    sun = bpy.data.lights.new("Warm overcast light from upper left", "SUN")
    sun.energy = 1.85
    sun.color = (1, .89, .76)
    sun.angle = math.radians(11)
    source = bpy.data.objects.new(sun.name, sun)
    bpy.context.collection.objects.link(source)
    source.rotation_euler = Vector((-1, 9, -18)).to_track_quat("-Z", "Y").to_euler()
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.render.resolution_x = round((1180 if shot == "scene" else 800) * image_scale)
    scene.render.resolution_y = round((760 if shot == "scene" else 600) * image_scale)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = shot != "scene"
    scene.view_settings.view_transform = "AgX"
    if view == "clay":
        clay = bpy.data.materials.new("Clay review")
        clay.diffuse_color = (.45, .45, .45, 1)
        bpy.context.view_layer.material_override = clay
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)


def export_asset(name, mesh_objects, output):
    model = output / "models" / (name + ".blend")
    runtime = output / "assets/runtime" / (name + ".glb")
    model.parent.mkdir(parents=True, exist_ok=True)
    runtime.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(model), compress=True)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in mesh_objects:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(runtime), export_format="GLB",
                             use_selection=True, export_draco_mesh_compression_enable=False)
    return {"blendBytes": model.stat().st_size, "glbBytes": runtime.stat().st_size}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("asset", choices=[*MODULES, "scene"])
    parser.add_argument("--out", type=Path, default=ROOT)
    parser.add_argument("--capture-only", action="store_true")
    parser.add_argument("--export-only", action="store_true")
    parser.add_argument("--height", type=float, default=1.5)
    parser.add_argument("--bridge-length", type=float, default=4.4)
    parser.add_argument("--bridge-width", type=float, default=2.1)
    parser.add_argument("--azimuth", type=float, default=45)
    parser.add_argument("--view", choices=["color", "clay"], default="color")
    parser.add_argument("--zoom", type=float)
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--character", action="store_true")
    parser.add_argument("--image-scale", type=float, default=1)
    options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    build_start = time.perf_counter()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    name = options.asset
    if name == "scene":
        load_scene(options)
        zoom = options.zoom or LAYOUT["camera"]["defaultZoom"]
        target = LAYOUT["camera"]["target"]
        width = 1180 / (zoom * LAYOUT["camera"]["mapPixelsPerMeter"])
    else:
        objects = new_meshes(name, options)
        if not objects:
            raise RuntimeError(f"{name}: asset built no meshes")
        target, width = VIEWS.get(name, ((0, 0, 0), 28))
        if options.zoom:
            width = 800 / (options.zoom * LAYOUT["camera"]["mapPixelsPerMeter"])
    metrics = {"asset": name, "buildSeconds": round(time.perf_counter() - build_start, 3)}
    if not options.capture_only and name != "scene":
        stage_start = time.perf_counter()
        metrics.update(export_asset(name, objects, options.out))
        metrics["exportSeconds"] = round(time.perf_counter() - stage_start, 3)
    if not options.export_only:
        stage_start = time.perf_counter()
        captures = options.out / "evidence" / "renders"
        captures.mkdir(parents=True, exist_ok=True)
        suffix = "" if options.view == "color" else "-" + options.view
        if options.azimuth != 45:
            suffix += f"-{options.azimuth:g}deg"
        if options.zoom:
            suffix += f"-{options.zoom:g}x"
        render_environment(target, width, captures / (name + suffix + ".png"),
                           options.azimuth, options.samples, name, options.view, options.image_scale)
        metrics["renderSeconds"] = round(time.perf_counter() - stage_start, 3)
    print("ENV3D_METRICS " + json.dumps(metrics), flush=True)


if __name__ == "__main__":
    main()

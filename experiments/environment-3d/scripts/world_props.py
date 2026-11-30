"""Export shared Yeonmok structures and compact vegetation from editable source."""

from math import cos, sin, tau
from pathlib import Path
from random import Random
from shutil import copyfile

import bpy
from mathutils import Vector

from architecture import Parts
from nature import Surface, _bark, _needle_fan, _needles, _tapered_bough, pine

ROOT = Path(__file__).resolve().parents[1]
STRUCTURES = []
FINISH = {
    "Granite": "stone",
    "Granite, shadow seam": "stone",
    "Weathered pine": "weathered wood",
    "Old sill beam": "dark wood",
    "Forged iron": "iron",
    "Hemp": "hemp",
    "Lichen": "moss",
    "Worn grain sacks": "hemp",
}


def append_structure(name, objects, *, timber=False):
    """Translate the metric sprite geometry into meshes using the glTF atlas."""
    asset = Parts(name)
    bpy.context.view_layer.update()
    for source, _ in objects:
        # Keep the authored planks, ropes, wheels, and ashlar, omit subpixel bevels.
        points = []
        for vertex in source.data.vertices:
            p = source.matrix_world @ vertex.co
            points.append(Vector((p.y, -p.x, p.z)) if timber else p)
        palette = FINISH[source.data.materials[0].name]
        faces = [tuple(poly.vertices) for poly in source.data.polygons]
        asset.piece(points, faces, palette)
    STRUCTURES.append(asset.build())


def stone_lantern():
    rng = Random(1711)
    lantern = Parts("stone_lantern")
    lantern.ashlar(0, 0, 0, .69, .64, .13, rng)
    lantern.ashlar(0, 0, .12, .49, .47, .12, rng)
    lantern.cylinder(((0, 0, .23), (0, 0, .77)), .141, "stone", 8)
    lantern.ashlar(0, 0, .74, .50, .48, .12, rng)
    for x in (-.148, .148):
        for y in (-.141, .141):
            lantern.beam((x, y, .84), (x, y, 1.16), .081, .088, "stone")
    lantern.ashlar(0, 0, .854, .16, .15, .12, rng, "hemp")
    lantern.section(
        (Vector((0, 0, 1.15)), Vector((0, 0, 1.245))),
        Vector((1, 0, 0)), Vector((0, 1, 0)),
        ((-.30, -.23), (-.23, -.30), (.23, -.30), (.30, -.23),
         (.30, .23), (.23, .30), (-.23, .30), (-.30, .23)), "stone",
    )
    lantern.ashlar(0, 0, 1.231, .41, .40, .123, rng)
    lantern.cylinder(((0, 0, 1.34), (0, 0, 1.46)), .098, "stone", 7)
    return lantern.build()


def stump():
    trunk = Surface()
    _tapered_bough(trunk, (((0, 0, -.017), .245), ((-.01, .02, .19), .205),
                          ((-.054, .034, .56), .158), ((-.07, .06, .67), .133)), 51, 9)
    for i in range(5):
        angle = i * tau / 5
        x, y = cos(angle) * .42, sin(angle) * .36
        _tapered_bough(trunk, (((0, 0, .26), .082), ((x * .66, y * .66, .064), .061),
                              ((x, y, -.014), .023)), 660 + i, 6)
    wood = trunk.object("stump_bark", [_bark()], smooth=True)
    cut = Parts("stump_cut")
    cut.cylinder(((-.07, .06, .661), (-.07, .06, .676)), .111, "weathered wood", 9)
    return wood, cut.build()


def shrub():
    leaves = Surface()
    for i, (x,y,z,long,wide,h) in enumerate((
        (-.22, -.07, .186, .28, .24, .143), (.10, -.26, .195, .27, .23, .17),
        (.29, .03, .225, .27, .27, .194), (-.04, .225, .265, .38, .26, .201),
        (.02, .01, .383, .29, .26, .149), (-.38, .23, .144, .23, .23, .112),
    )):
        _needle_fan(leaves, (x,y,z), i * (tau / 5), long, wide, h, 296 + i, 9, True)
    return leaves.object("shrub", [_needles()], smooth=True)


def write_model(out, name, objects):
    folder = ROOT / "models"
    folder.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.object.select_all(action="DESELECT")
    for source in list(bpy.context.scene.objects):
        if source not in objects:
            bpy.data.objects.remove(source, do_unlink=True)
    # Give each editable library entry its own space. The GLB stays on its
    # original local datums so the browser can place the meshes directly.
    offsets = {}
    if name == "structures":
        for root, x, z in (("bridge_ne", 0, 0), ("bridge_se", 0, 4),
                           ("ruin_gate", 0, 8), ("grain_cart", -4, 12),
                           ("stone_lantern", 0, 12), ("shrub", 3, 12), ("stump", 5, 12)):
            for source in objects:
                if source.name == root or source.name.startswith(root + "_"):
                    offsets[source] = source.location.copy()
                    source.location.x += x
                    source.location.y += z
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / (name + ".blend")), compress=True)
    for source, position in offsets.items():
        source.location = position
    bpy.context.view_layer.update()
    for source in objects:
        source.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out / (name + ".glb")), export_format="GLB",
                             use_selection=True, export_draco_mesh_compression_enable=False)


def export_library(out):
    bpy.context.scene.unit_settings.system = "METRIC"
    foliage = shrub()
    stump_parts = stump()
    write_model(out, "structures", [*STRUCTURES, stone_lantern(), foliage, *stump_parts])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    write_model(out, "pine-compact", list(pine(compact=True)))
    for name in ("rock", "shrine"):
        copyfile(ROOT / "assets" / "runtime" / (name + ".glb"), out / (name + ".glb"))

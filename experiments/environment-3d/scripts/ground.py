"""Terrain that supports the six experimental assets."""
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
WORLD_MIN, WORLD_MAX = -24.0, 24.0


def trail_distance(x, y):
    """Distance to compacted approaches, measured in meters."""
    center = np.interp(y, [-24, -8, -4.25, -3.05, -1.5, 1.5, 3.4, 7, 24],
                      [-8, -2.6, -0.4, 1.3, 2.1, 2.1, 2.46, 4.1, 10])
    main = np.abs(x - center)
    side = np.maximum(np.abs(y + 3.38) + .17 * np.sin(x * 1.11),
                      np.maximum(x - 2, -5 - x))
    return np.minimum(main, side + .26)


def soft_noise(x, y, density, rng):
    """Continuous seeded colour patches, with no visible periodic direction."""
    grid_size = int((WORLD_MAX - WORLD_MIN) * density) + 3
    grid = rng.random((grid_size, grid_size), dtype=np.float32)
    u = (x - WORLD_MIN) * density
    v = (y - WORLD_MIN) * density
    ix, iy = u.astype(int), v.astype(int)
    fx, fy = u - ix, v - iy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    south = grid[iy, ix] * (1 - fx) + grid[iy, ix + 1] * fx
    north = grid[iy + 1, ix] * (1 - fx) + grid[iy + 1, ix + 1] * fx
    return south * (1 - fy) + north * fy


def paint_ground(sections, size=1024):
    path = ROOT / "assets/textures/bank-earth.png"
    coordinates = np.linspace(WORLD_MIN, WORLD_MAX, size, dtype=np.float32)
    x, y = np.meshgrid(coordinates, coordinates)
    rng = np.random.default_rng(7321)
    large = soft_noise(x, y, .57, rng)
    grain = soft_noise(x, y, 3.7, rng)
    leaf = soft_noise(x, y, 11, rng)
    mantle = .57 * large + .31 * grain + .12 * leaf
    distance = trail_distance(x, y)
    blend = np.clip((1.16 - distance + (grain - .5) * .64) / .71, 0, 1)
    blend = blend * blend * (3 - 2 * blend)
    grass = np.array([40, 46, 31]) + mantle[..., None] * [58, 57, 34]
    dirt = np.array([77, 67, 49]) + mantle[..., None] * [48, 44, 38]
    color = grass * (1 - blend[..., None]) + dirt * blend[..., None]
    s = np.asarray(sections)
    bank_distance = np.minimum(abs(y - np.interp(x, s[:, 0], s[:, 1])),
                               abs(y - np.interp(x, s[:, 0], s[:, 2])))
    moisture = np.clip(1 - bank_distance * 1.6 + (grain - .6) * .75, 0, 1) * (x > -4.35)
    color *= 1 - moisture[..., None] * np.array([.24, .20, .17])
    litter = (leaf > .81) * (.42 + .58 * grain) * (1 - blend * .90)
    color += litter[..., None] * [35, 26, 12]
    color = np.clip(color + rng.normal(0, 2.1, x.shape)[..., None], 0, 255)
    image = bpy.data.images.new("Bank earth • painted variation", size, size, alpha=False)
    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[..., :3] = np.round(color) / 255
    image.pixels.foreach_set(rgba.ravel())
    image.file_format = "PNG"
    image.filepath_raw = str(path)
    image.save()
    image.pack()
    return image


def ground(sections):
    earth = bpy.data.materials.new("Compacted paths / shaded moss")
    earth.use_nodes = True
    bsdf = earth.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = .94
    texture = earth.node_tree.nodes.new("ShaderNodeTexImage")
    texture.image = paint_ground(sections)
    earth.node_tree.links.new(texture.outputs["Color"], bsdf.inputs["Base Color"])
    wet = bpy.data.materials.new("Wet bank cut")
    wet.diffuse_color = (.072, .056, .031, 1)
    wet.use_nodes = True
    wet.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = wet.diffuse_color
    bed = bpy.data.materials.new("Channel bed")
    bed.diffuse_color = (.025, .033, .024, 1)
    bed.use_nodes = True
    bed.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = bed.diffuse_color
    vertices, faces, slots = [], [], []

    def strip(rows, slot, reverse=False):
        for (a, b), (c, d) in zip(rows, rows[1:]):
            start = len(vertices)
            vertices.extend((a, b, d, c))
            face = tuple(range(start, start + 4))
            faces.append(face if not reverse else face[::-1])
            slots.append(slot)

    first, last = sections[0][0], sections[-1][0]
    strip([((x, WORLD_MIN, 0), (x, low, 0)) for x, low, _ in sections], 0, True)
    strip([((x, high, 0), (x, WORLD_MAX, 0)) for x, _, high in sections], 0, True)
    strip([((x, low, 0), (x, low + .10, -.29)) for x, low, _ in sections], 1, True)
    strip([((x, high - .10, -.29), (x, high, 0)) for x, _, high in sections], 1, True)
    strip([((x, low, -.29), (x, high, -.29)) for x, low, high in sections], 2, True)
    for x1, x2 in ((WORLD_MIN, first), (last, WORLD_MAX)):
        strip([((x, WORLD_MIN, 0), (x, WORLD_MAX, 0)) for x in (x1, x2)], 0, True)
    mesh = bpy.data.meshes.new("Filled bank with real recessed channel")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    land = bpy.data.objects.new("Ground • bridge approaches and water socket", mesh)
    bpy.context.collection.objects.link(land)
    for material in (earth, wet, bed):
        mesh.materials.append(material)
    layer = mesh.uv_layers.new(name="Ground UV")
    for face, slot in zip(mesh.polygons, slots):
        face.material_index = slot
        for loop in face.loop_indices:
            x, y, _ = mesh.vertices[mesh.loops[loop].vertex_index].co
            layer.data[loop].uv = ((x - WORLD_MIN) / (WORLD_MAX - WORLD_MIN),
                                   (y - WORLD_MIN) / (WORLD_MAX - WORLD_MIN))
    return (land,)

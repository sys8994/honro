"""Build the fixed Stage 01 tavern props in metres from this Blender source.

Run from the repository root:
    blender -b --factory-startup -t 4 --python-exit-code 1 --python tools/environment/build-tavern-props.py

Pillow and NumPy are used for the packed albedo and paper emission textures.
"""

from collections import defaultdict
from math import pi
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from PIL import Image


OUTPUT = Path(__file__).resolve().parents[2] / 'topview/assets/world3d/act1'
FACES = ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
         (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))


def texture(folder, name, rgb):
    path = folder / f'{name}.png'
    Image.fromarray(np.uint8(np.round(np.clip(rgb, 0, 255)))).save(path, optimize=True)
    image = bpy.data.images.load(str(path))
    image.name = name
    image.pack()
    return image


def wood(folder, name, color, seed):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[:128, :256] / np.array([128, 256])[:, None, None]
    # The long grain bends around a broad knot. Low frequencies describe the
    # pine growth rings and the finer lines belong to the rubbed wood surface.
    bend = 0.08 * np.exp(-((x - 0.61) / 0.26) ** 2 - ((y - 0.47) / 0.27) ** 2)
    fiber = y + bend + 0.009 * np.sin(2 * pi * (x + y))
    grain = (8 * np.sin(2 * pi * (3 * fiber + 0.12 * x))
             + 5 * np.sin(2 * pi * (11 * fiber + 0.25 * x))
             + 2.5 * np.sin(2 * pi * (29 * fiber + 0.4 * x))
             + 2.2 * rng.normal(size=x.shape))
    return texture(folder, name, np.array(color) + grain[:, :, None])


def paper(folder):
    rng = np.random.default_rng(29)
    y, x = np.mgrid[:96, :64] / np.array([96, 64])[:, None, None]
    glow = np.exp(-((x - 0.53) / 0.48) ** 2 - ((y - 0.50) / 0.44) ** 2)
    fibers = (1.1 * rng.normal(size=x.shape) + 1.2 * np.sin(2 * pi * (11 * x + 5 * y)))
    return texture(folder, 'hanji warm paper', np.array([183, 99, 35])
                   + glow[:, :, None] * np.array([59, 84, 69]) + fibers[:, :, None])


def material(name, color, roughness, image=None, emission=0):
    item = bpy.data.materials.new(name)
    item.use_nodes = True
    item.use_backface_culling = True
    surface = item.node_tree.nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value = (*color, 1)
    surface.inputs['Roughness'].default_value = roughness
    if image:
        color_map = item.node_tree.nodes.new('ShaderNodeTexImage')
        color_map.image = image
        item.node_tree.links.new(color_map.outputs['Color'], surface.inputs['Base Color'])
        if emission:
            item.node_tree.links.new(color_map.outputs['Color'], surface.inputs['Emission Color'])
            surface.inputs['Emission Strength'].default_value = emission
    return item


def part(name, center, size, coat, *, bevel=0, taper=1, grain_axis=0, grain_shift=0, panel=False):
    x, y, z = center
    w, d, h = size
    low = [(x + sx * w / 2, y + sy * d / 2, z - h / 2)
           for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    high = [(x + sx * w * taper / 2, y + sy * d * taper / 2, z + h / 2)
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(low + high, [], FACES)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(coat)
    if bevel:
        chamfer = obj.modifiers.new('Worn edges', 'BEVEL')
        chamfer.width = bevel
        chamfer.segments = 1
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=chamfer.name)
    uv = mesh.uv_layers.new(name='Grain')
    for face in mesh.polygons:
        normal_axis = max(range(3), key=lambda axis: abs(face.normal[axis]))
        plane = [axis for axis in range(3) if axis != normal_axis]
        u_axis = plane[0] if panel or grain_axis not in plane else grain_axis
        v_axis = next(axis for axis in plane if axis != u_axis)
        for loop in face.loop_indices:
            point = mesh.vertices[mesh.loops[loop].vertex_index].co
            uv.data[loop].uv = ((point[u_axis] - center[u_axis]) / size[u_axis] + .5,
                                (point[v_axis] - center[v_axis]) / size[v_axis] + .5 + grain_shift)
    return obj


def export(asset):
    groups = defaultdict(list)
    for obj in bpy.context.scene.objects:
        groups[obj.data.materials[0].name].append(obj)
    for name, pieces in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for obj in pieces:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = pieces[0]
        if len(pieces) > 1:
            bpy.ops.object.join()
        pieces[0].name = name
    destination = OUTPUT / f'{asset}.glb'
    bpy.ops.export_scene.gltf(filepath=str(destination), export_image_format='AUTO',
                             export_keep_originals=False, export_animations=False,
                             export_cameras=False, export_lights=False)
    print(f'{destination.name}: {destination.stat().st_size} bytes')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()


def daybed(folder):
    deck = material('Rubbed pine seating boards', (.35, .24, .15), .78,
                    wood(folder, 'rubbed pine', (123, 90, 61), 34))
    frame = material('Aged pine daybed frame', (.25, .15, .09), .87,
                     wood(folder, 'old pine frame', (91, 64, 44), 47))
    peg = material('Dark wooden tenon pegs', (.075, .044, .026), .93)
    widths = (.214, .234, .219, .221)
    starts = (-.455, -.235, .007, .234)
    centers = (.003, -.003, .005, -.004)
    tops = (.423, .428, .425, .421)
    for i, (d, start, x, h) in enumerate(zip(widths, starts, centers, tops)):
        part(f'Seating plank {i+1}', (x, start + d / 2, h - .031),
             (1.73, d, .062), deck, bevel=.007, grain_shift=i * .31)
    for sign in (-1, 1):
        for side in (-1, 1):
            part('Mortised foot', (sign * .693, side * .316, .179),
                 (.103, .100, .358), frame, bevel=.012, taper=1.05,
                 grain_axis=2, grain_shift=.17 * sign + .23 * side)
            part('Tenon key', (sign * .679, side * .381, .324),
                 (.041, .023, .027), peg, bevel=.003)
        part('Long side rail', (0, sign * .346, .315), (1.59, .057, .102),
             frame, bevel=.008, grain_shift=.28 * sign)
        part('Lapped short rail', (sign * .711, 0, .312), (.068, .737, .091),
             frame, bevel=.007, grain_axis=1, grain_shift=.36 * sign)
        part('Cross brace', (sign * .316, 0, .342), (.070, .706, .047),
             frame, bevel=.005, grain_axis=1, grain_shift=.46 * sign)
    export('tavern-daybed')


def eave_lantern(folder):
    wood_frame = material('Dark red pine lantern frame', (.19, .079, .032), .81,
                          wood(folder, 'lantern pine', (94, 53, 34), 51))
    black_iron = material('Dull forged hanging loop', (.039, .032, .025), .84)
    amber = material('Warm hanji paper', (.55, .30, .09), .91,
                     paper(folder), emission=.86)
    part('Paper body', (0, 0, -.213), (.212, .169, .201), amber, panel=True)
    for sign in (-1, 1):
        for side in (-1, 1):
            part('Wooden corner post', (sign * .104, side * .083, -.214),
                 (.017, .017, .219), wood_frame, bevel=.002, grain_axis=2,
                 grain_shift=.21 * sign + .16 * side)
        part('Paper seam upright', (0, sign * .087, -.213), (.007, .005, .205),
             wood_frame, grain_axis=2)
        part('Paper seam upright', (sign * .108, 0, -.213), (.005, .007, .205),
             wood_frame, grain_axis=2)
    for height in (-.314, -.276, -.149, -.112):
        for sign in (-1, 1):
            part('Hanji retaining bar', (0, sign * .088, height),
                 (.219, .008, .009), wood_frame, bevel=.001)
            part('Hanji retaining bar', (sign * .109, 0, height), (.008, .173, .009),
                 wood_frame, bevel=.001, grain_axis=1)
    part('Rounded lantern base', (0, 0, -.332), (.247, .205, .027),
         wood_frame, bevel=.006, taper=1.05)
    part('Candle catch lip', (0, 0, -.351), (.213, .177, .014),
         wood_frame, bevel=.004, taper=1.08)
    part('Broad cap', (0, 0, -.103), (.282, .239, .026),
         wood_frame, bevel=.006, taper=.89)
    part('Raised crown', (0, 0, -.083), (.220, .184, .019),
         wood_frame, bevel=.005, taper=.84)
    part('Loop socket', (0, 0, -.065), (.051, .046, .020), black_iron, bevel=.003)
    bpy.ops.mesh.primitive_torus_add(major_segments=16, minor_segments=6,
                                     major_radius=.029, minor_radius=.0035,
                                     location=(0, 0, -.0325), rotation=(pi / 2, 0, 0))
    loop = bpy.context.object
    loop.name = 'Hanging iron eye'
    loop.data.materials.append(black_iron)
    export('tavern-eave-lantern')


if __name__ == '__main__':
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    with TemporaryDirectory(prefix='honro-tavern-') as work:
        daybed(Path(work))
        eave_lantern(Path(work))

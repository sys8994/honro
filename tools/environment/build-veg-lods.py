"""Rebuild PERF-VEG models from the checked-in ART-Q2 and structure masters.

Run from the repository root:
    blender -b --factory-startup -t 4 --python-exit-code 1 --python tools/environment/build-veg-lods.py
Requires Pillow in Blender's Python. PNGs remain intermediate and are packed into GLBs.
"""
from pathlib import Path
from tempfile import TemporaryDirectory

import bmesh
import bpy
from mathutils import Vector
import numpy as np
from PIL import Image, ImageFilter, ImageOps

WORLD = Path(__file__).resolve().parents[2] / 'topview/assets/world3d'
PROPS = WORLD / 'props'
scene = bpy.context.scene


def select(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def load(filename):
    before = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(PROPS / f'{filename}.glb'))
    return [obj for obj in scene.objects if obj not in before]


def export(family, tier, objects):
    select(objects)
    for obj in objects:
        obj.data.calc_loop_triangles()
    tris = sum(len(obj.data.loop_triangles) for obj in objects)
    path = PROPS / f'{family}-veg-lod{tier}.glb'
    bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True,
                             export_image_format='AUTO', export_keep_originals=False)
    print(f'{path.name}: {tris} triangles, {path.stat().st_size} bytes')


def copy_model(obj, name):
    copy = obj.copy()
    copy.data = obj.data.copy()
    copy.name = name
    scene.collection.objects.link(copy)
    return copy


def image_data(material):
    # Read the untouched embedded PNG so albedo remains in sRGB.
    original = next(node.image for node in material.node_tree.nodes if node.type == 'TEX_IMAGE')
    with (work / 'source.png').open('wb') as file:
        file.write(original.packed_file.data)
    return Image.open(work / 'source.png').convert('RGBA')


def image_texture(material, label, pixels, data=False, clamp=False):
    path = work / (label + ('.jpg' if pixels.mode == 'RGB' and not data else '.png'))
    pixels.save(path, quality=92, optimize=True)
    image = bpy.data.images.load(str(path))
    image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    image.pack()
    node = material.node_tree.nodes.new('ShaderNodeTexImage')
    node.label = label
    node.image = image
    node.extension = 'EXTEND' if clamp else 'REPEAT'
    return node


def coat(name, color, roughness, normal=None, strength=1, rough_map=None,
         cutoff=None, clamp=False, vertex_colors=None, single_sided=False):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.use_backface_culling = single_sided  # Export front-sided closed solids.
    nodes, links = material.node_tree.nodes, material.node_tree.links
    surface = nodes.get('Principled BSDF')
    surface.inputs['Roughness'].default_value = roughness
    surface.inputs['Specular IOR Level'].default_value = .5
    base = image_texture(material, name + '-color', color, clamp=clamp)
    rgb = base.outputs['Color']
    if vertex_colors:
        tint = nodes.new('ShaderNodeVertexColor')
        tint.layer_name = vertex_colors
        multiply = nodes.new('ShaderNodeMixRGB')
        multiply.blend_type = 'MULTIPLY'
        multiply.inputs[0].default_value = 1
        links.new(rgb, multiply.inputs[1])
        links.new(tint.outputs['Color'], multiply.inputs[2])
        rgb = multiply.outputs[0]
    links.new(rgb, surface.inputs['Base Color'])
    if cutoff is not None:
        mask = nodes.new('ShaderNodeMath')
        mask.operation = 'GREATER_THAN'
        mask.inputs[1].default_value = cutoff
        links.new(base.outputs['Alpha'], mask.inputs[0])
        links.new(mask.outputs[0], surface.inputs['Alpha'])
    if normal:
        source = image_texture(material, name + '-normal', normal, data=True)
        detail = nodes.new('ShaderNodeNormalMap')
        detail.inputs['Strength'].default_value = strength
        links.new(source.outputs['Color'], detail.inputs['Color'])
        links.new(detail.outputs['Normal'], surface.inputs['Normal'])
    if rough_map:
        source = image_texture(material, name + '-roughness', rough_map, data=True)
        links.new(source.outputs['Color'], surface.inputs['Roughness'])
    return material


def rgb_image(values):
    return Image.fromarray(np.uint8(np.clip(values, 0, 255) + .5))


def relief_map(relief, height):
    # Periodic tangent-space derivatives avoid a seam on the back of the trunk.
    x = (np.roll(relief, -1, axis=1) - np.roll(relief, 1, axis=1)) * height
    y = (np.roll(relief, -1, axis=0) - np.roll(relief, 1, axis=0)) * height
    normal = np.stack((-x, y, np.ones_like(x)), axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    return rgb_image(127.5 + 127.5 * normal)


def bark_plates(source):
    # Staggered scales have uneven boundaries and fracture along the stem.
    # All three material maps describe the same plates and underlying grain.
    n = 512
    v, u = np.mgrid[0:n, 0:n] / n
    y, x = v * (2 * np.pi), u * (2 * np.pi)
    rows, cols = 15, 29
    gx = cols*u + .33*np.sin(3*y + 2*x) + .16*np.sin(11*y - 5*x)
    gy = rows*v + .25*np.sin(7*x + 2*y) + .12*np.cos(13*x - 8*y)
    iy, ix = np.floor(gy).astype(int), np.floor(gx).astype(int)
    offsets = np.random.default_rng(143).uniform(.09, .91, (rows, cols, 3))
    first = np.full_like(gx, np.inf)
    second = first.copy()
    plate = np.zeros_like(gx)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cell_y, cell_x = iy + dy, ix + dx
            px, py, value = offsets[cell_y % rows, cell_x % cols].transpose(2, 0, 1)
            distance = (gx - cell_x - px)**2 + (gy - cell_y - py)**2
            second = np.minimum(second, np.maximum(distance, first))
            plate = np.where(distance < first, value, plate)
            first = np.minimum(first, distance)
    width = np.sqrt(second) - np.sqrt(first)
    seams = np.exp(-(width/.069)**2)
    warp = x + .028*np.sin(4*y + 2*x) + .016*np.sin(12*y - 9*x)
    grain = np.sin(71*warp + np.sin(9*y) + .8*np.sin(19*y+13*x))
    splinters = np.exp(-13*grain**2) * (.4 + .6*np.cos(7*y - 3*x)**4)
    scales = (1 - .70*seams - .23*splinters) * (.58 + .42*plate)
    raw = np.asarray(source.convert('RGB').resize((n, n), Image.Resampling.LANCZOS),
                     dtype=np.float32)
    weather = (np.sin(3*x + y) + .5*np.cos(7*x - 2*y))*.5
    color = raw * (.85 + .22*scales[..., None])
    color += (4*weather + 10*scales - 4*seams)[..., None] * (1, .85, .66)
    color = color*.82 + np.dot(color, (.24, .68, .08))[..., None]*.18
    return rgb_image(color), relief_map(scales, 1.10), rgb_image(218 + 30*scales)


def foliage_detail(source):
    # The relief follows the needle strokes in the source color map.
    source = source.convert('RGB').resize((256, 256), Image.Resampling.LANCZOS)
    luma = np.asarray(ImageOps.grayscale(source), dtype=np.float32)
    dense = np.asarray(ImageOps.grayscale(source).filter(ImageFilter.GaussianBlur(2.2)))
    ridges = (luma - dense) / 45
    color = rgb_image(np.asarray(source, dtype=np.float32) + ridges[..., None]*(8, 10, 4))
    return color, relief_map(ridges, 1.6)


def decimate(obj, ratio, pine=False):
    select([obj])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=.00002)
    bpy.ops.object.mode_set(mode='OBJECT')
    # Keep costly geometry where it carries the base/edge of the silhouette.
    if pine:
        group = obj.vertex_groups.new(name='Roots and trunk base')
        for vertex in obj.data.vertices:
            z = vertex.co.z
            if z < .31:
                group.add([vertex.index], max(.22, 1 - z/.31), 'REPLACE')
    modifier = obj.modifiers.new('Keep the folded surface with fewer edges', 'DECIMATE')
    modifier.ratio = ratio
    if pine:
        modifier.vertex_group = group.name
        modifier.invert_vertex_group = True
        modifier.vertex_group_factor = 15
    bpy.ops.object.modifier_apply(modifier=modifier.name)


def sparse_canopy(obj, count):
    # Four triangles form each bent needle fan in the ART-Q2 source. Keep whole
    # fans, including extremities, then fill remaining gaps with well-spread fans.
    mesh = obj.data
    assert len(mesh.polygons) % 4 == 0
    cards = [list(mesh.polygons[i:i+4]) for i in range(0, len(mesh.polygons), 4)]
    positions = np.array([[list(mesh.vertices[index].co)
                          for face in card for index in face.vertices] for card in cards])
    centers = positions.mean(axis=1) * (1, 1, 1.6)
    areas = np.array([sum(face.area for face in card) for card in cards])
    selected = set(positions.min(axis=1).argmin(axis=0)) | set(
        positions.max(axis=1).argmax(axis=0))
    gaps = np.full(len(cards), np.inf)
    for i in sorted(selected):
        gaps = np.minimum(gaps, np.linalg.norm(centers - centers[i], axis=1))
    while len(selected) < count:
        i = int(np.argmax(gaps * areas**.36))
        selected.add(i)
        gaps = np.minimum(gaps, np.linalg.norm(centers - centers[i], axis=1))

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.delete(bm, geom=[face for face in bm.faces if face.index // 4 not in selected],
                    context='FACES')
    bm.to_mesh(mesh)
    bm.free()


def extend_edge_colors(image):
    # Extend opaque RGB four texels into transparent atlas pixels to keep the
    # average mip color on branches from picking up a black fringe.
    pixels = np.array(image)
    color = pixels[..., :3].copy()
    reached = pixels[..., 3] > 76
    for _ in range(4):
        previous = reached.copy()
        for axis, step in ((0, -1), (0, 1), (1, -1), (1, 1)):
            neighbor = np.roll(previous, step, axis=axis)
            band = neighbor & ~reached
            color[band] = np.roll(color, step, axis=axis)[band]
            reached |= neighbor
    pixels[..., :3] = color
    return Image.fromarray(pixels)


def impostor(name, objects, size, views, side_heights=()):
    # Bake the existing mesh directions, including the top for the battle
    # camera. Depth stays inside the original silhouette and root stays at 0.
    for obj in scene.objects:
        obj.hide_render = obj not in objects
    camera = bpy.data.objects.new('Orthographic capture', bpy.data.cameras.new('Capture'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = size
    sun_data = bpy.data.lights.new('Soft warm key', 'SUN')
    sun = bpy.data.objects.new('Soft warm key', sun_data)
    scene.collection.objects.link(sun)
    sun.rotation_euler = (Vector((-.48, .41, -1)).to_track_quat('-Z', 'Y')).to_euler()
    sun_data.energy = 1.2
    sun_data.angle = .16
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get('Background')
    background.inputs[0].default_value = (.59, .66, .72, 1)
    background.inputs[1].default_value = .46
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 8
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    tile = 128
    scene.render.resolution_x = scene.render.resolution_y = tile
    scene.view_settings.view_transform = 'Standard'
    scene.render.image_settings.color_mode = 'RGBA'
    atlas = Image.new('RGBA', (tile * 2, tile * 2))
    vertices, faces, uv = [], [], []
    for i, (center, normal) in enumerate(views):
        center, normal = Vector(center), Vector(normal)
        rotation = (-normal).to_track_quat('-Z', 'Y')
        camera.location = center + normal * (2 * size)
        camera.rotation_euler = rotation.to_euler()
        scene.render.filepath = str(work / 'bake.png')
        bpy.ops.render.render(write_still=True)
        row, col = divmod(i, 2)
        atlas.paste(extend_edge_colors(Image.open(scene.render.filepath).convert('RGBA')),
                    (col * tile, row * tile))
        right = rotation @ Vector((size/2, 0, 0))
        up = rotation @ Vector((0, size/2, 0))
        levels = [0, 1]
        if side_heights and up.z > size/3:
            levels[1:1] = [(height - center.z + up.z)/(2*up.z) for height in side_heights]
        for lower, upper in zip(levels, levels[1:]):
            bottom, top = (2*lower-1)*up, (2*upper-1)*up
            first = len(vertices)
            vertices.extend((center-right+bottom, center+right+bottom,
                             center+right+top, center-right+top))
            faces.append(tuple(range(first, first + 4)))
            v0, v1 = (1-row+lower)/2, (1-row+upper)/2
            uv.extend(((col/2, v0), ((col+1)/2, v0), ((col+1)/2, v1), (col/2, v1)))

    mesh = bpy.data.meshes.new(name + ' mesh')
    mesh.from_pydata(vertices, [], faces)
    layer = mesh.uv_layers.new(name='UVMap')
    for loop, coords in zip(layer.uv, uv):
        loop.vector = coords
    material = coat(name, atlas, 1, cutoff=.21, clamp=True)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    bpy.data.objects.remove(camera, do_unlink=True)
    bpy.data.objects.remove(sun, do_unlink=True)
    return obj


def make_pine():
    trunk, retired_crown = load('pine-compact')
    assert 'trunk' in trunk.name
    bpy.data.objects.remove(retired_crown, do_unlink=True)
    canopy, = load('pine-canopy-q2')
    source = image_data(trunk.data.materials[0])
    albedo, normal, roughness = bark_plates(source)
    trunk_mat = coat('Pine bark plates', albedo, .89, normal, .75, roughness, single_sided=True)
    trunk.data.materials[0] = trunk_mat
    export('pine', 0, [trunk, canopy])

    branch_l1 = copy_model(trunk, 'Pine trunk and root forks LOD1')
    decimate(branch_l1, .46, pine=True)
    branch_l1.data.materials[0] = coat('Mid pine bark', albedo.resize((256, 256)),
                                     .92, normal.resize((128, 128)), .46, single_sided=True)
    export('pine', 1, [branch_l1, canopy])

    branch_l2 = copy_model(trunk, 'Pine trunk and root forks LOD2')
    decimate(branch_l2, .115, pine=True)
    branch_l2.data.materials[0] = coat('Distant pine bark', albedo.resize((64, 64)),
                                     .96, single_sided=True)
    crown_l2 = copy_model(canopy, 'Pine needle fans LOD2')
    sparse_canopy(crown_l2, 49)
    needles = image_data(canopy.data.materials[0]).resize((256, 64), Image.Resampling.LANCZOS)
    crown_l2.data.materials[0] = coat('Distant needle fans', extend_edge_colors(needles), .96,
                                     cutoff=.26, clamp=True,
                                     vertex_colors=canopy.data.color_attributes[0].name)
    export('pine', 2, [branch_l2, crown_l2])

    card = impostor('Red pine baked canopy', [trunk, canopy], 5.66,
                    [((-.08, 0, 2.58), (0, -1, 0)), ((0, .08, 2.58), (1, 0, 0)),
                     ((-.08, .08, 3.76), (0, 0, 1))],
                    # Upright cards sample the root, lower kink and upright stem.
                    side_heights=(0, .55, 1.45, 2.19))
    export('pine', 3, [card])


def make_rock():
    original, = load('rock-q2')
    assets = WORLD / 'materials'
    color = Image.open(assets / 'cc0-granite-color.webp').convert('RGB')
    normal = Image.open(assets / 'cc0-granite-normal.webp').convert('RGB')
    rough = Image.open(assets / 'cc0-granite-rough.webp').convert('L')
    tint = original.data.color_attributes[0].name
    original.data.materials[0] = coat('Jointed granite close', color.resize((512, 512)),
                                      .9, normal.resize((512, 512)), .58, rough.resize((256, 256)),
                                      vertex_colors=tint, single_sided=True)
    export('rock', 0, [original])
    for i, ratio in enumerate((.60, .31, .20), 1):
        obj = copy_model(original, f'Jointed granite LOD{i}')
        decimate(obj, ratio)
        resolution = (256, 128, 32)[i-1]
        obj.data.materials[0] = coat(f'Jointed granite LOD{i}', color.resize((resolution, resolution)),
                                      .95, normal.resize((128, 128)) if i == 1 else None,
                                      strength=.4, vertex_colors=tint, single_sided=True)
        export('rock', i, [obj])


def make_shrub():
    library = load('structures')
    shrub = next(obj for obj in library if obj.name == 'shrub')
    for obj in library:
        if obj is not shrub:
            bpy.data.objects.remove(obj, do_unlink=True)
    rgb, detail = foliage_detail(image_data(shrub.data.materials[0]))
    shrub.data.materials[0] = coat('Forest undergrowth', rgb, .94, detail, .48, single_sided=True)
    export('shrub', 0, [shrub])
    for i, ratio in enumerate((.62, .28), 1):
        obj = copy_model(shrub, f'Forest undergrowth LOD{i}')
        decimate(obj, ratio)
        resolution = (128, 64)[i-1]
        obj.data.materials[0] = coat(f'Forest undergrowth LOD{i}', rgb.resize((resolution, resolution)),
                                      .96, single_sided=True)
        export('shrub', i, [obj])
    card = impostor('Forest undergrowth cards', [shrub], 1.28,
                    [((-.02, 0, .30), (0, -1, 0)), ((0, .02, .30), (1, 0, 0)),
                     ((-.02, .02, .25), (0, 0, 1))])
    export('shrub', 3, [card])


bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
with TemporaryDirectory(prefix='honro-veg-') as directory:
    work = Path(directory)
    make_pine()
    make_rock()
    make_shrub()

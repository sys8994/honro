"""Shared Blender (bpy as a module) helpers for the REBIRTH asset scripts.

Run scripts with /home/user/bvenv/bin/python. Coordinates: the game is Three.js
(+Y up). Blender is +Z up; the glTF exporter maps blender (x, y, z) to
three (x, z, -y). Map/simulation (sx, sy, height) = three (sx, height, sy) =
blender (sx, -sy, height).
"""
import json, math, os, subprocess
import bpy, bmesh
import numpy as np

SRC = os.environ.get('REBIRTH_SRC', '/home/user/rebirth-src')
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
ASSETS = os.path.join(REPO, 'topview/assets/rebirth')


def three2bl(p):
    return (p[0], -p[2], p[1])


def sim2bl(x, y, z):
    return (x, -y, z)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def mesh_object(name, verts, faces, uvs=None, colors=None, material=None, smooth=True):
    """verts (n,3) and faces (list or (m,3|4)); uvs per loop (k,2); colors per vertex (n,4), linear."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    if uvs is not None:
        layer = me.uv_layers.new(name='UVMap')
        layer.data.foreach_set('uv', np.asarray(uvs, np.float32).ravel())
    if colors is not None:
        attr = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        c = np.asarray(colors, np.float32)
        if c.shape[1] == 3:
            c = np.concatenate([c, np.ones((len(c), 1), np.float32)], 1)
        attr.data.foreach_set('color', c.ravel())
        me.color_attributes.render_color_index = 0
        me.color_attributes.active_color_index = 0
    me.validate(); me.update()
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if material:
        me.materials.append(material)
    return ob


def load_image(path, colorspace='sRGB'):
    img = bpy.data.images.load(path, check_existing=True)
    img.colorspace_settings.name = colorspace
    return img


def pbr_material(name, color=None, normal=None, orm=None, base=(1, 1, 1), rough=.9, metal=0., normal_scale=1.,
                 alpha_clip=None, double=False, vertex_color=True):
    """glTF-exportable Principled material. color/normal/orm are file paths.
    orm uses glTF packing (R occlusion ignored here, G roughness, B metalness)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(b.outputs[0], out.inputs[0])
    b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if color:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = load_image(color)
        nt.links.new(t.outputs[0], b.inputs['Base Color'])
        if alpha_clip is not None:
            nt.links.new(t.outputs[1], b.inputs['Alpha'])
    if normal:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = load_image(normal, 'Non-Color')
        n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value = normal_scale
        nt.links.new(t.outputs[0], n.inputs['Color']); nt.links.new(n.outputs[0], b.inputs['Normal'])
    if orm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = load_image(orm, 'Non-Color')
        s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs[0], s.inputs[0])
        nt.links.new(s.outputs[1], b.inputs['Roughness']); nt.links.new(s.outputs[2], b.inputs['Metallic'])
    if hasattr(m, 'use_backface_culling'):
        m.use_backface_culling = not double
    return m


def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def apply_transform(ob):
    ob.data.transform(ob.matrix_world); ob.parent = None
    ob.matrix_world.identity()
    ob.data.update()


def export_glb(path, objects, quality=85, skins=False, animations=False, extra=None):
    """Plain float GLB with WebP textures. No Draco/quantization (the runtime needs raw metres)."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    os.makedirs(os.path.dirname(path), exist_ok=True)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=not skins,
              export_texcoords=True, export_normals=True, export_tangents=False, export_materials='EXPORT',
              export_image_format='WEBP', export_image_quality=quality, export_skins=skins,
              export_animations=animations, export_morph=False, export_attributes=True,
              export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    kw.update(extra or {})
    known = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    bpy.ops.export_scene.gltf(**{k: v for k, v in kw.items() if k in known})
    print('exported', path, os.path.getsize(path) // 1024, 'KiB')


def view(out, *glbs, **opts):
    """Render a contact sheet with the game's own Three.js. opts: views, light, size, ground, human."""
    cmd = ['node', os.path.join(REPO, 'tools/rebirth/glbview.cjs'), out, *glbs]
    for k, v in opts.items():
        cmd += ['--' + k] + ([] if v is True else [str(v)])
    print(subprocess.run(cmd, capture_output=True, text=True).stdout[-3000:])


def terrain():
    """Stage 1 terrain, already in blender axes: dict name -> (verts, faces)."""
    d = np.load(os.path.join(SRC, 'stage1/terrain_three.npz'))
    out = {}
    for k in {n[:-2] for n in d.files}:
        v = d[k + '_v']; out[k] = (np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1), d[k + '_f'])
    return out


class Ground:
    """height(sim_x, sim_y) by ray casting the walkable ground mesh."""
    def __init__(self):
        from mathutils.bvhtree import BVHTree
        v, f = terrain()['cteGround']
        self.tree = BVHTree.FromPolygons([tuple(map(float, p)) for p in v], [tuple(map(int, t)) for t in f])

    def __call__(self, x, y):
        hit = self.tree.ray_cast((x, -y, 60), (0, 0, -1))
        return hit[0].z if hit[0] else None


def layout():
    return json.load(open(os.path.join(SRC, 'stage1/layout.json')))

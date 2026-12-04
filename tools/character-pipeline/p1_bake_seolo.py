"""Sculpt dense cloth panels and bake a compact tangent-normal and ORM atlas."""

import argparse
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


# Each strip is an open or wrapped panel with a single ordered quad chart.
CLOTH = {
    'Q2 | Jacket back': (24, False, .81),
    'Q2 | Jacket left overlap': (20, False, .78),
    'Q2 | Jacket right underlap': (20, False, .80),
    'P1 | crossed lapel': (14, True, .88),
    'P1 | inner return': (14, True, .87),
    'P1 | Recessed neckline lining': (11, False, .91),
    'Q2 | Cut over-sleeve l': (20, True, .83),
    'Q2 | Cut over-sleeve r': (20, True, .83),
    'Q2 | Gathered linen sleeve l': (20, True, .90),
    'Q2 | Gathered linen sleeve r': (20, True, .90),
    'Q2 | Trousers with gathered knee l': (22, True, .91),
    'Q2 | Trousers with gathered knee r': (22, True, .91),
    'Q2 | Linen underlap': (18, False, .88),
    'Q2 | Left wrap': (18, False, .82),
    'Q2 | Right wrap': (18, False, .82),
    'Q2 | Rear linen gore': (18, False, .87),
    'Q2 | Split back left': (18, False, .83),
    'Q2 | Split back right': (18, False, .83),
    'Q2 | Compression of waist sash': (34, True, .78),
    'Q2 | Russet binding': (34, True, .76),
    'Q2 | Upper sash return': (34, True, .76),
    'P1 | Hanging sash fold': (8, False, .79),
    'Q2 | Quiver harness re-cut': (7, False, .66),
}
SIDES=5
UV_NAME='Cloth atlas'


def make_uv(mesh, cell=None, columns=None, closed=False):
    layer=mesh.uv_layers.new(name=UV_NAME)
    if cell is None:
        for loop in layer.data:
            loop.uv=(.017,.017)
        return
    width=columns if closed else columns-1
    height=len(mesh.vertices)//columns-1
    if len(mesh.polygons)!=width*height:
        raise ValueError(f'{mesh.name}: invalid authored cloth chart')
    left, bottom = cell%SIDES/SIDES, cell//SIDES/SIDES
    border=.012
    scale=1/SIDES-2*border
    for polygon in mesh.polygons:
        y,x=divmod(polygon.index,width)
        for index,(u,v) in zip(polygon.loop_indices,((x,y),(x+1,y),(x+1,y+1),(x,y+1))):
            layer.data[index].uv=(left+border+scale*u/width,bottom+border+scale*v/height)


def clone_for_bake(source,scene):
    clone=bpy.data.objects.new(source.name+' copy',source.data.copy())
    scene.collection.objects.link(clone)
    return clone


def refine_surface(high,name):
    bpy.context.view_layer.objects.active=high
    subdiv=high.modifiers.new('Segmented sculpt surface','SUBSURF')
    subdiv.subdivision_type='SIMPLE'
    subdiv.levels=subdiv.render_levels=3
    bpy.ops.object.modifier_apply(modifier=subdiv.name)
    mesh=high.data
    coords=np.empty((len(mesh.vertices),3),dtype=np.float32)
    normals=np.empty_like(coords)
    mesh.vertices.foreach_get('co',coords.ravel())
    mesh.vertices.foreach_get('normal',normals.ravel())
    x,y,z=coords.T
    # Small compression folds follow the overlap, cuff and longitudinal cloth directions.
    if 'sash' in name.lower() or 'binding' in name or 'return' in name:
        phase=97*z+23*x-9*y
        amp=.0017
    elif 'sleeve' in name or 'knee' in name:
        phase=70*z+30*x-13*y+1.3*np.sin(28*x)
        amp=.0018
    else:
        phase=65*x+13*z-33*y+1.4*np.sin(19*z)
        amp=.0016
    broad=np.sin(phase)**3
    secondary=.37*np.sin(phase*1.6+1.1*np.sin(28*y+11*z))**3
    relief=amp*(broad+secondary)*(.69+.31*np.sin(28*z+11*x)**2)
    coords+=normals*relief[:,None]
    mesh.vertices.foreach_set('co',coords.ravel())
    high.data.update()


def image(size,name):
    result=bpy.data.images.new(name,width=size,height=size,alpha=False,float_buffer=False)
    result.colorspace_settings.name='Non-Color'
    return result


def bake_material(image):
    material=bpy.data.materials.new('Cloth atlas bake target')
    material.use_nodes=True
    target=material.node_tree.nodes.new('ShaderNodeTexImage')
    target.image=image
    material.node_tree.nodes.active=target
    return material,target


def occlusion_roughness(mesh,roughness):
    # Sample geometry occlusion once in the dense sculpt. The bake transfers
    # these linear values to the low UVs at either resolution.
    points=[v.co.copy() for v in mesh.vertices]
    normals=[v.normal.copy() for v in mesh.vertices]
    tree=BVHTree.FromPolygons(points,[tuple(p.vertices) for p in mesh.polygons])
    colors=np.empty((len(points),4),dtype=np.float32)
    up=Vector((0,0,1))
    for index,(point,normal) in enumerate(zip(points,normals)):
        tangent=normal.cross(up).normalized() if abs(normal.z)<.9 else normal.cross(Vector((1,0,0))).normalized()
        cross=normal.cross(tangent).normalized()
        start=point+normal*.0008
        hits=0
        for ray in (normal,normal*.50+tangent,normal*.50-tangent,normal*.50+cross,normal*.50-cross):
            _,_,_,distance=tree.ray_cast(start,ray,.021)
            hits+=distance is not None
        colors[index]=(1-.47*hits/5,roughness,0.,1.)
    ao=mesh.color_attributes.new(name='Fabric response',type='FLOAT_COLOR',domain='POINT')
    ao.data.foreach_set('color',colors.ravel())
    material=bpy.data.materials.get('Dense cloth response')
    if material:
        return material
    material=bpy.data.materials.new('Dense cloth response')
    material.use_nodes=True
    nodes=material.node_tree.nodes
    links=material.node_tree.links
    attribute=nodes.new('ShaderNodeVertexColor')
    attribute.layer_name=ao.name
    emission=nodes.new('ShaderNodeEmission')
    links.new(attribute.outputs['Color'],emission.inputs['Color'])
    links.new(emission.outputs[0],nodes.get('Material Output').inputs['Surface'])
    return material


def pack_texture(result,size,neutral,file):
    # UV cell zero belongs to untouched skin, hair, boots and hand wraps.
    pixels=np.empty(size*size*4,dtype=np.float32)
    result.pixels.foreach_get(pixels)
    pixels=pixels.reshape(size,size,4)
    pixels[:size//SIDES,:size//SIDES]=neutral
    result.pixels.foreach_set(pixels.ravel())
    result.file_format='PNG'
    result.filepath_raw=str(file)
    result.save()
    result.pack()


def wire_material(material,normal,orm):
    nodes=material.node_tree.nodes
    links=material.node_tree.links
    shader=nodes.get('Principled BSDF')
    normal_image=nodes.new('ShaderNodeTexImage')
    normal_image.image=normal
    normal_image.label='Baked tangent normals | high to low'
    normal_map=nodes.new('ShaderNodeNormalMap')
    normal_map.uv_map=UV_NAME
    normal_map.inputs['Strength'].default_value=.68
    links.new(normal_image.outputs['Color'],normal_map.inputs['Color'])
    links.new(normal_map.outputs['Normal'],shader.inputs['Normal'])
    orm_image=nodes.new('ShaderNodeTexImage')
    orm_image.image=orm
    orm_image.label='R ambient occlusion · G roughness · B metallic'
    sep=nodes.new('ShaderNodeSeparateColor')
    links.new(orm_image.outputs['Color'],sep.inputs['Color'])
    links.new(sep.outputs['Green'],shader.inputs['Roughness'])
    links.new(sep.outputs['Blue'],shader.inputs['Metallic'])
    group=bpy.data.node_groups.get('glTF Material Output')
    if group is None:
        group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
        group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
    gltf=nodes.new('ShaderNodeGroup')
    gltf.node_tree=group
    links.new(sep.outputs['Red'],gltf.inputs['Occlusion'])


def bake(out,size):
    scene=bpy.context.scene
    cloth=bpy.data.materials['Party • cloth, skin and wood']
    pbr=cloth.copy()
    pbr.name='Seolo | cloth, linen and skin'
    objects={o.name:o for o in scene.objects if o.type=='MESH'}
    for name,(columns,closed,_roughness) in CLOTH.items():
        make_uv(objects[name].data,list(CLOTH).index(name)+1,columns,closed)
    for name,obj in objects.items():
        if name in {'SeoloBow','SeoloBowString','SeoloArrow','SeoloQuiver','Sash ties and charm'}:
            continue
        if name not in CLOTH:
            make_uv(obj.data)
        for index,material in enumerate(obj.data.materials):
            if material==cloth:
                obj.data.materials[index]=pbr

    sculpt=bpy.data.scenes.new('P1 | Dense cut, seam compression and cloth relief')
    tool=bpy.data.scenes.new('P1 | Atlas baking layout')
    bpy.context.window.scene=tool
    tool.render.engine='CYCLES'
    tool.cycles.samples=1
    normal=image(size,f'Seolo cloth normal {size}')
    orm=image(size,f'Seolo cloth ORM {size}')
    target,slot=bake_material(normal)
    low=[]
    high=[]
    for index,(name,(_columns,_closed,roughness)) in enumerate(CLOTH.items()):
        original=objects[name]
        lo=clone_for_bake(original,tool)
        hi=clone_for_bake(original,tool)
        refine_surface(hi,name)
        response=occlusion_roughness(hi.data,roughness)
        shown=bpy.data.objects.new('Relief | '+name,hi.data.copy())
        sculpt.collection.objects.link(shown)
        shown.data.materials.clear()
        shown.data.materials.append(cloth)
        offset=Vector(((index%8)*3,(index//8)*3,0))
        lo.location=offset
        hi.location=offset
        hi.data.materials.clear()
        hi.data.materials.append(response)
        lo.data.materials.clear()
        lo.data.materials.append(target)
        low.append(lo)
        high.append(hi)
    sculpt['purpose']='Preserves cloth high surface separately from runtime UV meshes'
    bpy.ops.object.select_all(action='DESELECT')
    for obj in low:
        obj.select_set(True)
    bpy.context.view_layer.objects.active=low[0]
    bpy.ops.object.join()
    merged=bpy.context.view_layer.objects.active
    for obj in high:
        obj.select_set(True)
    arguments=dict(use_selected_to_active=True,max_ray_distance=.014,cage_extrusion=.005,margin=6,
                   margin_type='EXTEND')
    bpy.ops.object.bake(type='NORMAL',normal_space='TANGENT',**arguments)
    pack_texture(normal,size,(.5,.5,1,1),out.with_name(f'cloth-normal-{size}.png'))
    slot.image=orm
    bpy.ops.object.bake(type='EMIT',**arguments)
    pack_texture(orm,size,(1,cloth.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value,0,1),
                 out.with_name(f'cloth-orm-{size}.png'))
    bpy.context.window.scene=scene
    for obj in list(tool.objects):
        bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.scenes.remove(tool)
    wire_material(pbr,normal,orm)
    scene['Seolo cloth PBR']=f'{size} UV atlas | tangent normal and ORM | existing painted base color'
    bpy.ops.wm.save_as_mainfile(filepath=str(out))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--size',type=int,choices=(1024,2048),required=True)
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    bake(args.output.resolve(),args.size)


if __name__=='__main__':
    main()

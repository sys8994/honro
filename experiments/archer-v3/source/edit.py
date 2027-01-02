"""Optional Blender 4.3 authoring copy of compiled meshes, shapekeys and takes.
Run blender -b -t 3 -P edit.py -- Archer.glb Archer.blend
"""
import bpy,sys,os
from mathutils import Vector
src,dst=sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(src),bone_heuristic='TEMPERANCE',import_pack_images=True)
scene=bpy.context.scene
print('data:',len(bpy.data.meshes),len(bpy.data.actions),len(bpy.data.armatures))
for a in bpy.data.armatures:
 a.display_type='STICK'
for o in bpy.data.objects:
 if o.type=='ARMATURE':o.show_in_front=False;o.hide_render=True
 if o.type=='MESH' and o.data.shape_keys:print(o.name,len(o.data.shape_keys.key_blocks))
 if o.type=='MESH' and o.name.startswith('Part_'):o.name=o.name[5:]
scene.frame_set(1)
scene.frame_start=1;scene.frame_end=120
scene.unit_settings.system='METRIC'
scene.view_settings.view_transform='Standard'
for s in bpy.data.screens:
 for a in s.areas:
  if a.type=='VIEW_3D':
   sp=a.spaces.active
   sp.region_3d.view_distance=3.26
   sp.region_3d.view_location=Vector((0,0,.94))
   sp.region_3d.view_rotation=Vector((.48,1.,-.125)).to_track_quat('-Z','Y')
   sp.shading.type='SOLID'
   sp.shading.color_type='VERTEX'
   sp.overlay.show_floor=False;sp.overlay.show_axis_x=False;sp.overlay.show_axis_y=False;sp.overlay.show_extras=False;sp.overlay.show_relationship_lines=False;sp.overlay.show_bones=False
   sp.shading.type='MATERIAL'
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(dst),compress=True)

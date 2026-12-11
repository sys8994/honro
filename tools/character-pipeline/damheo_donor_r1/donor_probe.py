import bpy,sys,bmesh
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=__import__('os').environ.get('DONOR_DIR','/tmp/donor')+'/east-asian-man-head.glb')
o=[x for x in bpy.data.objects if x.type=='MESH'][0]
print(o.name,o.location[:],o.rotation_euler[:],o.scale[:],o.parent)
import numpy as np
M=o.matrix_world
co=np.array([ (M@v.co)[:] for v in o.data.vertices])
print('min',co.min(0),'max',co.max(0))
for im in bpy.data.images:
    im.filepath_raw=__import__('os').environ.get('DONOR_DIR','/tmp/donor')+f'/tex_{im.name}.png'; im.file_format='PNG'; im.save()
mat=o.data.materials[0]
for n in mat.node_tree.nodes: print(n.type,n.name,[ (i.name, i.default_value if hasattr(i,'default_value') and not i.is_linked else 'L') for i in n.inputs if i.name in('Metallic','Roughness','Base Color')])

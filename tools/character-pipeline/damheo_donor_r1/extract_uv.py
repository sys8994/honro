# step C1: new clean UV (smart project), export triangle data for the texture painter
import os as _os
SCR=_os.environ.get('SCRATCH','/tmp/damheo-donor'); DON=_os.environ.get('DONOR_DIR','/tmp/donor'); REPO=_os.environ.get('HONRO_REPO','.')
import bpy, numpy as np, sys
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=args[0])
o=bpy.data.objects['Head | donor east asian']; me=o.data
old_uv=me.uv_layers.active.name
new=me.uv_layers.new(name='AgedUV'); me.uv_layers.active=new
for x in bpy.context.view_layer.objects: x.select_set(False)
bpy.context.view_layer.objects.active=o; o.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.009, area_weight=0.0, scale_to_bounds=True)
bpy.ops.object.mode_set(mode='OBJECT')
me=o.data; new=me.uv_layers['AgedUV']
me.calc_loop_triangles()
n=len(me.loop_triangles)
tri_v=np.zeros((n,3),int); tri_l=np.zeros((n,3),int)
for i,t in enumerate(me.loop_triangles): tri_v[i]=t.vertices[:]; tri_l[i]=t.loops[:]
co=np.array([v.co[:] for v in me.vertices]); nr=np.array([v.normal[:] for v in me.vertices])
uo=np.array([d.uv[:] for d in me.uv_layers[old_uv].data]); un=np.array([d.uv[:] for d in new.data])
# hands skin colour reference
h=bpy.data.objects['Skin | original hands'].data
ca=h.color_attributes.active_color
hc=np.array([c.color[:] for c in ca.data])[:, :3] if ca else None
print('hand colour attr',ca.domain if ca else None, hc.mean(0) if hc is not None else None)
np.savez(SCR+'/tri.npz',co=co,nr=nr,tri_v=tri_v,tri_l=tri_l,uo=uo,un=un,hand=hc.mean(0) if hc is not None else np.zeros(3))
bpy.ops.wm.save_as_mainfile(filepath=args[1])
print('tris',n)

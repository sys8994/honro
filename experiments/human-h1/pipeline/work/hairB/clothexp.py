"""bvenv python clothexp.py cloth.blend cloth.npz : evaluated world space triangles of the clothing, hair objects skipped"""
import bpy,sys,numpy as np
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2]);dg=bpy.context.evaluated_depsgraph_get();V=[];F=[];n=0;I=[];names=[]
for o in bpy.data.objects:
    print(o.name,o.type,o.hide_render,[c.name for c in o.users_collection])
    if o.type!='MESH' or o.hide_render: continue
    e=o.evaluated_get(dg);m=e.to_mesh();m.calc_loop_triangles();v=np.empty(len(m.vertices)*3);m.vertices.foreach_get('co',v);t=np.empty(len(m.loop_triangles)*3,int);m.loop_triangles.foreach_get('vertices',t)
    M=np.array(o.matrix_world);v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3];V.append(v);F.append(t.reshape(-1,3)+n);I.append(np.full(len(F[-1]),len(names)));names.append(o.name);n+=len(v);print('  ',len(v),v.min(0).round(3),v.max(0).round(3))
np.savez(sys.argv[-1],v=np.concatenate(V).astype(np.float32),t=np.concatenate(F),i=np.concatenate(I),names=np.array(names))

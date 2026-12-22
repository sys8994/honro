import bpy,sys
f=sys.argv[1];bpy.ops.wm.open_mainfile(filepath=f)
for o in [o for o in bpy.data.objects if o.name.startswith('cloth_lint')]: bpy.data.objects.remove(o)
for i in bpy.data.images:
    if i.packed_file: i.filepath='//tex/'+i.name
bpy.ops.outliner.orphans_purge(do_recursive=True)
sc=bpy.context.scene;sc.render.filepath='//render.png';sc.render.resolution_x,sc.render.resolution_y=1200,1500
for d in (bpy.data.hair_curves,bpy.data.meshes):
    for x in sorted(d,key=lambda x:-(len(x.points) if hasattr(x,'points') else len(x.vertices)))[:6]: print('SZ',x.name,len(x.points) if hasattr(x,'points') else len(x.vertices))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_mainfile(compress=True)
print('LIGHTS',[o.name for o in bpy.data.objects if o.type=='LIGHT'],sc.world and sc.world.name)

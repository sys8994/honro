import bpy, sys, json, struct
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=args[0])
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
kept={t.name for t in rig.animation_data.nla_tracks}; print('nla tracks',len(kept))
rig.animation_data.action=None; rig.animation_data.use_nla=True
bpy.ops.export_scene.gltf(filepath=args[1],export_format='GLB',export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,
    export_optimize_animation_size=True,use_active_scene=True,use_renderable=True,export_image_format='AUTO',export_jpeg_quality=90)
b=open(args[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n])
print('anims',len(g['animations']),'skins',len(g['skins']),'meshes',len(g['meshes']),'images',len(g.get('images',[])),'bytes',len(b))
assert {a['name'] for a in g['animations']}==kept

print('materials',[(m['name'],m.get('alphaMode','OPAQUE'),m.get('alphaCutoff'),m.get('doubleSided')) for m in g['materials']])
print('images',[(i.get('name'),i.get('mimeType')) for i in g['images']])
import hashlib; print('sha256',hashlib.sha256(b).hexdigest())

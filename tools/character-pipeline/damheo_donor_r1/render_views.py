# usage: python3 -I render_views.py -- <blend> <outprefix> [views...]
import os as _os
SCR=_os.environ.get('SCRATCH','/tmp/damheo-donor'); DON=_os.environ.get('DONOR_DIR','/tmp/donor'); REPO=_os.environ.get('HONRO_REPO','.')
import bpy, sys, math, mathutils
args=sys.argv[sys.argv.index('--')+1:]
src,out=args[0],args[1]
views=args[2:] or ['front','q45','side','body','game']
if src.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=src)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
sc=bpy.context.scene
arm=next((o for o in sc.objects if o.type=='ARMATURE'),None)
# rest-ish pose: use Idle frame 0 if exists
if arm and arm.animation_data is None: arm.animation_data_create()
import os
ACT=os.environ.get('ACT','Idle'); FR=int(os.environ.get('FR','1'))
if arm and ACT in bpy.data.actions:
    arm.animation_data.action=bpy.data.actions[ACT]
    try:
        slot=bpy.data.actions[ACT].slots[0]; arm.animation_data.action_slot=slot
    except Exception: pass
sc.frame_set(FR)
dg=bpy.context.evaluated_depsgraph_get()
def headpos():
    if arm:
        for n in ('head','Head','DEF-head','mixamorig:Head'):
            if n in arm.pose.bones:
                pb=arm.pose.bones[n]; return arm.matrix_world@((pb.head+pb.tail)/2)
    return mathutils.Vector((0,0,1.55))
H=headpos()
for o in list(sc.objects):
    if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=48; sc.cycles.use_denoising=True
sc.render.resolution_x=900; sc.render.resolution_y=900; sc.render.film_transparent=False
w=sc.world or bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True
bg=w.node_tree.nodes.get('Background'); bg.inputs[0].default_value=(0.16,0.16,0.17,1); bg.inputs[1].default_value=0.6
sc.view_settings.view_transform='AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
def light(name,loc,energy,size=1.0,col=(1,1,1)):
    l=bpy.data.lights.new(name,'AREA'); l.energy=energy; l.size=size; l.color=col
    o=bpy.data.objects.new(name,l); sc.collection.objects.link(o); o.location=loc
    d=H-mathutils.Vector(loc); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
# forward axis: assume character faces -Y (blender glTF import convention)
fwd=mathutils.Vector((0,-1,0))
light('key',H+mathutils.Vector((-1.2,-1.6,0.9)),120,1.2,(1,0.96,0.9))
light('fill',H+mathutils.Vector((1.5,-1.2,0.2)),35,1.5,(0.85,0.9,1))
light('rim',H+mathutils.Vector((0.6,1.6,0.8)),90,1.0)
cam=bpy.data.cameras.new('C'); co=bpy.data.objects.new('C',cam); sc.collection.objects.link(co); sc.camera=co
def shoot(tag,az,el,dist,target,lens):
    a=math.radians(az); e=math.radians(el)
    p=target+mathutils.Vector((math.sin(a)*math.cos(e)*dist,-math.cos(a)*math.cos(e)*dist,math.sin(e)*dist))
    co.location=p; co.rotation_euler=(target-p).to_track_quat('-Z','Y').to_euler(); cam.lens=lens
    sc.render.filepath=f"{out}_{tag}.png"; bpy.ops.render.render(write_still=True); print('wrote',sc.render.filepath)
T=H+mathutils.Vector((0,0,-0.02))
for v in views:
    if v=='front': shoot(v,0,3,0.85,T,85)
    elif v=='q45': shoot(v,40,5,0.85,T,85)
    elif v=='side': shoot(v,90,3,0.85,T,85)
    elif v=='body': shoot(v,25,6,4.6,mathutils.Vector((H.x,H.y,0.85)),50)
    elif v=='game':
        sc.render.resolution_x=1280; sc.render.resolution_y=720
        shoot(v,35,40,5.5,mathutils.Vector((H.x,H.y,0.85)),40)
        sc.render.resolution_x=900; sc.render.resolution_y=900

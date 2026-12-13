# usage: python3 -I review.py -- <blend> <outprefix> [views]   views: f p s b q k(back3/4) g(ortho grid front) gs (ortho grid side) body game
import bpy, sys, math, mathutils, os
args=sys.argv[sys.argv.index('--')+1:]; src,out=args[0],args[1]; views=args[2:] or ['f','p','s','k','b']
bpy.ops.wm.open_mainfile(filepath=src)
sc=bpy.context.scene; arm=next(o for o in sc.objects if o.type=='ARMATURE')
ACT=os.environ.get('ACT','Idle'); FR=int(os.environ.get('FR','1'))
if ACT=='REST': arm.data.pose_position='REST'
else:
    arm.animation_data.action=bpy.data.actions[ACT]
    try: arm.animation_data.action_slot=bpy.data.actions[ACT].slots[0]
    except Exception: pass
sc.frame_set(FR)
pb=arm.pose.bones['head']; Mh=arm.matrix_world@pb.matrix
H=Mh@mathutils.Vector((0,0.055,0)) if ACT!='REST' else mathutils.Vector((0,-0.035,1.565))
# head facing basis (from rest: forward -Y, up Z) carried by the head bone
Rrest=arm.data.bones['head'].matrix_local.to_3x3(); Rcur=(arm.matrix_world.to_3x3()@pb.matrix.to_3x3()) if ACT!='REST' else Rrest
Rd=Rcur@Rrest.inverted()
for o in list(sc.objects):
    if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
sc.render.engine='CYCLES'; sc.cycles.samples=int(os.environ.get('SPP','40')); sc.cycles.use_denoising=True
RX=int(os.environ.get('RX','700')); RY=int(os.environ.get('RY','800'))
w=sc.world or bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True
bg=w.node_tree.nodes.get('Background'); bg.inputs[0].default_value=(0.10,0.10,0.11,1); bg.inputs[1].default_value=1.0
def light(name,loc,energy,size,col=(1,1,1)):
    l=bpy.data.lights.new(name,'AREA'); l.energy=energy; l.size=size; l.color=col
    o=bpy.data.objects.new(name,l); sc.collection.objects.link(o); o.location=H+Rd@mathutils.Vector(loc)
    o.rotation_euler=(H-o.location).to_track_quat('-Z','Y').to_euler()
light('key',(0.9,-1.7,0.9),62,1.2,(1,0.95,0.88)); light('fill',(-1.6,-1.0,0.1),30,1.8,(0.85,0.9,1)); light('rim',(-0.5,1.6,0.9),60,1.2); light('rim2',(1.2,1.2,0.4),30,1.2)
cam=bpy.data.cameras.new('C'); co=bpy.data.objects.new('C',cam); sc.collection.objects.link(co); sc.camera=co
def shoot(tag,az,el,dist,target,lens,ortho=None,res=None):
    a=math.radians(az); e=math.radians(el)
    off=mathutils.Vector((math.sin(a)*math.cos(e)*dist,-math.cos(a)*math.cos(e)*dist,math.sin(e)*dist))
    p=target+Rd@off; co.location=p; co.rotation_euler=(target-p).to_track_quat('-Z','Y').to_euler()
    if ortho: cam.type='ORTHO'; cam.ortho_scale=ortho
    else: cam.type='PERSP'; cam.lens=lens
    sc.render.resolution_x,sc.render.resolution_y=res or (RX,RY)
    sc.render.filepath=f"{out}_{tag}.png"; bpy.ops.render.render(write_still=True)
for v in views:
    if v=='f': shoot(v,0,2,0.95,H,85)
    elif v=='p': shoot(v,-24,4,0.95,H,85)
    elif v=='q': shoot(v,40,4,0.95,H,85)
    elif v=='s': shoot(v,90,2,0.95,H,85)
    elif v=='k': shoot(v,140,6,0.95,H,85)
    elif v=='b': shoot(v,180,4,0.95,H,85)
    elif v=='t': shoot(v,0,60,0.95,H,85)
    elif v=='g': shoot(v,0,0,1.0,mathutils.Vector((0,0,1.55)),50,ortho=0.30,res=(1200,1200))
    elif v=='gs': shoot(v,90,0,1.0,mathutils.Vector((0,-0.03,1.55)),50,ortho=0.30,res=(1200,1200))
    elif v=='body': shoot(v,25,6,4.6,mathutils.Vector((H.x,H.y,0.85)),50,res=(RX,RY) if 'RX' in os.environ else (800,1000))
    elif v=='bodyb': shoot(v,155,6,4.6,mathutils.Vector((H.x,H.y,0.85)),50,res=(800,1000))
    elif v=='game': shoot(v,35,40,5.5,mathutils.Vector((H.x,H.y,0.85)),40,res=(1280,720))
    elif v in('hand','handb','handt','side'):
        HL=arm.matrix_world@(arm.pose.bones['hand_l'].matrix@mathutils.Vector((0,0.07,0)))
        if v=='hand': shoot(v,20,8,0.75,HL,85,res=(800,800))
        elif v=='handb': shoot(v,115,10,0.75,HL,85,res=(800,800))
        elif v=='handt': shoot(v,-45,35,0.75,HL,85,res=(800,800))
        else: shoot(v,90,4,4.6,mathutils.Vector((H.x,H.y,0.85)),50,res=(RX,RY) if 'RX' in os.environ else (800,1000))
    elif v.startswith('c,'):
        _p=v.split(','); shoot(_p[1],float(_p[2]),float(_p[3]),float(_p[4]),mathutils.Vector((float(_p[5]),float(_p[6]),float(_p[7]))),float(_p[8]),res=(RX,RY))
    elif v=='of': shoot(v,0,0,3.0,mathutils.Vector((0.05,0,0.95)),50,ortho=2.0,res=(900,900))
    elif v=='ol': shoot(v,90,0,3.0,mathutils.Vector((0,0,0.95)),50,ortho=2.0,res=(900,900))
    elif v=='o3': shoot(v,45,10,3.0,mathutils.Vector((0.1,0,0.95)),50,ortho=2.0,res=(900,900))
    elif v=='og': shoot(v,35,40,3.0,mathutils.Vector((0.1,0,1.0)),50,ortho=1.5,res=(900,900))

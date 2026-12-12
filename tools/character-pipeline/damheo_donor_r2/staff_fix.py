# Damheo donor R2 — step 4: re-seat the staff hold of the locomotion/idle pose (staff no longer passes through the left sleeve and skirt)
# usage: python3 -I staff_fix.py -- in.blend out.blend
import bpy,sys,os,json,math,numpy as np
a_=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=a_[0])
arm=bpy.data.objects['damheo | Armature']; sc=bpy.context.scene
exec(open(os.path.dirname(os.path.abspath(__file__))+'/staff_lib.py').read())
OFF=Vector((0.07,-0.09,0.0)); BONES=('upperarm_l','lowerarm_l','hand_l')
def held():
    M=arm.pose.bones['Held'].matrix; return M.translation.copy(),(M.to_3x3()@Vector((0,1,0))).normalized()
setact(bpy.data.actions['Idle']); sc.frame_set(0); bpy.context.view_layer.update(); p0,a0=held()
def close():
    p,ax=held(); return 1.0 if ((p-p0).length<0.02 and math.degrees(ax.angle(a0))<2.0) else 0.0
report={}
for act in sorted(bpy.data.actions,key=lambda a:a.name):
    setact(act); f0,f1=[int(v) for v in act.frame_range]
    sc.frame_set(f0); bpy.context.view_layer.update(); ws=close(); sc.frame_set(f1); bpy.context.view_layer.update(); we=close()
    if ws==0 and we==0: continue
    frames=list(range(f0,f1+1)); pb=arm.pose.bones
    # pass 0: measure before, record originals
    before=0; orig=[]
    for fr in frames:
        sc.frame_set(fr); bpy.context.view_layer.update(); before+=overlaps()
        orig.append(([pb[b].rotation_quaternion.copy() for b in BONES],pb['Held'].location.copy()))
    # pass 1: bake originals on every frame (so each frame can be edited independently)
    for fr,(qs,loc) in zip(frames,orig):
        for b,q in zip(BONES,qs):
            pb[b].rotation_quaternion=q; pb[b].keyframe_insert('rotation_quaternion',frame=fr)
        pb['Held'].location=loc; pb['Held'].keyframe_insert('location',frame=fr)
    # pass 2: shift
    prev={b:None for b in BONES}; reach=0
    for fr in frames:
        t=(fr-f0)/max(1,f1-f0); s=t*t*(3-2*t); w=ws+(we-ws)*s
        sc.frame_set(fr); bpy.context.view_layer.update()
        if w>1e-4: reach=max(reach,shift_pose(OFF*w))
        for b in BONES:
            q=pb[b].rotation_quaternion.copy()
            if prev[b] is not None and prev[b].dot(q)<0: q.negate(); pb[b].rotation_quaternion=q
            prev[b]=q; pb[b].keyframe_insert('rotation_quaternion',frame=fr)
        pb['Held'].keyframe_insert('location',frame=fr)
    after=0
    for fr in frames:
        sc.frame_set(fr); bpy.context.view_layer.update(); after+=overlaps()
    report[act.name]=dict(frames=len(frames),w=(ws,we),before=before,after=after,reach=round(reach,3))
    print('staff:',act.name,report[act.name])
arm.animation_data.action=None
json.dump(report,open(os.path.dirname(a_[1])+'/staff_report.json','w'),indent=1)
bpy.ops.wm.save_as_mainfile(filepath=a_[1]); print('staff: saved',sum(r['before'] for r in report.values()),'->',sum(r['after'] for r in report.values()))

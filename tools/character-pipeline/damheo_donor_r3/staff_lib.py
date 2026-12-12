# two-bone IK re-seat of the staff hand (left arm) + Held bone shift. exec'd with bpy, arm, sc defined.
import math, mathutils
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
def setact(a):
    arm.animation_data.action=a
    try: arm.animation_data.action_slot=a.slots[0]
    except Exception: pass
def rot_about(M,q,pivot):
    R=q.to_matrix().to_4x4(); return Matrix.Translation(pivot)@R@Matrix.Translation(-pivot)@M
def shift_pose(off):
    """current frame: move hand_l and Held by 'off' (armature space), solving the left arm. returns reach ratio"""
    pb=arm.pose.bones; ua,la,ha,he=pb['upperarm_l'],pb['lowerarm_l'],pb['hand_l'],pb['Held']
    Mu,Ml,Mh,Mhe=ua.matrix.copy(),la.matrix.copy(),ha.matrix.copy(),he.matrix.copy()
    S,E,Hd=Mu.translation.copy(),Ml.translation.copy(),Mh.translation.copy()
    T=Hd+off; l1=(E-S).length; l2=(Hd-E).length; d=max(abs(l1-l2)+1e-4,min((T-S).length,(l1+l2)*0.999))
    dT=(T-S).normalized(); dH=(Hd-S).normalized(); p=(E-S)-dH*(E-S).dot(dH)
    if p.length<1e-5: p=Vector((0,1,0))
    p=p-dT*p.dot(dT); p.normalize()
    ca=max(-1,min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))); sa=math.sqrt(max(0,1-ca*ca))
    E2=S+(dT*ca+p*sa)*l1; T2=S+dT*d
    q1=(E-S).rotation_difference(E2-S); Mu2=rot_about(Mu,q1,S)
    Ml1=rot_about(Ml,q1,S); Hd1=q1@(Hd-S)+S
    q2=(Hd1-E2).rotation_difference(T2-E2); Ml2=rot_about(Ml1,q2,E2)
    Mh2=Mh.copy(); Mh2.translation=T2
    Mhe2=Mhe.copy(); Mhe2.translation=Mhe.translation+(T2-Hd)
    ua.matrix=Mu2; bpy.context.view_layer.update(); la.matrix=Ml2; bpy.context.view_layer.update(); ha.matrix=Mh2; bpy.context.view_layer.update()
    he.matrix=Mhe2; bpy.context.view_layer.update()
    return (T-S).length/(l1+l2)
def evalmesh(o,dg):
    e=o.evaluated_get(dg); m=e.to_mesh(); mw=e.matrix_world
    V=[mw@v.co for v in m.vertices]; P=[tuple(p.vertices) for p in m.polygons]; e.to_mesh_clear(); return V,P
STAFF=[o for o in bpy.data.objects if o.name.startswith('Staff')]
CLOTH=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith('Staff') and 'hands' not in o.name]
def overlaps(detail=False):
    dg=bpy.context.evaluated_depsgraph_get(); tot=0; det={}
    OB=[(o.name,BVHTree.FromPolygons(*evalmesh(o,dg))) for o in CLOTH]
    for s in STAFF:
        bs=BVHTree.FromPolygons(*evalmesh(s,dg))
        for n,b in OB:
            k=len(bs.overlap(b)); tot+=k
            if k: det[n]=det.get(n,0)+k
    return (tot,det) if detail else tot

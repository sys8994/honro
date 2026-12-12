# staff hold helpers: action switch, evaluated meshes, staff-vs-cloth overlap count. exec'd with bpy, arm, sc defined.
import math, mathutils
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
def setact(a):
    arm.animation_data.action=a
    try: arm.animation_data.action_slot=a.slots[0]
    except Exception: pass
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

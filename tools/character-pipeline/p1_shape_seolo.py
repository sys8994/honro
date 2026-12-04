"""Refine the approved Seolo fit and prepare deforming cloth and hair on the P0 rig."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Euler, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pattern_mesh import sample_strand
from rig_sampling import bind_action
from q2_shape_seolo import Tailor, blend, field, gaussian, head, mix, upper


BONES = {
    'follow_hair': ('head', (0, .060, 1.719), (-.012, .128, 1.725)),
    'follow_hem_l': ('thigh_l', (.128, .020, .819), (.150, .035, .470)),
    'follow_hem_r': ('thigh_r', (-.128, .020, .819), (-.150, .035, .470)),
    'follow_tie': ('pelvis', (-.131, -.099, 1.049), (-.169, -.128, .719)),
}


def use_bone(obj, vertex, parent, name, portion):
    """Transfer part of a vertex's existing parent weight to a follow bone."""
    source=obj.vertex_groups.get(parent)
    if source is None:
        return
    current=next((group.weight for group in vertex.groups if group.group==source.index),0)
    moved=current*portion
    if moved<.0001:
        return
    target=obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)
    source.add([vertex.index],current-moved,'REPLACE')
    target.add([vertex.index],moved,'REPLACE')


def add_follow_bones(rig):
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(parent,start,end) in BONES.items():
        bone=rig.data.edit_bones.new(name)
        bone.head=start
        bone.tail=end
        bone.parent=rig.data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')


def face():
    obj=bpy.data.objects['Q2 | Formed face and neck']
    for vert in obj.data.vertices:
        p=vert.co
        front=blend(-p.y,.012,.082)
        point=gaussian(p.z,1.496,.034)*gaussian(p.x,0,.044)*front
        corner=gaussian(p.z,1.522,.037)*gaussian(abs(p.x),.043,.035)*front
        p.x*=1-.10*corner
        p.y-=.005*point
        p.z-=.006*point
        # The throat above the first wrap retains its own silhouette. Below it
        # the hidden skin tapers into the cloth to avoid interference at flexion.
        conceal=1-blend(p.z,1.373,1.469)
        p.x*=1-.38*conceal
        p.y=mix(p.y,.008,.45*conceal)
    obj.data.update()


def collar(tailor):
    for name in ('Folded inner collar','Linen facing left overlap','Linen facing right underlap'):
        bpy.data.objects.remove(bpy.data.objects['Q2 | '+name],do_unlink=True)
    # Each visibly different wrap has an inside return and a raised rolled edge.
    # These are physical widths and depths of the seam, not coincident overlays.
    track=[(.008,.051,1.470,.032),(.058,.039,1.474,.038),(.075,-.002,1.472,.047),
           (.073,-.064,1.452,.050),(.048,-.110,1.395,.049),(.005,-.143,1.310,.048),
           (-.043,-.151,1.225,.048),(-.088,-.148,1.141,.043),(-.125,-.131,1.083,.027)]
    for sign,label in ((-1,'inner return'),(1,'crossed lapel')):
        rows=[]
        cut=track if sign>0 else track[:6]
        anchors=[Vector((sign*x,y-(.004 if sign>0 else -.006),z)) for x,y,z,_w in cut]
        for i,((_,_,_,width),point) in enumerate(zip(cut,anchors)):
            tangent=(anchors[min(len(anchors)-1,i+1)]-anchors[max(0,i-1)]).normalized()
            exterior=Vector((sign*.33,point.y-.013,max(0,point.z-1.320)*.70)).normalized()
            away=exterior.cross(tangent).normalized()*sign
            if away.x*sign<0:
                away.negate()
            rows.append((point,tangent,exterior,away,width if sign>0 else width*.76))
        def profile(row,t):
            point,_tangent,exterior,away,width=row
            a=2*pi*t
            return point+away*((width*.50)*(1+cos(a)))+exterior*(.0048*sin(a))
        def weights(_index,p):
            turn=blend(p.z,1.356,1.49)*.58
            front=blend(p.z,1.155,1.34)
            return {'spine_02':(1-turn)*(1-front),'spine_03':(1-turn)*front,'neck_01':turn}
        tailor.rings('P1 | '+label,rows,14,True,profile,weights,
                     field((.58,.510,.404) if sign<0 else (.716,.636,.521),.08,.08))
    # Smooth oval lining sits behind the two sewn strips and under the V.
    rows=[(1.187,-.129,.070),(1.244,-.129,.086),(1.300,-.120,.075),
          (1.352,-.108,.063),(1.388,-.092,.054),(1.406,-.081,.039)]
    def bib(row,t):
        z,y,w=row
        across=2*t-1
        return w*across,y+.020*across*across,z-.034*blend(z,1.30,1.406)*(1-abs(across))
    tailor.rings('P1 | Recessed neckline lining',rows,11,False,bib,upper,field((.437,.379,.304),.09,.09))


def garments(tailor):
    for obj in list(bpy.context.scene.objects):
        name=obj.name.removeprefix('Q2 | ')
        if obj.type!='MESH' or not obj.name.startswith('Q2 | '):
            continue
        if name.startswith('Jacket'):
            for v in obj.data.vertices:
                p=v.co
                # Locally fit the selected anatomy's narrow waist and leave
                # room across the ribs for the wrap and sleeve attachment.
                p.x*=1-.055*gaussian(p.z,1.081,.112)
                p.y-=.006*gaussian(p.z,1.219,.095)*gaussian(p.x,0,.196)
        elif name.startswith(('Cut over-sleeve','Gathered linen sleeve','Trousers with gathered knee')):
            side=name[-1]
            if name.startswith('Trousers'):
                start,joint,end=(tailor.joint(b+'_'+side) for b in ('thigh','calf','foot'))
                proximal,distal='thigh_'+side,'calf_'+side
                count=22
            else:
                start,joint,end=(tailor.joint(b+'_'+side) for b in ('upperarm','lowerarm','hand'))
                proximal,distal='upperarm_'+side,'lowerarm_'+side
                count=20
            for index in range(len(obj.data.vertices)//count):
                ring=list(obj.data.vertices[index*count:(index+1)*count])
                center=sum((v.co for v in ring),Vector())/count
                a=(joint-start).normalized();b=(end-joint).normalized()
                into=(center-joint).dot((a+b).normalized())
                radius=min(.11,(ring[0].co-center).length)
                lower=blend(into,-.080 if count==22 else -.052,.094 if count==22 else .065)
                for v in ring:
                    offset=v.co-center
                    inner=blend(offset.y,-radius*.29,radius*.75)
                    # Spread the bend on the convex side and hold the cuff's
                    # volume together on the inner fold.
                    hold=mix(lower,blend(into,-.045,.070),inner*.67)
                    old={obj.vertex_groups[g.group].name:g.weight for g in v.groups}
                    attached=old.get('clavicle_'+side,old.get('pelvis',0))
                    if obj.vertex_groups.get(proximal):
                        obj.vertex_groups[proximal].add([v.index],(1-attached)*(1-hold),'REPLACE')
                    if obj.vertex_groups.get(distal):
                        obj.vertex_groups[distal].add([v.index],(1-attached)*hold,'REPLACE')
                    if name.startswith('Cut over-sleeve'):
                        p=v.co
                        # A weighted lower fold and less cloth above the deltoid.
                        p.z-=max(0,offset.z)*.22+.012*blend(index,2,6)
                        p.y+=offset.y*(-.105+(.060 if index>=5 else 0))
                    if name.startswith('Gathered linen sleeve'):
                        ripple=.11*gaussian(index,3,2)*sin(v.index*2*pi/count*4+index*.75)
                        v.co+=offset*ripple
                    if name.startswith('Trousers'):
                        v.co+=offset*(.12*gaussian(into,0,.090)-.055*inner*gaussian(into,0,.064))
        elif name in {'Linen underlap','Left wrap','Right wrap','Rear linen gore','Split back left','Split back right'}:
            rear=name.startswith(('Rear','Split'))
            for v in obj.data.vertices:
                p=v.co
                tail=1-blend(p.z,.49,1.025)
                p.x*=1-(.17 if rear else .115)*tail
                if rear:
                    p.y-=.035*tail*tail
                    if name.startswith('Split'):
                        p.x+= (.025 if name.endswith('left') else -.025)*tail
                for side in ('l','r'):
                    use_bone(obj,v,'thigh_'+side,'follow_hem_'+side,.60*tail)
        obj.data.update()

    tie_rows=[(-.125,-.131,1.057,.030),(-.147,-.151,1.005,.033),(-.146,-.164,.943,.031),
              (-.157,-.174,.861,.028),(-.164,-.178,.793,.025),(-.180,-.182,.741,.019)]
    def silk(row,t):
        x,y,z,width=row
        across=2*t-1
        return x+width*across*.50,y+.009*cos(across*pi/2)+.008*across*(1-blend(z,.75,.99)),z-.009*across
    def tie_weight(_index,p):
        follow=(1-blend(p.z,.754,1.047))*.87
        return {'pelvis':1-follow,'follow_tie':follow}
    tailor.rings('P1 | Hanging sash fold',tie_rows,8,False,silk,tie_weight,field((.334,.143,.108),.15,.12))


def hair(tailor):
    def color(i,p):
        tint=.019*sin((i%7)*pi/3)**2+.010*sin(p.y*58+p.z*29)
        return (.111+tint,.098+tint,.081+tint)
    def knot_weight(_index,p):
        tip=blend(p.y,.058,.127)*.82
        return {'head':1-tip,'follow_hair':tip}
    authored=[
        ('Swoop dominant',[(.051,-.068,1.717),(.016,-.105,1.715),(-.023,-.128,1.677),(-.049,-.132,1.628),(-.034,-.137,1.590)], [.019,.023,.018,.009,0],head),
        ('Lead lock',[(.045,-.086,1.722),(.009,-.126,1.698),(-.010,-.137,1.666),(-.017,-.142,1.622)], [.010,.014,.007,0],head),
        ('Opposite temple',[(.041,-.075,1.708),(.062,-.099,1.695),(.075,-.107,1.646),(.069,-.123,1.591)], [.011,.015,.008,0],head),
        ('Temple wisp',[(-.049,-.081,1.678),(-.073,-.094,1.655),(-.075,-.104,1.616),(-.058,-.119,1.585)], [.011,.009,.005,0],head),
        ('Forehead rim',[(.029,-.100,1.711),(.015,-.118,1.680),(.023,-.132,1.651),(.043,-.138,1.617)], [.008,.009,.005,0],head),
        ('Gathered knot',[(.004,.033,1.708),(.008,.079,1.736),(-.007,.099,1.745),(-.025,.128,1.727),(-.036,.139,1.695)], [.025,.032,.030,.018,0],knot_weight),
        ('Fold over tie',[(.018,.051,1.720),(.006,.094,1.748),(-.025,.115,1.747),(-.043,.145,1.723)], [.013,.022,.015,0],knot_weight),
        ('Knot lower curl',[(-.013,.056,1.714),(-.028,.103,1.731),(-.021,.130,1.699),(.014,.140,1.670)], [.012,.021,.013,0],knot_weight),
        ('Loose rear tuft',[(.025,.064,1.715),(.034,.101,1.735),(.017,.139,1.719),(-.008,.155,1.693)], [.010,.014,.007,0],knot_weight),
    ]
    for name,positions,widths,weights in authored:
        for previous in ('Q2 | '+name,'Q2 | '+name+' | guide'):
            obj=bpy.data.objects.get(previous)
            if obj:
                bpy.data.objects.remove(obj,do_unlink=True)
        tailor.strand('P1 | '+name,positions,widths,[w*.49 for w in widths],color,weights)


def regenerate_guides():
    for obj in bpy.context.scene.collection.children['Seolo | Hair guide curves'].objects:
        if not obj.name.startswith('P1 | '):
            continue
        mesh=bpy.data.objects[obj.name.removesuffix(' | guide')].data
        vertices,_faces=sample_strand(obj.data,obj['section_depth_m'])
        if 'guide_sampling' in mesh:
            vertices=[vertices[index] for index in mesh['guide_sampling']]
        if len(vertices)!=len(mesh.vertices):
            raise ValueError(f'{obj.name}: regenerate with the original Bezier point count')
        for vertex,point in zip(mesh.vertices,vertices):
            vertex.co=point
        mesh.update()


def bake_follow(rig, clips=None):
    import numpy as np
    animation=rig.animation_data
    tracks=list(animation.nla_tracks)
    scene=bpy.context.scene
    animation.use_nla=False
    for track in tracks:
        if clips is not None and track.name not in clips:
            continue
        strip=track.strips[0]
        action=strip.action
        bind_action(rig,strip)
        lo,hi=action.frame_range
        frames=np.unique(np.append(np.arange(float(lo),float(hi),2.),hi))
        loop=track.name in {'Walk','Run','Idle','AirLoop'} or (clips is not None and track.name=='Hold')
        coords={name:[] for name in BONES}
        for frame in frames:
            scene.frame_set(int(frame),subframe=frame%1)
            for name,(parent,start,_end) in BONES.items():
                bone=rig.pose.bones[parent]
                coords[name].append(bone.matrix@bone.bone.matrix_local.inverted()@Vector(start))
        for name,points in coords.items():
            bone=rig.pose.bones[name]
            scale,limit=(4.1,.160) if name=='follow_hair' else (3.5,.115) if name=='follow_tie' else (2.6,.084)
            delta=np.zeros(3)
            if loop:
                periodic=[np.array(point-points[(i-2)%(len(points)-1)]) for i,point in enumerate(points[:-1])]
                for value in periodic*2:
                    delta=.50*delta+.50*value
            else:
                periodic=None
            first=None
            for j,point in enumerate(points):
                current=periodic[j%(len(points)-1)] if loop else np.array(point-points[max(j-2,0)])
                delta=.50*delta+.50*current
                velocity=delta*scale
                p=(frames[j]-lo)/max(1,hi-lo)
                if track.name.startswith('Turn'):
                    velocity[0]+=(.043 if track.name.endswith('Left') else -.043)*sin(2*pi*p)*sin(pi*p)
                if track.name.startswith('Stop') and name in ('follow_hair','follow_tie'):
                    velocity[1]+=.050*sin(2*pi*p)*sin(pi*p)
                if track.name=='Release' and name=='follow_hair':
                    velocity[0]+=.037*sin(2*pi*p)*sin(pi*p)
                if not loop:
                    velocity*=blend(p,0,.17)*(1-blend(p,.74,1))
                # Bone local axes for these short, almost vertical controls.
                angles=np.clip([velocity[1],-.22*velocity[0],-velocity[0]],-limit,limit)
                quat=Euler(tuple(angles),'XYZ').to_quaternion()
                if j==0:
                    first=quat.copy()
                bone.rotation_quaternion=first if j==len(points)-1 and loop else quat
                bone.keyframe_insert('rotation_quaternion',frame=float(frames[j]),group=name)
    animation.action=None
    animation.use_nla=True
    scene.frame_set(1)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--guides-only',action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    if args.guides_only:
        regenerate_guides()
    else:
        material=bpy.data.materials['Party • cloth, skin and wood']
        tailor=Tailor(rig,material)
        add_follow_bones(rig)
        face()
        collar(tailor)
        garments(tailor)
        hair(tailor)
        bake_follow(rig)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))


if __name__=='__main__':
    main()

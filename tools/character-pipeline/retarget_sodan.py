"""Fit Sodan's CC0 source motions, paper, bell and daenggi to her campaign rig."""

import argparse
from math import atan2, cos, pi, sin
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from aesthetic_head import eye_points, shape_head
from beauty_graft import cut, seat_scalp
from face_fit_v3_blender import mesh_points, poly_faces, surface
from face_fit_v4_blender import vertex_colors
from pattern_mesh import section_faces
from q2_shape_seolo import Tailor, head
from retarget_damheo import curl_fingers, original_pose, paint_material
from retarget_hwigyeom import retarget, solve_arm
from retarget_seolo import (
    UAL1_MAP, UAL2_MAP, Skeleton, air_clips, bake_action, blended_pose, gait,
    motion_matrix, ramp, source_adapter, start_clip, stop_clip, turn_clip,
)

X,Y,Z=(Vector(c) for c in [(1,0,0),(0,1,0),(0,0,1)])
IDENTITY=Matrix.Identity(4)
HIDDEN=Matrix.Diagonal((.001,.001,.001,1))

PROPS={
    'BellGrip':('Held',(0,0,.018)),
    'BellLip':('Held',(0,0,-.139)),
    'BellClapper':('Held',(0,0,-.105)),
    'BellTassel':('Held',(.052,.018,-.123)),
    'DangiLeft':('head',(-.047,.077,1.453)),
    'DangiRight':('head',(-.053,.070,1.454)),
    'SkirtLeft':('pelvis',(.092,-.016,.832)),
    'SkirtRight':('pelvis',(-.092,-.016,.832)),
    'SpiritPalm':('hand_r',(-.454,-.219,.949)),
    'WardPalm':('hand_l',(.454,-.219,.949)),
    'PaperCast':('hand_r',(-.456,-.226,.94)),
    'Paper':('PaperCast',(-.456,-.226,.94)),
    'PaperStow':('pelvis',(-.103,-.149,.838)),
}
PALETTE={
    'shell':(.797,.761,.699),'side':(.536,.504,.554),'inner':(.665,.620,.657),
    'trim':(.454,.390,.520),'belt':(.479,.203,.188),'red':(.595,.209,.206),
    'lower':(.402,.367,.420),'shoe':(.271,.232,.230),'skin':(.731,.563,.473),
    'hair':(.165,.142,.137),'metal':(.631,.423,.204),'wood':(.401,.227,.117),
}


def dress(rig,mat):
    for obj in tuple(bpy.context.scene.objects):
        if obj.type!='MESH':
            if obj.type in ('LIGHT','CAMERA'):
                bpy.data.objects.remove(obj,do_unlink=True)
            continue
        name=obj.name
        source=[slot.name.split(' | ')[-1] for slot in obj.data.materials]
        if name in {'Robe | underlap','Robe | crossed collar','Robe | broad lavender collar'}:
            # There is one front wrap. Its textile panels are dyed on the
            # continuous shell instead of fighting three coplanar strips.
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        if name.startswith('Robe | panel'):
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        if name.startswith('Trousers |'):
            side=name[-1]
            knee=rig.data.bones['calf_'+side].head_local
            hip=rig.data.bones['thigh_'+side].head_local
            for vertex in obj.data.vertices:
                p=vertex.co
                center=knee.lerp(hip,ramp(p.z,.45,.83))
                compression=.21*ramp(p.z,.25,.51)*(1-ramp(p.z,.72,.91))
                p.x+=(center.x-p.x)*compression
                p.y+=(center.y-p.y)*compression
        elif name.startswith('Belt | long tie'):
            for vertex in obj.data.vertices:
                vertex.co.y-=.065*(1-ramp(vertex.co.z,.56,.89))+.014
        elif name.startswith('Robe | draped sleeve'):
            for vertex in obj.data.vertices:
                p=vertex.co
                taper=ramp(p.z,1.215,1.34)
                p.x*=1-.11*taper
                p.z-=.012*taper
        layer=obj.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for polygon in obj.data.polygons:
            key=source[polygon.material_index]
            for i in polygon.loop_indices:
                p=obj.data.vertices[obj.data.loops[i].vertex_index].co
                rgb=PALETTE.get(key,PALETTE['shell'])
                if name=='Robe | inner chest beneath the wrap':
                    rgb=PALETTE['shell']
                elif name.startswith('Robe | under sleeve'):
                    rgb=(.272,.225,.237)
                elif name.startswith('Boot leather'):
                    rgb=(.62,.57,.52) if p.z>.046 and sin(p.z*260+p.y*23)>-.4 else rgb
                elif name.startswith('Rite |'):
                    rgb=(.817,.718,.543)
                tone=1+.039*sin(23*p.x+16*p.z)
                layer.data[i].color_srgb=(*[min(1,c*tone) for c in rgb],1)
        obj.data.materials.clear()
        obj.data.materials.append(mat)


    tailor=Tailor(rig,mat)
    stations=[
        (.856,.192,.151),(.797,.221,.179),(.693,.254,.215),(.582,.284,.237),
        (.481,.300,.252),(.371,.315,.260),(.286,.308,.253),
    ]
    divisions=36

    def coords(row, angle, overlay=0):
        z,rx,ry=stations[row]
        swing=ramp(row,0,5)
        pleat=swing*(.013*cos(12*angle+.3)+.010*cos(6*angle))
        edge=swing**2*(.039*cos(3*angle-.1)+.034*sin(5*angle+.6))
        if overlay:
            edge+=.016*swing*sin(2*angle+.7)
        return Vector(((rx+pleat+overlay)*sin(angle),-.014-(ry+pleat+overlay)*cos(angle),z+edge))

    def drape_weights(p,side):
        fall=1-ramp(p.z,.608,.851)
        return {'pelvis':1-fall,'Skirt'+side:fall}

    def sew(name,lo,hi,rings,bias,side,palette,asymmetry=0):
        samples=[(row,lo+(hi-lo)*col/(divisions-1)) for row in range(rings) for col in range(divisions)]
        rows=[coords(row,angle,bias) for row,angle in samples]
        binding=[drape_weights(coords(row,angle),side) for row,angle in samples]
        for col,p in enumerate(rows[-divisions:]):
            f=col/(divisions-1)
            p.z+=asymmetry*(1-f)+.025*cos(f*pi*2)
        tailor.part(name,rows,section_faces(rings,divisions,False),
                    lambda i,_p:binding[i],
                    lambda _i,p:tuple(c*(.99+.045*cos(p.x*19+p.z*9)) for c in palette))

    # A centered opening gives each hanging panel its own clear fold when
    # the knees separate. Outer and inner sheets have identical bind rules.
    lavender=(.593,.552,.608)
    sew('Robe | left lavender underfold',.046,3.19,7,0,'Left',lavender,.025)
    sew('Robe | right lavender underfold',-3.20,-.038,7,0,'Right',lavender,.065)
    sew('Robe | left ivory overlap',.11,2.74,7,.036,'Left',PALETTE['shell'],.145)
    sew('Robe | right ivory overlap',-2.72,-.095,6,.036,'Right',PALETTE['shell'],.108)

    vertices,triangles,bone_rows=[],[],[]
    for name in ['Robe | woven waist and shoulders','Robe | inner chest beneath the wrap']:
        obj=bpy.data.objects[name]
        start=len(vertices)
        vertices.extend(v.co.copy() for v in obj.data.vertices)
        bone_rows.extend({obj.vertex_groups[g.group].name:g.weight for g in v.groups}
                         for v in obj.data.vertices)
        obj.data.calc_loop_triangles()
        triangles.extend(tuple(start+i for i in tri.vertices) for tri in obj.data.loop_triangles)
    mesh=BVHTree.FromPolygons(vertices,triangles,all_triangles=True)
    for number,(start,end,length) in enumerate([((.082,1.326),(-.101,.906),19),((-.084,1.324),(.018,1.154),9)]):
        points,bindings=[],[]
        for i in range(length):
            t=i/(length-1)
            center_x=(1-t)*start[0]+t*end[0]
            z=(1-t)*start[1]+t*end[1]
            for j in range(5):
                x=center_x+(j-2)*(.010-.002*t)
                hit,normal,face,_=mesh.ray_cast(Vector((x,-.30,z)),Y,.44)
                if hit is None:
                    hit,normal,face,_=mesh.find_nearest(Vector((x,-.12,z)))
                ids=triangles[face]
                a,b,c=(vertices[v] for v in ids)
                e,f,q=b-a,c-a,hit-a
                ee,ff,ef=e.dot(e),f.dot(f),e.dot(f)
                denom=ee*ff-ef*ef
                v=(q.dot(e)*ff-q.dot(f)*ef)/denom if denom>1e-12 else 0
                w=(q.dot(f)*ee-q.dot(e)*ef)/denom if denom>1e-12 else 0
                weights={}
                for vertex,weight in zip(ids,(1-v-w,v,w)):
                    for bone,value in bone_rows[vertex].items():
                        weights[bone]=weights.get(bone,0)+value*weight
                points.append(hit+Vector((0,-.0055,-.0004)))
                bindings.append(weights)
        trim=(.49,.405,.531)
        lining=(.564,.512,.571)
        tailor.part(f'Robe | wrap collar strip {number+1}',points,section_faces(length,5,False),
                    lambda i,_p:bindings[i],lambda i,_p:lining if i%5 in (0,4) else trim)


def fit_head(rig,mat,prior):
    old=bpy.data.objects['Skin | face throat hands']
    cap=bpy.data.objects['Groom | fitted scalp']
    points=mesh_points(old)
    faces=poly_faces(old)
    with bpy.data.libraries.load(str(prior)) as (source,dest):
        dest.objects=[name for name in source.objects if
                      name.startswith(('Beauty | neutral head','Face Fit | eye '))]
    donor=next(obj for obj in dest.objects if obj.name.startswith('Beauty'))
    prior_key=donor.data.shape_keys.key_blocks['Aesthetic Prior']
    eye=np.array((0,-.108,1.505))
    scale=np.array((.945,.85,.99))
    prior_eye=np.array((0,-.105,1.610))
    to_head=lambda rows: (rows-prior_eye)*scale+eye
    eyes=sorted((obj for obj in dest.objects if obj!=donor),key=lambda obj:mesh_points(obj)[:,0].mean())
    centers,radii=eye_points(eyes)
    points_prior=np.array([vertex.co for vertex in prior_key.data])
    fitted=to_head(shape_head(points_prior,poly_faces(donor),centers,radii,{
        'malarWidth':0,'malarProjection':0,'cheekSupport':.25,'mouthSetback':.45,'upperLipSetback':.35,
        'mouthWidth':.1,'chinWidth':0,'chinProjection':0,'chinLift':0,'jawWidth':-.25,'noseWidth':.2,
        'upperLidLift':-2.3,'lowerLidLift':1.25,'outerLidTilt':.15,
    }))
    fitted=seat_scalp(fitted,eye,surface(points,faces),surface(mesh_points(cap),poly_faces(cap)))
    for vertex in fitted:
        fit_neck=1-ramp(vertex[2],1.355,1.424)
        vertex[0]*=1-.23*fit_neck
        vertex[1]=-.014+(vertex[1]+.014)*(1-.19*fit_neck)
    face, head_faces=cut(fitted,poly_faces(donor),1.346,True)
    hands, hand_faces=cut(points,faces,1.16,False)
    original=KDTree(len(points))
    for i,point in enumerate(points):
        original.insert(point,i)
    original.balance()
    tint=np.array(PALETTE['skin'])

    def paint(_i,p):
        x,z=abs(p.x),p.z
        front=ramp(-p.y,.072,.122)
        browpath=1.519+.006*cos((x-.028)*42)
        brow=np.exp(-((x-.031)/.022)**4-((z-browpath)/.0033)**2)
        lid=np.exp(-((x-.032)/.021)**4-((z-1.513)/.0042)**2)
        lip=np.exp(-(x/.021)**4-((z-1.452)/.005)**2)
        cheek=np.exp(-((x-.050)/.028)**2-((z-1.476)/.023)**2)
        rgb=tint-front*(.65*brow*np.array((.61,.47,.37))+
                        .47*lid*np.array((.24,.19,.16))+
                        lip*np.array((.061,.184,.145))+
                        cheek*np.array((0,.029,.023)))
        return tuple(rgb)

    def neck(_i,p):
        mix=ramp(p.z,1.345,1.431)
        return {'head':mix,'neck_01':1-mix}

    def hand(_i,p):
        groups=old.data.vertices[original.find(p)[1]].groups
        return {old.vertex_groups[g.group].name:g.weight for g in groups}

    tailor=Tailor(rig,mat)
    actor_face=tailor.part('Skin | adult face and neck',face,head_faces,neck,paint)
    actor_face['aesthetic_prior']='female-adult'
    tailor.part('Skin | original hands',hands,hand_faces,hand,lambda _i,_p:tint)
    for obj in dest.objects:
        if obj!=donor:
            colors=vertex_colors(obj)
            tailor.part(obj.name+' | Sodan',to_head(mesh_points(obj)),poly_faces(obj),head,lambda i,_p:colors[i])
        bpy.data.objects.remove(obj,do_unlink=True)
    for obj in tuple(bpy.context.scene.objects):
        if obj==old or obj.name.startswith('Eye fill'):
            bpy.data.objects.remove(obj,do_unlink=True)


def reweight(obj,bone,previous,weight=lambda _p:1):
    old=obj.vertex_groups.get(previous)
    new=obj.vertex_groups.new(name=bone)
    for vertex in obj.data.vertices:
        influence=weight(vertex.co)
        new.add([vertex.index],influence,'REPLACE')
        if old is not None:
            old.add([vertex.index],1-influence,'REPLACE')


def equipment(rig,mat):
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(parent,coordinate) in PROPS.items():
        bone=rig.data.edit_bones.new(name)
        bone.parent=rig.data.edit_bones[parent]
        bone.head=coordinate
        bone.tail=Vector(coordinate)+Z*.039
    bpy.ops.object.mode_set(mode='OBJECT')
    reweight(bpy.data.objects['Hand bell | clapper'],'BellClapper','Held')
    for name in ('Belt | long tie 1','Belt | long tie 2'):
        ribbon=bpy.data.objects[name]
        drape=ribbon.vertex_groups.new(name='SkirtRight')
        leg=ribbon.vertex_groups.get('thigh_r')
        waist=ribbon.vertex_groups['pelvis']
        for vertex in ribbon.data.vertices:
            t=1-ramp(vertex.co.z,.608,.851)
            drape.add([vertex.index],t,'REPLACE')
            waist.add([vertex.index],1-t,'REPLACE')
        if leg:
            ribbon.vertex_groups.remove(leg)
    for n,side in enumerate(('Left','Right'),1):
        reweight(bpy.data.objects[f'Groom | red ribbon {n}'],'Dangi'+side,'head',
                 lambda p:1-ramp(p.z,1.41,1.454))
    tailor=Tailor(rig,mat)

    def rigid(name):
        return lambda _i,_p:{name:1}

    def paper(name,bone,at):
        p=Vector(at)
        # Slightly folded stock with a rust-red double stroke on both sides.
        rows=[(-.024,0,.068),(.025,0,.065),(-.024,.002,-.071),(.025,-.003,-.067)]
        points=[p+Vector(row) for row in rows]
        faces=[(0,2,3,1)]
        glyph=[(-.011,.033),(.013,.034),(.012,-.001),(-.009,-.002),(-.011,.033),
               (.012,-.001),(-.010,-.042),(.012,-.026),(-.009,-.002)]
        for (a,b),(c,d) in zip(glyph,glyph[1:]):
            length=max(.001,((a-c)**2+(b-d)**2)**.5)
            u,v=.0018*(b-d)/length,.0018*(c-a)/length
            r=len(points)
            points.extend(p+Vector((x,-.003,z)) for x,z in [(a+u,b+v),(a-u,b-v),(c-u,d-v),(c+u,d+v)])
            faces.append((r,r+1,r+2,r+3))
        tailor.part(name,points,faces,rigid(bone),lambda i,_p:(.55,.187,.14) if i>=4 else (.872,.768,.554))

    paper('Talisman | casting paper','Paper',PROPS['Paper'][1])
    paper('Talisman | belt paper','PaperStow',(-.106,-.201,.821))
    anchor=Vector(PROPS['BellTassel'][1])
    points=[anchor+Vector(row) for row in [(0,0,.0),(-.009,0,-.047),(.009,0,-.049),
                                            (-.019,.002,-.112),(.014,-.002,-.117),(.0,.010,-.1)]]
    tailor.part('Bell | scarlet tassel',points,[(0,1,2),(1,3,4,2),(2,4,5),(1,5,3)],
                rigid('BellTassel'),lambda _i,_p:PALETTE['red'])


def animate(model,old,source,second):
    neutral=source.sample('Idle_Loop',0)
    neutral2=second.sample('A_TPose',0)
    grasp=model.idle_world['hand_l'].inverted() @ model.idle_world['Held']
    idle_left=model.idle_world['hand_l'].to_quaternion()
    idle_right=model.idle_world['hand_r'].to_quaternion()
    open_stance={'l':(.10,-.095,0,0),'r':(-.115,.094,0,0)}

    def detail(pose,p,effort=0,paper=False):
        joints=model.worlds(pose)
        model.world_put(pose,'Held',joints['hand_l']@grasp)
        pelvis=joints['pelvis']
        pelvis_delta=pelvis.to_quaternion()@model.idle_world['pelvis'].to_quaternion().inverted()
        for side,suffix in [('Left','l'),('Right','r')]:
            thigh,calf='thigh_'+suffix,'calf_'+suffix
            reference=pelvis_delta@(model.idle_world[calf].translation-model.idle_world[thigh].translation)
            present=joints[calf].translation-joints[thigh].translation
            tilt=Quaternion().slerp(reference.rotation_difference(present),.85)
            joint='Skirt'+side
            bound=pelvis@model.bind[joint]
            lift=.040*ramp(.81-pelvis.translation.z,.09,.29)
            at=bound.translation+Z*lift
            model.world_put(pose,joint,motion_matrix(tilt@bound.to_quaternion(),at))
        curl_fingers(model,pose,'l',.78)
        if paper:
            curl_fingers(model,pose,'r',.58)
        pose['Paper']=IDENTITY.copy() if paper else HIDDEN.copy()
        pose['BellClapper']=Quaternion(X,effort*.23*sin(8*pi*p)).to_matrix().to_4x4()
        pose['BellTassel']=Quaternion(X,(effort*.31+.08)*sin(4*pi*p-.62)).to_matrix().to_4x4()
        for sign,side in [(1,'Left'),(-1,'Right')]:
            lateral=Quaternion(Y,(.08+effort*.16)*sin(2*pi*p-.45*sign))
            delay=Quaternion(X,(.065+effort*.19)*sin(2*pi*p-.65*sign))
            pose['Dangi'+side]=(lateral@delay).to_matrix().to_4x4()
        return pose

    def action(bank,name,p,strength=.65,lift=0,feet='source',tilt=0):
        reference=neutral if bank is source else neutral2
        return retarget(model,bank,bank.sample(name,p),reference,strength,lift,feet,tilt=tilt)

    resting={
        'l':tuple(model.idle_world['hand_l'].translation),
        'r':tuple(model.idle_world['hand_r'].translation),
    }
    rites={
        # Once their source pelvis, shoulders, and cadence are retargeted,
        # the hands follow separate silhouettes for each tool and intention.
        'BellRite':(source,'Spell_Simple_Enter',(.33,-.38,1.58),(-.32,-.24,1.08),-.025),
        'Spirit':(source,'Spell_Simple_Shoot',(.29,-.23,1.42),(-.33,-.55,1.19),-.055),
        'Curse':(second,'OverhandThrow',(.28,-.12,.97),(-.41,-.35,1.24),-.13),
        'Summon':(second,'Farm_PlantSeed',(.37,-.18,1.14),(-.37,-.54,.65),-.235),
        'Ward':(second,'Idle_Lantern_Loop',(.19,-.29,1.18),(-.31,-.43,1.34),-.065),
    }
    phases={'BellRite':.44,'Spirit':.53,'Curse':.51,'Summon':.57,'Ward':.55}

    rest_hand=model.rest['hand_r'].to_quaternion().inverted()
    digits=model.rest['middle_01_r'].translation-model.rest['hand_r'].translation
    across=model.rest['index_01_r'].translation-model.rest['pinky_01_r'].translation
    forward=(rest_hand@digits).normalized()
    palm=(rest_hand@digits.cross(across)).normalized()

    def open_right(finger_direction,palm_direction):
        direction=Vector(finger_direction).normalized()
        orientation=(idle_right@forward).rotation_difference(direction)@idle_right
        old=orientation@palm
        target=Vector(palm_direction)
        target=(target-direction*target.dot(direction)).normalized()
        angle=atan2(direction.dot(old.cross(target)),old.dot(target))
        return Quaternion(direction,angle)@orientation

    hand_poses={
        'BellRite':open_right((-.27,-.88,-.16),(-.65,-.15,.8)),
        'Spirit':open_right((-.12,-.91,.13),(0,-.18,.88)),
        'Curse':open_right((-.45,-.88,-.05),(-.30,-.06,.88)),
        'Summon':open_right((-.08,-.72,-.63),(0,-.56,.54)),
        'Ward':open_right((-.14,-.20,.92),(0,-.92,-.11)),
    }

    def ritual(name,p):
        bank,clip,lh,rh,dip=rites[name]
        phase=phases[name]
        strength=ramp(p,0,.22)*(1-ramp(p,.65,1))
        influence=.38 if name=='Curse' else .53
        lean=.31 if name=='Summon' else .22 if name=='Curse' else 0
        pose=action(bank,clip,.055+.82*p,influence*strength,dip*strength,open_stance,
                    tilt=lean*strength)
        pose=blended_pose(model.idle,pose,ramp(p,0,.15)*(1-ramp(p,.80,1)))
        charged=ramp(p,.08,phase)*(1-ramp(p,phase,.96))
        for side,target,basis in [('l',lh,idle_left),('r',rh,idle_right)]:
            wrist=Vector(resting[side]).lerp(Vector(target),charged)
            if side=='l':
                shake=(.22 if name in ('BellRite','Spirit','Ward') else .065)
                roll=shake*sin(10*pi*p)*strength
                q=Quaternion(Y,roll)@Quaternion(X,-.49*charged)@basis
                if name=='Ward':
                    align=ramp(p,.29,.53)*(1-ramp(p,.57,.81))
                    lip=grasp@model.bind['BellLip']
                    protection=Vector((0,-.222222,.8542))-q@lip.translation
                    wrist=wrist.lerp(protection,align)
            else:
                q=basis.slerp(hand_poses[name],charged*.94)
                if name=='Curse':
                    align=ramp(p,.28,.49)*(1-ramp(p,.53,.78))
                    # Keep the narrow talisman paths on their original central
                    # line. The geometry, not a displaced physics ray, follows
                    # through to the forward point where the paper leaves.
                    palm_offset=model.rest['hand_r'].inverted()@model.rest['PaperCast']
                    center=Vector((0,-.222222,.8542))-q@palm_offset.translation
                    wrist=wrist.lerp(center,align)
            solve_arm(model,pose,side,motion_matrix(q,wrist))
        return detail(pose,p,strength, name=='Curse' and .12<=p<=.55)

    walk,stride=gait(model,source,'Walk_Loop',neutral)
    start,_=start_clip(model,walk)
    def existing(name,p):
        pose=old[name][round(p*(len(old[name])-1))].copy()
        if name=='Idle':
            wrist=model.worlds(pose)['hand_r']
            solve_arm(model,pose,'r',motion_matrix(wrist.to_quaternion(),wrist.translation+Vector((-.041,-.018,.005))))
        return pose
    def death(p):
        pose=existing('Death',p)
        if p<.5:
            return detail(pose,p)
        final=existing('Death',1)
        joints=model.worlds(final)
        at=joints['pelvis'].translation
        at.z=.18
        horizontal=joints['head'].translation-joints['pelvis'].translation
        horizontal.z=0
        horizontal.normalize()
        pitch=Quaternion(horizontal.cross(Z),-.24)
        model.world_put(final,'pelvis',motion_matrix(pitch@joints['pelvis'].to_quaternion(),at))
        feet=[]
        cross=horizontal.cross(Z)
        for sign,side in [(1,'l'),(-1,'r')]:
            ankle=at-horizontal*(.65+sign*.035)+cross*(sign*.07)
            orientation=model.worlds(final)['foot_'+side].to_quaternion()
            ankle.z=.089-min(0,model.sole_height(side,Vector((ankle.x,ankle.y,0)),orientation))
            knee=at-horizontal*.36+cross*(sign*.074)
            knee.z=.18
            feet.append((side,ankle,orientation,knee,None))
        final=model.finish(final,feet)
        for side,sign in [('l',1),('r',-1)]:
            joint=model.worlds(final)['hand_'+side]
            wrist=at+horizontal*.26+cross*(sign*.28)
            wrist.z=.105
            q=Quaternion(X,sign*.28)@joint.to_quaternion()
            solve_arm(model,final,side,motion_matrix(q,wrist))
        return detail(blended_pose(pose,final,ramp(p,.5,.96)),p)

    clips={
        'Idle':(lambda p:detail(existing('Idle',p),p),48),
        'Walk':(lambda p:detail(walk(p),p,.6),32),
        'Start':(lambda p:detail(start(p),p*.125,p*.6),8),
        'TurnLeft':(lambda p:detail(turn_clip(model,1)[0](p),p,.5),12),
        'TurnRight':(lambda p:detail(turn_clip(model,-1)[0](p),p,.5),12),
        'Draw':(lambda p:ritual('BellRite',p*.23),10),
        'Cancel':(lambda p:ritual('BellRite',(1-p)*.23),10),
        'Recover':(lambda p:ritual('BellRite',.79+.21*p),10),
        'Hurt':(lambda p:detail(existing('Hurt',p),p,.34),11),
        'Death':(death,31),
        'Brace':(lambda p:detail(action(second,'Slide_Start',.18+.43*p,.52,-.08,'landing'),p,.4),14),
        'Stagger':(lambda p:detail(action(second,'Hit_Knockback',p,.48,-.04,'landing'),p,.7),15),
        'RestEnter':(lambda p:detail(action(source,'Sitting_Enter',p,.61,-.19*p),p),24),
        'RestIdle':(lambda p:detail(action(source,'Sitting_Idle_Loop',p,.61,-.19),p),48),
        'RestExit':(lambda p:detail(action(source,'Sitting_Exit',p,.61,-.19*(1-p)),p),24),
        'Talk':(lambda p:detail(action(source,'Idle_Talking_Loop',p,.51),p),48),
    }
    frames={'BellRite':25,'Spirit':24,'Curse':29,'Summon':29,'Ward':30}
    for name,count in frames.items():
        clips[name]=(lambda p,name=name:ritual(name,p),count)
        if name!='BellRite':
            clips[name+'Draw']=(lambda p,name=name:ritual(name,.26*p),11)
    for name,(fn,frames) in air_clips(model,source,neutral).items():
        clips[name]=(lambda p,fn=fn:detail(fn(p),p,.61),frames)
    for i in range(12):
        phase=round(i*32/12)/32
        stop,_=stop_clip(model,walk,phase)
        clips[f'Stop{i:02}']=(lambda p,fn=stop,phase=phase:detail(fn(p),phase*(1-p),.58*(1-p)),9)
    clips['Stop']=clips['Stop00']
    for name,(sample,frames) in clips.items():
        print('Baking',name,flush=True)
        bake_action(model,name,sample,frames,scale_bones=(),animated_scale_bones=('Paper',))
    print(f'Sodan authored walk stride: {stride:.6f} m')
    return clips


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('input','prior','ual1','ual2','output'):
        parser.add_argument('--'+name,type=Path,required=True)
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    rig=next(obj for obj in bpy.context.scene.objects if obj.type=='ARMATURE')
    bpy.context.scene.render.fps=24
    rig.animation_data.use_nla=False
    old={name:[{key:m[1] for key,m in original_pose(rig,name,i/count).items()}
                for i in range(count+1)] for name,count in [('Idle',48),('Hurt',11),('Death',27)]}
    mat=paint_material('Sodan | silk, skin, brass and paper')
    rig.animation_data.action=None
    dress(rig,mat)
    fit_head(rig,mat,args.prior.resolve())
    equipment(rig,mat)
    idle=original_pose(rig,'Idle',0)
    for name in old:
        for pose in old[name]:
            pose.update({prop:IDENTITY.copy() for prop in PROPS})
    rig.animation_data_clear()
    rig.animation_data_create()
    for action in tuple(bpy.data.actions):
        bpy.data.actions.remove(action)
    for bone in rig.pose.bones:
        bone.matrix_basis=idle[bone.name][1]
    bpy.context.view_layer.update()
    model=Skeleton(rig,idle,equipment=())
    ual,objects,_=source_adapter(args.ual1,UAL1_MAP)
    second,extra,_=source_adapter(args.ual2,UAL2_MAP)
    clips=animate(model,old,ual,second)
    for obj in objects|extra:
        bpy.data.objects.remove(obj,do_unlink=True)
    for action in tuple(bpy.data.actions):
        if action.name not in clips:
            bpy.data.actions.remove(action)
    rig.animation_data.action=bpy.data.actions['Idle']
    rig.animation_data.use_nla=False
    bpy.context.scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version=0
    args.output.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)


if __name__=='__main__':
    main()

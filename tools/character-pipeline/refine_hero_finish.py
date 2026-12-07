"""Refine the four shipped bodies and re-author their in-place carry and gait."""

import argparse
import json
from math import atan2, cos, pi, sin
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0,str(Path(__file__).resolve().parent))
from aesthetic_head import eye_points, seat_face_details, shape_head
from face_fit import draw_brows
from face_fit_v3_blender import mesh_points, poly_faces, surface
from face_fit_v4_blender import vertex_colors, write_points
from paint_face_v4 import write_colors
from q2_shape_seolo import Tailor
from retarget_damheo import STAFF_FOOT, curl_fingers
from retarget_hwigyeom import solve_arm
from retarget_sodan import PALETTE as SODAN_PALETTE
from retarget_seolo import (
    UAL1_MAP, WALK_CONTACT, WALK_PHASE_JOIN, Skeleton, bake_action,
    blended_pose, gait, motion_matrix, ramp, source_adapter, start_clip,
    stop_clip, turn_clip,
)
from rig_sampling import ActionSampler

X,Y,Z=(Vector(values) for values in ((1,0,0),(0,1,0),(0,0,1)))
RUN_CONTACT=(0,.18,.025,.115)
NAMES=('seolo','damheo','hwigyeom','sodan')
GAITS={
    'seolo': (1.55,2.31,'Walk_Formal_Loop'),
    'damheo': (1.48,2.18,'Walk_Formal_Loop'),
    'hwigyeom': (1.67,2.41,'Walk_Loop'),
    'sodan': (1.46,2.19,'Walk_Loop'),
}
NEUTRAL={
    'seolo': (.187,.943,.139,.205,.871,.011),
    'damheo': (.248,.964,.114,.199,.856,.066),
    'hwigyeom': (.215,.942,.105,.202,.923,.045),
    'sodan': (.226,.874,.102,.236,.820,.076),
}
FACE={
    'seolo': {'malarWidth':-.7,'malarProjection':-.4,'cheekSupport':.65,
              'mouthSetback':.65,'chinLift':.7,'upperLidLift':.36,'outerLidTilt':-.32},
    'damheo': {'cheekSupport':1.0,'mouthSetback':.65,'jawWidth':-.55,'upperLidLift':-.55,
               'lowerLidLift':.82,'chinWidth':.75,'chinProjection':.4},
    'hwigyeom': {'malarWidth':-.68,'cheekSupport':.55,'upperLipSetback':.65,'mouthSetback':.68,
                 'jawWidth':-.52,'chinWidth':.55,'outerLidTilt':-.38},
    'sodan': {'malarWidth':-.64,'cheekSupport':.62,'mouthSetback':.45,'chinLift':.7,
              'chinProjection':-.35,'noseWidth':-.48,'upperLidLift':.25,'lowerLidLift':.45},
}


def surface_finish(kind, rig, profile):
    """Tailor the armhole, hanging sides and hems in the existing bind space."""
    meshes=[obj for obj in bpy.context.scene.objects if obj.type=='MESH']
    skin=next(obj for obj in meshes if obj.get('face_fit_skin') or obj.get('aesthetic_prior'))
    globes=sorted((obj for obj in meshes if obj.name.startswith('Face Fit | eye ')),
                  key=lambda obj:mesh_points(obj)[:,0].mean())
    points,faces=mesh_points(skin),poly_faces(skin)
    eyes,radii=eye_points(globes)
    keys={k:0 for k in profile['regionsMm']}
    keys.update(FACE[kind])
    result=shape_head(points,faces,eyes,radii,keys)
    seat_face_details(bpy.context.scene,points,result,faces)
    write_points(skin,result)
    if kind=='sodan':
        sodan_face_finish(rig,skin,result,faces)

    rests={b.name:b.head_local for b in rig.data.bones}
    caster=kind in ('damheo','sodan')
    for obj in meshes:
        name=obj.name
        if name.startswith(('Q3 | Shoulder slope','Q3 | Gathered inner cuff',
                            'Robe | draped sleeve','Robe | under sleeve','Robe | lavender cuff')):
            support=name.startswith(('Robe | under sleeve','Robe | lavender cuff'))
            sleeves(obj,rests,kind,lining=support)
        elif name.startswith('Hwigyeom | fitted 07'):
            sleeves(obj,rests,kind,joined=True)
            fitted_coat(obj,kind,joined=True)
            skirt_clearance(obj,obj.data.vertices[1130:1665])
        elif name.startswith(('Q3 | Joined shoulder','Q3 | Ivory overlap','Q3 | Ivory underlap',
                              'Robe | woven waist','Robe | inner chest','Robe | underlap',
                              'Robe | crossed collar','Robe | wrap collar')):
            fitted_coat(obj,kind)
        elif name.startswith(('Robe | panel','Robe | left ivory','Robe | right ivory',
                              'Q3 | Offset ivory','Q3 | Near outer spread','Q3 | Long opposite',
                              'Q3 | Rear ivory','Q3 | Outer rear','Q3 | Long rear')):
            for v in obj.data.vertices:
                p=v.co
                fall=(1-ramp(p.z,.34,.80))*ramp(p.z,.21,.35)
                panel=cos(15*p.x+13*p.y)
                hem=(.037 if caster else .031)*fall
                p.z-=hem*(.7+.3*sin(18*p.x-15*p.y))
                p.y+=.013*fall*(panel-.15)
            if kind=='damheo':
                skirt_clearance(obj,obj.data.vertices)
        elif name.startswith(('Q2 | Trousers','Trousers |')):
            side=name[-1]
            a,b=rests['thigh_'+side],rests['calf_'+side]
            for v in obj.data.vertices:
                p=v.co
                knee=b.lerp(a,ramp(p.z,b.z,a.z))
                tuck=ramp(p.z,.24,.42)*(1-ramp(p.z,.57,.77))
                p.x+=(knee.x-p.x)*.16*tuck
                p.y+=(knee.y-p.y)*.11*tuck
    clear_cloth_layers(kind,meshes)


def sodan_face_finish(rig, skin, points, faces):
    """Give the brow a clear edge and keep the lip tint off the philtrum."""
    x,y,z=points.T
    front=np.clip((-y-.079)/.046,0,1)
    near_lips=np.exp(-((x/.023)**4)-((z-1.452)/.0066)**2)*front
    tones=vertex_colors(skin)
    neutral=np.asarray(SODAN_PALETTE['skin'])
    tones+=.60*near_lips[:,None]*(neutral-tones)
    tint=.37*np.exp(-((x/.021)**4)-((z-1.444)/.0035)**2)*front
    tones+=tint[:,None]*(np.array((.54,.34,.31))-tones)
    write_colors(skin,tones)
    profile={
        'skin':neutral,'brow':(.205,.153,.131),
        'browLine':[(.016,1.522,.002),(.023,1.526,.0032),(.031,1.529,.0037),
                    (.041,1.531,.0034),(.050,1.529,.0026),(.059,1.525,.001)],
    }
    draw_brows(Tailor(rig,skin.data.materials[0]),surface(points,faces),lambda p:p,profile)


def skirt_clearance(obj, vertices):
    """Let the front panels follow the loaded thigh below the waist seam."""
    names=('thigh_r','thigh_l')
    for name in names:
        if name not in obj.vertex_groups:
            obj.vertex_groups.new(name=name)
    for vertex in vertices:
        p=vertex.co
        falling=1-ramp(p.z,.64,.94)
        front=1-ramp(p.y,-.060,.075)
        influence=.84*falling*front
        if influence<=.001:
            continue
        clearance=.068*falling*front*ramp(p.z,.26,.53)
        p.y-=clearance
        p.x+=np.sign(p.x)*clearance*.42*ramp(abs(p.x),.08,.22)
        weights={obj.vertex_groups[row.group].name:row.weight*(1-influence) for row in vertex.groups}
        left=ramp(p.x,-.062,.062)
        for name,side in zip(names,(1-left,left)):
            weights[name]=weights.get(name,0)+influence*side
        for name,value in weights.items():
            obj.vertex_groups[name].add([vertex.index],value,'REPLACE')


def clear_cloth_layers(kind, meshes):
    """Restore clearance at fasteners and overlap edges after reshaping."""
    if kind=='hwigyeom':
        body=next(obj for obj in meshes if obj.name.startswith('Hwigyeom | fitted 07'))
        # The inner bib is the original ivory island inside the outer lapel.
        for vertex in body.data.vertices[859:929]:
            p=vertex.co
            p.y+=.015*(1-ramp(p.z,1.36,1.49))
        trim=next(obj for obj in meshes if obj.name=='Hwigyeom | jade waist ornament')
        offset=trim.matrix_world.to_3x3().inverted()@Vector((0,-.055,0))
        for vertex in trim.data.vertices:
            vertex.co+=offset
    if kind=='damheo':
        bib=next(obj for obj in meshes if obj.name=='Robe | inner chest beneath the wrap')
        for vertex in bib.data.vertices:
            p=vertex.co
            p.y+=.016*(1-ramp(p.z,1.22,1.34))
    if kind=='sodan':
        outer=next(obj for obj in meshes if obj.name=='Robe | right ivory overlap')
        cloth=BVHTree.FromPolygons([v.co for v in outer.data.vertices],poly_faces(outer))
        for obj in meshes:
            if obj.name.startswith('Belt | long tie'):
                for vertex in obj.data.vertices:
                    p=vertex.co
                    hit,*_=cloth.ray_cast(Vector((p.x,-1,p.z)),Y)
                    if hit is not None:
                        gap=.006+.011*(1-ramp(p.z,.67,.84))
                        p.y+=min(0,hit.y-gap-p.y)*(1-ramp(p.z,.84,.89))


def arm_section(upper, elbow, wrist, point):
    axis=wrist-upper
    station=max(0,min(1,(point-upper).dot(axis)/axis.length_squared))
    center=upper.lerp(elbow,station/.53) if station<.53 else elbow.lerp(wrist,(station-.53)/.47)
    tangent=(elbow-upper if station<.53 else wrist-elbow).normalized()
    rear=(Y-tangent*tangent.dot(Y)).normalized()
    down=rear.cross(tangent).normalized()
    if down.z>0:
        down.negate()
    return station,center,rear,down


def sleeves(obj, rests, kind, joined=False, lining=False):
    for v in obj.data.vertices:
        p=v.co
        side='l' if p.x>0 else 'r'
        upper,elbow,wrist=(rests[f'{joint}_{side}'] for joint in ('upperarm','lowerarm','hand'))
        sign=1 if side=='l' else -1
        if joined:
            weight=sum(g.weight for g in v.groups if obj.vertex_groups[g.group].name in
                       {f'clavicle_{side}',f'upperarm_{side}',f'lowerarm_{side}'})
            if weight<.62 or abs(p.x)<.18 or p.z<1.08:
                continue
        t,center,rear,down=arm_section(upper,elbow,wrist,p)
        cross=p-center
        y,d=cross.dot(rear),cross.dot(down)
        angle=atan2(d,y)
        inlay=ramp(t,0,.20)*(1-ramp(t,.81,1))
        if joined:
            inlay*=weight
        # Track a pair of long tapered fold planes, with fuller cloth below
        # the arm and a quiet upper shoulder. Keep the binding at the wrist.
        planes=.74+.10*cos(2*angle+.28)+.065*cos(4*angle-.65+1.9*t)
        under=.92 if d>0 else .70
        p+=inlay*(rear*y*(planes-1)+down*d*(under-1))
        if lining:
            # The lining folds with the outer sleeve and clears its fitted top.
            p-=inlay*(rear*y*.11+down*d*.105)
        p+=down*inlay*(.006+.010*max(0,sin(angle)))
        p.x-=sign*.012*(1-ramp(t,.04,.46))
        if kind in ('damheo','sodan'):
            p+=down*.018*ramp(t,.47,.77)*(1-ramp(t,.91,1))


def fitted_coat(obj,kind,joined=False):
    for v in obj.data.vertices:
        p=v.co
        if joined and (abs(p.x)>.25 or p.z<.97 or p.z>1.49):
            continue
        z=p.z
        waist=ramp(z,.86,1.00)*(1-ramp(z,1.12,1.27))
        chest=ramp(z,1.03,1.18)*(1-ramp(z,1.27,1.42))
        front=1-ramp(p.y,-.113,-.03)
        p.x*=1-.057*waist
        p.y+=.018*chest*front*(.73+.27*cos(22*p.x))
        p.y-=.008*chest*(1-front)
        if not joined:
            p.z-=.013*ramp(abs(p.x),.134,.25)*ramp(z,1.20,1.37)


def clone(pose):
    return {name:value.copy() for name,value in pose.items()}


def sample_matrix(sampler,name,p):
    return {joint:value[1] for joint,value in sampler.sample(name,p).items()}


class CarryPose:
    def __init__(self,kind,rig):
        self.kind,self.rig=kind,rig
        self.rest=rig.idle_world
        self.local=clone(rig.idle)
        self.sword=kind=='hwigyeom'
        self.tool={'seolo':'Bow','damheo':'Held','hwigyeom':'Sword','sodan':'Held'}[kind]
        parent='Sheath' if self.sword else 'hand_l'
        self.anchor=self.rest[parent].inverted()@self.rest[self.tool]
        self.nock=self.rest['Bow'].inverted()@self.rest['Nock'] if kind=='seolo' else None
        if kind=='seolo':
            top=bpy.data.objects.get('SeoloBowUp')
            self.bow_axis=(top.matrix_world.translation-self.rest['Bow'].translation).normalized() if top else Vector((.521,-.099,.112)).normalized()
        self.quiver=self.rest['pelvis'].inverted()@self.rest['Gourd'] if kind=='damheo' else None
        self.staff_palm=Vector((-.014,.034,.011)) if kind=='damheo' else None

    def palm(self,pose,side,point,q=None,loaded=False,pole=None):
        sign=1 if side=='l' else -1
        if q is None:
            q=self.rest['hand_'+side].to_quaternion()
        direction=pole if pole is not None else Vector((sign*.20,.52,-.76 if loaded else -.65))
        solve_arm(self.rig,pose,side,motion_matrix(q,point),direction)

    def grip(self,pose,center,axis):
        fingers=[[f'{name}_{i:02}_l' for i in (1,2,3)]
                 for name in ('index','middle','ring','pinky')]
        for chain in fingers:
            for joint in chain:
                pose[joint]=Matrix.Identity(4)
        model=self.rig
        mapped=model.worlds(pose)
        middle=mapped[fingers[1][0]].translation
        along=mapped[fingers[1][1]].translation-middle
        towards=center+axis*(middle-center).dot(axis)-middle
        hinge=(mapped[fingers[0][0]].translation-mapped[fingers[-1][0]].translation).normalized()
        if along.cross(towards).dot(hinge)<0:
            hinge.negate()
        for chain in fingers:
            for joint,bend in zip(chain,(.60,1.22,.63)):
                current=model.worlds(pose)[joint].to_quaternion()
                model.world_rotate(pose,joint,Quaternion(hinge,bend)@current)

    def move(self,pose,p=0,amount=0,jog=False):
        kind,rig=self.kind,self.rig
        left,zl,yf,right,zr,yr=NEUTRAL[kind]
        swing=sin(2*pi*p)*amount
        left_wrist=Vector((left,-yf-.019*swing,zl+.022*abs(swing)))
        right_wrist=Vector((-right,-yr+.10*swing,zr+.042*abs(swing)))
        # Low axial clavicle swing moves the upper-arm roots toward the weight.
        for side,sign in (('l',1),('r',-1)):
            name='clavicle_'+side
            world=rig.worlds(pose)[rig.parent[name]]@rig.bind[name]@self.local[name]
            tilt=Quaternion(Y,.115*sign)@Quaternion(Z,-sign*.028*swing)
            rig.world_put(pose,name,motion_matrix(tilt@world.to_quaternion(),world.translation))

        grip=None
        if kind=='seolo':
            bow=self.rest['Bow']
            # These grip/tip authoring empties are outside the deform bone list.
            tilt=self.bow_axis.rotation_difference(Vector((.60,-.18,.78)).normalized())
            bow_at=left_wrist+Vector((-.012,-.043,-.045))
            wanted=motion_matrix(tilt@bow.to_quaternion(),bow_at)
            wrist=wanted@self.anchor.inverted()
            self.palm(pose,'l',wrist.translation,wrist.to_quaternion(),loaded=True)
            held=rig.worlds(pose)['hand_l']@self.anchor
            rig.world_put(pose,'Bow',held)
            rig.world_put(pose,'Nock',held@self.nock)
            grip=(held.translation,tilt@self.bow_axis)
        elif kind=='damheo':
            lift=.14*(max(0,-sin(2*pi*(p-.04)))**2)*amount
            if jog:
                lift=(.078+.032*abs(swing))*amount
            toe=Vector((.342,-.133+.106*swing,.008+lift))
            tilt=Quaternion(Y,-.145)@Quaternion(X,-.095-.13*swing)
            grip=toe-tilt@STAFF_FOOT
            q=tilt@self.rest['hand_l'].to_quaternion()
            self.palm(pose,'l',grip-q@self.staff_palm,q,pole=Vector((.74,.34,-.36)))
            held=rig.worlds(pose)['hand_l']@self.staff_palm
            rig.world_put(pose,'Held',motion_matrix(tilt@rig.rest_q['Held'],held))
            grip=(held,tilt@Z)
            rig.world_put(pose,'Gourd',rig.worlds(pose)['pelvis']@self.quiver)
        elif kind=='sodan':
            q=Quaternion(X,.16+.31*swing)@Quaternion(Y,-.095)@self.rest['hand_l'].to_quaternion()
            self.palm(pose,'l',left_wrist,q,loaded=True)
            rig.world_put(pose,'Held',rig.worlds(pose)['hand_l']@self.anchor)
            joints=rig.worlds(pose)
            bell=joints['BellGrip'].translation
            grip=(bell,(bell-joints['BellLip'].translation).normalized())
            for side,sign in (('Left',1),('Right',-1)):
                pole=Quaternion(X,-.105*swing)@Quaternion(Y,sign*.08*swing)
                pose['Dangi'+side]=pole.to_matrix().to_4x4()
                suffix=side[0].lower()
                joints=rig.worlds(pose)
                pelvis=joints['pelvis']
                delta=pelvis.to_quaternion()@self.rest['pelvis'].to_quaternion().inverted()
                knee,hip=f'calf_{suffix}',f'thigh_{suffix}'
                reference=delta@(self.rest[knee].translation-self.rest[hip].translation)
                current=joints[knee].translation-joints[hip].translation
                skirt=Quaternion().slerp(reference.rotation_difference(current),.85)
                name='Skirt'+side
                at=pelvis@rig.bind[name]
                rig.world_put(pose,name,motion_matrix(skirt@at.to_quaternion(),at.translation))
            pose['BellClapper']=Quaternion(X,-.13*swing).to_matrix().to_4x4()
            pose['BellTassel']=Quaternion(X,-.23*swing).to_matrix().to_4x4()
        else:
            self.palm(pose,'l',left_wrist)
        self.palm(pose,'r',right_wrist)
        if self.sword:
            joints=rig.worlds(pose)
            sheath=joints['Sheath']
            axis=self.rest['SwordTip'].translation-self.rest['SwordGrip'].translation
            tilt=axis.normalized().rotation_difference(Vector((.21,.69,-.435)).normalized())
            sheath=motion_matrix(tilt@sheath.to_quaternion(),sheath.translation)
            rig.world_put(pose,'Sheath',sheath)
            rig.world_put(pose,'Sword',rig.worlds(pose)['SwordStow'])
            curl_fingers(rig,pose,'l',.24)
        elif grip:
            self.grip(pose,*grip)
        curl_fingers(rig,pose,'r',.27 if kind!='damheo' else .36)
        for joint in ('Arrow','Totem','Paper'):
            if joint in pose:
                pose[joint]=self.local[joint].copy()
        return pose


def build_actions(kind,rig,sampler,source):
    captured={}
    selected=[name for name in sampler.tracks if name=='Idle' or name.endswith('Draw')]
    for name in selected:
        lo,hi=sampler.tracks[name].action.frame_range
        count=round(hi-lo)
        captured[name]=[sample_matrix(sampler,name,i/count) for i in range(count+1)]
    original_idle=sampler.sample('Idle',.05)
    model=Skeleton(rig,original_idle,equipment=())
    carry=CarryPose(kind,model)
    # Neutral and all low-ready transitions use the lowered shoulders first.
    model.idle=carry.move(clone(model.idle))
    model.idle_world=model.worlds(model.idle)
    neutral=source.sample('Idle_Loop',0)
    walk_m,run_m,walk_source=GAITS[kind]
    walking,_=gait(model,source,walk_source,neutral,stride_m=walk_m)
    jogging,_=gait(model,source,'Jog_Fwd_Loop',neutral,True,stride_m=run_m,
                   window=RUN_CONTACT,phase_offset=.033)

    def cycle(step,p,fast=False):
        return carry.move(step(p),p,1,fast)

    def idle(p):
        samples=captured['Idle']
        return carry.move(clone(samples[round(p*(len(samples)-1))]),p,.07)
    start,travel=start_clip(model,walking)
    authored={
        'Idle':(idle,48),
        'Walk':(lambda p:cycle(walking,p),36),
        'Run':(lambda p:cycle(jogging,p,True),30),
        'Start':(lambda p:carry.move(start(p),p*WALK_PHASE_JOIN,ramp(p,.07,1)),10),
    }
    def windows(row):
        return {side:[[round(x+offset,6) for x in row]]
                for side,offset in (('l',0),('r',.5))}
    contacts={'Idle':windows((0,1,0,1)),'Walk':windows(WALK_CONTACT),'Run':windows(RUN_CONTACT),
              'Start':{'l':[[0,.04,0,.04],[.82,1,.85,1]],'r':[[0,.74,0,.74]]}}
    contacts['Idle']['r']=[[0,1,0,1]]
    stops={}
    for fast,prefix,count,frames,step,window in (
        (False,'Stop',12,36,walking,WALK_CONTACT),
        (True,'RunStop',8,30,jogging,RUN_CONTACT),
    ):
        rows=[]
        for index in range(count):
            p=round(index*frames/count)/frames
            name=f'{prefix}{index:02}'
            stop,support=stop_clip(model,step,p,window)
            authored[name]=(lambda t,stop=stop,p=p,fast=fast:
                            carry.move(stop(t),p,1-ramp(t,0,1),fast),10)
            contacts[name]=support
            rows.append(dict(clip=name,walkPhase=p))
        stops[prefix]=rows
    authored['Stop']=authored['Stop00']
    contacts['Stop']=contacts['Stop00']
    for name,direction in [('TurnLeft',1),('TurnRight',-1),('Turn',1)]:
        if name=='Turn' and name not in sampler.tracks:
            continue
        pivot,support=turn_clip(model,direction)
        authored[name]=(lambda t,pivot=pivot:carry.move(pivot(t)),12)
        contacts[name]=support
    for name,samples in captured.items():
        if name=='Idle':
            continue
        frames=len(samples)-1
        def prepare(p,samples=samples):
            loaded=samples[round(p*(len(samples)-1))]
            planted=clone(loaded)
            ready=carry.move(planted)
            join=.16 if kind=='hwigyeom' else .27
            pose=blended_pose(ready,loaded,ramp(p,0,join))
            if kind=='hwigyeom' and p<=.23:
                model.world_put(pose,'Sword',model.worlds(pose)['SwordStow'])
            # Leave platform-dependent arrow and caster prop scales intact.
            for joint in ('Arrow','Gourd','Totem','Paper'):
                if joint in pose:
                    pose[joint]@=Matrix.Diagonal((*loaded[joint].to_scale(),1))
            return pose

        authored[name]=(prepare,frames)
    scales=tuple(name for name in ('Arrow','Gourd','Totem','Paper') if name in rig.data.bones)
    for name,(fn,frames) in authored.items():
        print('Bake',kind,name,flush=True)
        bake_action(model,name,fn,frames,scale_bones=(),animated_scale_bones=scales)
    receipt={
        'strideM':walk_m,'start':{'travelM':travel,'walkPhase':WALK_PHASE_JOIN},
        'stops':stops['Stop'],'run':{'strideM':run_m,'enterMps':2.12,'exitMps':1.74,'stops':stops['RunStop']},
        'contacts':contacts,'bakedCarry':kind=='seolo',
    }
    if carry.staff_palm is not None:
        receipt['staffPalm']=list(carry.staff_palm)
    return receipt


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('actor',choices=NAMES)
    for name in ('input','ual1','output','receipt'):
        parser.add_argument('--'+name,type=Path,required=True)
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    root=Path(__file__).resolve().parents[2]
    profile=json.loads((root/'art/characters3d/aesthetic-priors/profiles.json').read_text())
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    scene=bpy.context.scene
    rig=next(obj for obj in scene.objects if obj.type=='ARMATURE')
    animation=rig.animation_data
    animation.use_nla=False
    sampler=ActionSampler(rig)
    sampler.sample('Idle',.05)
    surface_finish(args.actor,rig,profile)
    source,objects,actions=source_adapter(args.ual1,UAL1_MAP)
    receipt=build_actions(args.actor,rig,sampler,source)
    for obj in objects:
        bpy.data.objects.remove(obj,do_unlink=True)
    for action in actions:
        bpy.data.actions.remove(action)
    for action in list(bpy.data.actions):
        if action.name.startswith('Archive | '):
            bpy.data.actions.remove(action)
    animation.action=animation.nla_tracks['Idle'].strips[0].action
    animation.use_nla=False
    scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)
    args.receipt.write_text(json.dumps(receipt,indent=2)+'\n')


if __name__=='__main__':
    main()

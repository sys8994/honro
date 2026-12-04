"""Bake alternate metres-per-cycle walks on the compatible Seolo armature."""
import argparse
import hashlib
import json
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

sys.path.insert(0,str(Path(__file__).parent))
from retarget_seolo import (
    AXIS_X, AXIS_Z, FORWARD, SOURCES, STOP_COUNT, UAL1_MAP, WALK_CONTACT,
    WALK_PHASE_JOIN, ActionSampler, Skeleton, bake_action, bind_action,
    ease, gait, marker_at, motion_matrix, ramp, set_frame, source_adapter,
    speed_summary, start_clip, stop_clip, turn_clip,
)

SAMPLES=40
CONTACT,TOE_OFF,HEEL_FLAT,HEEL_RISE=WALK_CONTACT


def keyed(phase,rows):
    for (a,one),(b,two) in zip(rows,rows[1:]):
        if phase<=b:
            return one+(two-one)*ramp(phase,a,b)
    return rows[-1][1]


def walk(rig,stride):
    width=.094
    def foot(side,p):
        # First ground contact uses the heel pivot. At unloading, the boot
        # leaves the footprint around the front sole and swings out cleanly.
        sign=1 if side=='l' else -1
        idle=rig.idle_world['foot_'+side]
        neutral=idle.to_quaternion()
        neutral_mark=rig.markers[side]['heel'].lerp(rig.markers[side]['toe'],.5)
        anchor=Vector((sign*width,.005-(TOE_OFF*.5)*stride,0))
        pitches=((0,-.24),(HEEL_FLAT,.0),(.32,.015),(TOE_OFF,.49),(.67,.32),(.79,.01),(.94,-.27),(1,-.24))
        pitch=keyed(p,pitches)
        roll=sign*(.034*cos(2*pi*(p-.16)))
        q=Quaternion(AXIS_Z,sign*-.045)@Quaternion(AXIS_X,pitch)@neutral
        q=Quaternion(FORWARD,roll)@q
        def locked(pivot,orientation):
            mark=marker_at(rig,side,pivot,WALK_CONTACT)
            target=anchor+neutral@(mark-neutral_mark)-FORWARD*(stride*pivot)-orientation@mark
            target.z-=rig.sole_height(side,target,orientation)
            return target
        if p<=TOE_OFF:
            ankle=locked(p,q)
        else:
            release=Quaternion(AXIS_Z,sign*-.045)@Quaternion(AXIS_X,.49)@neutral
            landing=Quaternion(AXIS_Z,sign*-.045)@Quaternion(AXIS_X,-.24)@neutral
            glide=(p-TOE_OFF)/(1-TOE_OFF)
            ankle=locked(TOE_OFF,release).lerp(locked(0,landing),ease(glide))
            ankle.x+=sign*.025*sin(pi*glide)**2
            ankle.z+=.109*sin(pi*glide)**1.65
            ankle.z-=min(0,rig.sole_height(side,ankle,q))
        knee=Vector((ankle.x+sign*.024,.56*ankle.y-.20,.5))
        toe=rig.idle_world['ball_'+side].to_quaternion()
        toe=Quaternion(AXIS_X,.27*keyed(p,((0,0),(.36,0),(.55,1),(.65,.43),(.81,0),(1,0))))@toe
        return side,ankle,q,knee,toe

    def sample(phase):
        phase=phase%1
        weight_shift=cos(2*pi*(phase-.245))
        twist=cos(2*pi*(phase-.055))
        pose={name:matrix.copy() for name,matrix in rig.idle.items()}
        hips=rig.worlds(pose)['pelvis']
        hips.translation+=Vector((.026*weight_shift,.009*cos(4*pi*phase),
                                   -.030-.025*cos(4*pi*(phase-.080))))
        hips_q=Quaternion(FORWARD,.066*weight_shift)@Quaternion(AXIS_Z,.113*twist)@hips.to_quaternion()
        rig.world_put(pose,'pelvis',motion_matrix(hips_q,hips.translation))
        for name,turn,bend in (('spine_02',-.075,-.031),('spine_03',-.112,-.027),('head',.052,-.015)):
            q=rig.worlds(pose)[name].to_quaternion()
            rig.world_rotate(pose,name,Quaternion(AXIS_X,.035+bend*weight_shift)@
                             Quaternion(AXIS_Z,turn*twist)@q)
        for name,swing in (('upperarm_r',-.32),('lowerarm_r',-.078),('upperarm_l',.040)):
            q=rig.worlds(pose)[name].to_quaternion()
            rig.world_rotate(pose,name,Quaternion(AXIS_X,swing*cos(2*pi*(phase-.085)))@q)
        return rig.finish(pose,[foot(side,(phase+offset)%1) for side,offset in (('l',0),('r',.5))])
    return sample


def transfer(args):
    with args.ual1.open('rb') as stream:
        digest=hashlib.file_digest(stream,'sha256').hexdigest()
    if digest!=SOURCES['ual1.glb']:
        raise ValueError('Use the pinned UAL1 Standard archive.')
    bpy.ops.wm.open_mainfile(filepath=str(args.base.resolve()))
    scene=bpy.context.scene
    rig_object=next(o for o in scene.objects if o.type=='ARMATURE')
    origin=ActionSampler(rig_object)
    origin.rig.animation_data.use_nla=False
    rig=Skeleton(rig_object,origin.sample('Idle',0))
    archive=lambda phase: {name:data[1] for name,data in origin.sample('Walk',phase).items()}
    source,imported,actions=source_adapter(args.ual1,UAL1_MAP)
    alternative,alt_stride=gait(rig,source,'Walk_Loop',source.sample('Idle_Loop',0))
    evidence={'UAL1 Walk_Loop':speed_summary(rig,alternative,SAMPLES,alt_stride,WALK_CONTACT),
              'R1 Walk':speed_summary(rig,archive,SAMPLES,1.380465,WALK_CONTACT)}
    if args.comparisons:
        bake_action(rig,'UAL1 Walk_Loop',alternative,SAMPLES)
    for o in imported:bpy.data.objects.remove(o,do_unlink=True)
    for a in actions:bpy.data.actions.remove(a)
    for stride in (1.55,1.65):
        candidate=walk(rig,stride)
        evidence[str(stride)]=speed_summary(rig,candidate,SAMPLES,stride,WALK_CONTACT)
        if args.comparisons:
            bake_action(rig,'Walk '+str(stride),candidate,SAMPLES)

    selected=walk(rig,args.stride)
    begin,travel=start_clip(rig,selected)
    bake_action(rig,'Walk',selected,SAMPLES)
    bake_action(rig,'Start',begin,8)
    stops=[]
    contacts={'Walk':{side:[[round(x+offset,8) for x in WALK_CONTACT]]
                      for side,offset in (('l',0),('r',.5))}}
    for i in range(STOP_COUNT):
        name=f'Stop{i:02}'
        phase=round(i*SAMPLES/STOP_COUNT)/SAMPLES
        finish,contact=stop_clip(rig,selected,phase)
        bake_action(rig,name,finish,9)
        stops.append({'clip':name,'walkPhase':phase})
        contacts[name]=contact
        if i==0:
            bake_action(rig,'Stop',finish,9)
            contacts['Stop']=contact
    for name,direction in (('Turn',1),('TurnLeft',1),('TurnRight',-1)):
        turn,contact=turn_clip(rig,direction)
        bake_action(rig,name,turn,9)
        contacts[name]=contact
    evidence['locomotion']={'strideM':args.stride,'start':{'travelM':travel,'walkPhase':WALK_PHASE_JOIN},
                            'stops':stops,'contacts':contacts}
    bind_action(rig_object,origin.tracks['Idle'])
    set_frame(1)
    rig_object.animation_data.use_nla=True
    scene.render.fps=24
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))
    args.evidence.write_text(json.dumps(evidence,indent=2)+'\n')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('base','ual1','output','evidence'):
        parser.add_argument(name,type=Path)
    parser.add_argument('--stride',choices=(1.55,1.65),type=float,default=1.55)
    parser.add_argument('--comparisons',action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    if args.output.resolve()==args.base.resolve():
        parser.error('Use a separate output blend.')
    transfer(args)


if __name__=='__main__':
    main()

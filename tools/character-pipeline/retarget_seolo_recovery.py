"""Add reference-driven Brace and Stagger without changing Seolo's other actions.

blender -b --python-exit-code 1 -P retarget_seolo_recovery.py -- \
    --input seolo.blend --balance Balance_SW.bvh --recovery push_recover_from_stand.bvh \
    --output seolo-recovery.blend --export seolo-recovery-actions.glb --metrics recovery.json
"""

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, str(Path(os.environ.get('HONRO_CHARACTER_PIPELINE', Path(__file__).resolve().parent))))
from p1_shape_seolo import bake_follow
from retarget_seolo import SIDES, Skeleton, bake_action, blended_pose, motion_matrix, ramp, window
from rig_sampling import ActionSampler

SOURCE_DIGESTS = {
    'balance': 'afdf6e386f790233e2f2e3f6b40c82c5ff0e0f1dd21d88b9cb541e6f782ffa3a',
    'recovery': '52283f223f36a88a6866aea51adefab0ac0584d7dab6e3090ca778f0ade554f0',
}

AXES = {name: Vector([int(name == other) for other in 'XYZ']) for name in 'XYZ'}
IDENTITY = Quaternion()
UP = Vector((0, 0, 1))
BRACE_START = 16.78
BRACE_END = 18.59


class Mocap:
    def __init__(self, file, role, start, stop, base):
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        if digest != SOURCE_DIGESTS[role]:
            raise ValueError(f'Source revision mismatch for {file}: {digest}')
        hierarchy, motion = file.read_text().split('MOTION', 1)
        nodes = []
        tokens = re.findall(r'\S+', hierarchy)

        def consume(i, name, parent):
            assert tokens[i:i+2] == ['{', 'OFFSET']
            offset = Vector(tuple(map(float, tokens[i+2:i+5])))
            i += 5
            channels = []
            if tokens[i] == 'CHANNELS':
                count = int(tokens[i+1]); channels = tokens[i+2:i+2+count]; i += 2+count
            nodes.append((name, parent, offset, channels))
            while tokens[i] != '}':
                kind, label = tokens[i:i+2]
                i = consume(i+2, name+'End' if kind == 'End' else label, name)
            return i+1

        consume(3, tokens[2], None)
        lines = [line for line in motion.splitlines() if line.strip()]
        self.period = float(lines[1].split(':', 1)[1])
        self.first = math.floor(min(start, base)/self.period)-1
        self.last = math.ceil(max(stop, base)/self.period)+1
        self.up = AXES['Z' if role == 'recovery' else 'Y']
        self.units = 1. if role == 'recovery' else .01

        def read_positions(values):
            positions, orientations = {}, {}
            index = 0
            for name, parent, offset, channels in nodes:
                position, orient = offset.copy(), Quaternion()
                for channel in channels:
                    value = float(values[index]); index += 1
                    axis = AXES[channel[0]]
                    if channel.endswith('position'):
                        position += axis*value
                    else:
                        orient = orient @ Quaternion(axis, math.radians(value))
                if parent is not None:
                    orient = orientations[parent] @ orient
                    position = positions[parent] + orientations[parent] @ position
                positions[name], orientations[name] = position, orient
            return positions

        self.frames = {
            frame: read_positions(lines[2+frame].split()) for frame in range(self.first, self.last+1)
        }
        if role == 'recovery':
            self.torso = 'Spine3'
            source = ('UpLeg', 'Leg', 'Foot', 'ToeBase', 'Shoulder', 'Arm', 'ForeArm', 'Hand')
        else:
            self.torso = 'Chest4'
            source = ('Hip', 'Knee', 'Ankle', 'Toe', 'Collar', 'Shoulder', 'Elbow', 'Wrist')
        self.mapping = {short:label for short,label in (('hips','Hips'),('chest',self.torso),('neck','Neck'),('head','Head'))}
        for side, long in zip(SIDES, ('Left', 'Right')):
            for target, label in zip(('thigh','knee','foot','toe','clavicle','upperarm','lowerarm','hand'),source):
                self.mapping[f'{target}_{side}'] = long+label
            if role == 'recovery':
                self.mapping[f'sole_{side}'] = long+'SoleHeel_Estimated'
        neutral = self.frames[round(base/self.period)]
        lateral = neutral[self.mapping['thigh_l']] - neutral[self.mapping['thigh_r']]
        self.lateral = (lateral-self.up*lateral.dot(self.up)).normalized()
        self.back = self.up.cross(self.lateral)
        self.base = self.sample(base)

    def sample(self, seconds):
        frame, fraction = divmod(seconds/self.period, 1.)
        a, b = self.frames[int(frame)], self.frames[int(frame)+1]
        output = {}
        for name,label in self.mapping.items():
            p = a[label].lerp(b[label],fraction)
            output[name] = self.units*Vector((p.dot(self.lateral),p.dot(self.back),p.dot(self.up)))
        return output


def direction(source, start, end):
    return (source[end] - source[start]).normalized()


def swing(a, b, start, end):
    return direction(a,start,end).rotation_difference(direction(b,start,end))


def softened(vector, limit):
    return vector if vector.length <= limit else vector.normalized()*limit


def set_world_rotation(rig, pose, bone, old, new, weight):
    direct = old.rotation_difference(new)
    rig.world_rotate(pose,bone,IDENTITY.slerp(direct,weight) @ rig.idle_world[bone].to_quaternion())


def source_floor(sample, side):
    toe = sample[f'toe_{side}'].z
    return min(toe, sample.get(f'sole_{side}', sample[f'foot_{side}']).z)


def torso_axes(sample):
    up = direction(sample,'hips','neck')
    lateral = direction(sample,'upperarm_r','upperarm_l')
    lateral = (lateral-up*lateral.dot(up)).normalized()
    return Matrix((lateral,up.cross(lateral),up)).transposed().to_quaternion()


def stance(rig, capture, source_time, weight, brace=False):
    current = capture.sample(source_time)
    neutral = capture.base
    pose = {bone: matrix.copy() for bone,matrix in rig.idle.items()}
    current_center = (current['foot_l']+current['foot_r'])*.5
    neutral_center = (neutral['foot_l']+neutral['foot_r'])*.5
    relative = (current['hips']-current_center) - (neutral['hips']-neutral_center)
    left_floor = source_floor(current,'l')
    right_floor = source_floor(current,'r')
    # The side step contains two successive loads: first the left foot
    # carries the body while the right toe releases, then the roles reverse.
    side_load = ramp(right_floor-left_floor,-.055,.055)*2-1
    center = Vector((.29*relative.x+.091*side_load, .43*relative.y-.035, 0)) if brace else Vector((.51*relative.x,.43*relative.y,0))
    center = softened(center,.142 if brace else .162)
    hip = rig.idle_world['pelvis'].translation + center
    first_load = window(source_time,38.53,38.84,39.12)
    catch = window(source_time,38.99,39.27,39.54)
    lowering = .12+.030*abs(side_load) if brace else .015+.038*first_load+.076*catch
    hip.z += (.87 if brace else .71) * (current['hips'].z-neutral['hips'].z) - lowering

    old_lateral = direction(neutral,'thigh_r','thigh_l')
    new_lateral = direction(current,'thigh_r','thigh_l')
    tilt = old_lateral.rotation_difference(new_lateral)
    pelvis_q = IDENTITY.slerp(tilt,.62) @ rig.idle_world['pelvis'].to_quaternion()
    rig.world_put(pose,'pelvis',motion_matrix(pelvis_q,hip))
    new_up = direction(current,'hips','neck')
    if brace:
        # Compare against vertical. This retains the side-step reference's
        # actual balancing lean instead of treating it as the neutral idle.
        counter = Vector((new_up.x-.20*side_load,new_up.y-.058,new_up.z)).normalized()
        torso = UP.rotation_difference(counter)
    else:
        torso = torso_axes(current) @ torso_axes(neutral).inverted()
        torso = Quaternion((0,1,0),.17*first_load-.12*catch) @ torso
    for bone,mix in (('spine_01',.51),('spine_02',.79),('spine_03',.95)):
        rig.world_rotate(pose,bone,IDENTITY.slerp(torso,mix) @ rig.idle_world[bone].to_quaternion())
    old_neck = direction(neutral,'neck','head')
    new_neck = direction(current,'neck','head')
    set_world_rotation(rig,pose,'neck_01',old_neck,new_neck,.62)
    set_world_rotation(rig,pose,'head',old_neck,new_neck,.48)

    for side in SIDES:
        # The left hand carries the bow. Keep the established wrist/grip
        # relation and use smaller shoulder/elbow travel on the loaded arm.
        arm_weight = .27 if side=='l' else (.61 if brace else .98)
        for bone,parent,child,ratio in (('upperarm','upperarm','lowerarm',1.),('lowerarm','lowerarm','hand',.87)):
            source_parent,source_child = f'{parent}_{side}', f'{child}_{side}'
            old = direction(neutral,source_parent,source_child)
            new = direction(current,source_parent,source_child)
            if brace and side=='r':
                old = Vector((-.15,0,-1)).normalized() if bone=='upperarm' else Vector((0,-.15,-1)).normalized()
                if bone=='lowerarm':
                    new = (new+Vector((.4+.17*side_load,-.16,.16-.28*side_load))).normalized()
                else:
                    new = (new+Vector((.13*side_load,-.03,.26*side_load))).normalized()
            elif side=='r':
                outgoing = .19 if bone=='upperarm' else .38
                new = (new+Vector((-.15,-outgoing,.26))*first_load).normalized()
            set_world_rotation(rig,pose,f'{bone}_{side}',old,new,arm_weight*ratio)

    targets=[]
    support = min(source_floor(current, side) for side in SIDES)
    for side, sign in (('l',1),('r',-1)):
        foot = rig.idle_world[f'foot_{side}']
        src_foot = current[f'foot_{side}']
        foot_offset = src_foot-current_center
        neutral_offset = neutral[f'foot_{side}']-neutral_center
        offset = foot_offset-neutral_offset
        spread = .067*sign if brace else .036*sign
        local = Vector((offset.x*(.42 if brace else .67)+spread,offset.y*.59,0))
        local = softened(local,.163 if brace else .224)
        ankle = foot.translation+local
        if ankle.x*sign < .066:
            ankle.x = .066*sign
        transfer = swing(neutral,current,f'foot_{side}',f'toe_{side}')
        ground = source_floor(current,side)-support
        if brace:
            # Both boots slide with the physical body. Keep them on the
            # local surface and retain the short edge roll from the source.
            lift = 0.
            turn = .22
        else:
            lift = min(.142,max(0.,ground-.006)*.53)
            turn = .27+.28*ramp(lift,0,.09)
        rotation = IDENTITY.slerp(transfer,turn) @ foot.to_quaternion()
        if brace:
            trail = max(0.,-sign*side_load)
            rotation = Quaternion(AXES['X'],.33*trail) @ rotation
        ankle.z += lift-rig.sole_height(side,ankle,rotation)
        shin = current[f'knee_{side}']-src_foot
        rest_shin = neutral[f'knee_{side}']-neutral[f'foot_{side}']
        knee = rig.idle_world[f'calf_{side}'].translation + local + softened((shin-rest_shin)*.61,.185)
        targets.append((side,ankle,rotation,knee,None))
    posed = blended_pose(rig.idle,rig.finish(pose,targets),weight)
    weighted_goals=[]
    for side,goal,r,knee,toe in targets:
        old_foot = rig.idle_world[f'foot_{side}']
        old_rotation = old_foot.to_quaternion()
        old_height = rig.sole_height(side,old_foot.translation,old_rotation)
        target_height = rig.sole_height(side,goal,r)
        position = old_foot.translation.lerp(goal,weight)
        rotation = old_rotation.slerp(r,weight)
        position.z += old_height+(target_height-old_height)*weight-rig.sole_height(side,position,rotation)
        weighted_goals.append((side,position,rotation,rig.idle_world[f'calf_{side}'].translation.lerp(knee,weight),toe))
    return rig.finish(posed,weighted_goals)


def make_brace(rig, source):
    settled = stance(rig,source,BRACE_START,1.,True)

    def sample(phase):
        # The short endpoint holds flank the cuts at .22/.92, so they match
        # at 24 fps without asking the runtime to blend unrelated frames.
        if phase <= .23:
            return stance(rig,source,BRACE_START,ramp(phase,0,.15),True)
        if phase >= .88:
            return settled
        progress = min(1.,(phase-.23)/(.87-.23))
        source_time = BRACE_START+(BRACE_END-BRACE_START)*progress
        travelling = stance(rig,source,source_time,1.,True)
        seam = ramp(phase,.795,.88)
        if seam == 0:
            return travelling
        pose = blended_pose(travelling,settled,seam)
        wrist = rig.worlds(pose)['hand_l']
        for name,offset in rig.carry.items():
            rig.world_put(pose,name,wrist @ offset)
        return pose
    return sample


def make_stagger(rig, source):
    def sample(phase):
        return stance(rig,source,38.47+1.78*phase,ramp(phase,0,.115)*(1-ramp(phase,.72,1)))
    return sample


def track_fingerprint(track):
    action = track.strips[0].action
    return [(curve.data_path,curve.array_index,[(list(key.co),key.interpolation) for key in curve.keyframe_points]) for curve in action.fcurves]


def close_brace_follow(action):
    channels = {}
    for curve in action.fcurves:
        if 'pose.bones["follow_' in curve.data_path and curve.data_path.endswith('rotation_quaternion'):
            channels.setdefault(curve.data_path, {})[curve.array_index] = curve
    for curves in channels.values():
        ordered = [curves[index].keyframe_points for index in range(4)]
        for points in zip(*ordered):
            frame = points[0].co.x
            assert all(point.co.x == frame for point in points)
            fade = ramp(frame,4,6)*(1-ramp(frame,13,16))
            source = Quaternion(tuple(point.co.y for point in points)).normalized()
            rotation = IDENTITY.slerp(source,fade)
            for point,value in zip(points,rotation):
                point.co.y = value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('input','balance','recovery','output','export','metrics'):
        parser.add_argument('--'+key, required=True, type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    scene = bpy.context.scene
    if scene.render.fps / scene.render.fps_base != 24:
        raise ValueError('Expected 24 fps Seolo authoring timeline')
    target, = [obj for obj in scene.objects if obj.type=='ARMATURE' and all(name in obj.data.bones for name in ('Root','hand_l','Bow','Arrow','Nock'))]
    animation = target.animation_data
    before = {track.name:track_fingerprint(track) for track in animation.nla_tracks}
    origin = ActionSampler(target)
    animation.use_nla = False
    volume = Skeleton(target,origin.sample('Idle',0))
    source_brace = Mocap(args.balance,'balance',BRACE_START,BRACE_END,BRACE_START)
    source_stagger = Mocap(args.recovery,'recovery',38.47,40.25,38.12)
    recipes = {'Brace': (make_brace(volume,source_brace),18), 'Stagger': (make_stagger(volume,source_stagger),24)}
    metrics = {}
    for clip,(pose,frames) in recipes.items():
        baked = [pose(i/frames) for i in range(frames+1)]
        bake_action(volume,clip,lambda phase:baked[round(phase*frames)],frames)
        ranges = {side:[] for side in SIDES}
        grip_distance = []
        for row in baked:
            joint = volume.worlds(row)
            for side in SIDES:
                foot = joint[f'foot_{side}'];ranges[side].append(volume.sole_height(side,foot.translation,foot.to_quaternion()))
            held = joint['hand_l'].inverted() @ joint['Bow']
            grip_distance.append((held.translation-volume.carry['Bow'].translation).length)
        metrics[clip] = {'duration':frames/24,'sole_m':{side:[min(measures),max(measures)] for side,measures in ranges.items()},'maximum_bow_grip_shift_m':max(grip_distance)}
    bake_follow(target,clips=recipes.keys())
    close_brace_follow(animation.nla_tracks['Brace'].strips[0].action)
    for name in recipes:
        for curve in animation.nla_tracks[name].strips[0].action.fcurves:
            for point in curve.keyframe_points:
                point.interpolation = 'LINEAR'
    after = {track.name:track_fingerprint(track) for track in animation.nla_tracks if track.name not in recipes}
    assert before==after, 'An existing GLB source action changed'
    for path in (args.output,args.export,args.metrics): path.resolve().parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))
    for track in list(animation.nla_tracks):
        if track.name not in recipes:
            animation.nla_tracks.remove(track)
    bpy.ops.export_scene.gltf(filepath=str(args.export.resolve()),export_format='GLB',
        export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,
        export_optimize_animation_size=True,export_extras=False,use_renderable=True,use_active_scene=True)
    args.metrics.write_text(json.dumps({'preserved_editable_actions':len(before),'added':metrics,'source_hashes':SOURCE_DIGESTS},indent=2)+'\n')


if __name__ == '__main__':
    main()

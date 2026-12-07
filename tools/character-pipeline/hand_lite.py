"""Author sparse hand-group poses on the existing campaign actions."""

import argparse
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

DIGITS = ('thumb', 'index', 'middle', 'ring', 'pinky')
# Each pair contains the flexion at the three joints of the four fingers and
# the opposition and flexion of the thumb. Angles are in radians.
POSES = {
    'Relaxed': ((.13, .23, .12), (.12, .18, .08)),
    'Open': ((.035, .09, .045), (.06, .11, .04)),
    'Grip': ((.55, 1.02, .54), (.45, .47, .24)),
    'Hook': ((.38, .81, .30), (.30, .32, .16)),
}

SEOLO_ARMS = {
    'Draw', 'Hold', 'Release', 'Recover', 'Cancel',
    'JumpStart', 'AirLoop', 'Fall', 'LandSoft', 'LandHard',
}


def tracks(rig):
    return {track.name: track.strips[0].action for track in rig.animation_data.nla_tracks}


def replace_seolo_bind(rig, donor, skin):
    original = bpy.data.objects['Hands']
    material = original.data.materials[0]
    anchors = donor.data.bones
    for side in 'lr':
        name = f'hand_{side}'
        assert all(abs(a-b) < 1e-5 for r, s in zip(rig.data.bones[name].matrix_local,
                   anchors[name].matrix_local) for a, b in zip(r, s)), name

    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name in finger_names():
        src, target = anchors[name], rig.data.edit_bones[name]
        target.use_connect = False
        target.head, target.tail = src.head_local, src.tail_local
        target.align_roll(src.matrix_local.to_3x3().col[2])
    bpy.ops.object.mode_set(mode='OBJECT')

    bpy.context.collection.objects.link(skin)
    skin.parent = rig
    for modifier in skin.modifiers:
        if modifier.type == 'ARMATURE':
            modifier.object = rig
    skin.data.materials.clear()
    skin.data.materials.append(material)
    bpy.data.objects.remove(original, do_unlink=True)
    skin.name = 'Hands'


def finger_names(side_options='lr'):
    for side in side_options:
        for digit in DIGITS:
            for joint in range(1, 4):
                yield f'{digit}_{joint:02d}_{side}'


def finger_turns(rig, side):
    bones = rig.data.bones
    wrist, middle, index, little = (bones[f'{name}_{side}'].head_local
        for name in ('hand', 'middle_01', 'index_01', 'pinky_01'))
    inside = (middle-wrist).cross(index-little).normalized()
    if side == 'r':
        inside.negate()
    for digit in DIGITS:
        for joint in range(1, 4):
            name = f'{digit}_{joint:02d}_{side}'
            bone = bones[name]
            aim = index-bone.head_local if digit == 'thumb' and joint == 1 else inside
            axis = bone.matrix_local.to_3x3().col[1].cross(aim)
            if axis.length_squared < .0001:
                axis = bone.matrix_local.to_3x3().col[0]
            axis = bone.matrix_local.to_quaternion().inverted() @ axis.normalized()
            yield name, {pose: Quaternion(axis, bends[digit == 'thumb'][joint-1])
                         for pose, bends in POSES.items()}


def replace_curve(action, path, slot, keys, group):
    filter_key = action.fcurves.find(path, index=slot)
    if filter_key:
        action.fcurves.remove(filter_key)
    curve = action.fcurves.new(path, index=slot, action_group=group)
    curve.keyframe_points.add(len(keys))
    for point, (frame, value) in zip(curve.keyframe_points, keys):
        point.co = frame, value
        point.interpolation = 'LINEAR'
    curve.update()


def set_hand(action, turns, poses):
    start, end = action.frame_range
    for bone, values in turns:
        for index in range(4):
            replace_curve(action, f'pose.bones["{bone}"].rotation_quaternion', index,
                          [(start+(end-start)*phase, values[name][index]) for phase, name in poses], bone)


def reuse_arms(action, source, sides='lr', props=()):
    # Reuse the hand/forearm curves from the inspected source. The body,
    # clip timing, and unrelated actions stay on the current authoring file.
    assert tuple(action.frame_range) == tuple(source.frame_range), action.name
    names = {f'{part}_{side}' for side in sides for part in ('upperarm', 'lowerarm', 'hand')}
    for curve in source.fcurves:
        if curve.data_path.startswith('pose.bones["'):
            name = curve.data_path.split('"')[1]
            if name in names or name in props:
                replace_curve(action, curve.data_path, curve.array_index,
                              [tuple(key.co) for key in curve.keyframe_points], name)


def seolo_hands(rig, donor, skin):
    replace_seolo_bind(rig, donor, skin)
    turns = {side: list(finger_turns(rig, side)) for side in 'lr'}
    right = {
        'Draw': ((0, 'Relaxed'), (.53, 'Open'), (.86, 'Hook'), (1, 'Hook')),
        'Hold': ((0, 'Hook'), (1, 'Hook')),
        'Release': ((0, 'Hook'), (.26, 'Open'), (.70, 'Relaxed'), (1, 'Relaxed')),
        'Cancel': ((0, 'Hook'), (.28, 'Hook'), (.67, 'Open'), (1, 'Relaxed')),
        'JumpStart': ((0, 'Relaxed'), (.42, 'Open'), (1, 'Open')),
        'AirLoop': ((0, 'Open'), (1, 'Open')),
        'LandSoft': ((0, 'Open'), (.60, 'Relaxed'), (1, 'Relaxed')),
        'LandHard': ((0, 'Open'), (.60, 'Relaxed'), (1, 'Relaxed')),
    }
    donor_tracks = tracks(donor)
    for name, action in tracks(rig).items():
        if name in SEOLO_ARMS:
            reuse_arms(action, donor_tracks[name])
        set_hand(action, turns['l'], ((0, 'Grip'), (1, 'Grip')))
        set_hand(action, turns['r'], right.get(name, ((0, 'Relaxed'), (1, 'Relaxed'))))


def align_staff_carry(rig, action, stopping):
    # The carried shaft crosses the fingers. The old upright grip point,
    # near the base of the palm, leaves the fingers below a horizontal shaft.
    animation = rig.animation_data
    animation.use_nla = False
    animation.action = action
    hand, held = (rig.pose.bones[name] for name in ('hand_l', 'Held'))
    start, end = action.frame_range
    path = held.path_from_id('location')
    curves = [action.fcurves.find(path, index=i) for i in range(3)]
    frames = sorted({key.co.x for curve in curves for key in curve.keyframe_points})
    offsets = []
    for frame in frames:
        bpy.context.scene.frame_set(int(frame), subframe=frame-int(frame))
        phase = (frame-start)/(end-start)
        weight = min(1, (1-phase)/.65) if stopping else 1
        local_to_rig = held.matrix.to_3x3() @ held.matrix_basis.to_3x3().inverted()
        offset = local_to_rig.inverted() @ hand.matrix.to_3x3() @ Vector((.019, .068, .015))
        offsets.append(offset*weight)
    for i, curve in enumerate(curves):
        replace_curve(action, path, i, [(frame, curve.evaluate(frame)+offset[i])
                      for frame, offset in zip(frames, offsets)], 'Held')
    animation.action = None
    animation.use_nla = True


def fix_other_hands(actor, rig, donor):
    current, previous = tracks(rig), tracks(donor)
    turns = {side: list(finger_turns(rig, side)) for side in 'lr'}
    grip = ((0, 'Grip'), (1, 'Grip'))
    open_hand = ((0, 'Open'), (1, 'Open'))
    relaxed = ((0, 'Relaxed'), (1, 'Relaxed'))
    if actor == 'hwigyeom':
        clips = ('Draw', 'WaveDraw', 'RushDraw', 'Recover', 'RecoverLeft',
                 'WaveRecover', 'RushRecover')
        for name in clips:
            action = current[name]
            reuse_arms(action, previous[name], props=('Sword', 'SwordPalm', 'SheathPalm'))
            if name.endswith('Draw'):
                left = ((0, 'Relaxed'), (.28, 'Grip'), (.71, 'Grip'), (1, 'Relaxed'))
                right = ((0, 'Relaxed'), (.23, 'Grip'), (1, 'Grip'))
            else:
                left = ((0, 'Relaxed'), (.38, 'Relaxed'), (.63, 'Grip'),
                        (.88, 'Grip'), (1, 'Relaxed'))
                right = ((0, 'Grip'), (.77, 'Grip'), (1, 'Relaxed'))
            set_hand(action, turns['l'], left)
            set_hand(action, turns['r'], right)
    elif actor == 'damheo':
        for name in current:
            if name == 'Run' or name.startswith('RunStop'):
                reuse_arms(current[name], previous[name], sides='l', props=('Held',))
                align_staff_carry(rig, current[name], stopping=name != 'Run')
                set_hand(current[name], turns['l'], grip)
        for name in ('GourdDraw', 'GourdThrow', 'PlantDraw', 'Plant'):
            action = current[name]
            reuse_arms(action, previous[name], sides='r', props=('Gourd', 'Totem'))
            release = ((0, 'Grip'), (.49, 'Grip'), (.65, 'Open'), (1, 'Relaxed'))
            set_hand(action, turns['r'], release if name == 'GourdThrow' else grip)
    elif actor == 'sodan':
        air = ('JumpStart', 'AirLoop', 'Fall', 'LandSoft', 'LandHard')
        for name in ('SummonDraw', 'Summon', 'RestEnter', 'RestIdle', 'RestExit', *air):
            action = current[name]
            reuse_arms(action, previous[name], props=('Held',))
            set_hand(action, turns['l'], grip)
            set_hand(action, turns['r'], open_hand if name in ('SummonDraw', 'Summon', *air) else relaxed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('donor', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--actor', choices=('seolo', 'hwigyeom', 'damheo', 'sodan'), default='seolo')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    rig = next(obj for obj in bpy.context.scene.objects if obj.type == 'ARMATURE')
    donor_names = (rig.name, 'Hands') if args.actor == 'seolo' else (rig.name,)
    with bpy.data.libraries.load(str(args.donor.resolve())) as (src, dest):
        dest.objects = [name for name in src.objects if name in donor_names]
    donor = next(obj for obj in dest.objects if obj.type == 'ARMATURE')
    if args.actor == 'seolo':
        seolo_hands(rig, donor, next(obj for obj in dest.objects if obj.type == 'MESH'))
    else:
        fix_other_hands(args.actor, rig, donor)
    bpy.data.objects.remove(donor, do_unlink=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()), compress=True)


if __name__ == '__main__':
    main()

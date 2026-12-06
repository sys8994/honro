"""Fit CC0 source body motion and author Hwigyeom's hwando contacts in metres."""

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

from hwigyeom_equipment import (
    BLADE_HEEL, BLADE_TIP, DRAW_SHEATH, STOW, add_bones, costume_details, frame,
    prepare_body, weapon_meshes,
)
from retarget_seolo import (
    ActionSampler, Skeleton, TORSO, UAL1_MAP, UAL2_MAP, bake_action,
    blended_pose, motion_matrix, ramp, source_adapter, turn_clip,
)

Z = Vector((0, 0, 1))
X = Vector((1, 0, 0))
FORWARD = Vector((0, -1, 0))
IDENTITY = Matrix.Identity(4)
NEUTRAL = Quaternion()
ARM = ('clavicle', 'upperarm', 'lowerarm', 'hand')


def sword_curve(phase, rows):
    for (a, start), (b, end) in zip(rows, rows[1:]):
        if phase <= b:
            weight = ramp(phase, a, b)
            return motion_matrix(start.to_quaternion().slerp(end.to_quaternion(), weight),
                                 start.translation.lerp(end.translation, weight))
    return rows[-1][1].copy()


def solve_arm(rig, pose, side, wrist_pose):
    joints = rig.worlds(pose)
    arm, elbow, hand = (f'{name}_{side}' for name in ('upperarm', 'lowerarm', 'hand'))
    shoulder = joints[arm].translation
    wrist = wrist_pose.translation
    upper = (rig.rest[elbow].translation - rig.rest[arm].translation).length
    lower = (rig.rest[hand].translation - rig.rest[elbow].translation).length
    axis = (wrist - shoulder).normalized()
    distance = min(upper + lower - .008, max(abs(upper - lower) + .008, (wrist - shoulder).length))
    along = (upper**2 - lower**2 + distance**2) / (2 * distance)
    sign = 1 if side == 'l' else -1
    preferred = Vector((sign * .72, .10, -.70))
    pole = (preferred - axis * preferred.dot(axis)).normalized()
    elbow_at = shoulder + axis * along + pole * math.sqrt(max(0, upper**2 - along**2))
    for name, child, goal in [(arm, elbow, elbow_at), (elbow, hand, shoulder + axis * distance)]:
        joints = rig.worlds(pose)
        parent = joints[name]
        delta = (joints[child].translation - parent.translation).rotation_difference(goal - parent.translation)
        rig.world_rotate(pose, name, delta @ parent.to_quaternion())
    rig.world_rotate(pose, hand, wrist_pose.to_quaternion())


def carry(rig, pose, sword, grip_offset, weight=1):
    if weight:
        original = rig.worlds(pose)['hand_r']
        fitted = sword @ grip_offset.inverted()
        wrist = motion_matrix(original.to_quaternion().slerp(fitted.to_quaternion(), weight),
                              original.translation.lerp(fitted.translation, weight))
        solve_arm(rig, pose, 'r', wrist)
        if weight == 1:
            sword = rig.worlds(pose)['hand_r'] @ grip_offset
    rig.world_put(pose, 'Sword', sword)
    return pose


def retarget(rig, source, sample, neutral, strength, lift, feet='source', turn=0, tilt=0):
    pose = {name: value.copy() for name, value in rig.idle.items()}
    for name in TORSO + tuple(f'{part}_{side}' for side in ('l', 'r') for part in ARM):
        axes = rig.rest_q[name].inverted() @ source.rest_q[name]
        delta = neutral[name][1].to_quaternion().inverted() @ sample[name][1].to_quaternion()
        influence = strength if name in TORSO else strength * .38
        target = rig.idle[name]
        pose[name] = motion_matrix(target.to_quaternion() @ NEUTRAL.slerp(axes @ delta @ axes.inverted(), influence),
                                   target.translation)
    pelvis = rig.worlds(pose)['pelvis']
    source_drop = sample['pelvis'][0].translation.z - neutral['pelvis'][0].translation.z
    shape_lift = source_drop * strength * (.48 if feet == 'source' else .22)
    pelvis.translation = rig.idle_world['pelvis'].translation + Z * (lift + shape_lift)
    pelvis_q = Quaternion(Z, turn) @ Quaternion(X, tilt) @ pelvis.to_quaternion()
    rig.world_put(pose, 'pelvis', motion_matrix(pelvis_q, pelvis.translation))
    targets = []
    for side in ('l', 'r'):
        name = f'foot_{side}'
        foot = rig.idle_world[name]
        src = sample[name][0].translation - neutral[name][0].translation
        if feet == 'source':
            ankle = foot.translation + Vector((src.x * .57, src.y * .85, src.z * .72))
            orientation = foot.to_quaternion().slerp(rig.foot_q(sample, source, side), .66)
        else:
            sign = 1 if side == 'l' else -1
            if feet == 'rush':
                ankle = foot.translation + Vector((sign * .016, -.37 if side == 'l' else .49, .18 if side == 'l' else .045))
                orientation = Quaternion(X, -.19 if side == 'l' else .36) @ foot.to_quaternion()
            else:
                spread, offset = {
                    'draw':(.148,.101), 'slash':(.063,.155), 'wave':(.104,-.152),
                    'landing':(.087,.046), 'stance':(.042,.095),
                }[feet]
                ankle = foot.translation + Vector((sign * spread, -sign * offset, 0))
                orientation = Quaternion(Z, turn * .18 + sign * .10) @ foot.to_quaternion()
        ankle.z -= min(0, rig.sole_height(side, ankle, orientation))
        knee = rig.idle_world[f'calf_{side}'].translation + FORWARD * .18
        targets.append((side, ankle, orientation, knee, None))
    return rig.finish(pose, targets)


def characterize(rig, original, ual1, ual2, grip):
    neutral1 = ual1.sample('Idle_Loop', 0)
    neutral2 = ual2.sample('A_TPose', 0)
    mirror = Matrix.Diagonal((-1, 1, 1, 1))
    support_grip = mirror @ grip @ mirror

    def original_pose(clip, phase):
        saved = original[clip][min(len(original[clip])-1, round(phase * (len(original[clip])-1)))]
        pose = {k: saved.get(k, IDENTITY).copy() for k in rig.rest}
        rig.world_put(pose, 'Sword', rig.worlds(pose)['Sheath'])
        return pose

    def fit(clip, phase, strength=.55, lift=0, feet='source', turn=0, tilt=0, pack=ual2):
        neutral = neutral1 if pack is ual1 else neutral2
        return retarget(rig, pack, pack.sample(clip, phase), neutral, strength, lift, feet, turn, tilt)

    def seat(p):
        return fit('Sitting_Idle_Loop', p, .82, -.16, pack=ual1)

    def stowed(pose):
        rig.world_put(pose, 'Sword', rig.worlds(pose)['Sheath'])
        return pose

    def on_hand(pose, sword):
        return carry(rig, pose, sword, grip)

    prepared = frame((.105, -.49, 1.025), (.97, -.17, .10), (0, -1, .1))
    slice_center = frame((-.085, -.54, 1.02), (0, -1, -.035), (-1, 0, 0))
    slice_exit = frame((-.46, -.29, 1.03), (-.88, -.48, -.10), (0, 1, .10))
    wave_high = frame((-.37, -.24, 1.59), (-.16, .29, .94), (0, -1, 0))
    wave_contact = frame((-.26, -.50, 1.28), (.04, -.99, .10), (0, 0, -1))
    wave_exit = frame((-.29, -.42, .98), (.08, -.46, -.88), (0, -1, 0))
    rush_ready = frame((.12, -.48, .93), (.94, -.28, .03), (0, -1, 0))
    rush_exit = frame((-.41, -.49, .94), (-.83, -.55, -.11), (0, 1, 0))
    vertical_recovery = frame((-.29, -.45, 1.12), (0, 0, 1), (0, -1, 0))

    def preparation(p, variant='slash'):
        base = original_pose('Idle', 0)
        target = fit('Sword_Regular_A', .02, .34, -.137, 'draw', -.28, .075)
        if variant == 'rush':
            target = fit('Sword_Dash_RM', .09, .40, -.15, 'draw', -.24, .17)
        pose = blended_pose(base, target, ramp(p, .02, .63))
        rig.world_put(pose, 'Sheath', sword_curve(p, [(0, STOW), (.36, DRAW_SHEATH), (.76, DRAW_SHEATH), (1, STOW)]))
        sheath = rig.worlds(pose)['Sheath']
        if p <= .76:
            extraction = (BLADE_TIP - BLADE_HEEL + .016) * ramp(p, .23, .76)
            blade = sheath @ Matrix.Translation((0, -extraction, 0))
            carry(rig, pose, blade, grip, ramp(p, .0, .23))
            # If the right arm reaches its limit, the supporting hand carries
            # the scabbard with the shaft. Keep the mouth on the same axis.
            blade_at = rig.worlds(pose)['Sword'].translation
            sheath.translation += blade_at - blade.translation
            rig.world_put(pose, 'Sheath', sheath)
        else:
            clear = DRAW_SHEATH @ Matrix.Translation((0, -(BLADE_TIP-BLADE_HEEL+.016), 0))
            ready = {'slash': prepared, 'wave': wave_high, 'rush': rush_ready}[variant]
            on_hand(pose, sword_curve(p, [(.76, clear), (1, ready)]))
        support = ramp(p, .04, .28) * (1 - ramp(p, .71, 1))
        if support:
            hand = rig.worlds(pose)['hand_l']
            target = sheath @ Matrix.Translation((0, .139, 0)) @ support_grip.inverted()
            held = motion_matrix(hand.to_quaternion().slerp(target.to_quaternion(), support),
                                 hand.translation.lerp(target.translation, support))
            solve_arm(rig, pose, 'l', held)
            for name in pose:
                if name.endswith('_l') and name.startswith(('index_', 'middle_', 'ring_', 'pinky_', 'thumb_')):
                    donor = rig.idle[name[:-1] + 'r'].to_quaternion()
                    closed = Quaternion((donor.w, donor.x, -donor.y, -donor.z))
                    pose[name] = motion_matrix(pose[name].to_quaternion().slerp(closed, support),
                                               pose[name].translation)
        return pose

    def horizontal(p, reverse=False):
        if reverse:
            blade = sword_curve(p, [(0, slice_exit), (.42, slice_center), (.76, prepared), (1, prepared)])
        else:
            blade = sword_curve(p, [(0, prepared), (.30, slice_center), (.66, slice_exit), (1, slice_exit)])
        turn = (-.28 + p * .77) * (-1 if reverse else 1)
        pose = fit('Sword_Regular_B' if reverse else 'Sword_Regular_A', p, .52,
                   -.048 - .043 * math.sin(math.pi * p), 'slash', turn, .06)
        return on_hand(pose, blade)

    def spin(p):
        yaw = 2 * math.pi * p
        pose = fit('Sword_Regular_C', p, .42, -.09, 'stance', -.12, .04)
        blade = sword_curve(p, [(0, prepared), (.20, slice_center), (.52, slice_exit),
                                (.82, slice_center), (1, slice_exit)])
        pose = on_hand(pose, blade)
        # The local root remains fixed. The full turn is a pelvis pose.
        hips = rig.worlds(pose)['pelvis']
        center = hips.translation
        rotation = Quaternion(Z, yaw)
        sword = rig.worlds(pose)['Sword']
        rig.world_rotate(pose, 'pelvis', rotation @ hips.to_quaternion())
        rig.world_put(pose, 'Sword', motion_matrix(rotation @ sword.to_quaternion(),
                                                   center + rotation @ (sword.translation - center)))
        return pose

    def wave(p):
        pose = fit('Sword_Regular_B', p, .47, -.052, 'wave', -.32 + .70 * p, -.06 + .23 * p)
        blade = sword_curve(p, [(0, wave_high), (.37, wave_contact), (.71, wave_exit), (1, wave_exit)])
        return on_hand(pose, blade)

    def rush(p):
        pose = fit('Sword_Dash_RM', .16 + .60 * p, .50, -.145,
                   'rush', -.18 + .30 * p, .38)
        blade = sword_curve(p, [(0, rush_ready), (.32, rush_ready),
                                (.62, slice_center), (.88, rush_exit), (1, rush_exit)])
        return on_hand(pose, blade)

    def dive(p):
        pose = fit('NinjaJump_Land', .09 + .43 * p, .65, -.16, 'source', .1, .26)
        blade = sword_curve(p, [(0, rush_ready), (.30, wave_high), (.72, wave_exit), (1, rush_exit)])
        return on_hand(pose, blade)

    def rush_land(p):
        pose = fit('NinjaJump_Land', .05 + .78 * p, .50, -.10 * (1 - p), 'landing', .14, .14)
        return on_hand(pose, sword_curve(p, [(0, rush_exit), (1, vertical_recovery)]))

    def recovery(p, end):
        if p < .24:
            blade = sword_curve(p, [(0, end), (.24, prepared)])
            pose = on_hand(preparation(1, 'slash'), blade)
        else:
            pose = preparation((1 - p) / .76, 'slash')
        return pose

    def launch(p):
        pose = fit('NinjaJump_Start', .21 + .56 * p, .59, -.10 * (1 - p), tilt=.06)
        return stowed(blended_pose(original_pose('Idle', 0), pose, ramp(p, 0, .38)))

    def airborne(p):
        return stowed(fit('NinjaJump_Idle_Loop', p, .57, .02, tilt=.10))

    def fall(p):
        return stowed(fit('Jump_Loop', .45 + .34 * p, .67, .015, tilt=.19, pack=ual1))

    def landing(p, hard):
        pose = fit('NinjaJump_Land', .12 + .78 * p, .58 if hard else .39,
                   (-.12 if hard else -.065) * (1 - p), 'landing', tilt=.13)
        return stowed(blended_pose(pose, original_pose('Idle', 0), ramp(p, .51, 1)))

    def guard(p):
        pose = fit('Sword_Block', .20 + .62 * p, .48, -.09, 'stance', -.14, .04)
        blade = frame((-.12, -.39, 1.06), (.32, -.28, .91), (-1, 0, 0))
        return on_hand(pose, sword_curve(p, [(0, prepared), (.48, blade), (1, blade)]))

    left_turn, right_turn = (turn_clip(rig, sign)[0] for sign in (-1, 1))
    clips = {
        'Idle': (lambda p: original_pose('Idle', p), 48),
        'Walk': (lambda p: original_pose('Walk', p), 18),
        'Start': (lambda p: original_pose('Start', p), 5),
        'TurnLeft': (lambda p: stowed(left_turn(p)), 13),
        'TurnRight': (lambda p: stowed(right_turn(p)), 13),
        'Draw': (preparation, 20),
        'WaveDraw': (lambda p: preparation(p, 'wave'), 20),
        'RushDraw': (lambda p: preparation(p, 'rush'), 20),
        'Slash': (horizontal, 14),
        'BackSlash': (lambda p: horizontal(p, True), 12),
        'Spin': (spin, 25),
        'Wave': (wave, 23),
        'Rush': (rush, 18),
        'Dive': (dive, 19),
        'RushLand': (rush_land, 10),
        'Recover': (lambda p: recovery(p, slice_exit), 24),
        'RecoverLeft': (lambda p: recovery(p, prepared), 24),
        'WaveRecover': (lambda p: recovery(p, wave_exit), 24),
        'RushRecover': (lambda p: recovery(p, vertical_recovery), 24),
        'Guard': (guard, 18),
        'Hurt': (lambda p: original_pose('Hurt', p), 11),
        'Death': (lambda p: original_pose('Death', p), 25),
        'JumpStart': (launch, 11),
        'AirLoop': (airborne, 32),
        'Fall': (fall, 15),
        'LandSoft': (lambda p: landing(p, False), 11),
        'LandHard': (lambda p: landing(p, True), 16),
        'Brace': (lambda p: stowed(fit('Slide_Loop', p, .60, -.095, 'stance', -.14, .14)), 32),
        'Stagger': (lambda p: stowed(fit('Hit_Knockback', p, .67, -.055, tilt=-.13)), 15),
        'Sit': (lambda p: stowed(seat(p)), 48),
    }
    for name in original:
        if name.startswith('Stop'):
            clips[name] = (lambda p, clip=name: original_pose(clip, p), 6)
    return clips


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('baseline', 'ual1', 'ual2', 'card', 'output'):
        parser.add_argument(f'--{name}', type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    card = json.loads(args.card.read_text())
    for key, path in [('baselineGLB', args.baseline), ('ual1', args.ual1), ('ual2', args.ual2)]:
        with path.open('rb') as handle:
            digest = hashlib.file_digest(handle, 'sha256').hexdigest()
        if digest != card['references'][key]['sha256']:
            raise ValueError(f'Unexpected {key} input: {digest}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 24
    bpy.ops.import_scene.gltf(filepath=str(args.baseline))
    rig, = (o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
    body, = (o for o in bpy.context.scene.objects if o.type == 'MESH' and o.vertex_groups)
    original = ActionSampler(rig)
    idle = original.sample('Idle', 0)
    grip = idle['hand_r'][0].inverted() @ idle['Held'][0]
    preserved = {}
    for clip in original.tracks:
        if clip.startswith('Stop') or clip in ('Idle', 'Walk', 'Start', 'Hurt', 'Death'):
            span = round(original.tracks[clip].action.frame_range[1])
            preserved[clip] = [{k: value[1] for k, value in original.sample(clip, i / span).items()}
                               for i in range(span + 1)]
    rig.animation_data_clear()
    rig.animation_data_create()
    prepare_body(body)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    add_bones(rig)
    idle.pop('Held')
    for name in rig.data.bones.keys():
        if name not in idle:
            idle[name] = (rig.data.bones[name].matrix_local.copy(), IDENTITY.copy())
    model = Skeleton(rig, idle, equipment=())
    materials = tuple(body.data.materials)
    weapon_meshes(rig, materials)
    costume_details(rig, materials)
    source1, objects1, actions1 = source_adapter(args.ual1, UAL1_MAP)
    source2, objects2, actions2 = source_adapter(args.ual2, UAL2_MAP)
    chosen = characterize(model, preserved, source1, source2, grip)
    for name, (apply, frames) in chosen.items():
        print('Bake', name, flush=True)
        bake_action(model, name, apply, frames, scale_bones=())
    for obj in objects1 | objects2:
        bpy.data.objects.remove(obj, do_unlink=True)
    for action in list(bpy.data.actions):
        if action.name not in chosen:
            bpy.data.actions.remove(action)
    rig.animation_data.action = bpy.data.actions['Idle']
    rig.animation_data.use_nla = False
    bpy.context.scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version = 0
    args.output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output), compress=True)


if __name__ == '__main__':
    main()

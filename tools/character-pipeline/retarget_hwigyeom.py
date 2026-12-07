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
    BLADE_HEEL, BLADE_TIP, DRAW_SHEATH, SHEATH_HOLD, STOW, add_bones, costume_details, frame,
    prepare_body, weapon_meshes,
)
from retarget_seolo import (
    ActionSampler, Skeleton, TORSO, UAL1_MAP, UAL2_MAP, bake_action,
    blended_pose, motion_matrix, ramp, source_adapter, turn_clip,
)

Z = Vector((0, 0, 1))
X = Vector((1, 0, 0))
MIRROR = Matrix.Diagonal((-1, 1, 1, 1))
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


def solve_arm(rig, pose, side, wrist_pose, pole_hint=None):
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
    # Keep the elbow out from the ribs. A steep down/out pole can line up
    # with the wrist on the draw path and reverse the elbow between keys.
    preferred = pole_hint if pole_hint is not None else Vector((sign, .22, -.17))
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
            if isinstance(feet, dict):
                x,y,z,pitch=feet[side]
            else:
                spread,offset={
                    'draw':(.148,.101), 'slash':(.080,.155), 'wave':(.104,-.152),
                    'landing':(.087,.046), 'stance':(.042,.095),
                }[feet]
                x,y,z,pitch=sign*spread,-sign*offset,0,0
            ankle = foot.translation + Vector((x,y,z))
            orientation = Quaternion(Z, turn * .18 + sign * .10) @ Quaternion(X,pitch) @ foot.to_quaternion()
        ankle.z -= min(0, rig.sole_height(side, ankle, orientation))
        knee = rig.idle_world[f'calf_{side}'].translation + FORWARD * .18
        targets.append((side, ankle, orientation, knee, None))
    return rig.finish(pose, targets)


def characterize(rig, original, ual1, ual2, grip):
    neutral1 = ual1.sample('Idle_Loop', 0)
    neutral2 = ual2.sample('A_TPose', 0)
    support_grip = MIRROR @ grip @ MIRROR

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
    dive_lift = frame((-.46, -.43, 1.30), (-.19, -.94, .29), (0, 0, 1))
    dive_high = frame((-.48, -.35, 1.54), (-.30, .11, .94), (0, -1, 0))

    def preparation(p, variant='slash'):
        base = original_pose('Idle', 0)
        target = fit('Sword_Regular_A', .02, .34, -.137, 'draw', -.28, .075)
        pose = blended_pose(base, target, ramp(p, .02, .63))
        if variant == 'rush':
            drive = fit('Sword_Dash_RM', .09, .40, -.15, 'draw', -.24, .17)
            pose = blended_pose(pose, drive, ramp(p, .75, 1))
        rig.world_put(pose, 'Sheath', sword_curve(p, [(0, STOW), (.36, DRAW_SHEATH), (.75, DRAW_SHEATH), (1, STOW)]))
        sheath = rig.worlds(pose)['Sheath']
        if p <= .75:
            extraction = (BLADE_TIP - BLADE_HEEL + .016) * ramp(p, .23, .75)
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
            keys=[(.75, clear)]
            if variant=='wave':
                keys.append((.86,frame((-.31,-.51,1.32),(.50,-.49,.71),(0,0,1))))
            on_hand(pose, sword_curve(p, [*keys, (1, ready)]))
        support = ramp(p, .04, .28) * (1 - ramp(p, .71, 1))
        if support:
            hand = rig.worlds(pose)['hand_l']
            target = sheath @ SHEATH_HOLD @ support_grip.inverted()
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

    def feet_at(p, keys):
        for (a, first), (b, last) in zip(keys,keys[1:]):
            if p<=b:
                t=ramp(p,a,b)
                return {side:tuple(x+(y-x)*t for x,y in zip(source,target))
                        for side,(source,target) in zip(('l','r'),zip(first,last))}
        return dict(zip(('l','r'),keys[-1][1]))

    def counterweight(pose, angle, reach=0):
        for name,amount in [('clavicle_l',angle*.22),('upperarm_l',angle),('lowerarm_l',reach)]:
            joint=rig.worlds(pose)[name]
            rig.world_rotate(pose,name,Quaternion(Z,amount) @ joint.to_quaternion())
        return pose

    def horizontal(p, reverse=False):
        if reverse:
            blade = sword_curve(p, [(0, slice_exit), (.42, slice_center), (.76, prepared), (1, prepared)])
        else:
            blade = sword_curve(p, [(0, prepared), (.30, slice_center), (.66, slice_exit), (1, slice_exit)])
        turn = (-.28 + p * .77) * (-1 if reverse else 1)
        stance=feet_at(p,[(0,((.08,-.15,0,0),(-.08,.15,0,0))),
            (1,((.11,-.19,0,0),(-.08,.16,0,.10)))])
        pose = fit('Sword_Regular_B' if reverse else 'Sword_Regular_A', p, .52,
                   -.048 - .064 * math.sin(math.pi * p), stance, turn, .06)
        pose=counterweight(pose,(-1 if reverse else 1)*.41*math.sin(math.pi*p),-.12)
        previous=horizontal(1) if reverse else preparation(1)
        return on_hand(blended_pose(previous,pose,ramp(p,0,.25)), blade)

    def spin(p):
        yaw = 2 * math.pi * p
        pose = fit('Sword_Regular_C', p, .42, -.09, 'stance', -.12, .04)
        blade = sword_curve(p, [(0, prepared), (.20, slice_center), (.52, slice_exit),
                                (.82, slice_center), (1, slice_exit)])
        pose = on_hand(pose, blade)
        # The local root remains fixed. The full turn is a pelvis pose.
        hips = rig.worlds(pose)['pelvis']
        rotation = Quaternion(Z, yaw)
        rig.world_rotate(pose, 'pelvis', rotation @ hips.to_quaternion())
        return blended_pose(pose,horizontal(1),ramp(p,.85,1))

    def wave(p):
        load=math.sin(math.pi*ramp(p,.06,.85))
        pose = fit('Sword_Regular_B', p, .43, -.03-.10*load, 'wave', -.32 + .62 * p, -.06 + .18*load)
        pose=counterweight(pose,-.32*load,.20*load)
        blade = sword_curve(p, [(0, wave_high), (.37, wave_contact), (.74, wave_exit), (1, wave_exit)])
        return on_hand(blended_pose(preparation(1,'wave'),pose,ramp(p,0,.25)), blade)

    def rush(p):
        stance=feet_at(p,[(0,((.15,-.10,0,0),(-.15,.10,0,0))),
            (.28,((.045,-.14,.22,-.12),(-.035,.26,.13,.32))),
            (.62,((.07,-.38,.12,-.10),(-.05,.42,.085,.25))),
            (1,((.075,-.21,.04,0),(-.06,.21,.055,.08)))])
        pose=fit('Sword_Dash_RM',.16+.60*p,.42,-.115-.09*math.sin(math.pi*p),
                 stance,-.19+.33*p,.14+.25*math.sin(math.pi*p))
        pose=counterweight(pose,-.40*ramp(p,.18,.66),.15)
        blade=sword_curve(p,[(0,rush_ready),(.18,rush_ready),(.62,slice_center),(.84,rush_exit),(1,rush_exit)])
        return on_hand(blended_pose(preparation(1,'rush'),pose,ramp(p,0,.19)),blade)

    def dive(p):
        stance=feet_at(p,[(0,((.15,-.10,0,0),(-.15,.10,0,0))),
            (.30,((.008,-.30,.37,-.20),(-.043,.21,.26,.51))),
            (.61,((.07,-.25,.095,-.23),(-.08,.20,.145,.29))),
            (.78,((.12,-.26,0,0),(-.12,.20,0,0))),
            (1,((.12,-.22,0,0),(-.12,.18,0,0)))])
        impact=math.sin(math.pi*ramp(p,.37,1))
        air=ramp(p,.07,.31)*(1-ramp(p,.36,.70))
        pose=fit('NinjaJump_Land',.09+.69*p,.32,-.04-.12*air-.15*impact,stance,.1,.13+.30*impact)
        blade=sword_curve(p,[(0,rush_ready),(.15,dive_lift),(.29,dive_high),(.72,wave_exit),(1,rush_exit)])
        pose=blended_pose(rush(0),pose,ramp(p,0,.16))
        return on_hand(blended_pose(pose,rush(1),ramp(p,.83,1)),blade)

    def rush_land(p):
        load=math.sin(math.pi*ramp(p,0,.8))
        pose=fit('NinjaJump_Land',.05+.78*p,.32,-.04-.14*load,'landing',.14,.075+.14*load)
        pose=blended_pose(rush(1),pose,ramp(p,0,.26))
        return on_hand(pose,rush_exit)

    def recovery(p, end, start):
        if p < .31:
            blade=sword_curve(p,[(0,end),(.31,prepared)])
            pose=blended_pose(start(),preparation(1),ramp(p,0,.31))
            return on_hand(pose,blade)
        # Put the instant the tip enters the mouth on an actual GLB key.
        draw_phase=1-.25*(p-.31)/.19 if p<.50 else (1-p)*1.50
        return preparation(draw_phase,'slash')

    def flight_legs(tuck):
        return {'l':(.025,-.075-.26*tuck,.022+.34*tuck,-.33*tuck),
                'r':(-.045,.085+.12*tuck,.018+.24*tuck,.49*tuck)}

    def airborne(p):
        wave=.5-.5*math.cos(2*math.pi*p)
        tuck=.78+.17*wave
        pose=fit('NinjaJump_Idle_Loop',p,.34,-.10-.04*wave,flight_legs(tuck),tilt=.18+.07*wave)
        return stowed(counterweight(pose,-.26,-.19))

    def launch(p):
        push=ramp(p,.11,.39)
        load=ramp(p,0,.10)*(1-push)
        feet={'l':(.028,-.07,.09*push,-.20*push),'r':(-.04,.10,.025*push,.39*push)}
        base=fit('NinjaJump_Start',.18+.36*p,.24,-.15*load+.018*push,feet,tilt=.18*load)
        base=blended_pose(original_pose('Idle',0),base,ramp(p,0,.12))
        return stowed(blended_pose(base,airborne(0),ramp(p,.30,.85)))

    def fall(p):
        feet=feet_at(p,[(0,((.025,-.28,.28,-.25),(-.045,.18,.21,.38))),
                        (1,((.087,-.055,0,0),(-.087,.055,0,0)))])
        pose=fit('Jump_Loop',.50+.31*p,.28,-.015,feet,tilt=.08,pack=ual1)
        return stowed(blended_pose(airborne(0),pose,ramp(p,0,.60)))

    def landing(p, hard):
        load=ramp(p,0,.23)*(1-ramp(p,.37,1))
        pose=fit('NinjaJump_Land',.12+.78*p,.34 if hard else .22,
                 (-.22 if hard else -.11)*load,'landing',tilt=.06+(.22 if hard else .14)*load)
        pose=blended_pose(fall(1),pose,ramp(p,0,.18))
        return stowed(blended_pose(pose,original_pose('Idle',0),ramp(p,.68,1)))

    def brace(p):
        wave=.5-.5*math.cos(2*math.pi*p)
        stance={'l':(.075,-.13,0,.02*wave),'r':(-.060,.11,0,.07*wave)}
        pose=fit('Slide_Loop',p,.28,-.075-.035*wave,stance,-.16,.12+.06*wave)
        return stowed(counterweight(pose,.17*wave))

    def stagger(p):
        load=ramp(p,0,.22)*(1-ramp(p,.43,.93))
        stance=feet_at(p,[(0,((.03,-.04,0,0),(-.03,.04,0,0))),
             (.30,((.07,-.12,0,0),(-.085,.22,.085,.19))),
             (.58,((.07,-.12,0,0),(-.085,.25,0,0))),
             (1,((.02,-.03,0,0),(-.04,.10,0,0)))])
        # The stock knockback is an airborne fall. Transfer the reaction into
        # the grounded rear step while HPX controls actual recoil.
        pose=fit('Hit_Knockback',.08+.26*p,.14,-.07-.10*load,stance,-.16*load,-.24*load)
        pose=counterweight(pose,.30*load,-.20*load)
        return stowed(blended_pose(original_pose('Idle',0),pose,ramp(p,0,.23)))

    def death(p):
        pose=original_pose('Death',p)
        settle=ramp(p,.53,.98)
        if not settle:
            return pose
        joints=rig.worlds(pose)
        body=joints['pelvis'].translation
        along=joints['head'].translation-body
        along.z=0
        along.normalize()
        hips=joints['pelvis']
        hips.translation.z-=.075*settle
        rig.world_put(pose,'pelvis',hips)
        for side in ('l','r'):
            joints=rig.worlds(pose)
            ankle=joints[f'foot_{side}']
            target=ankle.translation
            target.z+=(.10-target.z)*settle
            target-=along*(.06 if side=='l' else .16)*settle
            knee=joints[f'calf_{side}'].translation + Z*.10
            rig.solve_leg(pose,side,target,ankle.to_quaternion(),knee)
            joints=rig.worlds(pose)
            hand=joints[f'hand_{side}']
            target=hand.translation
            target.z+=(.105-target.z)*settle
            solve_arm(rig,pose,side,motion_matrix(hand.to_quaternion(),target))
        sheath=rig.worlds(pose)['Sheath']
        anchor=sheath.translation
        anchor.z+=(max(.13,anchor.z)-anchor.z)*settle
        lateral=anchor-body
        lateral.z=0
        direction=-along+.35*lateral.normalized()
        rest=frame(anchor,direction,(0,0,1))
        rig.world_put(pose,'Sheath',sword_curve(settle,[(0,sheath),(1,rest)]))
        return stowed(pose)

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
        'Recover': (lambda p: recovery(p,slice_exit,lambda: horizontal(1)), 24),
        'RecoverLeft': (lambda p: recovery(p,prepared,lambda: horizontal(1,True)), 24),
        'WaveRecover': (lambda p: recovery(p,wave_exit,lambda: wave(1)), 24),
        'RushRecover': (lambda p: recovery(p,rush_exit,lambda: rush_land(1)), 24),
        'Guard': (guard, 18),
        'Hurt': (lambda p: original_pose('Hurt', p), 11),
        'Death': (death, 25),
        'JumpStart': (launch, 11),
        'AirLoop': (airborne, 32),
        'Fall': (fall, 15),
        'LandSoft': (lambda p: landing(p, False), 11),
        'LandHard': (lambda p: landing(p, True), 16),
        'Brace': (brace, 32),
        'Stagger': (stagger, 15),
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
    add_bones(rig, grip, MIRROR @ grip @ MIRROR)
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

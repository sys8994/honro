"""Transfer KayKit Free 1.1 Bow actions to Seolo's current deform rig.

blender -b --python-exit-code 1 -P tools/character-pipeline/retarget_seolo_bow.py -- \
    --input seolo.blend --source Rig_Medium_CombatRanged.glb --output seolo-motion.blend
"""

import argparse
import hashlib
from math import pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from archery_actions import BOW_SHELF, FORWARD, LEFT_GRIP, RIGHT_TAB, place_joint
from p1_shape_seolo import bake_follow
from retarget_seolo import Skeleton, bake_action, blended_pose, motion_matrix, ramp
from rig_sampling import ActionSampler


SOURCE_HASH = "7fef1fc0e7b0feafd34b8e12d23f514c8c1f9d068047a691b854b56f1774dff5"
SOURCE_MAP = {"pelvis": "hips", "spine_02": "spine", "spine_03": "chest", "head": "head"}
for side in ("l", "r"):
    SOURCE_MAP.update({f"{joint}_{side}": f"{source}.{side}" for joint, source in (
        ("upperarm", "upperarm"), ("lowerarm", "lowerarm"), ("hand", "wrist"),
        ("thigh", "upperleg"), ("calf", "lowerleg"), ("foot", "foot"), ("ball", "toes"),
    )})

DRAW = "Ranged_Bow_Draw"
HOLD = "Ranged_Bow_Aiming_Idle"
RELEASE = "Ranged_Bow_Release"
# The source has moving shoulders and a follow-through step. The game joins
# Release and Recover at this source sample without delaying the shot event.
RELEASE_JOIN = .31
GAME_CLIPS = {"Draw": 14, "Hold": 12, "Release": 8, "Recover": 10, "Cancel": 24}
QUIVER_MOUTH = Vector((-.186, .155, 1.446))
QUIVER_LOWER = Vector((.118, .172, .911))
STOW_START = .53
ARROW_LENGTH = .696


def curl_towards(root, child, target, amount, limit):
    current = (child.head if child is not None else root.tail) - root.head
    desired = target - root.head
    if desired.length < .0001:
        return
    difference = current.rotation_difference(desired)
    tilt = Quaternion().slerp(difference, amount * min(1, limit / max(.001, difference.angle)))
    root.matrix = motion_matrix(tilt @ root.matrix.to_quaternion(), root.head)
    bpy.context.view_layer.update()


def fit_fingers(bones, grip, bow_axis, blend, release):
    """Fit the knuckles around the handle and close the draw-side tab."""
    for finger in ("index", "middle", "ring", "pinky"):
        first, second, third = (bones[f"{finger}_{n:02d}_l"] for n in (1, 2, 3))
        on_handle = grip + bow_axis * (first.head - grip).dot(bow_axis)
        outside = first.head - on_handle
        tangent = outside.cross(bow_axis).normalized()
        if tangent.dot(second.head - first.head) < 0:
            tangent.negate()
        # The proximal link wraps outside the handle before the second
        # joint closes towards the opposite side of the grip.
        curl_towards(first, second, on_handle + tangent * .025, blend, .72)
        inside = on_handle - outside.normalized() * .019
        curl_towards(second, third, inside + tangent * .010, blend, .96)
        curl_towards(third, None, inside - tangent * .009, blend, .75)
    thumb, tip = (bones[f"thumb_{n:02d}_l"] for n in (2, 3))
    curl_towards(thumb, tip, grip + bow_axis * .014, blend, .48)

    right = bones["hand_r"]
    amount = blend * (1 - .66 * release)
    for finger in ("middle", "ring", "pinky"):
        first, second, third = (bones[f"{finger}_{n:02d}_r"] for n in (1, 2, 3))
        local = right.matrix.inverted() @ first.head
        fold = right.matrix @ Vector((local.x * .83, local.y - .024, .025))
        curl_towards(first, second, fold, amount * .70, .69)
        curl_towards(second, third, fold, amount, 1.10)
    thumb, tip = (bones[f"thumb_{n:02d}_r"] for n in (2, 3))
    tab = bones["index_02_r"].matrix @ Vector(RIGHT_TAB)
    curl_towards(thumb, tip, tab, amount, .65)


class ArcheryTransfer:
    def __init__(self, model, source, old_hold):
        self.model = model
        self.source = source
        self.bones = model.rig.pose.bones
        self.hold_quaternion = {name: old_hold[name][0].to_quaternion() for name in ("hand_l", "hand_r", "Bow")}
        palm = old_hold["hand_l"][0]
        bow_up = self.hold_quaternion["Bow"] @ model.rest_q["Bow"].inverted() @ Vector((0, 0, 1))
        former_axis = palm.to_quaternion().inverted() @ bow_up
        knuckles = old_hold["index_01_l"][0].translation - old_hold["pinky_01_l"][0].translation
        handle = palm.to_quaternion().inverted() @ knuckles.normalized()
        # Set the handle across the metacarpals. A nearly lengthwise handle
        # leaves the smallest fingers unable to close around the riser.
        self.hold_quaternion["hand_l"] = palm.to_quaternion() @ handle.rotation_difference(former_axis)
        self.fingers = {name: matrix for name, (_, matrix) in old_hold.items()
                        if name.startswith(("index_", "middle_", "ring_", "pinky_", "thumb_"))}
        self.source_hold = source.sample(HOLD, 0)
        self.pose_idle = source.sample(DRAW, 0)
        self.body_scale = sum(model.lengths["l"]) / sum(
            (source.rest[child].translation - source.rest[parent].translation).length
            for parent, child in (("thigh_l", "calf_l"), ("calf_l", "foot_l"))
        )
        # Center the reference stance on the game collision footprint. Use the
        # performer’s own step deltas, scaled to a stance matching this rig.
        level = self.source_hold
        self.stance_center = (level["foot_l"][0].translation + level["foot_r"][0].translation) * .5
        self.segment_alignment = {}
        for side in ("l", "r"):
            for joint, child in (("upperarm", "lowerarm"), ("lowerarm", "hand")):
                start, end = f"{joint}_{side}", f"{child}_{side}"
                target_rest = model.rest[end].translation - model.rest[start].translation
                source_rest = source.rest[end].translation - source.rest[start].translation
                self.segment_alignment[start] = target_rest.rotation_difference(source_rest)

    def direction(self, name, sample):
        target = self.model.rest_q[name]
        align = self.segment_alignment.get(name, Quaternion())
        return sample[name][0].to_quaternion() @ self.source.rest_q[name].inverted() @ align @ target

    def body(self, sample, blend, step):
        model = self.model
        pose = {name: matrix.copy() for name, matrix in model.idle.items()}
        original = model.idle_world["pelvis"].translation
        source_hips = sample["pelvis"][0].translation
        delta = source_hips - self.pose_idle["pelvis"][0].translation
        loc = original + Vector((delta.x, delta.y - .095, delta.z)) * self.body_scale
        model.world_put(pose, "pelvis", motion_matrix(self.direction("pelvis", sample), loc))
        for name in ("spine_02", "spine_03", "head", "upperarm_l", "lowerarm_l", "upperarm_r", "lowerarm_r"):
            model.world_rotate(pose, name, self.direction(name, sample))
        for name, fitted in self.fingers.items():
            pose[name] = fitted
        pose = blended_pose(model.idle, pose, blend)
        goals = []
        for side in ("l", "r"):
            foot, toe, knee = (f"{name}_{side}" for name in ("foot", "ball", "calf"))
            rest = model.idle_world[foot]
            planted = sample[foot][0].translation
            local = planted - self.stance_center
            loc = Vector((local.x * 1.12, local.y * 1.22, rest.translation.z))
            raised = max(0.0, planted.z - self.source_hold[foot][0].translation.z)
            desired = self.direction(foot, sample)
            base = rest.to_quaternion()
            relative = desired @ base.inverted()
            _, yaw = relative.to_swing_twist('Z')
            flat = Quaternion((0, 0, 1), yaw) @ base
            swing = ramp(raised, .008, .045)
            q = base.slerp(flat.slerp(desired, swing), blend)
            loc = rest.translation.lerp(loc, blend)
            lift = raised * self.body_scale * blend
            if step and side == "r":
                end = (self.source_hold[foot][0].translation.y - self.stance_center.y) * 1.22
                progress = (loc.y - rest.translation.y) / (end - rest.translation.y)
                lift = max(lift, .045 * sin(pi * min(1, max(0, progress))))
            loc.z += lift - model.sole_height(side, loc, q)
            src_knee = sample[knee][0].translation
            knee_goal = Vector(((src_knee.x - self.stance_center.x) * .95,
                                (src_knee.y - self.stance_center.y) * 1.10, .51))
            boot_toe = q @ base.inverted() @ model.idle_world[toe].to_quaternion()
            toe_q = boot_toe.slerp(self.direction(toe, sample), swing * blend)
            goals.append((side, loc, q, knee_goal, toe_q))
        model.lower_hips_for_reach(pose, goals)
        for goal in goals:
            model.solve_leg(pose, *goal)
        return pose

    def props(self, sample, pose, blend, nocked, released):
        model, bones = self.model, self.bones
        for name, matrix in pose.items():
            bones[name].matrix_basis = matrix
        bpy.context.view_layer.update()
        # Match the source wrists through the source aiming pose, then apply
        # Seolo's own grip and string-tab calibration in the target axes.
        for side in ("l", "r"):
            name = f"hand_{side}"
            wrist = bones[name]
            source_motion = sample[name][0].to_quaternion() @ self.source_hold[name][0].to_quaternion().inverted()
            desired = source_motion @ self.hold_quaternion[name]
            wrist.matrix = motion_matrix(wrist.matrix.to_quaternion().slerp(desired, blend), wrist.head)
        bpy.context.view_layer.update()
        old_bow = model.idle_world["Bow"]
        turn = sample["hand_l"][0].to_quaternion() @ self.source_hold["hand_l"][0].to_quaternion().inverted()
        active_bow = turn @ self.hold_quaternion["Bow"]
        bow_rotation = old_bow.to_quaternion().slerp(active_bow, blend)
        bow_basis = bow_rotation @ model.rest_q["Bow"].inverted()
        grip = bones["hand_l"].matrix @ Vector(LEFT_GRIP)
        pinch = bones["index_02_r"].matrix @ Vector(RIGHT_TAB)
        left = [bones[f"{joint}_l"] for joint in ("upperarm", "lowerarm", "hand")]
        right = [bones[f"{joint}_r"] for joint in ("upperarm", "lowerarm", "hand")]

        if nocked > 0:
            # A level tight draw uses the reference forearm as its pole.
            # Keep the fingers slightly outside the cheek and the grip on
            # the shaft line, limiting correction to the end effector.
            cheek = bones["head"].head + Vector((-.098, -.034, -.027))
            safe_pinch = pinch.lerp(cheek, nocked * .86)
            axis = FORWARD
            wrist_target = right[-1].head + safe_pinch - pinch
            place_joint(*right, wrist_target, right[1].head - right[0].head, right[-1].matrix.to_quaternion())
            pinch = bones["index_02_r"].matrix @ Vector(RIGHT_TAB)
            draw = max(.10, (grip + bow_basis @ Vector(BOW_SHELF) - pinch).dot(axis))
            line_grip = pinch + axis * draw - bow_basis @ Vector(BOW_SHELF)
            wrist_target = left[-1].head + (line_grip - grip) * nocked
            place_joint(*left, wrist_target, left[1].head - left[0].head, left[-1].matrix.to_quaternion())
            grip = left[-1].matrix @ Vector(LEFT_GRIP)
        if released:
            # A small follow-through opens the drawing fingertips. The
            # source already supplies the wrist and elbow recoil.
            for name, closed in self.fingers.items():
                if name.endswith("_r"):
                    matrix = bones[name].matrix_basis
                    bones[name].matrix_basis = motion_matrix(
                        closed.to_quaternion().slerp(model.idle[name].to_quaternion(), released * .34),
                        matrix.translation,
                    )
        fit_fingers(bones, grip, bow_basis @ Vector((0, 0, 1)), blend, released)
        pinch = bones["index_02_r"].matrix @ Vector(RIGHT_TAB)
        bow = motion_matrix(bow_rotation, grip)
        shelf = grip + bow_basis @ Vector(BOW_SHELF)
        loose_string = shelf - FORWARD * .09
        string = loose_string.lerp(pinch, nocked)
        pose = {bone.name: bone.matrix_basis.copy() for bone in bones}
        model.world_put(pose, "Bow", bow)
        model.world_put(pose, "Nock", motion_matrix(model.rest_q["Nock"], string))
        model.world_put(pose, "Arrow", motion_matrix(model.rest_q["Arrow"], string))
        return pose

    def stow(self, pose, phase):
        model, bones = self.model, self.bones
        for name, matrix in pose.items():
            bones[name].matrix_basis = matrix
        bpy.context.view_layer.update()
        pull = bones["index_02_r"].matrix @ Vector(RIGHT_TAB)
        spine = bones["spine_03"].matrix @ model.rest["spine_03"].inverted()
        mouth = spine @ QUIVER_MOUTH
        down = (spine @ QUIVER_LOWER - mouth).normalized()
        # Lift outside the shoulder. Present the arrow to the opening from
        # above instead of sliding it through the back or around the chest.
        outside = spine @ (QUIVER_MOUTH + Vector((-.205, -.105, .075)))
        approach = mouth - down * .30
        inserted = mouth - down * .09
        lift = ramp(phase, STOW_START, .71)
        load = ramp(phase, .69, .85)
        seat = ramp(phase, .84, .929)
        finish = ramp(phase, .933, 1)
        hand = pull.lerp(outside, lift).lerp(approach, load).lerp(inserted, seat).lerp(pull, finish)
        arm, elbow, wrist = (bones[f"{name}_r"] for name in ("upperarm", "lowerarm", "hand"))
        pole = spine.to_quaternion() @ Vector((-.62, .32, -.24))
        carry_axis = (model.worlds(pose)["Bow"].translation - pull).normalized()
        overturn = FORWARD.rotation_difference(down)
        carry = Quaternion().slerp(overturn, ramp(phase, STOW_START, .79))
        direction = carry_axis.lerp(down, ramp(phase, STOW_START, .82)).normalized()
        # Rotating around the palm keeps the grip stable as the arrow goes
        # from a nock pinch to a midway carry, then slides into the quiver.
        hand_rotation = wrist.matrix.to_quaternion()
        hand_rotation = hand_rotation.slerp(carry @ hand_rotation, (1 - finish) * .53)
        contact = wrist.matrix.inverted() @ pull
        goal = hand - hand_rotation @ contact
        place_joint(arm, elbow, wrist, goal, pole, hand_rotation)
        pinch = bones["index_02_r"].matrix @ Vector(RIGHT_TAB)
        held_length = (.38 * ramp(phase, STOW_START, .77)) * (1 - .76 * seat)
        tail = pinch - direction * min(held_length, ARROW_LENGTH)
        turn = FORWARD.rotation_difference(direction) @ model.rest_q["Arrow"]
        pose = {bone.name: bone.matrix_basis.copy() for bone in bones}
        model.world_put(pose, "Arrow", motion_matrix(turn, tail))
        return pose

    def sample(self, clip, phase):
        if clip == "Draw":
            src, p = DRAW, phase
            blend, nocked, released = ramp(phase, 0, .33), ramp(phase, .55, 1), 0
        elif clip == "Hold":
            src, p, blend, nocked, released = HOLD, phase, 1, 1, 0
        elif clip == "Release":
            src, p = RELEASE, phase * RELEASE_JOIN
            blend, nocked, released = 1, 1 - ramp(phase, 0, .23), ramp(phase, 0, .34)
        elif clip == "Recover":
            src, p = RELEASE, RELEASE_JOIN + (1 - RELEASE_JOIN) * phase
            blend, nocked, released = 1 - ramp(phase, .17, 1), 0, 1
        else:
            src, p = DRAW, 1 - min(1, phase / .81)
            blend, nocked, released = ramp(p, 0, .33), ramp(p, .55, 1), 0
        if blend == 0:
            pose = self.model.idle
        else:
            sample = self.source.sample(src, p)
            pose = self.props(sample, self.body(sample, blend, clip in ("Draw", "Cancel")), blend, nocked, released)
        if clip == "Cancel" and STOW_START < phase < 1:
            return self.stow(pose, phase)
        if clip == "Draw" and 0 < phase < .53:
            # Draw the same shaft out of the quiver before the source arm
            # motion establishes the shared charge/launch socket.
            if phase < .145:
                reverse = 1 - .071 * ramp(phase, 0, .145)
            else:
                reverse = .929 - (.929 - STOW_START) * ramp(phase, .145, .53)
            return self.stow(pose, reverse)
        return pose


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if hashlib.sha256(options.source.read_bytes()).hexdigest() != SOURCE_HASH:
        raise ValueError("Expected the verified KayKit Free 1.1 medium ranged asset")
    bpy.ops.wm.open_mainfile(filepath=str(options.input))
    target = next(obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE")
    target.animation_data.use_nla = False
    target_sampler = ActionSampler(target)
    idle = target_sampler.sample("Idle", 0)
    model = Skeleton(target, idle)
    old_hold = target_sampler.sample("Hold", 0)
    saved_objects = set(bpy.data.objects)
    saved_actions = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=str(options.source))
    source_objects = set(bpy.data.objects) - saved_objects
    source_actions = set(bpy.data.actions) - saved_actions
    source, = (obj for obj in source_objects if obj.type == "ARMATURE")
    source.animation_data.use_nla = False
    target.animation_data.action = None
    transfer = ArcheryTransfer(model, ActionSampler(source, SOURCE_MAP), old_hold)
    for clip, frames in GAME_CLIPS.items():
        # Sample both rigs before assigning the output action. Leaving one
        # keyed here would reset the manually evaluated pose when sampling
        # the neighbouring reference skeleton.
        samples = [transfer.sample(clip, i / frames) for i in range(frames + 1)]
        bake_action(model, clip, lambda phase: samples[round(phase * frames)], frames)
    for obj in source_objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    for action in source_actions:
        bpy.data.actions.remove(action)
    bake_follow(target, GAME_CLIPS)
    bpy.context.scene.frame_set(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(options.output))


if __name__ == "__main__":
    main()

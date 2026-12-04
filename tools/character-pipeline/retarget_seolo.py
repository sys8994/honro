"""Bake Seolo's in-place locomotion onto the existing deform rig.

blender -b --python-exit-code 1 -P tools/character-pipeline/retarget_seolo.py -- \
    --input source.blend --output retargeted.blend --ual1 ual1.glb \
    --ual2 ual2.glb --evidence locomotion-evidence.json
"""

import argparse
import hashlib
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector


# Both supplied packs import to meters, Blender Z-up and -Y forward, with
# anatomical left at +X. UAL1 uses Rigify-style names and UAL2 uses UE names.
TORSO = ("pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head")
SIDES = ("l", "r")
SOCKETS = ("Bow", "Arrow", "Nock")
UAL1_MAP = dict(zip(TORSO, (
    "DEF-hips", "DEF-spine.001", "DEF-spine.002", "DEF-spine.003", "DEF-neck", "DEF-head",
)))
UAL1_MAP["Root"] = "root"
for side in SIDES:
    suffix = side.upper()
    for target, source in (
        ("clavicle", "shoulder"), ("upperarm", "upper_arm"), ("lowerarm", "forearm"),
        ("hand", "hand"), ("thigh", "thigh"), ("calf", "shin"), ("foot", "foot"), ("ball", "toe"),
    ):
        UAL1_MAP[f"{target}_{side}"] = f"DEF-{source}.{suffix}"
UAL2_MAP = {bone: {"head": "Head", "Root": "root"}.get(bone, bone) for bone in UAL1_MAP}
AXIS_X = Vector((1, 0, 0))
AXIS_Z = Vector((0, 0, 1))
FORWARD = Vector((0, -1, 0))
IDENTITY = Quaternion()
WORKING_FPS = 24
STOP_COUNT = 12
WALK_SOURCE = "Walk_Formal_Loop"
WALK_FRAMES = 32
WALK_PHASE_JOIN = .125
# End phases can exceed 1 for the right foot's wrapped stance. Within the
# support window the boot rolls from its heel through its midsole to its toe.
WALK_CONTACT = (0.0, .56, .115, .30)
RUN_CONTACT = (.045, .17, .068, .134)
SOURCES = {
    "ual1.glb": "1b7bf67866360665426bb99e4c71bd619f19b408453c24e30f0c3071601eee5c",
    "ual2.glb": "0815dd05531cae9bc313fc9c0ba81330bc72f8e19ec45f73738e74ddc5796a43",
}


def ease(value):
    value = min(1.0, max(0.0, value))
    return value * value * (3.0 - 2.0 * value)


def ramp(value, start, end):
    return ease((value - start) / (end - start))


def window(value, start, peak, end):
    return ramp(value, start, peak) * (1 - ramp(value, peak, end))


def motion_matrix(q, p):
    result = q.to_matrix().to_4x4()
    result.translation = p
    return result


def bind_action(rig, strip):
    animation = rig.animation_data
    animation.action = strip.action
    if getattr(strip, "action_slot", None):
        animation.action_slot = strip.action_slot


def set_frame(time):
    frame = math.floor(time)
    bpy.context.scene.frame_set(frame, subframe=time - frame)


class ActionSampler:
    def __init__(self, rig, mapping=None):
        self.rig = rig
        self.mapping = mapping or {bone.name: bone.name for bone in rig.data.bones}
        self.tracks = {track.name: track.strips[0] for track in rig.animation_data.nla_tracks}
        self.rest = {name: rig.data.bones[source].matrix_local.copy()
                     for name, source in self.mapping.items()}
        self.rest_q = {name: matrix.to_quaternion() for name, matrix in self.rest.items()}

    def sample(self, clip, phase):
        strip = self.tracks[clip]
        bind_action(self.rig, strip)
        start, end = strip.action.frame_range
        set_frame(start + phase * (end - start))
        return {
            name: (self.rig.pose.bones[bone].matrix.copy(),
                   self.rig.pose.bones[bone].matrix_basis.copy())
            for name, bone in self.mapping.items()
        }


class Skeleton:
    def __init__(self, rig, idle):
        self.rig = rig
        self.bones = tuple(rig.data.bones)
        self.rest = {bone.name: bone.matrix_local.copy() for bone in self.bones}
        self.rest_q = {name: matrix.to_quaternion() for name, matrix in self.rest.items()}
        self.parent = {bone.name: bone.parent.name if bone.parent else None for bone in self.bones}
        self.bind = {name: self.rest[parent].inverted() @ self.rest[name] if parent else self.rest[name]
                     for name, parent in self.parent.items()}
        self.idle = {name: value[1].copy() for name, value in idle.items()}
        self.idle_world = {name: value[0].copy() for name, value in idle.items()}
        self.carry = {name: idle["hand_l"][0].inverted() @ idle[name][0] for name in SOCKETS}
        self.lengths = {}
        for s in SIDES:
            chain = (f"thigh_{s}", f"calf_{s}", f"foot_{s}")
            self.lengths[s] = tuple(
                (self.rest[child].translation - self.rest[parent].translation).length
                for parent, child in zip(chain, chain[1:])
            )
        self.undersole, self.markers = find_sole(rig, self.idle_world)

    def worlds(self, pose):
        result = {}
        for name, parent in self.parent.items():
            local = self.bind[name] @ pose[name]
            result[name] = result[parent] @ local if parent else local
        return result

    def world_put(self, pose, name, matrix):
        parent = self.parent[name]
        bound = self.worlds(pose)[parent] @ self.bind[name] if parent else self.bind[name]
        pose[name] = bound.inverted() @ matrix

    def world_rotate(self, pose, name, q):
        current = self.worlds(pose)[name]
        self.world_put(pose, name, motion_matrix(q, current.translation))

    def foot_q(self, sample, source, side):
        name = f"foot_{side}"
        return sample[name][0].to_quaternion() @ source.rest_q[name].inverted() @ self.rest_q[name]

    def sole_height(self, side, ankle, rotation):
        return ankle.z + min((rotation @ point).z for point in self.undersole[side])

    def solve_leg(self, pose, side, ankle, foot_q, knee, toe_q=None):
        thigh, shin, foot, toe = (f"{name}_{side}" for name in ("thigh", "calf", "foot", "ball"))
        joints = self.worlds(pose)
        hip = joints[thigh].translation
        upper, lower = self.lengths[side]
        axis = (ankle - hip).normalized()
        distance = min(upper + lower - .0005, max(abs(upper - lower) + .0005, (ankle - hip).length))
        projected = (upper * upper - lower * lower + distance * distance) / (2 * distance)
        pole = knee - hip - axis * (knee - hip).dot(axis)
        # Very straight source legs can flip the extracted pole through 180°.
        # Bias that undefined plane forward so the knee always bends anteriorly.
        if pole.dot(FORWARD) < .035:
            projected_forward = FORWARD - axis * FORWARD.dot(axis)
            pole += projected_forward * .10
        knee_target = hip + axis * projected + pole.normalized() * math.sqrt(max(0.0, upper * upper - projected * projected))
        for name, child, goal in ((thigh, shin, knee_target), (shin, foot, hip + axis * distance)):
            joints = self.worlds(pose)
            current = joints[name]
            segment = joints[child].translation - current.translation
            aim = segment.rotation_difference(goal - current.translation)
            self.world_put(pose, name, motion_matrix(aim @ current.to_quaternion(), current.translation))
        self.world_rotate(pose, foot, foot_q)
        if toe_q is not None:
            self.world_rotate(pose, toe, toe_q)

    def lower_hips_for_reach(self, pose, targets):
        joints = self.worlds(pose)
        drop = 0.0
        for side, ankle, _, _, _ in targets:
            hip = joints[f"thigh_{side}"].translation
            delta = hip - ankle
            safe_length = sum(self.lengths[side]) - .006
            reach_z = math.sqrt(max(0.001, safe_length * safe_length - delta.x**2 - delta.y**2))
            drop = max(drop, delta.z - reach_z)
        if drop > 0:
            pelvis = joints["pelvis"]
            pelvis.translation -= AXIS_Z * drop
            self.world_put(pose, "pelvis", pelvis)

    def finish(self, pose, targets):
        self.lower_hips_for_reach(pose, targets)
        for side, ankle, q, knee, toe_q in targets:
            self.solve_leg(pose, side, ankle, q, knee, toe_q)
        joints = self.worlds(pose)
        for name, offset in self.carry.items():
            self.world_put(pose, name, joints["hand_l"] @ offset)
        return pose


def find_sole(rig, idle):
    """Sample the sole from the actual weighted mesh at Seolo's authored idle."""
    vertices = {s: [] for s in SIDES}
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or not any(mod.type == "ARMATURE" and mod.object == rig for mod in obj.modifiers):
            continue
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        if len(mesh.vertices) != len(obj.data.vertices):
            evaluated.to_mesh_clear()
            raise ValueError(f"{obj.name}: bake topology modifiers before calculating sole markers")
        to_rig = rig.matrix_world.inverted() @ obj.matrix_world
        for side in SIDES:
            group = obj.vertex_groups.get(f"foot_{side}")
            if group is None:
                continue
            for vertex in obj.data.vertices:
                if any(g.group == group.index and g.weight > .65 for g in vertex.groups):
                    vertices[side].append(to_rig @ mesh.vertices[vertex.index].co)
        evaluated.to_mesh_clear()

    underside = {}
    markers = {}
    for side, points in vertices.items():
        if not points:
            raise ValueError(f"No skinned boot vertices on anatomical {side}")
        floor = min(point.z for point in points)
        sole = [point for point in points if point.z < floor + .005]
        front = min(point.y for point in sole)
        rear = max(point.y for point in sole)
        to_foot = idle[f"foot_{side}"].inverted()
        underside[side] = tuple(to_foot @ point for point in sole)
        for role, blend in (("heel", .84), ("toe", .08)):
            center_y = front + (rear - front) * blend
            patch = [point for point in sole if abs(point.y - center_y) < .024]
            center_x = sum(point.x for point in patch) / len(patch)
            markers.setdefault(side, {})[role] = to_foot @ Vector((center_x, center_y, floor))
    return underside, markers


def source_adapter(path, mapping):
    old_objects = set(bpy.data.objects)
    old_actions = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=str(path))
    objects = set(bpy.data.objects) - old_objects
    rig, = (obj for obj in objects if obj.type == "ARMATURE")
    expected = {"DEF-hips": 53, "pelvis": 65}[mapping["pelvis"]]
    if len(rig.data.bones) != expected:
        raise ValueError(f"{path}: expected {expected} imported joints, found {len(rig.data.bones)}")
    adapter = ActionSampler(rig, mapping)
    for side, sign in (("l", 1), ("r", -1)):
        if adapter.rest[f"foot_{side}"].translation.x * sign <= 0:
            raise ValueError(f"{path}: wrong anatomical side {side}")
    return adapter, objects, set(bpy.data.actions) - old_actions


def torso_pose(rig, source, sample, neutral, loc, strength=1.0, walk_step=None):
    pose = {name: matrix.copy() for name, matrix in rig.idle.items()}
    for name, weight in zip(TORSO, (.85, .75, .7, .7, .25, .20)):
        # Move the source's local delta through the two bind bases. Idle is
        # a motion-space reference so the bent target bind and source T-pose
        # can differ without driving Seolo to the source's rest silhouette.
        axes = rig.rest_q[name].inverted() @ source.rest_q[name]
        delta = neutral[name][1].to_quaternion().inverted() @ sample[name][1].to_quaternion()
        mapped = axes @ delta @ axes.inverted()
        base_q = rig.idle[name].to_quaternion()
        pose[name] = motion_matrix(base_q @ IDENTITY.slerp(mapped, weight * strength),
                                   rig.idle[name].translation)
    pelvis = rig.worlds(pose)["pelvis"]
    pelvis.translation = loc
    rig.world_put(pose, "pelvis", pelvis)
    if walk_step is not None:
        return walk_counter_rotation(rig, pose, walk_step)

    # For running and air motion use the modest source-driven right arm.
    src_swing = ((sample["hand_r"][0].translation - sample["clavicle_r"][0].translation)
                 - (neutral["hand_r"][0].translation - neutral["clavicle_r"][0].translation))
    arm = rig.worlds(pose)["upperarm_r"]
    rig.world_rotate(pose, "upperarm_r",
                     Quaternion(AXIS_X, max(-.19, min(.19, -src_swing.y * .65 * strength))) @ arm.to_quaternion())
    return pose


def walk_counter_rotation(rig, pose, step):
    # Positive step means the left foot leads. Reverse the chest's inherited
    # yaw as the free right arm swings forward, with an easier elbow return.
    # Keep the loaded left shoulder's orientation while its joint follows
    # the torso, so the hand and grip keep the authored carry posture.
    carry_shoulder = rig.worlds(pose)["clavicle_l"].to_quaternion()
    for name, share in (("spine_02", .35), ("spine_03", .65)):
        current = rig.worlds(pose)[name].to_quaternion()
        rig.world_rotate(pose, name, Quaternion(AXIS_Z, -.13 * step * share) @ current)
    rig.world_rotate(pose, "clavicle_l", carry_shoulder)
    for name, pitch in (("upperarm_r", -.23 * step), ("lowerarm_r", -.07 * step - .024 * step**2)):
        current = rig.worlds(pose)[name].to_quaternion()
        rig.world_rotate(pose, name, Quaternion(AXIS_X, pitch) @ current)
    return pose


def marker_at(rig, side, phase, contact):
    start, end, heel_end, toe_start = contact
    heel = rig.markers[side]["heel"]
    toe = rig.markers[side]["toe"]
    if end - start >= .99:
        return heel.lerp(toe, .5)
    # Same heel/flat/toe weighting as the runtime contact profile.
    return heel.lerp(toe, ramp(phase, heel_end, toe_start))


def source_stride(source, clip, scale, is_run):
    s = "l"
    # Sole/toe contact on each stationary source-root clip. For the jog this
    # interval is short because it includes two flight portions per cycle.
    before, after = ((.065, .125) if is_run else (.17, .39))
    a = source.sample(clip, before)[f"ball_{s}"][0].translation.y
    b = source.sample(clip, after)[f"ball_{s}"][0].translation.y
    return (b - a) * scale / (after - before)


def gait(rig, source, clip, neutral, is_run=False):
    source_leg = sum((source.rest[f"{child}_l"].translation - source.rest[f"{parent}_l"].translation).length
                     for parent, child in (("thigh", "calf"), ("calf", "foot")))
    leg_scale = sum(rig.lengths["l"]) / source_leg
    scale_x = .78
    scale_y = leg_scale * (.52 if is_run else .93)
    stride = source_stride(source, clip, scale_y, is_run)
    contact = RUN_CONTACT if is_run else WALK_CONTACT

    def ankle_target(sample, s):
        foot = f"foot_{s}"
        source_pos = sample[foot][0].translation
        rest = source.rest[foot].translation
        signed_width = 1 if s == "l" else -1
        return Vector((signed_width * .103 + (source_pos.x - rest.x) * scale_x,
                       source_pos.y * scale_y - .018,
                       rig.idle_world[foot].translation.z + (source_pos.z - rest.z) * (.70 if is_run else .72)))

    anchors = {}
    for s, offset in (("l", 0.0), ("r", .5)):
        _, _, heel_end, toe_start = contact
        # Use the source's flat phase to establish the boot's step length.
        phase = (heel_end + toe_start) * .5
        sample = source.sample(clip, (phase + offset) % 1)
        q = rig.foot_q(sample, source, s)
        mid = rig.markers[s]["heel"].lerp(rig.markers[s]["toe"], .5)
        anchors[s] = ankle_target(sample, s) + q @ mid + FORWARD * (stride * phase)

    def bake(phase):
        sample = source.sample(clip, phase % 1)
        hip = sample["pelvis"][0].translation
        source_rest = source.rest["pelvis"].translation
        loc = rig.idle_world["pelvis"].translation.copy()
        loc.x += (hip.x - source_rest.x) * (.55 if is_run else .72)
        loc.y += (hip.y - source_rest.y) * .6
        loc.z += (hip.z - source_rest.z) * (.62 if is_run else .85)
        lead = sample["foot_r"][0].translation.y - sample["foot_l"][0].translation.y
        step = max(-1.0, min(1.0, lead / .73))
        pose = torso_pose(rig, source, sample, neutral, loc, .9 if is_run else .78,
                          walk_step=None if is_run else step)
        legs = []
        for s, offset in (("l", 0.0), ("r", .5)):
            foot = f"foot_{s}"
            q = rig.foot_q(sample, source, s)
            ankle = ankle_target(sample, s)
            relative_phase = (phase - offset + .08) % 1 - .08
            start, end, _, _ = contact
            weight = ramp(relative_phase, start - .055, start) * (1 - ramp(relative_phase, end, end + .055))
            mark = marker_at(rig, s, relative_phase, contact)
            mid = rig.markers[s]["heel"].lerp(rig.markers[s]["toe"], .5)
            # Pin the current heel/toe pivot to its own location on the same
            # footprint. Transition between those anchors with the roll.
            pitch_ground_q = rig.idle_world[foot].to_quaternion()
            anchored = anchors[s] + pitch_ground_q @ (mark - mid) - FORWARD * (stride * relative_phase) - q @ mark
            ankle.x += (anchored.x - ankle.x) * weight
            ankle.y += (anchored.y - ankle.y) * weight
            sole = rig.sole_height(s, ankle, q)
            ankle.z -= sole * weight
            ankle.z -= min(0.0, rig.sole_height(s, ankle, q))
            src_knee = sample[f"calf_{s}"][0].translation
            knee = Vector((ankle.x, src_knee.y * scale_y, src_knee.z * leg_scale))
            toe = f"ball_{s}"
            toe_q = sample[toe][0].to_quaternion() @ source.rest_q[toe].inverted() @ rig.rest_q[toe]
            legs.append((s, ankle, q, knee, toe_q))
        return rig.finish(pose, legs)

    return bake, stride


def blended_pose(a, b, weight):
    return {
        name: motion_matrix(a[name].to_quaternion().slerp(b[name].to_quaternion(), weight),
                            a[name].translation.lerp(b[name].translation, weight))
        for name in a
    }


def apply_swing(rig, side, first, last, weight, lift=0, travel=None):
    foot, calf = f"foot_{side}", f"calf_{side}"
    ankle = first[foot].translation.lerp(last[foot].translation, weight)
    ankle.z += lift
    if travel is not None:
        ankle -= travel
    q = first[foot].to_quaternion().slerp(last[foot].to_quaternion(), weight)
    knee = first[calf].translation.lerp(last[calf].translation, weight)
    if travel is not None:
        knee -= travel
    return side, ankle, q, knee, None


def start_clip(rig, walk):
    end = walk(WALK_PHASE_JOIN)
    end_world = rig.worlds(end)
    idle_world = rig.idle_world
    travel = end_world["foot_r"].translation.y - idle_world["foot_r"].translation.y
    if travel <= 0:
        raise ValueError("The selected walk join must release the right foot behind Seolo")
    world_end = {name: matrix.copy() for name, matrix in end_world.items()}
    for matrix in world_end.values():
        matrix.translation += FORWARD * travel

    def bake(p):
        if p == 0:
            return rig.idle
        if p == 1:
            return end
        left = ramp(p, .04, .82)
        right = ramp(p, .74, 1)
        dist = FORWARD * travel * p
        pose = blended_pose(rig.idle, end, ease(p))
        return rig.finish(pose, [
            apply_swing(rig, "l", idle_world, world_end, left, .085 * math.sin(math.pi * left), dist),
            apply_swing(rig, "r", idle_world, world_end, right, .11 * math.sin(math.pi * right), dist),
        ])

    return bake, travel


def stop_clip(rig, walk, phase):
    begin = walk(phase)
    before = rig.worlds(begin)
    after = rig.idle_world
    # Choose the foot that has reached the flat part of stance and move
    # the free foot first. The old support foot pivots home after transfer.
    support = "l" if .07 <= phase < .57 else "r"
    free = "r" if support == "l" else "l"

    def bake(p):
        if p == 0:
            return begin
        if p == 1:
            return rig.idle
        a = ramp(p, .45, .91)
        b = ramp(p, 0, .54)
        pose = blended_pose(begin, rig.idle, ease(p))
        pelvis = rig.worlds(pose)["pelvis"]
        pelvis.translation -= AXIS_Z * (.035 * math.sin(math.pi * p))
        rig.world_put(pose, "pelvis", pelvis)
        return rig.finish(pose, [
            apply_swing(rig, support, before, after, a, .045 * math.sin(math.pi * a)),
            apply_swing(rig, free, before, after, b, .065 * math.sin(math.pi * b)),
        ])

    support_phase = (phase - (0 if support == "l" else .5)) % 1.0
    contacts = {side: [[.54 if side == free else .91, 1, .64 if side == free else .96, 1]]
                for side in SIDES}
    if support_phase <= WALK_CONTACT[1]:
        contacts[support].insert(0, [0, .45, 0, .35])
    return bake, contacts


def turn_clip(rig, direction):
    pivot, step = ("l", "r") if direction > 0 else ("r", "l")

    def bake(p):
        if p in (0, 1):
            return rig.idle
        pose = {name: matrix.copy() for name, matrix in rig.idle.items()}
        weight = window(p, 0, .44, 1)
        pelvis = rig.worlds(pose)["pelvis"]
        pivot_location = rig.idle_world[f"foot_{pivot}"].translation
        pelvis.translation.x += (pivot_location.x - pelvis.translation.x) * weight * .43
        pelvis.translation.z -= weight * .026
        turn = Quaternion(AXIS_Z, direction * .29 * weight)
        rig.world_put(pose, "pelvis", motion_matrix(turn @ pelvis.to_quaternion(), pelvis.translation))
        legs = []
        for side in SIDES:
            foot = rig.idle_world[f"foot_{side}"]
            q = foot.to_quaternion()
            ankle = foot.translation
            if side == step:
                step_amount = window(p, .12, .48, .84)
                step_rotation = Quaternion(AXIS_Z, direction * .28 * step_amount)
                ankle = pivot_location + step_rotation @ (ankle - pivot_location)
                ankle.z += .065 * step_amount
                q = step_rotation @ q
            else:
                q = Quaternion(AXIS_Z, -direction * .16 * weight) @ q
            legs.append((side, ankle, q, rig.idle_world[f"calf_{side}"].translation, None))
        return rig.finish(pose, legs)

    contacts = {pivot: [[0, 1, 0, 1]], step: [[0, .12, 0, .06], [.84, 1, .9, 1]]}
    return bake, contacts


def air_pose(rig, source, sample, neutral, lift):
    src_pelvis = sample["pelvis"][0].translation
    loc = rig.idle_world["pelvis"].translation.copy()
    loc.x += src_pelvis.x * .7
    loc.y += (src_pelvis.y - source.rest["pelvis"].translation.y) * .4
    loc.z += lift
    pose = torso_pose(rig, source, sample, neutral, loc, .62)
    legs = []
    for s in SIDES:
        name = f"foot_{s}"
        q = rig.foot_q(sample, source, s)
        src_rest = source.rest[name].translation
        motion = sample[name][0].translation - src_rest
        ankle = rig.idle_world[name].translation + Vector((motion.x * .63, motion.y * .65, motion.z * .70))
        ankle.z -= min(0.0, rig.sole_height(s, ankle, q))
        knee = sample[f"calf_{s}"][0].translation
        legs.append((s, ankle, q, knee, None))
    return rig.finish(pose, legs)


def air_clips(rig, source, neutral):
    start = "Jump_Start"
    loop = "Jump_Loop"
    impact = "Jump_Land"

    def airborne(p):
        return air_pose(rig, source, source.sample(loop, p), neutral, -.025)

    def jump_start(p):
        if p == 0:
            return rig.idle
        if p == 1:
            return airborne(0)
        sample = source.sample(start, .015 + .22 * p)
        jump = air_pose(rig, source, sample, neutral, -.12 * window(p, 0, .32, .70))
        if p < .34:
            return blended_pose(rig.idle, jump, ramp(p, 0, .34))
        return blended_pose(jump, airborne(0), ramp(p, .48, 1.0))

    def falling(p):
        if p == 0:
            return airborne(0)
        pose = {name: matrix.copy() for name, matrix in rig.idle.items()}
        pelvis = rig.worlds(pose)["pelvis"]
        pelvis.translation += AXIS_Z * .014 + FORWARD * .024
        tipped = Quaternion(AXIS_X, .16) @ pelvis.to_quaternion()
        rig.world_put(pose, "pelvis", motion_matrix(tipped, pelvis.translation))
        legs = []
        for s, shift in (("l", -.035), ("r", .013)):
            foot = rig.idle_world[f"foot_{s}"]
            ankle = foot.translation + Vector((0.0, shift, .025))
            legs.append((s, ankle, Quaternion(AXIS_X, .17) @ foot.to_quaternion(),
                         rig.idle_world[f"calf_{s}"].translation, None))
        return blended_pose(airborne(0), rig.finish(pose, legs), ramp(p, 0, .87))

    def landing(p, hard):
        if p == 0:
            return falling(1)
        if p == 1:
            return rig.idle
        sample = source.sample(impact, min(.62, p * .62))
        hip_delta = source.rest["pelvis"].translation.z - sample["pelvis"][0].translation.z
        recovery = 1 - ramp(p, .48, 1)
        crouch = max(0.0, hip_delta) * (.49 if hard else .23) * recovery
        loc = rig.idle_world["pelvis"].translation - AXIS_Z * crouch + FORWARD * (.045 * recovery)
        pose = torso_pose(rig, source, sample, neutral, loc, recovery * (.56 if hard else .35))
        legs = []
        for s in SIDES:
            foot = rig.idle_world[f"foot_{s}"]
            legs.append((s, foot.translation, foot.to_quaternion(), rig.idle_world[f"calf_{s}"].translation, None))
        recovered = rig.finish(pose, legs)
        return blended_pose(falling(1), recovered, ramp(p, 0, .15))

    return {
        "JumpStart": (jump_start, 8), "AirLoop": (airborne, 36), "Fall": (falling, 10),
        "LandSoft": (lambda p: landing(p, False), 8), "LandHard": (lambda p: landing(p, True), 14),
    }


def bake_action(rig, clip, sample, frames, add_track=True):
    animation = rig.rig.animation_data
    old_track = animation.nla_tracks.get(clip)
    if old_track:
        previous = old_track.strips[0].action
        previous.use_fake_user = True
        if not previous.name.startswith("Archive | "):
            previous.name = f"Archive | {previous.name}"
        animation.nla_tracks.remove(old_track)
    action = bpy.data.actions.new(clip)
    action.use_fake_user = True
    animation.action = action
    used = {}
    for t in range(frames + 1):
        pose = sample(t / frames)
        for bone in rig.rig.pose.bones:
            matrix = pose[bone.name]
            location, rotation, _ = matrix.decompose()
            record = used.setdefault(bone.name, {"location": [], "rotation_quaternion": []})
            if record["rotation_quaternion"]:
                rotation.make_compatible(record["rotation_quaternion"][-1])
            record["location"].append(location)
            record["rotation_quaternion"].append(rotation)
    # Hidden neutral arrows use a small nonzero scale. Key it on every
    # locomotion clip so the exporter and runtime mixer cannot inherit the
    # nocked scale from aiming or fall back to the joint's unit bind scale.
    used["Arrow"]["scale"] = [rig.idle["Arrow"].to_scale()] * (frames + 1)
    for name, record in used.items():
        bone = rig.rig.pose.bones[name]
        bone.rotation_mode = "QUATERNION"
        for prop, values in record.items():
            # Key constants as well. Incoming blend partners include all joints
            # and Three must interpolate a known pose even when a joint is still.
            first = Vector(values[0])
            is_constant = max((Vector(value) - first).length for value in values) < 1e-6
            for t in (range(frames + 1) if not is_constant else (0, frames)):
                setattr(bone, prop, values[t])
                bone.keyframe_insert(prop, frame=t, group=name)
    for curve in action.fcurves:
        for point in curve.keyframe_points:
            point.interpolation = "LINEAR"
    animation.action = None
    if add_track:
        track = animation.nla_tracks.new()
        track.name = clip
        strip = track.strips.new(clip, 1, action)
        strip.name = clip
        track.mute = True
    return action


def to_json(values):
    return [round(v, 6) for v in values]


def speed_summary(rig, sample, count, stride, contact=None):
    min_value = [math.inf, math.inf, math.inf]
    max_value = [-math.inf, -math.inf, -math.inf]
    frames = []
    pelvis_motion = []
    for i in range(count + 1):
        phase = i / count
        joints = rig.worlds(sample(phase))
        pelvis_motion.append(joints["pelvis"].translation)
        record = {"phase": round(phase, 6), "pelvis": to_json(joints["pelvis"].translation)}
        for side, offset in (("l", 0), ("r", .5)):
            foot = joints[f"foot_{side}"]
            relative_phase = (phase - offset + .08) % 1 - .08
            marker = marker_at(rig, side, relative_phase, contact or WALK_CONTACT)
            sole = foot @ marker
            record[side] = {
                "ankle": to_json(foot.translation),
                "heel": to_json(foot @ rig.markers[side]["heel"]),
                "toe": to_json(foot @ rig.markers[side]["toe"]),
                "boot_min_z": round(rig.sole_height(side, foot.translation, foot.to_quaternion()), 6),
            }
            if contact and contact[0] <= relative_phase <= contact[1]:
                mid = rig.markers[side]["heel"].lerp(rig.markers[side]["toe"], .5)
                # Remove the heel-to-toe travel along the footprint, then add
                # distance travelled to quantify contact slip in world space.
                flat = rig.idle_world[f"foot_{side}"].to_quaternion() @ (marker - mid)
                planted = sole + FORWARD * (relative_phase * stride) - flat
                record[side]["world_stance_drift_point"] = to_json(planted)
        frames.append(record)
    for location in pelvis_motion:
        for axis in range(3):
            min_value[axis] = min(min_value[axis], location[axis])
            max_value[axis] = max(max_value[axis], location[axis])
    slips = {}
    for side in SIDES:
        points = [Vector(row[side]["world_stance_drift_point"])
                  for row in frames if "world_stance_drift_point" in row[side]]
        slips[side] = round(max(((a - b).xy.length for a in points for b in points), default=0), 6)
    return {"stride_m": round(stride, 6), "pelvis_range_m": to_json(Vector(max_value) - Vector(min_value)),
            "stance_max_planar_displacement_m": slips, "samples": frames}


def transfer(args, evidence):
    bpy.ops.wm.open_mainfile(filepath=str(args.input))
    scene = bpy.context.scene
    if scene.render.fps / scene.render.fps_base != WORKING_FPS:
        raise ValueError("The editable Seolo blend must use the original 24 fps action timeline")
    target, = (obj for obj in scene.objects if obj.type == "ARMATURE" and
               all(name in obj.data.bones for name in ("Root", "hand_l", *SOCKETS)))
    original = ActionSampler(target)
    idle = original.sample("Idle", 0)
    rig = Skeleton(target, idle)
    old_walk = lambda p: {name: data[1] for name, data in original.sample("Walk", p).items()}
    # The recovered jog's grounded foot is flat from about .06 to .22 and
    # leaves the ground earlier than the new walk's stance. Use its observed
    # support interval with the old runtime's 1.46m stride for comparison.
    before = speed_summary(rig, old_walk, 48, 1.46, (.06, .22, .06, .22))
    # Compare both free libraries' rig adapters and landing candidates. The
    # conventional asymmetric UAL1 jump fits the traveller's one-handed carry.
    ual2, excluded_objects, excluded_actions = source_adapter(args.ual2, UAL2_MAP)
    ual2sample = ual2.sample("NinjaJump_Land", .15)
    evidence["ual2_ninja_land_pelvis_m"] = to_json(ual2sample["pelvis"][0].translation)
    for obj in excluded_objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    for action in excluded_actions:
        bpy.data.actions.remove(action)
    source, objects, actions = source_adapter(args.ual1, UAL1_MAP)
    neutral = source.sample("Idle_Loop", 0)
    candidates = {clip: gait(rig, source, clip, neutral) for clip in ("Walk_Loop", "Walk_Formal_Loop")}
    chosen, stride = candidates[WALK_SOURCE]
    run, run_stride = gait(rig, source, "Jog_Fwd_Loop", neutral, is_run=True)
    start, travel = start_clip(rig, chosen)

    def shifted_contact(contact):
        return {side: [[round(value + offset, 6) for value in contact]]
                for side, offset in (("l", 0.0), ("r", .5))}

    clips = {"Walk": (chosen, WALK_FRAMES), "Run": (run, 22), "Start": (start, 8)}
    contacts = {"Idle": {side: [[0, 1, 0, 1]] for side in SIDES},
                "Walk": shifted_contact(WALK_CONTACT), "Run": shifted_contact(RUN_CONTACT),
                "Start": {"l": [[0, .04, 0, .04], [.82, 1, .85, 1]], "r": [[0, .74, 0, .74]]}}
    stops = []
    for i in range(STOP_COUNT):
        name = f"Stop{i:02}"
        # Use the closest baked Walk sample. Each stop starts on the exact
        # exported Walk pose even after key resampling and GLB round-trip.
        phase = round(i * WALK_FRAMES / STOP_COUNT) / WALK_FRAMES
        stop, contact = stop_clip(rig, chosen, phase)
        clips[name] = (stop, 9)
        contacts[name] = contact
        stops.append({"clip": name, "walkPhase": round(phase, 8)})
    clips["Stop"] = clips["Stop00"]
    contacts["Stop"] = contacts["Stop00"]
    for name, direction in (("TurnLeft", 1), ("TurnRight", -1), ("Turn", 1)):
        turn, contact = turn_clip(rig, direction)
        clips[name] = (turn, 9)
        contacts[name] = contact
    clips.update(air_clips(rig, source, neutral))
    for name in ("LandSoft", "LandHard"):
        contacts[name] = {side: [[.16, 1, .23, 1]] for side in SIDES}

    evidence["clips_duration_s"] = {name: round(frames / WORKING_FPS, 6) for name, (_, frames) in clips.items()}
    evidence["comparison"] = {"Existing_Walk": before}
    for clip, (candidate, candidate_stride) in candidates.items():
        evidence["comparison"][clip] = speed_summary(rig, candidate, WALK_FRAMES, candidate_stride, WALK_CONTACT)
        # Editable comparison actions stay available in the blend's Action Editor.
        bake_action(rig, f"Comparison | {clip}", candidate, WALK_FRAMES, add_track=False)
    evidence["comparison"]["Run"] = speed_summary(rig, run, 48, run_stride, RUN_CONTACT)
    for name, (clip, frames) in clips.items():
        bake_action(rig, name, clip, frames)

    evidence["selected_walk_source"] = WALK_SOURCE
    evidence["locomotion_arrow_scale"] = to_json(rig.idle["Arrow"].to_scale())
    evidence["baked_sources"] = ["Idle_Loop", WALK_SOURCE, "Jog_Fwd_Loop", "Jump_Start", "Jump_Loop", "Jump_Land"]
    evidence["source_license"] = "Quaternius UAL1 and UAL2 Standard, CC0 1.0 Universal"
    evidence["export_settings"] = {"export_animation_mode": "NLA_TRACKS", "export_anim_slide_to_zero": True}
    evidence["locomotion"] = {
        "version": 1,
        "strideM": round(stride, 6),
        "start": {"travelM": round(travel, 6), "walkPhase": WALK_PHASE_JOIN},
        "stops": stops,
        "turn": {"left": "TurnLeft", "right": "TurnRight"},
        "contacts": contacts,
        "feet": {side: {role: to_json(point) for role, point in markers.items()} for side, markers in rig.markers.items()},
    }
    evidence["feet_coordinate_system"] = "Foot joint-local, compatible with the standard Blender 4.3 Y-up glTF export."
    evidence["foot_reference_world"] = {
        side: {role: to_json(rig.rest[f"foot_{side}"] @ point) for role, point in markers.items()}
        for side, markers in rig.markers.items()
    }

    kept = set(evidence["baked_sources"]) | set(candidates)
    keep_actions = {source.tracks[name].action for name in kept}
    for obj in objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    for action in actions:
        if action in keep_actions:
            action.use_fake_user = True
            action.name = f"Source | UAL1 | {action.name}"
        else:
            bpy.data.actions.remove(action)
    bind_action(target, original.tracks["Idle"])
    set_frame(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("input", "output", "ual1", "ual2", "evidence"):
        parser.add_argument(f"--{name}", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.input.resolve() == args.output.resolve():
        raise ValueError("Provide a separate output to preserve the input blend")
    evidence = {"input": args.input.name, "fps": WORKING_FPS, "sources": {}}
    for key in ("ual1", "ual2"):
        path = getattr(args, key)
        with path.open("rb") as handle:
            digest = hashlib.file_digest(handle, "sha256").hexdigest()
        if digest != SOURCES[f"{key}.glb"]:
            raise ValueError(f"{path}: wrong SHA-256 ({digest}) for pinned {key.upper()} Standard GLB")
        evidence["sources"][key] = digest
    transfer(args, evidence)
    args.evidence.write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

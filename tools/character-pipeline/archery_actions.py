"""Bake fitted Seolo bow actions into a recovered compatible Blender rig.

blender -b --python-exit-code 1 --python tools/character-pipeline/archery_actions.py \
    -- input.blend output.blend

The asset carries a level draw. Game aim pitch, equipment ownership, charge
timing, and the launch event are resolved by the existing runtime.
"""

import argparse
from dataclasses import dataclass, replace
from math import radians, sqrt
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector


# Local mesh contact positions on the compatible Seolo rig. Newer shape
# sources carry the same coordinates as markers.
LEFT_GRIP = (.0088375, .0674975, .0291330)
RIGHT_TAB = (.02559501, -.02411816, .02069765)
BOW_SHELF = (.016, 0, .032)
UP = Vector((0, 0, 1))
FORWARD = Vector((0, -1, 0))
POSE_CHANNELS = ("location", "rotation_quaternion", "scale")
SIDE_SIGN = {"l": 1, "r": -1}


@dataclass(frozen=True)
class BowPose:
    brace: float
    grip: Vector
    raise_bow: float
    string: float
    contact: float
    draw_hand: Vector
    open_hand: float
    step: float
    step_height: float = 0


def smooth(t):
    return t * t * (3 - 2 * t)


def interpolate(a, b, t):
    return BowPose(
        a.brace + (b.brace - a.brace) * t,
        a.grip.lerp(b.grip, t),
        a.raise_bow + (b.raise_bow - a.raise_bow) * t,
        a.string + (b.string - a.string) * t,
        a.contact + (b.contact - a.contact) * t,
        a.draw_hand.lerp(b.draw_hand, t),
        a.open_hand + (b.open_hand - a.open_hand) * t,
        a.step + (b.step - a.step) * t,
        a.step_height + (b.step_height - a.step_height) * t,
    )


def sample_key(keys, frame):
    for (begin, a), (end, b) in zip(keys, keys[1:]):
        if frame <= end:
            return interpolate(a, b, smooth((frame - begin) / (end - begin)))
    return keys[-1][1]


def update_pose():
    bpy.context.view_layer.update()


def point(bone):
    return bone.matrix.translation.copy()


def rotation(bone):
    return bone.matrix.to_quaternion()


def set_world(bone, at, orientation):
    bone.matrix = Matrix.Translation(at) @ orientation.to_matrix().to_4x4()


def turn_joint(bone, child, target):
    current = point(child) - point(bone)
    turn = current.rotation_difference(target)
    set_world(bone, point(bone), turn @ rotation(bone))
    update_pose()


def place_joint(upper, lower, end, target, pole, orientation):
    """Place the wrist or ankle while respecting both segment lengths."""
    start = point(upper)
    line = target - start
    upper_length = (point(lower) - start).length
    lower_length = (point(end) - point(lower)).length
    reach = min(max(line.length, abs(upper_length - lower_length) + .001),
                upper_length + lower_length - .001)
    line.normalize()
    along = (upper_length ** 2 - lower_length ** 2 + reach ** 2) / (2 * reach)
    off_axis = sqrt(max(0, upper_length ** 2 - along ** 2))
    pole = (pole - line * pole.dot(line)).normalized()
    hinge = start + line * along + pole * off_axis
    turn_joint(upper, lower, hinge - start)
    turn_joint(lower, end, start + line * reach - point(lower))
    set_world(end, point(end), orientation)
    update_pose()


def snapshot(rig, track):
    animation = rig.animation_data
    animation.action = animation.nla_tracks[track].strips[0].action
    bpy.context.scene.frame_set(round(animation.action.frame_range[0]))
    return {bone.name: bone.matrix_basis.copy() for bone in rig.pose.bones}


def bind_axes(bone):
    return bone.bone.matrix_local.to_quaternion()


def world_delta(bone):
    return rotation(bone) @ bind_axes(bone).inverted()


def nock_on_shelf(grip, bow_rotation, distance):
    return grip + bow_rotation @ (Vector(BOW_SHELF) - FORWARD * distance)


def articulate_hand(bones, side, closures):
    # The imported knuckles have different bone rolls. Choose the proximal
    # bend axis from the segment and palm, then retain the baked axial twist.
    for finger, angle in closures.items():
        knuckle = bones[f"{finger}_02_{side}"]
        tip = bones[f"{finger}_03_{side}"]
        palm = bones[f"hand_{side}"]
        segment = point(tip) - point(knuckle)
        axis = segment.cross(point(palm) - point(knuckle))
        if axis.length > 1e-6:
            set_world(knuckle, point(knuckle), Quaternion(axis, angle) @ rotation(knuckle))
    update_pose()


def author_actions(rig, q2=False):
    animation = rig.animation_data
    use_nla = animation.use_nla
    animation.use_nla = False
    idle = snapshot(rig, "Idle")
    aim = snapshot(rig, "Hold")
    idle_transforms = {name: matrix.decompose() for name, matrix in idle.items()}
    aim_transforms = {name: matrix.decompose() for name, matrix in aim.items()}
    animation.action = None
    bones = rig.pose.bones
    for bone in bones:
        bone.rotation_mode = "QUATERNION"

    def apply_idle():
        for bone in bones:
            bone.matrix_basis = idle[bone.name]
        update_pose()

    apply_idle()
    idle_grip = point(bones["Bow"])
    idle_bow = world_delta(bones["Bow"])
    idle_right_hand = rotation(bones["hand_r"])
    idle_tab = bones["index_02_r"].matrix @ Vector(RIGHT_TAB)
    idle_wrist = {side: rotation(bones[f"hand_{side}"]) for side in "lr"}
    idle_foot = {side: (point(bones[f"foot_{side}"]), rotation(bones[f"foot_{side}"])) for side in "lr"}
    idle_pole = {
        side: (point(bones[f"lowerarm_{side}"]) - point(bones[f"upperarm_{side}"])).normalized()
        for side in "lr"
    }
    idle_nock = point(bones["Nock"])
    idle_arrow = bones["Arrow"].matrix_basis.copy()

    for bone in bones:
        bone.matrix_basis = aim[bone.name]
    update_pose()
    aim_bow = Quaternion(FORWARD, radians(-9))
    left_in_bow = world_delta(bones["Bow"]).inverted() @ rotation(bones["hand_l"])
    aim_right_hand = rotation(bones["hand_r"])

    neutral = BowPose(0, idle_grip, 0, .087, 0, idle_tab, 0, 0)
    braced_grip = Vector((-.091, -.621, 1.408))
    braced_tab = nock_on_shelf(braced_grip, aim_bow, .515)
    braced = BowPose(1, braced_grip, 1, .515, 1, braced_tab, 0, 1)
    overshoot = replace(
        braced, grip=braced_grip + Vector((.006, -.006, -.008)), string=.086,
        contact=0, draw_hand=braced_tab + Vector((-.056, .106, .025)), open_hand=1,
    )
    loose = BowPose(.87, Vector((-.046, -.574, 1.332)), .89, .088, 0,
                    braced_tab + Vector((-.092, .102, -.085)), .68, 1)
    lower = BowPose(.51, Vector((.044, -.463, 1.108)), .48, .088, 0,
                    Vector((-.195, -.045, 1.142)), .38, .91, .035)

    # The imported actions use 24 fps. Retain their lengths and clip names.
    # Each stage shares its boundary pose with the stage that follows it.
    clips = {
        "Draw": [
            (0, neutral),
            (2, BowPose(.09, Vector((.215, -.226, .965)), .24, .089, .21, idle_tab, 0, .06, .030)),
            (5, BowPose(.47, Vector((.107, -.365, 1.196)), .79, .108, 1, idle_tab, 0, .68, .055)),
            (8, BowPose(.83, Vector((-.025, -.521, 1.374)), .99, .258, 1, idle_tab, 0, 1)),
            (11, replace(braced, brace=.96, grip=Vector((-.083, -.602, 1.407)), string=.422)),
            (14, braced),
        ],
        "Hold": [
            (0, braced),
            (6, replace(braced, brace=.986, grip=braced_grip + Vector((0, 0, .004)))),
            (12, braced),
        ],
        "Release": [
            (0, braced),
            (1, replace(overshoot, string=.145, draw_hand=braced_tab + Vector((-.023, .052, .019)),
                        open_hand=.74)),
            (3, overshoot),
            (5, replace(overshoot, brace=.98, string=.089, grip=braced_grip + Vector((.012, .009, -.018)))),
            (8, loose),
        ],
        "Recover": [
            (0, loose),
            (3, lower),
            (5, replace(neutral, brace=.24, grip=Vector((.146, -.329, .997)), raise_bow=.23,
                        draw_hand=idle_tab + Vector((-.022, -.012, .080)), step=.57, step_height=.057)),
            (8, replace(neutral, brace=.06, grip=Vector((.208, -.217, .918)), raise_bow=.09,
                        draw_hand=idle_tab + Vector((-.008, -.006, .021)), step=.08, step_height=.022)),
            (10, neutral),
        ],
        "Cancel": [
            (0, braced),
            (1, BowPose(.95, Vector((-.046, -.561, 1.326)), .83, .35, 1, idle_tab, 0, 1)),
            (3, BowPose(.60, Vector((.020, -.485, 1.145)), .50, .14, 1, idle_tab, 0, .88, .029)),
            (5, BowPose(.29, Vector((.140, -.335, .993)), .25, .089, .22, idle_tab, .18, .39, .047)),
            (7, neutral),
        ],
    }
    if q2:
        # Set the weight before lifting the bow. The release retains its
        # support while the draw elbow continues and the bow wrist softens.
        clips["Draw"][1] = (2, BowPose(.14, Vector((.211, -.238, .923)), .15,
                                      .089, .16, idle_tab, 0, .24, .028))
        clips["Draw"][2] = (5, BowPose(.56, Vector((.077, -.368, 1.169)), .72,
                                      .125, 1, idle_tab, 0, .80, .041))
        clips["Release"][1] = (1, replace(overshoot, string=.15,
                                             draw_hand=braced_tab+Vector((-.027,.056,.018)), open_hand=.73))
        clips["Release"][2] = (3, replace(overshoot, grip=braced_grip+Vector((.009,-.004,-.013)),
                                             draw_hand=braced_tab+Vector((-.069,.113,.035))))

    def solve_pose(pose):
        if pose.brace == 0:
            apply_idle()
            bones["Arrow"].matrix_basis = idle_arrow
            return
        for bone in bones:
            name = bone.name
            loc_idle, q_idle, scale_idle = idle_transforms[name]
            loc_aim, q_aim, _ = aim_transforms[name]
            bone.location = loc_idle.lerp(loc_aim, pose.brace)
            bone.rotation_quaternion = q_idle.slerp(q_aim, pose.brace)
            bone.scale = scale_idle
        update_pose()

        # Carry the pelvis over the wider lead step while keeping the rear
        # boot planted. The hip slant leaves the rear leg longer and the
        # lead knee free to absorb the step, without tilting the rib cage.
        brace = pose.brace * pose.step
        pelvis, waist = bones["pelvis"], bones["spine_01"]
        waist_rotation = rotation(waist)
        hip_slant = Quaternion(Vector((0, 1, 0)), radians(8 if q2 else 12) * brace)
        shift = Vector((.047, -.066, -.025) if q2 else (.048, -.047, .023))
        set_world(pelvis, point(pelvis) + shift * brace,
                  hip_slant @ rotation(pelvis))
        update_pose()
        set_world(waist, point(waist), waist_rotation)
        update_pose()

        for side in "lr":
            hip, knee, ankle = (bones[f"{joint}_{side}"] for joint in ("thigh", "calf", "foot"))
            at, foot_rotation = idle_foot[side]
            if side == "l":
                reach = (.300, -.310) if q2 else (.265, -.275)
                at = at + Vector((reach[0] * pose.step, reach[1] * pose.step, pose.step_height))
                foot_rotation = Quaternion(UP, radians(23 if q2 else 18) * pose.step) @ foot_rotation
            elif q2:
                at = at + Vector((-.048 * pose.step, .082 * pose.step, .34 * pose.step_height))
                foot_rotation = Quaternion(UP, radians(-12) * pose.step) @ foot_rotation
            place_joint(hip, knee, ankle, at, Vector((SIDE_SIGN[side] * .22, -1, 0)), foot_rotation)
            # Preserve the idle toe-to-sole relationship while planting.
            bones[f"ball_{side}"].matrix_basis = idle[f"ball_{side}"]

        bow_rotation = idle_bow.slerp(aim_bow, pose.raise_bow)
        grip = pose.grip.copy()
        left = bones["hand_l"]
        left_rotation = bow_rotation @ left_in_bow
        left_rotation = idle_wrist["l"].slerp(left_rotation, min(pose.raise_bow * 4, 1))
        left_pole = idle_pole["l"].lerp(Vector((.43, .06, -.90)), pose.brace)
        place_joint(bones["upperarm_l"], bones["lowerarm_l"], left,
                    grip - left_rotation @ Vector(LEFT_GRIP), left_pole, left_rotation)
        grip = left.matrix @ Vector(LEFT_GRIP)
        articulate_hand(bones, "l", {"index": .15 * pose.raise_bow, "middle": .12 * pose.raise_bow})

        nock = nock_on_shelf(grip, bow_rotation, pose.string)
        # The moving string junction is derived from the grip during the
        # raise. The final line passes exactly through the arrow shelf.
        nock = idle_nock.lerp(nock, 1 - (1 - pose.raise_bow) ** 3)
        tab_target = pose.draw_hand.lerp(nock, pose.contact)
        right = bones["hand_r"]
        right_rotation = idle_right_hand.slerp(aim_right_hand, pose.raise_bow)
        right_rotation = Quaternion(FORWARD, radians(-10) * pose.open_hand) @ right_rotation
        set_world(right, point(right), right_rotation)
        update_pose()
        articulate_hand(bones, "r", {
            "index": .18 * pose.contact - .36 * pose.open_hand,
            "middle": .19 * pose.contact - .31 * pose.open_hand,
            "thumb": .11 * pose.contact - .24 * pose.open_hand,
        })
        tab_offset = bones["index_02_r"].matrix @ Vector(RIGHT_TAB) - point(right)
        right_pole = idle_pole["r"].lerp(Vector((-.88, .4, .29)), pose.brace)
        place_joint(bones["upperarm_r"], bones["lowerarm_r"], right,
                    tab_target - tab_offset, right_pole, right_rotation)
        if pose.contact == 1:
            nock = bones["index_02_r"].matrix @ Vector(RIGHT_TAB)

        for name, at in (("Bow", grip), ("Nock", nock), ("Arrow", nock)):
            bone = bones[name]
            set_world(bone, at, bow_rotation @ bind_axes(bone))
        update_pose()

    rebuilt = {}
    for name, keys in clips.items():
        action = bpy.data.actions.new(f"{name}_Seolo.authored")
        duration = keys[-1][0]
        previous = {}
        samples = {bone.name: {channel: [] for channel in POSE_CHANNELS} for bone in bones}
        for frame in range(duration + 1):
            solve_pose(sample_key(keys, frame))
            bones["Arrow"].scale = (1, 1, 1) if name == "Hold" or (name == "Draw" and frame >= 8) else (0, 0, 0)
            for bone in bones:
                q = bone.rotation_quaternion.copy()
                if bone.name in previous:
                    q.make_compatible(previous[bone.name])
                previous[bone.name] = q
                samples[bone.name]["rotation_quaternion"].append(tuple(q))
                samples[bone.name]["location"].append(tuple(bone.location))
                samples[bone.name]["scale"].append(tuple(bone.scale))

        for bone in bones:
            for channel, values in samples[bone.name].items():
                for index, series in enumerate(zip(*values)):
                    # Keep the start/end of constants so the action still
                    # supplies the correct bind overrides when strips change.
                    points = [(0, series[0]), (duration, series[-1])]
                    if max(series) - min(series) > 1e-6:
                        points = list(enumerate(series))
                    curve = action.fcurves.new(bone.path_from_id(channel), index=index, action_group=bone.name)
                    curve.keyframe_points.add(len(points))
                    curve.keyframe_points.foreach_set("co", [value for pair in points for value in pair])
                    interpolation = "CONSTANT" if bone.name == "Arrow" and channel == "scale" else "LINEAR"
                    for key in curve.keyframe_points:
                        key.interpolation = interpolation
                    curve.update()
        rebuilt[name] = action

    for name, action in rebuilt.items():
        track = animation.nla_tracks.get(name)
        if track:
            old = track.strips[0]
            start = int(old.frame_start)
            old_action = old.action
            old_action_name = old_action.name
            old_action.name += ".previous"
            track.strips.remove(old)
            if not old_action.users:
                bpy.data.actions.remove(old_action)
            action.name = old_action_name
        else:
            start = 1
            track = animation.nla_tracks.new()
            track.name = name
            track.mute = True
            action.name = f"{name}_Seolo | armature"
        track.strips.new(name, start, action)
    apply_idle()
    animation.use_nla = use_nla


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--q2", action="store_true", help="Bake the wider weight-transfer stance.")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    scene = bpy.context.scene
    rig = bpy.data.objects.get("Seolo | armature")
    if not rig or rig.type != "ARMATURE" or scene.render.fps / scene.render.fps_base != 24:
        raise ValueError("Expected the compatible Seolo armature in a 24 fps scene")
    author_actions(rig, args.q2)
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))


if __name__ == "__main__":
    main()

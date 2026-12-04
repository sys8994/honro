"""Sample Blender NLA actions using explicit semantic-to-source bone names."""

import math

import bpy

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
        self.mapping = {bone.name: bone.name for bone in rig.data.bones} if mapping is None else dict(mapping)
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

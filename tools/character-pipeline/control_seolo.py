"""Add editable Blender IK targets without changing any exported joints or clips."""

import argparse
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def add_target(collection, name, position, size):
    target = bpy.data.objects.new(name, None)
    target.location = position
    target.empty_display_type = 'SPHERE'
    target.empty_display_size = size
    target.hide_render = True
    collection.objects.link(target)
    return target


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    source, output = args.input.resolve(), args.output.resolve()
    if source == output or not source.is_file():
        parser.error('Use an existing input and a distinct output .blend.')

    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene = bpy.context.scene
    rig = next(obj for obj in scene.objects if obj.type == 'ARMATURE')
    actions = rig.animation_data
    before = [track.name for track in actions.nla_tracks]
    actions.use_nla = False
    bpy.context.view_layer.update()
    controls = bpy.data.collections.new('Seolo authoring controls')
    scene.collection.children.link(controls)
    controls.hide_render = True
    rig['pose_editing'] = 'Enable the named IK constraint on a lower arm or calf. Move its target, then bake to a new action.'

    for side, sign in (('l', 1), ('r', -1)):
        for joint, end, offset in (('lowerarm', 'hand', Vector((sign * .13, .32, 0))),
                                   ('calf', 'foot', Vector((0, -.35, 0)))):
            bone = rig.pose.bones[f'{joint}_{side}']
            tip = rig.matrix_world @ bone.tail
            target = add_target(controls, f'IK {end}.{side.upper()}', tip, .045)
            pole = add_target(controls, f'Pole {joint}.{side.upper()}', rig.matrix_world @ (bone.head + offset), .025)
            ik = bone.constraints.new('IK')
            ik.name = f'Author {end} toward {target.name}'
            ik.target = target
            ik.chain_count = 2
            ik.use_stretch = False
            ik.influence = 0
            ik.pole_target = pole

            # Smoke-test the control against a small reachable edit before
            # saving the neutral, disabled constraints alongside the actions.
            target.location.y -= .024
            ik.influence = 1
            bpy.context.view_layer.update()
            evaluated = rig.evaluated_get(bpy.context.evaluated_depsgraph_get())
            tip_at = evaluated.matrix_world @ evaluated.pose.bones[bone.name].tail
            if (tip_at - target.location).length > .015:
                raise ValueError(f'IK target does not solve: {bone.name}, {tip_at - target.location}')
            ik.influence = 0
            target.location = tip

    actions.use_nla = True
    assert before == [track.name for track in actions.nla_tracks]
    bpy.context.view_layer.update()
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)


if __name__ == '__main__':
    main()

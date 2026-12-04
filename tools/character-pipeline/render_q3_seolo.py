"""Render the same concept-aligned and diagnostic poses from editable Seolo files."""

import argparse
from math import atan, cos, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from archery_actions import place_joint, point, rotation, set_world
from rig_sampling import bind_action, set_frame


def sheet_pose(rig):
    """Adjust only the review pose to the sheet's stagger, toe-out and bow angle."""
    bones = rig.pose.bones
    hip = bones['pelvis']
    set_world(hip, point(hip) - Vector((0, 0, .018)), rotation(hip))
    bpy.context.view_layer.update()
    for side, target, toe_out in (
        ('l', (.168, -.070, .0701), 13), ('r', (-.164, .066, .0701), -24)
    ):
        place_joint(bones['thigh_'+side], bones['calf_'+side], bones['foot_'+side],
                    Vector(target), Vector((0, -1, 0)),
                    Quaternion((0, 0, 1), radians(toe_out)) @ bones['foot_'+side].bone.matrix_local.to_quaternion())
    grip = point(bones['Bow'])
    tilt = Quaternion((0, 0, 1), radians(26)) @ Quaternion((0, 1, 0), radians(-34))
    for name in ('Bow', 'Nock', 'Arrow'):
        bone = bones[name]
        set_world(bone, grip + tilt @ (point(bone) - grip), tilt @ rotation(bone))
    hand = bones['hand_l']
    set_world(hand, grip + tilt @ (point(hand) - grip), tilt @ rotation(hand))
    bpy.context.view_layer.update()


def render(source, output, draft, shape_fit=False):
    bpy.ops.wm.open_mainfile(filepath=str(source.resolve()))
    scene = bpy.context.scene
    rig = next(obj for obj in scene.objects if obj.type == 'ARMATURE')
    animation = rig.animation_data
    tracks = {track.name: track.strips[0] for track in animation.nla_tracks}
    animation.use_nla = False

    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.resolution_percentage = 50 if draft else 100
    scene.render.film_transparent = False
    scene.world = bpy.data.worlds.new('Q3 studio')
    scene.world.color = (.119, .129, .125)
    scene.view_settings.view_transform = 'Standard'
    shading = scene.display.shading
    shading.light = 'STUDIO'
    shading.studiolight_rotate_z = radians(-18)
    shading.show_cavity = True
    shading.cavity_type = 'WORLD'
    shading.background_type = 'WORLD'
    shading.show_specular_highlight = False
    camera = bpy.data.objects.new('Q3 review', bpy.data.cameras.new('Q3 review'))
    scene.collection.objects.link(camera)
    scene.camera = camera

    def draw(name, yaw, pitch, center, scale, size, *, head_turn=0, clip='Idle',
             phase=.2, style='VERTEX', hide_hair=False, perspective=False, sheet=False):
        for pose_bone in rig.pose.bones:
            pose_bone.matrix_basis.identity()
        bind_action(rig, tracks[clip])
        lo, hi = animation.action.frame_range
        set_frame(lo + phase * (hi - lo))
        if sheet or head_turn:
            # Rendering evaluates the action again. Freeze the sampled bases
            # so it does not replace our review-only joint adjustments.
            frozen = {p.name: p.matrix_basis.copy() for p in rig.pose.bones}
            animation.action = None
            for pose_bone in rig.pose.bones:
                pose_bone.matrix_basis = frozen[pose_bone.name]
            bpy.context.view_layer.update()
        if sheet:
            sheet_pose(rig)
        bone = rig.pose.bones['head']
        if head_turn:
            basis = bone.matrix.copy()
            turned = Matrix.Rotation(radians(head_turn), 4, 'Z') @ basis
            turned.translation = basis.translation
            bone.matrix = turned
        bpy.context.view_layer.update()
        for obj in scene.objects:
            if obj.type == 'MESH' and obj.get('q3_region', '') == 'hair':
                obj.hide_render = hide_hair
            elif obj.type == 'MESH' and (obj.name.startswith(('P1 | Swoop', 'P1 | Lead',
                  'P1 | Opposite', 'P1 | Temple', 'P1 | Forehead', 'P1 | Gathered knot',
                  'P1 | Fold over tie', 'P1 | Knot lower', 'P1 | Loose rear',
                  'Q2 | Shaped scalp', 'Q2 | Nape'))):
                obj.hide_render = hide_hair
        angle, elevation = radians(yaw), radians(pitch)
        direction = Vector((sin(angle) * cos(elevation), -cos(angle) * cos(elevation),
                            sin(elevation)))
        camera.location = Vector(center) + direction * 5
        camera.rotation_euler = (-direction).to_track_quat('-Z', 'Y').to_euler()
        camera.data.type = 'PERSP' if perspective else 'ORTHO'
        camera.data.sensor_fit = 'VERTICAL'
        camera.data.ortho_scale = scale
        camera.data.angle = 2 * atan(scale / 10)
        scene.render.resolution_x, scene.render.resolution_y = size
        shading.light = 'FLAT' if style in ('SILHOUETTE', 'OBJECT') else 'STUDIO'
        shading.show_cavity = style not in ('SILHOUETTE', 'OBJECT')
        shading.color_type = 'SINGLE' if style == 'SILHOUETTE' else style
        shading.single_color = (.012, .012, .012) if style == 'SILHOUETTE' else (.50, .49, .46)
        scene.render.filepath = str(output / f'{name}.png')
        bpy.ops.render.render(write_still=True)

    if shape_fit:
        # Geometry-only registration used by the frozen portrait reference card.
        # A separate reserved profile is deliberately outside the fitting set.
        frame = (-25, 3, (.012, -.032, 1.528), .52, (1024, 850))
        draw('fit-portrait', *frame, head_turn=8)
        if not draft:
            draw('held-out', 52, -5, (0, -.018, 1.55), .47, (900, 1050),
                 clip='Recover', phase=.32)
            draw('held-out-bare', 52, -5, (0, -.018, 1.55), .47, (900, 1050),
                 clip='Recover', phase=.32, style='SINGLE', hide_hair=True)
        scene.world.color = (0, 0, 0)
        for obj in scene.objects:
            if obj.type != 'MESH':
                continue
            is_hair = obj.get('q3_region') == 'hair'
            is_face = obj.get('q3_region') == 'face' or obj.name.startswith(
                ('Q3 | Orbital', 'Q3 | Gathered brow', 'Q3 | Resting lip', 'Q3v2 | Eyelid'))
            obj.color = (0, 1, 0, 1) if is_hair else (1, 0, 0, 1) if is_face else (0, 0, 0, 1)
        shading.light = 'FLAT'
        draw('fit-id', *frame, head_turn=8, style='OBJECT')
        from q3_v2_body_fit import apply_body_id_colors
        apply_body_id_colors(scene.objects)
        draw('id-front', -12, 2, (0, 0, .884), 1.94, (1050, 1620),
             head_turn=23, style='OBJECT', sheet=True)
        draw('id-back', 159, 2, (0, 0, .884), 1.94, (1050, 1620),
             head_turn=10, style='OBJECT', sheet=True)
        return

    draw('portrait', -38, 4, (0, -.005, 1.36), .94, (1080, 1500), head_turn=16,
         perspective=True)
    draw('head-bare', -38, 4, (0, -.019, 1.59), .36, (850, 930), head_turn=16,
         style='SINGLE', hide_hair=True)
    draw('profile-head', -87, 0, (0, .004, 1.586), .38, (850, 930), style='SINGLE')
    draw('sheet-front', -12, 2, (0, 0, .884), 1.94, (1050, 1620), head_turn=23, sheet=True)
    draw('sheet-back', 159, 2, (0, 0, .884), 1.94, (1050, 1620), head_turn=10, sheet=True)
    draw('front', 0, 0, (0, 0, .884), 1.94, (1050, 1500))
    draw('side', -90, 0, (0, 0, .884), 1.94, (1050, 1500))
    draw('back', 180, 0, (0, 0, .884), 1.94, (1050, 1500))
    draw('silhouette-front', 0, 0, (0, 0, .884), 1.94, (1050, 1500), style='SILHOUETTE')
    draw('silhouette-back', 180, 0, (0, 0, .884), 1.94, (1050, 1500), style='SILHOUETTE')
    draw('clay-front', -12, 2, (0, 0, .884), 1.94, (1050, 1500), head_turn=23, style='SINGLE', sheet=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--draft', action='store_true', help='Render the same compositions at half resolution')
    parser.add_argument('--shape-fit', action='store_true', help='Render V2 portrait colour and region-ID passes')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    args.output = args.output.resolve()
    args.output.mkdir(parents=True, exist_ok=True)
    render(args.source, args.output, args.draft, args.shape_fit)

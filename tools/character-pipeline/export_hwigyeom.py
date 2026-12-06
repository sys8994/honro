"""Export the Hwigyeom editing source to the production GLB."""

import argparse
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from export_seolo import header
from skinned_export import batch_skinned_meshes, reduce_fitted_face


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--full-mesh', action='store_true')
    parser.add_argument('--geometry-only', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    rig, = (obj for obj in bpy.context.scene.objects if obj.type == 'ARMATURE')
    rig.animation_data.action = None
    rig.animation_data.use_nla = True
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'MESH' and not obj.vertex_groups:
            bpy.data.objects.remove(obj, do_unlink=True)
    kept_clips = {track.name for track in rig.animation_data.nla_tracks}
    body = next(obj for obj in bpy.context.scene.objects if obj.name.startswith('Hwigyeom | fitted 07 body'))
    if not args.full_mesh and not body.get('face_fit_keep_existing_detail'):
        bpy.context.view_layer.objects.active = body
        reducer = body.modifiers.new('Export topology budget', 'DECIMATE')
        reducer.ratio = .62
        reducer.use_collapse_triangulate = True
        bpy.ops.object.modifier_move_up(modifier=reducer.name)
        bpy.ops.object.modifier_apply(modifier=reducer.name)
    if not args.full_mesh:
        reduce_fitted_face()
    batch_skinned_meshes(set(), 'Hwigyeom | body, hwando and scabbard')
    out = args.output.resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    temporary = out.with_name(out.stem + '.tmp.glb')
    bpy.ops.export_scene.gltf(filepath=str(temporary), export_format='GLB',
                             export_animation_mode='NLA_TRACKS', export_anim_slide_to_zero=True,
                             export_animations=not args.geometry_only,
                             export_optimize_animation_size=True, export_extras=False,
                             use_active_scene=True, use_renderable=True)
    glb = header(temporary)
    clips = [action['name'] for action in glb.get('animations', ())]
    if not args.geometry_only and (set(clips) != kept_clips or len(clips) != len(kept_clips)):
        raise ValueError(f'Missing or duplicate actions: {set(clips) ^ kept_clips}')
    nodes = {node['name'] for node in glb['nodes'] if 'name' in node}
    sockets = {'Sword', 'Sheath', 'SwordGrip', 'SwordTip', 'SwordEdge', 'SwordHeel',
               'SwordPalm', 'SheathPalm', 'SheathHold', 'SheathMouth', 'SwordStow'}
    if sockets - nodes or len(glb.get('skins', ())) != 1:
        raise ValueError(f'Invalid pose or socket export: {sockets - nodes}')
    temporary.replace(out)


if __name__ == '__main__':
    main()

"""Export the editable Seolo file as an embedded GLB for the current loader."""

import argparse
import json
import struct
import sys
from pathlib import Path

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from skinned_export import batch_skinned_meshes, reduce_fitted_face

EQUIPMENT={'SeoloBow','SeoloBowString','SeoloArrow','SeoloQuiver','Sash ties and charm'}


def header(path):
    with path.open('rb') as stream:
        magic, version, total, size, kind = struct.unpack('<4sIIII', stream.read(20))
        if (magic, version, total, kind) != (b'glTF', 2, path.stat().st_size, 0x4E4F534A):
            raise ValueError(f'Invalid GLB header: {path}')
        return json.loads(stream.read(size))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--batch-body', action='store_true')
    parser.add_argument('--optimize-keys', action='store_true')
    parser.add_argument('--without-extras',action='store_true',help='Omit Blender authoring properties from the active GLB')
    parser.add_argument('--geometry-only',action='store_true',help='Export the skin for a face replacement')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    source, output = args.input.resolve(), args.output.resolve()
    if output.suffix != '.glb' or not source.is_file():
        parser.error('Use an existing Blender input and a .glb output.')
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_name(output.stem + '.tmp.glb')

    bpy.ops.wm.open_mainfile(filepath=str(source))
    bpy.context.scene.render.fps = 24
    reduce_fitted_face()
    hands = next((part for part in bpy.context.scene.objects if part.get('authored_hand_skin')), None)
    if hands is not None:
        bpy.context.view_layer.objects.active = hands
        reducer = hands.modifiers.new('Hand surface export budget', 'DECIMATE')
        reducer.ratio = .38
        reducer.use_collapse_triangulate = True
        bpy.ops.object.modifier_move_up(modifier=reducer.name)
        bpy.ops.object.modifier_apply(modifier=reducer.name)
    if args.batch_body:
        batch_skinned_meshes(EQUIPMENT,'Seolo | skinned body')
    bpy.ops.export_scene.gltf(filepath=str(temporary), export_format='GLB',
                             export_animation_mode='NLA_TRACKS', export_anim_slide_to_zero=True,
                             export_animations=not args.geometry_only,
                             export_optimize_animation_size=args.optimize_keys, export_extras=not args.without_extras,
                             use_renderable=True, use_active_scene=True)
    data = header(temporary)
    clips = [clip['name'] for clip in data.get('animations',())]
    for required in (() if args.geometry_only else ('Idle', 'Draw', 'Hold', 'Release', 'Recover', 'Walk', 'Hurt', 'Death')):
        if clips.count(required) != 1:
            raise ValueError(f'Expected one {required} clip, got {clips}')
    nodes = {node.get('name') for node in data['nodes']}
    for required in ('Bow', 'Nock', 'Arrow', 'SeoloBowGrip', 'SeoloArrowTip', 'SeoloGripContact', 'SeoloDrawContact'):
        if required not in nodes:
            raise ValueError(f'Missing socket or bone: {required}')
    if not data['skins'] or not data['meshes']:
        raise ValueError('Export omitted skin or geometry.')
    if any(name and (name.startswith('IK ') or name.startswith('Pole ')) for name in nodes):
        raise ValueError('Authoring targets were exported with the deformation rig.')
    temporary.replace(output)
    print(f'{output}: {output.stat().st_size:,} bytes, {len(clips)} clips', flush=True)


if __name__ == '__main__':
    main()

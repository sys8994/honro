"""Export the editable caster scenes with the single campaign skin contract."""

import argparse
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from export_seolo import header
from skinned_export import batch_skinned_meshes


# Keep the release's collapse decisions when exporting an edited source.
# Convert the exact pre-edit points into displacement for the modifier.
# Artists still edit the actual shaped, full-resolution mesh.
HCE_REFERENCE = "HCE pre-edit points"


def optimize(mesh):
    bpy.context.view_layer.objects.active = mesh
    for modifier in tuple(mesh.modifiers):
        if modifier.type == 'SOLIDIFY':
            # Two-sided fabric retains the fold silhouettes without duplicate liners.
            mesh.modifiers.remove(modifier)
        elif modifier.type != 'ARMATURE':
            while mesh.modifiers[0] != modifier:
                bpy.ops.object.modifier_move_up(modifier=modifier.name)
            bpy.ops.object.modifier_apply(modifier=modifier.name)
    counts = mesh.name
    if counts.startswith('Skin | original hands'):
        ratio = .25
    elif counts.startswith('Skin |'):
        ratio = .46
    elif counts.startswith('Face Fit | eye'):
        ratio = .85
    elif counts.startswith(('Groom | fitted scalp','Groom | close tied knot')):
        ratio = .32
    elif counts.startswith(('Groom | forward parted','Groom | short side','Groom | low folded','Groom | ribbon knot')):
        ratio = .46
    elif counts.startswith(('Staff |','Gourd |','Bell |','Talisman |','Groom |')):
        ratio = 1
    else:
        ratio = .30
    edit = mesh.data.attributes.get(HCE_REFERENCE)
    has_edit = edit is not None
    if ratio < 1 and len(mesh.data.polygons) > 3:
        if edit:
            for vertex, entry in zip(mesh.data.vertices, edit.data):
                reference = entry.vector.copy()
                entry.vector = vertex.co - reference
                vertex.co = reference
            mesh.data.update()
        reducer = mesh.modifiers.new('Release topology budget', 'DECIMATE')
        reducer.ratio = ratio
        reducer.use_collapse_triangulate = True
        bpy.ops.object.modifier_move_up(modifier=reducer.name)
        bpy.ops.object.modifier_apply(modifier=reducer.name)
        if has_edit:
            edit = mesh.data.attributes.get(HCE_REFERENCE)
            if edit is None:
                raise ValueError(f"Release reducer lost HCE displacement for {mesh.name}")
            for vertex, entry in zip(mesh.data.vertices, edit.data):
                vertex.co += entry.vector
            mesh.data.update()
    if edit is not None:
        mesh.data.attributes.remove(edit)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    rig, = (obj for obj in bpy.context.scene.objects if obj.type=='ARMATURE')
    rig.animation_data.action = None
    rig.animation_data.use_nla = True
    kept = {track.name for track in rig.animation_data.nla_tracks}
    for obj in list(bpy.context.scene.objects):
        if obj.type != 'MESH':
            continue
        if not obj.vertex_groups:
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        optimize(obj)
    batch_skinned_meshes(set(), f'{rig.name.split(" | ")[0]} | actor surface')
    output = args.output.resolve()
    output.parent.mkdir(parents=True,exist_ok=True)
    temporary = output.with_name(output.stem + '.tmp.glb')
    bpy.ops.export_scene.gltf(filepath=str(temporary),export_format='GLB',
                             export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,
                             export_optimize_animation_size=True,use_active_scene=True,use_renderable=True)
    glb = header(temporary)
    clips = [action['name'] for action in glb['animations']]
    if set(clips) != kept or len(clips) != len(kept) or len(glb['skins']) != 1:
        raise ValueError(f'Invalid export animation/skin contract: {kept ^ set(clips)}')
    temporary.replace(output)


if __name__ == '__main__':
    main()

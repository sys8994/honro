from pathlib import Path
import argparse
import json
import math
import sys

import bpy
from mathutils import Vector

args = argparse.ArgumentParser()
args.add_argument('package', choices=['kaykit', 'gobkit'])
args.add_argument('--mode', choices=['probe', 'frames'], default='probe')
args.add_argument('--azimuth', type=float, default=15)
args.add_argument('--elevation', type=float, default=8)
args.add_argument('--repo', type=Path, default=Path('/workspace/honro-q3'))
args.add_argument('--source-dir', type=Path)
args.add_argument('--output-dir', type=Path, default=Path(__file__).resolve().parent)
opts = args.parse_args(sys.argv[sys.argv.index('--')+1:])
sys.path.insert(0, str(opts.repo / 'tools/character-pipeline'))
from rig_sampling import ActionSampler

output = opts.output_dir.resolve()
source_dir = (opts.source_dir or output.parent.parent / 'sources').resolve()
source = {
    'kaykit': source_dir / 'kaykit/Rig_Medium_CombatRanged.glb',
    'gobkit': source_dir / 'gobkit/Archer.glb'
}[opts.package]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
bpy.ops.import_scene.gltf(filepath=str(source))
rig = next(o for o in scene.objects if o.type == 'ARMATURE')
rig.animation_data.use_nla = False
mannequin_meshes = [o for o in scene.objects if o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)]
for custom_shape in [o for o in scene.objects if o.type == 'MESH' and o not in mannequin_meshes]:
    custom_shape.hide_render = True
    custom_shape.hide_viewport = True
sampler = ActionSampler(rig)
clip_names = {
    'kaykit': ['Ranged_Bow_Draw', 'Ranged_Bow_Aiming_Idle', 'Ranged_Bow_Release',
               'Ranged_Bow_Draw_Up', 'Ranged_Bow_Release_Up'],
    'gobkit': ['Attack', 'Special']
}[opts.package]

def sample(clip, frame):
    start, end = sampler.tracks[clip].action.frame_range
    sampler.sample(clip, (frame - start) / (end - start))
    bpy.context.view_layer.update()

def vec(v):
    return [round(x, 6) for x in v]

bounds = []
angles = {}
for clip in clip_names:
    start, end = map(round, sampler.tracks[clip].action.frame_range)
    angles[clip] = {'firstFrame': start, 'lastFrame': end, 'duration': (end - start)/30, 'frames': []}
    for frame in range(start, end+1):
        sample(clip, frame)
        if frame in {start, end, (start+end)//2}:
            depsgraph = bpy.context.evaluated_depsgraph_get()
            for obj in mannequin_meshes:
                posed = obj.evaluated_get(depsgraph)
                bounds.extend(posed.matrix_world @ Vector(c) for c in posed.bound_box)
        if opts.package == 'kaykit':
            names = ['head', 'chest', 'hips', 'upperarm.r', 'upperarm.l',
                     'lowerarm.r', 'lowerarm.l', 'wrist.r', 'wrist.l', 'hand.r', 'hand.l',
                     'handslot.r', 'handslot.l', 'foot.r', 'foot.l', 'toes.r', 'toes.l']
            points = {n: rig.matrix_world @ rig.pose.bones[n].head for n in names}
            vector = points['handslot.l'] - points['handslot.r']
            angles[clip]['frames'].append({
                'frame': frame,
                'seconds': (frame-start)/30,
                'handSlotSeparation': round(vector.length, 6),
                'handSlotAxisElevationDegrees': round(math.degrees(math.atan2(vector.z, math.hypot(vector.x,vector.y))), 3),
                'points': {name: vec(point) for name,point in points.items()}
            })
bounds_min = Vector(min(p[k] for p in bounds) for k in range(3))
bounds_max = Vector(max(p[k] for p in bounds) for k in range(3))
focus = (bounds_min + bounds_max)*0.5
extent = max(bounds_max - bounds_min)
print(f'POSED BOUNDS: {bounds_min=} {bounds_max=}', flush=True)

scene.world = bpy.data.worlds.new('Archery reference neutral background')
scene.world.color = (0.095, 0.113, 0.14)
scene.render.engine = 'BLENDER_WORKBENCH'
scene.render.resolution_x = 400 if opts.mode == 'frames' else 480
scene.render.resolution_y = 400 if opts.mode == 'frames' else 480
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'
shading = scene.display.shading
shading.light = 'STUDIO'
shading.color_type = 'SINGLE' if opts.package == 'kaykit' else 'TEXTURE'
shading.single_color = (0.65, 0.72, 0.80)
scene.display.render_aa = 'FXAA'
shading.show_cavity = True
shading.cavity_type = 'BOTH'
shading.show_shadows = True
shading.show_specular_highlight = False
shading.background_type = 'WORLD'
camera = bpy.data.objects.new('Archery reference camera', bpy.data.cameras.new('Archery reference camera'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = 'ORTHO'
camera.data.ortho_scale = extent*1.24
camera.data.clip_start = 0.0001

def cameraview(azimuth, elevation):
    az, el = map(math.radians, (azimuth,elevation))
    direction = Vector((math.sin(az)*math.cos(el), -math.cos(az)*math.cos(el), math.sin(el)))
    camera.location = focus + direction * extent*4
    camera.rotation_euler = (-direction).to_track_quat('-Z', 'Y').to_euler()

folder = output / opts.package
folder.mkdir(exist_ok=True)
if opts.mode == 'probe':
    (folder / 'sampling.json').write_text(json.dumps({
        'source': str(source),
        'viewCoordinateSystem': 'Blender Z up; -Y rest character forward; +X is the positive side of camera azimuth',
        'azimuthDefinition': '0 front toward -Y, +90 from +X, degrees',
        'elevationDefinition': '0 at camera target height, positive from above, degrees',
        'sourceFramesPerSecond': 30,
        'sampleSpace': 'Blender world units. Two hand-slot angle is a visual proxy with no bow prop.',
        'boundsMin': vec(bounds_min),
        'boundsMax': vec(bounds_max),
        'clips': angles
    }, indent=2)+'\n')

def render(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)

if opts.mode == 'probe':
    for azimuth in [0, 42, -40, 90]:
        cameraview(azimuth, 8)
        if opts.package == 'kaykit':
            probes = [('Ranged_Bow_Aiming_Idle', 20), ('Ranged_Bow_Draw_Up',40)]
        else:
            probes = [('Attack',frame) for frame in (10,22,34,46)]
        for clip, frame in probes:
            sample(clip, frame)
            render(folder / 'probe' / f'{clip}_{frame:03}_az{azimuth:+03}.png')
else:
    cameraview(opts.azimuth, opts.elevation)
    for clip in clip_names:
        start, end = map(round, sampler.tracks[clip].action.frame_range)
        for frame in range(start, end+1):
            sample(clip, frame)
            render(folder / 'frames' / clip / f'{frame:03}.png')

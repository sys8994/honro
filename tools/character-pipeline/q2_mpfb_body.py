from pathlib import Path
import bpy
import sys
from mathutils import Vector

output = Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

params = TargetService.get_default_macro_info_dict()
params.update(gender=1, age=.49, weight=.36, muscle=.54, proportions=.67)
params['race'] = {'asian': .85,'caucasian': .15,'african': 0}
body = HumanService.create_human(macro_detail_dict=params)
morphs = {
    'head/head-scale-horiz-decr': .12,
    'chin/chin-width-incr': .19,
    'chin/chin-prominent-incr': .13,
    'eyes/l-eye-height2-decr': .21, 'eyes/r-eye-height2-decr': .21,
    'eyes/l-eye-eyefold-convex': .16, 'eyes/r-eye-eyefold-convex': .16
}
for target, weight in morphs.items():
    TargetService.load_target(body, str(Path(sys.modules[TargetService.__module__].__file__).parents[1] / 'data' / 'targets' / (target + '.target.gz')), weight=weight)
bpy.context.view_layer.update()
rig = HumanService.add_builtin_rig(body, 'game_engine')
body.name = 'MPFB | Seolo authoring body'
rig.name = 'MPFB | fit rig'
z = [v.co.z for v in body.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices]
print('MORPHED BODY', len(z), min(z), max(z), len(rig.data.bones), tuple(body.location))
bpy.ops.wm.save_as_mainfile(filepath=str(output))

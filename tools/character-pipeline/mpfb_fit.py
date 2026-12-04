"""Generate one fitted MPFB body from explicit macro values and target weights."""

from pathlib import Path
import sys

import bpy


def fitted_body(macros, morphs, rig_preset):
    bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    defaults=TargetService.get_default_macro_info_dict()
    defaults.update(macros)
    body=HumanService.create_human(macro_detail_dict=defaults)
    targets=Path(sys.modules[TargetService.__module__].__file__).parents[1]/'data'/'targets'
    for name,weight in morphs.items():
        TargetService.load_target(body,str(targets/(name+'.target.gz')),weight=weight)
    bpy.context.view_layer.update()
    return body,HumanService.add_builtin_rig(body,rig_preset)

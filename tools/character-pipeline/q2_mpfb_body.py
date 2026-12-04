from pathlib import Path
import sys

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from mpfb_fit import fitted_body

output=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
params=dict(gender=1,age=.49,weight=.36,muscle=.54,proportions=.67,
            race={'asian':.85,'caucasian':.15,'african':0})
morphs={
    'head/head-scale-horiz-decr':.12,
    'chin/chin-width-incr':.19,
    'chin/chin-prominent-incr':.13,
    'eyes/l-eye-height2-decr':.21,'eyes/r-eye-height2-decr':.21,
    'eyes/l-eye-eyefold-convex':.16,'eyes/r-eye-eyefold-convex':.16,
}
body,rig=fitted_body(params,morphs,'game_engine')
body.name='MPFB | Seolo authoring body'
rig.name='MPFB | fit rig'
z=[v.co.z for v in body.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices]
print('MORPHED BODY',len(z),min(z),max(z),len(rig.data.bones),tuple(body.location))
bpy.ops.wm.save_as_mainfile(filepath=str(output))

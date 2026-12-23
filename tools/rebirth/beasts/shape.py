"""python shape.py <beast> [voxel]: quick clay view of the sculpt (work folder only)."""
import importlib, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__)); sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../seolo'))
from forge import *
from rig import Rig
from glb import quick
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
work = os.environ.get('BEAST_WORK', '/tmp/beasts')
os.makedirs(work, exist_ok=True)
kind = sys.argv[1]
mod = importlib.import_module(kind)
rig = Rig(f'{root}/topview/assets/characters3d/{getattr(mod, "rig", kind)}.glb')
t = time.time()
s = mod.solids(rig.names)
v, f = surface(s, *mod.bounds, float(sys.argv[2]) if len(sys.argv) > 2 else .008)
v, f = biggest(v, f, 30)
b, fl, ti = s.fields(v)
pal = np.array([[.42, .37, .32], [.45, .3, .27], [.12, .11, .1], [.5, .16, .15], [.05, .05, .05]])
quick(f'{work}/{kind}_clay.glb', [('clay', dict(v=v, f=f, c=ti @ pal), (1, 1, 1))] +
      [(f'x{i}', dict(v=p[0], f=p[1]), p[2]) for i, p in enumerate(getattr(mod, 'clay_extra', lambda: [])())])
print(kind, len(v), len(f), 'min', v.min(0).round(3), 'max', v.max(0).round(3), round(time.time()-t, 1), 's')

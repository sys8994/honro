#!/usr/bin/env python3
"""Rebuilds topview/assets/rebirth/props/props.glb.
  python textures.py; python stones.py    texture sets (once, ~3 min)
  python build.py               full GLB
  python build.py --only a,b    scratch GLB with these keys -> work/props/out/<first key>.glb"""
import importlib, sys, time
from kit import *

MODULES = ('cargo', 'stonework', 'timber', 'shrine', 'spirits', 'camp', 'post')


def registry():
    keys, budget, ao = {}, {}, {}
    for m in MODULES:
        try: mod = importlib.import_module(m)
        except ModuleNotFoundError as e:
            if e.name != m: raise
            continue
        keys |= mod.ALL; budget |= mod.BUDGET; ao |= getattr(mod, 'AO', {})
    return keys, budget, ao


def main():
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    keys, budget, ao = registry(); reset(); bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 2; materials(); obs = []; good = True
    # Geometry first: piles are settled by the physics engine, which clears the scene.
    geo = {(k, l): keys[k](l) for k in only or keys for l in range(len(budget[k]))}; reset(); materials()
    for k in only or keys:
        lods = len(budget[k])
        for lod in range(lods):
            t = time.time(); g = geo[k, lod]; good &= check(f'{k}__lod{lod}', g); opt = dict(ao.get(k, {})); bk = {q: opt.pop(q) for q in ('sharp', 'weighted') if q in opt}
            bake_ao(g, source=geo[k, 0] if lod else None, **opt); raw = g.tris(); ob = build(f'{k}__lod{lod}', g, decimate=budget[k][lod], **bk)
            if raw > budget[k][lod]: print(f'   decimated {raw} -> {budget[k][lod]}')
            report(ob); obs.append(ob); print(f'   {time.time() - t:.1f}s', flush=True)
    out = f'{WORK}/out/{only[0]}.glb' if only else os.path.join(ASSETS, 'props/props.glb'); obs2 = [o for o in obs if not only or '--lod1' in sys.argv or o.name.endswith('lod0')]
    if only and '--local' not in sys.argv:   # preview at the proportions of the placement
        import cargo
        for o in obs2:
            a = cargo.TRUE_AXES.get(o.name.split('__')[0])
            if a: o.scale = (a[0], a[2], a[1])
    if not good: print('WINDING ERRORS, see above')
    export_glb(out, obs2, quality=86)


if __name__ == '__main__': main()

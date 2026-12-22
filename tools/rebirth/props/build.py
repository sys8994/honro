#!/usr/bin/env python3
"""Rebuilds topview/assets/rebirth/props/props.glb.
Texture sets, only after a change to them (work/props/tex, about 6 min in all):
  node glyphs.cjs <work>/props/glyph   lettering masks
  python post.py                       guardian post, sculpted relief
  python stones.py                     field stones, clay, soil
  python textures.py                   the other sheets; reads the post
Geometry:
  python build.py [--out file.glb]     full GLB, 1.5 min; without the UNUSED keys, which the game never shows
  python build.py --only a,b [--lod1] [--local]   scratch GLB with these keys -> work/props/out/<first key>.glb"""
import importlib, sys, time
from kit import *

UNUSED = ('cargo_basket', 'cargo_crate', 'cargo_sack', 'firewood', 'plank_v1', 'plank_v2', 'plank_v3', 'plank_v4', 'bridge_post')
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
    keys, budget, ao = registry(); full = [k for k in keys if k not in UNUSED]; reset(); bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 2; materials(); obs = []; good = True
    # Geometry first: piles are settled by the physics engine, which clears the scene.
    geo = {(k, l): keys[k](l) for k in only or full for l in range(len(budget[k]))}; reset(); materials()
    for k in only or full:
        lods = len(budget[k])
        for lod in range(lods):
            t = time.time(); g = geo[k, lod]; good &= check(f'{k}__lod{lod}', g); opt = dict(ao.get(k, {})); bk = {q: opt.pop(q) for q in ('sharp', 'weighted') if q in opt}
            bake_ao(g, source=geo[k, 0] if lod else None, **opt); raw = g.tris(); ob = build(f'{k}__lod{lod}', g, decimate=budget[k][lod], **bk)
            if raw > budget[k][lod]: print(f'   decimated {raw} -> {budget[k][lod]}')
            report(ob); obs.append(ob); print(f'   {time.time() - t:.1f}s', flush=True)
    out = f'{WORK}/out/{only[0]}.glb' if only else sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(ASSETS, 'props/props.glb'); obs2 = [o for o in obs if not only or '--lod1' in sys.argv or o.name.endswith('lod0')]
    if only and '--local' not in sys.argv:   # preview at the proportions of the placement
        import cargo
        for o in obs2:
            a = cargo.TRUE_AXES.get(o.name.split('__')[0])
            if a: o.scale = (a[0], a[2], a[1])
    if not good: print('WINDING ERRORS, see above')
    export_glb(out, obs2, quality=86)


if __name__ == '__main__': main()

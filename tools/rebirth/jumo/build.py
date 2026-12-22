"""주모: assembles topview/assets/rebirth/characters/jumo-rebirth.glb from the simulated garments, body, hair and baked maps.

  python kit/sims first (see README header of skirts.py, jacket.py):  python skirts.py under chima apron; python jacket.py
  python build.py            geometry + maps from WORK/maps (python maps.py bakes them)
"""
import copy, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *


def garments(w):
    jk = Jacket(load('jacket')); jp = jacket_piece(w, jk, 20, 880, 1100); ps = [jp] + trims(w, jk) + cuffs(w, jk, jp); sk = skirts(w, jk)
    V, T, o = [], [], 0
    for v, f in [(jk.v, jk.f), (sk[1].HP, sk[1].Ht)] + [(q.P, q.tri) for q in ps if q.kind in ('git', 'dongjeong')]: V.append(v); T.append(f + o); o += len(v)
    return ps + sk + goreum(w, jk, (np.concatenate(V), np.concatenate(T))) + feet(w), jk


def slope(P, N, dx=.026, dy=.024):
    """space warp that lets the shoulders fall and draws them in; every layer moves alike, so nothing starts to intersect"""
    def f(p):
        x, y = np.abs(p[:, 0]), p[:, 1]; q = p.copy(); q[:, 0] -= np.sign(p[:, 0]) * dx * smooth(x, .09, .22) * smooth(y, 1.02, 1.26); q[:, 1] -= dy * smooth(x, .075, .20) * smooth(y, 1.10, 1.32); return q
    e = 1e-4; J = np.stack([(f(P + e * d) - f(P - e * d)) / (2 * e) for d in np.eye(3)], 2); M = np.einsum('vij,vj->vi', np.linalg.inv(J).transpose(0, 2, 1), N); return f(P), M / np.linalg.norm(M, axis=1, keepdims=True)


def write(w, parts, mats, path=OUT):
    """parts: (material, P, N, uv 0..1, tri, W, colour) in pose space; mats: name -> dict for Glb.material"""
    g = Glb(); rig = w.rig; tex = {}; mid = {}; bym = {}
    for p in parts: bym.setdefault(p[0], []).append(p)
    for k, m in mats.items():
        m = dict(m); q = m.pop('quality', 88)
        for s in ('color', 'normal', 'orm'):
            if m.get(s) is not None:
                if id(m[s]) not in tex: tex[id(m[s])] = g.image(m[s], q if s != 'normal' else 92)
                m[s] = tex[id(m[s])]
        mid[k] = g.material(name=k, **m)
    prims, count = [], {}
    for k in mats:
        ps = bym.get(k, [])
        if not ps: continue
        o, T = 0, []
        for p in ps: T.append(p[4] + o); o += len(p[1])
        c = lambda i: np.concatenate([p[i] for p in ps]); W = limit4(c(5)); n = c(2); z = np.linalg.norm(n, axis=1) < .5; n[z] = [0, 0, 1]; P, N = unskin(w.M, W, *slope(c(1), n)); T = np.concatenate(T)
        col = np.concatenate([np.broadcast_to(np.ones(3) if p[6] is None else np.asarray(p[6], float).reshape(-1, 3 if np.ndim(p[6]) != 1 or len(p[6]) == 3 else 1), (len(p[1]), 3)) for p in ps])
        prims.append(g.primitive(P, N, c(3), T, mid[k], W, col)); count[k] = len(T)
    # original nodes, skin and clip
    j, d = rig.j, rig.d; nodes = copy.deepcopy(j['nodes']); skin = copy.deepcopy(j['skins']); an = copy.deepcopy(j['animations'])
    kind = lambda i: j['accessors'][i]['type']
    skin[0]['inverseBindMatrices'] = g.add(accessor(j, d, skin[0]['inverseBindMatrices']), 'MAT4')
    for a in an:
        for s in a['samplers']: s['input'] = g.add(accessor(j, d, s['input']), kind(s['input']), None, True); s['output'] = g.add(accessor(j, d, s['output']), kind(s['output']))
    for n in nodes: n.pop('weights', None)
    g.save(path, nodes, j['scenes'][0]['nodes'], [{'name': 'jumo_skin', 'primitives': prims}], skin, an); print(count, sum(count.values()), os.path.getsize(path) // 1024, 'KiB'); return count


def assemble(w):
    """geometry of every material in pose space"""
    import hair, head, skin
    ps, jk = garments(w); band = [q for q in ps if q.kind in ('git', 'jacket')]; sh = np.nonzero((w.p[:, 1] > 1.24) & (w.p[:, 1] < 1.42) & (np.hypot(w.p[:, 0], w.p[:, 2] - .02) > .072))[0]; w.p[sh] = under_cloth(w.p[sh], *solid(band)); fa = np.nonzero((np.abs(w.v0[:, 0]) > .30) & (w.W[:, [w.rig.idx['handL'], w.rig.idx['handR']]].sum(1) < .05))[0]; w.p[fa] = under_cloth(w.p[fa], *solid(ps[:1]), .003, .018); hp, pin = hair.build(w); eyes = head.eyes(w); hp.append(head.lashes(w)); cloth = solid(ps); cover = [q for q in hp if q['name'] in ('sheet', 'bun')]; join = lambda L: solid([type('Q', (), q) for q in L])
    hv, ht = join(cover); occ = (np.concatenate([cloth[0], hv]), np.concatenate([cloth[1], ht + len(cloth[0])])); faces = head.body_skin(w, occ, ps, jk); vi, old, new, tri = skin.islands(w, faces)
    j = [w.rig.idx[a + b] for a in ('arm', 'fore') for b in 'LR']; t = np.nonzero((w.p[:, 1] > 1.0) & (np.abs(w.v0[:, 0]) < .16))[0]; w.W[t, w.rig.idx['core']] += w.W[np.ix_(t, j)].sum(1); w.W[np.ix_(t, j)] = 0            # chest under the collar stays with the torso
    return dict(ps=ps, hair=hp, pin=pin, eyes=eyes, skin=(vi, old, new, tri), cloth=cloth, cover=(hv, ht))


def stack(*s):
    V, T, o = [], [], 0
    for v, t in s: V.append(v); T.append(t + o); o += len(v)
    return np.concatenate(V), np.concatenate(T)


def cached(name, make, redo):
    """maps live in WORK/maps; rebuilt unless --keep=... names them"""
    import maps
    p = {k: f'{maps.MAPS}/{name}_{k}.png' for k in ('color', 'normal', 'orm')}
    if name in redo or not all(os.path.exists(q) for q in p.values()):
        for k, im in make().items(): im.save(p[k])
    return {k: Image.open(q) for k, q in p.items()}


def main():
    import time, maps, hair, head, skin
    t0 = time.time(); keep = next((a[7:].split(',') for a in sys.argv if a.startswith('--keep=')), []); redo = {'cloth', 'skin', 'hair', 'wood'} - set(keep); w = World(); g = assemble(w); print('geometry', round(time.time() - t0)); vi, old, new, tri = g['skin']; body = (w.p[:13380], w.tri[(w.tri < 13380).all(1)])
    ct = cached('cloth', lambda: maps.bake_cloth(w, g['ps'], stack((w.p[vi], tri), g['cover'])).images(), redo); print('cloth', round(time.time() - t0))
    st = cached('skin', lambda: skin.bake_skin(w, vi, old, new, tri, stack(body, g['cloth'], g['cover']), (w.v0[:13380], body[1])).images(), redo); ht = cached('hair', hair.textures, redo); wt = cached('wood', maps.wood, redo); print('maps', round(time.time() - t0))
    hw = np.zeros(15); hw[w.rig.idx['head']] = 1; one = lambda n: np.tile(hw, (n, 1)); S = np.array([hair.HW, hair.HH]); everything = Rays(*stack(body, g['cloth'], g['cover'])); parts = []
    shade = lambda P, N, lo, d=.14: lo + (1 - lo) * np.minimum(everything.ao(P + N * .001, N, 64, .0015, d), 1)          # neutral multiplier kept in the vertex colours
    for q in g['ps']: N = welded_normals(q.P, q.tri); parts.append(('RB_cloth_jumo', q.P, N, q.uv / A, q.tri, q.W, np.repeat(np.maximum(shade(q.P, N, .62), shade(q.P, -N, .62) * .9)[:, None], 3, 1)))
    parts.append(('RB_skin_jumo', w.p[vi], w.n[vi], new / skin.SK, tri, w.W[vi], np.repeat(np.where(np.abs(w.v0[vi][:, 0]) > .30, 1, shade(w.p[vi], w.n[vi], .72))[:, None], 3, 1)))
    for e in g['eyes']:
        a = np.repeat(shade(e['P'], e['N'], .38, .012)[:, None], 3, 1) if e['name'] == 'eye' else None; parts.append((f"RB_{e['name']}_jumo", e['P'], e['N'], e['uv'], e['tri'], one(len(e['P'])), a))
    for q in g['hair']: a = np.repeat(shade(q['P'], q['N'], .55, .05)[:, None], 3, 1) if q['name'] in ('sheet', 'bun') else None; parts.append(('RB_hair_jumo', q['P'], q['N'], q['uv'] / S, q['tri'], one(len(q['P'])), a))
    pin = g['pin']; parts.append(('RB_wood_jumo', pin['P'], pin['N'], pin['uv'], pin['tri'], one(len(pin['P'])), None))
    mats = dict(RB_cloth_jumo=dict(double=True, **ct), RB_skin_jumo=dict(**st), RB_hair_jumo=dict(double=True, cutoff=.40, **ht), RB_eye_jumo=dict(color=head.eye_texture(), rough=.30), RB_wood_jumo=dict(**wt), RB_cornea_jumo=dict(base=(.03, .02, .015, .16), rough=.05, blend=True))
    n = write(w, parts, mats); print('done', round(time.time() - t0)); return n


if __name__ == '__main__': main()

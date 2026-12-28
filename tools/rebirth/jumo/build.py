"""주모: builds topview/assets/rebirth/characters/jumo-rebirth.glb from the CC0 sources named in SOURCES.md.

  python build.py                            all maps and geometry from the approved drapes in drapes/ (2 to 5 minutes)
  python build.py --keep=skin,cloth,wood   reuse the named maps in WORK/maps (geometry only: about a minute). The cloth map
                                             belongs to one set of garment meshes: after a change to cloth.py, ties.py or shoes.py bake it again
  python build.py --sims                     simulate the garments again (about 20 minutes more): a valid but different set of folds
  JUMO_OUT=/path/x.glb python build.py       write somewhere else
  python validate.py                         compares the result with the original rig and looks for holes in the hands

body.py body, face and pose | kit.c, kit.py cloth solver, rays, rasteriser | skirts.py, jacket.py patterns and simulations
folds.py second drape of the 저고리 with Blender's cloth solver | rag.py the rag in her hands
cloth.py garments from the drapes | simplify.py folds into few triangles | ties.py 고름, apron band, strings, bow, gathered corner, rag | shoes.py 짚신, 버선
face.py hair.py her head, the knot of her hair | skin.py maps.py hands, cloth atlas | rig.py glTF reading and writing
"""
import copy, subprocess, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *


def garments(w):
    import shoes, ties
    jk = Jacket(load('jacket')).gather(w); tr = trims(w, jk); jp = jacket_piece(w, jk, tr); ps = [jp] + tr + cuffs(w, jk, jp); sk = skirts(w, jk); front = stack((jk.v, jk.f), (sk[1].HP, sk[1].Ht), (sk[0].HP, sk[0].Ht), *[(q.P, q.tri) for q in ps + sk if q.kind in ('git', 'dongjeong', 'band')])
    return ps + sk + ties.goreum(w, jk, front) + ties.rag(w) + shoes.feet(w), jk


def slope(P, N, dx=.042, dy=.030, hd=.07, up=.006):
    """space warp: lets the shoulders fall, draws them in and brings the head to the original height; every layer moves alike, so nothing starts to intersect"""
    def f(p):
        x, y = np.abs(p[:, 0]), p[:, 1]; q = p.copy(); q[:, 0] -= np.sign(p[:, 0]) * dx * smooth(x, .09, .22) * smooth(y, 1.02, 1.26); q[:, 1] -= dy * smooth(x, .075, .20) * smooth(y, 1.10, 1.32); b = smooth(y, 1.35, 1.43)[:, None]; return q + b * (hd * (q - [0, 1.36, .03]) + [0, up, 0])
    e = 1e-4; J = np.stack([(f(P + e * d) - f(P - e * d)) / (2 * e) for d in np.eye(3)], 2); M = np.einsum('vij,vj->vi', np.linalg.inv(J).transpose(0, 2, 1), N); return f(P), M / np.linalg.norm(M, axis=1, keepdims=True)


def write(w, parts, mats, path=OUT):
    """parts: (material, P, N, uv 0..1, tri, W, colour[, moves]) in pose space; mats: name -> dict for Glb.material"""
    g = Glb(); rig = w.rig; tex = {}; mid = {}; bym = {}
    for p in parts: bym.setdefault(p[0], []).append(p)
    for k, m in mats.items():
        m = dict(m); q = m.pop('quality', 88)
        for s in ('color', 'normal', 'orm'):
            if m.get(s) is not None:
                if id(m[s]) not in tex: tex[id(m[s])] = g.image(m[s], q if s != 'normal' else 92, name=f'{k}_{s}')          # the delivery pack (pack-glb.mjs) goes by these names
                m[s] = tex[id(m[s])]
        mid[k] = g.material(name=k, **m)
    import face; prims, living, count = [], [], {}
    for k in mats:
        ps = bym.get(k, [])
        if not ps: continue
        o, T = 0, []
        for p in ps: T.append(p[4] + o); o += len(p[1])
        c = lambda i: np.concatenate([p[i] for p in ps]); W = limit4(c(5)); n = c(2); z = np.linalg.norm(n, axis=1) < .5; n[z] = [0, 0, 1]; at = c(1); P, N = unskin(w.M, W, *slope(at, n)); T = np.concatenate(T)
        shift = [unskin(w.M, W, *slope(at + np.concatenate([p[7][m] for p in ps]), n))[0] - P for m in face.MOVES] if len(ps[0]) > 7 else ()
        col = np.concatenate([np.broadcast_to(np.ones(3) if p[6] is None else np.asarray(p[6], float).reshape(-1, 3 if np.ndim(p[6]) != 1 or len(p[6]) == 3 else 1), (len(p[1]), 3)) for p in ps])
        (living if len(shift) else prims).append(g.primitive(P, N, c(3), T, mid[k], W, col, shift)); count[k] = len(T)
    # original nodes, skin and clip
    j, d = rig.j, rig.d; nodes = copy.deepcopy(j['nodes']); skin = copy.deepcopy(j['skins']); an = copy.deepcopy(j['animations'])
    kind = lambda i: j['accessors'][i]['type']
    skin[0]['inverseBindMatrices'] = g.add(accessor(j, d, skin[0]['inverseBindMatrices']), 'MAT4')
    for a in an:
        for s in a['samplers']: s['input'] = g.add(accessor(j, d, s['input']), kind(s['input']), None, True); s['output'] = g.add(accessor(j, d, s['output']), kind(s['output']))
    for n in nodes: n.pop('weights', None)
    # what moves by itself is a mesh of its own beside the body
    body = next(i for i, n in enumerate(nodes) if 'mesh' in n); up = next((n for n in nodes if body in n.get('children', [])), None); roots = list(j['scenes'][0]['nodes']); (up['children'] if up else roots).append(len(nodes)); nodes.append({'name': 'jumo_face', 'mesh': 1, 'skin': nodes[body]['skin']})
    g.save(path, nodes, roots, [{'name': 'jumo_skin', 'primitives': prims}, {'name': 'jumo_face', 'primitives': living, 'weights': [0.] * len(face.MOVES), 'extras': {'targetNames': list(face.MOVES)}}], skin, an); print(count, sum(count.values()), os.path.getsize(path) // 1024, 'KiB'); return count


def assemble(w):
    """geometry of every material in pose space"""
    import face, skin
    ps, jk = garments(w); band = [q for q in ps if q.kind in ('git', 'jacket', 'inner')]; sh = np.nonzero((w.p[:, 1] > 1.24) & (w.p[:, 1] < 1.42) & (np.hypot(w.p[:, 0], w.p[:, 2] - .02) > .072))[0]; w.p[sh] = under_cloth(w.p[sh], *solid(band))
    fc = face.head(); own = fc['skin']; own['P'] = face.place(own['P']); fc['chest'] = face.chest(fc, w, skin.neck_line(ps)); q = fc['knot'][0]; cover = stack((own['P'], own['tri']), (q['P'], q['tri'])); vi, old, new, tri = skin.islands(w, skin.hands_skin(w, ps)); j = [w.rig.idx[a + b] for a in ('arm', 'fore') for b in 'LR']; t = np.nonzero((w.p[:, 1] > 1.0) & (np.abs(w.v0[:, 0]) < .16))[0]; w.W[t, w.rig.idx['core']] += w.W[np.ix_(t, j)].sum(1); w.W[np.ix_(t, j)] = 0            # chest under the collar stays with the torso
    return dict(ps=ps, face=fc, skin=(vi, old, new, tri), cloth=solid(ps), cover=cover)


def cached(name, make, redo):
    """maps live in WORK/maps; rebuilt unless --keep=... names them"""
    import maps
    p = {k: f'{maps.MAPS}/{name}_{k}.png' for k in ('color', 'normal', 'orm')}
    if name in redo or not all(os.path.exists(q) for q in p.values()):
        for k, im in make().items(): im.save(p[k])
    return {k: Image.open(q) for k, q in p.items()}


def simulate():
    """new drapes in WORK, in dependency order"""
    os.environ['JUMO_SIMS'] = '1'
    for cmd in (['skirts.py', 'under'], ['skirts.py', 'chima'], ['skirts.py', 'apron'], ['jacket.py'], ['folds.py'], ['rag.py']): subprocess.run([sys.executable, os.path.join(HERE, cmd[0])] + cmd[1:], check=True)


def main():
    import time, maps, face, skin
    if '--sims' in sys.argv: simulate()
    t0 = time.time(); keep = next((a[7:].split(',') for a in sys.argv if a.startswith('--keep=')), []); redo = {'cloth', 'skin', 'wood'} - set(keep); w = World(); g = assemble(w); print('geometry', round(time.time() - t0)); vi, old, new, tri = g['skin']; body = (w.p[:13380], w.tri[(w.tri < 13380).all(1)])
    ct = cached('cloth', lambda: maps.bake_cloth(w, g['ps'], stack((w.p[vi], tri[(w.p[vi][tri][:, :, 1] > 1.2).all(1)]), g['cover'])).images(), redo); print('cloth', round(time.time() - t0))
    st = cached('skin', lambda: skin.bake_skin(w, vi, old, new, tri, (w.v0[:13380], body[1])).images(), redo); wt = cached('wood', maps.wood, redo); print('maps', round(time.time() - t0))
    hw = np.zeros(15); hw[w.rig.idx['head']] = 1; one = lambda n: np.tile(hw, (n, 1)); low = w.W[:, [w.rig.idx[q + r] for q in ('fore', 'hand') for r in 'LR']].sum(1); everything = Rays(*stack((body[0], body[1][(low[body[1]] < .3).all(1)]), solid([q for q in g['ps'] if q.kind != 'rag']), g['cover']))        # without the hands and the rag: their shadow must not stay on the apron when she lifts them
    parts = []
    shade = lambda P, N, lo, d=.14: lo + (1 - lo) * np.minimum(everything.ao(P + N * .001, N, 64, .0015, d), 1)          # neutral multiplier kept in the vertex colours
    lo = lambda q: .80 if q.kind == 'apron' else .62
    for q in g['ps']: N = q.N if hasattr(q, 'N') else welded_normals(q.P, q.tri); parts.append(('RB_cloth_jumo', q.P, N, q.uv / A, q.tri, q.W, np.repeat(np.maximum(shade(q.P, N, lo(q)), shade(q.P, -N, lo(q)) * .9)[:, None], 3, 1)))
    parts.append(('RB_skin_jumo', w.p[vi], w.n[vi], new / skin.SK, tri, w.W[vi], np.repeat(np.where(np.abs(w.v0[vi][:, 0]) > .30, 1, shade(w.p[vi], w.n[vi], .72))[:, None], 3, 1)))
    # the head: it turns as one down to the jaw, the neck gives way to the chest below the collar
    fc = g['face']; own = fc['skin']; P = own['P']; k = smooth(P[:, 1], 1.378, 1.440); W = np.zeros((len(P), 15)); W[:, w.rig.idx['head']] = k; W[:, w.rig.idx['core']] = 1 - k; near = cKDTree(P); a = np.repeat(shade(P, own['N'], .70)[:, None], 3, 1); moves = lambda q: {m: q['moves'].get(m, 0) * face.K + np.zeros_like(q['P']) for m in face.MOVES}
    parts.append(('RB_face_jumo', P, own['N'], own['uv'], own['tri'], W, a, moves(own)))
    q = fc['chest']; G = q['P']; k = smooth(G[:, 1], 1.378, 1.440); V = np.zeros((len(G), 15)); V[:, w.rig.idx['head']] = k; V[:, w.rig.idx['core']] = 1 - k; parts.append(('RB_face_jumo', G, q['N'], q['uv'], q['tri'], V, np.repeat(shade(G, q['N'], .70)[:, None], 3, 1), moves(q)))
    for q in fc['lids']: G = face.place(q['P']); parts.append(('RB_face_jumo', G, q['N'], q['uv'], q['tri'], W[near.query(G)[1]], q['col'], moves(q)))
    for q in fc['mouth']: G = face.place(q['P']); parts.append(('RB_mouth_jumo', G, q['N'], np.zeros((len(G), 2)), q['tri'], one(len(G)), q['tone'], moves(q)))
    q, pin = fc['knot']; parts.append(('RB_hair_jumo', q['P'], q['N'], q['uv'], q['tri'], one(len(q['P'])), np.repeat(shade(q['P'], q['N'], .55, .05)[:, None], 3, 1))); parts.append(('RB_wood_jumo', pin['P'], pin['N'], pin['uv'], pin['tri'], one(len(pin['P'])), None))
    mats = dict(RB_cloth_jumo=dict(double=False, **ct), RB_skin_jumo=dict(quality=95, **st), RB_hair_jumo=dict(**fc['strands']), RB_wood_jumo=dict(**wt), RB_face_jumo=dict(quality=95, **fc['maps']), RB_mouth_jumo=dict(rough=.6))
    n = write(w, parts, mats); print('done', round(time.time() - t0)); return n


if __name__ == '__main__': main()

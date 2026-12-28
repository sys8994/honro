"""Compares jumo-rebirth.glb with the original jumo.glb: nodes, hierarchy, local TRS, skin, clip; checks attributes, budget and weights.
usage: python validate.py [glb]      exit code 1 on any mismatch"""
import sys
from rig import *


def open_edges(P, tri):
    """(edge ends, welded) edges that belong to one triangle only"""
    _, i, inv = np.unique((P / 2e-6).round(), axis=0, return_index=True, return_inverse=True); t = inv.ravel()[tri]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])]; e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); e, c = np.unique(e, axis=0, return_counts=True); return i[e[c == 1]]


def whole_hands(P, W, tri, rig):
    """no hole in either hand, on the wrist, or on the outer half of the forearm: the skin may end only far up inside the sleeve"""
    e = open_edges(P, tri); hand = W[:, [rig.idx['handL'], rig.idx['handR']]].sum(1); fore = W[:, [rig.idx['foreL'], rig.idx['foreR']]].sum(1); n = 0
    for s in 'LR':
        a, b = (np.linalg.inv(rig.ibm[rig.idx[k + s]])[:3, 3] if hasattr(rig, 'ibm') else rig.world(None)[rig.idx[k + s]][:3, 3] for k in ('fore', 'hand')); t = (P[e].mean(1) - a) @ (b - a) / ((b - a) @ (b - a)); side = (P[e].mean(1)[:, 0] > 0) == (b[0] > 0); n += (side & ((hand[e].max(1) > .001) | ((t > .60) & (fore[e].max(1) > .3)))).sum()
    return n


def main(path=OUT):
    a, da = read_glb(ORIG); b, db = read_glb(path); bad = []; ck = lambda ok, m: (print(('ok   ' if ok else 'FAIL ') + m), ok or bad.append(m))
    na, nb = a['nodes'], b['nodes']; ck([n['name'] for n in na] == [n['name'] for n in nb[:-1]] and nb[-1]['name'] == 'jumo_face', f'{len(na)} node names identical, same order, and the face'); ck(all([c for c in m.get('children', []) if c != len(na)] == n.get('children', []) for n, m in zip(na, nb)), 'hierarchy identical')
    ck(all(n.get(k) == m.get(k) for n, m in zip(na, nb) for k in ('translation', 'rotation', 'scale', 'matrix')), 'local TRS identical'); ck(a['scenes'][0]['nodes'] == [i for i in b['scenes'][0]['nodes'] if i != len(na)], 'scene roots identical')
    sa, sb = a['skins'], b['skins']; ck(len(sb) == 1 and sa[0]['joints'] == sb[0]['joints'] and sa[0].get('skeleton') == sb[0].get('skeleton'), 'one skin, same joints'); ck(np.array_equal(accessor(a, da, sa[0]['inverseBindMatrices']), accessor(b, db, sb[0]['inverseBindMatrices'])), 'inverse bind matrices identical')
    same = len(a['animations']) == len(b['animations'])
    for x, y in zip(a['animations'], b['animations']):
        same &= x['name'] == y['name'] and x['channels'] == y['channels']
        for s, t in zip(x['samplers'], y['samplers']): same &= s.get('interpolation') == t.get('interpolation') and all(np.array_equal(accessor(a, da, s[k]), accessor(b, db, t[k])) for k in ('input', 'output'))
    ck(same, 'clips identical: ' + ', '.join(x['name'] for x in b['animations'])); from face import MOVES; ck(not any('targets' in p for p in b['meshes'][0]['primitives']) and b['meshes'][1]['extras']['targetNames'] == list(MOVES) and all(len(p['targets']) == len(MOVES) for p in b['meshes'][1]['primitives']), 'the face, and only the face, has its moves')
    ck(set(b.get('extensionsUsed', [])) <= {'EXT_texture_webp'}, 'extensions: ' + str(b.get('extensionsUsed'))); ck(not any(k in b for k in ('cameras',)) and not b.get('extensions'), 'no cameras or lights')
    tot = 0; R = Rig(); M = R.skin(POSE); lo, hi = np.full(3, 9.), np.full(3, -9.); lb, hb = lo.copy(), hi.copy()
    for m in b['meshes']:
        for p in m['primitives']:
            q = {k: accessor(b, db, i) for k, i in p['attributes'].items()}; i = accessor(b, db, p['indices'])[:, 0]; n = len(i) // 3; tot += n; W = np.zeros((len(q['POSITION']), 15)); np.add.at(W, (np.arange(len(W))[:, None], q['JOINTS_0'].astype(int)), q['WEIGHTS_0']); s = W.sum(1); v = skin_points(M, W, q['POSITION'].astype(float)); lo = np.minimum(lo, v.min(0)); hi = np.maximum(hi, v.max(0)); lb = np.minimum(lb, q['POSITION'].min(0)); hb = np.maximum(hb, q['POSITION'].max(0))
            nl = np.linalg.norm(q['NORMAL'], axis=1); fin = all(np.isfinite(x).all() for x in q.values()); print(f"     {b['materials'][p['material']]['name']:16s} {n:6d} tris {len(s):6d} verts  uv {q['TEXCOORD_0'].min():.3f}..{q['TEXCOORD_0'].max():.3f}  colour {q['COLOR_0'].min() if 'COLOR_0' in q else 1:.2f}..  {sorted(q)}")
            ck(fin and abs(s - 1).max() < 1e-4 and abs(nl - 1).max() < 1e-3 and i.max() < len(s), '     finite, unit normals, weights sum to 1'); ck('COLOR_0' not in q or q['COLOR_0'].min() >= .35 or b['materials'][p['material']]['name'] in ('RB_face_jumo', 'RB_mouth_jumo'), '     vertex colour stays above .35 but for lashes and mouth')
            if 'skin' in b['materials'][p['material']]['name']: h = whole_hands(q['POSITION'].astype(float), W, i.reshape(-1, 3), R); ck(h == 0, f'     hands closed ({h} open edges on hands, wrists and outer forearms)')
            ck(all(b['accessors'][x]['componentType'] == 5126 for k, x in p['attributes'].items() if k != 'JOINTS_0'), '     float attributes')
    ck(35000 <= tot <= 60000, f'{tot} triangles'); print('     bounds in the Idle pose', lo.round(3), hi.round(3), ' bind', lb.round(3), hb.round(3)); print('     images', [b['images'][i].get('mimeType') for i in range(len(b['images']))], os.path.getsize(path), 'bytes'); return not bad


if __name__ == '__main__': sys.exit(0 if main(*sys.argv[1:]) else 1)

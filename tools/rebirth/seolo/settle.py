"""Pose-aware clean-up: skins the garments in sampled poses of the shipped motion pack and pushes a layer out where the layer below would cut through it.
poses.npz holds the bone matrices (written by  node poseview.cjs x.jpg <glb> --dump poses.json  and  settle.py poses.json)."""
import sys, json, os
from weights import *
HERE = os.path.dirname(os.path.abspath(__file__)); PF = f'{HERE}/poses.npz'


SKIP = ('sit', 'Death')                                                          # checked, but they do not drive the push


def pitch_hem(m, deg):
    """bone matrices with both hem bones turned about world X, as the engine does when he sits"""
    m = m.copy(); a = np.radians(deg); R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    for k in 'lr': j = JN.index(f'follow_hem_{k}'); m[j, :3, :3] = R @ m[j, :3, :3]
    return m


def matrices(skip=()):
    d = np.load(PF); B = np.stack([np.linalg.inv(JW[k]) for k in JN]); L = [(str(n), m.astype(float)) for n, m in zip(d['names'], d['m'])]; L += [('seat@0', pitch_hem(m, 25)) for n, m in L if n == 'sit@0']
    return [(n, m @ B) for n, m in L if not n.startswith(tuple(skip) or '-')]


def skin(v, w, M):
    B = np.einsum('ij,jkl->ikl', w, M); return np.einsum('ikl,il->ik', B[:, :3, :3], v) + B[:, :3, 3], B[:, :3, :3]


def cuts(v, w, under, gap, reach=.07, only=None, skip=SKIP):
    """for every vertex: the deepest cut over all poses and the matching push direction in the bind pose. under = (v, w, f)"""
    need, dirs, worst = np.zeros(len(v)), np.zeros((len(v), 3)), [''] * len(v); idx = np.arange(len(v)) if only is None else np.where(only)[0]
    for name, M in matrices(skip):
        p, R = skin(v[idx], w[idx], M); q, _ = skin(under[0], under[1], M); T = bvh(q, under[2])
        for a, i in enumerate(idx):
            h = T.find_nearest(Vector(p[a]), reach)
            if h[0] is None: continue
            n = np.array(h[1]); s = (p[a] - np.array(h[0])) @ n; e = p[a] - np.array(h[0]); l = np.linalg.norm(e)
            if l > 1e-6 and abs(s) < .5 * l: continue                              # beyond the border of the lower layer
            if gap - s > need[i]: need[i] = gap - s; dirs[i] = np.linalg.solve(R[a], n); worst[i] = name
    return need, unit(dirs + 1e-9), worst


def push_out(v, w, under, gap, n=3, cap=.05, only=None, radius=.045, log=''):
    """the push is spread over all neighbours at the same angle and height, so nested layers stay nested"""
    v = v.copy(); v0 = v.copy()
    for it in range(n):
        need, d, worst = cuts(v, w, under, gap, only=only); hit = need > gap * .5
        k = need - gap; print(f'{log} pass {it}: cut {int((k > 0).sum())} of {len(v)}, deepest {max(k.max(), 0) * 1000:.0f} mm', {n_: worst.count(n_) for n_ in sorted(set(np.array(worst)[k > .004].tolist()))}, flush=True)
        if not hit.any(): break
        rad = unit(v * [1, 0, 1] + [0, 0, .004]); amt = need / np.clip((d * rad).sum(1), .45, 1); t = cKDTree(np.c_[np.arctan2(v[hit][:, 0], v[hit][:, 2]) * .19, v[hit][:, 1]]); D = np.zeros(len(v)); q = np.c_[np.arctan2(v[:, 0], v[:, 2]) * .19, v[:, 1]]
        for i, L in enumerate(t.query_ball_point(q, radius)):
            if L: r = np.linalg.norm(t.data[L] - q[i], axis=1); D[i] = (amt[hit][L] * np.clip(1 - (r / radius) ** 2, 0, 1)).max()
        A = cKDTree(q); D = np.minimum(D, .02); L2 = A.query_ball_point(q, radius * .7); D = np.array([D[l].mean() for l in L2]) * 1.15
        v = v + rad * D[:, None]; off = ((v - v0) * rad).sum(1); v -= rad * np.maximum(off - cap, 0)[:, None]
    return v


def renormal(n, v0, v1, f): return unit(n + normals(v1, f) - normals(v0, f))


if __name__ == '__main__' and len(sys.argv) > 1:
    d = json.load(open(sys.argv[1]))['poses']; names = list(d); np.savez_compressed(PF, names=np.array(names), m=np.array([[np.array(d[n][k]).reshape(4, 4).T for k in JN] for n in names], np.float32)); print(len(names), 'poses', os.path.getsize(PF))

"""H04 head -> H2 head: restored focus, closed lips, tear ducts, new lashes.   python face.py <in dir> <out dir>
in: head_fin.npz face_fin.npz (H04, never written)   out: head.npz hairs.npz"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from express import Face, brows, lids, ax
from scipy.spatial import cKDTree
from scipy.interpolate import LinearNDInterpolator
N = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
CALM = dict(inner=-1.7, mid=-1.25, outer=-.1, pinch=1.05, up=-.75, low=.45)       # the resting face: alert, not angry; the rest of the frown belongs to aiming


def calm(F):
    c = CALM; T = {**brows(c['inner'], c['mid'], c['outer'], c['pinch']), **lids(c['up'], c['low'], (.25, -.15))}
    for k, s in ((48, 1), (54, -1)): T[k] = (0, -.35, None)                       # the approved mouth: level, corners a touch down
    return F.solve(T)


def canthus(V, L):
    """tear duct: a small moist mound in the pocket between lids and eyeball, with the fold of the conjunctiva beside it"""
    P, Q, n = [], [], 0
    for c, o in ((39, 36), (42, 45)):
        a = N(L[o] - L[c]); a0 = L[c]; up = np.array([0, 0, 1.]); a = N(a - up * (a @ up)); d = np.cross(a, up); d *= np.sign(d[1])   # d points into the head
        u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 20, False), np.linspace(.02, np.pi - .02, 11), indexing='ij')
        S = np.stack([np.cos(v), np.sin(v) * np.cos(u), np.sin(v) * np.sin(u)], -1)
        lump = 1 + .07 * np.sin(5 * u + 3 * v) * np.sin(v)
        X = a0 + a * .0034 + d * .0022 + up * -.0003 + (S[..., :1] * .0030 * a + S[..., 1:2] * .0016 * up + S[..., 2:] * .0019 * d) * lump[..., None]
        X = X.reshape(-1, 3); i = np.arange(20)[:, None] * 11 + np.arange(10)[None]; j = ((np.arange(20) + 1) % 20)[:, None] * 11 + np.arange(10)[None]
        Q.append(np.stack([i, i + 1, j + 1, j], -1).reshape(-1, 4) + n); P.append(X); n += len(X)
    return np.concatenate(P), np.concatenate(Q)


def lashes(F, V, L, rng):
    """upper: dense at the root line, short, swept down and out, so the lid closes with a dark edge; lower: few and fine"""
    M = F.M; sock = M.mask('eye_sockets'); skin = M.mask('skin_exterior'); q = M.quads; E = np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]])
    rim = np.unique(np.concatenate([E[skin[E[:, 0]] & sock[E[:, 1]], 0], E[skin[E[:, 1]] & sock[E[:, 0]], 1]])); out = {}
    for s, c0, c1 in ((-1, 36, 39), (1, 45, 42)):
        o, i = L[c0], L[c1]; r = rim[np.linalg.norm(V[rim] - (o + i) / 2, axis=1) < .03]; e = N(i - o); h = (V[r] - o) @ e; z = V[r][:, 2] - (o[2] + (i[2] - o[2]) * np.clip(h / np.linalg.norm(i - o), 0, 1))
        for up in (1, 0):
            k = np.argsort(h); sel = (z[k] > .0002) if up else (z[k] < -.0002); P = V[r][k][sel]; hh = h[k][sel]; u = (hh - hh.min()) / np.ptp(hh); u, ix = np.unique(u, return_index=True); P = P[ix]
            for row, n, ln0, rad in (((0, 230, 1., .000050), (1, 150, .62, .000042)) if up else ((0, 74, .50, .000026),)):
                x = np.sort(rng.uniform(.02, .80 if up else .70, n)); p = np.stack([np.interp(x, u, P[:, c]) for c in range(3)], 1); a = 1 - x
                clump = np.cumsum(rng.random(n) < (.36 if up else .5)); fan = np.stack([s * (.02 + .95 * (a - .38)), np.full(n, -1.), np.full(n, -.42 if up else -.30)], 1)
                m = np.array([fan[clump == j].mean(0) + rng.normal(size=3) * [.22, .05, .10] if (clump == j).any() else fan[0] for j in range(clump.max() + 1)])[clump]; d = N(fan * .35 + m * .65 + rng.normal(size=(n, 3)) * .05)
                ln = ln0 * (.0046 + .0024 * np.sin(np.pi * np.clip(a * .72 + .12, 0, 1))) * rng.uniform(.62, 1.12, n); curl = np.stack([s * .16 * a, np.full(n, .04), np.full(n, .44 if up else -.22)], 1)
                p = p + np.stack([rng.normal(size=n) * .0001, -.0001 - rng.random(n) * .0004 - row * .0003, rng.normal(size=n) * .00012 + (.0001 if up else -.0002) + row * .00022], 1)
                t = np.linspace(0, 1, 10)[None, :, None]; H = p[:, None] + (d[:, None] * t + curl[:, None] * t * t) * ln[:, None, None]
                R = rad * rng.uniform(.75, 1.15, n)[:, None] * (1 - .88 * np.linspace(0, 1, 10)[None] ** 1.25); out.setdefault('u' if up else 'l', []).append((H, R))
    return {k: (np.concatenate([a for a, _ in v]), np.concatenate([b for _, b in v])) for k, v in out.items()}


if __name__ == '__main__':
    src, dst = sys.argv[1:3]; F = Face(src + '/head_fin.npz'); D = dict(F.D); e = calm(F); F.report('calm', e); dv, ds = F.delta(e)
    H = dict(np.load(src + '/face_fin.npz')); sv0 = D['sv']; us = np.unique(D['sq']); tr = cKDTree(sv0[us])
    D['v'] = D['v'] + dv; D['sv'] = sv0 + ds; L = ax(F.M.landmarks68(F.V0 + np.tensordot(e, F.B, 1))) - ax(F.L0) + D['lm68']; D['lm68'] = L; D['expression'] = F.e0 + e
    # hairs ride on the skin they grow from: offset of the root, plus the local turn
    def ride(P):
        d, i = tr.query(P[:, 0], k=6); w = 1 / (d + 2e-4); w /= w.sum(1, keepdims=True); return P + (ds[us[i]] * w[..., None]).sum(1)[:, None]
    out = {}
    for k in ('brow', 'stubble', 'vellus'): out[k + '_p'] = ride(H[k + '_p']).astype(np.float32); out[k + '_r'] = H[k + '_r']
    la = lashes(F, D['v'], L, np.random.default_rng(5))
    for k, (P, R) in la.items(): out[f'lash{k}_p'] = P.astype(np.float32); out[f'lash{k}_r'] = R.astype(np.float32)
    D['duct_v'], D['duct_q'] = canthus(D['v'], L); os.makedirs(dst, exist_ok=True); np.savez(dst + '/head.npz', **D); np.savez(dst + '/hairs.npz', **out); print({k: v.shape for k, v in out.items() if k.endswith('_p')})

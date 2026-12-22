"""The cotton cloth she is wringing: pinched in her closed left hand, a crumpled fold spills over the index finger, the rest hangs below
the fist in a few soft folds of uneven length. Two sectors of a square cloth are settled with the XPBD solver against both hands.
Writes WORK/sim_rag.npz (approved drape: drapes/sim_rag.npz)."""
import os, sys
import numpy as np
from scipy.ndimage import gaussian_filter1d as g1
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *

UPPER = dict(rows=24, cols=73, span=np.radians(230), r0=.0100, r1=.080, corner=.16, turn=.6, cone=(22, 40), seed=3)
LOWER = dict(rows=42, cols=105, span=np.radians(165), r0=.0110, r1=.142, corner=.22, turn=1.15, cone=(15, 24), seed=8)


def fist(w):
    """axis of the hole in her closed left hand: upper end (thumb side), lower end, direction downwards"""
    pt = lambda n, k='head': (w.X[n] @ np.r_[w.B[n][k], 1])[:3]; q = np.array([[pt(f'finger{i}-{j}.L') for j in (1, 2, 3)] + [pt(f'finger{i}-3.L', 'tail')] for i in (2, 3, 4, 5)]); c = (q[:, 1] * .8 + q[:, 2] + q[:, 3] * .7 + q[:, 0] * .5) / 3.; ax = c[3] - c[0]; ax /= np.linalg.norm(ax); return c, ax


def hand_points(w):
    """dense samples of both hands and forearms with outward normals"""
    ix = w.rig.idx; low = w.W[:, [ix[a + b] for a in ('hand', 'fore') for b in 'LR']].sum(1); t = w.tri[(w.tri < 13380).all(1)]; t = t[(low[t] > .5).all(1)]; b = np.array([(i, j, 3 - i - j) for i in range(4) for j in range(4 - i)]) / 3.; P = np.einsum('bk,tka->tba', b, w.p[t]).reshape(-1, 3); n = w.n / np.linalg.norm(w.n, axis=1, keepdims=True); N = np.einsum('bk,tka->tba', b, n[t]).reshape(-1, 3); _, i = np.unique((P / .0016).round(), axis=0, return_index=True); N = N[i]; return P[i], N / np.linalg.norm(N, axis=1, keepdims=True)


def sector(o, path, s):
    """gathered cone of cloth round a path (metres from the pinch -> direction); rest lengths are those of the flat cloth"""
    nr, nc = s['rows'], s['cols']; rng = np.random.default_rng(s['seed']); f = np.linspace(-.5, .5, nc); phi = f * s['span']; edge = s['r1'] * (1 + s['corner'] * np.cos(4 * phi + s['turn']) + .05 * np.sin(7 * phi + 1)); u = np.linspace(0, 1, nr)[:, None]; R = s['r0'] + (edge - s['r0'])[None] * u; flat = np.stack([R * np.cos(phi), R * np.sin(phi), 0 * R], -1)
    C = [np.array(o, float)]; ds = (R.mean(1)[1:] - R.mean(1)[:-1]); D = np.array([path(k) for k in np.cumsum(np.r_[0, ds])]); D /= np.linalg.norm(D, axis=1, keepdims=True)
    for d, e in zip(D[1:], ds): C.append(C[-1] + d * e)
    C = np.array(C); half = np.radians(np.interp(u[:, 0], [0, 1], s['cone'])); a = f * np.radians(330) + .4; wave = np.sin(np.cumsum(rng.uniform(.6, 1.5, nc)) * 2 * np.pi * 5 / nc); G = np.zeros((nr, nc, 3)); x0 = np.array([1., .1, .2])
    for i in range(nr):
        d = D[i]; x = x0 - d * (x0 @ d); x /= np.linalg.norm(x); y = np.cross(d, x); r = .0050 + (R[i] - s['r0']) * np.tan(half[i]); r = r * (1 + .22 * wave * smooth(u[i], 0, .4)); lag = (R[i] - R[i].mean())[:, None] * d * .8; G[i] = C[i] + x * (np.cos(a) * r)[:, None] + y * (np.sin(a) * r)[:, None] + lag
    return G, flat


def settle(G, flat, cp, cn, frames, log, pins=2, **kw):
    nr, nc = G.shape[:2]; c = Cloth(G.reshape(-1, 3), flat.reshape(-1, 3)); I = np.arange(nr * nc).reshape(nr, nc)

    def pair(dr, dc): a = I[:nr - dr, max(0, -dc):nc - max(0, dc)]; b = I[dr:, max(0, dc):nc - max(0, -dc)]; return a.ravel(), b.ravel()
    c.add(*pair(0, 1), 0., 0); c.add(*pair(1, 0), 0., 0); c.add(*pair(1, 1), 4e-6, 0); c.add(*pair(1, -1), 4e-6, 0)
    for k, a in ((2, 1.2e-5), (4, 3e-5), (8, 2e-4)): c.add(*pair(0, k), a, 1); c.add(*pair(k, 0), a * .7, 1)
    for e in (I[-1], I[:, 0], I[:, -1]): c.add(e[:-4], e[4:], 3e-5, 1)
    c.done(np.arange(nr * nc) // nc); c.w[:pins * nc] = 0; from skirts import relax
    for f in range(frames): c.step(cp, cn, **kw)
    return relax(c, 2).reshape(G.shape)


def drape(w=None):
    w = World() if w is None else w; c, ax = fist(w); hp, hn = hand_points(w); top, end = c[0] - ax * .015, c[3] + ax * .010; k = dict(th=.0016, reach=.012, mu=.9, self_r=.0030, damp=2.2, sub=16); out = np.array([.42, .30, 1.]); out = out / np.linalg.norm(out)
    up = lambda s: -ax * 1.2 * np.exp(-s / .016) + out * (1 - np.exp(-s / .016)); dn = lambda s: ax * np.exp(-s / .02) + np.array([.05, -1., .10]) * (1 - np.exp(-s / .02)); res = {}
    d = load('apron'); G = clear_of_arms(w, d['v'].astype(float), int(d['nr']), int(d['nc'])); f = split_quads(G, grid_tri(int(d['nr']), int(d['nc']))); f, n = outward(G, f); m = (G[:, 1] > .60) & (G[:, 1] < .96); ap, an = G[m], n[m]; cp, cn = np.concatenate([hp, ap]), np.concatenate([hn, an])
    for name, o, path, s, fr in (('upper', top, up, UPPER, 70), ('lower', end, dn, LOWER, 110)): G, flat = sector(o, path, s); q = settle(G, flat, cp, cn, fr, name, **k); res[name] = q.astype(np.float32); print(name, 'rows', q.shape, 'y', q[..., 1].min().round(3), q[..., 1].max().round(3), flush=True)
    np.savez(WORK + '/sim_rag.npz', **res); return res


if __name__ == '__main__': drape()

"""속치마, 치마 (pulled up through the apron string at her left) and 행주치마: pleats are laid out by hand, then settled with
the XPBD solver in Idle pose space. Writes WORK/sim_{under,chima,apron}.npz"""
import os, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
from kit import *

CORD = 1.016     # height of the apron string round the waist: skirt and apron hang from here
TUCK = np.radians(88)       # where the skirt is hitched up (angle from the front towards her left)
LIFT = .370                 # metres of cloth pulled up through the string there


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# support = her body with the under-layers: waist, hips and thighs; the cloth below hangs freely
_Y = [.05, .13, .30, .50, .66, .78, .86, .95, 1.016, 1.08, 1.15, 1.22]
_X = [.224, .222, .218, .214, .212, .204, .192, .168, .148, .138, .146, .155]
_F = [.168, .167, .165, .163, .160, .153, .151, .149, .146, .143, .146, .150]
_B = [.152, .151, .149, .147, .146, .144, .137, .092, .062, .058, .062, .068]


def support(y, th, grow=0.):
    a, f, b = (np.interp(y, _Y, q) + grow for q in (_X, _F, _B)); c = np.cos(th); return a * np.sin(th), np.where(c > 0, f, b) * c


def support_points(grow=0., lo=.06, n=150, m=120):
    th, y = np.meshgrid(np.arange(n) * 2 * np.pi / n, np.linspace(1.24, lo, m)); x, z = support(y, th, grow)
    p = np.stack([x, y, z], -1).reshape(-1, 3); f = quads(grid_faces(m, n, True))[:, ::-1]
    nn = vertex_normals(p, f); s = np.sign((nn * (p * [1, 0, 1])).sum(1).mean()); return p, nn * s


def wrap(a): return (a + np.pi) % (2 * np.pi) - np.pi


class Pleats:
    """a gathered tube: every pleat owns a sector of the waist and a share of the cloth; its depth follows from the two"""
    def __init__(self, n, seed, per=22, front=1.12, back=1.9, hem=1.5, fronthem=1.35, spread=62., hitch=0.):
        rng = np.random.default_rng(seed); w = rng.uniform(.66, 1.45, n); e = np.r_[0, np.cumsum(w)] / w.sum() * 2 * np.pi; self.n, self.per = n, per
        self.e0 = e + rng.uniform(-.02, .02); self.e1 = self.e0 + np.r_[(d := rng.uniform(-.07, .07, n)), d[0]]; mid = wrap((self.e0[1:] + self.e0[:-1]) / 2); f = 1 - smooth(np.abs(mid), np.radians(spread - 14), np.radians(spread + 14))
        j = rng.uniform(.80, 1.25, n); self.r0 = 1 + (np.where(f > 0, 0, 0) + (1 - f) * (back - 1) + f * (front - 1)) * j; self.r1 = 1 + ((1 - f) * (hem - 1) + f * (fronthem - 1)) * rng.uniform(.75, 1.3, n); calm = .62 * np.exp(-(wrap(mid - TUCK) / np.radians(70)) ** 4) * (hitch); self.r0 = 1 + (self.r0 - 1) * (1 - calm); self.r1 = 1 + (self.r1 - 1) * (1 - calm); self.lean = rng.uniform(-.35, .35, n); self.sag = rng.uniform(.75, 1.25, n)

    def ring(self, y, t, gap, flare):
        """points of one ring (n*per, 3); t 0 waist .. 1 hem"""
        e = self.e0 + (self.e1 - self.e0) * t; u = np.arange(self.per) / self.per; m = 160; f = np.linspace(0, 1, m + 1); a = e[:-1, None] + np.diff(e)[:, None] * f[None]; x, z = support(y, a, gap + flare * t ** 1.15); r = np.hypot(x, z)
        base = np.stack([x, z], -1); out = base / r[..., None]; tan = np.stack([out[..., 1], -out[..., 0]], -1); wave = np.sin(np.pi * f) ** .85; skew = np.sin(2 * np.pi * f); L0 = np.linalg.norm(np.diff(base, axis=1), axis=2).sum(1); want = L0 * (self.r0 + (self.r1 - self.r0) * smooth(t, 0, .8)); lo, hi = np.zeros(self.n), np.full(self.n, .12)

        def curve(A):
            A = A[:, None, None]; return base + out * (A * wave[None, :, None]) + tan * (A * (self.lean[:, None] * wave[None] - .20 * skew[None])[..., None])
        for _ in range(24):
            A = (lo + hi) / 2; L = np.linalg.norm(np.diff(curve(A), axis=1), axis=2).sum(1); lo, hi = np.where(L < want, A, lo), np.where(L < want, hi, A)
        C = curve((lo + hi) / 2); s = np.concatenate([np.zeros((self.n, 1)), np.cumsum(np.linalg.norm(np.diff(C, axis=1), axis=2), 1)], 1); s /= s[:, -1:]
        q = np.concatenate([np.stack([np.interp(u, s[i], C[i, :, k]) for k in (0, 1)], 1) for i in range(self.n)]); return np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], 1)

    def angles(self): return np.concatenate([self.e0[i] + (self.e0[i + 1] - self.e0[i]) * np.arange(self.per) / self.per for i in range(self.n)])


def pleated(pl, top, L, V0, nr, gap, flare):
    """grid (nr, nc, 3) of the hanging tube and the cloth coordinate V (nr, nc) of every vertex: V0 metres are already pulled through at the top"""
    nc = pl.n * pl.per; t = np.linspace(0, 1, nr); G = np.zeros((nr, nc, 3)); V = V0[None] + (L - V0)[None] * t[:, None]; ys = np.linspace(top, top - L, 60); R = np.stack([pl.ring(y, k, gap, flare) for y, k in zip(ys, np.linspace(0, 1, 60))])
    q = np.clip((V - V0[None]) / L, 0, 1) * 59; i = np.minimum(q.astype(int), 58); f = (q - i)[..., None]; c = np.arange(nc)[None]; return R[i, c] * (1 - f) + R[i + 1, c] * f, V


def tube_cloth(G, V, memory=(2e-5, 3e-4), fade=2.2, bend=((2, 3e-6), (4, 8e-6), (8, 8e-5)), closed=True, shear=2e-6, part=1., hem=False):
    """cloth whose widths come from the laid-out pleats and whose lengths come from V; pleats keep a memory that weakens towards the hem"""
    nr, nc = V.shape; c = Cloth(G.reshape(-1, 3)); I = np.arange(nr * nc).reshape(nr, nc); wid = np.linalg.norm(np.roll(G, -1, 1) - G, axis=2)

    def pairs(dr, dc):
        a = I[:nr - dr]; b = np.roll(I, -dc, 1)[dr:]
        if not closed: a, b = (a[:, :nc - dc], b[:, :nc - dc]) if dc >= 0 else (a[:, -dc:], b[:, -dc:])
        return a.ravel(), b.ravel()

    def length(a, b, dc):
        i, j, k, l = a // nc, a % nc, b // nc, b % nc; du = sum((wid[i, (j + s) % nc] + wid[k, (j + s) % nc]) / 2 for s in range(dc)) if dc > 0 else sum((wid[i, (j - 1 - s) % nc] + wid[k, (j - 1 - s) % nc]) / 2 for s in range(-dc)) if dc < 0 else 0.; return np.hypot(du, V[i, j] - V[k, l])
    for dr, dc, a_ in ((0, 1, 0.), (1, 0, 0.), (1, 1, shear), (1, -1, shear)): a, b = pairs(dr, dc); c.add(a, b, a_, 0, length(a, b, dc))
    for k, a_ in bend: a, b = pairs(0, k); c.add(a, b, a_ * 6, 1, length(a, b, k))
    for k, a_ in ((2, 1e-6), (5, 2e-6), (12, 5e-6), (24, 2e-5)): a, b = pairs(k, 0); c.add(a, b, a_, 1, length(a, b, 0))
    if hem:                                                    # the hem is doubled over: it draws a smooth line
        for r in (nr - 1, nr - 3):
            for k in (4, 9): a, b = I[r], np.roll(I[r], -k); c.add(a, b, 1.5e-6 * k, 1, length(a, b, k))
    X = G.reshape(-1, 3); t = np.linspace(0, 1, nr)
    for k in (3, 6, 11):                                       # gathers keep their curl
        a, b = pairs(0, k); s = t[a // nc]; m = s <= part; a, b, s = a[m], b[m], s[m]; c.add(a, b, memory[0] * (memory[1] / memory[0]) ** np.minimum(s * fade, 1), 0, np.linalg.norm(X[a] - X[b], axis=1))
    for r in range(4, nr):                                      # nobody gets further from the string than the cloth is long
        a = np.arange(nc); b = r * nc + a; c.add(a, b, 0., 2, (V[r] - V[0]) * 1.004)
    c.done(np.arange(nr * nc) // nc); c.w[:nc] = 0; return c


def relax(c, n=4, k=None):
    """remove solver noise: a few Taubin passes over the structural edges (pins stay)"""
    k = c.c[(c.t == 0) & (c.a == 0)] if k is None else k; x = c.x.copy(); cnt = np.bincount(k.ravel(), minlength=len(x))[:, None]
    for i in range(2 * n):
        s = np.zeros_like(x); np.add.at(s, k[:, 0], x[k[:, 1]]); np.add.at(s, k[:, 1], x[k[:, 0]]); d = s / cnt - x
        x += d * (.55 if i % 2 == 0 else -.57) * (c.w > 0)[:, None]
    return x


def run(c, frames, colliders, log, every=20, **kw):
    t = time.time(); last = c.x.copy(); cp = np.concatenate([q[0] for q in colliders]); cn = np.concatenate([q[1] for q in colliders])
    for f in range(frames):
        c.step(cp, cn, **kw)
        if f % every == every - 1:
            q = c.x.copy(); l = np.linalg.norm(q[c.c[:, 0]] - q[c.c[:, 1]], axis=1); k = (c.t == 0) & (c.a == 0)
            print(f'{log} {f + 1} {time.time() - t:.0f}s moved {np.linalg.norm(q - last, axis=1).mean() / every * 1000:.2f} mm/frame, stretch {(l[k] / c.L[k]).mean():.4f} p99 {np.percentile(l[k] / c.L[k], 99):.3f}, y {q[:, 1].min():.3f}', flush=True); last = q
    return relax(c)


def envelope(v, f, n=220, m=200, lo=.35, hi=1.17, r0=.62, blur=(3., 3.6)):
    """outer hull of a draped layer as a height field around the body axis: support for the next layer"""
    from scipy.ndimage import gaussian_filter
    ry = Rays(v, f); th, y = np.meshgrid(np.arange(n) * 2 * np.pi / n, np.linspace(hi, lo, m)); d = np.stack([np.sin(th), 0 * th, np.cos(th)], -1).reshape(-1, 3)
    t, k = ry.cast(np.stack([0 * y, y, 0 * y], -1).reshape(-1, 3) + d * r0, -d, 0, r0); r = np.where(k >= 0, r0 - t, .12).reshape(m, n)
    s = gaussian_filter(r, blur, mode=('nearest', 'wrap')); r = np.maximum(s, .5 * (s + r))
    p = np.stack([0 * y, y, 0 * y], -1).reshape(-1, 3) + d * r.reshape(-1, 1); q = quads(grid_faces(m, n, True))[:, ::-1]; nn = vertex_normals(p, q)
    return p, nn * np.sign((nn * d).sum(1).mean())


UNDER = dict(pl=dict(n=15, seed=31, per=16, front=1.15, back=1.35, hem=1.45, fronthem=1.4), top=.99, L=.872, nr=90, gap=-.012, flare=.030)
CHIMA = dict(pl=dict(n=18, seed=12, per=22, front=1.10, back=1.95, hem=1.55, fronthem=1.45, hitch=1.), top=CORD, L=.900, nr=116, gap=.004, flare=.070)


def under():
    pl = Pleats(**UNDER['pl']); G, V = pleated(pl, UNDER['top'], UNDER['L'], np.zeros(pl.n * pl.per), UNDER['nr'], UNDER['gap'], UNDER['flare']); c = tube_cloth(G, V, (4e-5, 6e-4))
    q = run(c, 60, [support_points(-.012)], 'under', self_r=.0060, th=.003, damp=2.); np.savez(WORK + '/sim_under.npz', v=q.astype(np.float32), nr=V.shape[0], nc=V.shape[1], V=V, U=widths(G))


def widths(G):
    """cloth coordinate across the tube, taken where it is widest"""
    w = np.linalg.norm(np.roll(G, -1, 1) - G, axis=2).max(0); return np.r_[0, np.cumsum(w)]


def pull(th):
    """cloth drawn up through the string: most of it over a hand's breadth, so that the hem rises in one wide, even swag"""
    d = wrap(th - TUCK); return LIFT * np.exp(-np.abs(d / np.radians(np.where(d > 0, 74, 62))) ** 2.1)


def chima():
    pl = Pleats(**CHIMA['pl']); V0 = pull(pl.angles()); G, V = pleated(pl, CHIMA['top'], CHIMA['L'], V0, CHIMA['nr'], CHIMA['gap'], CHIMA['flare']); c = tube_cloth(G, V, bend=((2, 2e-6), (4, 4e-6), (8, 2e-5), (14, 2e-4)), hem=True)
    q = run(c, 130, [support_points(.002)], 'chima', self_r=.0062, th=.003, damp=2., reach=.03); np.savez(WORK + '/sim_chima.npz', v=q.astype(np.float32), nr=V.shape[0], nc=V.shape[1], V=V, U=widths(G))


APRON = dict(half=np.radians(60), W=.70, L=.565, nr=84, nc=101, gathers=7)


def apron():
    """행주치마: a panel gathered on a flat waistband over the skirt"""
    from scipy.interpolate import RegularGridInterpolator
    d = np.load(WORK + '/sim_chima.npz'); hull = envelope(d['v'].astype(float), quads(grid_faces(int(d['nr']), int(d['nc']), True)), hi=1.03, blur=(4., 5.)); hull = below_arms(hull, .007); nr, nc, W, L = (APRON[k] for k in ('nr', 'nc', 'W', 'L')); top = CORD - .016
    hp = hull[0].reshape(200, 220, 3); R = np.hypot(hp[..., 0], hp[..., 2]); ys = hp[:, 0, 1]; ths = np.arange(220) * 2 * np.pi / 220; rr = RegularGridInterpolator((-ys, np.r_[ths, 2 * np.pi]), np.concatenate([R, R[:, :1]], 1), bounds_error=False, fill_value=None)
    u = np.linspace(-1, 1, nc); y = top - np.linspace(0, L, nr); x = []; rng = np.random.default_rng(3); ph = np.cumsum(np.r_[0, rng.uniform(.7, 1.35, nc - 1)]); ph = ph / ph[-1] * 2 * np.pi * APRON['gathers']; amp = np.interp(u, np.linspace(-1, 1, 9), rng.uniform(.6, 1.3, 9))
    for i, yy in enumerate(y):
        k = i / (nr - 1); th = u * (APRON['half'] * (1 + .03 * k)) - .03; r = rr(np.stack([np.full(nc, -yy), th % (2 * np.pi)], 1)) + .006 + .010 * k + .0055 * np.exp(-k * 5) * amp * (1 + np.sin(ph)); x.append(np.stack([np.sin(th) * r, np.full(nc, yy), np.cos(th) * r], 1))
    G = np.stack(x); wid = np.linalg.norm(np.diff(G, axis=1), axis=2); sc = W / wid.sum(1); V = np.repeat(np.linspace(0, L, nr)[:, None], nc, 1); sx = W / (nc - 1); sy = L / (nr - 1)
    c = grid_cloth(G.reshape(-1, 3), nr, nc, False, sx=sx, sy=sy, bend=((2, 5e-6), (4, 1.2e-5), (8, 9e-5)), bend_y=((2, 4e-6), (6, 1e-5), (14, 6e-5)), shear=2e-6); I = np.arange(nr * nc).reshape(nr, nc)
    for e in (I[-1], I[-3], I[:, 0], I[:, 2], I[:, -1], I[:, -3]): c.add(e[:-6], e[6:], 3e-5, 1, 6 * (sx if len(e) == nc else sy))          # hem and selvedge are doubled over: stiffer
    for r in range(4, nr): c.add(np.arange(nc), r * nc + np.arange(nc), 0., 2, r * sy * 1.004)
    X = G.reshape(-1, 3); t = np.linspace(0, 1, nr)
    for k in (3, 6, 10): a, b = I[:nr // 3, :-k].ravel(), I[:nr // 3, k:].ravel(); c.add(a, b, 2e-5 * np.exp(t[a // nc] * 9), 0, np.linalg.norm(X[a] - X[b], axis=1))
    c.done(np.arange(nr * nc) // nc); c.w[:nc] = 0; q = run(c, 120, [hull], 'apron', self_r=.0060, th=.0040, damp=1.8, reach=.03, mu=.10); np.savez(WORK + '/sim_apron.npz', v=q.astype(np.float32), nr=nr, nc=nc, V=V, U=np.linspace(0, W, nc))


def below_arms(q, gap):
    """keeps a support surface behind the resting forearms and hands: (points, normals) -> recessed (points, normals)"""
    p = q[0]; r = np.hypot(p[:, 0], p[:, 2]); d = np.stack([p[:, 0] / r, 0 * r, p[:, 2] / r], 1); lim = np.full(len(p), 9.); base = np.stack([0 * r, p[:, 1], 0 * r], 1)
    for dy in (-.012, 0, .012):
        for da in (-.05, 0, .05):
            c, z = np.cos(da), np.sin(da); e = np.stack([d[:, 0] * c + d[:, 2] * z, 0 * r, d[:, 2] * c - d[:, 0] * z], 1); t, k = ARMS.cast(base + [0, dy, 0], e, .05, .5); lim = np.minimum(lim, np.where(k >= 0, t - gap, 9.))
    return p - d * np.maximum(0, r - np.maximum(lim, .125))[:, None], q[1]


def dense_body(p, faces, keep, low):
    """body triangles sampled about every 7 mm: points, outward normals and the (forearm + hand) weight"""
    t = np.array([[q[0], q[i], q[i + 1]] for q in faces for i in (1, 2)]); t = t[keep(p[t].mean(1), t)]; n = vertex_normals(p, np.array([[q[0], q[i], q[i + 1]] for q in faces for i in (1, 2)]))
    P, N, U = [], [], []
    for k in range(4):
        for l in range(4 - k):
            b = np.array([k, l, 3 - k - l]) / 3.; P.append(np.einsum('j,tja->ta', b, p[t])); N.append(np.einsum('j,tja->ta', b, n[t])); U.append(np.einsum('j,tj->t', b, low[t]))
    P, N, U = np.concatenate(P), np.concatenate(N), np.concatenate(U); _, i = np.unique((P / .005).round(), axis=0, return_index=True); N = N[i]
    return P[i], N / np.linalg.norm(N, axis=1, keepdims=True), U[i][:, None]


if __name__ == '__main__':
    todo = sys.argv[1:] or ['under', 'chima', 'apron']
    if 'apron' in todo:
        rig = Rig(); v0, vt, g, B, w = prepared(); p, _ = pose(v0, B, w, rig); W = weights15(rig, w, len(v0)); low = W[:, [rig.idx[k] for k in ('foreL', 'handL', 'foreR', 'handR')]].sum(1); fa = np.array([[q[0][0], q[i][0], q[i + 1][0]] for q in g['body'] for i in (1, 2)]); ARMS = Rays(p, fa[(low[fa] > .5).all(1)])
    for k in todo: globals()[k]()

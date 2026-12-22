"""속치마, 치마 (tucked up at her left) and 행주치마: XPBD drapes in Idle pose space. Writes WORK/sim_*.npz"""
import os, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
from kit import *

TOP = 1.150      # upper edge of the skirt band (hidden under the jacket)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# support = her padded body: waist, hips and thighs with the under-layers; the cloth below hangs freely
_Y = [.05, .13, .30, .50, .66, .78, .86, .95, 1.05, 1.15, 1.22]
_X = [.195, .195, .196, .204, .212, .212, .202, .178, .156, .150, .155]
_F = [.150, .150, .155, .165, .168, .160, .150, .146, .142, .146, .150]
_B = [.112, .112, .114, .120, .128, .138, .140, .108, .068, .062, .068]


def support(y, th, grow=0.):
    a, f, b = (np.interp(y, _Y, q) + grow for q in (_X, _F, _B)); c = np.cos(th); return a * np.sin(th), np.where(c > 0, f, b) * c


def support_points(grow=0., lo=.06, n=150, m=120):
    th, y = np.meshgrid(np.arange(n) * 2 * np.pi / n, np.linspace(1.24, lo, m)); x, z = support(y, th, grow)
    p = np.stack([x, y, z], -1).reshape(-1, 3); f = quads(grid_faces(m, n, True))[:, ::-1]
    nn = vertex_normals(p, f); s = np.sign((nn * (p * [1, 0, 1])).sum(1).mean()); return p, nn * s


def pleated(width, top, bottom, nr, nc, pleats, seed, gap, flare, phase=0.):
    """closed pleated tube: each ring keeps the cloth width; pleats irregular, merging into fewer folds towards the hem"""
    rng = np.random.default_rng(seed)
    w = rng.uniform(.6, 1.45, pleats); w = np.r_[0, np.cumsum(w)] / w.sum(); s = np.arange(nc) / nc
    ph = np.interp(s, w, np.arange(pleats + 1)) * 2 * np.pi
    mid = (w[1:] + w[:-1]) / 2; dep = np.interp(s, mid, rng.uniform(.6, 1.25, pleats), period=1); dep2 = np.interp(s, mid, rng.uniform(.25, 1.5, pleats), period=1)
    v = []; ys = np.linspace(top, bottom, nr)
    for y in ys:
        k = (top - y) / (top - bottom); th = s * 2 * np.pi + phase; x, z = support(y, th, gap + flare * k ** 1.2); r = np.hypot(x, z)
        e = dep * (1 - k) + dep2 * k; wave = np.sin(ph) + .22 * np.sin(2 * ph + .6)
        def ring(A):
            f = 1 + (A * e * (1 + wave)) / r; tt = .5 * A * e * np.sin(2 * ph) / r
            c, q = np.cos(tt), np.sin(tt); return np.stack([(x * c + z * q) * f, np.full(nc, y), (z * c - x * q) * f], 1)
        lo_, hi = 0., .09
        for _ in range(26):
            A = (lo_ + hi) / 2; L = np.linalg.norm(np.roll(ring(A), -1, 0) - ring(A), axis=1).sum()
            lo_, hi = (A, hi) if L < width else (lo_, A)
        v.append(ring(A))
    return np.concatenate(v)


def pleat_memory(c, nr, nc, sx, comp, fade, part=.3):
    """gathers stitched into the band keep their curl: bending rest lengths from the initial shape, softer further down"""
    nr = int(nr * part); I = np.arange(nr * nc).reshape(nr, nc)
    for st in (2, 4):
        a = I.ravel(); b = np.roll(I, -st, 1).ravel(); l = np.linalg.norm(c.rest0[a] - c.rest0[b], axis=1)
        k = np.repeat(np.linspace(0, 1, nr), nc); c.add(a, b, comp * np.exp(k * fade), 0, l)


def tethers(c, nr, nc, sy, slack=1.004):
    """long-range attachments: nobody gets further from the band than the cloth is long"""
    for r in range(4, nr):
        for off in (0, max(1, r // 4), -max(1, r // 4)):
            a = np.arange(nc); b = r * nc + (a + off) % nc; c.add(a, b, 0., 2, np.hypot(r * sy, off * c.sx) * slack)


def relax(c, n=4, k=None):
    """remove solver noise: a few Taubin passes over the structural edges (pins stay)"""
    k = c.c[(c.t == 0) & (c.a == 0)] if k is None else k; x = c.x.copy(); cnt = np.bincount(k.ravel(), minlength=len(x))[:, None]
    for i in range(2 * n):
        s = np.zeros_like(x); np.add.at(s, k[:, 0], x[k[:, 1]]); np.add.at(s, k[:, 1], x[k[:, 0]]); d = s / cnt - x
        x += d * (.55 if i % 2 == 0 else -.57) * (c.w > 0)[:, None]
    return x


def run(c, frames, colliders, log, every=20, move=None, arm=None, **kw):
    t = time.time(); last = c.x.copy(); cp = np.concatenate([q[0] for q in colliders]); cn = np.concatenate([q[1] for q in colliders])
    for f in range(frames):
        if move: move(f, c)
        if arm is None: c.step(cp, cn, **kw)
        else:
            a, b, u = press(arm, f); c.step(np.r_[cp, a], np.r_[cn, b], np.r_[0 * cp, u], **kw)
        if f % every == every - 1:
            q = c.x.copy(); l = np.linalg.norm(q[c.c[:, 0]] - q[c.c[:, 1]], axis=1); k = (c.t == 0) & (c.a == 0)
            print(f'{log} {f + 1} {time.time() - t:.0f}s moved {np.linalg.norm(q - last, axis=1).mean() / every * 1000:.2f} mm/frame, stretch {(l[k] / c.L[k]).mean():.4f} p99 {np.percentile(l[k] / c.L[k], 99):.3f}, y {q[:, 1].min():.3f}', flush=True); last = q
    return relax(c)


def gathers(nr, k=40., at=.30):
    """the cloth folds easily where it is gathered into the band, stiffer below"""
    return 1 + (k - 1) * (1 - smooth(np.linspace(0, 1, nr), .02, at))


def under(p, bodyn):
    nr, nc, W, top, hem = 104, 260, 1.95, TOP - .02, .095
    x = pleated(W, top, hem, nr, nc, 24, 3, .003, .035); L = top - hem
    c = grid_cloth(x, nr, nc, True, sx=W / nc, sy=L / (nr - 1), bend=((2, 4e-6), (4, 8e-6), (8, 5e-5)), bend_y=((2, 2e-6), (4, 2e-6), (10, 4e-6)), shear=2e-6, soft=gathers(nr)); c.rest0 = x; c.sx = W / nc
    tethers(c, nr, nc, L / (nr - 1)); pleat_memory(c, nr, nc, W / nc, 2e-5, 3.); c.done(np.arange(nr * nc) // nc); c.w[:nc * 2] = 0
    q = run(c, 90, [support_points()], 'under', self_r=.0065, th=.003, damp=2.)
    np.savez(WORK + '/sim_under.npz', v=q, nr=nr, nc=nc, W=W, L=L)


def chima(p, bodyn):
    nr, nc, W, top, hem = 124, 340, 2.45, TOP, .105
    x = pleated(W, top, hem, nr, nc, 32, 8, .012, .050); L = top - hem
    c = grid_cloth(x, nr, nc, True, sx=W / nc, sy=L / (nr - 1), bend=((2, 3e-6), (4, 8e-6), (8, 6e-5)), bend_y=((2, 2e-6), (4, 2e-6), (10, 6e-6)), shear=2e-6, soft=gathers(nr)); c.rest0 = x; c.sx = W / nc
    tethers(c, nr, nc, L / (nr - 1)); pleat_memory(c, nr, nc, W / nc, 1.5e-5, 3.2); c.done(np.arange(nr * nc) // nc); c.w[:nc * 2] = 0
    # a hand-width of the hem at her left front is pulled up and pushed into the waist string
    th = .98; c0 = int(th / (2 * np.pi) * nc); cols = np.arange(c0 - 6, c0 + 7); rows = np.arange(nr - 12, nr); idx = (rows[:, None] * nc + cols[None]).ravel()
    a, z = support(.97, th, .055); goal = np.array([a, .97, z]); out = np.array([np.sin(th), 0, np.cos(th)])
    rng = np.random.default_rng(4); state = {}
    def move(f, c):
        if f == 40:
            c.w[idx] = 0; state['x'] = c.x[idx].copy(); state['c'] = state['x'].mean(0)
        if f >= 40 and 'c' in state:
            t = min(1, (f - 39) / 60); s = t * t * (3 - 2 * t); rel = state['x'] - state['c']
            c.pin[idx] = state['c'] + (goal - state['c']) * s + out * .10 * np.sin(np.pi * s) + rel * (1 - s * .72)
    q = run(c, 190, [below_arms(support_points(.004), .024)], 'chima', move=move, arm=bodyn, self_r=.0068, th=.003, damp=1.6, reach=.03)
    np.savez(WORK + '/sim_chima.npz', v=q, nr=nr, nc=nc, W=W, L=L, tuck=idx)


def press(arm, f, f0=8, f1=44):
    """forearms and hands come in from the front, upper arms from the sides, pushing the cloth before them; (points, normals, velocity)"""
    P, N, low = arm; side = np.sign(P[:, :1]); off = np.concatenate([side * (.17 * (1 - low) + .03 * low), 0 * side, .24 * low], 1)
    k = 1 - smooth(f, f0, f1); k1 = 1 - smooth(f + 1, f0, f1); return P + off * k, N, off * (k1 - k) * 30


def envelope(v, f, n=220, m=200, lo=.35, hi=1.17, r0=.62, blur=(3., 3.6)):
    """outer hull of a draped layer as a height field around the body axis: support for the next layer"""
    from scipy.ndimage import gaussian_filter
    ry = Rays(v, f); th, y = np.meshgrid(np.arange(n) * 2 * np.pi / n, np.linspace(hi, lo, m)); d = np.stack([np.sin(th), 0 * th, np.cos(th)], -1).reshape(-1, 3)
    t, k = ry.cast(np.stack([0 * y, y, 0 * y], -1).reshape(-1, 3) + d * r0, -d, 0, r0); r = np.where(k >= 0, r0 - t, .12).reshape(m, n)
    s = gaussian_filter(r, blur, mode=('nearest', 'wrap')); r = np.maximum(s, .5 * (s + r))
    p = np.stack([0 * y, y, 0 * y], -1).reshape(-1, 3) + d * r.reshape(-1, 1); q = quads(grid_faces(m, n, True))[:, ::-1]; nn = vertex_normals(p, q)
    return p, nn * np.sign((nn * d).sum(1).mean())


def apron(p, bodyn):
    """행주치마: a panel gathered on a string over the skirt"""
    d = np.load(WORK + '/sim_chima.npz'); hull = envelope(d['v'], quads(grid_faces(int(d['nr']), int(d['nc']), True)))
    hull = below_arms(hull, .009); nr, nc, W, L, top = 96, 100, .68, .640, 1.092
    hp = hull[0].reshape(200, 220, 3); R = np.hypot(hp[..., 0], hp[..., 2]); ys = hp[:, 0, 1]; ths = np.arange(220) * 2 * np.pi / 220
    from scipy.interpolate import RegularGridInterpolator
    rr = RegularGridInterpolator((-ys, np.r_[ths, 2 * np.pi]), np.concatenate([R, R[:, :1]], 1), bounds_error=False, fill_value=None)
    u = np.linspace(-1, 1, nc); y = top - np.linspace(0, L, nr); x = []
    for i, yy in enumerate(y):
        k = i / (nr - 1); th = u * (.98 + .06 * k) - .05; r = rr(np.stack([np.full(nc, -yy), th % (2 * np.pi)], 1)) + .012 + .02 * k
        r = r + (.006 * (1 - k)) * (1 + np.sin(u * 46 + 2 * np.sin(u * 7))); yk = yy - .012 * np.abs(u) ** 2 * (1 - k)
        x.append(np.stack([np.sin(th) * r, np.full(nc, yy) if np.isscalar(yk) else yk, np.cos(th) * r], 1))
    x = np.concatenate(x); sx = W / (nc - 1); sy = L / (nr - 1)
    c = grid_cloth(x, nr, nc, False, sx=sx, sy=sy, bend=((2, 5e-6), (4, 1e-5), (8, 6e-5)), bend_y=((2, 4e-6), (6, 8e-6)), shear=2e-6, soft=gathers(nr, 30, .2)); c.sx = sx
    # hem and selvedge are doubled over: stiffer
    I = np.arange(nr * nc).reshape(nr, nc)
    for e in (I[-1], I[-3], I[:, 0], I[:, 2], I[:, -1], I[:, -3]): c.add(e[:-6], e[6:], 6e-6, 1, 6 * (sx if len(e) == nc else sy))
    for r in range(4, nr, 1): c.add(np.arange(nc), r * nc + np.arange(nc), 0., 2, r * sy * 1.004)
    c.done(np.arange(nr * nc) // nc); c.w[:nc * 2] = 0
    q = run(c, 150, [hull], 'apron', arm=bodyn, self_r=.0060, th=.0045, damp=1.8, reach=.03, mu=.10)
    np.savez(WORK + '/sim_apron.npz', v=q, nr=nr, nc=nc, W=W, L=L, closed=False)


def below_arms(q, gap):
    """keeps a support surface behind the resting forearms and hands: (points, normals) -> recessed (points, normals)"""
    from scipy.ndimage import gaussian_filter1d
    p = q[0]; r = np.hypot(p[:, 0], p[:, 2]); d = np.stack([p[:, 0] / r, 0 * r, p[:, 2] / r], 1)
    lim = np.full(len(p), 9.); base = np.stack([0 * r, p[:, 1], 0 * r], 1)
    for dy in (-.012, 0, .012):
        for da in (-.05, 0, .05):
            c, z = np.cos(da), np.sin(da); e = np.stack([d[:, 0] * c + d[:, 2] * z, 0 * r, d[:, 2] * c - d[:, 0] * z], 1)
            t, k = ARMS.cast(base + [0, dy, 0], e, .05, .5); lim = np.minimum(lim, np.where(k >= 0, t - gap, 9.))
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
    rig = Rig(); v0, vt, g, B, w = prepared(); p, _ = pose(v0, B, w, rig); faces = [[a for a, _ in f] for f in g['body']]
    W = weights15(rig, w, len(v0)); low = W[:, [rig.idx[k] for k in ('foreL', 'handL', 'foreR', 'handR')]].sum(1); up = W[:, [rig.idx['armL'], rig.idx['armR']]].sum(1)
    fa = np.array([[q[0], q[i], q[i + 1]] for q in faces for i in (1, 2)]); ARMS = Rays(p, fa[(low[fa] > .5).all(1)])
    isarm = (low + up) > .5; bodyn = dense_body(p, faces, lambda c, t: isarm[t].all(1) & (c[:, 1] < 1.2), smooth(low, .0, .6))
    for k in sys.argv[1:] or ['under', 'chima', 'apron']: globals()[k](p, bodyn)

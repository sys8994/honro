"""저고리: flat T-shaped pattern (front + back, no shoulder seam) put on raised arms, then she lowers them into the Idle pose.
The pattern plane is the UV space of the garment. Writes WORK/sim_jacket.npz"""
import os, sys, time
import numpy as np
from scipy.spatial import Delaunay, cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
from kit import *
from skirts import dense_body, envelope, relax, smooth, support_points

H = .0088                       # mesh spacing
SH, HEM, HALF = 1.362, 1.052, .236    # shoulder fold height at the neck, hem, half width at the hem
CUFF = .600                     # half span to the (rolled) sleeve end


def bez(p, n):
    p = np.array(p, float); t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]


def resample(p, h):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; n = max(2, int(round(d[-1] / h)) + 1); s = np.linspace(0, d[-1], n)
    return np.stack([np.interp(s, d, p[:, k]) for k in range(2)], 1)


def shoulder(x):                # fold line of shoulder and sleeve: nearly straight, falling a little
    x = np.abs(x); return SH - .012 - .085 * np.maximum(0, x - .06) ** 1.0 * .55 - .03 * np.maximum(0, x - .30)


def outline(front, H=H):
    """closed outline, starting at her left neck point, clockwise seen from the front; labels: f fold, c cuff, s side seam, h hem, n neck"""
    nx = .070; xs = np.linspace(nx, CUFF, 90); top = np.stack([xs, shoulder(xs)], 1)
    yc = shoulder(CUFF); cuff = np.array([[CUFF, yc], [CUFF - .005, yc - .122]])
    a = cuff[1]; pit = np.array([HALF - .006, 1.128])
    lower = np.concatenate([bez([a, a + [-.09, -.040], pit + [.15, -.006], pit + [.022, .004]], 60), bez([pit + [.022, .004], pit + [.006, .001], pit + [.0, -.008], [HALF, HEM + .008]], 16)[1:]])
    hx = np.linspace(HALF, -HALF, 90); dip = .016 * (np.abs(hx) / HALF) ** 2
    hem = np.stack([hx, HEM + dip - (.004 if front else .022)], 1); hem[0, 1] = hem[-1, 1] = HEM + .008
    mir = lambda q: (q * [-1, 1])[::-1]
    if front: v = np.array([-.012, 1.206]); neck = np.concatenate([bez([[-nx, shoulder(nx)], [-nx + .004, 1.315], [-.050, 1.265], v], 30), bez([v, [.030, 1.250], [nx - .010, 1.300], [nx, shoulder(nx)]], 30)[1:]])
    else: neck = bez([[-nx, shoulder(nx)], [-nx + .006, shoulder(nx) - .020], [nx - .006, shoulder(nx) - .020], [nx, shoulder(nx)]], 40)
    segs = [('f', top), ('c', cuff), ('s', lower), ('h', hem), ('s', mir(lower)), ('c', mir(cuff)), ('f', mir(top)), ('n', neck)]
    P, lab = [], []
    for l, q in segs:
        q = resample(q, H); P.append(q[:-1]); lab += [l] * (len(q) - 1)
    return np.concatenate(P), np.array(lab)


def inside(poly, q):
    x, y = q[:, 0], q[:, 1]; a, b = poly, np.roll(poly, -1, 0); r = np.zeros(len(q), bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        k = (y0 > y) != (y1 > y)
        if k.any(): r[k] ^= x[k] < (x1 - x0) * (y[k] - y0) / (y1 - y0) + x0
    return r


def panel(front, H=H):
    b, lab = outline(front, H); gx, gy = np.meshgrid(np.arange(-CUFF, CUFF, H), np.arange(HEM - .02, SH + .02, H)); q = np.stack([gx.ravel(), gy.ravel()], 1)
    q = q[inside(b, q)]; d, _ = cKDTree(resample(np.r_[b, b[:1]], H / 3)).query(q); q = q[d > H * .62]
    p = np.r_[b, q]; t = Delaunay(p).simplices; t = t[inside(b, p[t].mean(1))]
    e1, e2 = p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]; s = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    t = t[np.abs(s) > 1e-9]; s = s[np.abs(s) > 1e-9]; t[s < 0] = t[s < 0][:, ::-1]
    return p, t, lab


def pattern(H=H):
    """two panels welded along the fold and the seams. vertex positions in pattern plane, side (+1 front, -1 back, 0 seam)"""
    pf, tf, lf = panel(True, H); pb, tb, lb = panel(False, H)
    n = len(pf); m = np.arange(len(pb)) + n; seam = np.nonzero(np.isin(lb, ['f', 's', 'c', 'h', 'n']))[0]
    d, i = cKDTree(pf[:len(lf)]).query(pb[:len(lb)]); ok = np.isin(lb, ['f', 's']) & np.isin(lf[i], ['f', 's']) & (d < H * .8)
    yc = shoulder(CUFF)
    for k in np.nonzero(d < 1e-6)[0]:                                    # corners only: cuffs, hem and neck stay open
        if lb[k] in 'nh' or lb[k] == 'c' and abs(pb[k, 1] - yc) < 1e-6 or lb[k] == 'c' and abs(pb[k, 1] - (yc - .122)) < 1e-6: ok[k] = True
    m[np.nonzero(ok)[0]] = i[ok]
    keep = np.unique(m[m >= n]); new = {k: n + j for j, k in enumerate(keep)}; m = np.array([k if k < n else new[k] for k in m])
    P = np.r_[pf, pb[keep - n]]; side = np.r_[np.where(np.isin(lf, ['f', 's']), 0, 1), np.ones(n - len(lf)), -np.ones(len(keep))]
    lab = np.r_[lf, np.full(n - len(lf), '-'), np.r_[lb, np.full(len(pb) - len(lb), '-')][keep - n]]
    T = np.r_[tf, m[tb][:, ::-1]]; front = np.r_[np.ones(len(tf), bool), np.zeros(len(tb), bool)]
    # pattern position per triangle corner (the seams differ slightly between the panels)
    C = np.r_[pf[tf], pb[tb][:, ::-1]]
    return P, side, lab, T, C, front


# neck edge on her body: from the back of the neck over the shoulder to the bottom of the V (her left, her right)
COLLAR = {1: [(0, 1.386, -.026), (.036, 1.383, -.021), (.063, 1.374, .004), (.069, 1.352, .040), (.052, 1.300, .094), (.020, 1.240, .120), (-.014, 1.200, .128)],
          -1: [(0, 1.386, -.026), (-.036, 1.383, -.021), (-.063, 1.374, .004), (-.069, 1.352, .040), (-.058, 1.300, .092), (-.040, 1.240, .121), (-.014, 1.200, .128)]}


def curve(q, n=200):
    """Catmull-Rom through the points, evenly spaced"""
    from scipy.interpolate import CubicSpline
    q = np.array(q, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1) ** .5)]; c = CubicSpline(d, q)(np.linspace(0, d[-1], n * 4))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; t = np.linspace(0, s[-1], n); return np.stack([np.interp(t, s, c[:, k]) for k in range(3)], 1)


def neck_targets(P, side, lab):
    I = np.nonzero(lab == 'n')[0]; nx = .070; out = {}
    fold = [int(np.nonzero((np.abs(P[:, 0] - sg * nx) < 1e-6) & (lab == 'f') | (np.abs(P[:, 0] - sg * nx) < 1e-6) & (lab == 'n'))[0][0]) for sg in (1, -1)]
    I = np.unique(np.r_[I, fold]); V = np.array([-.012, 1.206])
    for i in I:
        x = P[i, 0]; back = side[i] < 0
        if back: sg = 1 if x >= 0 else -1; c = curve(COLLAR[sg]); s = np.interp(abs(x), [0, nx], [0, .30])
        else:
            sg = 1 if x > V[0] else -1; c = curve(COLLAR[sg]); s = .30 + .70 * np.clip((1.336 - P[i, 1]) / (1.336 - V[1]), 0, 1)
        out[int(i)] = c[int(round(s * 199))]
    return out


def raised_pose(v, B, w, rig, k):
    """k 0: arms straight out to the sides, 1: Idle"""
    M = rig.world(POSE).copy(); ident = rig.idx; s = k * k * (3 - 2 * k)
    core = M[ident['core']]
    for sd, sg in (('L', 1), ('R', -1)):
        A, E, Hh = (M[ident[q + sd]][:3, 3].copy() for q in ('arm', 'fore', 'hand'))
        L1, L2 = np.linalg.norm(E - A), np.linalg.norm(Hh - E); d1, d2 = (E - A) / L1, (Hh - E) / L2
        o1 = np.array([sg * .985, -.13, .02]); o2 = np.array([sg * .97, -.10, .20]); o1 /= np.linalg.norm(o1); o2 /= np.linalg.norm(o2)
        s2 = np.clip((k - .15) / .85, 0, 1); s2 = s2 * s2 * (3 - 2 * s2)
        E = A + slerp(o1, d1, s) * L1; M[ident['fore' + sd]][:3, 3] = E; M[ident['hand' + sd]][:3, 3] = E + slerp(o2, d2, s2) * L2
    return pose(v, B, w, rig, M)[0]


def main():
    rig = Rig(); v0, vt, g, B, w = prepared(); faces = [[a for a, _ in f] for f in g['body']]
    P, side, lab, T, C, front = pattern(); print('jacket', len(P), 'verts', len(T), 'tris')
    # wrap around the raised-arm body: depth profile larger than the body, zero at the seams
    x, y = P[:, 0], P[:, 1]; ax = np.abs(x)
    edge = cKDTree(P[(lab == 'f') | (lab == 's')]).query(P)[0]
    dep = np.where(ax < .2, .165, np.interp(ax, [.2, .30, .6], [.165, .085, .070])) * np.minimum(1, (edge / np.interp(ax, [0, .2, .3], [.075, .06, .05]))) ** .5
    X = np.stack([x, y, side * dep - .006], 1); X[:, 1] += .012
    c = Cloth(X, np.stack([P[:, 0], P[:, 1], side * .5], 1))
    E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); d = P[E[:, 0]] - P[E[:, 1]]; l = np.linalg.norm(d, axis=1)
    ang = np.minimum(np.abs(d[:, 0]), np.abs(d[:, 1])) / l; comp = np.where(ang < .22, 0., 2.5e-6); c.add(E[:, 0], E[:, 1], comp, 0, l)
    for sg in (1, -1):                       # bending pairs inside a panel at several scales
        I = np.nonzero((side == sg) | (side == 0))[0]; tr = cKDTree(P[I])
        for st, a in ((2, 5e-6), (4, 3e-5), (8, 4e-4)):
            for ddx in ((st * H, 0), (0, st * H)):
                q, j = tr.query(P[I] + ddx); ok = q < H * .5; i, j = I[ok], I[j[ok]]; c.add(i, j, a, 1, np.linalg.norm(P[i] - P[j], axis=1))
    # stiff hems: neck band, hem and sleeve ends are doubled cloth
    for l_, a in (('n', 2e-7), ('h', 3e-6), ('c', 8e-7)):
        for sg in (1, -1):
            I = np.nonzero((lab == l_) & (side == sg))[0]; tr = cKDTree(P[I])
            for i in I:
                for j in I[tr.query_ball_point(P[i], 6.5 * H)]:
                    if j > i: q = np.linalg.norm(P[i] - P[j]); (c.add([i], [j], a, 1, [q]) if q > 3.5 * H else None)
    pins = neck_targets(P, side, lab); pi = np.array(list(pins)); pt = np.array([pins[i] for i in pi]); c.w[pi] = 0; p0 = X[pi].copy()
    c.done(-np.abs(P[:, 1]) + np.abs(P[:, 0]) * .5)
    keep = lambda q: (q[:, 1] > .98) & (q[:, 1] < 1.50)
    skirt = [np.load(WORK + f'/sim_{k}.npz') for k in ('chima', 'apron')]
    hull = envelope(np.concatenate([q['v'] for q in skirt]), np.concatenate([quads(grid_faces(int(skirt[0]['nr']), int(skirt[0]['nc']), True)), quads(grid_faces(int(skirt[1]['nr']), int(skirt[1]['nc']), False)) + len(skirt[0]['v'])]), lo=.96, hi=1.13, m=60)
    # fixed sampling of the body surface, evaluated on every collider frame
    N, S = 84, 50; pb0 = raised_pose(v0, B, w, rig, 0.); pb1 = raised_pose(v0, B, w, rig, 1.)
    tri = np.array([[q[0], q[i], q[i + 1]] for q in faces for i in (1, 2)]); m0 = pb0[tri].mean(1); m1 = pb1[tri].mean(1)
    tri = tri[((m0[:, 1] > .95) & (m0[:, 1] < 1.47)) & (m1[:, 1] > .86)]; full = np.array([[q[0], q[i], q[i + 1]] for q in faces for i in (1, 2)])
    bc = np.array([[k, l_, 3 - k - l_] for k in range(4) for l_ in range(4 - k)]) / 3.
    q0 = np.einsum('kj,tja->tka', bc, pb0[tri]).reshape(-1, 3); _, uq = np.unique((q0 / .006).round(), axis=0, return_index=True)
    def surf(k):
        p = raised_pose(v0, B, w, rig, k); n = vertex_normals(p, full); a = np.einsum('kj,tja->tka', bc, p[tri]).reshape(-1, 3)[uq]; b = np.einsum('kj,tja->tka', bc, n[tri]).reshape(-1, 3)[uq]
        return a, b / np.linalg.norm(b, axis=1, keepdims=True)
    t0 = time.time(); settle = 16; cur = surf(0.); last = c.x.copy()
    for f in range(settle + N + S):
        k = np.clip((f + 1 - settle) / N, 0, 1); nxt = surf(k) if 0 < k <= 1 and (f - settle) < N else cur
        c.pin[pi] = p0 + (pt - p0) * smooth(f, 0, settle); cv = (nxt[0] - cur[0]) * 30; cp, cn = cur
        c.step(np.r_[cp, hull[0]], np.r_[cn, hull[1]], np.r_[cv, 0 * hull[0]], th=.0065, reach=.034, mu=.25 if k < 1 else .5, self_r=.0066, damp=2.5 if f > settle else 8., sub=16, vmax=2.5)
        cur = nxt
        if f % 20 == 19: print(f'jacket {f + 1} {time.time() - t0:.0f}s moved {np.linalg.norm(c.x - last, axis=1).mean() * 50:.2f} mm/frame y {c.x[:, 1].min():.3f}', flush=True); last = c.x.copy()
    np.savez(WORK + '/sim_jacket.npz', v=relax(c, 3, E), f=T, P=P, C=C, side=side, lab=lab, front=front)


if __name__ == '__main__': main()

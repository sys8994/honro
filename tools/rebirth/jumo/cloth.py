"""Garments: layers resolved, low meshes with atlas UVs, trims (깃, 동정, 고름, cuffs, strings), 버선 and 짚신.
Every piece carries a low render mesh and a high mesh that share one parameter plane, so folds bake by UV."""
import os, sys
import numpy as np
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator, RegularGridInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
from kit import *
from skirts import smooth, support, wrap, envelope, CORD, TUCK
import jacket as J

A = 2048                        # atlas size
UV = dict(chima=(4, 4), jacket=(4, 712), apron=(4, 1490), under=(664, 1490),         # origins; boxes (x0, y0, x1, y1) in texels below
          cuffL=(1500, 712, 1766, 826), cuffR=(1774, 712, 2042, 826), rag=(1500, 834, 1830, 1072), sock=(1836, 834, 2042, 1072), mat=(1500, 1080, 1700, 1280), rope=(1708, 1080, 2042, 1140), straw=(1708, 1146, 2042, 1186),
          tail0=(1708, 1192, 1916, 1262), tail1=(1708, 1268, 1888, 1338), loop=(1708, 1344, 1960, 1414), knot=(1966, 1344, 2042, 1414), puff=(1500, 1288, 1700, 1480),
          git1=(664, 1708, 1110, 1768), git2=(664, 1774, 1060, 1834), dong1=(1116, 1708, 1480, 1734), dong2=(1116, 1740, 1480, 1766), inner1=(1116, 1774, 1480, 1800), inner2=(1116, 1806, 1480, 1832),
          band=(664, 1840, 1100, 1884), string=(664, 1890, 1700, 1908), bow=(664, 1914, 1100, 1940), top=(664, 1946, 1700, 2040), hem=(4, 663, 2044, 706))
SC = dict(chima=724, jacket=1080, apron=930, under=630)                              # texels per metre


class Piece:
    """low: P,N,uv(px),tri,W ; high: HP,HN,Huv(px),Ht ; fab: metres of cloth per texel frame"""
    def __init__(self, name, kind, **k): self.name, self.kind = name, kind; self.__dict__.update(k)


def grid_uv(nr, nc, W, L, x0, y0, sc, closed):
    """pixel uv of a grid with an extra closing column"""
    n = nc + 1 if closed else nc; u = np.arange(n) / (nc if closed else nc - 1) * W * sc + x0; v = np.arange(nr) / (nr - 1) * L * sc + y0
    return np.stack(np.meshgrid(u, v), -1)


def close(G): return np.concatenate([G, G[:, :1]], 1)


def grid_tri(R, C):
    r, c = np.mgrid[0:R - 1, 0:C - 1]; a = r * C + c; q = np.stack([a, a + 1, a + C + 1, a + C], -1).reshape(-1, 4); return q


def split_quads(P, q):
    """shorter diagonal"""
    d = np.linalg.norm(P[q[:, 0]] - P[q[:, 2]], axis=1) <= np.linalg.norm(P[q[:, 1]] - P[q[:, 3]], axis=1)
    return np.concatenate([q[d][:, [0, 1, 2]], q[d][:, [0, 2, 3]], q[~d][:, [0, 1, 3]], q[~d][:, [1, 2, 3]]])


def outward(P, tri, ref=None):
    n = vertex_normals(P, tri); d = P * [1, 0, 1] if ref is None else P - ref
    return (tri, n) if (n * d).sum(1).mean() > 0 else (tri[:, ::-1], -n)


def welded_normals(P, tri):
    """normals that ignore uv seams"""
    _, i, inv = np.unique((P / 1e-6).round(), axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    return vertex_normals(P[i], inv[tri])[inv]


# ---- layers ----------------------------------------------------------------------------------------------------------

def tuck(P, outer, gap, reach=.05, low=None):
    """push an inner layer below an outer one wherever the outer covers it (seen from the body axis)"""
    ry = Rays(*outer); b = np.stack([0 * P[:, 0], P[:, 1], 0 * P[:, 0]], 1); r = np.hypot(P[:, 0], P[:, 2]); d = np.stack([P[:, 0], 0 * r, P[:, 2]], 1) / r[:, None]
    best = np.full(len(P), 9.)
    for dy in (0, -.008, .008):
        t, k = ry.cast(b + [0, dy, 0] + d * .6, -d, 0, .55); o = .6 - t; hit = (k >= 0) & (o > r - reach) if dy else (k >= 0) & (o > r - reach)
        best = np.minimum(best, np.where(hit, o, 9.))
    q = np.where(best < 9, np.minimum(r, best - gap), r); return P + d * (q - r)[:, None], best < 9


def covered(P, N, outer, reach):
    """fraction-free visibility: True where an outer layer lies right on top"""
    t, k = Rays(*outer).cast(P + N * 1e-4, N, 0, reach); return k >= 0


def load(k):
    """approved drape from drapes/, or the one in WORK after build.py --sims"""
    p = os.path.join(HERE, 'drapes', f'sim_{k}.npz'); p = p if os.path.exists(p) and not os.environ.get('JUMO_SIMS') else f'{WORK}/sim_{k}.npz'
    d = np.load(p, allow_pickle=True); return {q: d[q].astype(float) if d[q].dtype == np.float32 else d[q] for q in d.files}


def skirt_weights(rig, P):
    W = np.zeros((len(P), 15)); y = P[:, 1]; c = smooth(y, .74, .965); leg = .42 * smooth(-y, -.80, -.30); lf = smooth(P[:, 0], -.10, .10)
    W[:, rig.idx['core']] = c; W[:, rig.idx['hips']] = (1 - c) * (1 - leg)
    for s, k in (('L', lf), ('R', 1 - lf)): W[:, rig.idx['thigh' + s]] = (1 - c) * leg * k
    return W


def smooth_field(P, tri, F, n):
    _, inv = np.unique((P / 1e-6).round(), axis=0, return_inverse=True); inv = inv.ravel(); m = inv.max() + 1
    e = inv[np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])]; cnt = np.bincount(e.ravel(), minlength=m)[:, None].clip(1)
    X = np.zeros((m, F.shape[1])); X[inv] = F
    for _ in range(n):
        s = np.zeros_like(X); np.add.at(s, e[:, 0], X[e[:, 1]]); np.add.at(s, e[:, 1], X[e[:, 0]]); X = .5 * X + .5 * s / cnt
    return X[inv]


def under_cloth(P, V, T, gap=.004, reach=.025):
    """skin that lies outside a garment is moved just inside it"""
    c = V[T].mean(1); n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; d, i = cKDTree(c).query(P, 4); h = ((P[:, None] - c[i]) * n[i]).sum(2).mean(1); m = (d[:, 0] < reach) & (h > -gap)
    P = P.copy(); P[m] -= n[i[:, 0]][m] * np.minimum(h + gap, .02)[m][:, None]; return P


class World:
    """body in pose space and helpers shared by the garment builders"""
    def __init__(self):
        self.rig = Rig(); self.v0, self.vt, self.g, self.B, self.w = prepared(); self.p, self.X = pose(self.v0, self.B, self.w, self.rig)
        self.W = weights15(self.rig, self.w, len(self.p)); self.tri = np.array([[q[0][0], q[i][0], q[i + 1][0]] for q in self.g['body'] for i in (1, 2)])
        self.n = vertex_normals(self.p, self.tri); self.M = self.rig.skin(POSE)


# ---- jacket ------------------------------------------------------------------------------------------------------------

def iron(v, f, rounds=3, it=24):
    """smooth only where the simulated cloth has collapsed into itself"""
    from scipy.sparse import coo_matrix, diags
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A_ = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v))).tocsr(); A_.data[:] = 1; L = diags(1 / np.maximum(np.asarray(A_.sum(1)).ravel(), 1)) @ A_; v = v.copy(); edge = np.bincount(np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1) @ [1, len(v)]) if False else None
    q = np.sort(e, 1); u, c = np.unique(q, axis=0, return_counts=True); rim = np.zeros(len(v), bool); rim[u[c <= 2].ravel()] = True
    for _ in range(rounds):
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12; n = vertex_normals(v, f); bad = np.zeros(len(v))
        np.maximum.at(bad, f.ravel(), np.repeat(((fn[:, None] * n[f]).sum(2).min(1) < .62) * 1., 3)); m = bad
        for _ in range(5): m = np.maximum(m, L @ m)
        m = np.where(rim, 0, np.clip(m * 1.4, 0, 1))[:, None]
        for _ in range(it): v = v + m * .6 * (L @ v - v)
    return v


# folds the solver is too coarse for, laid out by hand on the pattern (her left side; the right one gets its own variation):
# (panel, polyline in metres, height mm, half width mm)
CREASES = [(1, ((.222, 1.150), (.196, 1.215), (.178, 1.285), (.170, 1.325)), 7.0, 12), (1, ((.216, 1.135), (.170, 1.180), (.120, 1.215), (.082, 1.240)), 6.0, 12), (1, ((.214, 1.116), (.165, 1.134), (.105, 1.140), (.050, 1.132)), 4.5, 12),
           (1, ((-.030, 1.206), (.020, 1.236), (.070, 1.268)), 4.0, 9), (1, ((-.028, 1.192), (.030, 1.196), (.090, 1.182)), 4.0, 9), (1, ((-.036, 1.178), (.002, 1.140), (.030, 1.090)), 4.5, 10),
           (-1, ((.222, 1.150), (.190, 1.215), (.172, 1.300)), 6.0, 13), (-1, ((.216, 1.130), (.165, 1.172), (.105, 1.198), (.045, 1.200)), 4.0, 14),
           (1, ((.355, 1.325), (.372, 1.275), (.368, 1.215)), 5.5, 10), (1, ((.398, 1.322), (.396, 1.268), (.404, 1.205)), 6.5, 10), (-1, ((.352, 1.318), (.385, 1.268), (.415, 1.205)), 5.0, 11)]


def creased(P, side):
    """height (m) of the hand-laid folds at pattern points: rounded crest, a hollow on both sides, ends fading out"""
    rng = np.random.default_rng(17); h = np.zeros(len(P))
    for sg in (1, -1):
        for pn, l, a, w in CREASES:
            l = np.array(l, float); j = rng.uniform(-.006, .006, l.shape); a, w = a * rng.uniform(.75, 1.2), w * rng.uniform(.85, 1.2)
            if sg < 0: l = l + j * 1.6; l = l[::1]
            l = (l + j) * [sg, 1]; c = J.resample(l, .003); t = np.linspace(0, 1, len(c)); k = np.nonzero((side == pn) | (side == 0) & (pn > 0))[0]; d, i = cKDTree(c).query(P[k], distance_upper_bound=.06); ok = np.isfinite(d); k, d, i = k[ok], d[ok] * 1000, i[ok]
            tg = np.gradient(c, axis=0)[i]; s = np.sign(tg[:, 0] * (P[k, 1] - c[i, 1]) - tg[:, 1] * (P[k, 0] - c[i, 0])); e = np.minimum(np.clip(t[i] / .22, 0, 1), np.clip((1 - t[i]) / .35, 0, 1)); e = e * e * (3 - 2 * e); f = np.exp(-(d / (w * .62)) ** 1.7) - .42 * np.exp(-((d - 1.45 * w) / (w * .70)) ** 2) * np.where(s > 0, 1.2, .8); h[k] += a * 1e-3 * e * f
    return h


CUT = [(-.012, 1.266), (-.073, 1.223), (-.080, 1.150), (-.083, 1.036)]            # her left front lies over the right one: from the crossing of the collar along its end down to the hem


class CuffShape:
    """the turned-up sleeve end in forearm coordinates: angle a about the axis (0 = up), distance x up the arm from the rim"""
    def __init__(self, w, s):
        from scipy.ndimage import gaussian_filter
        from scipy.interpolate import RegularGridInterpolator
        M = w.rig.world(POSE); e, h = (M[w.rig.idx[q + s]][:3, 3] for q in ('fore', 'hand')); self.s, self.d = s, (h - e) / np.linalg.norm(h - e); d = self.d; self.c = e + (h - e) * J.GRIP; u = np.array([0, 1., 0]); u -= d * (u @ d); self.u = u / np.linalg.norm(u); self.z = np.cross(d, self.u); self.e = e
        low = w.W[:, [w.rig.idx[q + r] for q in ('fore', 'hand') for r in 'LR']].sum(1); T = w.tri[(w.tri < 13380).all(1)]; ry = Rays(w.p, T[(low[T] > .3).all(1)]); a = np.linspace(-np.pi, np.pi, 73); x = np.linspace(-.02, .16, 31); D = np.cos(a)[:, None] * self.u + np.sin(a)[:, None] * self.z; o = self.c - d * x[:, None, None] + D[None] * .10; t, k = ry.cast(o.reshape(-1, 3), np.tile(-D, (31, 1)), 0, .10); r = np.where(k >= 0, .10 - t, np.nan).reshape(31, 73)
        for i in range(31): g = ~np.isnan(r[i]); r[i] = np.interp(a, a[g], r[i][g], period=2 * np.pi) if g.any() else r[i - 1]
        r = np.concatenate([gaussian_filter(np.concatenate([r[:, -20:-1], r[:, :-1], r[:, :20]], 1), (1.5, 2.))[:, 19:19 + 72], r[:, :1] * 0], 1); r[:, -1] = r[:, 0]; f = RegularGridInterpolator((x, a), r, bounds_error=False, fill_value=None); self.arm = lambda a_, x_: f(np.stack(np.broadcast_arrays(np.clip(x_, -.02, .16), (a_ + np.pi) % (2 * np.pi) - np.pi), -1))
        self.p = np.random.default_rng(5 if s == 'L' else 9).uniform(0, 6.28, 12)

    def outer(self, a, x):
        """seat of the cuff on the arm: rests on top, hangs open below, small gathers, pinched on the inside of the elbow"""
        p = self.p; q = np.clip(x / .05, -.1, 1.2); pinch = sum(-.0032 * np.exp(-((wrap(a - c0 + .5 * (q - .5) * k)) / .085) ** 2) for c0, k in ((np.pi / 2 * (1 if self.s == 'L' else -1) * -1 + .25, .5), (np.pi / 2 * (1 if self.s == 'L' else -1) * -1 - .30, -.7), (np.pi / 2 * (1 if self.s == 'L' else -1) * -1 + .85, .9)))
        return self.arm(a, x) + .0042 + .0110 * smooth(-np.cos(a), -.7, 1.) * (1 - .25 * q) + .0018 * np.abs(np.sin(a)) + (.0016 * np.sin(5 * a + p[0] + 1.6 * q) + .0010 * np.sin(8 * a + p[1] - 2.2 * q) + .0006 * np.sin(13 * a + p[2] + 3 * q)) * (.5 + .7 * np.clip(q, 0, 1)) + pinch

    def top(self, a): p = self.p; return .047 * (1 + .12 * np.sin(a + p[3]) + .07 * np.sin(2 * a + p[4]) + .03 * np.sin(5 * a + p[5]))
    def fold(self, a): p = self.p; return .0265 * (1 + .15 * np.sin(a + p[6]) + .09 * np.sin(3 * a + p[7]) + .04 * np.sin(6 * a + p[8]))


class Jacket:
    """pattern plane <-> pose space of the simulated 저고리, refined and with its smaller folds"""
    def __init__(self, d):
        v, f, P, C, side, front = (d[k] for k in ('v', 'f', 'P', 'C', 'side', 'front')); v = iron(v, f); self._maps(v, f, P, C, front)
        self.P, self.side, self.lab, self.f, self.C, self.front = J.pattern(.0046); q = np.zeros((len(self.P), 3)); n = q.copy()
        for sg in (1, -1): k = self.side == sg if sg < 0 else self.side >= 0; q[k], n[k] = self.at(self.P[k], sg)
        self.v = smooth_field(q, self.f, q, 1); k = (smooth(self.v[:, 1], 1.17, 1.25) * (np.abs(self.P[:, 0]) < .33))[:, None]; self.v += (smooth_field(q, self.f, q, 14) - self.v) * k; self.v += n * creased(self.P, self.side)[:, None]; self._maps(self.v, self.f, self.P, self.C, self.front); self.f, self.n = self.f2, self.n2; self.C = self.C2

    def _maps(self, v, f, P, C, front):
        n = vertex_normals(v, f)
        if (n * (v - [0, 1.2, .03]))[np.abs(P[:, 0]) < .1].sum() < 0: f = f[:, ::-1]; C = C[:, ::-1]; n = -n
        self.fi = {}; self.f2, self.C2, self.n2 = f, C, n
        for sg, k in ((1, front), (-1, ~front)):
            q = C[k].reshape(-1, 2); i = f[k].reshape(-1); _, u = np.unique((q / 1e-7).round(), axis=0, return_index=True); q, i = q[u], i[u]; data = np.concatenate([v[i], n[i]], 1); self.fi[sg] = (LinearNDInterpolator(q, data), NearestNDInterpolator(q, data))

    def gather(self, w):
        """the turned-up end holds the sleeve together: its cloth goes into the cuff seam in small gathers and pouches out only above it"""
        self.cuffs = {}
        for sg, s in ((1, 'L'), (-1, 'R')):
            cf = self.cuffs[s] = CuffShape(w, s); k = np.nonzero(self.P[:, 0] * sg > .30)[0]; q = self.v[k] - cf.c; x = -(q @ cf.d); end = x[self.lab[k] == 'c'].mean(); near = x < .19; k, q, x = k[near], q[near], x[near] - min(end, 0) * np.exp(-np.maximum(x[near], 0) / .03)
            q = q + cf.d * (q @ -cf.d)[:, None]; r = np.linalg.norm(q, axis=1); a = np.arctan2(q @ cf.z, q @ cf.u); h2 = cf.top(a); R = cf.outer(a, x); up = np.maximum(x - h2, 0); lim = R + .0012 + .85 * up ** .92 + (.0022 * np.sin(17 * a + 2.0 * np.sin(3 * a)) + .0014 * np.sin(29 * a + 1)) * np.exp(-(up / .020) ** 2)
            z = np.where(r > lim, lim + .010 * (1 - np.exp(-(r - lim) / .010)) * smooth(up, 0, .05), r); z = z + np.maximum(R + .0004 - z, 0) * np.exp(-(up / .020) ** 2) * (x > h2 - .010); z = np.where(x < h2 - .0015, np.minimum(z, R - .0004), z); lo = cf.arm(a, x) + .0025; z = z + smooth(-x, -.15, -.10) * (lo + .008 * np.logaddexp(0, (z - lo) / .008) - z)
            self.v[k] = cf.c - cf.d * x[:, None] + q / r[:, None] * z[:, None]
        # the back hem rides up on the ruffle of the hitched skirt and lies over its upper edge
        import ties
        c = load('chima'); ring = ties.cord(c['v'].reshape(int(c['nr']), int(c['nc']), 3)); k = np.nonzero((np.abs(self.P[:, 0]) < .262) & (self.v[:, 1] < 1.12))[0]; v = self.v[k]; a = np.arctan2(v[:, 0], v[:, 2]); g = np.exp(-np.abs(wrap(a - ties.RUFFLE) / np.radians(27)) ** 4); bins = np.linspace(-np.pi, np.pi, 91); low = np.array([v[(a >= p) & (a < q), 1].min(initial=9.) for p, q in zip(bins, bins[1:])]); m = low < 9; low = np.interp(a, (bins[:-1] + .035)[m], low[m], period=2 * np.pi)
        line = CORD + .0030 + .0030 * np.sin(3 * a + .6) + .0016 * np.sin(8 * a); line = line + (CORD + .0165 - line) * g; y = v[:, 1] + (line - low) * (1 - smooth(v[:, 1], low, low + .085)); r = np.hypot(v[:, 0], v[:, 2]); d = load('apron')['v'].reshape(int(load('apron')['nr']), -1, 3)[0]; fa = np.arctan2(d[:, 0], d[:, 2]); i = np.argsort(fa); band = np.interp(a, fa[i], np.hypot(d[:, 0], d[:, 2])[i], left=0, right=0)
        need = np.maximum(np.interp(a, *ring, period=2 * np.pi) + .0065 + .0120 * g, band + .0150) - .30 * np.maximum(y - CORD - .030, 0); r2 = r + np.logaddexp(0, (need - r) / .0025) * .0025 * (1 - smooth(y, CORD + .025, CORD + .135)); self.v[k] = np.stack([v[:, 0] * r2 / r, y, v[:, 2] * r2 / r], 1)
        self._maps(self.v, self.f, self.P, self.C, self.front); self.f, self.n = self.f2, self.n2; self.C = self.C2; return self

    def at(self, q, sg):
        a = self.fi[sg][0](q); bad = np.isnan(a[:, 0]); a[bad] = self.fi[sg][1](q[bad]); n = a[:, 3:]; return a[:, :3], n / np.linalg.norm(n, axis=1, keepdims=True)


def jacket_uv(q, f):
    """texels of pattern points; f: front panel"""
    x0, y0 = UV['jacket']; sc = SC['jacket']; return np.stack([(q[..., 0] * np.where(f, 1, -1) + J.CUFF) * sc + x0, (J.SH - q[..., 1]) * sc + y0 + np.where(f, 0, (J.SH - J.HEM + .034) * sc)], -1)


def jacket_piece(w, jk, tr):
    P, side, lab, T, C, front = J.pattern(.0133, CUT); pos = np.zeros((len(P), 3)); nor = pos.copy(); cut = J.resample(np.array(CUT), .002); poly = np.array(CUT + [(.9, 1.0), (.9, 1.5), (0, 1.5), CUT[0]])
    for sg in (1, -1): k = side == sg if sg < 0 else side >= 0; pos[k], nor[k] = jk.at(P[k], sg)
    if ((nor * (pos - [0, 1.2, .03]))[np.abs(P[:, 0]) < .1]).sum() < 0: nor = -nor
    # the overlapping front: its triangles get their own vertices along the cut, raised over the other front
    cen = C.mean(1); over = front & J.inside(np.array(CUT + [(.9, .9), (.9, 1.6), (-.012, 1.6)]), cen); dc = cKDTree(J.resample(np.array(CUT), 2e-4)).query(P)[0]; on = np.nonzero(dc < 5e-4)[0]; n0 = len(P); new = np.full(n0, -1); new[on] = n0 + np.arange(len(on)); T = T.copy(); m = over[:, None] & (new[T] >= 0); T[m] = new[T][m]
    P, side, lab, dc = np.r_[P, P[on]], np.r_[side, side[on]], np.r_[lab, lab[on]], np.r_[dc, dc[on]]; pos, nor = np.r_[pos, pos[on]], np.r_[nor, nor[on]]; top = np.zeros(len(P), bool); top[T[over]] = True; lift = .0032 * np.exp(-(dc / .030) ** 2) * top; pos = pos + nor * lift[:, None]
    key = np.concatenate([T.reshape(-1, 1), (jacket_uv(C, np.repeat(front[:, None], 3, 1)).reshape(-1, 2) * 64).round()], 1); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); vi = T.reshape(-1)[i]; tri = inv.reshape(-1, 3); uv = jacket_uv(C, np.repeat(front[:, None], 3, 1)).reshape(-1, 2)[i]; V = pos[vi]; pat = C.reshape(-1, 2)[i]; fr = np.repeat(front, 3)[i]; ov = np.repeat(over, 3)[i]
    if (vertex_normals(V, tri) * (V - [0, 1.2, .03]))[np.abs(P[vi][:, 0]) < .1].sum() < 0: tri = tri[:, ::-1]
    hu = jacket_uv(jk.C, np.repeat(jk.front[:, None], 3, 1)); hv = jk.f.reshape(-1); N = nor[vi]
    # nothing of the jacket is needed below the collar band; what stays next to it lies under it
    git = [q for q in tr if q.kind == 'git']; under = []
    for q in git: G = q.P.reshape(*q.grid, 3); t = .5; under.append(np.concatenate([G[:, 2:5], (G[:, 4] * (1 - t) + G[:, 5] * t)[:, None]], 1))
    cov = Rays(*stack(*[(g.reshape(-1, 3), quads(grid_tri(*g.shape[:2]))) for g in under])); tt, k = cov.cast(V - N * .026, N, 0, .048); m = k >= 0
    for sg in (1, -1): path, sd = neck_path(sg, 0); k = np.nonzero(pat[:, 0] * sg > -.004)[0]; f_ = np.where(fr[k], 1, -1); m[k] |= np.minimum(*[np.where(f_ == z, cKDTree(path[sd == z]).query(pat[k])[0], 9) for z in (1, -1)]) < .010
    # the edge that disappears under the band is pressed below it, and its surroundings follow softly
    push = np.zeros((len(V), 3)); hold = np.zeros(len(V), bool); ed = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); same = np.unique((V * 2e5).round(), axis=0, return_inverse=True)[1].ravel()
    for q in git:
        b3 = np.array([(i, j, 7 - i - j) for i in range(8) for j in range(8 - i)]) / 7.; ps, nq = (np.einsum('bk,tka->tba', b3, x[q.tri]).reshape(-1, 3) for x in (q.P, welded_normals(q.P, q.tri))); nq /= np.linalg.norm(nq, axis=1, keepdims=True) + 1e-9
        i = cKDTree(ps).query(V)[1]; e_ = V - ps[i]; h = (e_ * nq[i]).sum(1); lat = np.linalg.norm(e_ - nq[i] * h[:, None], axis=1); k = (lat < .0045) & (h > -.0030) & (h < .012); push[k] = -nq[i[k]] * (h[k] + .0018).clip(0)[:, None]; hold |= k
    ns = same.max() + 1; f = np.zeros((ns, 3)); hs = np.zeros(ns, bool); np.logical_or.at(hs, same[hold], True); f[same[hold]] = push[hold]; f0 = f.copy(); ea, eb = same[np.r_[ed[:, 0], ed[:, 1]]], same[np.r_[ed[:, 1], ed[:, 0]]]; deg = np.bincount(ea, minlength=ns) + 1e-9
    for _ in range(3): f = np.where(hs[:, None], f0, np.stack([np.bincount(ea, f[eb, c], ns) for c in range(3)], 1) / deg[:, None])
    V = V + f[same]
    for sg, r in ((1, 'L'), (-1, 'R')):                    # the sleeve ends in the seam of the cuff
        cf = jk.cuffs[r]; k = np.nonzero(P[vi][:, 0] * sg > .36)[0]; q = V[k] - cf.c; x = -(q @ cf.d); q = q + cf.d * x[:, None]; rr = np.linalg.norm(q, axis=1); a = np.arctan2(q @ cf.z, q @ cf.u); h2 = cf.top(a); lim = np.where(x < h2 + .001, cf.outer(a, x) - .0010, 9.); m[k[(x < h2 - .0035) & (rr < .09)]] = True; V[k] += q / rr[:, None] * np.minimum(lim - rr, 0)[:, None]
    tri = tri[~m[tri].all(1)]
    # turned edges: hem all round, and the edge of the overlapping front
    e = np.sort(np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1); e, c = np.unique(e, axis=0, return_counts=True); e = e[c == 1]; hem = e[(lab[vi[e]] == 'h').any(1) & (np.abs(pat[e][:, :, 1].mean(1) - J.HEM) < .024)]; on_ = (dc[vi[e]] < 1e-3).all(1) & (pat[e][:, :, 1] < 1.262).all(1); rim = e[on_ & ov[e].all(1)]; lap = e[on_ & ~ov[e].any(1)]; add = []; o = len(V); W_ = []
    for ed, dn, prof in ((hem, np.array([0, -1.]), ((.0011, -.0007), (.0009, -.0027), (-.012, -.0036))), (rim, np.array([-1., 0]), ((.0014, -.0012), (-.0010, -.0100))), (lap, np.array([1., 0]), ((.0080, -.0024), (.0220, -.0052)))):   # the under front runs on below the upper one
        u = np.unique(ed); idx = {a: b for b, a in enumerate(u)}; s = np.where(fr[u], 1, -1) if dn[0] == 0 else np.ones(len(u)); q = pat[u] - dn * .012; back = np.zeros((len(u), 3))
        for z in (1, -1): k = s == z; back[k] = jk.at(q[k], z)[0] if k.any() else 0
        d = V[u] - back - N[u] * lift[vi[u]][:, None] * 0; d -= N[u] * (d * N[u]).sum(1, keepdims=True); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; rows = [V[u]] + [V[u] + d * a + N[u] * b for a, b in prof]
        if dn[0] > 0: at_ = [jk.at(pat[u] + dn * a, 1) for a, b in prof]; rows[1:] = [p_ + n_ * b for (p_, n_), (a, b) in zip(at_, prof)]
        ruv = [jacket_uv(pat[u] + dn * t * (-1 if dn[0] > 0 else 1), fr[u]) for t in np.r_[0, .0016, .004, .014][:len(rows)]]; add.append((np.stack(rows), np.stack(ruv), np.array([[idx[a], idx[b]] for a, b in ed]), u, dn[0] > 0))
    VV, UU, TT, src = [V], [uv], [tri], [np.arange(len(V))]
    for rows, ruv, ed, u, flap in add:
        R_, n = rows.shape[:2]; f = []
        for r in range(R_ - 1): a, b = ed[:, 0] + r * n, ed[:, 1] + r * n; f.append(np.stack([a, b, b + n], 1)); f.append(np.stack([a, b + n, a + n], 1))
        f = np.concatenate(f); q = rows.reshape(-1, 3); nn = np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]]); ref = np.concatenate([np.concatenate([(rows[r + 1] - rows[r]), ]) * 0 for r in range(R_ - 1)]); want = np.repeat(np.arange(R_ - 1), 2 * len(ed)); out = np.concatenate([np.repeat([[0, -1., 0]] if len(ed) and R_ == 4 else [[-1., 0, 0]], len(ed) * 2, 0) for r in range(R_ - 1)]); inside_ = -N[u][np.concatenate([np.r_[ed[:, 0], ed[:, 0]] for r in range(R_ - 1)])]; out = np.where((want == R_ - 2)[:, None] & (R_ == 4), inside_, out); out = -inside_ if flap else out; fl = (nn * out).sum(1) < 0; f[fl] = f[fl][:, ::-1]; f = np.concatenate([f, f[:, ::-1]]) if R_ == 3 and not flap else f; TT.append(f + sum(len(x) for x in VV)); VV.append(q); UU.append(ruv.reshape(-1, 2)); src.append(np.tile(u, R_))
    src = np.concatenate(src)
    # the body of the jacket stays with the torso; sleeves turn at the elbow by their length along the pattern
    ix = w.rig.idx; x = np.abs(P[vi][:, 0]); W = near_weights(w, V, tri, 14); arm = [ix[q + r] for q in ('arm', 'fore') for r in 'LR']; t = np.maximum(W[:, arm].sum(1) * smooth(x, .165, .275), smooth(x, .285, .36)) * np.maximum(smooth(P[vi][:, 1], 1.115, 1.215), smooth(x, .25, .32)); W = np.zeros_like(W); W[:, ix['core']] = 1 - t; jk.elbow = {}
    for sg, r in ((1, 'L'), (-1, 'R')):
        e = w.rig.world(POSE)[ix['fore' + r]][:3, 3]; xs = np.linspace(.34, .56, 45); c = [np.concatenate([jk.at(np.array([[sg * u, J.shoulder(u) - v] for v in (.02, .06, .10)]), z)[0] for z in (1, -1)]).mean(0) for u in xs]; xe = jk.elbow[r] = xs[np.linalg.norm(np.array(c) - e, axis=1).argmin()]
        k = P[vi][:, 0] * sg > 0; f = smooth(x[k], xe - .055, xe + .045); W[k, ix['arm' + r]] = t[k] * (1 - f); W[k, ix['fore' + r]] = t[k] * f
    print('elbows', jk.elbow); W = smooth_field(V, tri, W, 5); W /= W.sum(1, keepdims=True)
    b3 = np.array([(i, j, 4 - i - j) for i in range(5) for j in range(5 - i)]) / 4.; near = 1 - smooth(cKDTree(np.concatenate([np.einsum('bk,tka->tba', b3, q.P[q.tri]).reshape(-1, 3) for q in git])).query(V)[0], .012, .075); W *= (1 - near)[:, None]; W[:, ix['core']] += near          # moves with the band that lies on it
    return Piece('jacket', 'jacket', P=np.concatenate(VV), tri=np.concatenate(TT), uv=np.concatenate(UU), W=W[src], HP=jk.v[hv], HN=jk.n[hv], Huv=hu.reshape(-1, 2), Ht=np.arange(len(hv)).reshape(-1, 3), sc=SC['jacket'])


def near_weights(w, V, tri, n, k=8):
    """body weights of the closest clothed body region, smoothed over the cloth"""
    ok = np.nonzero(w.p[:13380, 1] > .8)[0]; ok = ok[w.W[ok, w.rig.idx['head']] < .5]; F = w.W[ok].copy(); h, f, a = (w.rig.idx[q] for q in ('hips', 'core', 'head'))
    F[:, f] += F[:, h] + F[:, a]; F[:, h] = F[:, a] = 0
    for s in 'LR': F[:, w.rig.idx['fore' + s]] += F[:, w.rig.idx['hand' + s]]; F[:, w.rig.idx['hand' + s]] = 0; F[:, f] += F[:, w.rig.idx['thigh' + s]]; F[:, w.rig.idx['thigh' + s]] = 0
    d, i = cKDTree(w.p[ok]).query(V, k); q = 1 / (d + .004) ** 2; X = np.einsum('vk,vkj->vj', q / q.sum(1, keepdims=True), F[i]); X = smooth_field(V, tri, X, n); return X / X.sum(1, keepdims=True)


# ---- trims -----------------------------------------------------------------------------------------------------------------

def strip_piece(name, kind, w, G, uvbox, flip=False, hang=None, W=None, sc=None, orient=None):
    """regular grid of points G (rows along, columns across) -> piece; uvbox (x0, y0, x1, y1) with rows along x"""
    R, C = G.shape[:2]; P = G.reshape(-1, 3); q = grid_tri(R, C); tri = split_quads(P, q); tri = tri[:, ::-1] if flip else tri
    al = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]; ac = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2).mean(0))]
    x0, y0, x1, y1 = uvbox; u, v = np.meshgrid(x0 + ac * 0, y0 + 0 * al) if False else (None, None)
    uv = np.stack(np.broadcast_arrays((x0 + al / al[-1] * (x1 - x0))[:, None], (y0 + ac / ac[-1] * (y1 - y0))[None]), -1).reshape(-1, 2)
    if orient is not None:                                  # reference points or centre the surface must face away from
        if (vertex_normals(P, tri) * (P - (orient.reshape(-1, 3) if np.ndim(orient) > 1 else orient))).sum() < 0: tri = tri[:, ::-1]
    N = welded_normals(P, tri); W = np.zeros((len(P), 15)) if W is None else W; return Piece(name, kind, P=P, tri=tri, uv=uv, W=W, HP=P, HN=N, Huv=uv, Ht=tri, length=al[-1], width=ac[-1], grid=(R, C))


def neck_path(sg, ext, n1=9, n2=22, n3=6):
    """from the back of the neck over the shoulder down her left (+1) or right (-1) front to the crossing and `ext` metres beyond"""
    nx = J.NX; b, l = J.outline(False, .004); nb = b[l == 'n']; nb = nb[nb[:, 0] * sg >= -1e-9]; nb = nb[np.argsort(np.abs(nb[:, 0]))]; f0 = np.array([[sg * nx, J.shoulder(nx)]]); nb = np.r_[[[0, nb[0, 1]]], nb[1:], f0]
    f, l = J.outline(True, .004); nf = f[l == 'n']; V = np.argmin(nf[:, 1]); vx = nf[V, 0]; nf = nf[(nf[:, 0] >= vx) if sg > 0 else (nf[:, 0] <= vx)]; nf = nf[np.argsort(-nf[:, 1])]; nf = np.r_[f0, nf]
    uniq = lambda q: q[np.r_[True, np.linalg.norm(np.diff(q, axis=0), axis=1) > 1e-5]]; nb, nf = uniq(nb), uniq(nf)
    r = lambda q, n: J.resample(q, 1e-9 + np.linalg.norm(np.diff(q, axis=0), axis=1).sum() / (n - 1) * 1.0001)
    B, F = r(nb, n1), r(nf, n2); path = np.r_[B, F[1:]]; side = np.r_[-np.ones(len(B) - 1), np.ones(len(F))]
    if ext: d = np.array(CUT[1]) - CUT[0] if sg > 0 else F[-1] - F[-4]; d /= np.linalg.norm(d); e = F[-1] + d * np.linspace(0, ext, n3 + 1)[1:, None]; path = np.r_[path, e]; side = np.r_[side, np.ones(len(e))]
    return path, side


def core_w(w, n): W = np.zeros((n, 15)); W[:, w.rig.idx['core']] = 1; return W


# upper edge of the 깃: follows the neck a centimetre away from it and stands up behind it (her left, her right), down to the crossing on the chest
NECK = {1: [(0, 1.405, -.012), (.028, 1.403, -.007), (.050, 1.395, .014), (.0545, 1.371, .044), (.042, 1.335, .074), (.018, 1.303, .092), (-.012, 1.270, .106)],
        -1: [(0, 1.405, -.012), (-.028, 1.403, -.007), (-.050, 1.395, .014), (-.0545, 1.371, .044), (-.044, 1.335, .073), (-.028, 1.303, .091), (-.012, 1.270, .106)]}


def collar_frame(w, jk, sg, ext):
    """ruled surface of the collar band, sewn into the bodice along its lower edge: upper edge E, direction A across, normal N, width per row, arc
    length, index of the crossing, bulge that carries the band over the jacket"""
    g = lambda q, k: gaussian_filter1d(q, k, axis=0, mode='nearest'); path, side = neck_path(sg, ext); v = len(path) - 1 - (6 if ext else 0); d = np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); n = np.stack([d[:, 1], -d[:, 0]], 1) * (-sg * side)[:, None]; nb = int((side < 0).sum()); b = np.r_[smooth(np.arange(nb) / nb, .35, 1.), .9 * (1 - smooth(np.arange(len(path) - nb), 0, 6))][:, None]; n = n * (1 - b) + np.array([sg, -.10]) * b; n[0] = [0, np.sign(n[0, 1])]; n /= np.linalg.norm(n, axis=1, keepdims=True)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; seam = np.interp(s, [0, .06, .10, .16, .22], [.027, .025, .026, .040, .047]); ts = np.linspace(.002, 1, 11); S = np.zeros((len(path), 11, 3)); M = S.copy()
    for j, t in enumerate(ts):
        q = path + n * (t * seam)[:, None]; q[:, 1] = np.minimum(q[:, 1], J.shoulder(np.abs(q[:, 0])))
        for z in (1, -1): k = side == z; S[k, j], M[k, j] = jk.at(q[k], z)
    if (M * (S - [0, 1.2, .02])).sum() < 0: M = -M
    c = J.curve(NECK[sg]); i = np.maximum.accumulate(cKDTree(c).query(S[:v + 1, 0])[1]); i[0], i[-1] = 0, 199; E = S[:, 0].copy(); E[:v + 1] = c[np.round(gaussian_filter1d(i.astype(float), 1.5, mode='nearest')).astype(int)]; E = g(E, 1.2); E[0] = c[0]
    dd, i = cKDTree(w.p[:13380]).query(E, 6); pn = w.n[i].mean(1); pn /= np.linalg.norm(pn, axis=1, keepdims=True); h = ((E - w.p[i].mean(1)) * pn).sum(1); E = E + pn * g(np.clip(.0065 - h, 0, .02), 1.)[:, None]; L = g(S[:, -1], 1.3); L[0] = S[0, -1]; L[0, 0] = E[0, 0] = 0
    wid = np.linalg.norm(L - E, axis=1); A_ = (L - E) / wid[:, None]; N = g(M.mean(1), 2.); N[0, 0] = 0; N -= A_ * (N * A_).sum(1, keepdims=True); N /= np.linalg.norm(N, axis=1, keepdims=True)
    e = S - E[:, None]; fr = np.clip((e * A_[:, None]).sum(2) / wid[:, None], .0, 1); hh = (e * N[:, None]).sum(2); need = ((hh + .0022) / np.maximum(4 * fr * (1 - fr), .30)).max(1); bulge = np.maximum(g(np.maximum(need, .0030), 1.6), .0030); bulge = np.minimum(np.maximum(bulge, need * .9), .016); return E, A_, N, wid, s, v, bulge


def laid(E, A_, N, prof, wid, bulge, base=0.):
    """band over a collar frame; prof: (part of the width, height in metres), closed at the far end"""
    base = np.broadcast_to(base, len(E))[:, None]; at = lambda i, a, h: E[i] + A_[i] * (a * wid[i])[:, None] + N[i] * (h + base[i] + 4 * bulge[i][:, None] * max(a * (1 - a), 0)); al = np.arange(len(E)); G = np.stack([at(al, a, h) for a, h in prof], 1); d = G[-1] - G[-2]; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; mid = np.stack([at(al[-1:], a, min(h, 0) - .0015)[0] for a, h in prof]); return np.concatenate([G, G[-1:] + d * .0004 - N[-1] * .0006, (mid + d * .0004)[None]])


def trims(w, jk):
    """깃 with 동정 and its pale lining"""
    spec = []
    for sg, k, ext in ((-1, 2, .034), (1, 1, .0746)):
        E, A_, N, wid, s, v, bulge = collar_frame(w, jk, sg, ext); x = s - s[v]                       # distance from the crossing
        base = np.where(sg > 0, .0058 * smooth(x, -.075, -.030) - .0022 * smooth(x, .035, .074), 0.)
        G = laid(E, A_, N, ((0, -.0030), (-.012, .0002), (.015, .0024), (.33, .0032), (.66, .0030), (.955, .0024), (1., .0010), (1.004, -.0022)), wid, bulge, base); spec.append((f'git{k}', 'git', G))
        q = x <= (.026 if sg > 0 else .012); f = .0185 / wid[q]; pr = ((-.045, -.0044), (-.080, -.0002), (-.062, .0036), (-.010, .0050), (.88, .0053), (.985, .0048), (1.0, .0026)); e, a_, n_, b_, z = E[q], A_[q], N[q], bulge[q], np.broadcast_to(base, len(E))[q]; G = np.stack([e + a_ * (a * .0185)[None].repeat(len(e), 0) * 1. + n_ * (h + z + 4 * b_ * np.clip(a * f, 0, 1) * (1 - np.clip(a * f, 0, 1)))[:, None] if np.ndim(a) else e + a_ * (a * .0185) + n_ * (h + z + 4 * b_ * np.clip(a * f, 0, 1) * (1 - np.clip(a * f, 0, 1)))[:, None] for a, h in pr], 1); d = G[-1] - G[-2]; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; G = np.concatenate([G, G[-1:] + d * .0004 - n_[-1] * .0012, G[-1:] + d * .0004 - n_[-1] * .0050]); spec.append((f'dong{k}', 'dongjeong', G))
        q = x <= .010; e, a_, n_ = E[q], A_[q], N[q]; G = np.stack([e - n_ * .0040 + a_ * .0002, e - n_ * .0046 + a_ * .0045, e - n_ * .0052 + a_ * .012, e - n_ * .0062 + a_ * .021, e - n_ * .0085 + a_ * .032], 1)[:, ::-1]; spec.append((f'inner{k}', 'inner', G))
    for a, b in zip(spec[:3], spec[3:]): a[2][0] = b[2][0] = (a[2][0] + b[2][0] * [-1, 1, 1] * [-1, 1, 1]) / 2          # both halves meet at the centre back
    out = [strip_piece(n, k, w, G, UV[n], W=core_w(w, G.shape[0] * G.shape[1]), orient=np.array([0, 1.2, .02])) for n, k, G in spec]
    for q in out:
        if q.kind == 'inner':                   # the lining faces the neck
            c = np.array([0, 1.36, .02]); m = (welded_normals(q.P, q.tri) * (q.P - c) * [1, 0, 1]).sum(1)[:4 * q.grid[1]].sum()
            if m > 0: q.tri = q.tri[:, ::-1]; q.Ht = q.tri; q.HN = -q.HN
    return out


def cuffs(w, jk, jp):
    """sleeve ends turned up twice: the pale lining lies in two uneven layers on the forearm, open below, and closes against the arm inside"""
    out = []
    for s in 'LR':
        cf = jk.cuffs[s]; n = 36; a = np.arange(n) / n * 2 * np.pi - np.pi; D = np.cos(a)[:, None] * cf.u + np.sin(a)[:, None] * cf.z; h1, h2 = cf.fold(a), cf.top(a); p = cf.p; wob = .0012 * np.sin(3 * a + p[9]) + .0008 * np.sin(7 * a + p[10]); R = lambda x: cf.outer(a, x); full = .0008 * np.sin(4 * a + p[11])
        rows = [(.040 + 0 * a, cf.arm(a, .040) + .0006), (.022 + 0 * a, .5 * (cf.arm(a, .022) + R(.022)) - .0012), (.005 + 0 * a, R(.005) - .0034), (-.0036 + wob, R(0) - .0014), (-.0046 + wob, R(0) + .0020), (-.0010 + wob, R(0) + .0050 + full), (.0095 + wob, R(.010) + .0064 + full * 2), (h1 - .0045, R(h1) + .0062 + full), (h1 - .0004, R(h1) + .0048), (h1 - .0010, R(h1) + .0026), (h1 + .0045, R(h1) + .0030), (.5 * (h1 + h2) + .003, R(.5 * (h1 + h2)) + .0042 - full), (h2 - .0030, R(h2) + .0036), (h2 + .0002, R(h2) + .0020), (h2 - .0012, R(h2) - .0008)]
        G = np.stack([cf.c - cf.d * x[:, None] + D * r[:, None] for x, r in rows], 1); G = np.concatenate([G, G[:1]]); W = np.zeros((G[..., 0].size, 15)); W[:, w.rig.idx['fore' + s]] = 1; pc = strip_piece(f'cuff{s}', 'cuff', w, G, UV['cuff' + s], W=W); mid = G[:-1, 6].mean(0)
        if (vertex_normals(pc.P, pc.tri).reshape(G.shape)[:-1, 6] * (G[:-1, 6] - mid)).sum() < 0: pc.tri = pc.tri[:, ::-1]; pc.Ht = pc.tri; pc.HN = -pc.HN
        pc.ring = (cf.c, cf.d); out.append(pc)
    return out


# ---- skirts and apron --------------------------------------------------------------------------------------------------------

def low_grid(d, P, kind, closed, rows, cols, W=None):
    """regular subset of a draped grid (with a closing column) and the matching full-resolution mesh; the texture follows the cloth itself"""
    nr, nc = int(d['nr']), int(d['nc']); G = P.reshape(nr, nc, 3); V, U = d['V'], d['U'].ravel(); x0, y0 = UV[kind]; sc = SC[kind]
    if closed: G = close(G); V = np.concatenate([V, V[:, :1]], 1)
    U = U[:G.shape[1]]; UVg = np.stack([np.broadcast_to(U, V.shape) * sc + x0, (V - (d['V'].min() if kind != 'under' else V.max() - .30)) * sc + y0], -1); M = G.shape[1]; ri = np.unique(np.round(rows).astype(int)); ci = np.unique(np.round(cols).astype(int)); g = G[np.ix_(ri, ci)]; u = UVg[np.ix_(ri, ci)]
    HP = G.reshape(-1, 3); Ht = split_quads(HP, grid_tri(nr, M)); lp = g.reshape(-1, 3); lt = split_quads(lp, grid_tri(len(ri), len(ci))); Ht, _ = outward(HP, Ht); lt, _ = outward(lp, lt); return Piece(kind, kind, P=lp, tri=lt, uv=u.reshape(-1, 2), HP=HP, HN=welded_normals(HP, Ht), Huv=UVg.reshape(-1, 2), Ht=Ht, sc=sc, grid=g.shape[:2])


def best_grid(d, P, kind, closed, target):
    """like low_grid, but with the triangles laid along the folds"""
    from simplify import simplify
    q = low_grid(d, P, kind, closed, [0, 1], [0, 1]); nr, nc = int(d['nr']), int(d['nc']); r, c, tri = simplify(P.reshape(nr, nc, 3), target, closed); i = r * (nc + 1 if closed else nc) + c; q.P = q.HP[i]; q.uv = q.Huv[i]; q.tri, _ = outward(q.P, tri); q.cell = np.stack([r, c], 1); q.grid = None; return q


def folds_first(P, nr, nc, m, rows):
    """m columns of a pleated grid, placed where the folds turn"""
    G = P.reshape(nr, nc, 3)[rows]; t = np.roll(G, -1, 1) - G; t /= np.linalg.norm(t, axis=2, keepdims=True) + 1e-9; c = np.linalg.norm(t - np.roll(t, 1, 1), axis=2).mean(0); l = np.linalg.norm(np.roll(G, -1, 1) - G, axis=2).mean(0); q = c / c.mean() + 1.1 * l / l.mean(); q = np.r_[0, np.cumsum(q)]; return np.interp(np.linspace(0, q[-1], m + 1), q, np.arange(nc + 1))


def unseen(P, tri, occl, rays=96, keep=None, sides=(1, -1), bias=.0015):
    """triangles from which nothing outside can be seen (both faces, since cloth is drawn double sided)"""
    ry = Rays(*occl); n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; see = np.zeros(len(tri), bool)
    i = np.arange(rays) + .5; ph = i * 2.399963; z = 1 - 2 * i / rays; r = np.sqrt(1 - z * z); D = np.stack([r * np.cos(ph), z, r * np.sin(ph)], 1); D = D[D[:, 1] > -.55]
    for b in ((1 / 3, 1 / 3, 1 / 3), (.8, .1, .1), (.1, .8, .1), (.1, .1, .8)):
        c = np.einsum('k,tka->ta', np.array(b), P[tri])
        for d in D:
            s = n @ d; o = c + n * np.where(s > 0, bias, -bias)[:, None]; k = ry.cast(o, np.tile(d, (len(c), 1)), 0, 3.)[1]; see |= (k < 0) & (np.abs(s) > .03)
    return ~see if keep is None else ~see & ~keep


def calm(d, s, closed):
    """irons out the short ripples along the threads of a pleat; the pleats themselves run the other way and stay"""
    G = d['v'].reshape(int(d['nr']), int(d['nc']), 3); S = gaussian_filter1d(G, s, axis=0, mode='nearest'); S = gaussian_filter1d(S, .7, axis=1, mode='wrap' if closed else 'nearest'); k = np.clip(np.minimum(np.arange(len(G)), len(G) - 1 - np.arange(len(G))) / 4., 0, 1)[:, None, None]; d['v'] = (G + (S - G) * k).reshape(-1, 3)


def opened(d, s0=1.1, s1=9.):
    """the swag hangs in open folds: cloth that has fallen over itself below the hip is drawn flat, most at the pulled-up side"""
    from scipy.ndimage import gaussian_filter
    nr, nc = int(d['nr']), int(d['nc']); G = d['v'].reshape(nr, nc, 3); th = np.arctan2(G[..., 0], G[..., 2]); k = np.exp(-np.abs(wrap(th - TUCK - .12) / np.radians(58)) ** 4) * (1 - smooth(G[..., 1], .74, .96)); k = gaussian_filter(k, (5, 9), mode=('nearest', 'wrap')); out = gaussian_filter1d(G, s0, axis=1, mode='wrap')
    for s in np.geomspace(s0 * 1.6, s1, 5): a = np.clip((k * s1 - s * .62) / (s * .38), 0, 1)[..., None]; out = out + (gaussian_filter1d(G, s, axis=1, mode='wrap') - out) * a
    d['v'] = out.reshape(-1, 3)


def swagged(d, lo=4, hi=206, top=.80, rise=.375):
    """the hitched side as one wide swag: the solver folds the surplus cloth into a pocket behind it; here the columns of that pocket are spread along
    a rounded hem line, on the outside of the drape, with folds that fan out from the string"""
    from scipy.ndimage import gaussian_filter
    nr, nc = int(d['nr']), int(d['nc']); G = d['v'].reshape(nr, nc, 3).copy(); f = split_quads(G.reshape(-1, 3), grid_quads(nr, nc)); ry = Rays(G.reshape(-1, 3), f); c = np.arange(lo, hi + 1); S = G[:, c]; th = np.arctan2(S[..., 0], S[..., 2]); s = (c - lo) / (hi - lo); y = S[..., 1]; k = 1 - smooth(y, .58, top)
    T0 = gaussian_filter1d(th[:, 0], 3, mode='nearest')[:, None]; T1 = gaussian_filter1d(th[:, -1], 3, mode='nearest')[:, None]; t = T0 + (T1 - T0) * s; h = y[-1]; peak = np.exp(-np.abs((t[-1] - TUCK) / np.radians(27)) ** 2.4); base = h[0] + (h[-1] - h[0]) * s; e = smooth(np.minimum(s, 1 - s), 0, .06); hem = gaussian_filter1d(h * (1 - e) + (base + (rise - base) * peak) * e, 5, mode='nearest'); hem = hem * smooth(np.minimum(s, 1 - s), 0, .05) + h * (1 - smooth(np.minimum(s, 1 - s), 0, .05))
    Y = np.where(y < top, top + (hem - top) * (y - top) / (h - top), y); t = th + (t - th) * k; D = np.stack([np.sin(t), 0 * t, np.cos(t)], -1).reshape(-1, 3); q, i = ry.cast(D * .6 + np.stack([0 * t, Y, 0 * t], -1).reshape(-1, 3), -D, 0, .55); r = np.where(i >= 0, .6 - q, np.nan).reshape(t.shape)
    for j in range(r.shape[1]): m = np.isfinite(r[:, j]); r[:, j] = np.interp(np.arange(nr), np.nonzero(m)[0], r[m, j])
    r0 = np.hypot(S[..., 0], S[..., 2]); w = smooth(np.minimum(s, 1 - s), 0, .12); r = np.minimum(r, .30); R = gaussian_filter(r, (4, 9), mode='nearest'); fan = .0062 * np.sin(2 * np.pi * (5.4 * s + .35 * np.sin(5 * s + 1))) * w * smooth(-Y, -.86, -.56) + .010 * w * (1 - smooth(Y, .34, .60)); R = r0 + (R + fan - r0) * k * w
    G[:, c] = np.stack([np.sin(t) * R, Y, np.cos(t) * R], -1); d['v'] = G.reshape(-1, 3)


def grid_quads(nr, nc):
    r, c = np.mgrid[0:nr - 1, 0:nc]; a, b = r * nc + c, r * nc + (c + 1) % nc; return np.stack([a, b, b + nc, a + nc], -1).reshape(-1, 4)


def sampler(d, P, closed):
    """points and normals of a draped grid at fractional rows and columns"""
    from scipy.ndimage import map_coordinates
    nr, nc = int(d['nr']), int(d['nc']); G = P.reshape(nr, nc, 3); G = close(G) if closed else G; X = G.reshape(-1, 3); t = split_quads(X, grid_tri(nr, G.shape[1])); t, _ = outward(X, t); N = welded_normals(X, t).reshape(G.shape); f = lambda F: lambda r, c: np.stack([map_coordinates(F[..., k], [r, c], order=1, mode='nearest') for k in range(F.shape[2])], -1); n = f(N)
    return f(G), lambda r, c: (lambda m: m / np.linalg.norm(m, axis=-1, keepdims=True))(n(r, c))


def rows_at(V, c, depth):
    """fractional row at `depth` metres of cloth above the hem, for the columns c"""
    nr, nc = V.shape; r = np.arange(nr); return np.array([np.interp(V[-1, int(j) % nc] - e, V[:, int(j) % nc], r) for j, e in zip(c, np.broadcast_to(depth, len(c)))])


def turned_hem(d, P, low, shell, W_of):
    """the hem is doubled over and rounded; where the skirt is hitched up it has turned outwards and shows its paler reverse"""
    nr, nc = int(d['nr']), int(d['nc']); at, no = sampler(d, P, True); c = np.unique(low.cell[low.cell[:, 0] == nr - 1, 1]).astype(float); E = at(np.full(len(c), nr - 1.), c); th = np.arctan2(E[:, 0], E[:, 2]); u = c / nc * 2 * np.pi; w = .0062 + .0010 * np.sin(3 * u + 1) + .036 * np.exp(-np.abs(wrap(th - TUCK - .10) / np.radians(56)) ** 3) * (1 + .10 * np.sin(5 * u) + .08 * np.sin(9 * u + 2)); ry = Rays(low.P, low.tri); out = []
    deep = .25 * np.exp(-np.abs(wrap(th - TUCK - .10) / np.radians(98)) ** 6)
    for a, b, o in ((0, .050 + deep, -.0070 - .055 * deep), (0, .034 + .58 * deep, -.0062 - .045 * deep), (0, .014 + .20 * deep, -.0046 - .030 * deep), (0, .0014, -.0034), (0, -.0016, -.0010), (0, -.0006, .0018), (.25, .002, .0040), (.62, 0, .0046), (1, -.0024, .0036), (1, .0002, .0020), (1, -.0012, -.0010)):
        e = a * w + b; r = rows_at(d['V'], c, np.maximum(e, 0)); p, n = at(r, c), no(r, c); p = p + np.array([0, 1., 0]) * np.minimum(e, 0)[:, None]
        if np.ndim(o) == 0 and o > 0: t, k = ry.cast(p + n * .02, -n, 0, .04); h = np.where(k >= 0, .02 - t, 0).clip(-.004, .012); p = p + n * h[:, None]
        s_ = np.clip(deep / .10, 0, 1)[:, None] if np.max(b) > .0135 else 0.; ps_ = gaussian_filter1d(np.concatenate([p[-13:-1], p, p[1:13]]), 3., axis=0)[12:-12]; q_ = p + n * (o[:, None] if np.ndim(o) else o) + (ps_ - p) * s_
        if np.max(b) > .0135: rr = np.hypot(q_[:, 0], q_[:, 2]); k_ = np.minimum(rr, innermost(q_, shell, (-.07, 0, .07), (-.02, 0, .02))[0] - .0055) / rr; q_ = q_ * np.stack([k_, 0 * k_ + 1, k_], 1)
        out.append(q_)
    G = np.stack(out, 1); G[-1] = G[0]; q = strip_piece('hem', 'hem', None, G, UV['hem'], orient=np.repeat(at(rows_at(d['V'], c, .012), c)[:, None], G.shape[1], 1)); q.uv[:, 0] = np.interp(np.repeat(c, G.shape[1]), np.arange(nc + 1), d['U'].ravel()[:nc + 1]) * SC['chima'] + UV['chima'][0]; q.Huv = q.uv; q.W = W_of(q.P); q.prof = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2).mean(0))]; q.prof /= q.prof[-1]; return q


def lip(q, d, P, closed, depth, thick=.0024, sides=False):
    """second layer behind the edge of a cloth, joined to it round the rim, so that no cut edge and no back face is ever seen"""
    nr, nc = int(d['nr']), int(d['nc']); at, no = sampler(d, P, closed); M = nc + 1 if closed else nc; r, c = q.cell.T.astype(float); on = r == nr - 1
    if not sides: i = np.nonzero(on)[0][np.argsort(c[on])]
    else: L = np.nonzero((c == 0) & ~on)[0]; R = np.nonzero((c == M - 1) & ~on)[0]; B = np.nonzero(on)[0]; i = np.r_[L[np.argsort(r[L])], B[np.argsort(c[B])], R[np.argsort(-r[R])]]
    r, c = r[i], c[i]; uv = q.Huv.reshape(nr, M, 2); U, D = d['U'].ravel()[:M], None; X, Y = [], []
    for e, o in ((0, 0), (.0004, -thick), (depth, -thick * 2.1)):
        rr = np.minimum(r, rows_at(d['V'], np.minimum(c, nc - 1), e)); cc = c if not sides else np.interp(np.clip(np.interp(c, np.arange(M), U), U[0] + e, U[-1] - e), U, np.arange(M)); X.append(at(rr, cc) + no(rr, cc) * o); from scipy.ndimage import map_coordinates; Y.append(np.stack([map_coordinates(uv[..., k], [rr, cc], order=1, mode='nearest') for k in (0, 1)], -1))
    G, H = np.stack(X, 1), np.stack(Y, 1); n = no(np.minimum(r, nr - 1.), c); z = grid_tri(*G.shape[:2]); F = G.reshape(-1, 3); t = split_quads(F, z); m = np.cross(F[t[:, 1]] - F[t[:, 0]], F[t[:, 2]] - F[t[:, 0]]); last = (np.abs(t % 3 - 1.5) <= .5).all(1); t = t if (m[last] * n[t[last][:, 0] // 3]).sum() < 0 else t[:, ::-1]
    return Piece(q.name + ' lip', q.kind, P=F, tri=t, uv=H.reshape(-1, 2), HP=F, HN=welded_normals(F, t), Huv=H.reshape(-1, 2), Ht=t, sc=q.sc, grid=None, W=None, lip=True)


def settle_apron(d, P):
    """lower corners hang down and a little inwards with rounded tips; the lower edge is not ruled with a ruler"""
    nr, nc = int(d['nr']), int(d['nc']); G = P.reshape(nr, nc, 3).copy(); U = d['U'].ravel()[:nc]; V = d['V'][:, 0]; side = np.minimum(U, U[-1] - U); up = V[-1] - V; r0 = int(np.argmin(np.abs(up - .190))); h = np.arange(nr) - r0; k = smooth(-side, -.170, -.015)[None] * smooth(np.arange(nr), r0 - 4, r0 + 18)[:, None]
    dirn = G[r0] - G[r0 - 14]; dirn /= np.linalg.norm(dirn, axis=1, keepdims=True); dirn = dirn * [.22, 1, .22]; dirn /= np.linalg.norm(dirn, axis=1, keepdims=True); T = G[r0][None] + dirn[None] * np.maximum(h, 0)[:, None, None] * (V[1] - V[0]); x = U / U[-1]; T[..., 2] += (.004 * np.sin(17 * x + .4) * smooth(h, 0, 18)[:, None]); G = G + (T - G) * k[..., None]
    from scipy.ndimage import gaussian_filter
    even = np.stack([gaussian_filter(G[..., i], (4, 4), mode='nearest') for i in range(3)], -1); even[..., 1] = G[..., 1]; G += (even - G) * smooth(-up, -.150, -.030)[:, None, None]          # no crumpled spot along the hem
    G[..., 1] += (.0055 * np.sin(9.4 * x + .8) + .0035 * np.sin(23 * x + 2))[None] * smooth(-up, -.16, 0)[:, None]; d['v'] = G.reshape(-1, 3); at, _ = sampler(d, d['v'], False); R = .034; rr, cc = np.mgrid[0:nr, 0:nc].astype(float); a, b = np.maximum(R - side, 0)[None] + 0 * rr, np.maximum(R - up, 0)[:, None] + 0 * rr; m = (a > 0) & (b > 0); z = np.maximum(a, b) / np.maximum(np.hypot(a, b), 1e-9); a2, b2 = np.where(m, a * z, a), np.where(m, b * z, b); sd = np.broadcast_to(side, rr.shape) + a - a2; hu = np.broadcast_to(up[:, None], rr.shape) + b - b2
    left = np.arange(nc) < nc / 2; cc = np.interp(np.where(left[None], sd, U[-1] - sd), U, np.arange(nc)); rr = np.interp(V[-1] - hu, V, np.arange(nr)); return at(rr.ravel(), cc.ravel())


def groove(P, th, r, lo, hi, half=.0105):
    """cloth under a string is pinched: its radius near the string is held between r - lo and r - hi"""
    a, q = np.arctan2(P[:, 0], P[:, 2]), np.hypot(P[:, 0], P[:, 2]); s = np.interp(a, th, r, period=2 * np.pi); k = np.exp(-(np.maximum(np.abs(P[:, 1] - CORD + .004) - half * .5, 0) / half) ** 2); z = q + (np.clip(q, s - lo, s - hi) - q) * k; return P * np.stack([z / q, 0 * q + 1, z / q], 1)


def skirts(w, jk):
    import ties
    ch, ap, un = load('chima'), load('apron'), load('under'); calm(ch, 3.6, True); opened(ch); swagged(ch); calm(ap, 1.6, False); calm(un, 2.0, True); fj = (jk.v, jk.f); nr, nc = int(ch['nr']), int(ch['nc']); ar, ac = int(ap['nr']), int(ap['nc']); af = grid_tri(ar, ac); aP = clear_of_arms(w, ap['v'] * 1., ar, ac); aP = settle_apron(ap, aP); af = split_quads(aP, af); cf = quads(grid_faces(nr, nc, True)); cP = tuck(ch['v'], (aP, af), .0075, .09)[0]
    for k in (6, 5, 4, 3, 1): cP = ease(cP, nr, nc, ch['v'], k); cP = tuck(cP, (aP, af), .0070, .09)[0]            # no sharp step along the apron edge
    ring = ties.cord(cP.reshape(nr, nc, 3)); cP = groove(cP, *ring, .0046, .0016); uP, bare = beneath(un['v'] * 1., int(un['nr']), int(un['nc']), (cP, cf))
    a = best_grid(ap, aP, 'apron', False, 2000); c = best_grid(ch, cP, 'chima', True, 5350); u = low_grid(un, uP, 'under', True, np.linspace(0, int(un['nr']) - 1, 34), np.linspace(0, int(un['nc']), 97)); ur, uc = np.unique(np.round(np.linspace(0, int(un['nr']) - 1, 34)).astype(int)), np.unique(np.round(np.linspace(0, int(un['nc']), 97)).astype(int)); u.cell = np.stack(np.meshgrid(ur, uc, indexing='ij'), -1).reshape(-1, 2); cloth = ties.waist(w, close(cP.reshape(nr, nc, 3)), aP.reshape(ar, ac, 3), jk, ring)
    hem = turned_hem(ch, cP, c, (cP, cf), lambda p: skirt_weights(w.rig, p)); lips = [lip(a, ap, aP, False, .045, .0032, sides=True), lip(u, un, uP, True, .034, .0028)]; band = next(q for q in cloth if q.name == 'band')
    for q, g in ((a, .0026), (c, .0048), (lips[0], .0040)):                                            # both skirts disappear behind the band
        for n in ('P', 'HP'): p = getattr(q, n); th = np.arctan2(p[:, 0], p[:, 2]); r = np.hypot(p[:, 0], p[:, 2]); lim = np.interp(th, *band.ring, left=9, right=9) - g + 1.5 * np.maximum(CORD - .0205 - p[:, 1], 0) + 9 * (p[:, 1] > CORD + .012); z = np.minimum(r, np.maximum(lim, .08)); setattr(q, n, np.stack([p[:, 0] * z / r, p[:, 1], p[:, 2] * z / r], 1))
        q.HN = welded_normals(q.HP, q.Ht)
    for q in (a, c, u, *lips): q.W = skirt_weights(w.rig, q.P)
    # drop what can never be seen
    al = (np.concatenate([aP, cP]), np.concatenate([af, cf + len(aP)])); k = u.uv[:, 1] >= UV['under'][1]; keep = cKDTree(uP[bare]).query(u.P)[0] < 1e-6; u.tri = u.tri[keep[u.tri].any(1) & k[u.tri].all(1)]
    yt = c.P[c.tri][:, :, 1]; hid = unseen(c.P, c.tri, al, bias=.003); m = np.zeros(len(c.P), bool); m[c.tri[~hid]] = True; core = hid & ~m[c.tri].any(1); m[:] = False; m[c.tri[core]] = True; hid &= m[c.tri].any(1)            # no pinholes
    for _ in range(3): m = np.zeros(len(c.P), bool); m[c.tri[~hid]] = True; hid &= ~(m[c.tri].any(1) & (yt.min(1) > .86))            # a margin that shows when she turns
    c.tri = c.tri[~hid]
    for q in (u, c): compact(q)
    return [c, a, u, hem] + lips + cloth


def clear_of_arms(w, P, nr, nc, gap=.007):
    """the apron passes behind the resting hands and forearms; the push fades out over the cloth around them"""
    low = w.W[:, [w.rig.idx[q + r] for q in ('fore', 'hand') for r in 'LR']].sum(1); t = w.tri[(w.tri < 13380).all(1)]; arms = (w.p, t[(low[t] > .5).all(1)]); ref = P.copy(); b = P * [0, 1, 0]; far = np.hypot(P[:, 0], P[:, 2])
    lim = innermost(P, arms, (-.05, -.025, 0, .025, .05), (-.014, -.007, 0, .007, .014))[0] - gap
    G = np.minimum(lim, 1.).reshape(nr, nc); Q = P.reshape(nr, nc, 3); dv, dh = np.linalg.norm(np.diff(Q, axis=0), axis=2), np.linalg.norm(np.diff(Q, axis=1), axis=2)          # no pits: the pressed cloth slopes back gently, most gently where it hangs below
    for _ in range(70):
        G[1:] = np.minimum(G[1:], G[:-1] + .22 * dv); G[:-1] = np.minimum(G[:-1], G[1:] + .40 * dv); G[:, 1:] = np.minimum(G[:, 1:], G[:, :-1] + .50 * dh); G[:, :-1] = np.minimum(G[:, :-1], G[:, 1:] + .50 * dh)
    lim = G.ravel()
    for n in (14, 9, 6, 4, 2, 1, 0):
        r = np.hypot(P[:, 0], P[:, 2]); P = b + (P - b) * (np.minimum(r, np.maximum(lim, .12)) / r)[:, None]
        if n: P = ref + ease_open(P - ref, nr, nc, n)
    print('apron behind the hands: pushed back by up to %.0f mm' % ((far - np.hypot(P[:, 0], P[:, 2])).max() * 1000)); return P


def ease_open(D, nr, nc, n):
    D = D.reshape(nr, nc, -1).copy()
    for _ in range(n): V, H = D.copy(), D.copy(); V[1:-1] = (D[2:] + D[:-2]) / 2; H[:, 1:-1] = (D[:, 2:] + D[:, :-2]) / 2; D = .4 * D + .35 * H + .25 * V
    return D.reshape(-1, D.shape[2])


def innermost(P, outer, spread=(-.05, 0, .05), dys=(-.01, 0, .01)):
    """radius of the first outer layer met going outwards from the body axis (min over a small neighbourhood)"""
    ry = Rays(*outer); a = np.arctan2(P[:, 0], P[:, 2]); best = np.full(len(P), 9.); mid = np.zeros(len(P), bool)
    for da in spread:
        d = np.stack([np.sin(a + da), 0 * a, np.cos(a + da)], 1)
        for dy in dys:
            t, k = ry.cast(np.stack([0 * a, P[:, 1] + dy, 0 * a], 1) + d * .05, d, 0, .5); best = np.where(k >= 0, np.minimum(best, t + .05), best)
            if da == 0 and dy == 0: mid = k >= 0
    return best, mid


def beneath(P, nr, nc, outer, margin=9):
    """underskirt: keep what shows below or beside the outer skirt, sink the overlap well inside it"""
    from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter
    o, hit = innermost(P, outer); hit &= o > np.hypot(P[:, 0], P[:, 2]) - .35; H = hit.reshape(nr, nc); w = lambda A: np.concatenate([A[:, -40:], A, A[:, :40]], 1); d = distance_transform_edt(w(H))[:, 40:-40]                     # cells from the visible part
    r = np.hypot(P[:, 0], P[:, 2]).reshape(nr, nc); rq = np.minimum(r, np.where(hit, o - .014, 9).reshape(nr, nc)); sink = np.where(H, np.maximum(rq - .004 * np.minimum(d, 6), .05), r); s = gaussian_filter(w(sink), 3.)[:, 40:-40]; sink = np.where(H, np.minimum(s, sink), s)
    b = np.stack([0 * P[:, 0], P[:, 1], 0 * P[:, 0]], 1); return b + (P - b) * (sink / r).reshape(-1, 1), (d <= margin).ravel()


def soften(P, nr, nc, closed, ref, n=2):
    """remove the steps left by pushing layers around"""
    G = P.reshape(nr, nc, 3).copy()
    for _ in range(n):
        H = (np.roll(G, 1, 1) + np.roll(G, -1, 1)) / 2; V = G.copy(); V[1:-1] = (G[2:] + G[:-2]) / 2; G[1:] = (.5 * G + .25 * H + .25 * V)[1:]
    return G.reshape(-1, 3)


def ease(P, nr, nc, ref, n):
    """smooths only the displacement from the simulated drape, so that its folds survive"""
    D = (P - ref).reshape(nr, nc, 3)
    for _ in range(n): V = D.copy(); V[1:-1] = (D[2:] + D[:-2]) / 2; D = .4 * D + .35 * (np.roll(D, 1, 1) + np.roll(D, -1, 1)) / 2 + .25 * V
    return ref + D.reshape(-1, 3)


def compact(q):
    k = np.unique(q.tri); q.grid = None; m = np.full(len(q.P), -1); m[k] = np.arange(len(k)); q.tri = m[q.tri]; q.P, q.uv, q.W = q.P[k], q.uv[k], q.W[k]


def merge(name, kind, ps):
    o = 0; T, HT, ho = [], [], 0
    for q in ps: T.append(q.tri + o); HT.append(q.Ht + ho); o += len(q.P); ho += len(q.HP)
    c = lambda k: np.concatenate([getattr(q, k) for q in ps]); return Piece(name, kind, P=c('P'), tri=np.concatenate(T), uv=c('uv'), W=c('W'), HP=c('HP'), HN=c('HN'), Huv=c('Huv'), Ht=np.concatenate(HT))


def stack(*s):
    V, T, o = [], [], 0
    for v, t in s: V.append(v); T.append(t + o); o += len(v)
    return np.concatenate(V), np.concatenate(T)


def solid(ps):
    o, V, T = 0, [], []
    for q in ps: V.append(q.P); T.append(q.tri + o); o += len(q.P)
    return np.concatenate(V), np.concatenate(T)

"""Everything that is sewn, tied or laid on the drapes: collars, bands, strings, rolls, belts.  Pieces share one form:
P, N, tri, uv (metres on the cloth, the charts are packed later), W, dye (linear colour), part (what it is, for re-dyeing), stuff (how its surface is painted)."""
from types import SimpleNamespace as Box
from drape import *
from kit import Rays

PART = dict(skin=0, coat=1, sleeve=2, lower=3, white=4, trim=5, sash=6, gear=7, over=8, hair=9, band=10)


def piece(name, P, tri, uv, W, dye, part='gear', stuff='cloth', N=None, hi=None, lift=0., **k):
    P = np.asarray(P, float); N = vertex_normals(P, tri) if N is None else N; return Box(name=name, P=P, tri=np.asarray(tri), uv=np.asarray(uv, float), W=W, dye=np.asarray(dye, float), part=PART[part], stuff=stuff, N=N, hi=hi, lift=lift, **k)


class Sheet:
    """a drape seen from its pattern plane"""
    def __init__(self, d, W):
        self.d = d; self.v, self.T, self.P = d['v'], d['T'], d['P']; self.W = W; self.N = vertex_normals(self.v, self.T); c = d['C']; self.f = {}
        for s in (True, False): i = np.nonzero(d['front'] == s)[0]; self.f[s] = (i, cKDTree(c[i].mean(1)))

    def at(self, q, front=True):
        """pattern points -> place, normal, weights (the nearest place of the cloth for points beside it)"""
        q = np.atleast_2d(q); I, tr = self.f[front]; _, k = tr.query(q, k=min(16, len(I))); C = self.d['C'][I[k]]; a, b, c = C[:, :, 0], C[:, :, 1], C[:, :, 2]; e1, e2, w = b - a, c - a, q[:, None] - a; D = e1[..., 0] * e2[..., 1] - e1[..., 1] * e2[..., 0]; D = np.where(np.abs(D) < 1e-14, 1e-14, D); s = (w[..., 0] * e2[..., 1] - w[..., 1] * e2[..., 0]) / D; t = (e1[..., 0] * w[..., 1] - e1[..., 1] * w[..., 0]) / D
        bc = np.stack([1 - s - t, s, t], -1); out = np.maximum(-bc.min(-1), 0); j = out.argmin(1); r = np.arange(len(q)); bc = np.clip(bc[r, j], 0, 1); bc /= bc.sum(1, keepdims=True); T = self.T[I[k[r, j]]]; f = lambda x: np.einsum('kj,kja->ka', bc, x[T]); return f(self.v), unit(f(self.N)), f(self.W)

    def border(self):
        """the neck edge from the right end at the back over her right side ... as an ordered loop: list of (pattern point, on the front?)"""
        d = self.d; I = np.nonzero(d['lab'] == 'n')[0]; nx, ny = d['cut']['neck']; ends = [int(np.argmin(np.hypot(d['P'][:, 0] - s * nx, d['P'][:, 1] - ny))) for s in (1, -1)]; I = np.unique(np.r_[I, ends]); return I, ends


def curve2(q, h): return resample(q, h)


def band2(sheet, path, front, width, t, dye, name, part='trim', stuff='cloth', lift=.0016, cols=4, inner=.0, W=None, taper=None, edge='both', sag=0.):
    """a sewn band: path (n x 2, pattern plane), front: bool per point, width to the right of the path (or both sides if centred)"""
    n = len(path); g = unit(np.gradient(path, axis=0)); r = np.stack([g[:, 1], -g[:, 0]], 1); w = np.broadcast_to(width, n) if taper is None else width * taper; c = np.linspace(0, 1, cols + 1); prof = np.sin(np.pi * np.clip(c, .04, .96)) ** .35; G, NN, WW = [], [], []
    for a, p in zip(c, prof):
        q = path + r * (w * (a if edge == 'right' else a - .5))[:, None]; X, N, Wt = np.zeros((n, 3)), np.zeros((n, 3)), np.zeros((n, sheet.W.shape[1]))
        for s in (True, False):
            k = front == s
            if k.any(): X[k], N[k], Wt[k] = sheet.at(q[k], s)
        G.append(X + N * (lift + t * p)[..., None] if np.ndim(p) else X + N * (lift + t * p)); NN.append(N); WW.append(Wt)
    G = np.stack(G, 1); G = np.stack([gauss(G[:, j], 1.2) for j in range(G.shape[1])], 1); m = cols + 1; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G[:, m // 2], axis=0), axis=1))]; I = np.arange(n * m).reshape(n, m); a, b, c_, d_ = I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]; T = np.concatenate([np.stack([a, b, c_], -1).reshape(-1, 3), np.stack([a, c_, d_], -1).reshape(-1, 3)]); P = G.reshape(-1, 3); N0 = np.stack(NN, 1).reshape(-1, 3)
    if (vertex_normals(P, T) * N0).sum() < 0: T = T[:, ::-1]
    uv = np.stack([np.broadcast_to(L[:, None], (n, m)), np.broadcast_to(np.linspace(0, float(np.max(w)), m), (n, m))], -1).reshape(-1, 2); return piece(name, P, T, uv, np.stack(WW, 1).reshape(n * m, -1), dye, part, stuff)


def gauss(q, s):
    from scipy.ndimage import gaussian_filter1d
    return gaussian_filter1d(q, s, axis=0, mode='nearest')


def collar(sheet, dye, white=(.72, .69, .60), width=.043, beyond=.085, lip=.010, rise=.012, under=True, out=.0, W=None):
    """깃 along the neck edge, both sides crossing at the front, the outer one (left over right) running on; 동정 folded over its inner edge"""
    d = sheet.d; nx, ny = d['cut']['neck']; vee = np.asarray(d['vee']); P, side = d['P'], d['side']; res = []; I = np.nonzero(d['lab'] == 'n')[0]; I = np.unique(np.r_[I, [int(np.argmin(np.hypot(P[:, 0] - s * nx, P[:, 1] - ny))) for s in (1, -1)]])
    fr = I[(side[I] >= 0)]; bk = I[(side[I] < 0) | (np.abs(np.abs(P[I, 0]) - nx) < 1e-6)]
    def path(sg, ext):
        b = bk[np.argsort(P[bk, 0] * -sg)]; b = b[P[b, 0] * sg >= -1e-9][::-1]; b = b[np.argsort(P[b, 0] * sg)]; f = fr[(P[fr, 0] - vee[0]) * sg >= -1e-9]; f = f[np.argsort(-P[f, 1])]; q = np.r_[[[-.014 * sg, P[b[0], 1]]], P[b], P[f][1:]]; on = np.r_[np.zeros(len(b) + 1, bool), np.ones(len(f) - 1, bool)]
        if ext:
            v = np.array(P[f[-1]]); g = unit(v - P[f[-min(len(f), 9)]]); g = unit(g + [-.12 * sg, 0]); m = int(ext / .012); q = np.r_[q, v + g * (np.arange(1, m + 1) * ext / m)[:, None]]; on = np.r_[on, np.ones(m, bool)]
        return q, on
    near = cKDTree(d['v'])
    for sg in (-1, 1):
        q, on = path(sg, beyond if sg > 0 else .012); q0 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; n = max(12, int(q0[-1] / .011)); s = np.linspace(0, q0[-1], n); q = np.stack([np.interp(s, q0, q[:, k]) for k in (0, 1)], 1); on = np.interp(s, q0, on.astype(float)) > .5; q[:, 0] = gauss(q[:, 0], 1.0); g = unit(np.gradient(q, axis=0)); r = np.stack([g[:, 1], -g[:, 0]], 1) * -sg; tb = np.clip(np.abs(q[:, 0]) / nx, 0, 1)[:, None] ** 3; r = np.where(on[:, None], r, unit(np.concatenate([tb * sg, -(1 - tb)], 1))); r = unit(gauss(r, 1.5)); h = .0046 if sg > 0 else .0022; rows = []; WW = None
        base, Nb, W0 = np.zeros((n, 3)), np.zeros((n, 3)), np.zeros((n, sheet.W.shape[1])); past = s > q0[-1] - (beyond if sg > 0 else .012)            # beyond the crossing the band lies wholly on the cloth
        wide = np.interp(s, [0, q0[-1]], [width * .92, width * 1.08]); cols = [0, .16, .5, .86, 1.]
        for a in cols:
            X = np.zeros((n, 3)); N = np.zeros((n, 3)); Wt = np.zeros((n, sheet.W.shape[1]))
            for f in (True, False):
                k = on == f
                if k.any(): X[k], N[k], Wt[k] = sheet.at(q[k] + r[k] * (wide[k] * a)[:, None], f)
            # It lies over whatever the cloth does beside it, and never under a fold.
            i = near.query_ball_point(X, .024); high = np.array([((d['v'][j] - x) @ n_).max() if len(j) else 0 for j, x, n_ in zip(i, X, N)]); high = np.clip(high, 0, .016); high = gauss(np.maximum(high, gauss(high[:, None], 2.)[:, 0])[:, None], 2.)[:, 0]
            rows.append(X + N * (h + .0022 * (1 - .8 * (a > .9)) + high * (1 - .35 * a))[:, None]); WW = Wt if WW is None else WW
        C = np.stack(rows, 1); u = unit(C[:, 0] - C[:, 1]); up = gauss(u, 2.) * lip; up[:, 1] += rise * np.clip(1 - s / (q0[-1] * .5), 0, 1); up *= np.clip((q0[-1] - s) / .02, 0, 1)[:, None] ** .5; tip = C[:, 0] + up; back = tip + (C[:, 0] - tip) * .35 - unit(np.cross(np.gradient(C[:, 0], axis=0), u)) * 0.; inn = np.stack([gauss(tip, 1.6), *[gauss(C[:, k], 1.6) for k in range(5)]], 1)
        res.append((sg, s, inn, W0, WW, on, wide))
    out_ = []
    for sg, s, G, _, W1, on, wide in res:
        n, m = G.shape[:2]; I_ = np.arange(n * m).reshape(n, m); a, b, c, e = I_[:-1, :-1], I_[:-1, 1:], I_[1:, 1:], I_[1:, :-1]; T = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, e], -1).reshape(-1, 3)]); P3 = G.reshape(-1, 3); ref = np.repeat(sheet.N[cKDTree(sheet.v).query(G[:, 3])[1]], m, 0); T = T if (vertex_normals(P3, T) * ref).sum() > 0 else T[:, ::-1]
        x = np.concatenate([[-lip], np.array([0, .16, .5, .86, 1.]) * width]); uv = np.stack([np.broadcast_to(s[:, None], (n, m)), np.broadcast_to(x, (n, m))], -1).reshape(-1, 2); W_ = np.repeat(W1, m, 0); out_.append(piece('git' + ('L' if sg > 0 else 'R'), P3, T, uv, W_, dye, 'trim'))
        # 동정: over the lip and a third of the band
        L = s[-1]; end = L - (beyond * .45 if sg > 0 else -.02); k = s <= end; g3 = G[k]; Nn = vertex_normals(P3, T).reshape(n, m, 3)[k]; o = .0018; D = np.stack([g3[:, 0] - Nn[:, 0] * .003 + (g3[:, 1] - g3[:, 0]) * .5, g3[:, 0] + (g3[:, 0] - g3[:, 1]) * .15 + Nn[:, 0] * o * .5, g3[:, 1] + Nn[:, 1] * o, g3[:, 1] * .50 + g3[:, 2] * .50 + (Nn[:, 1] + Nn[:, 2]) * .5 * o, g3[:, 1] * .45 + g3[:, 2] * .55 + (Nn[:, 1] + Nn[:, 2]) * .5 * -.0004], 1); n2, m2 = D.shape[:2]; I_ = np.arange(n2 * m2).reshape(n2, m2); a, b, c, e = I_[:-1, :-1], I_[:-1, 1:], I_[1:, 1:], I_[1:, :-1]; T2 = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, e], -1).reshape(-1, 3)]); P2 = D.reshape(-1, 3); T2 = T2 if (vertex_normals(P2, T2).reshape(n2, m2, 3)[:, 2] * Nn[:, 1]).sum() > 0 else T2[:, ::-1]
        uv2 = np.stack([np.broadcast_to(s[k][:, None], (n2, m2)), np.broadcast_to([-.014, -.008, 0, .015, .017], (n2, m2))], -1).reshape(-1, 2); out_.append(piece('dongjeong' + ('L' if sg > 0 else 'R'), P2, T2, uv2, np.repeat(W1[k], m2, 0), white, 'white'))
    return out_


# ---------------------------------------------------------------- bands round the body
def rays_of(ps): V, T, o = [], [], 0; [(V.append(p.P), T.append(p.tri + sum(len(x) for x in V[:-1]))) for p in ps]; return Rays(np.concatenate(V), np.concatenate(T))


def hug(rays, c, axis, up, prof, n=40, reach=.35, gap=.002, soft=2.5, wob=.0, tilt=0., conv=1., seed=0, span=None):
    """a ring of cloth drawn round what is there.  prof: rows of (along the axis, thickness over the surface); returns the grid rows x n and the angles"""
    from scipy.ndimage import maximum_filter1d
    from drape import smooth as _s
    axis = unit(np.asarray(axis, float)); x = unit(np.asarray(up, float) - axis * (np.asarray(up, float) @ axis)); y = np.cross(axis, x); a = np.arange(n) * 2 * np.pi / n; D = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y; rng = np.random.default_rng(seed); G = []; from scipy.ndimage import gaussian_filter1d
    f = 1 + wob * (np.sin(3 * a + rng.uniform(0, 6)) + .6 * np.sin(7 * a + rng.uniform(0, 6)))
    for h, t in prof:
        o = np.asarray(c, float) + axis * h + D * 0 + (np.cos(a) * tilt)[:, None] * axis; tt, hit = rays.cast(o + D * reach, -D, 0, reach); r = np.where(hit >= 0, reach - tt, np.nan); r = np.where(np.isnan(r), np.nanmedian(r), r)
        if conv:
            q = np.stack([np.cos(a) * r, np.sin(a) * r], 1); from scipy.spatial import ConvexHull; hv = q[ConvexHull(q).vertices]; e = np.roll(hv, -1, 0) - hv; nn = np.stack([e[:, 1], -e[:, 0]], 1); off = (nn * hv).sum(1); nn[off < 0] *= -1; off = np.abs(off); dd = np.stack([np.cos(a), np.sin(a)], 1) @ nn.T; R = np.min(np.where(dd > 1e-9, off / np.maximum(dd, 1e-9), 9), 1); r = r + (R - r) * conv
        r = gaussian_filter1d(maximum_filter1d(r, 3, mode='wrap'), soft, mode='wrap'); G.append(o + D * (r + gap + t * f)[:, None])
    return np.stack(G), a


def tube_piece(name, G, W, dye, part='sash', stuff='cloth', closed=True, us=None, **k):
    r, n = G.shape[:2]; G = np.concatenate([G, G[:, :1]], 1) if closed else G; m = G.shape[1]; I = np.arange(r * m).reshape(r, m); a, b, c, d = I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]; T = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]); P = G.reshape(-1, 3); ce = G.reshape(-1, 3).mean(0) if closed else None; N = vertex_normals(P, T); mid = G.mean(1, keepdims=True) if closed else G.mean((0, 1), keepdims=True)
    if (N.reshape(r, m, 3) * (G - mid)).sum() < 0: T = T[:, ::-1]; N = -N
    if closed: Q = N.reshape(r, m, 3); s = unit(Q[:, 0] + Q[:, -1]); Q[:, 0] = Q[:, -1] = s; N = Q.reshape(-1, 3)
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2).mean(0))]; v = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]; uv = np.stack(np.meshgrid(u, v), -1).reshape(-1, 2); return piece(name, P, T, uv, W(P) if callable(W) else np.tile(W, (len(P), 1)), dye, part, stuff, N=N, **k)


def laid(rays, xy, width, dye, W, name='string', part='trim', gap=.003, t=.0025, curl=.0, z0=.6, back=False, drop=None, stuff='cloth', cols=3, smooth_=1.6, twist=None):
    """a ribbon laid on the front (or the back) of the figure: xy path, width per point"""
    xy = resample(np.asarray(xy, float), .012); n = len(xy); w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(np.atleast_1d(width))), np.atleast_1d(width)); g = unit(np.gradient(xy, axis=0)); r = np.stack([g[:, 1], -g[:, 0]], 1); sg = -1 if back else 1; f = lambda q: (lambda tt, hit: np.where(hit >= 0, sg * (z0 - tt), np.nan))(*rays.cast(np.c_[q, np.full(len(q), sg * z0)], np.tile([0, 0, -1. * sg], (len(q), 1)), 0, 1.2)); Z = np.stack([f(xy + r * (w * a)[:, None]) for a in (-.5, 0, .5)]); z = np.nanmax(Z * sg, 0) * sg
    if np.isnan(z).any(): k = np.isnan(z); z[k] = np.interp(np.nonzero(k)[0], np.nonzero(~k)[0], z[~k])
    from scipy.ndimage import maximum_filter1d; z = gauss(maximum_filter1d(z * sg, 5), smooth_) * sg; c = np.c_[xy, z + sg * gap]; tx = unit(np.gradient(c, axis=0)); nr = np.tile([0, 0, 1. * sg], (n, 1)); rr = unit(np.cross(tx, nr)); nr = np.cross(rr, tx); nr *= np.sign(nr[:, 2:]) * sg
    if twist is not None: a = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(twist)), twist); rr, nr = rr * np.cos(a)[:, None] + nr * np.sin(a)[:, None], nr * np.cos(a)[:, None] - rr * np.sin(a)[:, None]
    u = np.linspace(-.5, .5, cols + 1); rows = [c + rr * (w * a)[:, None] + nr * (t * (1 - (2 * a) ** 2) + curl * w * np.sin(a * 5))[:, None] for a in u]; bk = [c + rr * (w * a)[:, None] - nr * t * .4 for a in u[::-1][1:-1]]; G = np.stack(rows + bk, 1); G = np.concatenate([G, G[-1:].mean(1, keepdims=True) + 0 * G[-1:]], 0); return tube_piece(name, G, W, dye, part, stuff)


def lump(name, c, size, dye, W, part='trim', stuff='cloth', seed=0, n=10, turn=0.):
    """a pulled knot"""
    rng = np.random.default_rng(seed); th = np.linspace(0, np.pi, 7); a = np.arange(n) * 2 * np.pi / n; G = np.zeros((7, n, 3)); f = rng.uniform(0, 6, 4)
    for i, t in enumerate(th): r = np.sin(t) ** .75 * (1 + .10 * np.sin(3 * a + f[0] + t * 2) + .07 * np.sin(5 * a + f[1])); q = np.stack([np.cos(a) * r * size[0], np.full(n, -np.cos(t) * size[1]), np.sin(a) * r * size[2]], 1); G[i] = q
    R = axis_rot([0, 0, 1], turn); return tube_piece(name, G @ R.T + np.asarray(c), W, dye, part, stuff)

"""Garments: layers resolved, low meshes with atlas UVs, trims (깃, 동정, 고름, cuffs, strings), 버선 and 짚신.
Every piece carries a low render mesh and a high mesh that share one parameter plane, so folds bake by UV."""
import os, sys
import numpy as np
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator, RegularGridInterpolator
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
from kit import *
from skirts import smooth, TOP
import jacket as J

A = 2048                        # atlas size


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
    d = np.load(WORK + f'/sim_{k}.npz', allow_pickle=True); return {q: d[q] for q in d.files}


# ---- weights ---------------------------------------------------------------------------------------------------------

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


class Jacket:
    """pattern plane <-> pose space of the simulated 저고리"""
    def __init__(self, d):
        self.v, self.f, self.P, self.C, self.side, self.lab, self.front = (d[k] for k in ('v', 'f', 'P', 'C', 'side', 'lab', 'front'))
        self.v = iron(self.v, self.f); self.n = vertex_normals(self.v, self.f)
        self.fi = {}
        if (self.n * (self.v - [0, 1.2, .03]))[np.abs(self.P[:, 0]) < .1].sum() < 0: self.f = self.f[:, ::-1]; self.C = self.C[:, ::-1]; self.n = -self.n
        for sg, k in ((1, self.front), (-1, ~self.front)):
            t = self.f[k]; q = self.C[k].reshape(-1, 2); i = t.reshape(-1); _, u = np.unique((q / 1e-7).round(), axis=0, return_index=True); q, i = q[u], i[u]
            data = np.concatenate([self.v[i], self.n[i]], 1); self.fi[sg] = (LinearNDInterpolator(q, data), NearestNDInterpolator(q, data))

    def at(self, q, sg):
        a = self.fi[sg][0](q); bad = np.isnan(a[:, 0]); a[bad] = self.fi[sg][1](q[bad]); n = a[:, 3:]; return a[:, :3], n / np.linalg.norm(n, axis=1, keepdims=True)


def jacket_piece(w, jk, x0, y0, sc):
    P, side, lab, T, C, front = J.pattern(.0128); pos = np.zeros((len(P), 3))
    for sg in (1, -1):
        k = side == sg if sg < 0 else side >= 0; pos[k] = jk.at(P[k], sg)[0]
    # corners -> unique (vertex, uv)
    H = .0; px = lambda q, f: np.stack([(q[..., 0] * np.where(f, 1, -1) + J.CUFF) * sc + x0, (J.SH - q[..., 1]) * sc + y0 + np.where(f, 0, (J.SH - J.HEM + .034) * sc)], -1)
    uv = px(C, np.repeat(front[:, None], 3, 1)); key = np.concatenate([T.reshape(-1, 1), (uv.reshape(-1, 2) * 64).round()], 1); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    vi = T.reshape(-1)[i]; tri = inv.reshape(-1, 3); V = pos[vi]
    hu = px(jk.C, np.repeat(jk.front[:, None], 3, 1)); hv = jk.f.reshape(-1)
    if (vertex_normals(V, tri) * (V - [0, 1.2, .03]))[np.abs(P[vi][:, 0]) < .1].sum() < 0: tri = tri[:, ::-1]
    m = np.zeros(len(V), bool)
    for sg in (1, -1):
        path, sd = neck_path(sg, 0)
        for z in (1, -1): k = np.nonzero((P[vi][:, 0] * sg > -.004) & (np.where(uv.reshape(-1, 2)[i][:, 1] - y0 < (J.SH - J.HEM + .034) * sc - 1, 1, -1) == z))[0]; m[k] |= cKDTree(path[sd == z]).query(P[vi][k])[0] < .013
    tri = tri[~m[tri].all(1)]
    # the body of the jacket stays with the torso; sleeves turn at the elbow by their length along the pattern
    ix = w.rig.idx; x = np.abs(P[vi][:, 0]); W = near_weights(w, V, tri, 14); arm = [ix[q + r] for q in ('arm', 'fore') for r in 'LR']; t = np.maximum(W[:, arm].sum(1) * smooth(x, .165, .275), smooth(x, .285, .36)) * np.maximum(smooth(P[vi][:, 1], 1.115, 1.215), smooth(x, .25, .32)); W = np.zeros_like(W); W[:, ix['core']] = 1 - t; jk.elbow = {}
    for sg, r in ((1, 'L'), (-1, 'R')):
        e = w.rig.world(POSE)[ix['fore' + r]][:3, 3]; xs = np.linspace(.30, .52, 45); c = [np.concatenate([jk.at(np.array([[sg * u, J.shoulder(u) - v] for v in (.02, .06, .10)]), z)[0] for z in (1, -1)]).mean(0) for u in xs]; xe = jk.elbow[r] = xs[np.linalg.norm(np.array(c) - e, axis=1).argmin()]
        k = P[vi][:, 0] * sg > 0; f = smooth(x[k], xe - .055, xe + .045); W[k, ix['arm' + r]] = t[k] * (1 - f); W[k, ix['fore' + r]] = t[k] * f
    W = smooth_field(V, tri, W, 5); W /= W.sum(1, keepdims=True)
    return Piece('jacket', 'jacket', P=V, tri=tri, uv=uv.reshape(-1, 2)[i], W=W, HP=jk.v[hv], HN=jk.n[hv], Huv=hu.reshape(-1, 2), Ht=np.arange(len(hv)).reshape(-1, 3), px=px, sc=sc)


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
    N = welded_normals(P, tri); W = np.zeros((len(P), 15)) if W is None else W; return Piece(name, kind, P=P, tri=tri, uv=uv, W=W, HP=P, HN=N, Huv=uv, Ht=tri, length=al[-1], width=ac[-1])


def band(jk, path, side, t, lift, sg, base=0., soft=8):
    """points of a band following `path` (pattern plane, left normal = outwards) at offsets t (m) raised by lift (m)"""
    d = np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); n = np.stack([d[:, 1], -d[:, 0]], 1) * (-sg * side)[:, None]; out = []
    nb = int((side < 0).sum()); b = np.r_[smooth(np.arange(nb) / nb, .35, 1.), .9 * (1 - smooth(np.arange(len(path) - nb), 0, 6))][:, None]; n = n * (1 - b) + np.array([sg, -.10]) * b; n[0] = [0, np.sign(n[0, 1])]; n /= np.linalg.norm(n, axis=1, keepdims=True)
    over = base * smooth(np.arange(len(path)), 0, 12)                    # the left collar rises over the right one from the nape onwards
    for a, l in zip(t, lift):
        l = l + over; q = path + n * a; q[:, 1] = np.minimum(q[:, 1], J.shoulder(np.abs(q[:, 0]))) if a > 0 else q[:, 1]; P = np.zeros((len(q), 3)); N = np.zeros((len(q), 3))
        for sg in (1, -1):
            k = side == sg
            if k.any(): P[k], N[k] = jk.at(q[k], sg)
        out.append(P + N * (l * smooth(np.arange(len(q)), -3, 0) if np.ndim(l) == 0 else l)[:, None])
    G = np.stack(out, 1); m = (.5 * np.exp(-((np.arange(len(path)) - nb) / 3.2) ** 2))[1:-1, None, None]
    for _ in range(soft): G[1:-1] += m * ((G[2:] + G[:-2]) / 2 - G[1:-1])
    return G


def neck_path(sg, ext, n1=9, n2=22, n3=5):
    """from the back of the neck over the shoulder down her left (+1) or right (-1) front to the V and `ext` metres beyond"""
    b, l = J.outline(False, .004); nb = b[l == 'n']; nb = nb[nb[:, 0] * sg >= -1e-9]; nb = nb[np.argsort(np.abs(nb[:, 0]))]; f0 = np.array([[sg * .070, J.shoulder(.070)]]); nb = np.r_[[[0, nb[0, 1]]], nb[1:], f0]
    f, l = J.outline(True, .004); nf = f[l == 'n']; V = np.argmin(nf[:, 1]); vx = nf[V, 0]; nf = nf[(nf[:, 0] >= vx) if sg > 0 else (nf[:, 0] <= vx)]; nf = nf[np.argsort(-nf[:, 1])]; nf = np.r_[f0, nf]
    uniq = lambda q: q[np.r_[True, np.linalg.norm(np.diff(q, axis=0), axis=1) > 1e-5]]; nb, nf = uniq(nb), uniq(nf)
    r = lambda q, n: J.resample(q, 1e-9 + np.linalg.norm(np.diff(q, axis=0), axis=1).sum() / (n - 1) * 1.0001)
    B, F = r(nb, n1), r(nf, n2); path = np.r_[B, F[1:]]; side = np.r_[-np.ones(len(B) - 1), np.ones(len(F))]
    if ext: d = F[-1] - F[-3]; d /= np.linalg.norm(d); e = F[-1] + d * np.linspace(0, ext, n3 + 1)[1:, None]; path = np.r_[path, e]; side = np.r_[side, np.ones(len(e))]
    return path, side


def core_w(w, n): W = np.zeros((n, 15)); W[:, w.rig.idx['core']] = 1; return W


def trims(w, jk):
    out = []
    for sg, ext, base in ((-1, .0, 0.), (1, .082, .0026)):
        path, side = neck_path(sg, ext); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        t = np.array([.0045, .0065, .009, .013, .023, .037, .0405, .0415]); lift = np.array([.0005, .0040, .0050, .0053, .0060, .0064, .0060, -.0004])
        G = band(jk, path, side, t, lift, sg, base); y0 = 1588 if sg > 0 else 1650
        out.append(strip_piece(f'git{sg}', 'git', w, G, (1040, y0, 1040 + s[-1] * 1100, y0 + 54), W=core_w(w, G.shape[0] * G.shape[1]), orient=np.array([0, 1.2, .02])))
        # 동정: a stiff white strip on the neck edge, ending where the collars cross
        keep = s <= s[-1] - ext + (.030 if sg > 0 else -.004); p2, s2 = path[keep], side[keep]
        t = np.array([-.0085, -.0018, -.0010, .0020, .0145, .0160, .0164]); lift = np.array([-.002, .0046, .0070, .0078, .0074, .0062, .0036])
        G = band(jk, p2, s2, t, lift, sg, base); y0 = 1712 if sg > 0 else 1742
        out.append(strip_piece(f'dongjeong{sg}', 'dongjeong', w, G, (1040, y0, 1040 + s[-1] * 1000, y0 + 25), W=core_w(w, G.shape[0] * G.shape[1]), orient=np.array([0, 1.2, .02])))
    return out


def cuffs(w, jk, jp):
    out = []
    for sg, s in ((1, 'L'), (-1, 'R')):
        yc = J.shoulder(J.CUFF); n = 13; ys = np.linspace(yc - .0005, yc - .1215, n); ring = [(sg, y, 1) for y in ys] + [(sg, y, -1) for y in ys[::-1][1:-1]]; rng = np.random.default_rng(5 + sg)
        d = [.030, .012, .002, -.004, -.004, .003, .014, .030, .044, .049, .050]; l = [-.0035, -.0035, -.003, -.001, .0045, .0085, .0095, .0092, .0085, .0060, .0005]
        G = np.zeros((len(ring) + 1, len(d), 3))
        a = np.arange(len(ring)) / len(ring) * 2 * np.pi; wob = .0022 * np.sin(2 * a + 1 + sg) + .0016 * np.sin(5 * a + 2 * sg); wid = 1 + .10 * np.sin(a + sg) + .05 * np.sin(3 * a)
        for j, (dd, ll) in enumerate(zip(d, l)):
            q = np.array([[sg * (J.CUFF - .0055 * (yc - y) / .122 - max(dd * (wid[i] if dd > 0 else 1), 0)), y] for i, (_, y, f) in enumerate(ring)]); f = np.array([r[2] for r in ring]); P = np.zeros((len(q), 3)); N = P.copy()
            for z in (1, -1): k = f == z; P[k], N[k] = jk.at(q[k], z)
            if dd < 0:           # the turned edge itself
                q2 = q.copy(); q2[:, 0] -= sg * .012; P2 = P.copy()
                for z in (1, -1): k = f == z; P2[k] = jk.at(q2[k], z)[0]
                e = P - P2; P = P + e / np.linalg.norm(e, axis=1, keepdims=True) * -dd
            P = P + N * (ll + (wob * (ll > .004)))[:, None]; G[:-1, j] = P
        # soften the ring and close it
        for _ in range(2): G[:-1] = .5 * G[:-1] + .25 * (np.roll(G[:-1], 1, 0) + np.roll(G[:-1], -1, 0))
        G[-1] = G[0]; W = np.zeros((G[..., 0].size, 15)); W[:, w.rig.idx['fore' + s]] = 1
        c = G.reshape(-1, 3).mean(0); pc = strip_piece(f'cuff{s}', 'cuff', w, G, (1040 + (0 if sg > 0 else 330), 1776, 1360 + (0 if sg > 0 else 330), 1880), W=W)
        el = w.rig.world(POSE)[w.rig.idx['fore' + s]][:3, 3]; mid = G[:-1, 6].mean(0)
        if (vertex_normals(pc.P, pc.tri).reshape(G.shape)[:-1, 6] * (G[:-1, 6] - mid)).sum() < 0: pc.tri = pc.tri[:, ::-1]; pc.Ht = pc.tri; pc.HN = -pc.HN
        out.append(pc)
    return out


# ---- skirts and apron --------------------------------------------------------------------------------------------------------

def low_grid(P, nr, nc, closed, W, L, x0, y0, sc, rows, cols):
    """regular subset of a draped grid (with a closing column) and the matching full-resolution mesh"""
    G = P.reshape(nr, nc, 3); G = close(G) if closed else G; UV = grid_uv(nr, nc, W, L, x0, y0, sc, closed); M = G.shape[1]
    ri = np.unique(np.linspace(0, nr - 1, rows).round().astype(int)); ci = np.unique(np.linspace(0, M - 1, cols).round().astype(int))
    g = G[np.ix_(ri, ci)]; u = UV[np.ix_(ri, ci)]
    HP = G.reshape(-1, 3); Ht = split_quads(HP, grid_tri(nr, M)); lp = g.reshape(-1, 3); lt = split_quads(lp, grid_tri(len(ri), len(ci)))
    Ht, _ = outward(HP, Ht); lt, _ = outward(lp, lt); return dict(P=lp, tri=lt, uv=u.reshape(-1, 2), HP=HP, HN=welded_normals(HP, Ht), Huv=UV.reshape(-1, 2), Ht=Ht)


def unseen(P, tri, occl, rays=96, keep=None, sides=(1, -1), bias=.0015):
    """triangles from which nothing outside can be seen (both faces, since cloth is drawn double sided)"""
    ry = Rays(*occl); n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; see = np.zeros(len(tri), bool)
    i = np.arange(rays) + .5; ph = i * 2.399963; z = 1 - 2 * i / rays; r = np.sqrt(1 - z * z); D = np.stack([r * np.cos(ph), z, r * np.sin(ph)], 1); D = D[D[:, 1] > -.55]
    for b in ((1 / 3, 1 / 3, 1 / 3), (.8, .1, .1), (.1, .8, .1), (.1, .1, .8)):
        c = np.einsum('k,tka->ta', np.array(b), P[tri])
        for d in D:
            s = n @ d; o = c + n * np.where(s > 0, bias, -bias)[:, None]; k = ry.cast(o, np.tile(d, (len(c), 1)), 0, 3.)[1]; see |= (k < 0) & (np.abs(s) > .03)
    return ~see if keep is None else ~see & ~keep


def skirts(w, jk):
    ch, ap, un = load('chima'), load('apron'), load('under'); fj = (jk.v, jk.f)
    aP = tuck(ap['v'], fj, .0045)[0]; af = split_quads(aP, grid_tri(int(ap['nr']), int(ap['nc'])))
    cP = tuck(ch['v'], fj, .014)[0]; cf = quads(grid_faces(int(ch['nr']), int(ch['nc']), True)); cP = tuck(cP, (aP, af), .009, .06)[0]
    cP = soften(cP, int(ch['nr']), int(ch['nc']), True, ch['v']); uP = un['v'] * 1.
    uP, bare = beneath(uP, int(un['nr']), int(un['nc']), (cP, cf))
    a = Piece('apron', 'apron', **low_grid(aP, int(ap['nr']), int(ap['nc']), False, float(ap['W']), float(ap['L']), 1360, 900, 1000, 40, 56), sc=1000)
    c = Piece('chima', 'chima', **low_grid(cP, int(ch['nr']), int(ch['nc']), True, float(ch['W']), float(ch['L']), 6, 6, 830, 42, 150), sc=830)
    u = Piece('under', 'under', **low_grid(uP, int(un['nr']), int(un['nc']), True, float(un['W']), float(un['L']), 6, 2040 - 520 * float(un['L']), 520, 40, 98), sc=520)
    for q in (a, c, u): q.W = skirt_weights(w.rig, q.P)
    legs = w.p[:13380]
    # drop what can never be seen
    al = (np.concatenate([aP, cP]), np.concatenate([af, cf + len(aP)]))
    k = u.uv[:, 1] > 1636; keep = cKDTree(uP[bare]).query(u.P)[0] < 1e-6; u.tri = u.tri[keep[u.tri].any(1) & k[u.tri].all(1)]
    yt = c.P[c.tri][:, :, 1]; hid = unseen(c.P, c.tri, al, bias=.003)
    m = np.zeros(len(c.P), bool); m[c.tri[~hid]] = True; core = hid & ~m[c.tri].any(1); m[:] = False; m[c.tri[core]] = True; hid &= m[c.tri].any(1)            # no pinholes
    for _ in range(3): m = np.zeros(len(c.P), bool); m[c.tri[~hid]] = True; hid &= ~(m[c.tri].any(1) & (yt.min(1) > .86))            # a margin that shows when she turns
    drop = (yt.min(1) > 1.11) | (hid & (yt.max(1) < 1.0)); c.tri = c.tri[~drop]
    for q in (u, c): compact(q)
    c.tuck = ch.get('tuck'); return [c, a, u]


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


def compact(q):
    k = np.unique(q.tri); m = np.full(len(q.P), -1); m[k] = np.arange(len(k)); q.tri = m[q.tri]; q.P, q.uv, q.W = q.P[k], q.uv[k], q.W[k]


# ---- 고름 ----------------------------------------------------------------------------------------------------------------------

def ribbon(line, across, width, thick=.0011, curl=.0, taper=None):
    """flat ribbon grid with 6 columns; across: unit vectors; curl raises the edges along the normal"""
    line = np.asarray(line, float); d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); a = across - d * (across * d).sum(1, keepdims=True); a /= np.linalg.norm(a, axis=1, keepdims=True); n = np.cross(a, d)
    t = np.linspace(-1, 1, 6); wd = np.full(len(line), width) if taper is None else width * taper
    return np.stack([line + a * (k * wd / 2)[:, None] + n * (np.asarray(curl) * (k * k - .4))[:, None] if np.ndim(curl) else line + a * (k * wd / 2)[:, None] + n * curl * (k * k - .4) for k in t], 1)


def goreum(w, jk, solids):
    ry = Rays(*solids); path, side = neck_path(1, .082); e, d = path[-1], path[-1] - path[-3]; d /= np.linalg.norm(d)
    K, N = jk.at((e - d * .016 + np.array([[.012, .016]])), 1); K, N = K[0] + N[0] * .012, N[0]; out = []; rng = np.random.default_rng(2)

    def hang(xy, lift):
        o = np.c_[xy, np.full(len(xy), .7)]; z = np.full(len(xy), -9.)
        for dx in (-.014, 0, .014): t, k = ry.cast(o + [dx, 0, 0], np.tile([0, 0, -1.], (len(xy), 1)), 0, 1.2); z = np.maximum(z, np.where(k >= 0, .7 - t, -9))
        z = np.where(z < -1, K[2], z); m = z.copy()
        for i in range(1, len(z)): m[i] = max(z[i], m[i - 1] - .55 * abs(xy[i, 1] - xy[i - 1, 1]))                       # cloth bridges hollows
        from scipy.ndimage import gaussian_filter1d
        return np.maximum(gaussian_filter1d(m, 1.4), m - .001) + lift
    y0, x0 = K[1], K[0]
    for i, (L, dx, sw, lift, wd, x) in enumerate(((.255, -.030, .010, .0150, .036, 1040), (.205, .024, -.008, .0075, .036, 1220))):
        t = np.linspace(0, 1, 17); xy = np.stack([x0 + dx * (1 - np.exp(-3 * t)) + sw * np.sin(t * 4.2 + i), y0 - .006 - L * t], 1); z = hang(xy, lift); z[0] = K[2] + .002; z[1] = max(z[1], K[2] - .002)
        a = np.tile([1., 0, 0], (17, 1)); a[:, 2] += .35 * np.sin(t * 5 + 2 * i); taper = .55 + .45 * smooth(t, 0, .22)
        G = ribbon(np.c_[xy, z], a, wd, curl=.0022 * np.sin(np.linspace(0, 5, 17) + i), taper=taper); G[-1, :, 1] += np.linspace(-.008, .008, 6) * (1 if i else -1)
        out.append(strip_piece(f'tail{i}', 'goreum', w, G, (x, 1892, x + L * 690, 1892 + 36)))
    # the bow loop points to her left and droops
    t = np.linspace(0, 1, 23); ang = 2 * np.pi * t; lx = .098 * np.sin(np.pi * t) ** .8; ly = -.30 * lx - .010 * np.sin(np.pi * t); th = .0085 * np.sin(2 * np.pi * t) * -1
    base = hang(np.stack([x0 + lx, y0 + ly], 1), .013); z = np.where(np.arange(23) < 3, K[2], np.where(np.arange(23) > 19, K[2], base)) + th
    a = np.tile([.25, .97, .05], (23, 1)); G = ribbon(np.stack([x0 + lx, y0 + .002 + ly, z], 1), a, .037, curl=.0016, taper=.55 + .45 * np.sin(np.pi * t) ** .6)
    out.append(strip_piece('loop', 'goreum', w, G, (1370, 1892, 1530, 1928)))
    # knot: a wrapped, squeezed band
    R, C = 9, 13; a = np.linspace(0, 2 * np.pi, C); u = np.linspace(-1, 1, R); prof = .0070 + .0085 * (1 - np.abs(u) ** 3.) ** .6; G = np.zeros((R, C, 3)); ux = np.array([.96, -.26, 0]); uy = np.array([.26, .96, 0]); uz = np.array([0, 0, 1.])
    for i in range(R):
        for j in range(C): r = prof[i] * (1 + .05 * np.sin(3 * a[j] + u[i] * 2)); G[i, j] = K + ux * u[i] * .0118 + uy * np.cos(a[j]) * r * 1.10 + uz * (np.sin(a[j]) * r * .62 + .002)
    G = np.concatenate([np.broadcast_to(G[:1].mean(1, keepdims=True), G[:1].shape), G, np.broadcast_to(G[-1:].mean(1, keepdims=True), G[:1].shape)])
    out.append(strip_piece('knot', 'goreum', w, G, (1540, 1892, 1590, 1928)))
    for q in out:
        q.W = core_w(w, len(q.P)); n = vertex_normals(q.P, q.tri)
        if q.name == 'knot' and (n * (q.P - K)).sum() < 0 or q.name.startswith('tail') and n[:, 2].sum() < 0: q.tri = q.tri[:, ::-1]; q.Ht = q.tri; q.HN = -q.HN
    return out


# ---- 버선, 짚신 ----------------------------------------------------------------------------------------------------------------

class Foot:
    """loft around the foot; a = 0 on top, pi below"""
    def __init__(self, w, s):
        self.s = s; sg = 1 if s == 'L' else -1; J_ = w.rig.world(POSE)[w.rig.idx['boot' + s]][:3, 3]; W = w.W[:13380]; on = W[:, w.rig.idx['boot' + s]] + W[:, w.rig.idx['shin' + s]] > .5
        t = w.tri[(w.tri < 13380).all(1)]; t = t[on[t].all(1)]; p = w.p; toe = p[on.nonzero()[0]]; toe = toe[toe[:, 1] < .05]; f = toe - J_; far = toe[np.argsort(-f[:, 2])[:30]].mean(0); d = np.array([far[0] - J_[0], 0, far[2] - J_[2]]); d /= np.linalg.norm(d)
        self.d, self.r, self.o = d, np.array([d[2], 0, -d[0]]), J_; ln = (toe - J_) @ d; self.lo, self.hi = ln.min(), ln.max()
        L = self.hi; k = np.array([[0, .205, 0], [0, .160, 0], [.0, .118, 4], [.004, .086, 14], [.010, .064, 34], [.026, .050, 58], [.048, .042, 78], [.074, .036, 90], [.098, .031, 92], [L - .046, .0285, 93]], float)
        # refine the spine
        from scipy.interpolate import CubicSpline
        q = np.linspace(0, len(k) - 1, 18); k = CubicSpline(np.arange(len(k)), k)(q); n = 20; a = np.arange(n) / n * 2 * np.pi; ry = Rays(p, t); G = np.zeros((len(k), n, 3))
        for i, (z, y, tilt) in enumerate(k):
            c = J_ * [1, 0, 1] + d * z + np.array([0, y, 0]); tl = np.deg2rad(tilt); up = d * np.cos(tl) + np.array([0, 1., 0]) * np.sin(tl)          # direction a = 0
            D = np.cos(a)[:, None] * up + np.sin(a)[:, None] * self.r; tt, kk = ry.cast(c + D * .16, -D, 0, .16); r = np.where(kk >= 0, .16 - tt, .012); G[i] = r[:, None] * D; G[i] += c * 0
            k[i] = k[i]; r = np.minimum(r, .085)
            for _ in range(3): r = np.maximum(r, .25 * np.roll(r, 1) + .5 * r + .25 * np.roll(r, -1)) if i > 8 else .25 * np.roll(r, 1) + .5 * r + .25 * np.roll(r, -1)
            G[i] = c + D * (r + .0035)[:, None]
        for _ in range(2): G[1:-1] = .5 * G[1:-1] + .25 * (G[2:] + G[:-2])
        tip = J_ * [1, 0, 1] + d * (L + .010) + np.array([0, .031, 0]); m = G[-1].mean(0); G = np.concatenate([G] + [[m + (tip - m) * [u, u ** 2.2, u] + (G[-1] - m) * (1 - u ** 2.3) ** .62] for u in (.18, .36, .54, .70, .84, .94, 1.)])           # 버선코: pointed, turned up
        G[..., 1] = np.maximum(G[..., 1], .001) + .008 * (1 - smooth(G[..., 1], .05, .16)); self.G = G

    def at(self, t, a, lift=0.):
        """surface point; t in ring units, a radians"""
        G = self.G; R, n = G.shape[:2]; t = np.clip(np.asarray(t, float), 0, R - 1.001); a = np.asarray(a, float) % (2 * np.pi) / (2 * np.pi) * n; i, j = t.astype(int), a.astype(int) % n; f, h = (t - i)[..., None], (a - np.floor(a))[..., None]
        P = (G[i, j] * (1 - h) + G[i, (j + 1) % n] * h) * (1 - f) + (G[i + 1, j] * (1 - h) + G[i + 1, (j + 1) % n] * h) * f; c = G.mean(1); m = c[i] * (1 - f) + c[i + 1] * f; q = P - m; return P + q / np.linalg.norm(q, axis=-1, keepdims=True) * lift


def tube(line, r, n=5, closed=False, squash=1.):
    line = np.asarray(line, float); d = np.gradient(line, axis=0) if not closed else np.roll(line, -1, 0) - np.roll(line, 1, 0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12
    u = np.cross(d, [0.12, 1, .07]); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-12; v = np.cross(u, d); a = np.arange(n + 1) / n * 2 * np.pi; r = np.broadcast_to(r, len(line))
    G = line[:, None] + (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * v[:, None] * squash) * r[:, None, None]
    return np.concatenate([G, G[:1]]) if closed else G


def merge(name, kind, ps):
    o = 0; T, HT, ho = [], [], 0
    for q in ps: T.append(q.tri + o); HT.append(q.Ht + ho); o += len(q.P); ho += len(q.HP)
    c = lambda k: np.concatenate([getattr(q, k) for q in ps]); return Piece(name, kind, P=c('P'), tri=np.concatenate(T), uv=c('uv'), W=c('W'), HP=c('HP'), HN=c('HN'), Huv=c('Huv'), Ht=np.concatenate(HT))


def feet(w):
    out = []
    for s in 'LR':
        F = Foot(w, s); boot = np.zeros(15); boot[w.rig.idx['boot' + s]] = 1; G = close(F.G)[3:]; k = strip_piece('sock' + s, 'sock', w, G, (1610, 1580, 1820, 1770)); W = np.tile(boot, (len(k.P), 1)); b = smooth(k.P[:, 1], .07, .13); W[:, w.rig.idx['boot' + s]] = 1 - b; W[:, w.rig.idx['shin' + s]] = b; k.W = W
        m = np.repeat(G.mean(1), G.shape[1], 0)
        if (k.HN * (k.P - m)).sum() < 0: k.tri = k.tri[:, ::-1]; k.Ht = k.tri; k.HN = -k.HN
        out.append(k)
        # sole: outline of the sock seen from above, a little larger
        from scipy.spatial import ConvexHull
        q = F.G[7:].reshape(-1, 3); q = q[q[:, 1] < .055]; xz = np.stack([(q - F.o) @ F.r, (q - F.o) @ F.d], 1); h = xz[ConvexHull(xz).vertices]; h = np.r_[h, h[:1]]; h = J.resample(h, .001)[:-1]; n = 36; h = h[np.linspace(0, len(h), n, endpoint=False).astype(int)]
        for _ in range(3): h = .5 * h + .25 * (np.roll(h, 1, 0) + np.roll(h, -1, 0))
        c = h.mean(0); e = h - c; h = c + e * (1 + (.0075 / np.linalg.norm(e, axis=1))[:, None]); P3 = lambda z, y: F.o * [1, 0, 1] + z[:, :1] * F.r + z[:, 1:] * F.d + np.array([0, 1., 0]) * np.broadcast_to(y, len(z))[:, None]
        lift = .010 * smooth(h[:, 1], F.hi - .05, F.hi + .02); rings = [(c + (h - c) * .55, .0135), (c + (h - c) * .93, .0145), (c + (h - c) * 1.0, .0115), (c + (h - c) * 1.012, .0065), (c + (h - c) * .985, .0015), (c + (h - c) * .90, .0)]
        S = np.stack([P3(z, y + lift) for z, y in rings], 0); S = np.concatenate([S, S[:, :1]], 1).transpose(1, 0, 2); so = strip_piece('sole', 'straw', w, S, (1040, 1946, 1500, 2010), orient=S.reshape(-1, 3).mean(0) + [0, .001, 0])
        cs = [so]; R = F.G.shape[0]
        def cord(line, r, u0, n=5, sq=1.): line = np.asarray(line); L = np.linalg.norm(np.diff(line, axis=0), axis=1).sum(); T_ = tube(line, r, n, squash=sq); k = strip_piece('cord', 'straw', w, T_, (u0, 1952, u0 + max(40, L * 900), 1968), orient=np.repeat(np.asarray(line)[:, None], n + 1, 1)); cs.append(k)
        # rim rope round the foot, low at the sides, over the instep in front
        ph = np.linspace(0, 2 * np.pi, 41); front = (1 + np.cos(ph)) / 2; tr = 9.4 + 6.2 * front ** .85; ar = np.pi - np.sign(np.sin(ph)) * np.abs(np.where(ph <= np.pi, np.pi - ph, ph - np.pi)) ** 1.0; ar = np.where(ph <= np.pi, 1.0 * ph, ph); ar = np.interp(ph, [0, .5, np.pi - .9, np.pi, np.pi + .9, 2 * np.pi - .5, 2 * np.pi], [0, .75, 2.15, np.pi, 2 * np.pi - 2.15, 2 * np.pi - .75, 2 * np.pi]); rim = F.at(tr, ar, .003)
        cord(rim, .0036, 1520)
        edge = P3(np.r_[h, h[:1]], .012 + np.r_[lift, lift[:1]]); et = cKDTree(edge)
        # front cords fan over the toes, side loops hold the rim
        o2 = edge[:-1]; an = np.arctan2((o2 - F.o) @ F.r, (o2 - F.o) @ F.d - (F.hi - .075)); fs = close(F.G); fp = fs.reshape(-1, 3); down = Rays(fp, split_quads(fp, grid_tri(*fs.shape[:2])))
        for i, f in enumerate(np.linspace(-1, 1, 11)):
            top = np.array([np.interp(f * .66 % (2 * np.pi), ph, rim[:, k_]) for k_ in range(3)]); j_ = np.argsort(an); e_ = np.array([np.interp(f * 1.28, an[j_], o2[j_, k_]) for k_ in range(3)]); tt = np.linspace(0, 1, 9)[:, None]
            L_ = top + (e_ - top) * tt; hit_, kk_ = down.cast(L_ * [1, 0, 1] + [0, .4, 0], np.tile([0, -1., 0], (9, 1)), 0, .4); y_ = np.where(kk_ >= 0, .4 - hit_ + .0030, -1); y_[0] = top[1]; n_ = int((y_ > -1).sum()); L_ = L_[:n_].copy(); L_[:, 1] = y_[:n_]; out_ = L_[-1] + (e_ - top) * [1, 0, 1] / 8 * .55 - [0, .004, 0]; cord(np.r_[L_[::1], [out_, e_]], .0019, 1520 + 7 * i, 3)
        for sd in (1, -1):
            for i, ph_ in enumerate((.62, 1.15, 1.75, 2.35)):
                q0 = np.array([np.interp(ph_, ph, rim[:, k_]) if sd > 0 else np.interp(2 * np.pi - ph_, ph, rim[:, k_]) for k_ in range(3)]); e0 = edge[et.query(q0 - [0, .015, 0])[1]]; mid = (q0 + e0) / 2; ctr = F.o * [1, 0, 1] + F.d * ((mid - F.o) @ F.d); o_ = (mid - ctr) * [1, 0, 1]; o_ /= np.linalg.norm(o_); cord([q0, mid + o_ * .003, e0], .0022, 1530 + 9 * i, 4)
        for a_ in (2.7, np.pi, 3.58): L_ = np.array([F.at(9.3, a_, .003), F.at(10.2, a_, .0045), F.at(10.9, a_, .004)]); L_[-1] = edge[et.query(L_[-1] - [0, .01, 0])[1]]; cord(L_, .0032, 1560, 4)
        z = merge('shoe' + s, 'straw', cs); z.W = np.tile(boot, (len(z.P), 1))
        out.append(z)
    return out


def solid(ps):
    o, V, T = 0, [], []
    for q in ps: V.append(q.P); T.append(q.tri + o); o += len(q.P)
    return np.concatenate(V), np.concatenate(T)

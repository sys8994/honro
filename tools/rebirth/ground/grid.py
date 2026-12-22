"""Signed distance grids: carve a stone from planes and joints, turn it into a mesh (surface nets), sample it for baking.
Blender axes, z up, metres; negative inside."""
from common import *
import math


def smax(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * k * .25


def smin(a, b, k): return -smax(-a, -b, k)


class Grid:
    def __init__(s, lo, hi, h):
        s.lo, s.h = np.array(lo, np.float32), float(h); s.shape = tuple(int(math.ceil((b - a) / h)) + 1 for a, b in zip(lo, hi))
        ax = [s.lo[i] + h * np.arange(s.shape[i], dtype=np.float32) for i in range(3)]; s.X, s.Y, s.Z = ax[0][:, None, None], ax[1][None, :, None], ax[2][None, None, :]; s.ax = ax

    def full(s, v): return np.full(s.shape, v, np.float32)

    def plane(s, n, d): return (s.X * np.float32(n[0]) + s.Y * np.float32(n[1])) + (s.Z * np.float32(n[2]) - np.float32(d))

    def noise(s, scale, seed, amp=1.):
        """smooth random volume with features of about `scale` metres, unit deviation times amp"""
        scale = np.broadcast_to(np.asarray(scale, float), 3); n = [int(math.ceil((m - 1) * s.h / q)) + 4 for m, q in zip(s.shape, scale)]; r = np.random.default_rng(seed).normal(0, 1, n).astype(np.float32); out = r
        for a in range(3):                      # separable cubic B-spline interpolation, slightly smoothing
            x = np.arange(s.shape[a]) * s.h / scale[a] + 1; i = np.floor(x).astype(int); f = (x - i).astype(np.float32); w = np.stack([(1 - f) ** 3, 3 * f ** 3 - 6 * f ** 2 + 4, -3 * f ** 3 + 3 * f ** 2 + 3 * f + 1, f ** 3]) / 6
            out = np.moveaxis(out, a, 0); sh = (-1, 1, 1); out = sum(out[np.minimum(i - 1 + k, out.shape[0] - 1)] * w[k].reshape(sh) for k in range(4)); out = np.moveaxis(out, 0, a)
        return out * np.float32(amp / .42)

    def fbm(s, scale, seed, octaves=3, gain=.5):
        return sum(s.noise(np.asarray(scale) / 2.1 ** o, seed + 71 * o, gain ** o) for o in range(octaves)) / math.sqrt(sum(gain ** (2 * o) for o in range(octaves)))

    def band(s, f, w):
        """flat indices of the cells near the surface and their positions"""
        i = np.flatnonzero(np.abs(f) < w); a, b, c = np.unravel_index(i, s.shape); return i, np.stack([s.ax[0][a], s.ax[1][b], s.ax[2][c]], 1)

    def sample(s, v, P, order=1):
        q = ((np.asarray(P) - s.lo) / s.h).T; return ndi.map_coordinates(v, q, order=order, mode='nearest', prefilter=False).astype(np.float32)

    def grad(s, f, sigma=0.):
        g = ndi.gaussian_filter(f, sigma) if sigma else f; return [x.astype(np.float32) for x in np.gradient(g, s.h)]

    def normals(s, G, P):
        n = np.stack([s.sample(g, P) for g in G], 1); return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)

    def project(s, f, G, P, it=4):
        P = np.array(P, np.float32)
        for _ in range(it): g = np.stack([s.sample(x, P) for x in G], 1); P -= np.clip(s.sample(f, P) / np.maximum((g * g).sum(1), .2), -.06, .06)[:, None] * g * .9
        return P


def surface_nets(g, f):
    """quads of the zero surface: (V, Q)"""
    s = f < 0; nx, ny, nz = f.shape; C = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; cut = lambda a, o: a[o[0]:nx - 1 + o[0], o[1]:ny - 1 + o[1], o[2]:nz - 1 + o[2]]
    n = np.zeros((nx - 1, ny - 1, nz - 1), np.int8)
    for o in C: n += cut(s, o)
    act = (n > 0) & (n < 8); idx = np.full(act.shape, -1, np.int32); m = int(act.sum()); idx[act] = np.arange(m); a = np.argwhere(act); val = [cut(f, o)[act] for o in C]; pos = np.zeros((m, 3), np.float32); cnt = np.zeros(m, np.float32)
    for p in range(8):
        for q in range(p + 1, 8):
            d = np.subtract(C[q], C[p])
            if np.abs(d).sum() != 1: continue
            u, v = val[p], val[q]; x = (u < 0) != (v < 0); t = u[x] / (u[x] - v[x]); pos[x] += np.array(C[p], np.float32) + t[:, None] * d.astype(np.float32); cnt[x] += 1
    V = g.lo + (a + pos / cnt[:, None]) * g.h; Q = []
    for ax in range(3):
        b, c = (ax + 1) % 3, (ax + 2) % 3; sl = [slice(1, -1)] * 3; sl[ax] = slice(None); e0 = list(sl); e1 = list(sl); e0[ax] = slice(None, -1); e1[ax] = slice(1, None); s0, s1 = s[tuple(e0)], s[tuple(e1)]; w = np.argwhere(s0 != s1); up = s0[tuple(w.T)]; w[:, b] += 1; w[:, c] += 1
        def at(db, dc): q = w.copy(); q[:, b] -= db; q[:, c] -= dc; return idx[tuple(q.T)]
        q = np.stack([at(1, 1), at(0, 1), at(0, 0), at(1, 0)], 1); Q.append(np.where(up[:, None], q, q[:, ::-1]))
    return V.astype(np.float32), np.concatenate(Q)


# ------------------------------------------------------------------ collision hull of the engine (solid-scenery.mjs rockSections)
HULL = [(-.04, -.08, -.08, 1.04, .86), (.49, -.08, -.08, 1.12, .90), (1.02, -.11, .02, .79, .71), (1.48, -.26, .08, .19, .22)]      # y, x, z, rx, rz in glTF axes


def hull_planes(foot=-.40):
    """outward half spaces (n, d) of the convex hull of the four octagon rings, continued straight down into the soil"""
    from scipy.spatial import ConvexHull
    a = np.arange(8) * math.pi / 4; rings = [(foot, *HULL[0][1:])] + HULL; H = ConvexHull(np.concatenate([np.stack([x + rx * np.cos(a), -(z + rz * np.sin(a)), 0 * a + y], 1) for y, x, z, rx, rz in rings])); E = np.unique(H.equations.round(5), axis=0); return E[:, :3], -E[:, 3], H.points[H.vertices]


HN, HD, HV = hull_planes()


def hull_distance(P):
    """signed distance estimate to the collision hull (+ outside)"""
    out = np.full(len(P), -9., np.float32)
    for n, d in zip(HN, HD): out = np.maximum(out, P @ n - d)
    return out


def hull_support(n): return (HV @ np.asarray(n)).max()


def direction(az, el): a, e = math.radians(az), math.radians(el); return np.array([math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)])

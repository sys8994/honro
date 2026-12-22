"""Geometry kit for the props. Everything is authored in the game's axes (x right, y up, z towards the viewer, metres)."""
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib'))
from rb_common import *
from mathutils.bvhtree import BVHTree
from sheets import *
import stones as st

WORK = os.path.join(SRC, 'work/props')
TEX = os.path.join(WORK, 'tex')
A = lambda *v: np.array(v, float)


def unit(v):
    v = np.asarray(v, float); return v / max(1e-12, np.linalg.norm(v))


def rot(axis, deg):
    a = math.radians(deg); x, y, z = unit(axis); c, s = math.cos(a), math.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def basis(x, y):
    """Rotation whose columns are the images of the local x and (roughly) y axes."""
    x = unit(x); z = unit(np.cross(x, y)); return np.stack([x, np.cross(z, x), z], 1)


def vnoise(p, seed=0):
    """Smooth value noise, p (n,3) -> -1..1."""
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); out = 0.
    def h(q):
        n = (q[:, 0] * 374761393 + q[:, 1] * 668265263 + q[:, 2] * 2147483647 + seed * 974711) & 0xffffffff
        n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2]); out = out + w * h(i + (dx, dy, dz))
    return out


def fbm(p, seed=0, octaves=3):
    p = np.asarray(p, float); return sum(vnoise(p * 2 ** k, seed + k) * .5 ** k for k in range(octaves)) / 1.75


def spline(pts, n):
    """Catmull-Rom resample of a control polygon to n points of even arc length."""
    P = np.asarray(pts, float)
    if len(P) == 2: return P[0] + (P[1] - P[0]) * np.linspace(0, 1, n)[:, None]
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(len(P) - 1):
        a, b, c, d = Q[i:i + 4]; t = np.linspace(0, 1, 24, endpoint=False)[:, None]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    D = np.vstack(out + [P[-1:]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(D, axis=0), axis=1))]; q = np.linspace(0, s[-1], n)
    return np.stack([np.interp(q, s, D[:, k]) for k in range(3)], 1)


def frames(P, up=(0, 1, 0)):
    """Parallel-transported frames along a path: tangents, normals, binormals."""
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; up = np.asarray(up, float)
    if abs(T[0] @ unit(up)) > .95: up = A(1, 0, 0) if abs(T[0][0]) < .9 else A(0, 0, 1)
    n = unit(up - T[0] * (up @ T[0])); N = [n]
    for t in T[1:]:
        n = unit(n - t * (n @ t)); N.append(n)
    N = np.array(N); return T, N, np.cross(T, N)


class Geo:
    """Polygon soup with per-corner uv, per-face material, per-vertex tint and optional per-corner normals."""
    def __init__(self):
        self.v, self.f, self.uv, self.m, self.c, self.nor, self.n = [], [], [], [], [], [], 0

    def add(self, v, faces, uv, mat, tint=1., normals=None):
        v = np.asarray(v, float); t = np.asarray(tint, float)
        t = np.broadcast_to(t if t.ndim == 2 else (t[:, None] if t.ndim == 1 and len(t) == len(v) and len(v) != 3 else t), (len(v), 3)).copy()
        self.v.append(v); self.c.append(t); assert len(faces) == len(uv), (len(faces), len(uv))
        for i, (f, w) in enumerate(zip(faces, uv)):
            self.f.append(tuple(int(k) + self.n for k in f)); self.uv.append([tuple(q) for q in w]); self.m.append(mat)
            self.nor.append(None if normals is None else [tuple(q) for q in normals[i]])
        self.n += len(v); return self

    def merge(self, g, R=None, t=(0, 0, 0), s=1., tint=1.):
        R = np.eye(3) if R is None else np.asarray(R, float); s = np.broadcast_to(np.asarray(s, float), 3); M = R * s; IT = np.linalg.inv(M).T
        for v in g.v: self.v.append(v @ M.T + np.asarray(t, float))
        self.c += [c * tint for c in g.c]; self.uv += g.uv; self.m += g.m; self.f += [tuple(k + self.n for k in f) for f in g.f]
        for q in g.nor: self.nor.append(None if q is None else [tuple(unit(IT @ np.array(k))) for k in q])
        self.n += g.n; return self

    def move(self, t): self.v = [v + np.asarray(t, float) for v in self.v]; return self
    def verts(self): return np.vstack(self.v)
    def bbox(self): V = self.verts(); return V.min(0), V.max(0)
    def tris(self): return sum(len(f) - 2 for f in self.f)

    def deform(self, fn):
        self.v = [fn(v) for v in self.v]; return self


# --- wood -----------------------------------------------------------------------------------------------------------
def plank(L, w, h, rng, n=5, column=0, rough=1., bevel=.008, end='square', warp=.0, taper=1., tint=None, mat='RB_wood_old', low=False, ends=True, scale=1., wane=.0):
    """Hand-sawn board along x, centred on the origin; w = z width, h = y thickness."""
    g = Geo(); b = min(bevel, h * .3, w * .3); X = np.linspace(-L / 2, L / 2, n + 1)
    if n > 2: X[1:-1] += rng.uniform(-.25, .25, n - 1) * L / n
    hw, hh = w / 2, h / 2
    if low: sec = np.array([(-hh, -hw), (-hh, hw), (hh, hw), (hh, -hw)]); face = [(0, 1), (1, 2), (2, 3), (3, 0)]; wid = [w, h, w, h]
    else:
        sec = np.array([(-hh, -hw + b), (-hh, hw - b), (-hh + b, hw), (hh - b, hw), (hh, hw - b), (hh, -hw + b), (hh - b, -hw), (-hh + b, -hw)])
        face = [(i, (i + 1) % 8) for i in range(8)]
    k = len(sec); V = []; amp = .0035 * rough; ph = rng.uniform(0, 50)
    bow = rng.normal(0, 1) * warp; tw = rng.normal(0, 1) * warp * 2
    for i, x in enumerate(X):
        t = i / n; f = 1 + (taper - 1) * t; s = sec * (1, f)
        nz = fbm(np.stack([np.full(k, x * 2.3 + ph), sec[:, 0] * 9, sec[:, 1] * 9 + ph], 1), 3) * amp * 2 + rng.normal(0, amp * .5, k)
        chip = np.where(rng.random(k) < .10 * rough, rng.uniform(.3, 1.4) * b, 0)
        r = np.linalg.norm(s, axis=1) + 1e-9; s = s + s / r[:, None] * (nz - chip)[:, None]
        if wane: s[:, 1] += np.sign(s[:, 1]) * fbm(np.stack([np.full(k, x * 1.7 + ph), np.sign(s[:, 1]) * 3, np.zeros(k)], 1), 5) * wane
        c, sn = math.cos(tw * (t - .5)), math.sin(tw * (t - .5)); yy = s[:, 0] * c - s[:, 1] * sn; zz = s[:, 0] * sn + s[:, 1] * c
        ex = x + (rng.normal(0, .004 * rough, k) + zz * rng.normal(0, .02) if i in (0, n) else 0)
        V.append(np.stack([np.broadcast_to(ex, k), yy + bow * 4 * t * (1 - t), zz], 1))
    V = np.vstack(V); F, U = [], []; S = scale / WOOD_M; u0 = column * WOOD_COL
    starts = {}
    for j, (a, c) in enumerate(face):
        big = low or j % 2 == 0
        if big: wd = np.linalg.norm(sec[a] - sec[c]) * S; room = WOOD_COL - .012 - wd; q = min(1, (WOOD_COL - .012) / wd); u = u0 + .006 + (rng.uniform(0, room) if room > 0 else 0); starts[j] = (u, wd * q, rng.uniform(0, 1), rng.choice((-1, 1)))
        else:
            u, wd, v0, sg = starts[j - 1]; e = np.linalg.norm(sec[a] - sec[c]) * S; u = u + wd if u + wd + e < u0 + WOOD_COL - .003 else u + wd - e; wd = e
        v0, sg = starts[j if big else j - 1][2:]
        for i in range(n):
            F.append((i * k + a, i * k + c, (i + 1) * k + c, (i + 1) * k + a)); va, vb = v0 + sg * X[i] * S, v0 + sg * X[i + 1] * S
            U.append([(u, va), (u + starts[j][1] if big else u + wd, va), (u + (starts[j][1] if big else wd), vb), (u, vb)])
    g.add(V, F, U, mat, tint if tint is not None else 1.)
    if ends:
        cellv = {'square': (2, 3)[column], 'round': (0, 1)[column]}[end]; ev0 = 1 - (cellv + 1) * .25
        m = max(w, h); o = rng.uniform(-.1, .1, 2) * (1 - min(w, h) / m)
        def euv(p): return (.75 + .25 * np.clip(.5 + (p[1] / m) * .92, .01, .99), ev0 + .25 * np.clip(.5 + p[0] / m * .92 + (o[0] if h < w * .6 else 0), .01, .99))
        for i, flip in ((0, False), (n, True)):       # caps run against the side walls, or they would be culled
            order = list(range(k)) if flip else list(range(k))[::-1]
            fc, uu = [], []
            for a in range(1, k - 1):
                tr = (order[0], order[a], order[a + 1]); fc.append(tuple(i * k + q for q in tr)); uu.append([euv(sec[q]) for q in tr])
            g.f += [tuple(q + g.n - len(V) for q in f) for f in fc]; g.uv += uu; g.m += [mat] * len(fc); g.nor += [None] * len(fc)
    # Winding: section order above is clockwise seen from +x; orient outward.
    return orient(g)


def orient(g):
    """Flip faces of a convex-ish part so that they point away from the part's local spine."""
    V = g.verts(); vol = 0.
    for f in g.f:
        for a in range(1, len(f) - 1): vol += np.dot(V[f[0]], np.cross(V[f[a]], V[f[a + 1]]))
    if vol < 0:
        g.f = [f[::-1] for f in g.f]; g.uv = [u[::-1] for u in g.uv]; g.nor = [None if q is None else q[::-1] for q in g.nor]
    return g


def outward(g):
    """Consistent winding for a hand-listed closed body: spreads over shared edges, then turns the whole outside."""
    V = g.verts(); _, w = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); E = {}; flip = {}
    for i, f in enumerate(g.f):
        for a, b in zip(f, f[1:] + f[:1]): E.setdefault((min(w[a], w[b]), max(w[a], w[b])), []).append((i, w[a] < w[b]))
    for s0 in range(len(g.f)):
        if s0 in flip: continue
        flip[s0] = False; todo = [s0]
        while todo:
            i = todo.pop(); f = g.f[i]
            for a, b in zip(f, f[1:] + f[:1]):
                for j, d in E[min(w[a], w[b]), max(w[a], w[b])]:
                    if j not in flip: flip[j] = flip[i] ^ (d == (w[a] < w[b])); todo.append(j)
    for i, k in flip.items():
        if k: g.f[i] = g.f[i][::-1]; g.uv[i] = g.uv[i][::-1]; g.nor[i] = None if g.nor[i] is None else g.nor[i][::-1]
    c = V.mean(0); vol = sum((V[f[0]] - c) @ np.cross(V[f[a]] - c, V[f[a + 1]] - c) for f in g.f for a in range(1, len(f) - 1))
    if vol < 0: g.f = [f[::-1] for f in g.f]; g.uv = [u[::-1] for u in g.uv]; g.nor = [None if n is None else n[::-1] for n in g.nor]
    return g


def tube(P, R, segs, uvfn, mat, caps=None, rough=0., rng=None, up=(0, 1, 0), tint=1., lobes=None, capfan=None, flat=1.):
    """Closed tube along path P with radii R. uvfn(i ring, j seg, s metres) -> (u, v). caps = (uvfn(cos, sin)) or None."""
    P = np.asarray(P, float); n = len(P); R = np.broadcast_to(np.asarray(R, float), (n,)) if np.ndim(R) < 2 else np.asarray(R); T, N, B = frames(P, up)
    a = np.arange(segs) / segs * 2 * np.pi; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; V = []
    for i in range(n):
        r = R[i] * np.ones(segs)
        if lobes is not None: r = r * lobes(a, s[i])
        if rough: r = r * (1 + rough * fbm(np.stack([np.cos(a) * 1.3, np.sin(a) * 1.3, np.full(segs, s[i] * 4)], 1) + 7.3, 5))
        V.append(P[i] + N[i] * (np.cos(a) * r)[:, None] * flat + B[i] * (np.sin(a) * r)[:, None])
    F, U = [], []
    for i in range(n - 1):
        for j in range(segs):
            q = (j + 1) % segs; F.append((i * segs + j, i * segs + q, (i + 1) * segs + q, (i + 1) * segs + j)); U.append([uvfn(i, j, s[i]), uvfn(i, j + 1, s[i]), uvfn(i + 1, j + 1, s[i + 1]), uvfn(i + 1, j, s[i + 1])])
    V = np.vstack(V)
    if caps is not None:
        for i, sg in ((0, 1), (n - 1, -1)):
            c = capfan[0 if i == 0 else 1] if capfan is not None else 0.
            ctr = len(V); V = np.vstack([V, P[i] - T[i] * c * sg]); cu = caps(i > 0)
            for j in range(segs):
                q = (j + 1) % segs; tri = (ctr, i * segs + q, i * segs + j) if i == 0 else (ctr, i * segs + j, i * segs + q)
                o = [(0, 0), (np.cos(a[tri[1] % segs]), np.sin(a[tri[1] % segs])), (np.cos(a[tri[2] % segs]), np.sin(a[tri[2] % segs]))]; F.append(tri); U.append([cu(*k) for k in o])
    t = np.asarray(tint, float); t = np.repeat(t, segs, 0) if t.ndim == 2 and len(t) == n else t
    if t.ndim == 2 and len(t) < len(V): t = np.vstack([t, t[:1], t[-1:]])
    return orient(Geo().add(V, F, U, mat, t))


def log(P, R, segs, rng, wraps=1, end=1, mat='RB_bark_pine', rough=.10, tint=1., capfan=(.0, .0), density=1.):
    """Barked log with cut ends on the bark sheet."""
    v0 = rng.uniform(0, 1); o = rng.integers(0, segs); a0, a1 = rng.uniform(0, 6.28, 2)
    def uv(i, j, s):   # wraps whole windows around the girth
        f = j * wraps / segs; k = f % 1. ; k = 1. if (k == 0 and j > 0) else k
        return ((.002 + .996 * k) * BARK_W, v0 + s * density / BARK_M)
    if wraps > 1: assert segs % wraps == 0
    def uvs(i, j, s, half=[0]): return uv(i, j, s)
    def cap(k):
        c = end if np.isscalar(end) else end[int(k)]; an = a1 if k else a0; y0 = 1 - (c + 1) * .5; f = 1 if not k else -1
        def m(x, y): x, y = x * math.cos(an) - y * math.sin(an), x * math.sin(an) + y * math.cos(an); return (BARK_END[0] + BARK_END[1] * (.5 + x * .485 * f), y0 + .5 * (.5 + y * .485))
        return m
    g = tube(P, R, segs, uv, mat, cap, rough, rng, tint=tint, capfan=capfan)
    if wraps > 1:      # first column of each further window starts at u = 0
        n = len(P) - 1
        for i in range(n):
            for j in range(segs):
                if j and j * wraps % segs == 0:
                    q = i * segs + j; w = g.uv[q]; g.uv[q] = [((.002 * BARK_W) if abs(u - .998 * BARK_W) < 1e-6 else u, v) for u, v in w]
    return g


def pole(P, R, segs, rng, column=0, end=0, tint=1., rough=.06, mat='RB_wood_old', lobes=None, scale=1., capfan=(.0, .0)):
    """Peeled pole mapped once around to one grain column of the wood sheet (the seam reads as a drying check)."""
    v0 = rng.uniform(0, 1); S = scale / WOOD_M; girth = 2 * np.pi * float(np.mean(R)) * S; wid = min(girth, WOOD_COL - .012); u0 = column * WOOD_COL + .006 + rng.uniform(0, max(0, WOOD_COL - .012 - wid))
    sg = rng.choice((-1, 1)); a0, a1 = rng.uniform(0, 6.28, 2)
    uv = lambda i, j, s: (u0 + wid * j / segs, v0 + sg * s * S)
    def cap(k):
        an = a1 if k else a0; y0 = 1 - (end + 1) * .25
        def m(x, y): x, y = x * math.cos(an) - y * math.sin(an), x * math.sin(an) + y * math.cos(an); return (.75 + .25 * (.5 + x * .47), y0 + .25 * (.5 + y * .47))
        return m
    return tube(P, R, segs, uv, mat, cap, rough, rng, tint=tint, lobes=lobes, capfan=capfan)


# --- straw ----------------------------------------------------------------------------------------------------------
ROPE_M = .80     # metres of a 22 mm cord per sheet width


def band(name, t):
    y0, y1, p = FIBRE[name]; return 1 - (y0 + p + (y1 - y0 - 2 * p) * t) / FIBRE_SIZE[1]


def rope(P, r, segs, rng, tint=1., twist=True, mat='RB_thatch_rope', ends=True):
    """Two-ply straw cord. P is resampled by the caller; the silhouette follows the plies when segs >= 6."""
    k = r / .011; u0 = rng.uniform(0, 1); L = ROPE_M * k; pitch = L / 12
    uv = lambda i, j, s: (u0 + s / L, band('rope', j / segs))
    lob = (lambda a, s: 1 + .14 * np.cos(2 * (a + 2 * np.pi * (s / pitch + u0 * 12)) - np.pi)) if twist and segs >= 6 else None
    g = tube(P, r, segs, uv, mat, (lambda k: (lambda x, y: (u0 + .01 * x, band('straw', .5 + .3 * y)))) if ends else None, tint=tint, lobes=lob, capfan=(r * .6, r * .6))
    return g


def straws(P0, D, L, rng, w=.004, bend=.25, mat='RB_thatch_rope', tint=1., segs=1):
    """Loose straws: slim two-sided blades from points P0 along directions D."""
    V, F, U = [], [], []
    for p, d, L_ in zip(np.atleast_2d(P0), np.atleast_2d(D), np.broadcast_to(L, len(np.atleast_2d(P0)))):
        d = unit(d); l = L_ * rng.uniform(.55, 1.25); s = unit(np.cross(d, rng.normal(0, 1, 3))) * w * rng.uniform(.7, 1.2); u = rng.uniform(0, 1); v = rng.uniform(.1, .8); b = rng.normal(0, 1, 3) * bend * l + A(0, -bend * l * .7, 0)
        k = len(V); q = [p - s / 2, p + s / 2]
        for i in range(1, segs): t = i / segs; c = p + d * l * t + b * t * t; q += [c - s * .5, c + s * .5]
        q += [p + d * l + b]; V += q
        for i in range(segs - 1): F.append((k + 2 * i, k + 2 * i + 1, k + 2 * i + 3, k + 2 * i + 2)); U.append([(u + l * i / segs, band('straw', v)), (u + l * i / segs, band('straw', v + .05)), (u + l * (i + 1) / segs, band('straw', v + .05)), (u + l * (i + 1) / segs, band('straw', v))])
        i = segs - 1; F.append((k + 2 * i, k + 2 * i + 1, k + 2 * segs)); U.append([(u + l * i / segs, band('straw', v)), (u + l * i / segs, band('straw', v + .05)), (u + l, band('straw', v + .03))])
    return Geo().add(np.array(V), F, U, mat, tint)


# --- cloth ----------------------------------------------------------------------------------------------------------
CLOTH_M = .26


def strip(P, D, w, curl, mat, rng, cols=4, tint=1., ragged=.06, fray=5, wave=0., scale=1., thread=1., rect=None, crumple=0.):
    """Torn strip of cloth along P. D = width directions, w = widths, curl = how far the section is rolled (0 flat, 1 half pipe).
    Gathered ends open out into flat cloth; the last end is frayed."""
    P = np.asarray(P, float); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; D = np.broadcast_to(np.asarray(D, float), (n, 3)); D = D - T * (D * T).sum(1)[:, None]; D = D / (np.linalg.norm(D, axis=1)[:, None] + 1e-9); N = np.cross(T, D)
    w = np.broadcast_to(np.asarray(w, float), (n,)); curl = np.broadcast_to(np.asarray(curl, float), (n,)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; o = rng.uniform(0, 1, 2); q = np.linspace(-1, 1, cols + 1); ph = rng.uniform(0, 6.28); V = []
    for i in range(n):
        h = np.pi / 2 * max(abs(curl[i]), 1e-3); e = 1 - ragged * rng.uniform(0, 1, cols + 1) * (np.abs(q) > .99); x = np.sin(q * h) / h * e * w[i] / 2; y = (1 - np.cos(q * h)) / h * w[i] / 2 * np.sign(curl[i] or 1) + wave * w[i] * np.sin(q * 4.2 + s[i] / w.max() * 1.7 + ph) * (1 - min(1., abs(curl[i]))); V.append(P[i] + D[i] * x[:, None] + N[i] * y[:, None])
    # crumple = random dents of paper
    if crumple: V = [v + rng.normal(0, crumple, v.shape) * min(1, i / 2) for i, v in enumerate(V)]
    k = cols + 1; uv = lambda i, j: (rect[0] + (rect[2] - rect[0]) * (q[j] + 1) / 2, rect[3] - (rect[3] - rect[1]) * s[i] / s[-1]) if rect else (o[0] + (q[j] + 1) / 2 * w.max() / CLOTH_M * scale, o[1] + s[i] / CLOTH_M * scale); F = [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(n - 1) for j in range(cols)]; U = [[uv(*divmod(c, k)) for c in f] for f in F]
    t = np.asarray(tint, float); t = np.repeat(t, k, 0) if t.ndim == 2 else t; g = Geo().add(np.vstack(V), F, U, mat, t)
    if fray:
        E, d = V[-1], T[-1]; ft = t[-1] if np.ndim(t) == 2 else t; X = np.linspace(0, cols, fray + 1)
        for a in range(fray):
            x0, x1 = X[a] + rng.uniform(0, .12), X[a + 1] - rng.uniform(0, .25); p = [np.array([np.interp(x, np.arange(k), E[:, c]) for c in range(3)]) for x in (x0, x1)]; l = w[-1] * rng.uniform(.16, .62) * thread; e = (p[0] + p[1]) / 2 + d * l + D[-1] * rng.normal(0, .18) * l + N[-1] * rng.normal(0, .25) * l; u = [(o[0] + x / cols * w.max() / CLOTH_M * scale, o[1] + s[-1] / CLOTH_M * scale) for x in (x0, x1)]
            g.add([p[0], p[1], e], [(0, 1, 2)], [[u[0], u[1], ((u[0][0] + u[1][0]) / 2, u[0][1] + l / CLOTH_M * scale)]], mat, ft if np.ndim(ft) == 0 else np.repeat(ft[None], 3, 0))
    return g


def strap(P, N, a, b, segs, mat, rng, closed=False, tint=1., crease=.10, caps=True):
    """Flattened roll of cloth: elliptical tube with half width a across and half thickness b along the given normals."""
    P = np.asarray(P, float); n = len(P); T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.broadcast_to(np.asarray(N, float), (n, 3)); N = N - T * (N * T).sum(1)[:, None]; N = N / np.linalg.norm(N, axis=1)[:, None]; B = np.cross(T, N); a, b = (np.broadcast_to(np.asarray(k, float), (n,)) for k in (a, b))
    th = np.arange(segs) / segs * 2 * np.pi; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([P, P[:1]]), axis=0), axis=1))]; ph = rng.uniform(0, 6.28); o = rng.uniform(0, 1, 2); V = []; g = 2 * np.pi * float(np.mean((a + b) / 2)) / CLOTH_M
    for i in range(n): r = 1 + crease * np.sin(3 * th + s[i] / a.mean() * .9 + ph) + crease * .5 * np.sin(5 * th - s[i] / a.mean() * .6); V.append(P[i] + B[i] * (np.cos(th) * r * a[i])[:, None] + N[i] * (np.sin(th) * r * b[i])[:, None])
    F, U = [], []
    for i in range(n if closed else n - 1):
        k = (i + 1) % n
        for j in range(segs): q = (j + 1) % segs; F.append((i * segs + j, i * segs + q, k * segs + q, k * segs + j)); U.append([(o[0] + j / segs * g, o[1] + s[i] / CLOTH_M), (o[0] + (j + 1) / segs * g, o[1] + s[i] / CLOTH_M), (o[0] + (j + 1) / segs * g, o[1] + s[i + 1] / CLOTH_M), (o[0] + j / segs * g, o[1] + s[i + 1] / CLOTH_M)])
    if caps and not closed:
        for i, sg in ((0, 1), (n - 1, -1)): F.append(tuple(i * segs + j for j in range(segs))[::-sg]); U.append([(o[0] + V[i][j % segs] @ B[i] / CLOTH_M, o[1] + V[i][j % segs] @ N[i] / CLOTH_M) for j in range(segs)][::-sg])
    t = np.asarray(tint, float); return orient(Geo().add(np.vstack(V), F, U, mat, np.repeat(t, segs, 0) if t.ndim == 2 else t))


# --- stone ----------------------------------------------------------------------------------------------------------
_shell = {}
STONES = {K['name']: i for i, K in enumerate(st.KINDS)}


def stone(kind, cell=.095, s=1., R=None, at=(0, 0, 0), tint=1., skip=(), tris=None):
    """Field stone from stones.py. cell = wanted edge length in metres (or tris = triangle count); s = scale (uneven only within .8 - 1.25, the atlas would stretch)."""
    kind = STONES[kind] if isinstance(kind, str) else int(kind); K = st.KINDS[kind]; s = np.broadcast_to(np.asarray(s, float), 3); m = np.prod(s) ** (1 / 3); s = m * np.clip(s / m, .8, 1.25); n = [max(1, round(d * q / c)) for d, q, c in zip(K['dims'], s, np.broadcast_to(cell or .1, 3))]
    n = tris or 4 * (n[0] * n[1] + n[1] * n[2] + n[0] * n[2])
    if (kind, n, skip) not in _shell: _shell[kind, n, skip] = st.shell(kind, n, skip)
    V, F, U, N = _shell[kind, n, skip]; return Geo().merge(Geo().add(V, F, U, 'RB_rock_field', 1., [[N[q] for q in f] for f in F]), R, at, s, tint)


def foot(g, y0=.05, flare=1.04, reach=.12):
    """Buried stones must not show their undercut: everything below y0 is pushed out to the widest girth just above it."""
    V = g.verts(); sunk = V[:, 1] < y0; up = V[(V[:, 1] >= y0) & (V[:, 1] < y0 + reach)]
    if len(up) < 3: return g
    c = V[:, (0, 2)].mean(0); a = np.arange(48) / 48 * 2 * np.pi; D = np.stack([np.cos(a), np.sin(a)], 1); H = ((up[:, (0, 2)] - c) @ D.T).max(0); out = []
    for v in g.v:
        v = v.copy(); p = v[:, (0, 2)] - c; r = np.linalg.norm(p, axis=1) + 1e-9; d = p / r[:, None]; q = d @ D.T; w = np.where(q > .2, H[None] / np.maximum(q, .2), 9.).min(1); low = (v[:, 1] < y0) & (r > .35 * w); f = np.where(low, np.maximum(1, w / r * (1 + (flare - 1) * np.clip((y0 - v[:, 1]) / .05, 0, 1))), 1); v[:, 0] = c[0] + p[:, 0] * f; v[:, 2] = c[1] + p[:, 1] * f; out.append(v)
    g.v = out; flat_ = lambda n: tuple(unit((n[0], max(n[1], .12), n[2]))); g.nor = [None if q is None else [flat_(n) if sunk[i] else n for i, n in zip(f, q)] for f, q in zip(g.f, g.nor)]; return g


def fit(size, rng, cell=.095, R=None, at=(0, 0, 0), tint=1., kinds=range(10), best=3, tris=None):
    """The stone kind that comes closest to a box size, scaled to it without visible stretch."""
    size = np.asarray(size, float); c = []
    for k in kinds: q = size / np.array(st.KINDS[k]['dims']); u = q / np.prod(q) ** (1 / 3); c.append((np.abs(np.log(u)).max(), k, q))
    c.sort(key=lambda e: e[0]); _, k, q = c[int(rng.integers(0, min(best, len(c))))]; return stone(k, cell, q, R, at, tint, tris=tris)


CLAY_M = st.CLAY / st.PPM * .8        # metres of the clay cell (900 px/m)


def clay(Q, rng):
    """Uv window of a face on the straw-clay cell of the stone atlas; Q = corners in plane coordinates (metres)."""
    Q = np.asarray(Q, float); lo = Q.min(0); span = max(1e-6, *(Q.max(0) - lo)); k = min(1., .98 * CLAY_M / span); q = (Q - lo) * k / CLAY_M; q = (q + rng.uniform(0, 1, 2) * (1 - q.max(0))) * .984 + .008; q = q * st.CLAY / st.ATLAS; return [(u, 1 - v) for u, v in q]


def clay_uv(V, F, rng):
    """Clay windows for every face, laid in the plane of the face itself (no smearing on slopes)."""
    out = []
    for f in F:
        P = np.asarray(V)[list(f)]; n = np.cross(P[1] - P[0], P[2] - P[0]) + (np.cross(P[2] - P[0], P[3] - P[0]) if len(f) > 3 else 0); n = n / (np.linalg.norm(n) + 1e-12); u = np.cross((0, 1, 0) if abs(n[1]) < .9 else (0, 0, 1), n); u /= np.linalg.norm(u); out.append(clay(np.c_[P @ u, P @ np.cross(n, u)], rng))
    return out


def gran(o, p, moss):
    """Granite uv: 1 m = half the sheet width; dry half or mossy half."""
    return ((.5 if moss else 0) + .5 * min(max(o[0] + p[0], .004), .996), o[1] + p[1])


def block(size, rng, n=(2, 1, 1), rough=.004, bevel=.012, mat='RB_rock_granite', tint=1., fn=None, moss=((1, 1),), chips=0, grid=None, hole=None):
    """Hand-dressed stone: box with narrow worn arrises, barely uneven faces and a few chipped edges.
    Every face keeps its own planar uv up to the middle of the arris. moss = faces (axis, side) that use the mossy half."""
    S = np.asarray(size, float) / 2; b = min(bevel, *(S * .4)); vid = {}; V = []; F, U = [], []; ph = rng.uniform(0, 90, 3)
    def vert(p):
        k = tuple(np.round(p, 5))
        if k not in vid: vid[k] = len(V); V.append(p)
        return vid[k]
    ax = [np.r_[-s, np.linspace(-s + b, s - b, m + 1), s] for s, m in zip(S, n)]
    if grid: ax = [np.r_[-s, -s + b, np.asarray(q, float), s - b, s] if q is not None else a for s, q, a in zip(S, grid, ax)]
    for d in range(3):
        a, c = [(1, 2), (2, 0), (0, 1)][d]; hu, hv = [(2, 1), (0, 2), (0, 1)][d]
        for sg in (-1, 1):
            o = rng.uniform(0, np.maximum(1e-3, 1 - 2 * S[hu])), rng.uniform(0, 1); ms = (d, sg) in moss
            for i in range(len(ax[a]) - 1):
                for j in range(len(ax[c]) - 1):
                    if hole and hole(d, sg, (ax[a][i] + ax[a][i + 1]) / 2, (ax[c][j] + ax[c][j + 1]) / 2): continue
                    q = []
                    for ii, jj in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                        p = np.zeros(3); p[d] = sg * S[d]; p[a] = ax[a][ii]; p[c] = ax[c][jj]; e = (ii in (0, len(ax[a]) - 1)) + (jj in (0, len(ax[c]) - 1))
                        if e: k = [w for w, z in ((a, ii in (0, len(ax[a]) - 1)), (c, jj in (0, len(ax[c]) - 1))) if z]; f = .29 if e == 1 else .42; p[d] -= sg * b * f; p[k] -= np.sign(p[k]) * b * f
                        q.append(p)
                    f = [vert(p) for p in q]; w = [gran(o, (p[hu] + S[hu], p[hv] + S[hv]), ms) if mat == 'RB_rock_granite' else (o[0] + p[hu], o[1] + p[hv]) for p in q]; F.append(tuple(f if sg > 0 else f[::-1])); U.append(w if sg > 0 else w[::-1])
    V = np.array(V); D = fbm(V * 5 + ph, 1, 2) * rough + vnoise(V * 19 + ph, 4) * rough * .5; r = np.sign(V) * (np.abs(V) > S * .98 - b * .5); V = V + r * D[:, None]
    for _ in range(chips):        # a lost corner or a bruised arris
        c = S * np.where(rng.random(3) < .5, -1, 1); c[rng.integers(0, 3)] *= rng.uniform(-1, 1); l = np.linalg.norm(V - c, axis=1); V = V - unit(c) * (np.clip(1 - l / rng.uniform(.05, .09), 0, 1) * rng.uniform(.018, .034))[:, None]
    return Geo().add(V if fn is None else fn(V), F, U, mat, tint)


def frustum(rows, m, rng, moss=lambda side, row: False, c=.010, rough=.004, top=True, bottom=True, mossy_top=True, tint=1.):
    """Four-sided dressed stone from rows (y, half x, half z[, corner lift]); every side is mapped along its own slope and
    carries its uv over the narrow corner facet."""
    V, F, U = [], [], []; per = 4 * (m + 1); sid = [(0, 1), (1, 0), (0, -1), (-1, 0)]; ph = rng.uniform(0, 90, 3); off = rng.uniform(0, 1, (4, 2)); loc = []
    for y, hx, hz, *l in rows:
        l = l[0] if l else 0.; h = (hx, hz)
        for sx, sz in sid:       # side normal; the run goes counter-clockwise seen from above
            half = hx if sx == 0 else hz; e = min(c, half * .3)
            for i in range(m + 1): t = -1 + 2 * i / m; a = t * (half - e); p = A(sz * a, y + l * abs(t) ** 3, sz * hz) if sx == 0 else A(sx * hx, y + l * abs(t) ** 3, -sx * a); V.append(p); loc.append(a)
    V = np.array(V); V = V + (V * (1, 0, 1)) * (fbm(V * 5 + ph, 2, 2) * rough * 4)[:, None] + A(0, 1, 0) * (vnoise(V * 8 + ph, 3) * rough * .7)[:, None]; dy = np.r_[0, np.cumsum([math.hypot(b[0] - a[0], max(abs(b[1] - a[1]), abs(b[2] - a[2]))) for a, b in zip(rows, rows[1:])])]; hm = max(max(r[1], r[2]) for r in rows); ho = lambda side: min(off[side][0], max(0., .99 - 2 * hm))
    for r in range(len(rows) - 1):
        for j in range(per):
            side = j // (m + 1); q = (j + 1) % per; ms = moss(side, r); f = (r * per + j, r * per + q, (r + 1) * per + q, (r + 1) * per + j); corner = j % (m + 1) == m; F.append(f)
            lx = lambda n, w: loc[n] if not (corner and w) else loc[n - w] + c * 1.4; U.append([gran((ho(side), off[side][1]), (x + hm, y), ms) for x, y in ((loc[f[0]], dy[r]), (loc[f[1]] if not corner else loc[f[0]] + c * 1.4, dy[r]), (loc[f[2]] if not corner else loc[f[3]] + c * 1.4, dy[r + 1]), (loc[f[3]], dy[r + 1]))])
    for on, r, flip in ((bottom, 0, True), (top, len(rows) - 1, False)):
        if on: k = len(V); ctr = V[r * per:(r + 1) * per].mean(0); V = np.vstack([V, ctr]); T = [(k, r * per + j, r * per + (j + 1) % per) for j in range(per)]; F += [t[::-1] if flip else t for t in T]; hh = max(rows[r][1:3]); U += [[gran((.0, off[0][1]), (V[q][0] + hh, V[q][2]), mossy_top and not flip) for q in (t[::-1] if flip else t)] for t in T]
    return orient(Geo().add(V, F, U, 'RB_rock_granite', tint))


def tie(p, out, r, rng, mat='RB_thatch_rope', drop=(.10, .14), n=13, seg=5, tint=.95, down=(0, -1, 0)):
    """Tightened overhand knot in a cord with two hanging ends and loose straw. out = direction away from the body."""
    out = unit(out); down = unit(A(*down)); R = np.stack([np.cross(-down, out), -down, out], 1); t = np.arange(n + 1) / n * 2 * np.pi; k = r * .62; P = np.stack([np.sin(t) + 2 * np.sin(2 * t), np.cos(t) - 2 * np.cos(2 * t), -np.sin(3 * t) * 1.2], 1) * k
    g = Geo().merge(rope(P, r * .86, seg, rng, ends=False, tint=tint, mat=mat), R, p)
    for sg, L in zip((-1, 1), drop):
        if not L: continue
        q = spline([(sg * k * .6, -k * 1.4, 0), (sg * (k * 2 + .10 * L), -L * .45, .20 * L * rng.uniform(.3, 1)), (sg * (k * 2 + rng.uniform(.02, .16) * L), -L, rng.uniform(-.05, .10) * L)], 6); g.merge(rope(q, r * .8, seg, rng, tint=tint, mat=mat), R, p); e = q[-1] @ R.T + p; g.merge(straws(np.repeat(e[None], 7, 0), np.array([down + rng.normal(0, .26, 3) for _ in range(7)]), r * 5.5, rng, w=r * .36, bend=.1))
    return g


# --- physics --------------------------------------------------------------------------------------------------------
CB = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)      # three -> blender axes


def settle(parts, poses, static=(), frames=140, friction=.8, walls=None, shape='CONVEX_HULL', damp=(.2, .35)):
    """Rigid-body drop. parts: Geo; poses: (R, t). Returns the settled poses. walls = (half x, half z)."""
    from mathutils import Matrix
    sc = reset(); bpy.ops.rigidbody.world_add(); w = sc.rigidbody_world; w.substeps_per_frame = 20; w.solver_iterations = 30; w.point_cache.frame_start = 1; w.point_cache.frame_end = frames; obs = []
    def put(g, R, t, kind, shp, name):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(CB @ v) for v in g.verts()], [], [list(f) for f in g.f]); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); M = np.eye(4); M[:3, :3] = CB @ R @ CB.T; M[:3, 3] = CB @ np.asarray(t, float); o.matrix_world = Matrix(M.tolist())
        bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.rigidbody.object_add(); r = o.rigid_body; r.type = kind; r.collision_shape = shp; r.friction = friction; r.collision_margin = .001; r.use_margin = True; r.restitution = 0; r.linear_damping, r.angular_damping = damp; return o
    def slab(c, s): return Geo().add(np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * s + np.array(c, float), [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], [[(0, 0)] * 4] * 6, 'x')
    put(slab((0, -.5, 0), (4, .5, 4)), np.eye(3), (0, 0, 0), 'PASSIVE', 'BOX' if False else 'CONVEX_HULL', 'floor')
    if walls:
        for i, sg in enumerate((-1, 1)): put(slab((sg * (walls[0] + .1), 1, 0), (.1, 2, 2)), np.eye(3), (0, 0, 0), 'PASSIVE', 'CONVEX_HULL', f'wx{i}'); put(slab((0, 1, sg * (walls[1] + .1)), (2, 2, .1)), np.eye(3), (0, 0, 0), 'PASSIVE', 'CONVEX_HULL', f'wz{i}')
    for i, g in enumerate(static): put(g, np.eye(3), (0, 0, 0), 'PASSIVE', 'MESH', f's{i}')
    for i, (g, (R, t)) in enumerate(zip(parts, poses)): obs.append(put(g, R, t, 'ACTIVE', shape, f'p{i}'))
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in obs:
        M = np.array(o.evaluated_get(dg).matrix_world); out.append((CB.T @ M[:3, :3] @ CB, CB.T @ M[:3, 3]))
    return out


def drape(tag, static, G, frames=70, thick=.004, mass=.35, bend=.8, stiff=18., friction=40., self_dist=.004, pin=None, fold=None):
    """Lets cloth grid G (rows, cols, 3) fall on the static geometry; result cached as work/props/<tag>.pkl."""
    import pickle; p = f'{WORK}/{tag}.pkl'
    if os.path.exists(p): return pickle.load(open(p, 'rb'))
    sc = reset(); ny, nx = G.shape[:2]; me = bpy.data.meshes.new('c'); me.from_pydata([tuple(CB @ v) for v in G.reshape(-1, 3)], [], [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]); o = bpy.data.objects.new('c', me); sc.collection.objects.link(o)
    if pin is not None: vg = o.vertex_groups.new(name='pin'); vg.add([int(q) for q in pin], 1., 'REPLACE')
    m = o.modifiers.new('c', 'CLOTH'); c = m.settings; c.quality = 10; c.mass = mass; c.tension_stiffness = c.compression_stiffness = stiff; c.shear_stiffness = stiff * .4; c.bending_stiffness = bend; c.air_damping = 2.; q = m.collision_settings; q.distance_min = thick; q.collision_quality = 5; q.use_self_collision = self_dist > 0; q.self_distance_min = max(self_dist, .001); q.self_friction = 8.
    if pin is not None: c.vertex_group_mass = 'pin'
    s = bpy.data.meshes.new('s'); s.from_pydata([tuple(CB @ v) for v in static.verts()], [], [list(f) for f in static.f]); so = bpy.data.objects.new('s', s); sc.collection.objects.link(so); so.modifiers.new('k', 'COLLISION'); so.collision.thickness_outer = thick; so.collision.cloth_friction = friction; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.array([v.co for v in ev.vertices]) @ CB; P = P.reshape(ny, nx, 3); pickle.dump(P, open(p, 'wb')); return P


def sheet(P, mat, rng, step=(1, 1), tint=1., scale=1., fray=0, size=None):
    """Two-sided cloth from a simulated grid, uv from the flat pattern, optional torn fringe on the two row ends."""
    rows = np.unique(np.r_[np.arange(0, len(P), step[0]), len(P) - 1]); cols = np.unique(np.r_[np.arange(0, P.shape[1], step[1]), P.shape[1] - 1]); Q = P[rows][:, cols]; ny, nx = Q.shape[:2]; o = rng.uniform(0, 1, 2)
    N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9; N = N[rows][:, cols]
    su = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=-1).mean(0))][cols] / CLOTH_M * scale; sv = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))][rows] / CLOTH_M * scale; uv = lambda j, i: (o[0] + su[i], o[1] + sv[j])
    F, U, M = [], [], []
    for j in range(ny - 1):
        for i in range(nx - 1): q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]; F.append([a * nx + b for a, b in q]); U.append([uv(*k) for k in q]); M.append([N[k] for k in q])
    g = Geo().add(Q.reshape(-1, 3), F, U, mat, tint, M)
    if fray:
        for j, k in ((0, 1), (ny - 1, ny - 2)):
            for i in range(nx - 1):
                for f in range(fray + int(rng.integers(0, 2))):
                    t = rng.uniform(0, .8); w_ = rng.uniform(.06, .22); a, b = Q[j, i] + (Q[j, i + 1] - Q[j, i]) * t, Q[j, i] + (Q[j, i + 1] - Q[j, i]) * (t + w_); d = (unit(Q[j, i] - Q[k, i]) + rng.normal(0, .3, 3)) * rng.uniform(.003, .020) + A(0, -.003, 0); w = [uv(j, i), uv(j, i + 1)]; g.add([a, b, (a + b) / 2 + d], [(0, 1, 2)], [[w[0], w[1], (w[0][0], w[0][1] + .05)]], mat, tint)
    return g


# --- finishing ------------------------------------------------------------------------------------------------------
MATS = {}


def materials():
    """name -> material; call once after reset()."""
    T = lambda s, p: f'{TEX}/{s}_{p}.png'; MATS.clear()
    def m(name, s, base=(1, 1, 1), ns=1., double=False, **k): MATS[name] = (name, s, base, ns, double, k)
    m('RB_wood_old', 'wood', ns=1.1); m('RB_wood_painted', 'wood', (.60, .435, .37)); m('RB_wood_dark', 'wood', (.62, .56, .52), ns=1.1)
    m('RB_bark_pine', 'bark', ns=1.2); m('RB_thatch_rope', 'fibre', ns=1.1, double=True); m('RB_thatch_sack', 'fibre', (.98, .96, .93), 1.1, double=True); m('RB_wood_wicker', 'fibre', (1, 1, 1), 1.1, double=True)
    m('RB_rock_granite', 'granite', ns=1.); m('RB_rock_field', 'rock', ns=1.); m('RB_rock_hearth', 'rock', (.50, .475, .45), 1.)
    m('RB_ceramic_giwa', 'relic', ns=1.)
    for n, c in dict(rust=(.56, .255, .155), wine=(.47, .135, .165), violet=(.375, .295, .425), hemp=(.86, .83, .76), ochre=(.62, .42, .16), blue=(.17, .24, .36), indigo=(.10, .13, .22), red=(.50, .10, .07)).items(): m('RB_cloth_' + n, 'cloth', c, 1., True)
    m('RB_wood_charred', 'char', ns=.85, emit=1.); m('RB_wood_post', 'relic', ns=1.); m('RB_paper_book', 'relic', ns=.3, double=True); m('RB_plaster_wall', 'relic', ns=.55); m('RB_wood_relic', 'relic', ns=1.); m('RB_metal_brass', 'relic', ns=1.)
    m('RB_paper_rope', 'relic', double=True); m('RB_rock_soot', 'char', emit=1., alpha=True)


def material(name):
    if name in bpy.data.materials: return bpy.data.materials[name]
    n, s, base, ns, double, k = MATS[name]; T = lambda p: f'{TEX}/{s}_{p}.png'
    lin = tuple(base); mt = pbr_material(name, T('color'), T('normal'), T('orm'), normal_scale=ns, double=double, alpha_clip=.5 if k.get('alpha') else None); nt = mt.node_tree; b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED')
    if lin != (1, 1, 1):   # base colour factor: texture x constant
        l = b.inputs['Base Color'].links[0]; src = l.from_socket; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
        nt.links.new(src, mx.inputs[6]); mx.inputs[7].default_value = (*lin, 1); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    if k.get('emit'):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = load_image(T('emit')); nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = k['emit']
    if k.get('alpha'):     # exported as alphaMode MASK
        l = b.inputs['Alpha'].links[0]; src = l.from_socket; r = nt.nodes.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = .5; nt.links.new(src, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Alpha'])
    return mt


def check(name, g):
    """Winding test on welded positions: single-sided faces must not run an edge twice in one direction, and every closed part
    must enclose positive volume (so side walls and caps all look outward)."""
    from collections import Counter
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    V = g.verts(); _, w = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); fs = [f for f, m in zip(g.f, g.m) if not MATS[m][4]]; own = [i for i, f in enumerate(fs) for _ in f]
    if not fs: return True
    e = [(w[a], w[b]) for f in fs for a, b in zip(f, f[1:] + f[:1])]; r, c = np.array(e).T; _, lab = connected_components(coo_matrix((np.ones(len(r)), (r, c)), shape=(w.max() + 1,) * 2), directed=False)
    cnt = Counter(q for q in e if q[0] != q[1]); twice = sum(n - 1 for n in cnt.values() if n > 1); open_ = {lab[a] for (a, b) in cnt if (b, a) not in cnt}; vol = np.zeros(lab.max() + 1); ctr = np.zeros((lab.max() + 1, 3)); np.add.at(ctr, lab[w], V); ctr /= np.maximum(1, np.bincount(lab[w], minlength=len(ctr)))[:, None]
    for f in fs:
        q = lab[w[f[0]]]; p = V[list(f)] - ctr[q]
        for a in range(1, len(f) - 1): vol[q] += p[0] @ np.cross(p[a], p[a + 1])
    bad = sum(vol[q] < -1e-9 for q in {lab[w[f[0]]] for f in fs} - open_); print(f'WIND {name:22s} {"ok " if not twice and not bad else "BAD"} edges twice {twice}, inverted closed parts {bad}, open parts {len(open_)}'); return not twice and not bad


def bake_ao(g, rays=40, reach=.45, ground=True, floor=.38, strength=1., skip=None, seed=0, source=None):
    """Vertex ambient occlusion by ray casting against the part soup (and a ground plane).
    source = the finer level already baked: its occlusion is carried over so that switching levels does not flicker."""
    V = g.verts(); F = g.f; polys = [list(f) for f in F]; vv = [tuple(p) for p in V]
    if ground:
        k = len(vv); lo, hi = V.min(0) - 2, V.max(0) + 2; vv += [(lo[0], 0, lo[2]), (hi[0], 0, lo[2]), (hi[0], 0, hi[2]), (lo[0], 0, hi[2])]; polys.append([k, k + 1, k + 2, k + 3])
    tree = BVHTree.FromPolygons(vv, polys); N = np.zeros_like(V); C = np.zeros_like(V); W = np.zeros(len(V)); size = np.linalg.norm(V.max(0) - V.min(0)); eps = max(1e-4, size * 4e-4)
    for f in F:
        p = V[list(f)]; n = np.cross(p[1] - p[0], p[2] - p[0]) + (np.cross(p[2] - p[0], p[3] - p[0]) if len(f) > 3 else 0); c = p.mean(0); a = np.linalg.norm(n) + 1e-12
        for i in f: N[i] += n; C[i] += c * a; W[i] += a
    C /= W[:, None] + 1e-15; L = np.linalg.norm(N, axis=1); N /= L[:, None] + 1e-15; rng = np.random.default_rng(seed)
    u = (np.arange(rays) + .5) / rays; ph = np.arange(rays) * 2.399963; D = np.stack([np.sqrt(u) * np.cos(ph), np.sqrt(u) * np.sin(ph), np.sqrt(1 - u)], 1); ao = np.ones(len(V))
    pull = (C - V) * .18; pull *= np.minimum(1, .010 / (np.linalg.norm(pull, axis=1) + 1e-12))[:, None]      # off the edge, but never into a coarse body
    for i in range(len(V) if source is None else 0):
        if L[i] < 1e-12: continue
        n = N[i]; t = unit(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))); b = np.cross(n, t); a = rng.uniform(0, 6.28); ca, sa = math.cos(a), math.sin(a); t, b = t * ca + b * sa, b * ca - t * sa
        o = V[i] + pull[i] + n * eps * 3; dirs = D[:, :1] * t + D[:, 1:2] * b + D[:, 2:] * n; occ = 0.
        for d in dirs:
            h = tree.ray_cast(tuple(o), tuple(d), reach)
            if h[0] is not None: occ += (1 - h[3] / reach) ** .7
        ao[i] = 1 - occ / rays
    ao = floor + (1 - floor) * np.clip(ao, 0, 1) ** (1.15 * strength)
    if source is not None:
        from scipy.spatial import cKDTree
        V0, N0, a0 = source.baked; d, q = cKDTree(V0).query(V, k=min(24, len(V0))); w = 1 / (d ** 2 + 2e-5) * np.clip((N0[q] * N[:, None]).sum(-1), .03, 1) ** 2; ao = (a0[q] * w).sum(1) / w.sum(1)
    if skip is not None: ao = np.where(skip(V), 1, ao)
    g.baked = V, N, ao
    k = 0
    for c in g.c: c *= ao[k:k + len(c), None]; k += len(c)
    return g


def build(name, g, sharp=42., decimate=None, weighted=True):
    """Geo -> Blender object in export axes."""
    V = g.verts(); names = list(dict.fromkeys(g.m)); col = np.clip(np.vstack(g.c), .35, 1); f = [list(q) for q in g.f]
    me = bpy.data.meshes.new(name); me.from_pydata([three2bl(p) for p in V], [], f); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', np.array([q for w in g.uv for q in w], np.float32).ravel())
    at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel()); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
    for n in names: me.materials.append(material(n))
    me.polygons.foreach_set('material_index', [names.index(m) for m in g.m]); me.polygons.foreach_set('use_smooth', [True] * len(f))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    custom = any(q is not None for q in g.nor)
    if custom:
        at2 = me.attributes.new('srcn', 'FLOAT_VECTOR', 'CORNER'); buf = []
        for q, w in zip(g.f, g.nor): buf += [(0, 0, 0)] * len(q) if w is None else [three2bl(k) for k in w]
        at2.data.foreach_set('vector', np.array(buf, np.float32).ravel())
    if decimate and g.tris() > decimate:
        ob.modifiers.new('t', 'TRIANGULATE'); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = decimate / g.tris(); apply_mods(ob)
    me = ob.data; me.validate(clean_customdata=False); me.set_sharp_from_angle(angle=math.radians(sharp))
    if weighted:
        m = ob.modifiers.new('w', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60; m.mode = 'FACE_AREA'; apply_mods(ob)
    me = ob.data
    if custom:
        src = np.zeros(len(me.loops) * 3, np.float32); me.attributes['srcn'].data.foreach_get('vector', src); src = src.reshape(-1, 3); cur = np.array([tuple(n.vector) for n in me.corner_normals]); l = np.linalg.norm(src, axis=1); use = l > .3
        cur[use] = src[use] / l[use][:, None]; me.attributes.remove(me.attributes['srcn']); me.normals_split_custom_set([tuple(n) for n in cur])
    return ob


def apply_mods(ob):
    bpy.context.view_layer.update(); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get()); old = ob.data; ob.modifiers.clear(); ob.data = me; me.name = ob.name
    if old.users == 0: bpy.data.meshes.remove(old)


def report(ob):
    me = ob.data; me.calc_loop_triangles(); co = np.array([v.co for v in me.vertices]); lo, hi = co.min(0), co.max(0)
    print(f'KEY {ob.name:24s} tris {len(me.loop_triangles):6d}  x {lo[0]:.3f}..{hi[0]:.3f}  y {lo[2]:.3f}..{hi[2]:.3f}  z {-hi[1]:.3f}..{-lo[1]:.3f}  {[m.name for m in me.materials]}')

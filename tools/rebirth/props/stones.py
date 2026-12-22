"""Field stones: CC0 scans of real fieldstone, resampled as one closed function r(direction) per stone and painted with
the grain, lichen and moss of this stage. The atlas samples a stone per texel (6 overlapping charts, everything projected in
3D), the game mesh is a greedy triangulation of the same function, so any level of detail fits the same texture without seams.
Shading normals come from a plain ellipsoid; every facet, ledge and chip is in the normal map and stays put between levels.
`python stones.py` writes work/props/tex/rock_{color,normal,orm}.png and stones.npz (radius grids for the mesh)."""
import math, os, pickle
import numpy as np

SRC = os.environ.get('REBIRTH_SRC', '/home/user/rebirth-src')
GRID = os.path.join(SRC, 'work/props/tex/stones.npz')
PPM = 720                       # texels per metre at true scale
ATLAS = 2048
PAD = .05                       # overlap of a chart beyond its cube face, in units of the half face
RES = 97                        # radius grid per chart
S1, S2, NB = 'rock_moss_set_01', 'rock_moss_set_02', 'namaqualand_boulders_01'
# dims (w, h, d) metres; scan and object; turn = extra rotation of the scan (degrees about x, y, z, y up); tone = mean sRGB; moss 0..1
KINDS = [
    dict(name='block', dims=(.32, .19, .23), scan=(S2, 'rock13'), tone=(131, 125, 113), moss=.45, seed=11),
    dict(name='slab', dims=(.38, .135, .27), scan=(S2, 'rock10'), tone=(134, 132, 126), moss=.30, seed=12),
    dict(name='wedge', dims=(.33, .155, .25), scan=(S2, 'rock08'), tone=(118, 111, 102), moss=.30, seed=23),
    dict(name='cobble', dims=(.28, .165, .205), scan=(NB, '01_a'), tone=(138, 130, 118), moss=.22, seed=14),
    dict(name='river', dims=(.26, .105, .195), scan=(S1, 'rock03'), tone=(127, 126, 120), moss=.12, seed=15),
    dict(name='chunk', dims=(.30, .20, .24), scan=(S2, 'rock11'), tone=(136, 132, 123), moss=.35, seed=26),
    dict(name='long', dims=(.42, .17, .25), scan=(S1, 'rock05'), tone=(126, 119, 106), moss=.55, seed=17),
    dict(name='small', dims=(.19, .115, .14), scan=(NB, '01_b'), tone=(142, 134, 122), moss=.10, seed=18),
    dict(name='ledge', dims=(.33, .15, .25), scan=(S1, 'rock06'), tone=(119, 113, 100), moss=.40, seed=29),
    dict(name='flag', dims=(.30, .125, .21), scan=(S2, 'rock12'), tone=(121, 118, 106), moss=.50, seed=31),
    dict(name='table', dims=(.92, .42, .74), scan=(S2, 'rock07'), tone=(130, 124, 112), moss=.62, seed=19, ppm=695),
]
AX = [(0, 2, 1), (0, 2, 1), (1, 0, 2), (1, 0, 2), (2, 0, 1), (2, 0, 1)]     # face -> (normal axis, u axis, v axis)
SG = [1, -1, 1, -1, 1, -1]
CLAY = 384                      # px, straw clay (wall mortar, roof bed); top left of the atlas, used mirrored
SOIL = (512, 1924, 1536, 2044)  # px, banked soil with pine needles; tiles along u


def vnoise(p, seed=0):
    p = np.asarray(p, np.float32); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); out = 0.
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                n = ((i[..., 0] + dx) * 374761393 + (i[..., 1] + dy) * 668265263 + (i[..., 2] + dz) * 2147483647 + seed * 974711) & 0xffffffff
                n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; h = ((n ^ (n >> 16)) & 0xffff).astype(np.float32) / 32767.5 - 1
                out = out + (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2]) * h
    return out


def fbm(p, seed=0, octaves=3): return sum(vnoise(np.asarray(p) * 2 ** k + 3.1 * k, seed + k) * .5 ** k for k in range(octaves)) / 1.75


def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def direction(k, f, a, b):
    """Unit direction for cube face f, face coordinates a, b in -1..1 (equal-angle)."""
    q = np.empty(np.shape(a) + (3,), np.float32); n, u, v = AX[f]; q[..., n] = SG[f]; q[..., u] = np.tan(np.asarray(a) * np.pi / 4); q[..., v] = np.tan(np.asarray(b) * np.pi / 4)
    q = q * np.array(KINDS[k]['dims'], np.float32); return q / np.linalg.norm(q, axis=-1, keepdims=True)


_grid = None


def surface(k, f, a, b):
    """Points of the stone (metres, centred on its box) from the radius grid."""
    global _grid
    from scipy import ndimage as ndi
    if _grid is None: _grid = np.load(GRID)
    e = 1 + PAD; c = [(np.asarray(q, float) / e + 1) / 2 * (RES - 1) for q in (b, a)]; r = ndi.map_coordinates(_grid[KINDS[k]['name']][f], c, order=1, mode='nearest'); return direction(k, f, a, b) * r[..., None]


def base_normal(k, P):
    """Shading normal of the mesh: the ellipsoid through the box."""
    n = P / (np.array(KINDS[k]['dims']) / 2) ** 2; return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)


def layout():
    """Shelf packing: {(kind, face): (x, y, w, h)} in px."""
    todo = []
    for k, K in enumerate(KINDS):
        for f in range(6):
            n, u, v = AX[f]; m = K.get('ppm', PPM) * (.12 if K['name'] == 'table' and f == 3 else 1.); e = 1 + PAD; todo.append((int(K['dims'][v] * m * e) + 4, int(K['dims'][u] * m * e) + 4, k, f))
    out = {}; shelves = [[0, CLAY, CLAY]]; top = CLAY        # [y, height, next x]
    for h, w, k, f in sorted(todo, reverse=True):
        fit = [q for q in shelves if q[1] >= h and q[2] + w <= ATLAS]
        if fit: q = min(fit, key=lambda q: q[1])
        else: q = [top, h, 0]; shelves.append(q); top += h
        out[k, f] = (q[2], q[0], w, h); q[2] += w
    layout.used = top; assert top <= SOIL[1], top; return out


_lay = None


def rects():
    global _lay
    if _lay is None: _lay = layout()
    return _lay


# --- mesh -----------------------------------------------------------------------------------------------------------
G = 25          # candidate vertices per chart side
_order = {}


def order(k):
    """Greedy insertion over the whole stone: vertices sorted by how much they add to the shape (face, i, j on a G grid)."""
    if k in _order: return _order[k]
    from scipy.spatial import Delaunay
    memo = f'{GRID[:-4]}_{KINDS[k]["name"]}.pkl'
    if os.path.exists(memo): _order[k] = pickle.load(open(memo, 'rb')); return _order[k]
    A = np.linspace(-1, 1, G); a, b = np.meshgrid(A, A, indexing='ij'); P = [surface(k, f, a, b).astype(float) for f in range(6)]; key = {}          # chart nodes on shared cube edges are one vertex
    for f in range(6):
        ax, u, v = AX[f]
        for i in range(G):
            for j in range(G):
                if i in (0, G - 1) or j in (0, G - 1): q = [0, 0, 0]; q[ax] = SG[f] * (G - 1); q[u] = 2 * i - (G - 1); q[v] = 2 * j - (G - 1); key.setdefault(tuple(q), []).append((f, i, j))
    twin = {n: ns for ns in key.values() for n in ns}; on = [[(0, 0), (0, G - 1), (G - 1, 0), (G - 1, G - 1)] for _ in range(6)]; err = [None] * 6; seq = []
    def refit(f):
        q = np.array(on[f], float); T = Delaunay(q, qhull_options='Qbb Qc QJ'); X = np.stack(np.mgrid[0:G, 0:G], -1).reshape(-1, 2).astype(float); s = T.find_simplex(X, tol=1e-6); s = np.where(s < 0, 0, s); M = T.transform[s]; w = np.einsum('nij,nj->ni', M[:, :2], X - M[:, 2]); w = np.c_[w, 1 - w.sum(1)]; V = np.array([P[f][i, j] for i, j in on[f]]); C = V[T.simplices[s]]; L = (C * w[..., None]).sum(1); n = np.cross(C[:, 1] - C[:, 0], C[:, 2] - C[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12; d = P[f].reshape(-1, 3) - L; e = np.abs((d * n).sum(1)) + .15 * np.linalg.norm(d, axis=1); e[[i * G + j for i, j in on[f]]] = 0; err[f] = e
    for f in range(6): refit(f)
    for _ in range(420):
        f = int(np.argmax([e.max() for e in err])); i, j = divmod(int(err[f].argmax()), G); ns = twin.get((f, i, j), [(f, i, j)]); seq.append(ns)
        for g, p, q in ns: on[g].append((p, q)); refit(g)
    _order[k] = (P, twin, seq); pickle.dump(_order[k], open(memo, 'wb')); return _order[k]


def shell(k, tris, skip=()):
    """Closed mesh of kind k with about `tris` triangles: V, F, UV per corner, normals per corner."""
    from scipy.spatial import Delaunay
    P, twin, seq = order(k); on = [[(0, 0), (0, G - 1), (G - 1, 0), (G - 1, G - 1)] for _ in range(6)]; L = rects(); e = 1 + PAD
    for ns in seq[:max(0, min(len(seq), int(round((tris - 12) / 2))))]:
        for f, i, j in ns: on[f].append((i, j))
    V, F, U, vid = [], [], [], {}; A = np.linspace(-1, 1, G)
    for f in range(6):
        if f in skip: continue
        ax, u, v = AX[f]; x, y, w, h = L[k, f]; q = np.array(on[f]); ids = []
        for i, j in on[f]:
            n = twin.get((f, i, j), [(f, i, j)])[0]
            if n not in vid: vid[n] = len(V); V.append(P[f][i, j])
            ids.append(vid[n])
        T = Delaunay(q.astype(float), qhull_options='Qbb Qc QJ').simplices; pos = ((ax, u, v) in ((0, 2, 1), (1, 0, 2))) != (SG[f] > 0); W = [((x + (A[i] / e + 1) / 2 * w) / ATLAS, 1 - (y + (1 - (A[j] / e + 1) / 2) * h) / ATLAS) for i, j in on[f]]
        for t in T:
            c = q[t]; ar = float((c[1, 0] - c[0, 0]) * (c[2, 1] - c[0, 1]) - (c[1, 1] - c[0, 1]) * (c[2, 0] - c[0, 0]))
            if abs(ar) < 1e-6: continue
            t = list(t) if (ar > 0) == pos else list(t[::-1]); F.append([ids[z] for z in t]); U.append([W[z] for z in t])
    V = np.array(V); return V, F, U, base_normal(k, V)


HUE = {}


def lum_mean(k, S, small):
    """Mean luminance (and hue) of the scan over the stone, from a small copy of its colour map."""
    if k not in HUE:
        c = S.uv.mean(1); n = len(small); D = small[np.clip(((1 - c[:, 1]) * n).astype(int), 0, n - 1), np.clip((c[:, 0] * n).astype(int), 0, n - 1)]; ar = np.linalg.norm(np.cross(S.V[S.F[:, 1]] - S.V[S.F[:, 0]], S.V[S.F[:, 2]] - S.V[S.F[:, 0]]), axis=1)[:, None]; m = (D * ar).sum(0) / ar.sum(); HUE[k] = m / m.mean(); S.mu = float(m.mean())
    return S.mu


# --- bake -----------------------------------------------------------------------------------------------------------
class Scan:
    """One stone of a Poly Haven set, turned to lie flat along x, fitted to the box of its kind; outermost hit per direction."""
    def __init__(s, k, obs):
        from mathutils.bvhtree import BVHTree
        K = KINDS[k]; o = obs[K['scan'][1]]; me = o.data; me.calc_loop_triangles(); V = np.array([v.co for v in me.vertices]); V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1)
        c = np.cov((V[:, (0, 2)] - V[:, (0, 2)].mean(0)).T); w, E = np.linalg.eigh(c); a = math.atan2(E[1, 1], E[0, 1]); R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
        for ax, t in enumerate(K.get('turn', (0, 0, 0))):
            t = math.radians(t); i, j = [(1, 2), (2, 0), (0, 1)][ax]; q = np.eye(3); q[i, i] = q[j, j] = math.cos(t); q[i, j] = -math.sin(t); q[j, i] = math.sin(t); R = q @ R
        V = V @ R.T; lo, hi = V.min(0), V.max(0); size = np.array(K['dims']) / (hi - lo); s.V = (V - (lo + hi) / 2) * size; s.F = np.array([t.vertices for t in me.loop_triangles]); uv = np.array([d.uv for d in me.uv_layers[0].data]); L = np.array([t.loops for t in me.loop_triangles]); s.uv = uv[L]
        fn = np.cross(s.V[s.F[:, 1]] - s.V[s.F[:, 0]], s.V[s.F[:, 2]] - s.V[s.F[:, 0]]); vn = np.zeros_like(s.V)
        for q in range(3): np.add.at(vn, s.F[:, q], fn)
        s.N = vn / (np.linalg.norm(vn, axis=1)[:, None] + 1e-15); s.tree = BVHTree.FromPolygons(s.V.tolist(), s.F.tolist()); s.far = float(np.linalg.norm(s.V, axis=1).max() * 1.3)
        e1, e2 = s.V[s.F[:, 1]] - s.V[s.F[:, 0]], s.V[s.F[:, 2]] - s.V[s.F[:, 0]]; d1, d2 = s.uv[:, 1] - s.uv[:, 0], s.uv[:, 2] - s.uv[:, 0]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; det = np.where(np.abs(det) < 1e-14, 1e-14, det)[:, None]; s.T = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det; s.B = (e2 * d1[:, :1] - e1 * d2[:, :1]) / det
        s.texel = math.sqrt(np.abs(det).sum() / max(1e-12, np.linalg.norm(fn, axis=1).sum()))          # uv units per metre

    def cast(s, D):
        n = len(D); P = np.zeros((n, 3)); I = np.zeros(n, np.int64); ray = s.tree.ray_cast; far = s.far
        for i, d in enumerate(D.astype(float)):
            h = ray((d * far).tolist(), (-d).tolist())
            if h[0] is None: h = s.tree.find_nearest((d * far * .5).tolist())
            P[i] = h[0]; I[i] = h[2]
        return P, I

    def sample(s, P, I, img):
        """Interpolated normal, uv sample of the maps in img (list of arrays), normal map (first one) turned to object space."""
        from scipy import ndimage as ndi
        A, B, C = (s.V[s.F[I, q]] for q in range(3)); v0, v1, v2 = B - A, C - A, P - A; d00, d01, d11, d20, d21 = (np.einsum('ij,ij->i', p, q) for p, q in ((v0, v0), (v0, v1), (v1, v1), (v2, v0), (v2, v1))); den = d00 * d11 - d01 ** 2 + 1e-20; w1 = (d11 * d20 - d01 * d21) / den; w2 = (d00 * d21 - d01 * d20) / den; w = np.stack([1 - w1 - w2, w1, w2], 1)
        N = sum(s.N[s.F[I, q]] * w[:, q:q + 1] for q in range(3)); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; uv = (s.uv[I] * w[..., None]).sum(1); out = []
        for m in img: h, wd = m.shape[:2]; c = [((1 - uv[:, 1]) * h - .5), uv[:, 0] * wd - .5]; out.append(np.stack([ndi.map_coordinates(m[..., q], c, order=1, mode='wrap') for q in range(m.shape[2])], -1))
        t = out[0] * 2 - 1; T, Bt = s.T[I], s.B[I]; T = T - N * (T * N).sum(1)[:, None]; T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; Bt = Bt - N * (Bt * N).sum(1)[:, None]; Bt /= np.linalg.norm(Bt, axis=1)[:, None] + 1e-12; M = T * t[:, :1] + Bt * t[:, 1:2] + N * np.maximum(t[:, 2:], .2); return M / np.linalg.norm(M, axis=1)[:, None], out[1:]


def bake():
    import sys, texlib as tx
    from scipy import ndimage as ndi
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib')); import rb_common as rb
    lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
    unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
    rb.reset(); obs = {}
    for a in (S1, S2, NB):
        for o in rb.import_glb(f'{SRC}/models/{a}/{a}.gltf'):
            if o.type == 'MESH': rb.apply_transform(o); obs[o.name.split('_')[-1] if a != NB else o.name[-4:]] = o
    scans = [Scan(k, obs) for k in range(len(KINDS))]; e = 1 + PAD
    # radius grids: the scan without its finest crumbs
    out = {}
    for k, K in enumerate(KINDS):
        R = []
        for f in range(6): q = np.linspace(-e, e, RES); a, b = np.meshgrid(q, q); d = direction(k, f, a, b).reshape(-1, 3); d = d / np.linalg.norm(d, axis=1)[:, None]; P, _ = scans[k].cast(d); R.append(ndi.gaussian_filter(np.linalg.norm(P, axis=1).reshape(RES, RES), 1.1, mode='nearest'))
        out[K['name']] = np.array(R, np.float32)
    os.makedirs(os.path.dirname(GRID), exist_ok=True); np.savez(GRID, **out)
    for k, K in enumerate(KINDS):
        q = f'{GRID[:-4]}_{K["name"]}.pkl'
        if os.path.exists(q): os.remove(q)
        order(k)
    print('radius grids done', flush=True)
    # tiles of this stage: mineral grain at true scale, moss
    n = 1024; TM = .80; g1, g2 = (lin(tx.ph(s, 'diffuse', (n, n))).mean(-1) for s in ('rock_boulder_dry', 'rock_surface')); g1 /= tx.blur(g1, 60); g2 /= tx.blur(g2, 60); h1 = tx.ph('rock_boulder_dry', 'displacement', (n, n), 'L'); h1 = h1 - tx.blur(h1, 40); h1 /= h1.std(); lc = lin(tx.ph('mossy_rock', 'diffuse', (n, n))); li0 = np.clip((lc[..., 1] - lc[..., 2]) / np.maximum(lc.mean(-1), 1e-3) * 1.25 - .15, 0, 1)
    md = f'{SRC}/work/props/dl/moss001/Moss001_2K-JPG_'; mc = lin(tx.load(md + 'Color.jpg', (n, n))); mh = tx.load(md + 'Displacement.jpg', (n, n), 'L'); mh = (mh - mh.min()) / (mh.max() - mh.min()); stack = np.concatenate([np.stack([g1, g2, h1, li0], -1), mc, mh[..., None]], -1).astype(np.float32)
    def tri(P, N, tm, ch, off=0.):
        w = np.abs(N) ** 5; w /= w.sum(-1, keepdims=True); o = 0.
        for ax, (i, j) in enumerate(((2, 1), (0, 2), (0, 1))): c = [((P[..., j] + off + .37 * ax) / tm * n) % n, ((P[..., i] + off * 1.7 + .21 * ax) / tm * n) % n]; o = o + np.stack([ndi.map_coordinates(stack[..., q], c, order=1, mode='wrap') for q in ch], -1) * w[..., ax:ax + 1]
        return o
    maps = {}
    def source(name, px):          # scan maps reduced to the density that is needed
        px = int(2 ** round(math.log2(max(256, min(4096, px))))); key = name, px
        if key not in maps:
            d = f'{SRC}/work/props/dl/{name}_4k/textures/{name}_'; maps[key] = tx.load(d + 'nor_gl_4k.jpg', (px, px)), lin(tx.load(d + 'diff_4k.jpg', (px, px)))
        return maps[key]
    C = np.full((ATLAS, ATLAS, 3), .4, np.float32); M = np.zeros_like(C); M[:] = (.5, .5, 1); R = np.full((ATLAS, ATLAS), .9, np.float32)
    for (k, f), (x, y, w, h) in sorted(rects().items()):
        K = KINDS[k]; S = scans[k]; s = K['seed']; off = s * 1.37; nm, df = source(K['scan'][0], K.get('ppm', PPM) / S.texel)
        a, b = np.meshgrid(((np.arange(w) + .5) / w * 2 - 1) * e, (1 - (np.arange(h) + .5) / h * 2) * e); da, db = 2 * e / w, -2 * e / h; d = direction(k, f, a, b).reshape(-1, 3); d = d / np.linalg.norm(d, axis=1)[:, None]; P, I = S.cast(d); N1, (D,) = S.sample(P, I, [nm, df]); hi = P.reshape(h, w, 3).astype(np.float32); N1 = N1.reshape(h, w, 3); D = D.reshape(h, w, 3)
        lo = surface(k, f, a, b); N0 = base_normal(k, lo); Tu = np.gradient(lo, axis=1) / da; Tv = np.gradient(lo, axis=0) / db
        g = tri(hi, N1, TM, (0, 1, 2, 3), off); up = np.clip(N1[..., 1], 0, 1); mn = fbm(hi * 9 + off, 70, 4); D = np.clip(D, .004, 1); lum = D.mean(-1); mu = lum_mean(k, S, source(K['scan'][0], 256)[1]); shade = np.clip(lum / mu, .25, 2.6)
        # moss: cushions on the flats, in the hollows and on the damp back; never on overhangs
        q = tri(hi, N1, .34, (4, 5, 6, 7), off * 3); mz = q[..., 3]; hollow = np.clip(1.15 - shade, -.5, .8); back = -.10 * lo[..., 2] / (K['dims'][2] / 2)
        if K['name'] == 'table': rim = np.hypot(lo[..., 0] / .40, lo[..., 2] / .33); back = .34 * smooth(-.4, .7, -(lo[..., 0] * .55 / .42 + lo[..., 2] * .85 / .36)) + .22 * smooth(.55, .95, rim) - .42 * smooth(.95, .5, rim) * smooth(.5, .9, up) + .10 * smooth(0, -.8, lo[..., 1] / .21)
        sc = 1.02 * smooth(.05, .95, up) + .85 * mn + .30 * hollow + back + .22 * (mz - .5) - (1.62 - 1.25 * K['moss']); moss = smooth(0, .13, sc) * smooth(-.15, .15, N1[..., 1])
        # relief of the grain and the moss pile on top of the scan
        rel = (g[..., 2] * .00042) * (1 - moss) + moss * (.0025 + .0060 * mz); gu = np.gradient(rel, axis=1) / da; gv = np.gradient(rel, axis=0) / db; lu = (Tu ** 2).sum(-1); lv = (Tv ** 2).sum(-1); N2 = unit(N1 * (1 - .45 * moss)[..., None] + N0 * (.45 * moss)[..., None]); N2 = unit(N2 - Tu * (gu / lu)[..., None] - Tv * (gv / lv)[..., None])
        # tangent space of the ellipsoid, same derivative frame as the shader
        T_ = np.cross(Tv, N0); B_ = np.cross(N0, Tu); T_ = T_ * np.sign((T_ * Tu).sum(-1, keepdims=True)); B_ = B_ * np.sign((B_ * Tv).sum(-1, keepdims=True)); sc_ = 1 / np.sqrt(np.maximum((T_ ** 2).sum(-1), (B_ ** 2).sum(-1)) + 1e-18)[..., None]; T_, B_ = T_ * sc_, B_ * sc_
        Q = np.stack([T_, B_, N0], -1).reshape(-1, 3, 3); q_ = np.linalg.solve(Q + np.eye(3) * 1e-6, N2.reshape(-1, 3, 1))[..., 0].reshape(h, w, 3); q_[..., 2] = np.maximum(q_[..., 2], .18); q_ = unit(q_)
        # colour: value and stains of the scan, hue pulled to the grey-brown granite of this mountain
        tone = lin(np.array(K['tone']) / 255); hue = np.clip(D / lum[..., None], .4, 1.8) / HUE[k]; c = tone * shade[..., None] ** 1.12 * hue ** .75 * (np.clip(g[..., 0], .3, 2) ** .75 * np.clip(g[..., 1], .3, 2) ** .45)[..., None] * (1 + .22 * fbm(hi * 5 + off, 80, 3))[..., None]
        iron = smooth(.22, .65, fbm(hi * 7 + off + 5, 85, 3))[..., None]; c = tx.lerp(c, c * np.array([1.22, .98, .72]), iron * .5)
        for i, (cc, sz, th) in enumerate((((.60, .61, .55), 24, .46), ((.33, .34, .30), 17, .50), ((.52, .47, .24), 29, .58))): v = fbm(hi * sz + off + 9 * i, 95 + i, 3) + .12 * up + .25 * (g[..., 3] - .4); ro = smooth(th, th + .07, v) * .66; c = tx.lerp(c, lin(np.array(cc)) * (.45 + .6 * np.clip(g[..., 1], .3, 1.8))[..., None], ro[..., None])
        mossy = q[..., :3] * np.array([.86, .88, .80]) * (.62 + .75 * mz)[..., None]; dry = lin(np.array([.40, .37, .20])) * (.5 + mz)[..., None]; mossy = tx.lerp(mossy, dry, (.55 * smooth(.0, .5, fbm(hi * 12 + off, 98, 2)))[..., None]); c = tx.lerp(c, mossy, (moss * .96)[..., None]); c = c * (1 - .38 * smooth(-.10, .0, sc) * (1 - moss))[..., None]
        dirt = smooth(-.55, -.95, lo[..., 1] / (K['dims'][1] / 2) + .25 * mn); c = tx.lerp(c, lin(np.array([.27, .215, .165])) * (.6 + .5 * g[..., 0])[..., None], (dirt * (.6 if K['name'] == 'table' else .35))[..., None])
        C[y:y + h, x:x + w] = srgb(np.clip(c, 0, 1)); M[y:y + h, x:x + w] = q_ * .5 + .5; R[y:y + h, x:x + w] = np.clip(.88 - .05 * (g[..., 0] - 1) + .06 * moss, .7, 1); print(K['name'], f, w, h, 'moss %.2f' % moss.mean(), flush=True)
    # straw clay: yellow earth with chaff, grit and shrinkage cracks
    from textures import crackle
    m = CLAY; nz = lambda sc, sd, o=4: tx.noise((m, m), sc, sd, o); g1, g2, g3 = nz(90, 221, 5), nz(17, 222), nz(3, 223, 2); d, _ = crackle((m, m), 74, 224); cr = smooth(2.2, .3, d + (g2 - .5) * 3) * smooth(.45, .7, g1); d2, v2 = crackle((m, m), 15, 225); grit = smooth(3.0, 5.0, d2) * (v2 > .90)
    c = np.array([.500, .428, .328]) * (.62 + .36 * g1 + .22 * g2 + .16 * g3)[..., None]; c = tx.lerp(c, np.array([.50, .47, .42]) * (.75 + .5 * v2)[..., None], (grit * .55)[..., None]); H = g1 * 16 + g2 * 6 + g3 * 1.6 + grit * 4 - cr * 7; S = tx.Splat(m * 2, m * 2, -5., (True, True)); rng = np.random.default_rng(226); it = []
    for _ in range(760):
        q = rng.uniform(0, 2 * m, 2); t = rng.uniform(0, np.pi); L = rng.uniform(10, 52); it.append((np.array([q, q + (np.cos(t) * L, np.sin(t) * L)]), rng.uniform(2.2, 4.2), rng.uniform(-4, 2), 1.6, np.array([.63, .53, .36]) * rng.uniform(.62, 1.12), .35))
    S.fibres(it); sh, sc, sa = S.down(2); c = tx.lerp(c, sc / np.maximum(sa, .05)[..., None], np.clip(sa, 0, 1)[..., None] * .8) * (1 - .55 * cr)[..., None]; C[:m, :m] = np.clip(c, 0, 1); M[:m, :m] = tx.normal_from_height(H + np.maximum(sh, -2) * 1.2, False); R[:m, :m] = .96
    # soil and needles that gather at the foot of a set stone
    x0, y0, x1, y1 = SOIL; w, h = x1 - x0, y1 - y0; rng = np.random.default_rng(210); g1 = tx.noise((h, w), 26, 211, 5); g2 = tx.noise((h, w), 4, 212, 3); c = lin(np.array([.262, .222, .178])) * (.45 + .75 * g1 + .5 * g2)[..., None]; H = g1 * 12 + g2 * 3; S = tx.Splat(h * 2, w * 2, -5., (False, True)); it = []
    for _ in range(620):
        q = rng.uniform(0, 2 * w), rng.uniform(0, 2 * h); t = rng.uniform(0, np.pi); L = rng.uniform(50, 120); v = np.linspace(0, 1, 6); b = rng.normal(0, .12) * L; it.append((np.stack([q[0] + np.cos(t) * L * v - np.sin(t) * b * v * v, q[1] + np.sin(t) * L * v + np.cos(t) * b * v * v], 1), rng.uniform(2.2, 3.6), rng.uniform(-2, 4), 1.4, np.array(((.40, .29, .18), (.33, .24, .16), (.45, .37, .25), (.27, .21, .155))[rng.integers(0, 4)]) * rng.uniform(.75, 1.1), .4))
    S.fibres(it); sh, sc, sa = S.down(2); keep = np.clip(sa, 0, 1)[..., None] * .92; c = tx.lerp(srgb(np.clip(c, 0, 1)), sc / np.maximum(sa, .05)[..., None], keep); C[y0:y1, x0:x1] = c; M[y0:y1, x0:x1] = tx.normal_from_height(H + np.maximum(sh, -2) * 1.6); R[y0:y1, x0:x1] = .96
    tx.save('rock_color', C); tx.save('rock_normal', M); tx.save('rock_orm', tx.orm(R)[::2, ::2]); print('atlas rows used', layout.used)


if __name__ == '__main__': bake()

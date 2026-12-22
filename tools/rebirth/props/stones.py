"""Field stones. Each stone is one closed function r(direction): a convex polytope with soft shoulders, split
faces and weathered lumps. The game mesh samples it on a small cube grid; the texture atlas samples the same
function per texel (6 overlapping charts per stone, colour projected in 3D), so charts meet without seams or stretch.
`python stones.py` bakes the atlas to work/props/tex/rock_{color,normal,orm}.png."""
import math, sys
import numpy as np

PPM = 720                       # texels per metre at true scale
ATLAS = 2048
PAD = .05                       # overlap of a chart beyond its cube face, in units of the half face
# dims (w, h, d) metres, shoulder sharpness, number of cut planes, lump size, moss, seed
KINDS = [
    dict(name='block', dims=(.34, .22, .25), p=11, cuts=11, lump=.050, moss=.30, seed=11),
    dict(name='slab', dims=(.38, .13, .29), p=10, cuts=10, lump=.045, moss=.42, seed=12),
    dict(name='wedge', dims=(.33, .20, .26), p=12, cuts=12, lump=.045, moss=.22, seed=23),
    dict(name='cobble', dims=(.28, .19, .24), p=6, cuts=8, lump=.060, moss=.35, seed=14),
    dict(name='river', dims=(.26, .10, .21), p=5, cuts=5, lump=.045, moss=.10, seed=15),
    dict(name='chunk', dims=(.30, .25, .27), p=10, cuts=13, lump=.060, moss=.25, seed=26),
    dict(name='long', dims=(.44, .17, .22), p=9, cuts=11, lump=.050, moss=.36, seed=17),
    dict(name='small', dims=(.18, .13, .15), p=8, cuts=9, lump=.060, moss=.15, seed=18),
    dict(name='table', dims=(.90, .44, .78), p=9, cuts=0, lump=.030, moss=.55, seed=19, ppm=760),
]
AX = [(0, 2, 1), (0, 2, 1), (1, 0, 2), (1, 0, 2), (2, 0, 1), (2, 0, 1)]     # face -> (normal axis, u axis, v axis)
SG = [1, -1, 1, -1, 1, -1]
MOSS_CELL = 384                 # px, plain moss for cushions
SOIL = (724, 748, 1748, 1000)   # px, banked soil with pine needles; tiles along u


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


def planes(k):
    """Cut planes (n, d) of a kind in metric space."""
    K = KINDS[k]; rng = np.random.default_rng(K['seed']); h = np.array(K['dims']) / 2; N, D = [], []
    if K['name'] == 'table':        # low field stone: wide foot, worn flat top, a few old split faces
        N, D = [(0, 1, .02), (.03, -1, 0)], [h[1], h[1]]
        for i in range(9): a = i / 9 * 2 * np.pi + rng.normal(0, .14); t = rng.uniform(.10, .38); c, s = math.cos(a), math.sin(a); N.append((c, t, s)); D.append(math.hypot(h[0] * c, h[2] * s) * rng.uniform(.88, 1.0))
        for i in range(7): a = (i + .5) / 7 * 2 * np.pi + rng.normal(0, .2); t = rng.uniform(.9, 1.7); c, s = math.cos(a), math.sin(a); N.append((c, t, s)); D.append(math.hypot(h[0] * c, h[2] * s) * rng.uniform(.80, .90) + h[1] * t * .80)
    else:
        for a in range(3):
            for sg in (-1, 1): n = np.zeros(3); n[a] = sg; N.append(n + rng.normal(0, .13, 3)); D.append(h[a])
        for i in range(K['cuts']):
            v = rng.normal(0, 1, 3); v /= np.linalg.norm(v); n = np.sign(v) * np.maximum(np.abs(v), .25) / h; n /= np.linalg.norm(n); N.append(n); D.append((np.abs(n) * h).sum() * rng.uniform(.66, .86))
        if K['name'] == 'wedge': N.append((.55, 1, .1)); D.append(h[1] * .95)
    N = np.array(N, float); L = np.linalg.norm(N, axis=1); return N / L[:, None], np.array(D) / np.where(np.arange(len(L)) < (0 if K['name'] == 'table' else 6), 1, L)


_pl, _box = {}, {}


def radius(k, d, detail=False):
    """Distance from the centre along unit directions d (..., 3)."""
    if k not in _pl: _pl[k] = planes(k)
    N, D = _pl[k]; K = KINDS[k]; p = K['p']; acc = 0.
    for n, q in zip(N, D): acc = acc + np.maximum((d @ n.astype(np.float32)) / q, 1e-4) ** p
    r = acc ** (-1 / p); s = K['seed']; m = max(K['dims']); q = d * r[..., None] / m
    r = r * (1 + K['lump'] * 1.5 * fbm(q * 3.4 + s, s, 2)); 
    if K['name'] == 'table': r = r * (1 + .030 * np.clip(fbm(q * 7 + s, s + 5, 2), -1, .3) * smooth(.9, .4, d[..., 1]))
    if detail:                      # bedding lines, chips and pits: too fine for the mesh, baked as normals
        P = d * r[..., None]; h = .0055 * fbm(P * 24 + s, s + 9, 3) + .0022 * fbm(P * 90 + s, s + 13, 2); rng = np.random.default_rng(s + 100)
        for i in range(4 if m < .6 else 5):
            n = rng.normal(0, 1, 3) * (.5, 1.6, .5); n /= np.linalg.norm(n); o = rng.uniform(-.55, .55) * (np.abs(n) * np.array(K['dims'])).sum() / 2; t = P @ n.astype(np.float32) - o + .020 * fbm(P * 7 + i, s + 30 + i, 4); on = smooth(-.05, .5, fbm(P * 8 + 7 * i, s + 60 + i, 2))
            h = h - on * (.0060 * np.exp(-(t / .0024) ** 2) + .0030 * smooth(-.004, .004, t))
        r = r + h
    return r


def extent(k):
    if k not in _box:
        P = np.concatenate([(lambda d: d * radius(k, d)[..., None])(direction(k, f, *np.meshgrid(np.linspace(-1, 1, 40), np.linspace(-1, 1, 40)))).reshape(-1, 3) for f in range(6)]); lo, hi = P.min(0), P.max(0); _box[k] = ((lo + hi) / 2, np.array(KINDS[k]['dims']) / (hi - lo))
    return _box[k]


def direction(k, f, a, b):
    """Unit direction for cube face f, face coordinates a, b in -1..1 (equal-angle)."""
    q = np.empty(np.shape(a) + (3,), np.float32); n, u, v = AX[f]; q[..., n] = SG[f]; q[..., u] = np.tan(np.asarray(a) * np.pi / 4); q[..., v] = np.tan(np.asarray(b) * np.pi / 4)
    q = q * np.array(KINDS[k]['dims'], np.float32); return q / np.linalg.norm(q, axis=-1, keepdims=True)


def surface(k, f, a, b, detail=False): d = direction(k, f, a, b); c, s = extent(k); return ((d * radius(k, d, detail)[..., None] - c) * s).astype(np.float32)


def layout():
    """Shelf packing: {(kind, face): (x, y, w, h)} in px."""
    todo = []
    for k, K in enumerate(KINDS):
        for f in range(6):
            n, u, v = AX[f]; m = K.get('ppm', PPM) * (.12 if K['name'] == 'table' and f == 3 else 1.); e = 1 + PAD; todo.append((int(K['dims'][v] * m * e) + 4, int(K['dims'][u] * m * e) + 4, k, f))
    out = {}; shelves = [[0, MOSS_CELL, MOSS_CELL]]; top = MOSS_CELL        # [y, height, next x]
    for h, w, k, f in sorted(todo, reverse=True):
        fit = [q for q in shelves if q[1] >= h and q[2] + w <= ATLAS]
        if fit: q = min(fit, key=lambda q: q[1])
        else: q = [top, h, 0]; shelves.append(q); top += h
        out[k, f] = (q[2], q[0], w, h); q[2] += w
    layout.used = top; assert top <= ATLAS, top; return out


_lay = None


def rects():
    global _lay
    if _lay is None: _lay = layout()
    return _lay


# --- mesh -----------------------------------------------------------------------------------------------------------
def shell(k, n, skip=()):
    """Closed cube-grid mesh of kind k with n = (nx, ny, nz) cells: V, F, UV per corner, normals per corner."""
    V, Q, vid, F, U = [], [], {}, [], []; L = rects(); e = 1 + PAD
    for f in range(6):
        if f in skip: continue
        ax, u, v = AX[f]; A = np.linspace(-1, 1, n[u] + 1); B = np.linspace(-1, 1, n[v] + 1); x, y, w, h = L[k, f]
        for j in range(n[v]):
            for i in range(n[u]):
                q, t = [], []
                for a, b in ((A[i], B[j]), (A[i + 1], B[j]), (A[i + 1], B[j + 1]), (A[i], B[j + 1])):
                    key = [0, 0, 0]; key[ax] = SG[f] * 9999; key[u] = round(a * 9999); key[v] = round(b * 9999); key = tuple(key)
                    if key not in vid: vid[key] = len(V); V.append(None); Q.append((f, a, b))
                    q.append(vid[key]); t.append(((x + (a / e + 1) / 2 * w) / ATLAS, 1 - (y + (1 - (b / e + 1) / 2) * h) / ATLAS))
                flip = ((ax, u, v) in ((0, 2, 1), (1, 0, 2))) == (SG[f] > 0); F.append(q[::-1] if flip else q); U.append(t[::-1] if flip else t)
    ff = np.array([q[0] for q in Q]); a = np.array([q[1] for q in Q]); b = np.array([q[2] for q in Q]); V = np.zeros((len(Q), 3)); N = np.zeros((len(Q), 3)); eps = .05
    for f in range(6):
        m = ff == f
        if not m.any(): continue
        S = lambda da, db: surface(k, f, a[m] + da, b[m] + db).astype(float); V[m] = S(0, 0); c = np.cross(S(eps, 0) - S(-eps, 0), S(0, eps) - S(0, -eps)); c /= np.linalg.norm(c, axis=1)[:, None]; N[m] = c * np.sign((c * V[m]).sum(1))[:, None]
    return V, F, U, N


# --- bake -----------------------------------------------------------------------------------------------------------
def bake():
    import texlib as tx
    from scipy import ndimage as ndi
    lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
    n = 1024; TM = .90                                      # source sheets: 1024 px = .9 m
    A, B = (lin(tx.ph(s, 'diffuse', (n, n))) for s in ('worn_rock_natural_01', 'mossy_rock')); la = A.mean(-1); la /= la.mean(); lb = B.mean(-1); lb /= tx.blur(lb, 120)
    lich = np.clip((B[..., 1] - B[..., 2]) / np.maximum(B.mean(-1), 1e-3) * 1.25 - .15, 0, 1); ha = tx.ph('worn_rock_natural_01', 'displacement', (n, n), 'L'); hb = tx.ph('mossy_rock', 'displacement', (n, n), 'L'); ha = ha - tx.blur(ha, 60); hb = hb - tx.blur(hb, 60); ha /= ha.std(); hb /= hb.std()
    stack = np.stack([la, lb, lich, ha, hb], -1).astype(np.float32)
    def fuzz(P):          # moss seen from above: small stars bunched into cushions
        a = vnoise(P * 330, 301); b = vnoise(P * 610 + 5, 302); c = fbm(P * 95, 303, 2); return np.clip(.42 + .26 * a + .16 * b + .42 * c, 0, 1).astype(np.float32)
    def tri(P, N, off=0.):
        """Triplanar lookup in metres; blending by the normal hides every projection change."""
        w = np.abs(N) ** 5; w /= w.sum(-1, keepdims=True); out = 0.
        for ax, (i, j) in enumerate(((2, 1), (0, 2), (0, 1))):
            c = [((P[..., j] + off + .37 * ax) / TM * n) % n, ((P[..., i] + off * 1.7 + .21 * ax) / TM * n) % n]; out = out + np.stack([ndi.map_coordinates(stack[..., q], c, order=1, mode='wrap') for q in range(stack.shape[-1])], -1) * w[..., ax:ax + 1]
        return out
    C = np.full((ATLAS, ATLAS, 3), .4, np.float32); M = np.zeros_like(C); M[:] = (.5, .5, 1); R = np.full((ATLAS, ATLAS), .9, np.float32)
    unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
    mossc = lambda f, v: tx.lerp(lin(np.array([.150, .160, .075])), lin(np.array([.440, .430, .205])), np.clip(f, 0, 1)[..., None] ** 1.3) * (.70 + .6 * v)[..., None]
    for (k, f), (x, y, w, h) in rects().items():
        K = KINDS[k]; e = 1 + PAD; a, b = np.meshgrid(((np.arange(w) + .5) / w * 2 - 1) * e, (1 - (np.arange(h) + .5) / h * 2) * e); da, db = 2 * e / w, -2 * e / h      # rows run down, b runs up
        lo = surface(k, f, a, b); hi = surface(k, f, a, b, True)
        def nrm(S): Tu = np.gradient(S, axis=1) / da; Tv = np.gradient(S, axis=0) / db; c = np.cross(Tu, Tv); c = unit(c); return c * np.sign((c * S).sum(-1, keepdims=True)), Tu, Tv
        N0, Tu, Tv = nrm(lo); N1, *_ = nrm(hi); s = K['seed']; off = s * 1.37
        t = tri(hi, N1, off); la_, lb_, li, ha_, hb_ = np.moveaxis(t, -1, 0); m = max(K['dims'])
        # relief of the scanned rock on top of the sculpt
        up = np.clip(N1[..., 1], 0, 1); mn = fbm(hi * 11 + off, 70, 4); fz = fuzz(hi); cavity = np.clip(((hi - lo) * N0).sum(-1) / .004, -1.6, 1.2)
        moss = smooth(.50, .72, K['moss'] * .62 * smooth(.35, .95, up) + .55 * (mn * .5 + .5) + .10 * K['moss'] - .07 * cavity + (fz - .5) * .10) * smooth(.12, .5, up + (.35 if K['name'] == 'table' else .12) * smooth(0, -.8, lo[..., 1] / (K['dims'][1] / 2)))
        if K['name'] == 'table':          # worn bare on top; moss creeps over the shoulders at the back and the left, and up from the foot
            rim = np.hypot(lo[..., 0] / .42, lo[..., 2] / .36); back = smooth(-.55, .75, -(lo[..., 0] * .45 / .42 + lo[..., 2] * .9 / .36)); ys = lo[..., 1] / (K['dims'][1] / 2)
            moss = smooth(.48, .66, .55 * (mn * .5 + .5) + (.21 + .25 * back) * smooth(.62, .92, rim) * smooth(-.15, .55, ys) + .26 * smooth(-.35, -.8, ys) * (.4 + .6 * back) - .07 * cavity + (fz - .5) * .16)
        rel = (ha_ * .00055 + hb_ * .00035) * (1 - moss) + moss * (.0028 + .0034 * fz); gu = np.gradient(rel, axis=1) / da; gv = np.gradient(rel, axis=0) / db; lu = (Tu ** 2).sum(-1); lv = (Tv ** 2).sum(-1); N1 = unit(N1 - Tu * (gu / lu)[..., None] - Tv * (gv / lv)[..., None])
        # tangent space of the smooth stone, same derivative frame as the shader
        T_ = np.cross(Tv, N0); B_ = np.cross(N0, Tu); sg = np.sign((T_ * Tu).sum(-1, keepdims=True)); T_, B_ = T_ * sg, B_ * np.sign((B_ * Tv).sum(-1, keepdims=True)); sc = 1 / np.sqrt(np.maximum((T_ ** 2).sum(-1), (B_ ** 2).sum(-1)) + 1e-18)[..., None]; T_, B_ = T_ * sc, B_ * sc
        Q = np.stack([T_, B_, N0], -1).reshape(-1, 3, 3); q = np.linalg.solve(Q + np.eye(3) * 1e-6, N1.reshape(-1, 3, 1))[..., 0].reshape(h, w, 3); q[..., 2] = np.maximum(q[..., 2], .2); q = unit(q)
        # colour: weathered grey granite, quartz veins, iron stain, crustose lichen, moss on the shoulders
        big = fbm(hi * 5 + off, 80, 4); tone = lin(np.array([124, 119, 110]) / 255) * (1 + .10 * np.array([1, 0, -1]) * fbm(np.full((1, 1, 3), s * 7.3), 4, 1))
        c = tone * (np.clip(la_, 0, 2.2) ** 1.6 * .66 + np.clip(lb_, 0, 2.2) ** 1.25 * .34)[..., None] * (1 + .36 * big)[..., None] * (1 + .22 * np.clip(cavity, -1.5, .8))[..., None]
        och = smooth(.18, .62, fbm(hi * 7 + off + 5, 85, 3))[..., None]; c = tx.lerp(c, c * np.array([1.22, 1., .72]), och * .55)
        lz = smooth(.05, .42, fbm(hi * 13 + off, 90, 3) + .10 * up); c = tx.lerp(c, lin(np.array([.545, .555, .475])) * (.55 + .5 * lb_)[..., None], (np.clip(li, 0, 1) * lz * .70)[..., None])
        for i, (cc, sz, th) in enumerate((((.62, .62, .57), 26, .50), ((.36, .37, .33), 19, .52), ((.55, .43, .20), 31, .60))):      # rosettes
            v = fbm(hi * sz + off + 9 * i, 95 + i, 3) + .10 * up; ro = smooth(th, th + .05, v + (fz - .5) * .08) * .62; c = tx.lerp(c, lin(np.array(cc)) * (.7 + .4 * lb_)[..., None], ro[..., None])
        c = tx.lerp(c, mossc(.15 + .75 * fz, .5 + .5 * fbm(hi * 30 + off, 99, 2)), (moss * .94)[..., None])
        if K['name'] == 'table': foot = smooth(-.10, -.20, lo[..., 1] + .03 * mn); c = tx.lerp(c, lin(np.array([.27, .215, .165])) * (.6 + .5 * lb_)[..., None], (foot * .62)[..., None])
        C[y:y + h, x:x + w] = srgb(np.clip(c, 0, 1)); M[y:y + h, x:x + w] = q * .5 + .5; R[y:y + h, x:x + w] = np.clip(.86 + .06 * lb_ - .05 * la_ + .08 * moss, .7, 1)
    # moss cushion cell
    m = MOSS_CELL; g = np.stack(np.meshgrid(np.arange(m) / PPM, np.arange(m) / PPM), -1); g = np.concatenate([g, g[..., :1] * 0], -1); fz = fuzz(g); big = fbm(g * 16, 200, 3)
    C[:m, :m] = srgb(np.clip(mossc(.1 + .8 * fz, .5 + .7 * big), 0, 1)); H = (fz * .0035 + big * .006) * PPM; M[:m, :m] = tx.normal_from_height(H, False); R[:m, :m] = .97
    # soil and needles that gather at the foot of a set stone
    x0, y0, x1, y1 = SOIL; w, h = x1 - x0, y1 - y0; rng = np.random.default_rng(210); g1 = tx.noise((h, w), 26, 211, 5); g2 = tx.noise((h, w), 4, 212, 3); c = lin(np.array([.262, .222, .178])) * (.45 + .75 * g1 + .5 * g2)[..., None]; H = g1 * 12 + g2 * 3; S = tx.Splat(h * 2, w * 2, -5., (False, True)); it = []
    for _ in range(620):
        q = rng.uniform(0, 2 * w), rng.uniform(0, 2 * h); t = rng.uniform(0, np.pi); L = rng.uniform(50, 120); v = np.linspace(0, 1, 6); b = rng.normal(0, .12) * L; it.append((np.stack([q[0] + np.cos(t) * L * v - np.sin(t) * b * v * v, q[1] + np.sin(t) * L * v + np.cos(t) * b * v * v], 1), rng.uniform(2.2, 3.6), rng.uniform(-2, 4), 1.4, np.array(((.40, .29, .18), (.33, .24, .16), (.45, .37, .25), (.27, .21, .155))[rng.integers(0, 4)]) * rng.uniform(.75, 1.1), .4))
    S.fibres(it); sh, sc, sa = S.down(2); keep = np.clip(sa, 0, 1)[..., None] * .92; c = tx.lerp(srgb(np.clip(c, 0, 1)), sc / np.maximum(sa, .05)[..., None], keep); C[y0:y1, x0:x1] = c; M[y0:y1, x0:x1] = tx.normal_from_height(H + np.maximum(sh, -2) * 1.6); R[y0:y1, x0:x1] = .96
    tx.save('rock_color', C); tx.save('rock_normal', M); tx.save('rock_orm', tx.orm(R)[::2, ::2]); print('atlas rows used', layout.used)


if __name__ == '__main__': bake()

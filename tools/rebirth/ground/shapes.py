"""Boulder and slab masses on distance grids: the game's collision hull cut by a few large planes, joints and chips."""
from grid import *
OUT_LIMIT = .068                                # how far the stone may stand out of the collision hull


def dome(g, limit=OUT_LIMIT):
    """distance grid of the slightly grown hull: the outer limit of every stone"""
    f = g.full(-9.)
    for n, d in zip(HN, HD): f = np.maximum(f, g.plane(n, d + limit))
    return f


def chip(g, f, rng, count, size=(.10, .26), lift=(.010, .035), zmin=-.02):
    """flake scars: shallow bowls struck off the edges, running out smoothly into the old surface"""
    G = g.grad(f, 1.5); done = 0; i, P = g.band(f, g.h * .9); P = P[P[:, 2] > zmin]; e = g.sample(ndi.gaussian_filter(f, .05 / g.h), P); pr = np.clip(e - np.percentile(e, 82), 0, None); pr = pr / pr.sum()
    for c in P[rng.choice(len(P), count * 3, p=pr)]:
        if done == count: break
        r = rng.uniform(*size); up = rng.uniform(*lift) * r / .18; a = np.maximum(((c - r * 1.1 - g.lo) / g.h).astype(int), 0); z = np.minimum(((c + r * 1.1 - g.lo) / g.h).astype(int) + 2, g.shape); s = tuple(slice(p, q) for p, q in zip(a, z)); n = np.array([g.sample(q, c[None])[0] for q in G]); n = n / np.linalg.norm(n) + rng.normal(0, .22, 3); n /= np.linalg.norm(n); t = np.cross(n, rng.normal(0, 1, 3)); t /= np.linalg.norm(t)
        X, Y, Z = g.X[s[0]] - c[0], g.Y[:, s[1]] - c[1], g.Z[:, :, s[2]] - c[2]; q = X * t[0] + Y * t[1] + Z * t[2]; w = X * n[0] + Y * n[1] + Z * n[2]; rho2 = X * X + Y * Y + Z * Z - w * w + .9 * q * q; d = w + up - up * 2.2 * (rho2 / (r * r)) ** 1.6; edge = np.minimum(-f[s], d)[rho2 + w * w > (r * .97) ** 2]
        if len(edge) and edge.max() > .010: continue      # would leave a box in a flat face
        f[s] = np.maximum(f[s], d * .9); done += 1
    return f


def joint(g, f, n, d, width, depth, step=0., wob=None, live=None):
    """weathered crack along the plane n.p = d: V section, half `width` at the surface, `depth` deep; one side is set back by `step`; the crack closes where `live` is 0"""
    q = g.plane(n, d) + (0 if wob is None else wob); f = f + step * smooth(q, -.01, .02); cut = width * np.clip((f + depth) / depth, 0, 1.6) ** .7 - np.abs(q)
    if live is not None: cut = cut * live - (1 - live) * .03
    return smax(f, cut, .012)


# azimuth, elevation, cut below the hull corner (m). Large faces first; a small filler set follows.
BOULDER = [
    dict(name='wedge', tilt=(1.36, 10, 14), planes=[(8, 38, .125), (178, 12, .06), (95, 22, .10), (268, 28, .11), (320, 8, .10), (60, 4, .10), (222, -6, .09), (140, 40, .07)], fill=5, k=.030, joints=[((-150, 24), .42, .020, .06, .022)]),
    dict(name='split slab', tilt=(1.35, 205, 7), planes=[(35, 20, .11), (118, 14, .12), (205, 24, .10), (300, 16, .12), (345, 34, .09), (72, -8, .10), (165, 6, .08), (250, -5, .10)], fill=4, k=.022, joints=[((25, 82), 1.02, .024, .09, .022)]),
    dict(name='two lobes', tilt=(1.44, 150, 16), planes=[(150, 34, .11), (330, 30, .10), (62, 10, .11), (243, 8, .11), (15, 14, .10), (195, 16, .09), (105, -5, .10), (285, 0, .09)], fill=5, k=.050, joints=[], groove=((38, 0), -.10, 1.15, .17)),
    dict(name='ridge', tilt=(1.52, 90, 3), planes=[(82, 47, .115), (262, 44, .115), (350, 20, .10), (185, 14, .10), (45, 6, .11), (135, 2, .10), (225, 8, .10), (310, -4, .10)], fill=4, k=.018, joints=[((168, 4), .10, .018, .055, -.020)]),
    dict(name='steps', tilt=(1.40, 330, 6), planes=[(0, 12, .10), (55, 24, .10), (100, 10, .11), (172, 36, .07), (230, 12, .10), (280, 20, .11), (320, -6, .10)], fill=4, k=.020, joints=[((10, 80), .66, .018, .055, .012)], ledge=[((300, 6), .46, .92, 5), ((345, 4), .66, .55, -4)]),
    dict(name='block', tilt=(1.29, 20, 5), planes=[(22, 6, .11), (112, 8, .11), (202, 10, .11), (292, 4, .11), (22, 46, .05), (202, 50, .06), (112, 48, .08), (292, 44, .04)], fill=2, k=.026, joints=[((112, 6), -.18, .021, .065, .020), ((15, 84), .74, .017, .05, -.014)]),
    dict(name='corestone', tilt=(1.47, 0, 0), planes=[(30, 25, .08), (150, 20, .09), (270, 22, .08), (210, -14, .13), (330, -12, .12), (90, -10, .12)], fill=3, k=.130, joints=[((250, 30), .35, .017, .05, .014)]),
]


def boulder(i, h=.0125):
    s = BOULDER[i]; rng = np.random.default_rng(400 + i); g = Grid((-1.32, -1.10, -.42), (1.24, 1.16, 1.64), h); lim = dome(g); f = lim.copy(); lo = [g.noise(.55, 10 * i + k, .016) for k in range(3)]; md = g.fbm(.20, 10 * i + 5, 3, .55) * np.float32(.0075)
    kf = np.float32(s['k']) * np.clip(1 + .55 * g.noise(.30, 10 * i + 7), .30, 2.2)
    z0, az, dip = s['tilt']; pl = [(direction(az, 90 - dip), None, z0)] + [(direction(a, e), c, None) for a, e, c in s['planes']] + [(direction(rng.uniform(0, 360), rng.uniform(-8, 55)), rng.uniform(.035, .075), None) for _ in range(s['fill'])]
    for j, (n, c, z) in enumerate(pl):
        d = hull_support(n) - c if z is None else n @ np.array([-.20, .0, z]); f = smax(f, g.plane(n, d) + lo[j % 3], kf)
    for (az, el), d, z0, dip in s.get('ledge', []):          # a step: everything outside d and above z0 is gone
        n = direction(az, el); t = direction(az + 180, 90 - dip); f = smax(f, np.minimum(g.plane(n, d) + lo[0] * 1.6, g.plane(t, t[2] * z0) + lo[1]), .012)
    if 'groove' in s:                                        # saddle between two lobes
        (az, el), d, z0, w = s['groove']; q = g.plane(direction(az, el), d) + 2.4 * lo[2]; f = smax(f, (g.Z - z0) * .62 - np.abs(q) * .78 + 1.2 * lo[1], .07)
    f = f + md; f = chip(g, f, rng, 16 if s['k'] < .1 else 7)
    for q, ((az, el), d, w, dep, st) in enumerate(s['joints']): v = g.noise(.55, 480 + 10 * i + q); f = joint(g, f, direction(az, el), d, w * np.clip(.95 + .5 * g.noise(.21, 490 + 10 * i + q), .3, 1.5), dep, st, 2.1 * lo[1] + 1.5 * md, smooth(v, *np.quantile(v, (.16, .34))))
    f = np.maximum(f, lim); return g, f


# schist slabs. dip: azimuth, angle, inset of the long sloping face; planes: fracture faces as in BOULDER; T: bed boundaries along the dip axis (two or three thick beds dominate);
# bed: how far each bed weathers back; j1, j2: joint sets (azimuth, spacing, offset); broken: share of blocks that lost their front
SLAB = [
    dict(dip=(28, 31, .075), planes=[(208, 33, .055), (214, 4, .050), (262, 10, .060), (156, 18, .070), (112, 3, .060), (308, 4, .065), (345, -4, .06), (66, -4, .06), (300, 42, .085), (115, 40, .08)], T=[-.60, -.02, .36, .42, .82, .89, 1.12, 1.18, 2.], bed=[.0, .02, .03, .0, .045, .01, .02, .0], j1=(118, .70, .30), j2=(28, .95, -.10), broken=.34, seed=905),
    dict(dip=(205, 24, .070), planes=[(25, 42, .055), (38, 8, .045), (352, 4, .070), (78, 20, .075), (296, 10, .055), (128, 0, .055), (165, -5, .06), (240, -4, .05), (285, 38, .09)], T=[-.60, .10, .16, .55, .92, .98, 1.10, 2.], bed=[.02, .05, .0, .03, .05, .01, .0], j1=(295, .78, .05), j2=(205, .85, .25), broken=.40, seed=908),
    dict(dip=(118, 34, .080), planes=[(298, 30, .060), (290, 2, .055), (246, 14, .060), (342, 20, .070), (22, 2, .050), (204, 0, .065), (100, -6, .06), (150, -4, .05), (30, 40, .08), (208, 44, .08)], T=[-.60, -.22, -.15, .30, .36, .74, 1.06, 1.13, 2.], bed=[.0, .04, .0, .05, .015, .0, .04, .0], j1=(28, .85, .12), j2=(118, 1.05, .35), broken=.36, seed=911),
]


def redist(f, h):
    s = f < 0; d = (ndi.distance_transform_edt(~s) - ndi.distance_transform_edt(s) - np.where(s, -.5, .5)) * h; return np.clip(f, d - h, d + h).astype(np.float32)


def slab(i, h=.0125):
    """tilted schist: one long dip face, one broken scarp; every block (bed x joint cell) sits a little differently"""
    s = SLAB[i]; rng = np.random.default_rng(s['seed']); g = Grid((-1.34, -1.12, -.42), (1.26, 1.18, 1.64), h); f = dome(g, 0) - np.clip(.010 + g.noise(.75, 60 + i, .026), -.04, .066); lo = [g.noise(.70, 64 + 10 * i + k, .0085) for k in range(3)]
    az, dp, c = s['dip']; dip = direction(az, 90 - dp); f = smax(f, g.plane(dip, hull_support(dip) - c) + lo[0] * .7, .010)
    for k, (a, e, c) in enumerate(s['planes']): n = direction(a, e); f = smax(f, g.plane(n, hull_support(n) - c) + lo[k % 3], .014)
    b = g.plane(dip, 0) + g.noise(.9, 80 + i, .014) + g.fbm(.16, 83 + i, 2) * .0035; T = np.array(s['T'])

    def joints(az, sp, off, seed): n = direction(az, 0) + 0.; n -= dip * (n @ dip); n /= np.linalg.norm(n); return (g.plane(n, off) + g.noise(.7, seed, .022) + g.noise(.2, seed + 1, .006)) / sp, sp
    (q1, s1), (q2, s2) = joints(*s['j1'], 86 + i), joints(*s['j2'], 96 + i); ib = np.clip(np.searchsorted(T, b.ravel()).reshape(b.shape) - 1, 0, len(T) - 2); r = rng.random((len(T), 2)); q1, q2 = q1 + r[ib, 0] * .8, q2 + r[ib, 1] * .8; i1, i2 = np.floor(q1).astype(int), np.floor(q2).astype(int); q1, q2 = q1 - i1, q2 - i2
    I = (ib, (i1 + 8) % 16, (i2 + 8) % 16); N = (len(T), 16, 16); back = np.where(rng.random(N) < s['broken'], rng.uniform(.045, .125, N), 0)[I] + np.array(s['bed'])[ib] - .012; t = rng.normal(0, .035, (*N, 2))[I]; back = back + t[..., 0] * (q1 - .5) * s1 + t[..., 1] * (q2 - .5) * s2; del t
    G = g.grad(f, 1.5); n = np.sqrt(sum(x * x for x in G)) + 1e-6; side = 1 - smooth(np.abs(sum(x * u for x, u in zip(G, dip)) / n), .55, .85); lam = g.noise(.35, 140 + i, .6) + .9 * np.sin(b * 2 * np.pi / .083 + 2.2 * np.sin(b * 2 * np.pi / .31)); f = redist(f + np.maximum(back, -.02) + .0075 * smooth(lam, .1, .9) * side, h)      # thin plates weather back unevenly on the broken sides

    def slit(f, q, width, depth, live): return smax(f, (width * np.clip((f + depth) / depth, 0, 1.6) ** .7 - q) * live - (1 - live) * .03, .010)
    db = np.abs(b - T[np.abs(b.ravel()[:, None] - T[None]).argmin(1)].reshape(b.shape)); f = slit(f, db, .018, .075, smooth(g.noise(.5, 120 + i), -.7, .5)); live = smooth(g.noise(.6, 130 + i), -.2, .7); f = slit(f, np.minimum(q1, 1 - q1) * s1, .013, .055, live); f = slit(f, np.minimum(q2, 1 - q2) * s2, .011, .050, live)
    core = ndi.distance_transform_edt(f < 0) * h > .030; f = np.maximum(f, (ndi.distance_transform_edt(~core) * h - .034).astype(np.float32))      # no loose blades
    f = ndi.gaussian_filter(redist(f, h), .62) + g.fbm(.13, 90 + i, 3, .6) * np.float32(.0032); f = chip(g, f, rng, 12, (.10, .28), (.010, .036)); return g, np.maximum(f, dome(g, .070)).astype(np.float32), dip


def report(P, V):
    """how far the visible stone stands out of the hull, and how deep the hull surface lies outside the stone"""
    from scipy.spatial import cKDTree
    top = P[P[:, 2] > .075]; o = hull_distance(top); rng = np.random.default_rng(0); S = []
    from scipy.spatial import ConvexHull
    H = ConvexHull(HV); T = HV[H.simplices]; A = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); k = rng.choice(len(T), 9000, p=A / A.sum()); r = rng.random((9000, 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; S = T[k, 0] + (T[k, 1] - T[k, 0]) * r[:, :1] + (T[k, 2] - T[k, 0]) * r[:, 1:]; S = S[S[:, 2] > .02]
    ins = cKDTree(V).query(S)[0]; ins[hull_nearest_sign(S, V)] = 0; return 'out max %.3f  gap median %.3f p95 %.3f max %.3f' % (o.max(), np.median(ins), np.percentile(ins, 95), ins.max())


def hull_nearest_sign(S, V):
    """hull samples that lie inside the stone count as no gap"""
    from scipy.spatial import cKDTree
    _, i = cKDTree(V).query(S); c = np.array([-.1, 0, .45]); return np.linalg.norm(V[i] - c, axis=1) > np.linalg.norm(S - c, axis=1)

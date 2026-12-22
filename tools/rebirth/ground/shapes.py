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
    G = g.grad(f, 1.5); i, P = g.band(f, g.h * .9); P = P[P[:, 2] > zmin]; e = g.sample(ndi.gaussian_filter(f, .05 / g.h), P); pr = np.clip(e - np.percentile(e, 82), 0, None); pr = pr / pr.sum()
    for c in P[rng.choice(len(P), count, p=pr)]:
        r = rng.uniform(*size); up = rng.uniform(*lift) * r / .18; a = np.maximum(((c - r * 1.1 - g.lo) / g.h).astype(int), 0); z = np.minimum(((c + r * 1.1 - g.lo) / g.h).astype(int) + 2, g.shape); s = tuple(slice(p, q) for p, q in zip(a, z)); n = np.array([g.sample(q, c[None])[0] for q in G]); n = n / np.linalg.norm(n) + rng.normal(0, .22, 3); n /= np.linalg.norm(n); t = np.cross(n, rng.normal(0, 1, 3)); t /= np.linalg.norm(t)
        X, Y, Z = g.X[s[0]] - c[0], g.Y[:, s[1]] - c[1], g.Z[:, :, s[2]] - c[2]; q = X * t[0] + Y * t[1] + Z * t[2]; w = X * n[0] + Y * n[1] + Z * n[2]; rho2 = X * X + Y * Y + Z * Z - w * w + .9 * q * q; d = w + up - up * 2.2 * (rho2 / (r * r)) ** 1.6; f[s] = np.maximum(f[s], d * .9)
    return f


def joint(g, f, n, d, width, depth, step=0., wob=None, seg=None):
    """weathered crack along the plane n.p = d: V section, half `width` at the surface, `depth` deep; one side is set back by `step`"""
    q = g.plane(n, d) + (0 if wob is None else wob); f = f + step * smooth(q, -.01, .02); cut = width * np.clip((f + depth) / depth, 0, 1.6) ** .7 - np.abs(q)
    if seg is not None: cut = np.minimum(cut, seg)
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
    for (az, el), d, w, dep, st in s['joints']: f = joint(g, f, direction(az, el), d, w, dep, st, 1.5 * lo[1] + .6 * md)
    f = np.maximum(f, lim); return g, f


# bed boundaries along the dip axis, step back of every plate, dip azimuth and angle, joint azimuth
SLAB = [
    dict(T=[-.42, .09, .30, .58, .74, 1.00, 1.31], back=[.02, .055, -.030, .065, .000, .030], dip=(25, 8), joint=18),
    dict(T=[-.42, .16, .27, .46, .79, .92, 1.08, 1.35], back=[-.010, .070, .015, -.020, .060, .000, .035], dip=(200, 11), joint=64),
    dict(T=[-.42, .20, .40, .52, .84, 1.03, 1.28], back=[.040, -.020, .070, -.005, .045, -.010], dip=(115, 6), joint=100),
]


def slab(i, h=.0125):
    """bedded schist: thick and thin plates that share the same joints, each broken back by its own amount"""
    s = SLAB[i]; rng = np.random.default_rng([511, 542, 577][i]); g = Grid((-1.34, -1.12, -.42), (1.26, 1.18, 1.64), h); lim = dome(g, .072); dip = direction(s['dip'][0], 90 - s['dip'][1]); bed = g.plane(dip, 0) + g.noise(.8, 60 + i, .012) + g.fbm(.16, 63 + i, 2) * .003; f = g.full(9.); T = s['T']; n_ = len(T) - 1
    az = [s['joint'] + 90 * k + rng.normal(0, 6) for k in range(4)] + [s['joint'] + a + rng.normal(0, 9) for a in (38, 142, 221, 318)]; cut = [rng.uniform(.0, .045) for _ in range(4)] + [rng.uniform(.03, .085) for _ in range(4)]; gap = .013 * smooth(g.noise(.35, 66 + i), -.5, .9) - .004
    for j in range(n_):
        a, b = T[j], T[j + 1]; z = (max(a, -.04) + b) / 2; off = np.array([dip[0], dip[1]]) * 0; plate = np.maximum(bed - b, a - bed + (gap if j else 0)); wv = [g.noise(.45, 700 + 31 * j + 200 * i + q, .016) for q in range(3)]; el = rng.normal(0, 5, 8)
        for k in range(8):
            if k >= 4 and rng.random() < .30: continue
            n = direction(az[k], el[k]); u = n[:2] / np.linalg.norm(n[:2]); r = ring_support(u, z) - cut[k] - s['back'][j] + rng.normal(0, .016); plate = smax(plate, g.plane(n, n @ np.array([*(u * r), z])) + wv[k % 3], .016)
        f = np.minimum(f, plate)
    f = f + g.fbm(.13, 90 + i, 3, .6) * np.float32(.0040); f = chip(g, f, rng, 9, (.08, .20), (.008, .030)); f = np.maximum(f, lim)
    q = direction(s['joint'] + 8, 3); f = joint(g, f, q, [.18, -.28, .05][i], .018, .055, .016, g.noise(.4, 95 + i, .018)); return g, f, dip


def ring_support(u, z):
    """support of the hull section at height z in the horizontal direction u"""
    y = [r[0] for r in HULL]; c = [np.interp(z, y, [r[k] for r in HULL]) for k in (1, 2, 3, 4)]; a = np.arange(8) * math.pi / 4; return ((c[0] + c[2] * np.cos(a)) * u[0] - (c[1] + c[3] * np.sin(a)) * u[1]).max()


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

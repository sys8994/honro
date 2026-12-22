"""Planks, posts, logs, firewood, crate, basket, sack, deadfall."""
from kit import *


def g_plank(v, lod):
    rng = np.random.default_rng(100 + v); col = (0, 1, 0, 1)[v]; w = (.275, .262, .28, .268)[v]
    if lod: return plank(2.78, w, .056, rng, n=2, column=col, low=True, rough=.6)
    g = plank(2.79, w, .056, rng, n=8, column=col, rough=(1.3, 1.6, 1.2, 2.0)[v], bevel=.011, warp=(.004, .008, .003, .010)[v], wane=(.006, .012, .005, .010)[v], tint=(1, 1, .94, .96)[v])
    def worn(p):   # hollow tread in the middle, gnawed corner on two of them
        q = p.copy(); top = q[:, 1] > .015; q[:, 1] -= top * .007 * np.exp(-(q[:, 0] / .55) ** 2)
        if v in (1, 3): c = (q[:, 0] > 1.25) & (q[:, 2] * (1 if v == 1 else -1) > .05); q[c, 0] -= .09; q[c, 2] *= .82
        return q
    return g.deform(worn)


def g_bridge_post(lod):
    rng = np.random.default_rng(7); y = np.array([0, .12, .34, .55, .70, .745, .80, .845, .90, .97, 1.]) if not lod else np.array([0, .72, .82, 1.])
    r = np.array([.083, .078, .073, .071, .070, .060, .057, .061, .071, .070, .060]) if not lod else np.array([.08, .071, .06, .062]); P = np.stack([.012 * np.sin(y * 3), y, .010 * np.cos(y * 2.2) - .01], 1)
    seg = 10 if not lod else 6; g = pole(P, r, seg, rng, column=0, end=0, rough=.09 if not lod else 0, capfan=(0, .012))
    k = 2 if not lod else 1
    for i in range(k):
        a = np.linspace(0, 2 * np.pi, (13 if not lod else 7)); c = A(.012 * np.sin(2.4), .775 + i * .038, -.013); q = np.stack([np.cos(a) * .069, .006 * np.sin(a + i) + 0 * a, np.sin(a) * .069], 1) + c
        g.merge(rope(q, .017, 4 if not lod else 3, rng, ends=False, twist=False))
    return g


def g_cut_log(lod):
    """Authored at true scale, then divided by the placement axes (.45, .45, .92)."""
    rng = np.random.default_rng(11); n, s = (15, 26) if not lod else (4, 10); z = np.linspace(-.612, .628, n); t = np.linspace(0, 1, n)
    P = np.stack([.010 * np.sin(t * 4 + 1), .094 + .004 * np.cos(t * 5), z], 1); R = .0925 * (1.03 - .10 * t) * (1 + (rng.normal(0, .018, n) if not lod else 0)); R[0] *= 1.02
    g = log(P, R, s, rng, wraps=1, end=(1, 0), rough=.09 if not lod else .0, density=1.5, capfan=(0, 0))
    if not lod:
        for zz, a, l in ((-.18, .85, .006), (.31, 2.35, .012)):   # sawn-off branch collars
            d = A(math.cos(a), math.sin(a), .25); c = A(.008, .094, zz); q = np.array([c + d * .075, c + d * .092, c + d * (.092 + l)]); g.merge(log(q, [.034, .026, .021], 8, rng, end=1, rough=.05))
    g.v = [v / (.45, .45, .92) for v in g.v]; return g


def split(L, r, a0, a1, rng, n, segs):
    """Split billet: a pie slice with bark on the arc and two riven faces."""
    a = np.linspace(a0, a1, segs + 1); z = np.linspace(-L / 2, L / 2, n + 1); ph = rng.uniform(0, 50); V, F, U, M = [], [], [], []; k = segs + 2
    for i, zz in enumerate(z):
        w = 1 + .07 * fbm(np.stack([np.cos(a) * 2, np.sin(a) * 2, np.full(len(a), zz * 5 + ph)], 1)); V.append(np.vstack([[r * .05 * rng.normal(), r * .05 * rng.normal(), zz + rng.normal(0, .003)], np.stack([np.cos(a) * r * w, np.sin(a) * r * w, np.full(len(a), zz)], 1)]))
    V = np.vstack(V); S = 1 / BARK_M; v0, u0 = rng.uniform(0, 1, 2); wid = min(r * 1.0, .155) ; ua, ub = BARK_SPLIT[0] + .004 + rng.uniform(0, .158 - wid, 2) if wid < .158 else (BARK_SPLIT[0] + .004,) * 2; g = Geo(); f1, u1, f2, u2 = [], [], [], []
    for i in range(n):
        b = lambda q, m: (q * k + m); va, vb = v0 + z[i] * S, v0 + z[i + 1] * S
        f1 += [(b(i, 0), b(i, 1), b(i + 1, 1), b(i + 1, 0)), (b(i, k - 1), b(i, 0), b(i + 1, 0), b(i + 1, k - 1))]; u1 += [[(ua, va), (ua + wid, va), (ua + wid, vb), (ua, vb)], [(ub + wid, va), (ub, va), (ub, vb), (ub + wid, vb)]]
        for j in range(segs):
            q = lambda m: (.1 + .8 * u0 * .4 + (a[m] - a0) * r / .75) * BARK_W; f2.append((b(i, j + 1), b(i, j + 2), b(i + 1, j + 2), b(i + 1, j + 1))); u2.append([(q(j), va), (q(j + 1), va), (q(j + 1), vb), (q(j), vb)])
    c = int(rng.integers(0, 2)); y0 = 1 - (c + 1) * .5; E = lambda p: (BARK_END[0] + BARK_END[1] * (.5 + p[0] / r * .47), y0 + .5 * (.5 + p[1] / r * .47)); f3, u3 = [], []
    for i, fl in ((0, 1), (n, 0)):
        for j in range(segs): t = (i * k, i * k + j + 1, i * k + j + 2); t = t[::-1] if fl else t; f3.append(t); u3.append([E(V[q]) for q in t])
    g.add(V, f2 + f3, u2 + u3, 'RB_bark_pine'); g.f += [tuple(f) for f in f1]; g.uv += u1; g.m += ['RB_bark_pine'] * len(f1); g.nor += [None] * len(f1)
    g.c[0] = np.ones((len(V), 3)); return orient(g)


_fw = {}


def g_firewood(lod):
    """Rounds and split billets dropped between two stakes, then the settled poses are reused for both LODs."""
    spec = np.random.default_rng(5); items = []
    for i in range(26):
        r = spec.uniform(.082, .118) * (1.06 if i < 5 else 1); kind = 'round' if i in (1, 5, 9, 13, 18, 24) else 'split'; w = spec.choice((95, 115, 170, 80)); items.append((kind, r * (.88 if kind == 'round' else 1.28 if w < 120 else 1.08), w, spec.uniform(1.02, 1.17), int(spec.integers(1, 1 << 30)), spec.uniform(.86, 1.)))
    def make(it, fine):
        kind, r, w, L, seed, _ = it; rng = np.random.default_rng(seed)
        if kind == 'round':
            n, s = (7, 16) if fine else (1, 7); zz = np.linspace(-L / 2, L / 2, n + 1); return log(np.stack([.012 * np.sin(zz * 4 + seed % 7), .010 * np.cos(zz * 3 + seed % 5), zz], 1), r * (1 + .08 * zz), s, rng, end=int(seed % 2), rough=.10 if fine else 0, density=1.2)
        a0 = math.radians(-w / 2); g = split(L, r, a0, -a0, rng, 6 if fine else 1, 6 if fine else 2); g.move((-r * (.62 if w < 120 else .42), 0, 0)); return g
    if not _fw:
        parts = [make(it, True) for it in items]; poses = []; c = np.random.default_rng(8)
        for i in range(len(items)): row, k = divmod(i, 5) if i < 20 else (4 + (i - 20) // 3, (i - 20) % 3); poses.append((rot((0, 1, 0), c.normal(0, 1.5)) @ rot((0, 0, 1), c.uniform(0, 360)), A((k - 2) * .205 + (.1 if row % 2 else 0) - .03 if row < 3 else (k - (2 if row == 3 else 1)) * .15 * (1 if row < 6 else .8), .14 + row * .27, c.uniform(-.03, .03))))
        _fw['p'] = settle(parts, poses, frames=150, walls=(.545, .66)); materials()
    g = Geo(); rng = np.random.default_rng(3)
    for it, (R, t) in zip(items, _fw['p']): g.merge(make(it, not lod), R, t, 1., it[5])
    lo, hi = g.bbox(); g.move((0, -max(lo[1], 0), 0))
    if not lod:   # bark crumbs and splinters fallen at the foot
        for i in range(14): g.merge(split(rng.uniform(.05, .12), .022, -.6, .6, rng, 1, 1), rot((0, 1, 0), rng.uniform(0, 180)) @ rot((0, 0, 1), 90), (rng.choice((-1, 1)) * rng.uniform(.34, .52), .012, rng.uniform(-.6, .6)))
    return g


def g_deadfall(lod):
    """A dead pine that lost its crown: bark gone from the thin end, broken stubs, torn root end.
    True scale first; the placement axes are (.26, .26, .72)."""
    rng = np.random.default_rng(31); K = A(.26, .26, .752); f = not lod; g = Geo()
    ctrl = [(-.13, .055, 1.29), (-.105, .070, 1.05), (-.030, .060, .78), (-.045, .088, .50), (.030, .075, .20), (.010, .100, -.12), (.062, .092, -.45), (.030, .105, -.80), (.055, .100, -1.22)]; n = 30 if f else 8; P = spline(ctrl, n); z = P[:, 2]; t = (1.29 - z) / 2.51
    R = .030 + .070 * t ** .85; knots = [(.62, .012), (-.10, .016), (-.62, .014), (.18, .010)]; R = R * (1 + (rng.normal(0, .030, n) if f else 0)); R += sum(h * np.exp(-((z - q) / .045) ** 2) for q, h in knots) if f else 0
    k = int(np.argmin(np.abs(z - .30))); s = 14 if f else 6
    bark = log(P[k - 1:], R[k - 1:] * 1.05, s, rng, end=1, rough=.17 if f else .05, density=1.3, capfan=(0., .015)); V = bark.v[0]
    if f: V[:s, 2] += .05 + .13 * vnoise(np.stack([np.arange(s) * .9, np.zeros(s), np.zeros(s)], 1), 5) * np.where(np.arange(s) % 2, 1, .45)          # ragged edge where the bark has let go
    g.merge(bark); g.merge(pole(P[:k + 3], R[:k + 3] * .97, 11 if f else 5, rng, column=0, end=0, rough=.13 if f else 0, scale=1.4, capfan=(.02, 0)))
    def limb(at, d, L, r, bend, fork=None, mat='bare', nn=8):
        d = unit(d); at = A(*at); q = spline([at, at + d * L * .35 + A(*bend) * .6, at + d * L * .7 + A(*bend), at + d * L + A(*bend) * .7], nn if f else 3); w = np.linspace(r, r * .38, len(q)); w[0] *= 1.35
        g.merge(pole(q, w, 7 if f else 4, rng, column=1, end=0, rough=.12 if f else 0, scale=1.8, capfan=(0, .012)) if mat == 'bare' else log(q, w, 7 if f else 4, rng, end=0, rough=.12, density=1.6))
        if fork and f:
            for i, dd, l in fork: g.merge(pole(spline([q[i], q[i] + unit(dd) * l * .5 + rng.normal(0, .008, 3), q[i] + unit(dd) * l], 5), np.linspace(w[i] * .75, w[i] * .22, 5), 5, rng, column=1, end=0, rough=.1, scale=1.8, capfan=(0, .008)))
    limb((-.045, .09, .62), (-.60, .45, .80), .30, .019, (.02, .02, .03), [(4, (.25, .75, 1.), .11), (5, (-1, -.35, .5), .09)]); limb((.02, .11, -.10), (.70, .35, .75), .30, .023, (.01, -.02, .05), [(3, (.1, .9, .6), .10), (5, (.9, -.5, .3), .08)], 'bark')
    limb((.03, .11, -.62), (-.75, .42, .62), .25, .021, (.0, -.02, .05), [(4, (-.2, .5, 1), .10)], 'bark'); limb((-.07, .075, 1.02), (.62, .42, .85), .20, .012, (.0, .0, .02), [(4, (1, .3, .2), .08)]); limb((.01, .10, .18), (.35, .9, .25), .075, .018, (0, 0, 0), None, 'bare', 4); limb((.05, .12, -.95), (.5, .85, -.1), .065, .022, (0, 0, 0), None, 'bark', 4)
    if f:
        for i in range(13):   # torn fibres at the butt and at the snapped tip
            a = i / 13 * 6.283 * 2 + rng.uniform(-.2, .2); r = .088 * rng.uniform(.35, .95); L = rng.uniform(.06, .17) * (1.2 if math.sin(a) > 0 else .7); g.merge(plank(L, .030, .013, rng, n=1, column=1, low=True, taper=.12, ends=False), basis((rng.normal(0, .10), rng.normal(0, .10), -1), (math.cos(a), math.sin(a), 0)), P[-1] + A(math.cos(a) * r, math.sin(a) * r, .02 - L * .32))
        for i in range(5): a = i * 1.3; L = rng.uniform(.05, .11); g.merge(plank(L, .016, .008, rng, n=1, column=0, low=True, taper=.1, ends=False), basis((rng.normal(0, .15), rng.normal(0, .15), 1), (math.cos(a), math.sin(a), 0)), P[0] + A(math.cos(a) * .016, math.sin(a) * .016, L * .3))
        for i in range(9): z0 = rng.uniform(-.2, .7); g.merge(split(rng.uniform(.05, .13), .030, -.7, .7, rng, 1, 1), rot((0, 1, 0), rng.uniform(0, 180)) @ rot((0, 0, 1), 90), (rng.choice((-1, 1)) * rng.uniform(.10, .20), .012, z0))   # shed bark
    lo, _ = g.bbox(); g.move((0, -lo[1] - .006, 0)); g.v = [np.where(v > (9, .205, 9), .205 + (v - .205) * .35, np.maximum(v, [-9, 0, -9])) / K for v in g.v]; return g


def g_crate(lod):
    rng = np.random.default_rng(41); g = Geo(); X, Y, Z = .385, .52, .325; lo = bool(lod); n = 3 if not lod else 1
    def put(L, w, h, R, t, col=0, tint=1., **k): g.merge(plank(L, w, h, rng, n=n, column=col, low=lo, rough=1.1 if not lod else 0, bevel=.006, ends=not lod or True, **k), R, t, 1., tint)
    side = basis((1, 0, 0), (0, 0, 1)); hs = [.165, .150, .160]
    for sg in (-1, 1):
        y = .035
        for i, h in enumerate(hs):   # long sides: board along x, face towards +-z
            put(2 * X - .01 + rng.uniform(-.008, .008), h - .006, .022, np.stack([A(1, 0, 0), A(0, 0, sg), A(0, -sg, 0)], 1) if True else side, (rng.uniform(-.003, .003), y + h / 2, sg * (Z - .012 + rng.uniform(-.003, .002))), i % 2, rng.uniform(.86, 1.)); y += h
        y = .035
        for i, h in enumerate(hs[::-1]):
            put(2 * Z - .05, h - .006, .022, np.stack([A(0, 0, sg), A(sg, 0, 0), A(0, 1, 0)], 1), (sg * (X - .012 + rng.uniform(-.003, .002)), y + h / 2, 0), (i + 1) % 2, rng.uniform(.84, 1.)); y += h
        for x in (-.285, .285): put(.525, .062, .026, np.stack([A(0, 1, 0), A(0, 0, sg), A(1 * sg, 0, 0)], 1), (x + rng.uniform(-.006, .006), .268, sg * (Z + .010)), 1, .82)
    z = -Z + .003
    for i, w in enumerate((.125, .14, .122, .135, .124)):
        put(2 * X + .008 + rng.uniform(-.012, .012), w - .007, .02, np.eye(3) @ rot((0, 1, 0), rng.normal(0, .35)), (rng.uniform(-.004, .004), .516 + rng.uniform(-.002, .004), z + w / 2), int(i in (1, 4)), rng.uniform(.88, 1.)); z += w + .0008
    put(2 * X - .06, 2 * Z - .06, .02, np.eye(3), (0, .035, 0), 1, .7)
    if not lod:
        for x in (-.285, .285):   # iron nails
            for sg in (-1, 1):
                for y in (.07, .255, .44): g.merge(block((.012, .012, .008), rng, n=(1, 1, 1), rough=0, bevel=.003, mat='RB_metal_brass'), rot((0, 0, 1), rng.uniform(0, 90)), (x, y, sg * (Z + .025)))
        for k, zz in enumerate((-.10, .13)):     # carrying cord with a knot on top
            q = np.array([(-.397, .03, zz), (-.407, .25, zz + .01), (-.402, .515, zz), (-.36, .537, zz + .004), (0, .541, zz - .012), (.36, .537, zz + .004), (.402, .515, zz), (.407, .25, zz - .01), (.397, .03, zz)]); g.merge(rope(spline(q, 24), .0095, 5, rng, ends=False))
    for i, m in enumerate(g.m):
        if m == 'RB_metal_brass': x0, y0, x1, y1 = cell('iron', 8); g.uv[i] = [(x0 + (u % 1) * (x1 - x0), y0 + (v % 1) * (y1 - y0)) for u, v in g.uv[i]]
    return g


def g_basket(lod):
    rng = np.random.default_rng(53); g = Geo(); S, N = (52, 12) if not lod else (18, 4); a = np.arange(S + 1) / S * 2 * np.pi
    H = .405; prof = lambda t: .60 + .40 * np.sin(t * np.pi / 2) ** .8 * (1 - .03 * t) + .012 * t; rx, rz = .352, .282; U_M = .90
    def ring(t, off=0.):
        k = prof(t); w = 1 + .014 * np.sin(3 * a + t * 2) + .010 * np.sin(5 * a + 1); y = .012 + H * t + .010 * np.sin(2 * a + .7) * t; return np.stack([np.cos(a) * (rx * k * w - off), y, np.sin(a) * (rz * k * w - off)], 1)
    girth = 2 * np.pi * .33; reps = max(1, round(girth / U_M)); y0, y1, _ = FIBRE['basket']; vb = lambda r: 1 - (y0 + 1 + (r % 1) * (y1 - y0 - 2)) / 1024; rows = 48     # rods over the wall height
    for side, nn, off in ((1, N, 0), (-1, max(3, N // 2), .011)):
        ts = np.linspace(0, 1, nn + 1); V = np.vstack([ring(t, off) for t in ts]); F, U = [], []; k = S + 1
        for i in range(nn):
            r0, r1 = ts[i] * rows / 16, ts[i + 1] * rows / 16; b = math.floor(r0 + 1e-6); r0, r1 = r0 - b, r1 - b
            v0, v1 = (1 - (y1 - 1 - r * (y1 - y0 - 2)) / 1024 for r in (r0, min(r1, 1)))
            for j in range(S):
                f = (i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1); u = [(j / S * reps, v0), (j / S * reps, v1), ((j + 1) / S * reps, v1), ((j + 1) / S * reps, v0)]; F.append(f if side > 0 else f[::-1]); U.append(u if side > 0 else u[::-1])
        g.add(V, F, U, 'RB_wood_wicker', 1. if side > 0 else .86)
    # woven bottom
    q = ring(0, .004)[:-1]; c = A(0, .016, 0); V = np.vstack([q, c]); g.add(V, [(j, S, (j + 1) % S) for j in range(S)], [[(V[k][0] / U_M + .5, 1 - (y0 + 160 + V[k][2] * 230) / 1024) for k in (j, S, (j + 1) % S)] for j in range(S)], 'RB_wood_wicker', .8)
    def loop(t, off, r, seg, m): p = ring(t, off); p = p[np.linspace(0, S, m + 1).astype(int)]; return p
    def wrap(P, r, seg, tint): g.merge(rope(P, r, seg, rng, ends=False, twist=False, tint=tint))
    if not lod:
        w = ring(1., .004); wrap(w + A(0, .006, 0), .0165, 7, .92); wrap(ring(.90, -.006), .0095, 5, .80); wrap(ring(0.02, -.002), .012, 5, .80)
    else: wrap(ring(1., .004), .017, 4, .92)
    for sg in (-1, 1):
        q = np.array([(sg * .345, .37, -.085), (sg * .362, .45, -.080), (sg * .356, .515, -.035), (sg * .352, .524, .012), (sg * .357, .505, .05), (sg * .362, .44, .085), (sg * .345, .36, .088)]); g.merge(rope(spline(q, 18 if not lod else 6), .0125, 7 if not lod else 3, rng, tint=.92))
        if not lod:
            for z in (-.082, .086):
                for h in (0, .02):
                    b = np.linspace(0, 2 * np.pi, 8); c = A(sg * .352, .395 + h, z); wrap(np.stack([c[0] + np.cos(b) * .026, c[1] + 0 * b, c[2] + np.sin(b) * .021], 1), .0065, 4, .85)
    return g


TRUE_AXES = dict(cut_log=(.45, .45, .92), deadfall=(.26, .26, .72))   # placement scale, used by the scratch preview only
ALL = {f'plank_v{v + 1}': (lambda lod, v=v: g_plank(v, lod)) for v in range(4)} | dict(bridge_post=g_bridge_post, cut_log=g_cut_log, firewood=g_firewood, deadfall=g_deadfall, cargo_crate=g_crate, cargo_basket=g_basket)
BUDGET = dict(plank_v1=(200, 40), plank_v2=(200, 40), plank_v3=(200, 40), plank_v4=(200, 40), bridge_post=(400, 80), cut_log=(1200, 250), firewood=(5000, 900), deadfall=(3000, 600), cargo_crate=(2000, 300), cargo_basket=(4000, 700))

"""Planks, posts, logs, firewood, crate, basket, sack, deadfall."""
from kit import *


def g_plank(v, lod):
    """Bridge boards. Each has its own stretch of the wood sheet and its own damage: 1 split end, 2 narrow waist,
    3 lost corner, 4 bark left on one edge."""
    rng = np.random.default_rng(100 + v); f = not lod; L, w, h = 2.79, (.275, .272, .28, .272)[v], .056; b = .010 if f else 0; S = 1 / WOOD_M; g = Geo()
    X = (np.array([-1.395, -1.16, -.72, -.30, .10, .52, .94, 1.20, 1.395]) + np.r_[0, rng.uniform(-.05, .05, 7), 0]) if f else np.array([-1.39, -.42, .52, 1.39]); x = X / 1.4
    lo, hi = -w / 2 + .006 * np.sin(X * 2.1 + v), w / 2 + .005 * np.sin(X * 2.7 + 2 * v); y = (.006, .010, .004, .012)[v] * (np.sin(X * 1.1 + v) - .3 * f); top = -.007 * np.exp(-(X / .6) ** 2) * f
    if v == 1: lo = lo + .034 * np.exp(-((X - .15) / .38) ** 2); hi = hi - .020 * np.exp(-((X + .05) / .30) ** 2)
    sec = ((-1, -1, 0, b), *(((-1, .1, 0, 0),) if v == 0 else ()), (-1, 1, 0, -b), (0, 1, b, 0), (1, 1, -b, 0), (1, 1, 0, -b), *(((1, .1, 0, 0),) if v == 0 else ()), (1, -1, 0, b), (1, -1, -b, 0), (0, -1, b, 0)) if f else ((-1, -1, 0, 0), (-1, 1, 0, 0), (1, 1, 0, 0), (1, -1, 0, 0))
    k = len(sec); V, C = [], []
    for i in range(len(X)):
        for j, (sy, sz, dy, dz) in enumerate(sec):
            up = sy > 0 or (sy == 0 and dy < 0); q = A(X[i], (h / 2 if up else -h / 2) + (dy if sy or up else b) + y[i] + (top[i] if up else 0), (hi[i] if sz == 1 else lo[i] if sz == -1 else .046 + .010 * math.sin(X[i] * 3)) + dz)
            if f: q = q + rng.normal(0, .0016, 3) * (0, .6, 1); e = i in (0, len(X) - 1); q[0] += rng.normal(0, .007) if e else 0
            if v == 0 and i == len(X) - 1 and f: q[0] += (-.125 if abs(sz) < 1 else 0 if sz < 0 else -.055)          # the end has split along the grain
            if v == 0 and i == len(X) - 2 and f and abs(sz) < 1: q[1] -= .010 * sy
            if v == 2 and i == 0 and sz > 0: q[0] += .13; q[2] -= .02
            if v == 2 and i == 1 and sz > 0 and f: q[2] += .004
            if v == 3 and sz < 0: q[2] += (.030 + .016 * math.sin(X[i] * 4.)) * ((1.5 if j == 5 else .55 if j == 6 else 0) if f else .6 * up)
            t = (.72 + .28 * np.exp(-(X[i] / .75) ** 2)) if up else .8; t *= .62 if abs(abs(X[i]) - 1.18) < .09 and up else 1.; t *= .80 if f and i in (0, len(X) - 1) else 1.; t *= .6 if v == 0 and abs(sz) < 1 and i > len(X) - 3 else 1.; t *= 1 - .16 * (math.sin(X[i] * 7.3 + v * 2) > .2); V.append(q); C.append(t * (.92 if b and sy == 0 else 1))
    V = np.array(V); C = np.array(C)[:, None] * np.ones(3); c = (0, 1, 0, 1)[v] * WOOD_COL + .012; fl = v > 1; v0 = (.05, .33, .58, .84)[v]; F, U, M = [], [], []
    for i in range(len(X) - 1):
        for j in range(k):
            q = (j + 1) % k; t = (i * k + j, i * k + q, (i + 1) * k + q, (i + 1) * k + j); sy = sec[j][0], sec[q][0]; bark = v == 3 and f and sec[j][1] < 0 and sec[q][1] < 0
            if bark: U.append([(.05 + (V[z][1] - V[z][2]) * .55, V[z][0] / BARK_M * .8) for z in t]); M.append('RB_bark_pine')
            else:
                side = min(sy) <= 0 and sec[j][1] == sec[q][1]; under = .47 if max(sy) <= 0 else 0; uu = lambda z: c + ((.5 + V[z][2] / .29) * .335 if not side else .02 + (V[z][1] + .04) * S + (.3 if sec[j][1] > 0 else 0)); U.append([((2 * c + .335 - uu(z)) if fl else uu(z), v0 + under + V[z][0] * S * (-1 if fl else 1)) for z in t]); M.append('RB_wood_old')
            F.append(t)
    g.add(V, F, U, 'RB_wood_old', C); g.m = M; ev = 1 - ((2, 3)[v % 2] + 1) * .25
    for i, r in ((0, 1), (len(X) - 1, -1)):
        o = i * k; T = [(o, o + a, o + a + 1)[::-r] for a in range(1, k - 1)] if not f else [(o + a, o + p, o + q)[::-r] for a, p, q in (((0, 1, 2), (0, 2, 7), (7, 2, 3), (7, 3, 6), (6, 3, 4), (6, 4, 5)) if v else ((1, 2, 3), (1, 3, 4), (1, 4, 5), (1, 5, 6), (1, 6, 7), (1, 7, 8), (1, 8, 9), (1, 9, 0)))]; g.f += T; g.uv += [[(.755 + (.5 + V[z][2] / .3) * .24, ev + .125 + (V[z][1] - y[i]) * .8 + .06 * (v - 1.5) / 1.5) for z in t] for t in T]; g.m += ['RB_wood_old'] * len(T); g.nor += [None] * len(T)
    return outward(g)


def g_bridge_post(lod):
    """Peeled post; the mooring rope lies in a notch cut for it, two turns and one tied end."""
    rng = np.random.default_rng(7); f = not lod; y = np.array([0, .30, .66, .722, .738, .812, .830, .93, 1.]) if f else np.array([0, .73, 1.]); r = np.array([.083, .074, .071, .070, .060, .060, .069, .070, .060]) if f else np.array([.08, .070, .062]); cx = lambda t: .012 * np.sin(np.asarray(t) * 3); cz = lambda t: .010 * np.cos(np.asarray(t) * 2.2) - .01
    g = pole(np.stack([cx(y), y, cz(y)], 1), r, 9 if f else 5, rng, column=0, end=0, rough=.07 if f else 0, capfan=(0, .010)); n = 20 if f else 6; a = np.linspace(.4, .4 + 2 * np.pi * (1.95 if f else 1), n); R = .060 + .0125 - .003; h = np.linspace(.757, .793, n) if f else np.full(n, .775)
    P = np.stack([cx(.775) + np.cos(a) * R, h, cz(.775) + np.sin(a) * R], 1)
    if f: e = P[-1]; o = unit(e - A(cx(.775), e[1], cz(.775))); t = A(-math.sin(a[-1]), 0, math.cos(a[-1])); P = np.vstack([P, e + o * .016 + t * .020 + (0, -.012, 0), e + o * .014 + t * .034 + (0, -.055, 0), e + o * .008 + t * .040 + (0, -.110, 0)])
    g.merge(rope(P, .0150 if f else .024, 5 if f else 3, rng, ends=False, twist=False))
    if f: g.merge(straws(np.repeat(P[-1:], 8, 0), [A(rng.normal(0, .25), -1, rng.normal(0, .25)) for _ in range(8)], .055, rng, w=.006, bend=.1))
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


def flake(L, r, w, rng, m=5):
    """Sheet of pine bark curled around z (arc r, opening w), thin, rough outside, bare inside; the ends are torn."""
    a = math.pi / 2 + np.linspace(-w / 2, w / 2, m + 1); u0, v0 = rng.uniform(.05, .6), rng.uniform(0, 1); V, F, U = [], [], []; zs = np.array([-.5, .05, .5]) * L; e = np.array([rng.uniform(-.18, .10, m + 1), rng.uniform(-.05, .05, m + 1), rng.uniform(-.10, .18, m + 1)]) * L; k = m + 1; rr = r * (1 + .10 * rng.normal(0, 1, k)); wob = rng.normal(0, .06, (3, k)) * r
    for q, d in ((0, 0.), (1, .006)):
        for i, z in enumerate(zs): V += [(math.cos(t) * (rr[j] - d + wob[i, j]), math.sin(t) * (rr[j] - d + wob[i, j]) - r * .8, z + e[i, j]) for j, t in enumerate(a)]
    uv = lambda i, j: ((u0 + (a[j] - a[0]) * r / .75) * BARK_W, v0 + (zs[i] + e[i, j]) * 1.3 / BARK_M); inn = lambda i, j: (BARK_SPLIT[0] + .008 + .14 * j / m, v0 + zs[i] / BARK_M)
    for i in range(2):
        for j in range(m): p = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; F.append(tuple(a_ * k + b_ for a_, b_ in p)); U.append([uv(*c) for c in p]); F.append(tuple(3 * k + a_ * k + b_ for a_, b_ in p[::-1])); U.append([inn(*c) for c in p[::-1]])
    ring = [(0, j) for j in range(k)] + [(1, m), (2, m)] + [(2, j) for j in range(m - 1, -1, -1)] + [(1, 0)]
    for p, q in zip(ring, ring[1:] + ring[:1]): F.append((p[0] * k + p[1], 3 * k + p[0] * k + p[1], 3 * k + q[0] * k + q[1], q[0] * k + q[1])); U.append([inn(*p)] * 2 + [inn(*q)] * 2)
    return outward(Geo().add(np.array(V), F, U, 'RB_bark_pine', np.repeat([rng.uniform(.8, 1.), rng.uniform(.46, .62)], 3 * k)))


def g_deadfall(lod):
    """A dead pine that lost its crown: bark gone from the thin end, broken stubs, torn root end.
    True scale first; the placement axes are (.26, .26, .72)."""
    rng = np.random.default_rng(31); K = A(.26, .26, .752); f = not lod; g = Geo()
    ctrl = [(-.13, .055, 1.29), (-.105, .070, 1.05), (-.030, .060, .78), (-.045, .088, .50), (.030, .075, .20), (.010, .100, -.12), (.062, .092, -.45), (.030, .105, -.80), (.055, .100, -1.22)]; n = 30 if f else 12; P = spline(ctrl, n); z = P[:, 2]; t = (1.29 - z) / 2.51
    R = .030 + .070 * t ** .85; knots = [(.66, .007, .05), (-.12, .010, .075), (-.71, .006, .10)]; R = R * (1 + (.09 * vnoise(np.stack([z * 2.1, 0 * z, 0 * z + 4.], 1), 6) if f else 0)); R += sum(h * np.exp(-((z - q) / d) ** 2) for q, h, d in knots) if f else 0
    k = int(np.argmin(np.abs(z - .30))); s = 14 if f else 9
    bark = log(P[k - 1:], R[k - 1:] * 1.05, s, rng, end=1, rough=.17 if f else .05, density=1.3, capfan=(0., .015)); V = bark.v[0]
    if f: V[:s, 2] += .05 + .13 * vnoise(np.stack([np.arange(s) * .9, np.zeros(s), np.zeros(s)], 1), 5) * np.where(np.arange(s) % 2, 1, .45)          # ragged edge where the bark has let go
    g.merge(bark); g.merge(pole(P[:k + 3], R[:k + 3] * .97, 11 if f else 7, rng, column=0, end=0, rough=.13 if f else 0, scale=1.4, capfan=(.02, 0)))
    def limb(at, d, L, r, bend, fork=None, mat='bare', nn=8):
        d = unit(d); at = A(*at); q = spline([at, at + d * L * .35 + A(*bend) * .6, at + d * L * .7 + A(*bend), at + d * L + A(*bend) * .7], nn if f else 3); w = np.linspace(r, r * .38, len(q)); w[0] *= 1.35
        g.merge(pole(q, w, 7 if f else 4, rng, column=1, end=0, rough=.12 if f else 0, scale=1.8, capfan=(0, .012)) if mat == 'bare' else log(q, w, 7 if f else 4, rng, end=0, rough=.12, density=1.6))
        if fork and f:
            for i, dd, l in fork: g.merge(pole(spline([q[i], q[i] + unit(dd) * l * .5 + rng.normal(0, .008, 3), q[i] + unit(dd) * l], 5), np.linspace(w[i] * .75, w[i] * .22, 5), 5, rng, column=1, end=0, rough=.1, scale=1.8, capfan=(0, .008)))
    limb((-.045, .09, .62), (-.60, .45, .80), .30, .019, (.02, .02, .03), [(4, (.25, .75, 1.), .11), (5, (-1, -.35, .5), .09)]); limb((.02, .11, -.10), (.70, .35, .75), .30, .023, (.01, -.02, .05), [(3, (.1, .9, .6), .10), (5, (.9, -.5, .3), .08)], 'bark')
    limb((.03, .11, -.62), (-.75, .42, .62), .25, .021, (.0, -.02, .05), [(4, (-.2, .5, 1), .10)], 'bark'); limb((-.07, .075, 1.02), (.62, .42, .85), .20, .012, (.0, .0, .02), [(4, (1, .3, .2), .08)]); limb((.01, .10, .18), (.35, .9, .25), .075, .018, (0, 0, 0), None, 'bare', 4); limb((.05, .12, -.95), (.5, .85, -.1), .065, .022, (0, 0, 0), None, 'bark', 4)
    if f:
        for i in range(13):   # torn fibres at the butt and at the snapped tip
            a = i / 13 * 6.283 * 2 + rng.uniform(-.2, .2); r = .088 * rng.uniform(.30, .92); L = rng.uniform(.035, .075) * (1.7 if math.sin(a - .6) > .3 else .7); g.merge(plank(L, .052, .020, rng, n=1, column=1, low=True, taper=.12, ends=False), basis((rng.normal(0, .10), rng.normal(0, .10), -1), (math.cos(a), math.sin(a), 0)), P[-1] + A(math.cos(a) * r, math.sin(a) * r, .02 - L * .32))
        for i in range(5): a = i * 1.3; L = rng.uniform(.05, .11); g.merge(plank(L, .016, .008, rng, n=1, column=0, low=True, taper=.1, ends=False), basis((rng.normal(0, .15), rng.normal(0, .15), 1), (math.cos(a), math.sin(a), 0)), P[0] + A(math.cos(a) * .016, math.sin(a) * .016, L * .3))
        for z0, x0, L, r, w, y0, yaw in ((.52, .160, .20, .050, 2.3, .014, 14), (.33, -.160, .12, .040, 1.7, .010, -35), (.10, .180, .07, .028, 2.7, .012, 70), (.71, -.120, .085, .040, 1.6, .008, 10), (-.22, -.165, .15, .042, 2.0, .010, 20), (-.05, .190, .05, .026, 1.9, .008, -20)): g.merge(flake(L, r, w, rng), rot((0, 1, 0), yaw) @ rot((0, 0, 1), rng.normal(0, 14)) @ (np.diag([1, 1, 1]) if rng.random() < .6 else rot((0, 0, 1), 180)), (x0, y0 + (r * .25 if y0 > .01 else 0), z0))          # sheets of shed bark, curled
        for z0, a0, L in ((.24, 1.1, .17), (.20, 2.3, .13), (.27, .3, .11)): i = int(np.argmin(np.abs(z - z0))); d = A(math.cos(a0), math.sin(a0), 0); g.merge(flake(L, .060, 1.1, rng), rot((0, 0, 1), math.degrees(a0) - 90) @ rot((1, 0, 0), -9), P[i] + d * (R[i] * 1.10 - .060 + .012))          # still hanging on by one edge
    lo, _ = g.bbox(); g.move((0, -lo[1] - .006, 0)); g.v = [np.where(v > (9, .205, 9), .205 + (v - .205) * .35, np.maximum(v, [-9, 0, -9])) / K for v in g.v]; return g


def g_crate(lod):
    rng = np.random.default_rng(41); g = Geo(); X, Y, Z = .385, .52, .325; lo = bool(lod); n = 2 if not lod else 1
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
        from timber import nail
        for x in (-.285, .285):
            for sg in (-1, 1):
                for y in (.085, .262, .425): g.merge(nail((x + rng.uniform(-.008, .008), y, sg * (Z + .023)), (0, 0, sg), .0075))
        tops = []
        for k, zz in enumerate((-.115, .135)):     # carrying ropes go right round the box; each corner is a tight bend
            hx, y0, y1, c = X + .009, .020, .538, .022; q = []
            for (cx, cy), a0 in zip(((hx, y1), (-hx, y1), (-hx, y0), (hx, y0)), (0, 90, 180, 270)):
                for d in (8, 45, 82): t = math.radians(a0 + d); q.append((cx - math.copysign(c, cx) + c * math.cos(t), cy - (c if cy > .3 else -c) + c * math.sin(t), zz + rng.normal(0, .0025)))
                n_ = a0 in (0, 180); q += [(cx * m, cy + .0006, zz + .010 * math.sin(3 * m + k)) for m in ((.35, -.35) if n_ else ())] if n_ else [(cx, cy * .5 + (y0 if a0 == 90 else y1) * .5, zz + .008 * (1 - 2 * k))]
            q.append(q[0]); g.merge(rope(np.array(q), .0095, 5, rng, ends=False)); tops.append(zz)
        P = np.array([(.085, .548, tops[0] - .012), (.092, .553, tops[0]), (.090, .548, -.04), (.082, .547, .07), (.080, .553, tops[1]), (.080, .547, tops[1] + .012)]); g.merge(rope(P, .0080, 4, rng)); g.merge(tie((.090, .556, tops[0]), (0, 1, 0), .0088, rng, drop=(.07, .11), down=(.25, 0, 1), seg=4, n=11)); g.merge(tie((.080, .556, tops[1]), (0, 1, 0), .0082, rng, drop=(.05, .08), down=(-1, 0, .3), seg=4, n=11))
    return g


def g_basket(lod):
    """Bush-clover basket (싸리): rods woven round double stakes, split hoops bound on inside and out, rope ears."""
    rng = np.random.default_rng(53); g = Geo(); f = not lod; S, N = (40, 10) if f else (16, 4); a = np.arange(S + 1) / S * 2 * np.pi
    H = .405; prof = lambda t: .60 + .40 * np.sin(np.clip(t, 0, 1) * np.pi / 2) ** .8 * (1 - .03 * t) + .012 * t; rx, rz = .352, .282; U_M = .90
    def ring(t, off=0., an=a):
        k = prof(t); w = 1 + .016 * np.sin(3 * an + t * 2) + .012 * np.sin(5 * an + 1); y = .012 + H * t + .010 * np.sin(2 * an + .7) * t; return np.stack([np.cos(an) * (rx * k * w - off), y, np.sin(an) * (rz * k * w - off)], 1)
    reps = 2; y0, y1, _ = FIBRE['basket']; rows = 48; band_ = 20; vb = lambda r: 1 - (y1 - 1 - r / band_ * (y1 - y0 - 2)) / 1024     # rods over the wall height
    for side, nn, off in ((1, N, 0), (-1, max(3, N // 2), .011)):
        cuts = sorted({round(t * rows) for t in np.linspace(0, 1, nn + 1)} | {20, 40}); ts = np.array(cuts) / rows; V = np.vstack([ring(t, off) for t in ts]); F, U = [], []; k = S + 1
        for i in range(len(ts) - 1):
            o = cuts[i] // band_ * band_; v0, v1 = vb(cuts[i] - o), vb(cuts[i + 1] - o); du = cuts[i] // band_ * .37
            for j in range(S): q = (i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1); u = [(j / S * reps + du, v0), (j / S * reps + du, v1), ((j + 1) / S * reps + du, v1), ((j + 1) / S * reps + du, v0)]; F.append(q if side > 0 else q[::-1]); U.append(u if side > 0 else u[::-1])
        lump = (1 + .10 * np.sin(V[:, 0] * 9 + 1) * np.sin(V[:, 2] * 11))[:, None] * np.ones(3) * (.92 if side > 0 else .80); g.add(V, F, U, 'RB_wood_wicker', np.minimum(lump, 1))
    q = ring(0, .004)[:-1]; c = A(0, .016, 0); V = np.vstack([q, c]); g.add(V, [(j, S, (j + 1) % S) for j in range(S)], [[(V[k][0] / U_M + .5, 1 - (y0 + 160 + V[k][2] * 230) / 1024) for k in (j, S, (j + 1) % S)] for j in range(S)], 'RB_wood_wicker', .8)
    # rim: a split hoop on either side of the rod ends
    for off, w, h, col in ((-.013, .006, .0180, .10), (.018, .005, .0155, .50)):
        o = 1 if off < 0 else -1; sec = ((w * o, -h), (w * o, h), (-w * o * .6, h + .002)) if f else ((w * o, -h), (w * o, h)); R = ring(1., off); n_ = unit(R * (1, 0, 1) - R.mean(0) * (1, 0, 1)); V = np.vstack([R + n_ * x + A(0, y - .011, 0) for x, y in sec]); m = len(sec); k = S + 1; F = [((e * k + j), (e * k + j + 1), ((e + 1) * k + j + 1), ((e + 1) * k + j)) for e in range(m - 1) for j in range(S)]; U = [[(col + (q // k) * .045, (q % k) / S * 1.9) for q in t] for t in F]; t = F[0]; t0 = np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]]) @ n_[0] * o > 0; F, U = (F, U) if t0 else ([x[::-1] for x in F], [x[::-1] for x in U]); g.add(V, F, U, 'RB_wood_old', .86)
    if f:
        o_, i_ = ring(1., -.010) + (0, .0055, 0), ring(1., .015) + (0, .0035, 0); k = S + 1; g.merge(Geo().add(np.vstack([o_, i_]), [(j, k + j, k + j + 1, j + 1) for j in range(S)], [[((q % k) / S * 1.0, band('straw', .15 + .6 * (q // k))) for q in (j, k + j, k + j + 1, j + 1)] for j in range(S)], 'RB_thatch_rope', .62))
        for i in range(26):         # bast bindings, slanted over both hoops
            an = (i + rng.uniform(-.2, .2)) / 26 * 2 * np.pi; an_ = an + np.linspace(-.026, .060, 5); q = np.vstack([ring(1., 0, np.array([x]))[0] for x in an_]); n_ = unit(q[2] * (1, 0, 1)); t = unit(np.cross((0, 1, 0), n_)); P = q + np.array([n_ * x + A(0, y, 0) for x, y in ((.0205, -.032), (.0200, .0062), (.001, .0105), (-.0235, .0050), (-.0245, -.030))])
            V = np.vstack([P - t * .0062, P + t * .0062]); F = [(j, j + 1, 5 + j + 1, 5 + j) for j in range(4)]; u = rng.uniform(0, 1); g.add(V, F, [[(u + (z % 5) * .02, band('straw', .3 if z < 5 else .62)) for z in q_] for q_ in F], 'RB_thatch_rope', .92)
        for t, r, off in ((.875, .0065, -.004), (.835, .0065, -.004), (.03, .0095, -.002)): R = ring(t, off); g.merge(rope(R, r, 4, rng, ends=False, twist=False, tint=.74, mat='RB_wood_wicker' if t < 0 else 'RB_thatch_rope'))
        for _ in range(15):          # snapped rods stand off the weave
            an, t = rng.uniform(0, 6.283), rng.uniform(.12, .8); p, q = ring(t, -.002, np.array([an, an + rng.choice((-1, 1)) * rng.uniform(.10, .2)])); n_ = unit(q * (1, 0, 1)); L = np.vstack([p, q + n_ * rng.uniform(.010, .026) + A(0, rng.normal(0, .010), 0)]); g.merge(tube(L, [.0040, .0028], 3, lambda i, j, s: (.3 + s, 1 - (y0 + 74 + 5 * j) / 1024), 'RB_wood_wicker', tint=.95))
    else: V = np.vstack([ring(1., -.02) + (0, .024, 0), ring(1., .022) + (0, .024, 0)]); k = S + 1; g.merge(Geo().add(V, [(j, k + j, k + j + 1, j + 1) for j in range(S)], [[(.1 + .04 * (q // k), (q % k) / S * 1.9) for q in (j, k + j, k + j + 1, j + 1)] for j in range(S)], 'RB_wood_old', .8))
    for sg in (-1, 1):
        q = np.array([(sg * .347, .36, -.085), (sg * .372, .45, -.080), (sg * .366, .512, -.038), (sg * .360, .522, .010), (sg * .366, .503, .05), (sg * .372, .44, .083), (sg * .347, .35, .088)]); g.merge(rope(spline(q, 15 if f else 5), .0115, 6 if f else 3, rng, tint=.88))
        if f:
            for z in (-.083, .086):
                for h in (0, .017): b = np.linspace(0, 2 * np.pi, 8); c = A(sg * .361, .385 + h, z); g.merge(rope(np.stack([c[0] + np.cos(b) * .021, c[1] + .003 * np.sin(b), c[2] + np.sin(b) * .017], 1), .0055, 3, rng, ends=False, twist=False, tint=.8))
    return g


TRUE_AXES = dict(cut_log=(.45, .45, .92), deadfall=(.26, .26, .72))   # placement scale, used by the scratch preview only
ALL = {f'plank_v{v + 1}': (lambda lod, v=v: g_plank(v, lod)) for v in range(4)} | dict(bridge_post=g_bridge_post, cut_log=g_cut_log, firewood=g_firewood, deadfall=g_deadfall, cargo_crate=g_crate, cargo_basket=g_basket)
BUDGET = dict(plank_v1=(200, 40), plank_v2=(200, 40), plank_v3=(200, 40), plank_v4=(200, 40), bridge_post=(400, 80), cut_log=(1200, 250), firewood=(5000, 900), deadfall=(3000, 600), cargo_crate=(2000, 300), cargo_basket=(4000, 700))

"""Layered rice-straw roof (이엉) on a hipped, round-cornered plan, with plaited ridge (용마름), rope net and tie poles."""
from kit import *
from kit import _h

STRAW, FRINGE, LEAF = 'RB_thatch_straw', 'RB_thatch_fringe', 'RB_foliage_straw'
UP = np.array([0, 0, 1.])
RNG = np.random.default_rng


def cards(o, P, down, tan, nrm, W, L, seed, kind='fringe', curl=None, seg=2, v0=.0, sway=.1, hue=None, lift=0., lum=1., mat=LEAF, col=None):
    """Alpha cards: roots P (n,3), direction down, across tan, normals nrm; curl (n,3) bends the tip.
    On leaf material the vertex colour is data (lum scales occlusion); on any other material col (n,3) is a plain tint."""
    r = np.random.default_rng(seed); n = len(P); W = np.broadcast_to(W, n); L = np.broadcast_to(L, n); down, tan, nrm = map(norm, (down, tan, nrm)); tan = tan * np.where((np.cross(down, tan) * nrm).sum(1) < 0, -1, 1)[:, None]; names = [k for k in CELL['foliage'] if k.startswith(kind)]
    t = np.linspace(0, 1, seg + 1); cu = np.zeros((n, 3)) if curl is None else curl
    c = P[:, None] + down[:, None] * (L[:, None] * t)[..., None] + cu[:, None] * (t ** 2)[None, :, None] + nrm[:, None] * (lift * np.sin(t * np.pi))[None, :, None]
    s = np.array([-.5, .5]); V = c[:, :, None] + tan[:, None, None] * (W[:, None, None] * s)[..., None] * np.ones((1, seg + 1, 1, 1))
    ce = np.array([CELL['foliage'][k] for k in names])[r.integers(len(names), size=n)]; fl = r.random(n) < .5
    u = np.where(fl[:, None], ce[:, [0, 2]], ce[:, [2, 0]]); tv = v0 + (1 - v0) * t; v = ce[:, 3:4] + (ce[:, 1:2] - ce[:, 3:4]) * tv[None]
    U = np.stack([np.broadcast_to(u[:, None], (n, seg + 1, 2)), np.broadcast_to(v[..., None], (n, seg + 1, 2))], -1)
    k = np.arange(n)[:, None, None] * (seg + 1) * 2 + (np.arange(seg)[:, None] * 2 + np.array([0, 2, 3, 1])); hu = r.uniform(.6, 1, n) if hue is None else np.broadcast_to(hue, n); m = (seg + 1) * 2; geo = (V.reshape(-1, 3), k.reshape(-1, 4), U.reshape(-1, 2))
    if mat == LEAF: o.add(mat, geo, data=(np.broadcast_to((sway * t ** 1.5)[None, :, None], (n, seg + 1, 2)).ravel(), np.repeat(hu, m)), N=np.repeat(nrm, m, 0), lum=np.repeat(np.broadcast_to(lum, n), m))
    else: o.add(mat, geo, col=np.repeat(np.broadcast_to(col, (n, 3)), m, 0), N=np.repeat(nrm, m, 0), lift=.03)


def strips(o, V, seed, col, N, lift=.03):
    """Straw cards given as finished point lattices V (n, rows, 2, 3), root row first; col and N per vertex. They are lit exactly like the straw below them."""
    n, m = V.shape[:2]; face = (np.cross(V[:, -1].mean(1) - V[:, 0].mean(1), V[:, m // 2, 1] - V[:, m // 2, 0]) * N[:, m // 2].mean(1)).sum(1) < 0; V = np.where(face[:, None, None, None], V[:, :, ::-1], V); N = np.where(face[:, None, None, None], N[:, :, ::-1], N); col = np.reshape(col, V.shape); col = np.where(face[:, None, None, None], col[:, :, ::-1], col); r = np.random.default_rng(seed); ce = np.array([CELL['foliage'][k] for k in CELL['foliage'] if k.startswith('fringe')]); ce = ce[r.integers(len(ce), size=n)]; fl = r.random(n) < .5      # front faces look along N: double-sided materials turn the normal of the other side
    u = np.where(fl[:, None], ce[:, [0, 2]], ce[:, [2, 0]]); v = ce[:, 3:4] + (ce[:, 1:2] - ce[:, 3:4]) * np.linspace(0, 1, m)[None]; U = np.stack([np.broadcast_to(u[:, None], (n, m, 2)), np.broadcast_to(v[..., None], (n, m, 2))], -1)
    k = np.arange(n)[:, None, None] * m * 2 + (np.arange(m - 1)[:, None] * 2 + np.array([0, 2, 3, 1])); o.add(FRINGE, (V.reshape(-1, 3), k.reshape(-1, 4), U.reshape(-1, 2)), col=col.reshape(-1, 3), N=N.reshape(-1, 3), lift=lift)


class Thatch:
    """u runs once round the eave (0 = middle of the back, .5 = middle of the front, left side in between), t from eave 0 to ridge 1.
    Courses overlap like scales: each has a thick lip of cut straw, bleached at the tips, and throws a shadow line on the course below."""
    TOP, HIP = .26, .64                                                   # half width of the blunt ridge under the braid; height at which the hips turn into an upright end
    SILVER, OLD, GOLD, MOSS = map(np.array, ((.87, .87, .88), (.60, .545, .48), (1., .80, .50), (.44, .51, .27)))

    def __init__(s, cx, cy, hx, hy, rl, ze, zr, r=1., seed=0, courses=8, bulge=.20, sags=(), posts=(), notch=None, seen=(0, 1), fresh=()):
        """seen: range of u that a camera can reach (the rest is built coarse); fresh: (course, u0, u1) relaid with this year's straw."""
        s.__dict__.update(cx=cx, cy=cy, hx=hx, hy=hy, rl=rl, ze=ze, zr=zr, r=r, seed=seed, nc=courses, bulge=bulge, sags=sags, posts=np.array(posts), notch=notch, vr=[], hr=[], seen=seen, fresh=fresh)
        a, b, m = hx - r, hy - r, 400; t = np.linspace(0, 1, m); o = np.ones(m); Q, D = [], []
        def line(p, q, d): Q.append(np.outer(1 - t, p) + np.outer(t, q)); D.append(np.outer(o, d))
        def arc(p, a0): h = a0 + t * np.pi / 2; Q.append(np.outer(o, p)); D.append(np.stack([np.cos(h), np.sin(h)], 1))
        line((0, b), (-a, b), (0, 1)); arc((-a, b), np.pi / 2); line((-a, b), (-a, -b), (-1, 0)); arc((-a, -b), np.pi); line((-a, -b), (a, -b), (0, -1)); arc((a, -b), 1.5 * np.pi); line((a, -b), (a, b), (1, 0)); arc((a, b), 0); line((a, b), (0, b), (0, 1))
        Q, D = np.concatenate(Q), np.concatenate(D); P = Q + r * D; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); s.per = L[-1]; keep = np.concatenate([[True], np.diff(L) > 1e-9]); s.tab = (L[keep] / L[-1], Q[keep] / (a, b), D[keep]); s.tk = np.linspace(0, .955, courses + 1)

    def look(s, u): u = np.asarray(u) % 1.; q, Q, D = s.tab; i = lambda A, k: np.interp(u, q, A[:, k]); return i(Q, 0), i(Q, 1), i(D, 0), i(D, 1)
    def corner(s, kx, ky): """u of a plan corner""" ; d = np.abs(s.tab[2] - np.array([kx, ky]) * .7071).sum(1); return float(s.tab[0][np.argmin(d)])
    def out(s, u): _, _, x, y = s.look(u); return norm(np.stack([x, y, 0 * x], -1))
    def along(s, u): d = s.out(u); return np.stack([-d[:, 1], d[:, 0], 0 * d[:, 0]], -1)
    def ring(s, u, k=0.): a = np.asarray(u) * 2 * np.pi; R = s.per / 6.2832; return np.stack([np.cos(a) * R, np.sin(a) * R, 0 * a + k], -1)
    def round_at(s, t): """length of the ring at height t""" ; return s.per * (1 - .55 * t)
    def slope(s, u): """metres per unit of t""" ; return np.linalg.norm(s.base(u, 0 * u + .6) - s.base(u, 0 * u + .4), axis=1) / .2

    def spread(s, per_m, L, r):
        """Random u values, per_m to the metre where they are seen and a third of that elsewhere."""
        a, b = s.seen; n = int(per_m * L * (b - a)); q = a + (b - a) * (np.arange(n) + r.random(n)) / max(n, 1); m = int(per_m / 3 * L * (1 - b + a)); return np.concatenate([q, (b + (1 - b + a) * (np.arange(m) + r.random(m)) / max(m, 1)) % 1.])

    def base(s, u, t):
        """Bed of the straw: hipped, a little swollen, sagging where the rafters gave way."""
        qx, qy, dx, dy = s.look(u); t_ = np.clip(t, 0, 1); hx, hy = s.hx + (s.rl - s.hx) * (np.minimum(t_, s.HIP) - .10 * smooth(s.HIP - .16, s.HIP, t_) * smooth(s.HIP + .16, s.HIP, t_)) / s.HIP, s.hy + (s.TOP - s.hy) * t_; rr = np.minimum(s.r * (1 - .62 * t_), hy); x, y = qx * (hx - rr) + dx * rr, qy * (hy - rr) + dy * rr
        P = np.stack([x, y, s.ze + (s.zr - s.ze) * (t_ + s.bulge * t_ * (1 - t_))], -1); f = 1 - t_
        P[:, 2] -= (.055 * (1 - np.clip(np.abs(x) / s.rl, 0, 1) ** 2) - .022 * np.clip(x / s.rl, -1, 1)) * t_ ** 3                     # tired ridge, one end lower
        for x0, y0, rx, ry, d in s.sags: P[:, 2] -= d * np.exp(-((x + s.cx - x0) / rx) ** 2 - ((y + s.cy - y0) / ry) ** 2)
        if len(s.posts): w = np.interp(x + s.cx, s.posts, np.arange(len(s.posts))); P[:, 2] -= .042 * np.sin(np.pi * (w % 1.)) ** 2 * f ** 3 * smooth(.6, .95, np.abs(dy))   # eave hangs between the posts
        Q = P * (1, 1, .4) + s.seed; P[:, 2] += (.034 * noise(Q, .6, s.seed) + .014 * noise(Q, 1.9, s.seed + 1)) * (1 - .5 * t_); e = .040 * noise(Q, .8, s.seed + 2)
        if s.notch: e = e - s.notch[2] * np.exp(-((y + s.cy - s.notch[0]) / s.notch[1]) ** 2) * smooth(.3, .9, -dx)
        P[:, :2] += np.stack([dx, dy], -1) * (e * f)[:, None]; return P + (s.cx, s.cy, 0)

    def nrm(s, u, t):
        e = 2e-3; t = np.clip(t, .015, .975); a = s.base(u + e, t) - s.base(u - e, t); b = s.base(u, t + .015) - s.base(u, t - .015); n = np.cross(a, b); n = n * np.where(n[:, 2:] < 0, -1, 1); return norm(n)

    # ---- courses
    def edge(s, k, u):
        """Lower edge of course k, uneven from bundle to bundle; the first one is the eave."""
        if k == 0: return 0. * np.asarray(u)
        if k >= s.nc: return 0. * np.asarray(u) + 1.02
        q = s.ring(u, k * 3.3); return s.tk[k] + (s.tk[1] - s.tk[0]) * (.20 * noise(q, .8, 5 + k) + .11 * noise(q, 3.7, 6 + k) + .07 * noise(q, 9, 9 + k))

    def rise(s, k, u, t, sl=None):
        """Course k at (u, t): height over the bed, metres above its own lip, metres below the next lip."""
        sl = s.slope(u) if sl is None else sl; a, b = (t - s.edge(k, u)) * sl, (s.edge(k + 1, u) - t) * sl; f = np.clip(a / np.maximum(a + b, .05), 0, 1)
        h = (np.interp(a, [0, .018, .07], [.026, .054, .060]) if k else .046) * (1 - .80 * smooth(.08, .95, f)) * (1 + .26 * noise(s.ring(u, k + t * 2), 3.2, 40 + k, 2)); return h - .16 * np.maximum(0, -b - .04), a, b

    def bump(s, P, u, t):
        d = .014 * noise(P, 2.6, s.seed + 11, 2) + .007 * noise(P, 9., s.seed + 13); L = s.round_at(np.clip(t, 0, 1))
        for v in s.vr: d = d - .024 * np.exp(-((((u - v + .5) % 1. - .5) * L) / .055) ** 2)                                            # the net bites into the straw
        for h in s.hr: d = d - .024 * np.exp(-((t - h) * 2.4 / .055) ** 2)
        return d

    def groove(s, u, t):
        """1 on open straw, dark along both sides of a rope."""
        d = np.full(np.shape(u), 9.); L = s.round_at(np.clip(t, 0, 1))
        for v in s.vr: d = np.minimum(d, np.abs((u - v + .5) % 1. - .5) * L)
        for h in s.hr: d = np.minimum(d, np.abs(t - h) * 2.4)
        return 1 - .40 * np.exp(-(d / .042) ** 2)

    def skin(s, u, t, lift=0.):
        """Topmost straw surface at (u, t), and its normal."""
        u, t = np.broadcast_arrays(np.asarray(u, float), np.asarray(t, float)); u, t = u.ravel(), t.ravel(); P = s.base(u, t); N = s.nrm(u, t); h = np.full(len(u), -1.); sl = s.slope(u)
        for k in range(s.nc): hk, a, b = s.rise(k, u, t, sl); h = np.where((a >= 0) & (b > -.10), np.maximum(h, hk), h)
        return P + N * (np.where(h < -.5, 0, h) + s.bump(P, u, t) + lift)[:, None], N

    def taut(s, u, t, lift=.004):
        """Rope line over the straw: upper envelope of the surface, smoothed."""
        P0 = s.base(u, t); S, N = s.skin(u, t); h = ((S - P0) * N).sum(1); q = np.pad(h, 1, mode='edge'); h = np.max([q[i:len(q) - 2 + i] for i in range(3)], 0); q = np.pad(h, 1, mode='edge'); h = np.mean([q[i:len(q) - 2 + i] for i in range(3)], 0); return P0 + N * (h + lift)[:, None]

    def tint(s, P, u, t, k=None, moss=1.):
        """Weather: silver where the sun gets at it, brown in the damp, whole bundles of new straw, moss low down and in the lee of the kitchen roof."""
        u = np.asarray(u) % 1.; k = np.clip(np.searchsorted(s.tk, t, 'right') - 1, 0, s.nc - 1) if k is None else np.full(len(u), k); a = noise(P, .75, s.seed + 21, 3); b = noise(P, 2.4, s.seed + 22, 2); c = noise(P * (1, 1, 2), 12, s.seed + 23)
        old = smooth(-.30, .55, a + .3 * b + .22 * (.45 - t))[:, None]; C = s.SILVER * (1 - old) + s.OLD * old
        x = u * s.round_at(s.tk[k]) / .31 + k * .37; i = np.floor(x); f = x - i; v = _h(i, k, 0 * k, 5); w = _h(i + 1, k, 0 * k, 5); v = v + (w - v) * smooth(.80, 1., f); C = C * (.80 + .26 * v + .05 * b + .05 * c)[:, None]                 # laid bundle by bundle
        for kf, u0, u1 in s.fresh: m = (k == kf) * smooth(u0 - .002, u0 + .002, u + .020 * (v - .5)) * smooth(u1 + .002, u1 - .002, u + .020 * (v - .5)); C = C * (1 - m[:, None]) + s.GOLD * (.86 + .16 * v + .05 * c)[:, None] * m[:, None]
        lee = np.exp(-((u - .79) / .055) ** 2) + smooth(.40, .30, u) + smooth(.86, .95, u); m = smooth(.18, .62, noise(P, 1.05, s.seed + 31, 3) + .42 * lee + .42 * smooth(.42, .0, t) - .10 + .22 * c)[:, None] * moss * .85; return C * (1 - m) + s.MOSS * (1 + .3 * c)[:, None] * m

    def columns(s, k):
        """Course columns: even spacing plus three across every rope groove; three times wider apart where nobody looks."""
        L = s.round_at(s.tk[k]); a, b = s.seen; n = int(L * (b - a) / .088); m = max(4, int(L * (1 - b + a) / .24)); u = np.unique(np.concatenate([np.linspace(a, b, n + 1), (np.linspace(b, 1 + a, m + 1)) % 1., [0, 1]])); g = np.array([-.05, 0, .05]) / L
        x = np.concatenate([v + g for v in s.vr if a < v < b]) if len(s.vr) else np.zeros(0); d = np.min(np.abs(u[:, None] - x[None]), 1) if len(x) else 9.; return np.sort(np.concatenate([u[(d > g[2] * .62) | (u == 0) | (u == 1)], x[(x > .001) & (x < .999)]]))

    # ---- eave: the top straw falls over the edge, older layers show below it, each under a curtain of loose ends
    def section(s, u):
        """Profile rows from the last straw of the slope to the underside, (rows, n, 3), with vertex tone, shading normal and the index of each layer's lip.
        The faces behind the curtains are undercuts: dark, and lit from the front only, so that the fire below does not pick them out."""
        A, _ = s.skin(u, 0 * u); on = s.out(u); q = s.ring(u); T_ = norm(s.base(u, 0 * u) - s.base(u, 0 * u + .04)); al = np.arcsin(np.clip(-T_[:, 2], 0, 1)); turn = lambda h: on * np.sin(h)[:, None] + UP * np.cos(h)[:, None]; rows, tone, nr, lips = [A], [1.], [turn(al)], []; p = A; n = 6; R_ = .150
        for i in range(n): h = al + (np.radians(84) - al) * (i + .5) / n; p = p + (on * np.cos(h)[:, None] - UP * np.sin(h)[:, None]) * (R_ * (np.radians(84) - al) / n)[:, None]; rows.append(p); tone.append((1., 1., .95, .86, .76, .66)[i]); nr.append(turn(h))
        for j in range(3):
            d = (.075, .092, .088)[j] + .018 * noise(q + 7 * j, 1.4, 60 + j, 2) + .012 * noise(q + j, 7, 64 + j); f = (.0, .008, .004)[j]; rows += [p + (on * f - UP) * (d * .5)[:, None], p + (on * f * 1.6 - UP) * d[:, None]]; tone += [(.56, .48, .46)[j], (.50, .45, .43)[j]]; nr += [on + UP * .10, on + UP * .02]; lips.append(len(rows) - 1)
            p = rows[-1] - on * (.040 + .010 * noise(q - j, 2.5, 66 + j))[:, None] + UP * .018; rows.append(p); tone.append(.42); nr.append(on)
        s.bottom = rows[lips[-1]]; return rows, tone, nr, lips, on

    def eave(s, o, u, in_, up_):
        rows, tone, nr, lips, on = s.section(u); r = RNG(s.seed + 3); p = rows[-1]; soff = [p - on * in_ * .5 + UP * up_ * .5, p - on * in_ + UP * up_]; G = np.stack(rows + soff, 1); G[-1] = G[0]; n, m = G.shape[:2]; N = np.stack(nr + [on * .25 - UP] * 2, 1)
        v = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1)], 1); U = np.stack([np.broadcast_to((u * s.per / 1.6)[:, None], (n, m)), -v / 1.6 + .3], -1); C = s.tint(G.reshape(-1, 3), np.repeat(u, m), np.full(n * m, .02), 0, .6) * np.tile(tone + [.46, .42], n)[:, None]; o.add(STRAW, sheet(G, U, True), col=C, N=N.reshape(-1, 3))
        S = np.stack(rows); I = lambda k, q: np.stack([np.interp(q % 1, u, S[k][:, i]) for i in range(3)], -1); s.eave_bottom = lambda q: I(lips[-1], q); s.fall = lambda q: np.stack([I(k, q) for k in range(lips[0] + 1)], -2)
        for j, (per_m, beyond) in enumerate(((17., (.03, .11)), (14., (.02, .09)), (13., (.02, .10)))):           # three curtains, each about three cards deep
            q = s.spread(per_m, s.per, r); k = len(q); wd = r.uniform(.16, .27, k); top = (2, lips[0] + 1, lips[1] + 1)[j]; ids = [top, (top + lips[j] + 1) // 2, lips[j]] if j == 0 else [top, lips[j] - 1, lips[j]]
            lf = np.array([.002, .012, .018]) if j == 0 else np.array([-.004, .012, .018]); q2 = q[:, None] + wd[:, None] * np.array([-.5, .5]) / s.per; on2 = s.out(q2.ravel()).reshape(k, 2, 3); X = np.stack([I(i, q2.ravel()).reshape(k, 2, 3) + on2 * l for i, l in zip(ids, lf)], 1); X[:, 0] -= UP * r.uniform(0, .05, (k, 1, 1)); e = r.uniform(*beyond, k)[:, None, None]
            tip = X[:, 2] - UP * e + on2 * r.uniform(-.03, .010, (k, 1, 1)); V = np.concatenate([X, tip[:, None]], 1); V += s.along(q)[:, None, None] * (np.linspace(0, 1, 4)[None, :, None, None] * r.normal(0, .022, (k, 1, 1, 1))) + on2[:, None] * r.uniform(0, .008, (k, 1, 1, 1)); Nn = norm(np.broadcast_to(on2[:, None], V.shape) + UP * np.array([.60, .40, .20, .08])[None, :, None, None])
            C = s.tint(V.reshape(-1, 3), np.repeat(q, 8), np.full(k * 8, .02), 0, .6).reshape(k, 4, 2, 3) * np.array(((1., .98, .96, 1.), (.58, .74, .84, .90), (.52, .64, .74, .80))[j])[None, :, None, None] * r.uniform(.84, 1.08, (k, 1, 1, 1)); strips(o, V, s.seed + 80 + j, C, Nn)
        q = s.spread(6., s.per, r); k = len(q); on2 = s.out(q); al = s.along(q); P = np.where((r.random(k) < .55)[:, None], I(lips[0] - 1, q), I(lips[1] - 1, q)); d = on2 * r.uniform(.05, .45, (k, 1)) - UP + al * r.normal(0, .22, (k, 1))       # wisps that break the outline
        cards(o, P, d, al, norm(on2 + UP * .2), r.uniform(.06, .11, k), r.uniform(.14, .24, k), s.seed + 99, kind='fringe', curl=-UP * r.uniform(.0, .04, (k, 1)), mat=FRINGE, col=s.tint(P, q, np.full(k, .02), 0, .6) * r.uniform(.8, 1.05, (k, 1)))

    def build(s, o, vropes=(), hropes=(), soffit=(1.25, .32), stones=()):
        r = RNG(s.seed); s.vr, s.hr = list(vropes), list(hropes); mix = lambda a, b, f: a + (b - a) * f
        for k in range(s.nc):
            u = s.columns(k); lo, nx = s.edge(k, u), s.edge(k + 1, u); sl = s.slope(u); e = 1 / sl; n = len(u); up = lo + (.07 if k else .0) * e; low = nx - .095 * e if k < s.nc - 1 else np.full(n, .97)
            T_ = ([lo, lo + .018 * e] if k else []) + [up, mix(up, low, .36), mix(up, low, .70), low] + ([nx - .035 * e, nx + .02 * e, nx + .12 * e] if k < s.nc - 1 else [np.full(n, 1.)])
            for h in s.hr:
                if s.tk[k] < h < s.tk[k + 1]: T_ += [np.full(n, h + d) for d in (-.020, 0, .020)]
            T_ = np.sort(np.stack(T_, 1), 1); m = T_.shape[1]; uu, t = np.repeat(u, m), T_.ravel(); P = s.base(uu, t); N = s.nrm(uu, t); h, a, b = s.rise(k, uu, t, np.repeat(sl, m)); G = (P + N * (s.bump(P, uu, t) + h)[:, None]).reshape(n, m, 3)
            light = (.88 + .12 * np.exp(-np.maximum(a, 0) / .13)) * (1 - .26 * np.exp(-np.maximum(b, 0) / .034)) * (np.interp(a, [0, .018], [.66, 1.]) if k else 1.); C = s.tint(P, uu, t, k) * (light * s.groove(uu, t))[:, None]
            dn = norm(s.base(uu, t - .03) - s.base(uu, t + .03)); N = norm(N + dn * (.75 * np.exp(-np.maximum(a, 0) / .022) if k else 0 * a)[:, None] + (dn * noise(P, 7, s.seed + 50)[:, None] + s.along(uu) * noise(P, 6, s.seed + 51)[:, None]) * .16)     # lips round over, but never look down: the fire must not find them
            if k:                                                        # straw ends turned under the lip
                q = s.base(u, lo + .05 * e) - s.nrm(u, lo) * .012; G = np.concatenate([q[:, None], G], 1); C = np.concatenate([.42 * C.reshape(n, m, 3)[:, :1], C.reshape(n, m, 3)], 1).reshape(-1, 3); N = np.concatenate([norm(N.reshape(n, m, 3)[:, :1] * (1, 1, .3)), N.reshape(n, m, 3)], 1).reshape(-1, 3); m += 1
            if k == s.nc - 1: G = np.concatenate([G, np.stack([G[:, -1, 0], np.full(n, s.cy), G[:, -1, 2] + .03], -1)[:, None]], 1); C = np.concatenate([C.reshape(n, m, 3), C.reshape(n, m, 3)[:, -1:]], 1).reshape(-1, 3); N = np.concatenate([N.reshape(n, m, 3), N.reshape(n, m, 3)[:, -1:]], 1).reshape(-1, 3); m += 1   # closed under the braid
            G[-1] = G[0]; v = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1)], 1); c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G[:, m // 2], axis=0), axis=1))]); f = r.random(2) if k else np.array([0, .3])
            if k == 0: c = u * s.per                                      # runs on over the eave without a seam
            o.add(STRAW, sheet(G, np.stack([np.broadcast_to(c[:, None] / 1.6 + f[0], (n, m)), v / 1.6 + f[1]], -1)), col=C, N=N.reshape(-1, 3))
            if k: s.shag(o, k, r)
        s.eave(o, s.columns(0), *soffit); s.heights(); s.braid(o); s.ends(o, r); s.net(o, r); s.weights(o, stones); return s

    def shag(s, o, k, r):
        """Loose straw over the lip of a course. Every vertex lies on the straw below and takes its colour, the tips a little paler."""
        L = s.round_at(s.tk[k]); q = s.spread(12., L, r); m = len(q); e = s.edge(k, q); sl = s.slope(q); a = np.stack([r.uniform(.11, .20, m), np.full(m, .055), np.full(m, .004), -r.uniform(.025, .105, m)], 1); t = e[:, None] + a / sl[:, None]; wd = r.uniform(.15, .27, m) / L; f = np.linspace(0, 1, 4)
        if len(s.vr): d = (q[:, None] - np.array(s.vr)[None] + .5) % 1. - .5; i = np.abs(d).argmin(1); d = d[np.arange(m), i]; gap = wd * .5 + .014 / L; q = q + np.where(np.abs(d) < gap, np.where(d < 0, -1, 1) * (gap - np.abs(d)), 0)      # combed apart by the ropes, which stay in sight
        T_ = np.broadcast_to(t[..., None], (m, 4, 2)).ravel(); Q = (q[:, None, None] + wd[:, None, None] * np.array([-.5, .5]) + (r.normal(0, .045, m) / L)[:, None, None] * f[None, :, None]).ravel(); P = s.base(Q, T_); N = s.nrm(Q, T_); own = s.rise(k, Q, np.maximum(T_, np.repeat(e, 8)))[0] + s.bump(P, Q, T_); below, _ = s.skin(Q, T_); hb = ((below - P) * N).sum(1); j = np.tile(np.repeat([0, 1, 2, 3], 2), m)
        h = np.where(j < 3, own + np.array([-.004, .007, .010, 0])[j], np.maximum(hb + .012, own * .52)); P = (P + N * h[:, None]).reshape(m, 4, 2, 3); C = s.tint(P.reshape(-1, 3), np.repeat(q, 8), np.repeat(e, 8), k).reshape(m, 4, 2, 3) * np.array([.84, .96, 1.04, 1.08])[None, :, None, None] * r.uniform(.84, 1.10, (m, 1, 1, 1)); strips(o, P, s.seed + k, C, N.reshape(m, 4, 2, 3))

    # ---- rope net
    @staticmethod
    def lie(g, P, N, low=.30):
        """Normals of a tube that lies on the roof, turned so that none looks down: its underside presses into the straw and must not catch the light of a fire below the eaves."""
        m = len(g[0]) // len(P); d = norm(g[0] - np.repeat(P, m, 0)); N = np.repeat(np.broadcast_to(norm(np.atleast_2d(np.asarray(N, float))), P.shape), m, 0); q = (d * N).sum(1, keepdims=True); return norm(d + N * (np.maximum(q, low + .35 * q) - q))

    def rope(s, o, P, rad, col, N=None, sides=5):
        """Twisted straw rope, greyed like the roof; dark on the side that presses into the straw. N: surface normals along it."""
        P = np.asarray(P, float); g = tube(P, rad, sides, caps=False); m = sides + 1; L = np.repeat(np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]), m); U = np.stack([np.tile(np.linspace(0, 2 * np.pi * rad, m), len(P)) + L * .75, L], 1) / 1.6 + RNG(int(abs(P[0, 0]) * 1e4)).random(2)
        d = norm(g[0] - np.repeat(P, m, 0)); C = np.outer(1. if N is None else .50 + .50 * smooth(-.7, .35, (d * np.repeat(np.broadcast_to(N, P.shape), m, 0)).sum(1)) * np.ones(len(d)), np.asarray(col) * np.ones(3)); o.add(STRAW, (g[0], g[1], U), col=C, N=None if N is None else s.lie(g, P, N))

    def pole_at(s, q): return s.eave_bottom(q) - s.out(q) * .055 - UP * .010

    def net(s, o, r):
        """Straw rope: over the ridge, down the slope, round the eave and lashed to a pole that runs under it."""
        pr = .021; col = lambda: np.array([1., .985, .955]) * r.uniform(.84, 1.) if r.random() > .14 else np.array([1., .84, .58]) * r.uniform(.85, 1.)          # one in seven is a new repair
        for i in range(4):                                               # four long poles, overlapping at the corners
            a = np.linspace(i / 4 + .095, i / 4 + .385, 34) - .115; P = s.pole_at(a) + UP * (.010 * np.sin(np.linspace(0, 9, 34) + i) + (i % 2) * .030)[:, None]; o.add('RB_wood_old', tube(P, np.linspace(pr * 1.1, pr * .8, 34), 7, lump=.05, seed=i, off=(.13 * i, .3)), col=(.90, .78, .60))
        for v in s.vr:
            x, y = s.base(np.array([v]), np.array([.90]))[0, :2]; end = abs(y - s.cy) < .42; t = np.linspace(.60 if end else .885, 0, 15 if end else 21); uv = v + .012 * np.sin(t * 7 + v * 90) * t * (1 - t); P = s.taut(uv, t, .006 + .015 * smooth(.12, 0, t)); N = s.nrm(uv, t)
            if not end: w = np.sign(y - s.cy); yy = np.concatenate([np.linspace(.0, .74, 9), [.80]]) * w; X = np.stack([np.full(10, x), s.cy + yy], 1); H = np.stack([X[:, 0], X[:, 1], s.crown(X[:, 0], X[:, 1]) + np.append(np.full(9, .090), .05)], 1); keep = np.abs(P[:, 1] - s.cy) > .86; P = np.concatenate([H, P[keep]]); N = np.concatenate([np.tile([0, w * .4, .9], (10, 1)), N[keep]])                                    # across the braid
            q = np.array([v]); F_ = s.fall(q)[0]; on, al = s.out(q)[0], s.along(q)[0]; F_ = F_[1:] + on * .026 + UP * np.linspace(.018, 0, len(F_) - 1)[:, None]; c = s.pole_at(q)[0] + UP * .012
            h = np.linspace(.2, 2 * np.pi * 2.2 + .2, 13); wr = c + (on * np.cos(h)[:, None] - UP * np.sin(h)[:, None]) * (pr + .011) + al * np.linspace(-.022, .026, 13)[:, None]; L = r.uniform(.05, .11); tail = np.stack([wr[-1] - UP * .03, wr[-1] - UP * L + on * r.normal(0, .015) + al * r.normal(0, .02)]); P = np.concatenate([P[:-1], F_, wr, tail]); N = np.concatenate([N[:-1], np.tile(on * .8 + UP * .4, (len(F_) + 15, 1))])
            s.rope(o, P, .0135, col(), norm(N), 5 if s.seen[0] < v < s.seen[1] else 3)
        for h in s.hr:                                                    # closed rings, tied where they cross
            n = int(s.round_at(h) / .13); u = np.linspace(0, 1, n + 1); P = s.taut(u, h + 0 * u, .002); P[-1] = P[0]; s.rope(o, P, .0140, col(), s.nrm(u, h + 0 * u))
            for v in s.vr:
                if s.seen[0] < v < s.seen[1] and h < .6: q = np.array([v]); c, N = s.taut(np.array([v, v, v]), np.array([h] * 3), .016)[1], s.nrm(q, np.array([h]))[0]; al = s.along(q)[0]; dn = np.cross(N, al); [s.rope(o, np.array([c + al * .034 * k + dn * .028, c + N * .014, c - al * .034 * k - dn * .028]), .0105, (.80, .78, .74), None, 4) for k in (-1, 1)]

    def weights(s, o, us):
        """Stones slung from the pole."""
        r = RNG(s.seed + 7)
        for i, v in enumerate(us):
            q = np.array([v]); c = s.pole_at(q)[0]; on = s.out(q)[0]; L = r.uniform(.07, .13); z = np.array([r.uniform(.17, .21), r.uniform(.10, .13), r.uniform(.12, .15)]); a = np.linspace(0, 2 * np.pi, 15); b = c - UP * (L + z[2] / 2) + on * .01; X = T(*b) @ rot('z', r.uniform(0, 3)); g = stone(z, 400 + i, 3, square=.85); o.add('RB_rock_field', g, X, col=np.array([.62, .60, .57]) * r.uniform(.9, 1.1))
            s.rope(o, np.array([c + UP * .03, c - UP * .03, b + UP * (z[2] / 2 + .012)]), .0095, .9)
            for f in ((1, 0), (0, 1)): s.rope(o, xform(X, np.stack([np.cos(a) * z[0] * .52 * f[0], np.cos(a) * z[1] * .52 * f[1], np.sin(a) * z[2] * .52], 1)), .0085, .85, None, 4)

    # ---- ridge
    def heights(s):
        """Height field of the finished straw, for things that lie on the roof."""
        from scipy.interpolate import LinearNDInterpolator as LI
        u, t = np.meshgrid(np.linspace(0, 1, 180, False), np.linspace(.40, 1, 30), indexing='ij'); P, _ = s.skin(u.ravel(), t.ravel()); P[:, :2] += np.random.default_rng(0).normal(0, 1e-5, (len(P), 2)); f = LI(P[:, :2], P[:, 2], fill_value=-9.); s.top = lambda x, y: f(np.stack([np.ravel(x), np.ravel(y)], -1)).reshape(np.shape(x))
        line = np.linspace(-s.rl, s.rl, 40); zz = s.zr - .055 * (1 - (line / s.rl) ** 2) + .022 * line / s.rl; s.rz = lambda x: np.interp(np.asarray(x) - s.cx, line, zz) + .055 + .016 * noise(np.stack([np.ravel(x) + 4, 0 * np.ravel(x), 0 * np.ravel(x)], -1), 1.4, 3).reshape(np.shape(x))

    def crown(s, x, y):
        """Surface that the braid lies on: a round ridge falling into the slopes, drooping past both ends."""
        x, y = np.asarray(x, float), np.asarray(y, float); e = np.maximum(np.abs(x - s.cx) - (s.rl - .06), 0); d = np.hypot(e, np.maximum(np.abs(y - s.cy) - .02, 0)); return np.maximum(s.top(x, y), s.rz(np.clip(x, s.cx - s.rl, s.cx + s.rl)) - .22 * d - 1.35 * d ** 2)

    def sheaf_on(s, o, x0, d, L, w, lift, tone, r, seen=True, back=.07, tip=.70):
        """One slanting sheaf of the braid: starts beyond the spine, follows the crown along plan direction d and frays out."""
        d = np.asarray(d, float); q = np.linspace(-back, L, 9 if seen else 5); X = np.stack([x0 + d[0] * q, s.cy + d[1] * q], 1); f = np.linspace(0, 1, len(q)); z = s.crown(X[:, 0], X[:, 1]) + lift * (1 - .6 * f) + w * .42; P = np.column_stack([X, z]); C = np.outer(np.interp(f, [0, .10, .25, .8, 1], [.60, .84, 1., 1., .92]), tone); m = 9 if seen else 5
        g = tube(P, w * np.interp(f, [0, .15, .4, .8, 1], [.62, .95, 1., .45 + .5 * tip / .7, tip]), m - 1, uv=1.6, off=r.random(2), ell=(1., .62), up=(0, 0, 1.), caps=False); th = np.tile(np.linspace(0, 2 * np.pi, m), len(q)); side = np.abs(np.cos(th)); sky = norm(np.array([0, .45 * np.sign(d[1] + 1e-6), 1.])[None])[0]; N = norm(norm(g[0] - np.repeat(P, m, 0)) * (1, 1, 1.) + sky * 1.1); o.add(STRAW, g, col=np.repeat(C, m, 0) * (1 - .50 * side ** 3.)[:, None], N=N, lift=.05)                  # valleys between sheaves stay dark; lit as a whole by the sky
        t = norm(P[-1] - P[-2]); a = norm(np.cross(t, UP)); return P[-1], t, a

    def braid(s, o):
        """용마름: sheaves plaited along a spine, slanting down both slopes like feathers and fanning out over the hips."""
        r = RNG(s.seed + 5); L = s.rl - .02; pitch = .150; n = int(2 * L / pitch); ends = []
        new = np.array([1., .91, .71])                                    # younger than the field: laid when the ridge last leaked
        for sd in (-1, 1):
            for i in range(n + 1):
                x = s.cx - L - .25 + 2 * L * i / n + r.normal(0, .010); lean = .66 + r.normal(0, .03); d = np.array([np.sin(lean), sd * np.cos(lean)]); c = smooth(-.1, .6, noise(np.array([[x * 1.3, sd, 0]]), 1., 8)[0]); tone = np.minimum(1, (new * (1 - c) + np.array([.98, .93, .82]) * c) * (r.uniform(.97, 1.06) if i % 2 else r.uniform(.78, .88))); ends.append((*s.sheaf_on(o, x, d, r.uniform(.80, .92), r.uniform(.070, .080), .016 * (i % 2), tone, r, sd < 0), tone, sd < 0))
        for sd in (-1, 1):                                               # both ends: the plait opens into a drooping fan, short over the smoke hole
            for i, a in enumerate(np.linspace(-1.36, 1.36, 19)):
                a = a + r.normal(0, .04); d = np.array([sd * np.cos(a), np.sin(a)]); ln = (.16 + .46 * smooth(.40, 1.25, abs(a))) * r.uniform(.92, 1.1); tone = new * r.uniform(.74, 1.); ends.append((*s.sheaf_on(o, s.cx + sd * (L - .03), d, ln, r.uniform(.046, .056), .012 * (i % 2) - .004, tone, r, True, .05, .34), tone, True))
        for k in range(2):                                               # ragged ends, two cards to a sheaf
            E = [e for e in ends if e[4] or k == 0]; m = len(E); P, t, a = (np.array([e[j] for e in E]) for j in range(3)); col = np.array([e[3] for e in E]); t = norm(t + a * r.normal(0, .14, (m, 1)) - UP * .10 * r.random((m, 1))); N = norm(np.cross(a, t)); N = N * np.sign(N[:, 2:]); root = P - t * r.uniform(.05, .11, (m, 1)) + N * (.022 + .008 * k) + a * r.normal(0, .02, (m, 1))
            cards(o, root, t, a, N, r.uniform(.12, .17, m), r.uniform(.16, .24, m), s.seed + 200 + k, mat=FRINGE, curl=-N * r.uniform(.01, .04, (m, 1)), col=col * r.uniform(.66, .84, (m, 1)))
        x = np.arange(s.cx - L - .10, s.cx + L + .10, .036)               # the spine: two fat strands wound round each other
        for j in (0, 1): h = x * 2 * np.pi / .27 + np.pi * j; P = np.stack([x, s.cy + .036 * np.sin(h), s.crown(x, 0 * x + s.cy) + .062 + .022 * np.cos(h)], 1); g = tube(P, .043 * np.interp(np.abs(x - s.cx), [L - .15, L + .10], [1, .45]), 7, uv=1.6, off=r.random(2), caps=False); o.add(STRAW, g, col=new * (1., .82)[j], lift=.05, N=s.lie(g, P, UP))
        for sd in (-1, 1):                                               # binding ropes along the braid
            for q in (.30, .58): x = np.linspace(s.cx - L, s.cx + L, 46); y = s.cy + sd * (q + .010 * np.sin(x * 9)); s.rope(o, np.stack([x, y, s.crown(x, y) + .088 + .006 * np.cos(x * 60)], 1), .0115, (.92, .90, .86), (0, sd * .4, .9))

    def ends(s, o, r):
        """까치구멍: a smoke hole under each end of the ridge, latticed with sticks, straw rolls down the hips on both sides of it."""
        for sd in (-1, 1):
            side = .25 if sd < 0 else .75; u0 = side; a = np.array([u0]); lo, _ = s.skin(a, np.array([s.HIP + .02])); hi, _ = s.skin(a, np.array([.93])); z0, z1 = lo[0, 2] + .015, hi[0, 2]; x = max(sd * lo[0, 0], sd * hi[0, 0]) * sd + sd * .012; cy = s.cy; h = z1 - z0
            q = np.linspace(0, np.pi, 17); arch = np.stack([np.full(17, x), cy + .31 * np.cos(q) * sd, z0 + h * np.sin(q) ** .8], 1); c = np.array([[x, cy, z0 + h * .4]]); V = np.concatenate([arch, c]); F = np.stack([np.arange(17), (np.arange(17) + 1) % 17, np.full(17, 17)], 1); o.add('RB_ceramic_onggi', crock_flat((V, F, V[:, 1:]), 'iron'), col=(.44, .38, .33), N=np.tile([sd * 1., 0, 0], (18, 1)))
            for k in range(8): y = cy - .252 + .072 * k; o.add('RB_wood_old', tube(np.array([(x + sd * .020, y + r.normal(0, .006), z0 - .02), (x + sd * .024, y + r.normal(0, .006), z0 + h * np.sqrt(max(.1, 1 - ((y - cy) / .31) ** 2)) + .02)]), .0095, 5), col=(.98, .86, .68))
            ring = np.concatenate([arch, arch[:1]]) + (sd * .012, 0, 0); o.add(STRAW, tube(spline(ring, 44), .034, 7, uv=1.6, lump=.10, caps=False), col=np.array([1., .90, .72]) * .84)
            for e in (-1, 1):                                                # hip rolls
                k = s.corner(sd, e); t = np.linspace(.99, .42, 12); P = s.taut(np.full(12, k), t, -.014); C = s.tint(P, np.full(12, k), t); g = tube(spline(P, 22), np.interp(np.linspace(0, 1, 22), [0, .1, .6, 1], [.040, .066, .054, .016]), 9, uv=1.6, lump=.16, seed=int(sd * 2 + e) + 9); o.add(STRAW, g, col=C.mean(0) * r.uniform(.96, 1.04))

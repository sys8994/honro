"""Layered rice-straw roof (이엉) on a hipped, round-cornered plan, with plaited ridge (용마름), rope net and tie poles."""
from kit import *

STRAW, FRINGE, LEAF = 'RB_thatch_straw', 'RB_thatch_fringe', 'RB_foliage_straw'
UP = np.array([0, 0, 1.])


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
    n, m = V.shape[:2]; r = np.random.default_rng(seed); ce = np.array([CELL['foliage'][k] for k in CELL['foliage'] if k.startswith('fringe')]); ce = ce[r.integers(len(ce), size=n)]; fl = r.random(n) < .5
    u = np.where(fl[:, None], ce[:, [0, 2]], ce[:, [2, 0]]); v = ce[:, 3:4] + (ce[:, 1:2] - ce[:, 3:4]) * np.linspace(0, 1, m)[None]; U = np.stack([np.broadcast_to(u[:, None], (n, m, 2)), np.broadcast_to(v[..., None], (n, m, 2))], -1)
    k = np.arange(n)[:, None, None] * m * 2 + (np.arange(m - 1)[:, None] * 2 + np.array([0, 2, 3, 1])); o.add(FRINGE, (V.reshape(-1, 3), k.reshape(-1, 4), U.reshape(-1, 2)), col=col.reshape(-1, 3), N=N.reshape(-1, 3), lift=lift)


class Thatch:
    """u runs once round the eave (0 = middle of the back, .5 = middle of the front, left side in between), t from eave 0 to ridge 1."""
    W = np.array([-.035, .0, .09, .26, .48, .74, 1.]); OF = np.array([-.026, .018, .036, .035, .027, .015, -.012])   # one course: position along it, height over the bed

    TOP, HIP = .26, .64                                                   # half width of the blunt ridge under the braid; height at which the hips turn into an upright end

    def __init__(s, cx, cy, hx, hy, rl, ze, zr, r=1., seed=0, courses=8, bulge=.20, sags=(), posts=(), notch=None):
        s.__dict__.update(cx=cx, cy=cy, hx=hx, hy=hy, rl=rl, ze=ze, zr=zr, r=r, seed=seed, nc=courses, bulge=bulge, sags=sags, posts=np.array(posts), notch=notch, vr=[], hr=[])
        a, b, m = hx - r, hy - r, 400; t = np.linspace(0, 1, m); o = np.ones(m); Q, D = [], []
        def line(p, q, d): Q.append(np.outer(1 - t, p) + np.outer(t, q)); D.append(np.outer(o, d))
        def arc(p, a0): h = a0 + t * np.pi / 2; Q.append(np.outer(o, p)); D.append(np.stack([np.cos(h), np.sin(h)], 1))
        line((0, b), (-a, b), (0, 1)); arc((-a, b), np.pi / 2); line((-a, b), (-a, -b), (-1, 0)); arc((-a, -b), np.pi); line((-a, -b), (a, -b), (0, -1)); arc((a, -b), 1.5 * np.pi); line((a, -b), (a, b), (1, 0)); arc((a, b), 0); line((a, b), (0, b), (0, 1))
        Q, D = np.concatenate(Q), np.concatenate(D); P = Q + r * D; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); s.per = L[-1]; keep = np.concatenate([[True], np.diff(L) > 1e-9]); s.tab = (L[keep] / L[-1], Q[keep] / (a, b), D[keep]); s.tk = np.linspace(0, .965, courses + 1)

    def look(s, u): u = np.asarray(u) % 1.; q, Q, D = s.tab; i = lambda A, k: np.interp(u, q, A[:, k]); return i(Q, 0), i(Q, 1), i(D, 0), i(D, 1)
    def corner(s, kx, ky): """u of a plan corner""" ; d = np.abs(s.tab[2] - np.array([kx, ky]) * .7071).sum(1); return float(s.tab[0][np.argmin(d)])
    def out(s, u): _, _, x, y = s.look(u); return norm(np.stack([x, y, 0 * x], -1))
    def ring(s, u, k=0.): a = np.asarray(u) * 2 * np.pi; R = s.per / 6.2832; return np.stack([np.cos(a) * R, np.sin(a) * R, 0 * a + k], -1)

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

    def edge(s, k, u):
        """Ragged lower edge of course k; the first one is the eave."""
        if k == 0: return 0. * np.asarray(u)
        q = s.ring(u, k * 3.3); return s.tk[k] + (s.tk[1] - s.tk[0]) * (.26 * noise(q, .8, 5 + k) + .14 * noise(q, 3.7, 6 + k) + .08 * noise(q, 9, 9 + k))
    def reach(s, k): return s.tk[k + 1] + (s.tk[1] - s.tk[0]) * .62 if k < s.nc - 1 else 1.
    def loft(s, k, u, w): return np.interp(w, s.W, s.OF if k else np.maximum(s.OF, .030)) * (1 + .40 * noise(s.ring(u, k + w), 3.2, 40 + k, 2))

    def bump(s, P, u, t):
        d = .014 * noise(P, 2.6, s.seed + 11, 2) + .007 * noise(P, 9., s.seed + 13); L = s.per * (1 - .55 * np.clip(t, 0, 1))
        for v in s.vr: d = d - .020 * np.exp(-((((u - v + .5) % 1. - .5) * L) / .050) ** 2)                                            # the net bites into the straw
        for h in s.hr: d = d - .020 * np.exp(-((t - h) * 2.4 / .050) ** 2)
        return d

    def skin(s, u, t, lift=0.):
        """Topmost straw surface at (u, t), and its normal."""
        u, t = np.broadcast_arrays(np.asarray(u, float), np.asarray(t, float)); u, t = u.ravel(), t.ravel(); P = s.base(u, t); N = s.nrm(u, t); h = np.full(len(u), -1.)
        for k in range(s.nc): lo, hi = s.edge(k, u), s.reach(k); w = (t - lo) / (hi - lo); h = np.where((w >= 0) & (w <= 1), np.maximum(h, s.loft(k, u, w)), h)
        return P + N * (np.where(h < -.5, 0, h) + s.bump(P, u, t) + lift)[:, None], N

    def taut(s, u, t, lift=.004):
        """Rope line over the straw: upper envelope of the surface, smoothed."""
        P0 = s.base(u, t); S, N = s.skin(u, t); h = ((S - P0) * N).sum(1); q = np.pad(h, 1, mode='edge'); h = np.max([q[i:len(q) - 2 + i] for i in range(3)], 0); q = np.pad(h, 1, mode='edge'); h = np.mean([q[i:len(q) - 2 + i] for i in range(3)], 0); return P0 + N * (h + lift)[:, None]

    def tint(s, P, t, moss=1.):
        a = noise(P, .75, s.seed + 21, 3); b = noise(P, 2.4, s.seed + 22, 2); c = noise(P * (1, 1, 2), 12, s.seed + 23); old = smooth(-.35, .45, a + .25 * b)[:, None]
        C = np.array([1.05, .955, .80]) * (1 - old) + np.array([.84, .75, .63]) * old; C = C * (.95 + .07 * b + .06 * c)[:, None] * (.90 + .10 * smooth(0, .2, t))[:, None]
        m = smooth(.10, .55, noise(P, 1.05, s.seed + 31, 3) + .26 * (P[:, 1] - s.cy) / s.hy + .10 * (1 - t) + .22 * c)[:, None] * moss * .8; return C * (1 - m) + np.array([.62, .62, .40]) * (1 + .3 * c)[:, None] * m

    # ---- eave: rounded fall of the top straw, two older layers stepped back below it ----
    def section(s, u):
        """Profile rows from the last straw of the slope to the soffit, (rows, n, 3), with vertex tone and the index of each layer's lip."""
        A, N = s.skin(u, 0 * u); on = s.out(u); q = s.ring(u); T_ = norm(s.base(u, 0 * u) - s.base(u, 0 * u + .04)); al = np.arcsin(np.clip(-T_[:, 2], 0, 1)); rows, tone, lips = [A], [1.], []; p = A; n = 6; R_ = .150
        for i in range(n): h = al + (np.radians(84) - al) * (i + .5) / n; p = p + (on * np.cos(h)[:, None] - UP * np.sin(h)[:, None]) * (R_ * (np.radians(84) - al) / n)[:, None]; rows.append(p); tone.append(1.)
        for j in range(3):
            d = (.075, .088, .085)[j] + .018 * noise(q + 7 * j, 1.4, 60 + j, 2) + .012 * noise(q + j, 7, 64 + j); f = (.0, .012, .006)[j]; rows += [p + (on * f - UP) * (d * .5)[:, None], p + (on * f * 1.6 - UP) * d[:, None]]; tone += [.97 - .06 * j, .92 - .07 * j]; lips.append(len(rows) - 1)
            p = rows[-1] - on * (.052 + .012 * noise(q - j, 2.5, 66 + j))[:, None] + UP * .016; rows.append(p); tone.append(.62)
        s.bottom = rows[lips[-1]]; return rows, tone, lips, on

    def eave(s, o, u, in_, up_):
        rows, tone, lips, on = s.section(u); r = np.random.default_rng(s.seed + 3); p = rows[-1]; soff = [p - on * in_ * .5 + UP * up_ * .5, p - on * in_ + UP * up_]; G = np.stack(rows + soff, 1); G[-1] = G[0]; n, m = G.shape[:2]
        v = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1)], 1); U = np.stack([np.broadcast_to((u * s.per / 1.6)[:, None], (n, m)), -v / 1.6 + .3], -1); C = s.tint(G.reshape(-1, 3), np.full(n * m, .08), .45) * np.tile(tone + [.60, .55], n)[:, None]; o.add(STRAW, sheet(G, U, True), col=C)
        S = np.stack(rows); I = lambda k, q: np.stack([np.interp(q % 1, u, S[k][:, i]) for i in range(3)], -1); s.eave_bottom = lambda q: I(lips[-1], q); s.fall = lambda q: np.stack([I(k, q) for k in range(lips[0] + 1)], -2)
        for j, (per_m, beyond) in enumerate(((7.5, (.025, .085)), (6.5, (.015, .07)), (5.5, (.02, .09)))):        # loose ends over each lip, coloured like the lip
            k = int(s.per * per_m); q = (np.arange(k) + r.random(k)) / k; wd = r.uniform(.15, .27, k); top = {0: 3, 1: lips[0] + 1, 2: lips[1] + 1}[j]; ids = [top, (top + lips[j] + 1) // 2, lips[j]] if j == 0 else [top, lips[j] - 1, lips[j]]
            lf = np.array([.004, .010, .014]); q2 = q[:, None] + wd[:, None] * np.array([-.5, .5]) / s.per; on2 = s.out(q2.ravel()).reshape(k, 2, 3); X = np.stack([I(i, q2.ravel()).reshape(k, 2, 3) + on2 * l for i, l in zip(ids, lf)], 1); e = r.uniform(*beyond, k)[:, None, None]
            tip = X[:, 2] - UP * e + on2 * r.uniform(-.02, .012, (k, 1, 1)); V = np.concatenate([X, tip[:, None]], 1); V += s.along(q)[:, None, None] * (np.linspace(0, 1, 4)[None, :, None, None] * r.normal(0, .02, (k, 1, 1, 1))); Nn = norm(np.broadcast_to(on2[:, None], V.shape) + UP * np.array([.55, .35, .1, 0])[None, :, None, None] * (1 if j == 0 else .4))
            C = s.tint(V.reshape(-1, 3), np.full(k * 8, .08), .45).reshape(k, 4, 2, 3) * np.array([1, .98, .95, .90])[None, :, None, None] * (.97 - .06 * j) * r.uniform(.90, 1.06, (k, 1, 1, 1)); strips(o, V, s.seed + 80 + j, C, Nn)
        k = int(s.per * 7); q = r.random(k); on2 = s.out(q); al = s.along(q); P = np.where((r.random(k) < .55)[:, None], I(lips[0] - 1, q), I(lips[1] - 1, q)); d = on2 * r.uniform(.05, .55, (k, 1)) - UP + al * r.normal(0, .22, (k, 1))       # wisps that break the outline
        cards(o, P, d, al, norm(on2 + UP * .2), r.uniform(.07, .13, k), r.uniform(.10, .20, k), s.seed + 99, kind='tuft', curl=-UP * r.uniform(.0, .04, (k, 1)), mat=FRINGE, col=s.tint(P, np.full(k, .08), .45) * 1.25 * r.uniform(.9, 1.05, (k, 1)))

    def along(s, u): d = s.out(u); return np.stack([-d[:, 1], d[:, 0], 0 * d[:, 0]], -1)

    def columns(s, k):
        """Course columns: even spacing plus three across every rope groove."""
        n = int(s.per * (1 - .55 * s.tk[k]) / .085); u = np.linspace(0, 1, n + 1); g = np.array([-.05, 0, .05]) / (s.per * (1 - .55 * s.tk[k])); x = np.concatenate([v + g for v in s.vr]) if len(s.vr) else np.zeros(0); d = np.min(np.abs(u[:, None] - x[None]), 1) if len(x) else 9.
        return np.sort(np.concatenate([u[(d > g[2] * .62) | (u == 0) | (u == 1)], x[(x > .001) & (x < .999)]]))

    def build(s, o, vropes=(), hropes=(), soffit=(1.25, .32), stones=()):
        r = np.random.default_rng(s.seed); s.vr, s.hr = list(vropes), list(hropes)
        for k in range(s.nc):
            u = s.columns(k); lo, hi = s.edge(k, u), s.reach(k); w = s.W if k else s.W[1:]; n = len(u); extra = [(h + e - s.tk[k]) / (hi - s.tk[k]) for h in s.hr for e in (-.02, 0, .02) if s.tk[k] + .3 * s.tk[1] < h < s.tk[min(k + 1, s.nc)] + .3 * s.tk[1]]
            w = np.sort(np.concatenate([[x for x in w if min([abs(x - e) for e in extra] + [9]) > .05], extra])); m = len(w); uu = np.repeat(u, m); t = (lo[:, None] + w * (hi - lo[:, None])).ravel(); ww = np.tile(w, n); P = s.base(uu, t); N = s.nrm(uu, t); G = (P + N * (s.bump(P, uu, t) + s.loft(k, uu, ww))[:, None]).reshape(n, m, 3); G[-1] = G[0]
            if k == s.nc - 1: G = np.concatenate([G, np.stack([G[:, -1, 0], np.full(n, s.cy), G[:, -1, 2] + .03], -1)[:, None]], 1); m += 1; w = np.append(w, 1.); ww = np.tile(w, n); t = np.minimum(np.repeat(lo, m) + ww * np.repeat(hi - lo, m), 1); P = G.reshape(-1, 3)   # closed under the braid
            v = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1)], 1); c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G[:, m // 2], axis=0), axis=1))]); f = r.random(2) if k else np.array([0, .3])
            if k == 0: c = u * s.per                                      # runs on over the eave without a seam
            C = s.tint(P, t) * np.interp(ww, [-.04, 0, .1, .5, 1], [.70, .92, 1, 1, .92])[:, None]; o.add(STRAW, sheet(G, np.stack([np.broadcast_to(c[:, None] / 1.6 + f[0], (n, m)), v / 1.6 + f[1]], -1)), col=C)
            if k: s.shag(o, k, r)
        uu = s.columns(0); s.eave(o, uu, *soffit); s.net(o, r); s.weights(o, stones); s.braid(o); return s

    def shag(s, o, k, r):
        """A few loose handfuls across the lower edge of a course. Every vertex sits on the straw and takes its colour."""
        L = s.per * (1 - .55 * s.tk[k]); m = int(L * 2.6); q = (np.arange(m) + r.random(m)) / m; e = s.edge(k, q); sl = s.slope(q); a, b = r.uniform(.07, .16, m) / sl, r.uniform(.05, .17, m) / sl; wd = r.uniform(.16, .30, m) / L; f = np.linspace(0, 1, 4); t = (e + a)[:, None] - (a + b)[:, None] * f; lf = np.array([-.012, .006, .010, .004])
        T_ = np.broadcast_to(t[..., None], (m, 4, 2)); Q = q[:, None, None] + wd[:, None, None] * np.array([-.5, .5]) + (r.normal(0, .05, m) / L)[:, None, None] * f[None, :, None]; P, N = s.skin(Q, np.clip(T_, .002, .99)); P = (P.reshape(m, 4, 2, 3) + N.reshape(m, 4, 2, 3) * lf[None, :, None, None])
        C = s.tint(P.reshape(-1, 3), T_.ravel()).reshape(m, 4, 2, 3) * r.uniform(.92, 1.06, (m, 1, 1, 1)); strips(o, P, s.seed + k, C, N.reshape(m, 4, 2, 3))

    def slope(s, u): """metres per unit of t""" ; return np.linalg.norm(s.base(u, 0 * u + .6) - s.base(u, 0 * u + .4), axis=1) / .2

    def pole_at(s, q): return s.eave_bottom(q) - s.out(q) * .055 - UP * .010

    def net(s, o, r):
        """Straw rope: over the slope, round the eave and lashed to a pole that runs under it."""
        rope = 'RB_thatch_weave'; pr = .021
        for i in range(4):                                               # four long poles, overlapping at the corners
            a = np.linspace(i / 4 + .095, i / 4 + .385, 34) - .115; P = s.pole_at(a) + UP * (.010 * np.sin(np.linspace(0, 9, 34) + i) + (i % 2) * .030)[:, None]; o.add('RB_wood_old', tube(P, np.linspace(pr * 1.1, pr * .8, 34), 7, lump=.05, seed=i, off=(.13 * i, .3)), col=(.90, .78, .60))
        for v in s.vr:
            t = np.linspace(.985, 0, 21); P = s.taut(v + .004 * np.sin(t * 7 + v * 90) * (1 - t), t); q = np.array([v]); F_ = s.fall(q)[0]; on, al = s.out(q)[0], s.along(q)[0]; F_ = F_[1:] + on * .010 + UP * np.linspace(.008, 0, len(F_) - 1)[:, None]; c = s.pole_at(q)[0] + UP * .012
            h = np.linspace(.2, 2 * np.pi * 2.2 + .2, 15); wr = c + (on * np.cos(h)[:, None] - UP * np.sin(h)[:, None]) * (pr + .008) + al * np.linspace(-.020, .022, 15)[:, None]; L = r.uniform(.05, .11); tail = np.stack([wr[-1] - UP * .03, wr[-1] - UP * L + on * r.normal(0, .015) + al * r.normal(0, .02)])
            col = np.array([.80, .77, .73]) * r.uniform(.84, 1.); o.add(rope, tube(np.concatenate([P[:-1], F_, wr, tail]), .0098, 4, uv=.8, off=(r.random(), 0), mode='rope', caps=False), col=col)
        for h in s.hr:                                                    # closed rings, tied where they cross
            n = int(s.per * (1 - .55 * h) / .15); u = np.linspace(0, 1, n + 1); P = s.taut(u, h + 0 * u, .009); P[-1] = P[0]; o.add(rope, tube(P, .0100, 5, uv=.8, off=(r.random(), 0), mode='rope', caps=False), col=np.array([.80, .77, .73]) * r.uniform(.84, 1.))
            for v in s.vr:
                if .26 < v < .84 and h < .6: q = np.array([v]); c, N = s.taut(np.array([v, v, v]), np.array([h] * 3), .014)[1], s.nrm(q, np.array([h]))[0]; al = s.along(q)[0]; dn = np.cross(N, al); [o.add(rope, tube(np.array([c + al * .024 * k + dn * .020, c + N * .012, c - al * .024 * k - dn * .020]), .0082, 4, uv=.8, mode='rope', caps=False), col=(.70, .67, .63)) for k in (-1, 1)]

    def weights(s, o, us):
        """Stones slung from the pole."""
        r = np.random.default_rng(s.seed + 7)
        for i, v in enumerate(us):
            q = np.array([v]); c = s.pole_at(q)[0]; on = s.out(q)[0]; L = r.uniform(.07, .13); z = np.array([r.uniform(.17, .21), r.uniform(.10, .13), r.uniform(.12, .15)]); a = np.linspace(0, 2 * np.pi, 15); b = c - UP * (L + z[2] / 2) + on * .01; X = T(*b) @ rot('z', r.uniform(0, 3)); g = stone(z, 400 + i, 3, square=.85); o.add('RB_rock_field', g, X, col=np.array([.62, .60, .57]) * r.uniform(.9, 1.1))
            o.add('RB_thatch_weave', tube(np.array([c + UP * .03, c - UP * .03, b + UP * (z[2] / 2 + .012)]), .0085, 5, uv=.8, mode='rope'), col=.75)
            for f in ((1, 0), (0, 1)): o.add('RB_thatch_weave', tube(xform(X, np.stack([np.cos(a) * z[0] * .52 * f[0], np.cos(a) * z[1] * .52 * f[1], np.sin(a) * z[2] * .52], 1)), .0075, 4, uv=.8, mode='rope', caps=False), col=.72)

    def ends(s, o, r):
        """까치구멍: a smoke hole under each end of the ridge, latticed with sticks, straw rolls down the hips on both sides of it."""
        for sd in (-1, 1):
            side = .25 if sd < 0 else .75; u0 = side; a = np.array([u0]); lo, _ = s.skin(a, np.array([s.HIP + .02])); hi, _ = s.skin(a, np.array([.93])); z0, z1 = lo[0, 2] + .015, hi[0, 2]; x = max(sd * lo[0, 0], sd * hi[0, 0]) * sd + sd * .012; cy = s.cy; h = z1 - z0
            q = np.linspace(0, np.pi, 13); arch = np.stack([np.full(13, x), cy + .31 * np.cos(q) * sd, z0 + h * np.sin(q) ** .8], 1); c = np.array([[x, cy, z0 + h * .4]]); V = np.concatenate([arch, c]); F = np.stack([np.arange(13), (np.arange(13) + 1) % 13, np.full(13, 13)], 1); o.add('RB_plaster_soot', (V, F, V[:, 1:]), col=(.10, .08, .07), N=np.tile([sd * 1., 0, 0], (14, 1)))
            for k in range(8): y = cy - .252 + .072 * k; o.add('RB_wood_old', tube(np.array([(x + sd * .020, y + r.normal(0, .006), z0 - .02), (x + sd * .024, y + r.normal(0, .006), z0 + h * np.sqrt(max(.1, 1 - ((y - cy) / .31) ** 2)) + .02)]), .0085, 5), col=(.72, .60, .46))
            ring = np.concatenate([arch, arch[:1]]) + (sd * .012, 0, 0); o.add(STRAW, tube(spline(ring, 28), .034, 6, uv=1.6, lump=.14, caps=False), col=(.92, .85, .72))
            for e in (-1, 1):                                                # hip rolls
                k = s.corner(sd, e); t = np.linspace(.99, .44, 12); P = s.taut(np.full(12, k), t, -.012); C = s.tint(P, t); g = tube(spline(P, 20), np.interp(np.linspace(0, 1, 20), [0, .1, .6, 1], [.040, .066, .056, .018]), 8, uv=1.1, lump=.22, seed=int(sd * 2 + e) + 9); o.add(STRAW, g, col=C.mean(0) * r.uniform(.92, 1.02))
                m = 14; j = r.uniform(0, 11, m); p = np.stack([np.interp(j, np.arange(12), P[:, i]) for i in range(3)], 1); N = s.nrm(np.full(m, k), np.interp(j, np.arange(12), t)); dn = norm(s.base(np.full(m, k), np.full(m, .4)) - s.base(np.full(m, k), np.full(m, .7))); cards(o, p + N * .02, dn, np.cross(N, dn), N, r.uniform(.14, .20, m), r.uniform(.20, .30, m), s.seed + 330 + int(sd * 2 + e), mat=FRINGE, col=np.array([1.0, .92, .78]) * r.uniform(.84, 1., (m, 1)))

    def braid(s, o):
        """용마름: sheaves plaited over the ridge, falling to both sides and drooping over the hips."""
        r = np.random.default_rng(s.seed + 5); L = s.rl + .36; n = int(2 * L / .060); xs = np.linspace(-L, L, n); top = s.base(np.array([.5]), np.array([1.]))[0, 2]
        line = np.linspace(-s.rl, s.rl, 40); zz = s.zr - .055 * (1 - (line / s.rl) ** 2) + .022 * line / s.rl; rz = lambda x: np.interp(x, line, zz) + .045 - .10 * smooth(s.rl * .92, L + .02, np.abs(x)) + .014 * noise(np.stack([x + 4, 0 * x, 0 * x], -1), 1.4, 3)
        P = np.stack([xs + s.cx, 0 * xs + s.cy, rz(xs) - .055], 1); o.add(STRAW, tube(P, .090, 8, uv=1.6, ell=(1.35, .85), lump=.1), col=(.85, .80, .72)); s.ends(o, r)
        for i, x in enumerate(xs):
            for sd in (-1, 1):
                z = float(rz(np.array([x]))[0]); lean = .055 + .02 * r.normal(); w = r.uniform(.036, .050); ln = r.uniform(.30, .42); q = np.array([(-.030, -.045 * sd, .012), (0, .02 * sd, .046), (.03, .10 * sd, .022), (lean + .02, .20 * sd, -.060), (lean + .05 + .02 * r.normal(), ln * sd, -.190 - .02 * r.random())]) + (x + s.cx, s.cy, z)
                tone = r.uniform(.86, 1.) * np.array([1.02, .93, .78]) * (1 - .10 * smooth(.2, .7, noise(np.array([[x, 0, 0]]), .9, 8)[0])); o.add(STRAW, tube(spline(q, 6), np.array([.75, 1, 1.05, 1.05, .9, .5]) * w, 5, uv=1.6, off=r.random(2), ell=(1.15, .42), up=(0, 0, 1.), caps=False), col=tone)
        m = int(2 * L * 9)
        for sd in (-1, 1):                                               # ragged skirt of the braid
            x = np.linspace(-L, L, m) + r.normal(0, .03, m); P = np.stack([x + s.cx + .05, s.cy + sd * r.uniform(.24, .30, m), rz(x) - r.uniform(.085, .115, m)], 1); d = np.stack([r.normal(.12, .12, m), np.full(m, sd * 1.), r.uniform(-.72, -.56, m)], 1)
            cards(o, P, d, np.stack([0 * x + 1, 0 * x, 0 * x], 1), np.stack([0 * x, 0 * x + sd * .5, 0 * x + 1], 1), r.uniform(.16, .26, m), r.uniform(.20, .30, m), s.seed + 200 + sd, mat=FRINGE, col=np.array([.95, .89, .80]) * r.uniform(.84, 1., (m, 1)))
        for sd in (-1, 1):
            m = 16; P = np.stack([np.full(m, s.cx + sd * (L - .06)), s.cy + r.uniform(-.16, .16, m), np.full(m, float(rz(np.array([L]))[0])) + r.uniform(-.05, .03, m)], 1); d = np.stack([np.full(m, sd * 1.), r.normal(0, .35, m), r.uniform(-1., -.6, m)], 1); N = np.stack([np.full(m, sd * .7), 0 * d[:, 0], 0 * d[:, 0] + 1], 1); tn = np.tile([0, 1., 0], (m, 1))
            cards(o, P, d, tn, N, .24, r.uniform(.24, .38, m), s.seed + 300 + sd, mat=FRINGE, col=np.array([.92, .86, .78]) * r.uniform(.8, 1., (m, 1))); cards(o, P[:7], d[:7] + UP * .35, tn[:7], N[:7], .10, r.uniform(.16, .26, 7), s.seed + 310 + sd, kind='tuft', sway=.08, lum=.8)
        for sd in (-1, 1):                                               # binding ropes along the braid
            x = np.linspace(-L + .05, L - .05, 60); P = np.stack([x + s.cx, 0 * x + s.cy + sd * (.115 + .008 * np.sin(x * 40)), rz(x) + .040 + .006 * np.cos(x * 60)], 1); o.add('RB_thatch_weave', tube(P, .008, 5, uv=.8, mode='rope', caps=False), col=.8)

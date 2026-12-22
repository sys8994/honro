"""Campfire, field journal on its stone, road marker. Single level of detail."""
from kit import *
from stonework import tree_of, drop, lower, gravel


def smooth_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def litter(T, rng, spots, n=1, L=.055):
    """Fallen pine needles in pairs, lying on whatever is under each spot (x, z)."""
    V, F, U = [], [], []
    for x, z in spots:
        h = T.ray_cast((x, 1.6, z), (0, -1, 0)) if T is not None else (None,); y, nr = (h[0][1], np.array(h[1])) if h[0] is not None else (0., A(0, 1, 0)); a0 = rng.uniform(0, 6.28)
        for d in (-1, 1):
            a = a0 + d * rng.uniform(.04, .22); l = L * rng.uniform(.7, 1.2); t = A(math.cos(a), 0, math.sin(a)); t = unit(t - nr * (t @ nr)); w = np.cross(nr, t) * .0011; p = A(x, y, z) + nr * rng.uniform(.0015, .004); k = len(V); V += [p - w, p + w, p + t * l * .55 + w + nr * .003, p + t * l * .55 - w + nr * .003, p + t * l + nr * rng.uniform(.0, .008)]; F += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]; u = rng.uniform(0, 1); v = rng.uniform(.2, .8); q = band('straw', v), band('straw', v + .04); U += [[(u, q[0]), (u, q[1]), (u + .05, q[1]), (u + .05, q[0])], [(u + .05, q[0]), (u + .05, q[1]), (u + .1, q[0])]]
    return Geo().add(np.array(V), F, U, 'RB_thatch_rope', A(.70, .46, .34))


# --- burning wood ---------------------------------------------------------------------------------------------------
def brand(P, r, segs, rng, t0=0., t1=1., taper=.62, flat=None, glow=None, rough=.10, jag=.5):
    """Log on the char sheet: v runs from raw bark (t0) to the burnt tip (t1), the glowing side turns to `glow`.
    flat = (angle, depth) cuts the round down to a split billet with its own strip of the sheet. The burnt end is broken off blunt."""
    P = np.asarray(P, float); n = len(P); T, N, B = frames(P); L = np.linalg.norm(np.diff(P, axis=0), axis=1); s = np.r_[0, np.cumsum(L)] / L.sum(); t = t0 + (t1 - t0) * s; k = np.clip((t - .38) / .62, 0, 1); R = r * (1 - (1 - taper) * k ** 1.7) * (1 + rng.normal(0, .03, n)); ph = rng.uniform(0, 50)
    i = n // 2; d = glow if glow is not None else A(0, -1, 0); ga = math.atan2(d @ B[i], d @ N[i]); shift = round((.5 - ga / (2 * np.pi)) * segs)
    def lobes(a, q):          # blocks of char have dropped out; a riven face on split billets
        w = np.interp(q, np.r_[0, np.cumsum(L)], k); o = 1 + rough * fbm(np.stack([np.cos(a) * 1.6, np.sin(a) * 1.6, np.full(len(a), q * 14 + ph)], 1), 5) * (.6 + 1.6 * w)
        if flat: c = -np.cos(a - flat[0]); o = np.where(c > 0, np.minimum(o, flat[1] / np.maximum(c, 1e-3)), o)
        return o
    W = .375; uv = lambda i, j, q: (W * (((j + shift) % segs) / segs), t[i] * .998 + .001); e = rng.uniform(0, 6.28, 2); C = lambda x, y, hot: ((.625 if hot else .875) + .120 * x, .375 + .120 * y)
    g = tube(P, R, segs, uv, 'RB_wood_charred', lambda last: (lambda x, y: C(x * math.cos(e[int(last)]) - y * math.sin(e[int(last)]), x * math.sin(e[int(last)]) + y * math.cos(e[int(last)]), last or t0 > .3)), lobes=lobes, capfan=(.003, -r * .10), tint=.8)
    v = g.v[0]; e = n * segs; a_ = np.arange(segs) / segs * 2 * np.pi; j_ = (.55 * np.sin(a_ + ph) + .45 * np.sin(2 * a_ + ph * 3) + rng.normal(0, .35, segs)) * r * jag; v[e - segs:e] += T[-1] * j_[:, None]; v[e - 2 * segs:e - segs] += T[-2] * (j_ * .45)[:, None]
    for q in range((n - 1) * segs):      # the column that crosses the seam
        us = [u for u, _ in g.uv[q]]
        if max(us) - min(us) > W * .5: g.uv[q] = [(W if u < W * .5 else u, v) for u, v in g.uv[q]]
    if flat:
        a = np.arange(segs) / segs * 2 * np.pi; c = -np.cos(a - flat[0]); on = c > flat[1] * .98; run = [j for j in range(segs) if on[j] and on[(j + 1) % segs]]
        run.sort(key=lambda j: math.remainder(a[j] - flat[0] - np.pi, 2 * np.pi)); m = len(run)
        for i in range(n - 1):
            for h, j in enumerate(run): q = i * segs + j; g.uv[q] = [(.375 + .125 * (.03 + .94 * (h + (abs(math.remainder((k_ % segs) - (j + 1), segs)) < .5)) / m), v) for k_, (_, v) in zip(g.f[q], g.uv[q])]
    return g


def crumb(s, rng, hot=False):
    """Broken cube of charcoal on the coal cell (its left half glows)."""
    V = (np.array([[x, y, z] for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]) * (1.5, .8, 1) + rng.normal(0, .10, (8, 3))) * s; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; ax = [(2, 1), (2, 1), (0, 2), (0, 2), (0, 1), (0, 1)]; k = 2.0; U = []
    for f, (a, b) in zip(F, ax): o = (.5 + (.04 if hot else .27) + rng.uniform(0, .10), .05 + rng.uniform(0, .10)); U.append([(o[0] + (V[q][a] + s * .8) * k, o[1] + (V[q][b] + s * .8) * k) for q in f])
    return orient(Geo().add(V, F, U, 'RB_wood_charred'))


def g_fire(lod=0):
    rng = np.random.default_rng(103); g = Geo(); RIM = .55; APRON = .80
    hump = lambda x, z: .046 * np.exp(-(x * x + z * z) / .052) + .014 - .010 * smooth_(.40, RIM, math.hypot(x, z)); bump = lambda x, z: float(vnoise(A([x * 13, 0, z * 13]), 3)[0])
    ash_h = lambda x, z: float(hump(x, z)) + (.012 * math.exp(-(x * x + z * z) / .10) + .003) * bump(x, z)
    n = 32; V, F = [(0, ash_h(0, 0), 0)], []; rr = (.055, .12, .19, .27, .36, .46, .60, APRON); a = np.arange(n) / n * 2 * np.pi          # ash, embers, and trodden soot that runs out well beyond the stones
    for q in rr: V += [(q * c, ash_h(q * c, q * s) if q < .5 else .006 - .010 * smooth_(.60, APRON, q), q * s) for c, s in zip(np.cos(a), np.sin(a))]
    for j in range(n):
        F.append((0, 1 + (j + 1) % n, 1 + j))
        for k in range(len(rr) - 1): b, c, q = 1 + k * n, 1 + (k + 1) * n, (j + 1) % n; F.append((b + j, b + q, c + q, c + j))
    g.add(np.array(V), F, [[(.75 + V[q][0] / 1.64 * .5, .75 - V[q][2] / 1.64 * .5) for q in f] for f in F], 'RB_rock_soot')
    # Ring of old field stones, a third of each in the ground. Inner faces and tops are black, only the outer feet stay grey.
    n = 10; ph = rng.uniform(0, 6.28); kinds = ('block', 'ledge', 'cobble', 'chunk', 'long', 'wedge', 'block', 'flag', 'chunk', 'ledge')
    for i in range(n):
        a = ph + i / n * 2 * np.pi + rng.normal(0, .05); w = rng.uniform(.215, .275); size = (w, rng.uniform(.17, .225), rng.uniform(.145, .175)); s = fit(size, rng, R=rot((0, 1, 0), 90 - math.degrees(a) + rng.normal(0, 9) + 180 * rng.integers(0, 2)) @ rot((1, 0, 0), rng.normal(0, 6)) @ rot((0, 0, 1), rng.normal(0, 7)), kinds=(STONES[kinds[i]],), tris=150)
        lo, hi = s.bbox(); s.move((.432 * math.cos(a) - (lo[0] + hi[0]) / 2, -lo[1] - (hi[1] - lo[1]) * rng.uniform(.30, .38), .432 * math.sin(a) - (lo[2] + hi[2]) / 2)); V = s.verts(); q = np.hypot(V[:, 0], V[:, 2]); over = q.max() - .545
        if over > 0: s.move((-over * math.cos(a), 0, -over * math.sin(a))); V = s.verts(); q = np.hypot(V[:, 0], V[:, 2])
        foot(s, .045); V = s.verts(); q = np.hypot(V[:, 0], V[:, 2]); nz = vnoise(V * 24, 3); t = smooth_(.43, .55, q + .035 * nz) * (1 - .80 * smooth_(.030, .105, V[:, 1] + .020 * nz)); s.c = [np.repeat((.36 + .64 * t)[:, None], 3, 1) * (1, .985, .965)]; s.m = ['RB_rock_hearth'] * len(s.m); g.merge(s)
    for i in range(9):       # chips and pebbles that wedge the ring
        a = ph + (i + .5 + rng.uniform(-.15, .15)) / n * 2 * np.pi; q = rng.uniform(.40, .49); w = rng.uniform(.045, .085); s = fit((w, w * .7, w * .8), rng, R=rot(rng.normal(0, 1, 3), rng.uniform(0, 180)), at=(q * math.cos(a), .012, q * math.sin(a)), kinds=(7, 2, 5), tris=20, tint=rng.uniform(.45, .85)); s.m = ['RB_rock_hearth'] * len(s.m); g.merge(s)
    # Logs of different girth, no two alike: a loose tepee that has begun to fall in.
    base = ph + .25; pol = lambda a, r, y: A(r * math.cos(a), y, r * math.sin(a))
    def lean(a, r0, r, top, h, over, segs=12, k=10, **kw): p0, p1 = pol(base + a, r0, r * .9 + .012), pol(base + a + np.pi + over, top, h); g.merge(brand(spline([p0, (p0 + p1) / 2 + rng.normal(0, .012, 3), p1], k), r, segs, rng, glow=unit(A(0, -1, 0) - .5 * pol(base + a, 1, 0)), **kw))
    lean(.00, .315, .050, .040, .268, .25, 13, 11, t0=.02, t1=.97, taper=.62)
    lean(1.15, .300, .034, .055, .292, -.30, 10, 9, t0=.10, t1=.98, taper=.60)
    lean(2.10, .310, .046, .030, .236, .20, 12, 10, t0=.0, t1=1., taper=.66, flat=(rng.uniform(0, 6.28), .30))
    lean(3.30, .320, .040, .045, .300, -.15, 11, 10, t0=.05, t1=.96, taper=.58)
    lean(4.45, .295, .030, .070, .236, .35, 10, 8, t0=.12, t1=.95, taper=.70, flat=(rng.uniform(0, 6.28), .38))
    # burnt through and collapsed: the two halves lie in the bed
    c = pol(base + 5.35, .30, .048); m = pol(base + 5.55, .085, .068); g.merge(brand(spline([c, (c + m) / 2 + A(0, -.004, 0), m], 9), .044, 12, rng, .12, .92, taper=.66))
    c = pol(base + 2.75, .065, .064); m = pol(base + 2.62, .235, .056); g.merge(brand(spline([m, (c + m) / 2, c], 7), .036, 11, rng, .46, 1., taper=.70))
    c = pol(base + .55, .235, .044); m = pol(base + 1.75, .215, .060); g.merge(brand(spline([c, (c + m) / 2 + A(0, .010, 0), m], 6), .026, 9, rng, .42, .95, taper=.75))
    q = spline([(-.490, .158, .13), (-.30, .140, .080), (-.075, .094, .02)], 8); g.merge(brand(q, .023, 8, rng, 0., .90, taper=.62))          # a thin branch just pushed in
    for i in range(64):      # charcoal crumbs; those near the heart still glow
        a = rng.uniform(0, 6.28); r = .30 * math.sqrt(rng.uniform(.01, 1)); x, z = r * math.cos(a), r * math.sin(a); s = rng.uniform(.012, .030) * (1.2 if r < .12 else 1); g.merge(crumb(s, rng, r < .17 and rng.random() < .8), rot(rng.normal(0, 1, 3), rng.uniform(0, 180)), (x, ash_h(x, z) + s * .18, z))
    return g


# --- field journal --------------------------------------------------------------------------------------------------
def book(rng):
    """Open five-hole-bound book: soft page blocks on both sides of the spine, indigo boards, one leaf turning."""
    B = Geo(); W, D = .200, .265; n = 9; pu0, pv0, pu1, pv1 = cell('pages', 3); cu0, cv0, cu1, cv1 = cell('cover', 4); mid = (pu0 + pu1) / 2; hu0, hv0, hu1, hv1 = cell('hanji', 4)
    prof = {-1: lambda t: .006 + .030 * np.sin(np.clip(t * 1.25, 0, 1) * np.pi * .62) * (1 - .38 * t), 1: lambda t: .006 + .022 * np.sin(np.clip(t * 1.45, 0, 1) * np.pi * .62) * (1 - .30 * t)}
    for sg in (-1, 1):
        t = np.linspace(0, 1, n + 1); h = prof[sg](t); x = sg * t * W; nz = 4
        V = np.array([(x[i], h[i] + .0015 * math.sin(i * 1.7 + j) * (j in (0, nz)), (j / nz - .5) * D) for j in range(nz + 1) for i in range(n + 1)]); F, U = [], []; uu = lambda i: mid + sg * t[i] * (pu1 - pu0) / 2; vv = lambda j: pv1 - (pv1 - pv0) * j / nz
        for j in range(nz):
            for i in range(n): f = [j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1]; u = [(uu(i), vv(j)), (uu(i), vv(j + 1)), (uu(i + 1), vv(j + 1)), (uu(i + 1), vv(j))]; F.append(f if sg > 0 else f[::-1]); U.append(u if sg > 0 else u[::-1])
        B.add(V, F, U, 'RB_paper_book')
        def edge(pts, out):        # page-block edges: layered look from thin blank strips
            k = len(pts); V = np.array([(p[0], p[1], p[2]) for p in pts] + [(p[0], .0035, p[2]) for p in pts]); F = [(i, k + i, k + i + 1, i + 1) for i in range(k - 1)]; U = [[(hu0 + (hu1 - hu0) * i / k, hv1), (hu0 + (hu1 - hu0) * i / k, hv0), (hu0 + (hu1 - hu0) * (i + 1) / k, hv0), (hu0 + (hu1 - hu0) * (i + 1) / k, hv1)] for i in range(k - 1)]
            if np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]]) @ out < 0: F = [f[::-1] for f in F]; U = [u[::-1] for u in U]
            B.add(V, F, U, 'RB_paper_book', .74)
        edge([(x[i], h[i], D / 2) for i in range(n + 1)], A(0, 0, 1)); edge([(x[i], h[i], -D / 2) for i in range(n + 1)], A(0, 0, -1)); edge([(x[-1], h[-1], (j / 4 - .5) * D) for j in range(5)], A(sg, 0, 0))
        # cover: indigo board a little larger than the block, corner lifted
        c = .007; m = 4; V = np.array([(sg * (i / m) * (W + c), .0032 + (.010 if i == m and j == 2 and sg > 0 else 0), (j / 2 - .5) * (D + 2 * c)) for j in range(3) for i in range(m + 1)]); V = np.vstack([V, V - (0, .0032, 0)]); q = m + 1; F = []; cu = lambda k: (cu0 + (cu1 - cu0) * (k % q) / m, cv0 + (cv1 - cv0) * ((k % (3 * q)) // q) / 2)
        for j in range(2):
            for i in range(m): f = (j * q + i, (j + 1) * q + i, (j + 1) * q + i + 1, j * q + i + 1)[::sg]; F += [f, tuple(k + 3 * q for k in f[::-1])]
        rim = [j for j in range(q)] + [k * q + m for k in (1, 2)] + [2 * q + i for i in range(m - 1, -1, -1)]
        for a, b in zip(rim, rim[1:]): f = (a, b, b + 3 * q, a + 3 * q); F.append(f if sg > 0 else f[::-1])
        if (np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])[1]) < 0: F = [f[::-1] for f in F]
        B.add(V, F, [[cu(k) for k in f] for f in F], 'RB_paper_book')
    for j, z in enumerate(np.linspace(-.44, .44, 5) * D):          # five-hole binding in red cord
        B.merge(tube(np.array([(-.012, -.001, z), (-.013, .006, z), (0, .0072, z), (.013, .006, z), (.012, -.001, z)]), .0011, 4, lambda i, j, s: (s / CLOTH_M, j * .01), 'RB_cloth_red', tint=.9))
    for sg in (-1, 1): z = sg * D / 2; B.merge(tube(spline([(0, .0072, z * .88), (0, .0065, z), (sg * .006, .000, z + sg * .006), (sg * .012, -.003, z + sg * .030)], 7), .0011, 4, lambda i, j, s: (s / CLOTH_M, j * .01), 'RB_cloth_red'))
    t = np.linspace(0, 1, 10); V = np.array([(-.188 * tt, .0085 + float(prof[-1](tt)) * .94 + .040 * tt ** 1.7 - .016 * max(0, tt - .72) / .28 + (.010 * tt * tt if j else 0), (j - .5) * D * .985 + .010 * tt) for j in (0, 1) for tt in t]); n = len(t); F = [(i, i + 1, i + n + 1, i + n) for i in range(n - 1)]; uu = lambda i: mid - t[i % n] * (pu1 - pu0) / 2          # one leaf lifting in the draught, 10-15 degrees
    B.add(V, F, [[(uu(k), pv1 if k < n else pv0) for k in f] for f in F], 'RB_paper_book', .98); return B, D


def inkstone():
    """Slab of slate with a sloping wet well; every face has its own planar uv."""
    u0, v0, u1, v1 = cell('ink', 5); w, d, h, b = .078, .118, .021, .009; O = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]; In = [(x * (1 - 2 * b / w), z * (1 - 2 * b / d)) for x, z in O]; well = lambda z: -.004 - .009 * float(np.clip((-z / d + .18) / .4, 0, 1)); c = .0025
    V = np.array([(x * 1.02, 0, z * 1.02) for x, z in O] + [(x, h - c, z) for x, z in O] + [(x - np.sign(x) * c, h, z - np.sign(z) * c) for x, z in O] + [(x, h, z) for x, z in In] + [(x * .95, h + well(z), z * .95) for x, z in In]); F = [(i + 4 * r, (i + 1) % 4 + 4 * r, (i + 1) % 4 + 4 * r + 4, i + 4 * r + 4) for r in range(4) for i in range(4)] + [(16, 17, 18, 19)]; U = []
    for i, f in enumerate(F):
        P = V[list(f)]; n = np.cross(P[1] - P[0], P[2] - P[0]); a, k = [(2, 1), (0, 2), (0, 1)][int(np.argmax(np.abs(n)))]; s = 1 / .13; U.append([(u0 + (u1 - u0) * float(np.clip(.5 + p[a] * s, 0, 1)), v0 + (v1 - v0) * float(np.clip(.5 + (p[k] - (.01 if k == 1 else 0)) * s, 0, 1))) for p in P])
    return orient(Geo().add(V, F, U, 'RB_wood_relic', np.r_[np.full(16, 1.), np.full(4, .62)]))


def cover(P, body, N, gap=.004, turns=6):
    """Lifts the coarse cloth grid P wherever the stone under it would show through."""
    T = BVHTree.FromPolygons([tuple(v) for v in body.verts()], [list(f) for f in body.f]); P = P.copy(); ny, nx = P.shape[:2]; K = np.linspace(0, 1, 4)
    for _ in range(turns):
        up = np.zeros((ny, nx))
        for j in range(ny - 1):
            for i in range(nx - 1):
                n = unit(N[j, i] + N[j + 1, i + 1] + N[j + 1, i] + N[j, i + 1]); need = 0.
                for a in K:
                    for b in K:
                        p = (P[j, i] * (1 - a) + P[j, i + 1] * a) * (1 - b) + (P[j + 1, i] * (1 - a) + P[j + 1, i + 1] * a) * b; h = T.ray_cast(tuple(p + n * .10), tuple(-n), .10 + gap)
                        if h[0] is not None: need = max(need, .10 + gap - h[3])
                for q in ((j, i), (j, i + 1), (j + 1, i), (j + 1, i + 1)): up[q] = max(up[q], need)
        if up.max() < 1e-4: break
        P = P + N * (up * .7)[..., None]
    return P


def g_journal(lod=0):
    rng = np.random.default_rng(107); g = Geo(); turn = rot((0, 1, 0), 196); low = lambda t: stone('table', s=(.92, 1.10, .92), R=turn, tris=t); s = low(500); s.move((0, .372 - s.bbox()[1][1], 0)); foot(s, .085, 1.05, .10); g.merge(s); fine = low(850); fine.move((0, .372 - fine.bbox()[1][1], 0))
    # one hemp cloth, dropped in loose pleats by the cloth solver; the front left corner hangs free
    nx, ny = 45, 33; W, D = .74, .56; rows = []; Ry = rot((0, 1, 0), -13); e = rng.uniform(0, 6.28, 4)
    for j in range(ny):
        z = D / 2 - D * j / (ny - 1); row = []
        for i in range(nx):
            u = i / (nx - 1); q = .5 + .5 * math.sin(3.1 * z + e[3]); fold = .021 * math.sin(2 * math.pi * (2.2 * u + .55 * z / D) + e[0]) * (1 - .4 * q) + .013 * math.sin(2 * math.pi * (4.3 * u - .8 * z / D) + e[1]) * q; row.append(A((u - .5) * W * .90, .412 + fold, z * .97 + .010 * math.sin(7 * u + e[2])) @ Ry.T + (-.035, 0, .050))
        rows.append(row)
    P = drape('journal_cloth', fine, np.array(rows), frames=90, thick=.003, bend=.28, stiff=22., friction=30., self_dist=.004)
    # pleats the settled cloth keeps: narrow ridges from under the book to the hem, each on its own columns of the grid
    U0 = np.linspace(0, 1, nx); V0 = np.linspace(0, 1, ny); cut = [0., .055]; ridge = ((.13, .016, .012, .9, .10), (.29, .019, .011, .55, -.10), (.47, .013, .010, .35, .06), (.63, .018, .012, .5, .10), (.80, .015, .011, .8, -.08))
    for c, h, w, *_ in ridge: cut += [c - 2.1 * w / W, c - .75 * w / W, c, c + 1.0 * w / W, c + 2.6 * w / W]
    cut = np.array(sorted(cut + [.38, .55, .715, .90, 1.])); cu = np.array([[np.interp(cut, U0, P[j, :, k]) for k in range(3)] for j in range(ny)]).transpose(0, 2, 1); Nc = np.cross(np.gradient(cu, axis=1), np.gradient(cu, axis=0)); Nc /= np.linalg.norm(Nc, axis=-1, keepdims=True) + 1e-9; Tc = np.gradient(cu, axis=1); Tc /= np.linalg.norm(Tc, axis=-1, keepdims=True) + 1e-9
    for c, h, w, reach_, skew in ridge:
        fade_ = np.clip((reach_ + .12 - V0) / .25, 0, 1)[:, None] * (.75 + .25 * np.sin(V0 * 9 + c * 30))[:, None]; q = (cut - c) * W / w; near = np.exp(-(q / 3.2) ** 2)[None]
        cu = cu + Nc * (1.35 * h * np.exp(-(q / .95) ** 2)[None] * fade_)[..., None] + Tc * ((.35 * h * np.exp(-(q / .95) ** 2)[None] + skew * (V0[:, None] - .3) * near * .35) * fade_ ** .5)[..., None]
    cu = cover(cu + Nc * .0045, s, Nc); C = sheet(cu, 'RB_cloth_hemp', rng, (3, 1), 1., fray=1); g.merge(C); TC = tree_of(Geo().merge(s).merge(C)); on = lambda x, z: (lambda h: h[0][1] if h[0] is not None else 0.)(TC.ray_cast((x, 1.5, z), (0, -1, 0))); top = lambda x, z: max(on(x + a, z + b) for a in (-.028, 0, .028) for b in (-.028, 0, .028))
    # what has gathered at the foot instead of a bank: broken bits, needles, a couple of stones
    lo, hi = s.bbox(); T = tree_of(s); ang = rng.uniform(0, 6.283, 40); reach = [(lambda h: 1.2 - h[3] if h[0] is not None else .3)(T.ray_cast((1.2 * math.cos(a), .012, 1.2 * math.sin(a)), (-math.cos(a), 0, -math.sin(a)))) for a in ang]
    g.merge(gravel([((r + .012) * math.cos(a), (r + .012) * math.sin(a)) for a, r in zip(ang[:15], reach)], None, (.022, .060), rng, 14, .30, (.62, .95))); g.merge(litter(T, rng, [((r + rng.uniform(.0, .035)) * math.cos(a), (r + rng.uniform(.0, .035)) * math.sin(a)) for a, r in zip(ang[15:], reach[15:])] + [(rng.uniform(-.30, .33), rng.uniform(-.28, .26)) for _ in range(12)]))
    # an indigo cloth roll tilts the book: roll and book are set down until they touch
    r = .040; q = spline([(-.27, .5 - r * .2, -.105), (-.10, .5, -.120), (.08, .5, -.122), (.20, .5 - r * .2, -.135)], 12); o = rng.uniform(0, 1, 2); bed = Geo().merge(s).merge(C)
    roll = tube(q, [r * .80] + [r * k for k in (.96, 1.02, .97, 1.03, 1., .96, 1.02, .98, 1.02, .95)] + [r * .78], 12, lambda i, j, s: (o[0] + j / 12, o[1] + s / CLOTH_M), 'RB_cloth_indigo', lambda e: (lambda x, y: (o[0] + x * .15, o[1] + y * .15)), .10, rng, lobes=lambda a, s: 1 + .05 * np.cos(3 * a + s * 20), capfan=(.004, .004))
    roll.move((0, lower(bed, roll, .010), 0)); bed.merge(roll); g.merge(roll); B, D = book(rng); lo = B.bbox()[0][1]; TB = tree_of(bed); q = np.array([(x, lo, z) for x in np.linspace(-.19, .19, 9) for z in np.linspace(-D / 2, D / 2, 9)]); at = A(-.045, 1.2, .02)
    def gaps(tilt):                        # free height under the front half and under the back half of the cover
        R = rot((0, 1, 0), 6) @ rot((1, 0, 0), tilt); h = [(lambda e: e[3] if e[0] is not None else 9.)(TB.ray_cast(tuple(p), (0, -1, 0))) for p in q @ R.T + at]; h = np.array(h); return R, h[q[:, 2] > .02].min(), h[q[:, 2] < -.02].min()
    t0, t1 = 4., 40.
    for _ in range(18): tm = (t0 + t1) / 2; _, a, b = gaps(tm); t0, t1 = (tm, t1) if a > b else (t0, tm)
    Rb, a, b = gaps(t0); g.merge(B, Rb, at - (0, min(a, b) + .001, 0))
    ip = A(.226, top(.226, .045) + .001, .045); g.merge(inkstone(), rot((0, 1, 0), -14), ip)
    bu0, bv0, bu1, bv1 = cell('brush', 3); R = [.0032, .0050, .0052, .0052, .0056, .0052, .0040, .0005]; ss = [0, .004, .06, .125, .150, .158, .178, .196]; pt = np.array([(0, 0, q) for q in ss]); g.merge(tube(pt, R, 8, lambda i, j, s: (bu0 + (bu1 - bu0) * j / 8, bv1 - (bv1 - bv0) * (.90 * min(s, .152) / .152 + .10 * max(0, s - .152) / .045)), 'RB_wood_relic', lambda e: (lambda x, y: (bu0 + .01, bv1 - .01))), rot((0, 1, 0), 158) @ rot((1, 0, 0), 4.5), ip + (-.026, .031, .095))
    return g


def g_sign(lod=0):
    """Road marker: a riven board, axed to a point, lashed across the head of a leaning post."""
    rng = np.random.default_rng(109); g = Geo(); y = np.array([-.04, .12, .38, .70, .98, 1.075]); lean = lambda h: np.stack([-.060 * (h / 1.1) + .006 * np.sin(h * 6), h, -.020 * (h / 1.1)], -1)
    g.merge(pole(lean(y), [.068, .064, .061, .060, .057, .048], 13, rng, column=0, end=0, rough=.10, scale=.7, capfan=(0, .014)))
    # board: stations along x with their own upper and lower edge; left end checked, right end cut to a point by a few blows
    x0, L, th = -.135, .735, .030; X = x0 + np.array([0, .035, .12, .22, .33, .43, .505, .560, .612, .660, .702, .735]); hi = np.array([.088, .098, .103, .099, .104, .101, .103, .094, .063, .040, .020, .010]); lo = -np.array([.097, .101, .097, .104, .098, .103, .099, .099, .084, .055, .022, .006]); b = .006; n = len(X)
    zf = th / 2 + .005 * np.sin((X - x0) * 5) - .004 * (X > .43); zb = -th / 2 + .005 * np.sin((X - x0) * 5); zf[-3:] -= (.003, .007, .011); V = []
    for i in range(n):
        e = min(b, (hi[i] - lo[i]) * .3); w = .010 * max(0, math.sin((X[i] - x0) * 9 + 1)) + .003; j = lambda k=.0015: rng.normal(0, k)
        V += [(X[i] + j(), hi[i] - e, zf[i]), (X[i] + j(), hi[i] + j(), zf[i] - b), (X[i], hi[i] - .002 + j(), zb[i] + b), (X[i], hi[i] - e, zb[i]), (X[i], lo[i] + e, zb[i]), (X[i], lo[i] + j(), zb[i] + b), (X[i] + j(), lo[i] + j() + w * .3, zf[i] - b - w), (X[i] + j(), lo[i] + e + w, zf[i])]
    V = np.array(V); V[:8, 0] += np.array([.0, .004, .006, .0, .010, .016, .012, .010]); u0, v0, u1, v1 = cell('sign', 8); face = lambda p: (u0 + (u1 - u0) * (p[0] - x0 + .010) / (L + .02), v0 + (v1 - v0) * (.5 + p[1] / .262)); back = lambda p, o=0.: (.392 + (p[1] + .13) / WOOD_M + o, .46 + p[0] / WOOD_M); G = Geo(); front, rest = ([], []), ([], [])
    for i in range(n - 1):
        for j in range(8):
            q = (i * 8 + j, i * 8 + (j + 1) % 8, i * 8 + 8 + (j + 1) % 8, i * 8 + 8 + j)
            if j in (7, 0): front[0].append(q); front[1].append([face(V[k]) for k in q])
            else: o = (j - 1) * .018; rest[0].append(q); rest[1].append([back(V[k]) for k in q] if j == 3 else [(.41 + o + .018 * (k % 8 != j), .1 + V[k][0] / WOOD_M) for k in q])
    ec = lambda k: (.76 + (V[k][1] + .13) * .85, .06 + (V[k][2] + .03) * .8)
    for o, r in ((0, 1), ((n - 1) * 8, -1)):
        for t in ((0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 7), (7, 4, 5), (7, 5, 6)): t = tuple(o + k for k in t)[::r]; rest[0].append(t); rest[1].append([ec(k) for k in t])
    G.add(V, front[0], front[1], 'RB_wood_post'); G.f += rest[0]; G.uv += rest[1]; G.m += ['RB_wood_old'] * len(rest[0]); G.nor += [None] * len(rest[0]); outward(G)
    C = lean(np.array([.985]))[0]; Rb = rot((0, 0, 1), -3.2) @ rot((0, 1, 0), 2); g.merge(G, Rb, C + (.0, -.005, .073))
    # lashing: every turn crosses the face, bends over the edge of the board and runs on behind the post
    r = .0078; F_, B_ = .073 + th / 2 + .004, .073 - th / 2
    for d, o in ((1, -.007), (1, .010), (-1, .001)):
        H_ = .099; q = [(-.036, H_ + .008, F_ - .012), (-.031, H_ - .012, F_ + r * .8), (.0, 0, F_ + r * (1.1 if d > 0 else 2.0)), (.031, -H_ + .012, F_ + r * .8), (.036, -H_ - .009, F_ - .012), (.046, -H_ - .004, B_ - .004), (.067, -.058, .004), (.047, -.022, -.050), (.0, 0, -.067 - r * .3 * (1 - d)), (-.047, .022, -.050), (-.067, .058, .004), (-.046, H_ + .004, B_ - .004)]
        q = np.array(q) * (d, 1, 1) + (o, o * .4, 0); P = spline(np.vstack([q, q[:1]]), 25); P[-1] = P[0]; g.merge(rope(P, r, 4, rng, ends=False), rot((0, 0, 1), -3.2), C + (0, -.005, 0))
    g.merge(tie(C + (.004, -.008, F_ + r * 2.6), (0, 0, 1), .0085, rng, drop=(.085, .125), seg=4, n=12))
    n = 14; a = np.arange(n) / n * 2 * np.pi; V = [A(math.cos(q) * r * w, h, math.sin(q) * r * w) for r, h in ((.050, .060), (.105, .050), (.165, .020), (.215, -.012)) for q, w in zip(a, 1 + rng.uniform(-.09, .09, n) * (r > .06))]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)]; V = np.array(V); F = F if np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])[1] > 0 else [q[::-1] for q in F]; g.add(V, F, clay_uv(V, F, rng), 'RB_rock_field', .66)          # trodden earth holds the post
    pile = Geo()          # packing stones driven in around it: broad, bedded, no two alike
    for i, (w, h, k, r) in enumerate(((.165, .100, 'block', .128), (.120, .075, 'cobble', .140), (.150, .085, 'chunk', .132), (.110, .070, 'river', .146), (.170, .080, 'long', .130), (.125, .085, 'block', .140))):
        a = i / 6 * 6.283 + rng.uniform(-.14, .14) + .5; s = fit((w, h, w * .74), rng, 0, rot((0, 1, 0), 90 - math.degrees(a) + rng.normal(0, 14)) @ rot((1, 0, 0), rng.normal(0, 6)), (r * math.cos(a), 0, r * math.sin(a) * .95), rng.uniform(.80, 1), kinds=(STONES[k],), tris=84); s.move((0, -s.bbox()[0][1] - .026, 0)); pile.merge(foot(s, .022, 1.02, .06))
    for i in range(3): a = .9 + i * 2.2 + rng.uniform(-.2, .2); w = rng.uniform(.055, .080); drop(pile, fit((w, w * .6, w * .8), rng, 0, rot((0, 1, 0), rng.uniform(0, 360)), (.100 * math.cos(a), 0, .095 * math.sin(a)), .92, kinds=(2, 3), tris=36))
    g.merge(pile); return g


ALL = dict(campfire=g_fire, journal=g_journal, signpost=g_sign)
BUDGET = dict(campfire=(6000,), journal=(3000,), signpost=(2500,))
AO = dict(campfire=dict(reach=.22, floor=.50), journal=dict(reach=.3, sharp=55, floor=.45), signpost=dict(reach=.3, sharp=50))

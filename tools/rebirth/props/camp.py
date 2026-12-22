"""Campfire, field journal on its stone, road marker. Single level of detail."""
from kit import *
from stonework import tree_of, drop


def skirt(ring, rng, out=.07, up=.05, low=-.012, tint=1.):
    """Soil and needles banked against a foot. ring = (n, 3) points on the foot, counter-clockwise seen from above or not."""
    n = len(ring); ctr = ring.mean(0) * (1, 0, 1); x0, y0, x1, y1 = st.SOIL; V, F, U = [], [], []; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([ring, ring[:1]]), axis=0), axis=1))]; reps = max(1, round(s[-1] * st.PPM / (x1 - x0)) )
    for i in range(n):
        d = unit((ring[i] - ctr) * (1, 0, 1)); p = ring[i] * (1, 0, 1); w = out * rng.uniform(.35, 1.5); V += [p - d * .03 + A(0, up * rng.uniform(.4, 1.15), 0), p + d * w * .40 + A(0, up * rng.uniform(.18, .42), 0), p + d * w + A(0, low, 0)]
    vv = [1 - (y0 + 2 + (y1 - y0 - 4) * k) / st.ATLAS for k in (.98, .55, .02)]; cell_ = lambda t: (x0 + 1 + (x1 - x0 - 2) * t) / st.ATLAS
    for i in range(n):
        k = (i + 1) % n; t0 = s[i] / s[-1] * reps; f0 = math.floor(t0 + 1e-6); t0 -= f0; t1 = min(1., s[i + 1] / s[-1] * reps - f0)
        for j in (0, 1): F.append((i * 3 + j, i * 3 + j + 1, k * 3 + j + 1, k * 3 + j)); U.append([(cell_(t0), vv[j]), (cell_(t0), vv[j + 1]), (cell_(t1), vv[j + 1]), (cell_(t1), vv[j])])
    V = np.array(V); g = Geo().add(V, F, U, 'RB_rock_field', tint)
    if np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][3]] - V[F[0][0]])[1] < 0: g.f = [f[::-1] for f in g.f]; g.uv = [u[::-1] for u in g.uv]
    return g


def foot_ring(g, n, y=.01):
    """Outline of a body where it meets the ground."""
    T = tree_of(g); lo, hi = g.bbox(); c = (lo + hi) / 2; out = []
    for i in range(n):
        a = i / n * 2 * np.pi; d = A(math.cos(a), 0, math.sin(a)); h = T.ray_cast(tuple(c * (1, 0, 1) + A(0, y, 0) + d * 2), tuple(-d)); out.append(np.array(h[0]) if h[0] is not None else c * (1, 0, 1) + d * .1)
    return np.array(out)


# --- burning wood ---------------------------------------------------------------------------------------------------
def brand(P, r, segs, rng, t0=0., t1=1., taper=.35, flat=None, glow=None, tip=.02, rough=.10):
    """Log on the char sheet: v runs from raw bark (t0) to the burnt tip (t1), the glowing side turns to `glow`.
    flat = (angle, depth) cuts the round down to a split billet with its own strip of the sheet."""
    P = np.asarray(P, float); n = len(P); T, N, B = frames(P); L = np.linalg.norm(np.diff(P, axis=0), axis=1); s = np.r_[0, np.cumsum(L)] / L.sum(); t = t0 + (t1 - t0) * s; k = np.clip((t - .38) / .62, 0, 1); R = r * (1 - (1 - taper) * k ** 1.7) * (1 + rng.normal(0, .03, n)); ph = rng.uniform(0, 50)
    i = n // 2; d = glow if glow is not None else A(0, -1, 0); ga = math.atan2(d @ B[i], d @ N[i]); shift = round((.5 - ga / (2 * np.pi)) * segs)
    def lobes(a, q):          # blocks of char have dropped out; a riven face on split billets
        w = np.interp(q, np.r_[0, np.cumsum(L)], k); o = 1 + rough * fbm(np.stack([np.cos(a) * 1.6, np.sin(a) * 1.6, np.full(len(a), q * 14 + ph)], 1), 5) * (.6 + 1.6 * w)
        if flat: c = -np.cos(a - flat[0]); o = np.where(c > 0, np.minimum(o, flat[1] / np.maximum(c, 1e-3)), o)
        return o
    W = .375; uv = lambda i, j, q: (W * (((j + shift) % segs) / segs), t[i] * .998 + .001); e = rng.uniform(0, 6.28, 2); C = lambda x, y, hot: ((.625 if hot else .875) + .120 * x, .375 + .120 * y)
    g = tube(P, R, segs, uv, 'RB_wood_charred', lambda last: (lambda x, y: C(x * math.cos(e[int(last)]) - y * math.sin(e[int(last)]), x * math.sin(e[int(last)]) + y * math.cos(e[int(last)]), last or t0 > .3)), lobes=lobes, capfan=(.003, tip), tint=.8)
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
    rng = np.random.default_rng(103); g = Geo(); hump = lambda x, z: .046 * np.exp(-(x * x + z * z) / .052) + .006
    ash_h = lambda x, z: float(hump(x, z)) + .012 * float(vnoise(A([x * 13, 0, z * 13]), 3)[0]) * math.exp(-(x * x + z * z) / .10)
    n = 26; V, F = [(0, ash_h(0, 0), 0)], []; rr = (.055, .12, .19, .27, .37, .50); a = np.arange(n) / n * 2 * np.pi          # ash, embers, soot and scorched soil in one dished patch
    for q in rr: V += [(q * c, ash_h(q * c, q * s) if q < .45 else .002, q * s) for c, s in zip(np.cos(a), np.sin(a))]
    for j in range(n):
        F.append((0, 1 + (j + 1) % n, 1 + j))
        for k in range(len(rr) - 1): b, c, q = 1 + k * n, 1 + (k + 1) * n, (j + 1) % n; F.append((b + j, b + q, c + q, c + j))
    g.add(np.array(V), F, [[(.75 + V[q][0] * .48, .75 - V[q][2] * .48) for q in f] for f in F], 'RB_rock_soot')
    n = 10; ph = rng.uniform(0, 6.28); kinds = ('block', 'cobble', 'wedge', 'chunk', 'river', 'cobble', 'block', 'small', 'chunk', 'wedge')
    for i in range(n):       # ring of blackened stones; the inner faces take the soot
        a = ph + i / n * 2 * np.pi + rng.normal(0, .05); w = rng.uniform(.205, .262); s = fit((w, rng.uniform(.13, .19), rng.uniform(.15, .19)), rng, .058, rot((0, 1, 0), 90 - math.degrees(a) + rng.normal(0, 14)) @ rot((1, 0, 0), rng.normal(0, 7)) @ rot((0, 0, 1), rng.normal(0, 9)), (.436 * math.cos(a), 0, .436 * math.sin(a)), kinds=(STONES[kinds[i]],))
        lo = s.bbox()[0][1]; s.move((0, -lo - rng.uniform(.026, .044), 0)); V = s.verts(); rq = np.hypot(V[:, 0], V[:, 2]) + .02 * vnoise(V * 30, 3) + .22 * np.clip(V[:, 1] - .10, 0, .1); t = np.clip((rq - .375) / .125, 0, 1) ** .8 * .62 + .36; s.c = [np.repeat(t[:, None], 3, 1) * (1, .985, .97)]; g.merge(s)
    # Logs of different girth, no two alike: a loose tepee that has begun to fall in.
    base = ph + .25; pol = lambda a, r, y: A(r * math.cos(a), y, r * math.sin(a))
    def lean(a, r0, r, top, h, over, segs=12, k=10, **kw): p0, p1 = pol(base + a, r0, r * .9), pol(base + a + np.pi + over, top, h); g.merge(brand(spline([p0, (p0 + p1) / 2 + rng.normal(0, .012, 3), p1], k), r, segs, rng, glow=unit(A(0, -1, 0) - .5 * pol(base + a, 1, 0)), **kw))
    lean(.00, .315, .050, .050, .275, .25, 13, 11, t0=.02, t1=1., taper=.42, tip=.03)
    lean(1.15, .300, .034, .075, .300, -.30, 10, 9, t0=.10, t1=.98, taper=.30, tip=.035)
    lean(2.10, .310, .046, .035, .240, .20, 12, 10, t0=.0, t1=1., taper=.38, flat=(rng.uniform(0, 6.28), .30), tip=.03)
    lean(3.30, .320, .040, .060, .310, -.15, 11, 10, t0=.05, t1=1., taper=.26, tip=.045)
    lean(4.45, .295, .030, .090, .235, .35, 10, 8, t0=.12, t1=.95, taper=.45, flat=(rng.uniform(0, 6.28), .38), tip=.02)
    # burnt through and collapsed: the two halves lie in the bed
    c = pol(base + 5.35, .30, .040); m = pol(base + 5.55, .075, .062); g.merge(brand(spline([c, (c + m) / 2 + A(0, -.004, 0), m], 9), .044, 12, rng, .12, .92, taper=.34, tip=.035))
    c = pol(base + 2.75, .055, .060); m = pol(base + 2.62, .235, .050); g.merge(brand(spline([m, (c + m) / 2, c], 7), .036, 11, rng, .46, 1., taper=.45, tip=.03))
    c = pol(base + .55, .235, .036); m = pol(base + 1.75, .215, .052); g.merge(brand(spline([c, (c + m) / 2 + A(0, .010, 0), m], 6), .026, 9, rng, .42, .95, taper=.55, tip=.02))
    q = spline([(-.505, .148, .13), (-.30, .134, .080), (-.075, .088, .02)], 8); g.merge(brand(q, .023, 8, rng, 0., .90, taper=.40, tip=.03))          # a thin branch just pushed in
    for i in range(62):      # charcoal crumbs; those near the heart still glow
        a = rng.uniform(0, 6.28); r = .27 * math.sqrt(rng.uniform(.01, 1)); x, z = r * math.cos(a), r * math.sin(a); s = rng.uniform(.012, .030) * (1.2 if r < .12 else 1); g.merge(crumb(s, rng, r < .17 and rng.random() < .8), rot(rng.normal(0, 1, 3), rng.uniform(0, 180)), (x, ash_h(x, z) + s * .18, z))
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
    t = np.linspace(0, 1, 9); V = np.array([(-.150 * math.sin(tt * 1.15) - .004, .012 + .092 * tt ** 1.1 + .014 * math.sin(tt * 3.1), (j - .5) * D * .985 + (.012 * tt if j else 0)) for j in (0, 1) for tt in t]); F = [(i, i + 9, i + 10, i + 1) for i in range(8)]; uu = lambda i: mid - t[i % 9] * (pu1 - pu0) / 2
    B.add(V, F, [[(uu(k), pv1 if k < 9 else pv0) for k in f] for f in F], 'RB_paper_book', .97); return B, D


def inkstone():
    """Slab of slate with a sloping wet well; every face has its own planar uv."""
    u0, v0, u1, v1 = cell('ink', 5); w, d, h, b = .078, .118, .021, .009; O = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]; In = [(x * (1 - 2 * b / w), z * (1 - 2 * b / d)) for x, z in O]; well = lambda z: -.004 - .009 * float(np.clip((-z / d + .18) / .4, 0, 1)); c = .0025
    V = np.array([(x * 1.02, 0, z * 1.02) for x, z in O] + [(x, h - c, z) for x, z in O] + [(x - np.sign(x) * c, h, z - np.sign(z) * c) for x, z in O] + [(x, h, z) for x, z in In] + [(x * .95, h + well(z), z * .95) for x, z in In]); F = [(i + 4 * r, (i + 1) % 4 + 4 * r, (i + 1) % 4 + 4 * r + 4, i + 4 * r + 4) for r in range(4) for i in range(4)] + [(16, 17, 18, 19)]; U = []
    for i, f in enumerate(F):
        P = V[list(f)]; n = np.cross(P[1] - P[0], P[2] - P[0]); a, k = [(2, 1), (0, 2), (0, 1)][int(np.argmax(np.abs(n)))]; s = 1 / .13; U.append([(u0 + (u1 - u0) * float(np.clip(.5 + p[a] * s, 0, 1)), v0 + (v1 - v0) * float(np.clip(.5 + (p[k] - (.01 if k == 1 else 0)) * s, 0, 1))) for p in P])
    return orient(Geo().add(V, F, U, 'RB_wood_relic', np.r_[np.full(16, 1.), np.full(4, .62)]))


def g_journal(lod=0):
    rng = np.random.default_rng(107); g = Geo(); s = stone('table', .105, (.95, 1.0, .97), rot((0, 1, 0), 12), (0, 0, 0), skip=(3,)); s.move((0, .372 - s.bbox()[1][1], 0)); T = tree_of(s); g.merge(s)
    R = foot_ring(s, 22); g.merge(skirt(R, rng, .052, .040))
    # one hemp cloth folded in half (fold at the back), dropped on the stone by the cloth solver
    nx, half = 31, 22; W, D = .60, .43; fine = stone('table', .05, (.95, 1.0, .97), rot((0, 1, 0), 12), (0, 0, 0)); fine.move((0, .372 - fine.bbox()[1][1], 0)); rows = []; e = rng.uniform(0, 9, 3); Ry = rot((0, 1, 0), 9)
    for j in range(2 * half + 1):
        lower_ = j <= half; z = (D / 2 - D * j / half) if lower_ else (-D / 2 + (D + .012) * (j - half) / half); y = .400 if lower_ else .422
        rows.append([A((i / (nx - 1) - .5) * W + (.0 if lower_ else .012), y + .010 * math.sin(6.5 * (i / nx) + 5 * z + e[0]) + (.011 if j == half else 0), z) @ Ry.T + (.0, 0, .035) for i in range(nx)])
    P = drape('journal_cloth', fine, np.array(rows), frames=80, thick=.003, bend=.35, self_dist=.0035); ny = len(P); J, I = np.mgrid[0:ny, 0:nx]; w0 = np.minimum(J, ny - 1 - J) / half; u_ = I / (nx - 1)
    for a, b, t, h, s_ in ((.18, .9, .55, .016, .045), (.50, 1.15, .25, .019, .040), (.74, .75, .80, .014, .050), (.40, .2, -.9, .011, .040)):          # soft creases that run through both layers
        d = (u_ - a) * math.cos(t) - ((1 - w0) - b + .5) * math.sin(t) * .7; l = np.exp(-(((u_ - a) * math.sin(t) + ((1 - w0) - .5) * math.cos(t)) / .55) ** 2); P[..., 1] += h * np.exp(-(d / s_) ** 2) * l
    C = sheet(P, 'RB_cloth_hemp', rng, (2, 2), 1., fray=2); g.merge(C); TC = tree_of(Geo().merge(s).merge(C)); on = lambda x, z: (lambda h: h[0][1] if h[0] is not None else 0.)(TC.ray_cast((x, 1.5, z), (0, -1, 0))); top = lambda x, z: max(on(x + a, z + b) for a in (-.028, 0, .028) for b in (-.028, 0, .028))
    B, D = book(rng); base = max(top(x, z) for x in (-.2, -.1, 0, .1) for z in (-.1, 0, .1)) + .012; tilt = 21; cz = .02; Rb = rot((0, 1, 0), 6) @ rot((1, 0, 0), tilt); back = D / 2 * math.sin(math.radians(tilt)); c = A(-.045, base + back + .004, cz); g.merge(B, Rb, c)
    r = .040; q = spline([(-.27, base + r * .8, -.105), (-.10, base + r * 1.05, -.120), (.08, base + r * 1.05, -.122), (.20, base + r * .8, -.135)], 12); o = rng.uniform(0, 1, 2)          # indigo cloth roll that tilts the book
    g.merge(tube(q, [r * .80] + [r * k for k in (.96, 1.02, .97, 1.03, 1., .96, 1.02, .98, 1.02, .95)] + [r * .78], 12, lambda i, j, s: (o[0] + j / 12, o[1] + s / CLOTH_M), 'RB_cloth_indigo', lambda e: (lambda x, y: (o[0] + x * .15, o[1] + y * .15)), .10, rng, lobes=lambda a, s: 1 + .05 * np.cos(3 * a + s * 20), capfan=(.004, .004)))
    ip = A(.262, top(.262, .060) + .001, .060); g.merge(inkstone(), rot((0, 1, 0), -14), ip)
    bu0, bv0, bu1, bv1 = cell('brush', 3); R = [.0032, .0050, .0052, .0052, .0056, .0052, .0040, .0005]; ss = [0, .004, .06, .125, .150, .158, .178, .196]; pt = np.array([(0, 0, q) for q in ss]); g.merge(tube(pt, R, 8, lambda i, j, s: (bu0 + (bu1 - bu0) * j / 8, bv1 - (bv1 - bv0) * (.90 * min(s, .152) / .152 + .10 * max(0, s - .152) / .045)), 'RB_wood_relic', lambda e: (lambda x, y: (bu0 + .01, bv1 - .01))), rot((0, 1, 0), 158) @ rot((1, 0, 0), 4.5), ip + (-.026, .031, .095))
    return g


def g_sign(lod=0):
    rng = np.random.default_rng(109); g = Geo(); y = np.array([-.04, .10, .30, .55, .80, 1.0, 1.085]); lean = lambda h: np.stack([-.060 * (h / 1.1) + .006 * np.sin(h * 6), h, -.020 * (h / 1.1)], -1)
    g.merge(pole(lean(y), [.066, .063, .061, .059, .060, .057, .050], 14, rng, column=0, end=0, rough=.10, scale=.7, capfan=(0, .012)))
    # the board: hand-cut arrow outline with thickness, front from the sign cell
    u0, v0, u1, v1 = cell('sign', 8); L, H, th = .735, .230, .030; x0 = -.135; O = [(x0, -.098), (x0 + .20, -.104), (x0 + .42, -.100), (x0 + .585, -.102), (x0 + .600, -.128), (x0 + L, .004), (x0 + .592, .122), (x0 + .580, .098), (x0 + .36, .101), (x0 + .16, .097), (x0 + .004, .101), (x0 - .006, .045), (x0 + .012, .020), (x0 - .002, -.030)]; k = len(O); O = [(x + rng.normal(0, .0015), q + rng.normal(0, .0015)) for x, q in O]
    b = .006; ctr = (x0 + .33, 0.); ins = [(x + (ctr[0] - x) * b / max(.1, abs(x - ctr[0])), q + (ctr[1] - q) * b / max(.05, abs(q))) for x, q in O]; bow = lambda x: .006 * math.sin((x - x0) * 4.2); V = np.array([(x, q, th / 2 + bow(x)) for x, q in ins] + [(x, q, th / 2 - b + bow(x)) for x, q in O] + [(x, q, -th / 2 + bow(x)) for x, q in O]); uv = lambda p: (u0 + (u1 - u0) * (p[0] - x0 + .010) / (L + .02), v0 + (v1 - v0) * (.5 + p[1] / .262)); F, U = [], []
    for a, s in ((0, 1), (2 * k, -1)): f = tuple(a + i for i in range(k))[::s]; F.append(f); U.append([uv(V[q]) if s > 0 else (.02 + (V[q][1] + .13) / WOOD_M, (V[q][0] + .4) / WOOD_M) for q in f])
    G = Geo().add(V, F[:1], U[:1], 'RB_wood_post'); G.add(V, F[1:], U[1:], 'RB_wood_old', .85); F, U = [], []
    for i in range(k): j = (i + 1) % k; F.append((i, k + i, k + j, j)); U.append([uv(V[q]) for q in F[-1]])
    G.add(V, F, U, 'RB_wood_post', 1.06); F, U = [], []
    for i in range(k): j = (i + 1) % k; F.append((k + i, 2 * k + i, 2 * k + j, k + j)); l = np.linalg.norm(V[k + i] - V[k + j]) / WOOD_M; o = rng.uniform(0, 1); U.append([(.40, o), (.40 + .024 / WOOD_M, o), (.40 + .024 / WOOD_M, o + l), (.40, o + l)])
    G.add(V, F, U, 'RB_wood_old', .8); C = lean(np.array([1.0]))[0]; Rb = rot((0, 0, 1), -3.2) @ rot((0, 1, 0), 2); g.merge(G, Rb, C + (.0, -.020, .076))
    # crossed straw lashings hold the board on the post
    for d in (-1, 1):
        for q in range(2):
            t = np.linspace(0, 2 * np.pi, 21); w = .066 + .005 * q; z = np.sin(t) * .070 + .012; z = np.where(np.sin(t) > 0, np.maximum(z, .102 * np.clip(np.sin(t) * 3.2, 0, 1)), z); P = np.stack([np.cos(t) * w, d * np.cos(t) * (.066 + .010 * q) + (q - .5) * .022, z], 1); g.merge(rope(P + C + (0, -.022, 0), .0075, 5, rng, ends=False))
    e = C + (.018, -.022, .116); g.merge(rope(np.array([e + (-.020, .006, -.004), e + (0, .002, .006), e + (.020, -.004, -.004)]), .011, 6, rng))
    for sg in (-1, 1): q = spline([e, e + (sg * .025, -.03, .012), e + (sg * .032, -.115, .006)], 6); g.merge(rope(q, .0065, 5, rng)); g.merge(straws(np.repeat(q[-1:], 8, 0), [A(rng.normal(0, .25), -1, rng.normal(0, .25)) for _ in range(8)], .06, rng))
    for i in range(3): t = np.linspace(0, 2 * np.pi, 13); h = .70 + .018 * i; c = lean(np.array([h]))[0]; g.merge(rope(np.stack([c[0] + .067 * np.cos(t), h + .005 * np.sin(t + i), c[2] + .067 * np.sin(t)], 1), .0085, 5, rng, ends=False))
    pile = Geo()
    for i in range(8): a = i / 8 * 6.283 + rng.uniform(-.2, .2); r = rng.uniform(.115, .150); w = rng.uniform(.10, .165); s = fit((w, w * rng.uniform(.55, .75), w * .85), rng, .075, rot((0, 1, 0), rng.uniform(0, 360)), (r * math.cos(a), 0, r * math.sin(a) * .95), rng.uniform(.8, 1)); s.move((0, -s.bbox()[0][1] - .018, 0)); pile.merge(s)
    for i in range(4): a = rng.uniform(0, 6.28); w = rng.uniform(.07, .10); drop(pile, fit((w, w * .6, w * .8), rng, .06, rot((0, 1, 0), rng.uniform(0, 360)), (.105 * math.cos(a), 0, .10 * math.sin(a)), .95))
    g.merge(pile); return g


ALL = dict(campfire=g_fire, journal=g_journal, signpost=g_sign)
BUDGET = dict(campfire=(6000,), journal=(3000,), signpost=(2500,))
AO = dict(campfire=dict(reach=.22, floor=.50), journal=dict(reach=.3, sharp=55, floor=.45), signpost=dict(reach=.3, sharp=50))

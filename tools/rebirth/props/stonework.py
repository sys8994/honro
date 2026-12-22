"""Prayer cairn and stone lantern."""
from kit import *


def tree_of(g): return BVHTree.FromPolygons([tuple(v) for v in g.verts()], [list(f) for f in g.f])


def lower(pile, s, sink=.006, ground=0.):
    """Drops stone s (Geo) straight down on the pile; returns the y shift."""
    V = s.verts(); gap = V[:, 1].min() - ground
    if pile.n:
        T, S = tree_of(pile), tree_of(s); lo, hi = s.bbox()
        for p in V[::max(1, len(V) // 160)]:
            h = T.ray_cast(tuple(p), (0, -1, 0))
            if h[0] is not None: gap = min(gap, h[3])
        W = pile.verts(); W = W[(W[:, 0] > lo[0]) & (W[:, 0] < hi[0]) & (W[:, 2] > lo[2]) & (W[:, 2] < hi[2])]
        for p in W[::max(1, len(W) // 200)]:
            h = S.ray_cast(tuple(p), (0, 1, 0))
            if h[0] is not None: gap = min(gap, h[3])
    return -(gap + sink)


def drop(pile, s, sink=.006):
    s.move((0, 2., 0)); s.move((0, lower(pile, s, sink), 0)); pile.merge(s); return s


def girdle(tree, y, r, n, off, tilt=0., ph=0., dy=None, band=0.):
    """Loop around a pile at height y: rays towards the axis, then relaxed so that it hangs like a rope."""
    a = np.arange(n) / n * 2 * np.pi + ph; R = np.zeros(n); Y = y + tilt * np.cos(a) + (dy(a) if dy else 0)
    for i in range(n):
        d = A(math.cos(a[i]), 0, math.sin(a[i])); R[i] = max((r - h[3] if h[0] is not None else .06) for h in (tree.ray_cast(tuple(d * r + A(0, Y[i] + b, 0)), tuple(-d), r) for b in ((-band, 0., band) if band else (0.,))))
    hull = R.copy()
    for _ in range(60): R = np.maximum(hull, (np.roll(R, 1) + np.roll(R, -1)) / 2 * .984)
    P = np.stack([np.cos(a) * (R + off), Y, np.sin(a) * (R + off)], 1); return np.vstack([P, P[:1]])


def paper_strip(p, L, w, rng, mat='RB_paper_rope', yaw=None, tint=1., wind=.14, n=6, old=0.):
    """Torn strip of white hanji hung over a cord by its fold (Korean 금줄, not cut into zigzags): two uneven, dented tails."""
    yaw = rng.uniform(0, 360) if yaw is None else yaw; R = rot((0, 1, 0), yaw); g = Geo(); u0, v0, u1, v1 = cell('hanji', 6)
    for sg, l in ((1, L), (-1, L * rng.uniform(.25, .7))):
        t = np.linspace(0, 1, n + 1); kink = rng.uniform(.35, .75); tw = rng.normal(0, .35) + rng.normal(0, .9) * t; q = np.stack([sg * .12 * w * t + rng.normal(0, .10) * L * t * t, .004 - l * t, .006 + (wind + rng.normal(0, .06)) * l * np.where(t < kink, t * .5, kink * .5 + (t - kink) * rng.uniform(-.5, 1.4))], 1)
        f = min(1, w / .10); a = rng.uniform(0, 1 - f * .9); g.merge(strip(q @ R.T, np.stack([np.cos(tw), 0 * t, np.sin(tw)], 1) @ R.T, w * (1 + .10 * np.sin(t * 7 + l * 50)), rng.uniform(-.35, .35) + .2 * np.sin(t * 5 + sg), mat, rng, 1 if n < 5 else 2, tint if not old else np.asarray(tint) * (1 - (old * np.clip((t - rng.uniform(.35, .65)) / .5, 0, 1))[:, None] * A(.25, .42, .80)), .12, 0, rect=(u0 + a * (u1 - u0), v0 + rng.uniform(0, .2) * (v1 - v0), u0 + min(1, a + f) * (u1 - u0), v1), crumple=.0022 if n >= 5 else 0))
    return g.move(p)


def streamer(p, L, w, rng, mat, yaw=0., n=9, tint=1., ring=.016):
    """Prayer cloth tied round a cord: a drawn band and two uneven tails that open, twist and fray."""
    from spirits import fade
    g = Geo(); R = rot((0, 1, 0), yaw); a = np.arange(8) / 8 * 2 * np.pi; c = np.stack([0 * a, ring * np.cos(a), ring * np.sin(a)], 1) @ rot((0, 1, 0), 18).T; g.merge(strap(c, np.stack([0 * a, np.cos(a), np.sin(a)], 1), w * .20, .0038, 5, mat, rng, True, .8, .12))
    for sg, l in ((-1, L), (1, L * rng.uniform(.45, .8))):
        t = np.linspace(0, 1, n); an = sg * .4 + rng.uniform(.5, 2.2) * rng.choice((-1, 1)) * t; op = np.clip(t * 2.8, 0, 1); q = np.stack([sg * (.004 + .10 * L * (1 - np.exp(-3 * t))) + .010 * np.sin(t * 6 + l * 90) * t, -ring * .7 - l * t ** 1.1, ring * .9 + .012 * np.sin(t * 5 + sg) * t + .010 * t], 1)
        g.merge(strip(q, np.stack([np.cos(an), 0 * t, np.sin(an)], 1), w * (.34 + .66 * op) * (1 + .09 * np.sin(t * 15 + l * 40)), 1.2 - .75 * op + .15 * np.sin(t * 9), mat, rng, 3 if n > 6 else 2, fade(n, .1, 1., rng) * tint, .10, 5, .05))
    return Geo().merge(g, R, p)


def hang(p, L, n, tree, off=.006, out=None):
    """Path of a limp strip of length L from p: straight down, sliding along whatever it touches."""
    k = 5; m = (n - 1) * k; ds = L / m; q = np.asarray(p, float) + (0 if out is None else unit(out) * off); P = [q.copy()]; v = A(0, -1, 0) if out is None else unit(A(0, -1, 0) + .6 * unit(out))
    for _ in range(m):
        v = unit(v * .55 + A(0, -1, 0) * .45); t = q + v * ds; loc, nr, _, d = tree.find_nearest(tuple(t))
        if loc is not None:
            nr = np.array(nr); loc = np.array(loc)
            if (t - loc) @ nr < off and d < .08: t = loc + nr * off
        s = unit(t - q); q = q + s * ds; v = s; P.append(q.copy())
    return np.array(P)[::k]


def rag(p, out, L, w, tree, rng, mat, n=8, paper=False, tint=1.):
    """Strip tucked over the cord at p that follows the stones it falls on; paper is stiffer and dented."""
    from spirits import fade
    q = hang(p, L, n, tree, .007, out); t = np.linspace(0, 1, n); side = np.cross((0, 1, 0), unit(out)); an = rng.normal(0, .25) + rng.normal(0, .55) * t; D = side * np.cos(an)[:, None] + unit(out) * np.sin(an)[:, None]; q = q + side * (.012 * np.sin(t * 5 + L * 60) * t)[:, None]
    if paper:
        u0, v0, u1, v1 = cell('hanji', 6); a = rng.uniform(0, .55); return strip(q, D, w * (1 + .10 * np.sin(t * 7 + L * 50)), rng.uniform(-.4, .4) + .2 * np.sin(t * 5), mat, rng, 2, tint, .12, 0, rect=(u0 + a * (u1 - u0), v0, u0 + (a + .4) * (u1 - u0), v1), crumple=.002)
    op = np.clip(t * 3, 0, 1); return strip(q, D, w * (.36 + .64 * op) * (1 + .09 * np.sin(t * 15 + L * 40)), 1.2 - .85 * op + .12 * np.sin(t * 9), mat, rng, 3, fade(n, .1, 1., rng) * tint, .10, 5, .05)


def memo(tag, make):
    """Result of a slow simulation, kept in work/props/<tag>.pkl; delete the file after changing its inputs."""
    import pickle; p = f'{WORK}/{tag}.pkl'
    if not os.path.exists(p): r = make(); pickle.dump(r, open(p, 'wb')); materials()
    return pickle.load(open(p, 'rb'))


def seat(pile, solid, pick, sink=.010, tries=7, tilt=16.):
    """Best of a few poses for a stone thrown on a pile: turned to the slope under it and let down until it touches.
    pick() -> kind, scale, yaw, x, z; solid(kind, scale) -> Geo. Returns kind, scale, R, t."""
    best = None; T = tree_of(pile)
    for _ in range(tries):
        k, s, yaw, x, z = pick(); s = np.broadcast_to(np.asarray(s, float), 3); d = st.KINDS[STONES[k] if isinstance(k, str) else k]['dims']; w, d = d[0] * s[0], d[2] * s[2]; c, n_ = math.cos(math.radians(yaw)), math.sin(math.radians(yaw)); P = np.array([(x + u * w * .36 * c + v * d * .36 * n_, z - u * w * .36 * n_ + v * d * .36 * c) for u in (-1, 0, 1) for v in (-1, 0, 1)]); H = np.array([(lambda h: h[0][1] if h[0] is not None else 0.)(T.ray_cast((p[0], 2.4, p[1]), (0, -1, 0))) for p in P])
        m = np.linalg.lstsq(np.c_[P - (x, z), np.ones(9)], H, rcond=None)[0]; n = unit(A(-m[0], 1, -m[1])); ang = min(tilt, math.degrees(math.acos(min(1, n[1])))); ax = np.cross((0, 1, 0), n); R = (rot(ax, ang) if np.linalg.norm(ax) > 1e-6 else np.eye(3)) @ rot((0, 1, 0), yaw); t = A(x, 2., z); q = Geo().merge(solid(k, s), R, t); t = t + A(0, lower(pile, q, sink), 0); gap = t[1] - H.mean()
        if best is None or gap + t[1] * .4 < best[0]: best = gap + t[1] * .4, k, s, R, t
    return best[1:]


MOUND = (.47, .325, .50)       # half axes of the heap and its height
STEPS = ((.80, .085), (.60, .185), (.40, .285), (.21, .375))      # ledges of the hidden core: radius, height


def cairn_plan():
    """Prayer heap of thrown stones. Every stone is turned to the slope under it and let down until it touches; a
    hidden stepped core carries the inner ends of the courses, the flat ones on top are balanced by hand. List of (group, kind, scale, tint, R, t)."""
    rng = np.random.default_rng(177); X = lambda k, w: w / st.KINDS[STONES[k]]['dims'][0]; big = ('block', 'ledge', 'chunk', 'wedge', 'slab', 'long', 'flag', 'block', 'cobble'); out = []; stat = Geo()
    tone = lambda: (A(1, 1, 1), A(.86, .86, .88), A(1, .94, .85), A(.76, .73, .69))[int(rng.choice(4, p=(.34, .26, .22, .18)))] * rng.uniform(.92, 1.)
    a = np.arange(20) / 20 * 2 * np.pi; ring = lambda q, y: [(MOUND[0] * q * math.cos(t), y, MOUND[1] * q * math.sin(t)) for t in a]; V = []; F = []; y0 = -.2
    for q, y in STEPS: V += ring(q, y0) + ring(q, y); y0 = y
    V.append((0, y0, 0)); n = 20
    for k in range(2 * len(STEPS) - 1): F += [(k * n + j, (k + 1) * n + j, (k + 1) * n + (j + 1) % n, k * n + (j + 1) % n) for j in range(n)]
    F += [((2 * len(STEPS) - 1) * n + j, len(V) - 1, (2 * len(STEPS) - 1) * n + (j + 1) % n) for j in range(n)]; stat.merge(Geo().add(np.array(V), F, [[(0, 0)] * len(f) for f in F], 'RB_rock_field')); solid = lambda k, s: stone(k, s=s, tris=60)
    def put(group, pick, sink=.010, tries=7, tilt=16.): k, s, R, t = seat(stat, solid, pick, sink, tries, tilt); stat.merge(solid(k, s), R, t); out.append((group, k, s, tone(), R, t))
    def course(n, q, w, ph, sink=.012):
        o = rng.permutation(len(big))
        for j in list(range(0, n, 2)) + list(range(1, n, 2)):          # every other one first, the rest wedged between
            def pick():
                a = j / n * 2 * np.pi + ph + rng.uniform(-.12, .12); k = big[int(o[(j + int(rng.integers(0, 3))) % len(big)])]; s = X(k, rng.uniform(*w)) * rng.uniform(.9, 1.1, 3); qq = q + rng.uniform(-.05, .03); return k, s, 90 - math.degrees(a) + rng.normal(0, 24) + 180 * rng.integers(0, 2), MOUND[0] * qq * math.cos(a), MOUND[1] * qq * math.sin(a)
            put('base', pick, sink)
    for n, q0, w_, ph in ((14, .97, (.185, .245), .1), (12, .80, (.17, .22), .3)):          # foot ring, 6-8 cm in the ground, and the row behind it
        for i in range(n):
            a = i / n * 2 * np.pi + ph; k = big[(i * 2 + n) % len(big)]; s = X(k, rng.uniform(*w_)) * rng.uniform(.95, 1.1, 3); hh = st.KINDS[STONES[k]]['dims'][1] * s[1]; s = s * (max(1., .155 / hh) ** np.array([.4, 1., .4])); R = rot((0, 1, 0), 90 - math.degrees(a) + rng.normal(0, 14) + 180 * rng.integers(0, 2)) @ rot((1, 0, 0), rng.normal(5, 6)) @ rot((0, 0, 1), rng.normal(0, 6)); q = q0 + rng.uniform(-.02, .02); g = Geo().merge(solid(k, s), R, A(MOUND[0] * q * math.cos(a), 0, MOUND[1] * q * math.sin(a))); lo, hi = g.bbox(); t = A(MOUND[0] * q * math.cos(a), -lo[1] - (rng.uniform(.060, .078) if q0 > .9 else .01), MOUND[1] * q * math.sin(a)); stat.merge(solid(k, s), R, t); out.append(('base', k, s, tone(), R, t))
    course(13, .77, (.150, .205), .35); course(11, .57, (.145, .20), .8); course(8, .38, (.13, .185), .2); course(5, .18, (.135, .18), .5); course(1, .0, (.15, .17), 1.)
    for r_, w, n in ((.98, (.07, .11), 9), (.78, (.07, .115), 9), (.56, (.06, .10), 7), (.34, (.055, .09), 5)):      # thrown on by travellers
        for i in range(n):
            def pick(): a = i / n * 2 * np.pi + rng.uniform(-.35, .35); q = r_ + rng.uniform(-.1, .08); k = ('small', 'cobble', 'block', 'river', 'wedge', 'chunk')[int(rng.integers(0, 6))]; return k, X(k, rng.uniform(*w)) * A(1, 1, 1), rng.uniform(0, 360), MOUND[0] * q * math.cos(a), MOUND[1] * q * math.sin(a)
            put('loose', pick, .008, 9, 28.)
    # the wish stack: flat stones, each smaller than the last, off the middle of the heap
    cx, cz = .045, -.02; y = None
    for i, (k, w, h) in enumerate((('slab', .235, .086), ('ledge', .180, .078), ('river', .145, .060), ('slab', .114, .047), ('flag', .088, .039), ('river', .064, .029), ('cobble', .042, .027))):
        d = st.KINDS[STONES[k]]['dims']; s = X(k, w) * A(1, 1, 1); s[1] = s[0] * np.clip(h / (d[1] * s[0]), .8, 1.25); R = rot((0, 1, 0), rng.uniform(0, 360)) @ rot((rng.normal(), 0, rng.normal()), rng.uniform(1, 4)); q = solid(k, s); t = A(cx + rng.normal(0, .005), 1.4, cz + rng.normal(0, .005)); g = Geo().merge(q, R, t)
        t = t + A(0, lower(stat, g, .022 if i == 0 else .011), 0); stat.merge(q, R, t); out.append(('tower', k, s, tone(), R, t))
    return out


def gravel(spots, T, w, rng, tris=14, sink=.3, tint=(.75, 1.), kinds=('small', 'wedge', 'block', 'cobble', 'chunk')):
    """Small rubble laid on whatever is under each spot (x, z); skipped where the surface is steep."""
    g = Geo()
    for x, z in spots:
        h = T.ray_cast((x, 1.6, z), (0, -1, 0)) if T is not None else (None,) * 4; y, n = (h[0][1], np.array(h[1])) if h[0] is not None else (0., A(0, 1, 0))
        if n[1] < .75: continue
        k = kinds[int(rng.integers(0, len(kinds)))]; q = rng.uniform(*w); s = stone(k, s=q / st.KINDS[STONES[k]]['dims'][0], tris=tris, tint=A(1, .975, .94) * rng.uniform(*tint)); hh = s.bbox()[1][1] - s.bbox()[0][1]; g.merge(s, rot(rng.normal(0, 1, 3), rng.uniform(0, 40)) @ rot((0, 1, 0), rng.uniform(0, 360)), (x, y + hh * (.5 - sink), z))
    return g


def limp(p, out, L, w, tree, rng, mat, n=9, twist=1., tint=1., paper=True, wind=None):
    """Thin strip that hangs from a cord, turns about its own length and curls at the end. Paper yellows, cloth frays and fades."""
    from spirits import fade
    q = hang(p, L, n, tree, .009, out); t = np.linspace(0, 1, n); o = unit(out); side = np.cross((0, 1, 0), o); w0 = rng.uniform(0, 6.28); an = rng.normal(0, .5) + twist * (t ** 1.3) * rng.uniform(.8, 2.6) * rng.choice((-1, 1)); D = side * np.cos(an)[:, None] + o * np.sin(an)[:, None]
    q = q + side * ((.10 * L) * np.sin(t * rng.uniform(2.5, 4.5) + w0) * t)[:, None] + o * (.16 * L * rng.uniform(.2, 1.2) * t ** 2 * np.abs(np.sin(t * 3 + w0)))[:, None]
    if paper:
        u0, v0, u1, v1 = cell('hanji', 6); a = rng.uniform(0, .72); c = np.stack([1 - .06 * t, 1 - .12 * t, 1 - .30 * t ** 2], 1) * tint; return strip(q, D, w * (1 + .22 * np.sin(t * rng.uniform(4, 9) + L * 50) - .25 * t), .5 * np.sin(t * 4 + w0) + rng.uniform(-.5, .5), mat, rng, 2, c, .16, 0, rect=(u0 + a * (u1 - u0), v0, u0 + (a + .26) * (u1 - u0), v1))
    op = np.clip(t * 3, 0, 1); return strip(q, D, w * (.40 + .60 * op) * (1 + .12 * np.sin(t * 13 + L * 40)), 1.25 - .95 * op + .35 * np.sin(t * 7 + w0), mat, rng, 3, fade(n, .1, 1., rng) * tint, .12, 7, .06, thread=1.)


def g_cairn(lod):
    plan = memo('cairn', cairn_plan); rng = np.random.default_rng(178); g = Geo(); f = not lod
    size = dict(base=50, loose=22, tower=54) if f else dict(base=16, loose=12, tower=14)
    for grp, k, s, tint, R, t in plan:
        w = st.KINDS[STONES[k]]['dims'][0] * s[0]
        if lod and grp == 'loose' and w < .085: continue
        q = stone(k, s=s, R=R, at=t, tint=tint, tris=int(size[grp] * min(1.25, (w / .16)) if grp != 'tower' else size[grp] * (.5 + 2.6 * w)))
        g.merge(foot(q, .045) if grp == 'base' and q.bbox()[0][1] < .0 else q)
    if f:       # earth and needles between the stones: a low dark heap well inside
        V, F = [(0, STEPS[-1][1] - .06, 0)], []; n = 14; Q = ((.20, .290), (.38, .200), (.56, .105), (.72, .02), (.90, -.03)); a = np.arange(n) / n * 2 * np.pi
        for q, y in Q: V += [(MOUND[0] * q * math.cos(t), y + .012 * math.sin(3 * t + q * 9), MOUND[1] * q * math.sin(t)) for t in a]
        for j in range(n): F.append((0, 1 + (j + 1) % n, 1 + j)); F += [(1 + k * n + j, 1 + k * n + (j + 1) % n, 1 + (k + 1) * n + (j + 1) % n, 1 + (k + 1) * n + j) for k in range(len(Q) - 1)]
        g.merge(outward(Geo().add(np.array(V), F, clay_uv(V, F, rng), 'RB_rock_field', A(.46, .41, .38))))
    T = tree_of(g)
    if f:
        a = rng.uniform(0, 6.283, 44); q = np.r_[rng.uniform(1.04, 1.16, 18), rng.uniform(.2, .95, 26)]; g.merge(gravel(np.stack([MOUND[0] * q * np.cos(a), MOUND[1] * q * np.sin(a)], 1), T, (.028, .062), rng, 14))
    # straw rope laid round the heap: it hangs between the stones that stick out
    n = 40 if f else 13; P = girdle(T, .335, .9, n, .013, tilt=.030, ph=.6, band=.028, dy=lambda a: -.030 * np.abs(np.sin(1.5 * a + .4)) + .008 * np.sin(5 * a)); g.merge(rope(P, .0125, 6 if f else 3, rng, ends=False, twist=f)); m = n if f else 13
    out = lambda i: unit(P[i % n] * (1, 0, 1)); at = lambda deg: int(round(((math.radians(deg) - .6) % (2 * np.pi)) / (2 * np.pi) * n)) % n
    if f:
        i = at(62); g.merge(tie(P[i] + out(i) * .012, out(i), .0115, rng, drop=(.105, .155)))
        for deg, L in ((8, .13), (38, .17), (77, .12), (104, .19), (128, .10), (160, .16), (196, .12), (222, .18), (262, .13), (300, .17), (334, .11)):
            i = at(deg + rng.uniform(-6, 6)); p = P[i] + out(i) * .013 + A(0, .006, 0); w = rng.uniform(.021, .031); g.merge(limp(p, out(i), L, w, T, rng, 'RB_paper_rope', 8, 1.1)); g.merge(limp(p + np.cross((0, 1, 0), out(i)) * .012, out(i), L * rng.uniform(.35, .75), w * .85, T, rng, 'RB_paper_rope', 6, .8, .94))
        for deg, m_, L, w in ((92, 'RB_cloth_rust', .26, .044), (58, 'RB_cloth_blue', .23, .036), (122, 'RB_cloth_hemp', .25, .040), (176, 'RB_cloth_rust', .22, .040), (208, 'RB_cloth_hemp', .24, .038), (240, 'RB_cloth_blue', .20, .036), (285, 'RB_cloth_rust', .23, .040), (350, 'RB_cloth_hemp', .22, .036)):
            i = at(deg); o = out(i); a_ = np.arange(8) / 8 * 2 * np.pi; tn = np.cross((0, 1, 0), o); c = P[i] + (o[None] * np.cos(a_)[:, None] + A(0, 1, 0) * np.sin(a_)[:, None]) * .0170; g.merge(strap(c, c - P[i], .0095, .0042, 5, m_, rng, True, .85, .14))
            for sg, l in ((-1, 1.), (1, rng.uniform(.5, .75))): g.merge(limp(P[i] + o * .020 + tn * sg * .009, unit(o + tn * sg * .55), L * l, w, T, rng, m_, 8, .7, 1., False))
    else:
        for deg, L, m_ in ((8, .13, 0), (38, .17, 0), (58, .22, 3), (92, .25, 2), (122, .24, 1), (160, .16, 0), (176, .21, 2), (208, .22, 1), (222, .18, 0), (240, .19, 3), (285, .22, 2), (300, .17, 0), (350, .21, 1)):
            i = at(deg); o = out(i) * .02; s = np.cross((0, 1, 0), out(i)) * (.012 if not m_ else .019); p = P[i] + o; u0, v0, u1, v1 = cell('hanji', 8); d = s * rng.uniform(-.8, .8); g.add([p - s, p + s, p + s * .9 + d + o * .8 - A(0, L, 0), p - s * .8 + d + o * .8 - A(0, L * .9, 0)], [(0, 1, 2, 3)], [[(u0, v1), ((u0 + u1) / 2, v1), ((u0 + u1) / 2, v0), (u0, v0)] if not m_ else [(.1, .6), (.24, .6), (.24, 0.), (.1, 0.)]], ('RB_paper_rope', 'RB_cloth_hemp', 'RB_cloth_rust', 'RB_cloth_blue')[m_], .9)
    return g


# --- stone lantern ---------------------------------------------------------------------------------------------------
OCT = 1 - math.tan(math.pi / 8)           # corner cut of a regular octagon as a share of the half width


def octa(rows, m, rng, moss=lambda ang, r: False, rough=.004, tint=1., top=True, bottom=True, hip=0., streak=0.):
    """Eight-sided dressed stone from rows (y, half width[, corner lift]). Every side is mapped flat along its own slope.
    hip raises the corners of the sloping rows, streak darkens runs of rain water."""
    V, F, U = [], [], []; per = 8 * m; ph = rng.uniform(0, 90, 3); off = rng.uniform(0, 1, 8); loc = []; q8 = np.arange(8) * math.pi / 4
    for r, (y, h, *l) in enumerate(rows):
        l = l[0] if l else 0.; w = h * (1 - OCT)
        for k in range(8):
            n, t = A(math.cos(q8[k]), 0, math.sin(q8[k])), A(-math.sin(q8[k]), 0, math.cos(q8[k]))
            for i in range(m): a = -1 + 2 * i / m; V.append(n * h + t * a * w + A(0, y + l * a * a + (hip if i == 0 and r >= len(rows) - 5 else 0), 0)); loc.append(a * w)
    V = np.array(V); V = V + V * (1, 0, 1) * (fbm(V * 5 + ph, 2, 2) * rough * 4)[:, None] + A(0, 1, 0) * (vnoise(V * 8 + ph, 3) * rough * .8)[:, None]
    dy = np.r_[0, np.cumsum([math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(rows, rows[1:])])]; hm = max(r[1] for r in rows) * (1 - OCT) + .02
    for r in range(len(rows) - 1):
        for j in range(per):
            k, e = j // m, j % m == m - 1; q = (j + 1) % per; f = (r * per + j, r * per + q, (r + 1) * per + q, (r + 1) * per + j); F.append(f); ms = moss(k * 45, r); o = min(off[k], .98 - 2 * hm), off[k - 3]
            U.append([gran(o, (x + hm, y), ms) for x, y in ((loc[f[0]], dy[r]), (-loc[f[1]] if e else loc[f[1]], dy[r]), (-loc[f[2]] if e else loc[f[2]], dy[r + 1]), (loc[f[3]], dy[r + 1]))])
    for on, r, flip in ((bottom, 0, True), (top, len(rows) - 1, False)):
        if on: c = len(V); V = np.vstack([V, V[r * per:(r + 1) * per].mean(0)]); T = [(c, r * per + j, r * per + (j + 1) % per)[::-1 if flip else 1] for j in range(per)]; F += T; hh = rows[r][1] * 1.1; U += [[gran((.0, off[0]), (V[q][0] + hh, V[q][2]), not flip) for q in t] for t in T]
    an = np.arctan2(V[:, 2], V[:, 0]); st = np.clip(.5 + 1.1 * fbm(np.stack([np.cos(an) * 3.2, V[:, 1] * .5, np.sin(an) * 3.2], 1) + ph, 5, 2), 0, 1); return orient(Geo().add(V, F, U, 'RB_rock_granite', tint * (1 - streak * st)))


def lotus(y0, y1, r0, r1, hi, rng, moss=False, deep=.021):
    """Lotus moulding (복련 / 앙련) between the shaft (y0, r0) and the rim (y1, r1): eight full petals carved out of the round,
    with the tips of a second row between them."""
    per, K = (6, 6) if hi else (2, 3); n = 8 * per; T = np.linspace(0, 1, K + 1) if hi else np.array([0, .4, .85, 1.]); sg = 1 if y1 > y0 else -1; V, C, F, U = [], [], [], []; o = rng.uniform(0, 1, 2); wear = rng.uniform(.75, 1.1, 8)
    for t in T:
        a = t * math.pi / 2; r, y = r0 + (r1 - r0) * math.sin(a), y0 + (y1 - y0) * (1 - math.cos(a)); w = 1. if t < .55 else math.sqrt(max(.06, 1 - ((t - .55) / .50) ** 2))
        for j in range(n):
            p = (j / per + .5) % 1 * 2 - 1; q = abs(p) / w; k = int(j / per + .5) % 8; b = deep * wear[k] * (.40 + .60 * t) * math.sqrt(max(0., 1 - q * q)) if q < 1 else (.42 * deep * math.sqrt(max(0., 1 - ((1 - abs(p)) / .36) ** 2)) if t > .8 and 1 - abs(p) < .36 else 0.); b = b - .009 * (q >= .97) * (t < .9)
            an = j / n * 2 * math.pi; V.append((math.cos(an) * (r + b * math.sin(a + .25)), y - sg * b * math.cos(a + .25) * .8, math.sin(an) * (r + b * math.sin(a + .25)))); C.append(1. - .30 * (q >= .97))
    V = np.array(V); V = V + V * (1, 0, 1) * (fbm(V * 9, 4, 2) * .02)[:, None]; L = abs(y1 - y0) + abs(r1 - r0)
    for i in range(len(T) - 1):
        for j in range(n): f = (i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j); F.append(f); U.append([gran((.02, o[1]), ((j % (n // 2) + d) / n * 1.7, T[i + e] * L), moss) for d, e in ((0, 0), (1, 0), (1, 1), (0, 1))])
    return outward(Geo().add(V, F, U, 'RB_rock_granite', np.array(C)))


def snap(g, n, d, rng, rough=.004):
    """Knocks a piece off: everything beyond the plane n.p = d falls back to an uneven break."""
    n = unit(A(*n)); out = []
    for v in g.v: k = np.maximum(0, v @ n - d); out.append(v - n * (k + (k > 0) * rng.uniform(-rough, rough * 1.6, len(v)))[:, None])
    g.v = out; return g


def firebox(hw, y0, y1, wh, w0, w1, rng, hi):
    """Eight-sided light chamber (화사석) with an opening in every second side; sooty inside."""
    g = Geo(); e = .095; s = hw - e; ys = (y0, w0, w1, y1); o = rng.uniform(0, 1, 8); r = hw - .062
    for k in range(4):
        R = rot((0, 1, 0), 90 * k); V, F, U = [], [], []; xs = (-s, -wh, wh, s); ms = k == 2
        for y in ys: V += [(x, y, hw) for x in xs]
        for a in range(3):
            for b in range(3):
                if a != 1 or b != 1: f = (a * 4 + b, a * 4 + b + 1, a * 4 + b + 5, a * 4 + b + 4); F.append(f); U.append([gran((.2, o[k]), (V[q][0] + .3, V[q][1]), ms) for q in f])
        c = len(V)
        for y in ys: V += [(s, y, hw), (hw, y, s)]
        for a in range(3): f = (c + a * 2, c + a * 2 + 1, c + a * 2 + 3, c + a * 2 + 2); F.append(f); U.append([gran((.2, o[k + 4]), ((V[q][0] - V[q][2]) * .7 + .3, V[q][1]), k in (1, 2)) for q in f])
        g.merge(Geo().add(np.array(V), F, U, 'RB_rock_granite', 1.), R)
        O = [(-wh, w0), (wh, w0), (wh, w1), (-wh, w1)]; V = [A(x, y, hw) for x, y in O] + [A(x * .92, y + (.006 if y == w0 else -.003), r) for x, y in O] + [A(x, y, r) for x, y in ((-r, w0 - .02), (r, w0 - .02), (r, w1 + .03), (-r, w1 + .03))]; F, U = [], []; ctr = A(0, (w0 + w1) / 2, 0)
        for i in range(4): q = (i + 1) % 4; F += [(i, q, 4 + q, 4 + i), (4 + i, 4 + q, 8 + q, 8 + i)]
        for i, f in enumerate(F):
            P = np.array([V[q] for q in f]); N = np.cross(P[1] - P[0], P[2] - P[0]); want = (A(0, (w0 + w1) / 2, P[:, 2].mean()) if i % 2 == 0 else ctr) - P.mean(0)
            if N @ want < 0: F[i] = f[::-1]; P = P[::-1]
            a, b = [(2, 1), (0, 2), (0, 1)][int(np.argmax(np.abs(N)))]; U.append([gran((.2, .3), (p[a] + .3, p[b]), False) for p in P])
        g.merge(Geo().add(np.array(V), F, U, 'RB_rock_granite', np.array([.85] * 4 + [.52] * 8)), R)
    q = [(x * r, z * r) for x, z in ((-1, -1), (-1, 1), (1, 1), (1, -1))]; V = np.array([(x, w0 - .02, z) for x, z in q] + [(x, w1 + .03, z) for x, z in q]); g.add(V, [(0, 1, 2, 3), (7, 6, 5, 4)], [[gran((.2, .3), (V[i][0] + .3, V[i][2]), False) for i in f] for f in ((0, 1, 2, 3), (7, 6, 5, 4))], 'RB_rock_granite', .5); return g


def g_lantern(lod):
    """Korean 석등: square ground stone, carved lotus foot, eight-sided shaft, lotus capital, eight-sided firebox, one thick
    roof stone with blunt eaves and raised hips, lotus bud. Old: broken corners, leaning, washed by rain."""
    rng = np.random.default_rng(91); g = Geo(); hi = not lod; m = 4 if hi else 1; ru = .006 if hi else 0; north = lambda a, r: a in (225, 270); T = Geo()
    base = block((.70, .150, .655), rng, n=(5, 2, 5) if hi else (1, 1, 1), rough=.010 if hi else 0, bevel=.017, chips=6 if hi else 0).move((0, .047, 0)); snap(base, (1, .55, .8), .395, rng); snap(base, (-.15, .75, 1), .262, rng) if hi else 0; g.merge(base, rot((0, 1, 0), 2), (.002, 0, -.002))
    g.merge(lotus(.262, .116, .128, .246, hi, rng)); g.merge(octa([(.236, .150), (.262, .152), (.272, .143)] if hi else [(.24, .150), (.272, .148)], 2 if hi else 1, rng, rough=ru, bottom=False, tint=.95))
    T.merge(octa([(.262, .108), (.40, .104), (.52, .1035), (.625, .106)] if hi else [(.262, .108), (.625, .106)], 2 if hi else 1, rng, north, ru * .8, top=False, bottom=False, streak=.34 if hi else .16))
    T.merge(lotus(.604, .700, .118, .208, hi, rng, deep=.018)); T.merge(octa([(.690, .200), (.702, .226), (.748, .229), (.760, .219)] if hi else [(.690, .21), (.700, .226), (.760, .225)], m, rng, lambda a, r: r > 1 and a in (180, 225, 270), ru, streak=.25))
    T.merge(firebox(.180, .757, 1.090, .060, .815, 1.020, rng, hi))
    R = [(1.080, .172), (1.084, .262), (1.070, .316, .006), (1.080, .332, .009), (1.156, .338, .013), (1.174, .324, .012), (1.222, .238, .006), (1.264, .164, .002), (1.300, .104), (1.310, .092)] if hi else [(1.080, .172), (1.074, .328, .008), (1.166, .335, .013), (1.232, .216, .004), (1.310, .094)]
    roof = octa(R, m if hi else 2, rng, lambda a, r: r >= (4 if hi else 2) and a in (135, 180, 225, 270), ru * .8, hip=.006 if hi else 0, streak=.22)
    snap(roof, (math.cos(.3927), .28, math.sin(.3927)), .640, rng); snap(roof, (math.cos(3.534), -.2, math.sin(3.534)), .118, rng) if hi else 0; T.merge(roof, rot((0, 1, 0), 3))
    n = 12 if hi else 8; prof = [(1.302, .070), (1.314, .078), (1.326, .060), (1.336, .053), (1.354, .067), (1.378, .074), (1.402, .067), (1.424, .043), (1.442, .010)] if hi else [(1.302, .076), (1.332, .053), (1.366, .073), (1.404, .066), (1.442, .012)]; a = np.arange(n) / n * 2 * np.pi; o = rng.uniform(0, .4)
    V = np.vstack([np.stack([np.cos(a) * r, np.full(n, y), np.sin(a) * r], 1) for y, r in prof]); V = V + V * (1, 0, 1) * (fbm(V * 12, 6, 2) * .05)[:, None]; F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(len(prof) - 1) for j in range(n)] + [tuple((len(prof) - 1) * n + j for j in range(n))[::-1]]; U = [[gran((o, .2), ((q % n + (1 if (q % n == 0 and f[0] % n == n - 1) else 0)) / n * .5, V[q][1]), True) for q in f] for f in F]; T.merge(orient(Geo().add(V, F, U, 'RB_rock_granite')))
    # a stub of candle in a pool of wax, runs down its side
    u0, v0, u1, v1 = cell('wax', 6); k = 10 if hi else 5; C = np.array([(0, .797, 0), (0, .809, 0), (.001, .822, 0), (.003, .954, 0), (.003, .965, 0), (.003, .957, 0)] if hi else [(0, .80, 0), (0, .82, 0), (.003, .965, 0)]); wuv = lambda i, j, s: (u0 + (u1 - u0) * j / k, v0 + (v1 - v0) * min(1, s / .18)); cp = lambda _: (lambda x, y: ((u0 + u1) / 2 + x * .01, (v0 + v1) / 2 + y * .01))
    T.merge(tube(C, [.052, .042, .026, .0215, .0195, .010] if hi else [.05, .028, .021], k, wuv, 'RB_wood_relic', cp, tint=np.repeat(np.linspace(1, .8, len(C))[:, None], 3, 1), lobes=(lambda a, s: 1 + (.17 * np.sin(3 * a) if s < .02 else .04 * np.sin(2 * a))) if hi else None))
    if hi:
        for q, l in ((.4, .055), (1.9, .10), (3.6, .072), (5.0, .034)): d = A(math.cos(q), 0, math.sin(q)); p = A(.003, .964, 0) + d * .0175; T.merge(tube(np.array([p, p + d * .0045 - (0, l * .5, 0), p + d * .006 - (0, l, 0)]), [.0034, .0036, .0055], 4, wuv, 'RB_wood_relic', cp))
        u0, v0, u1, v1 = cell('dark', 8); T.merge(tube(np.array([(.003, .955, 0), (.004, .974, .001), (.009, .984, .002)]), [.0032, .0026, .0018], 4, lambda i, j, s: (u0 + .01 * j, v0 + s), 'RB_wood_relic'))
        for t, w in ((.5, .075), (1.9, .055), (2.6, .09), (4.1, .06), (5.3, .07)): g.merge(stone(('small', 'river', 'cobble')[int(t * 10) % 3], .05, w / .2, rot((0, 1, 0), 60 * t), (.375 * math.cos(t), .010, .352 * math.sin(t)), .9))
    g.merge(T, rot((.4, 0, 1), 1.5), (.004, 0, 0)); return g


ALL = dict(seonang_cairn=g_cairn, stone_lantern=g_lantern)
BUDGET = dict(seonang_cairn=(7000, 1500), stone_lantern=(4000, 900))
AO = dict(stone_lantern=dict(sharp=40, reach=.35), seonang_cairn=dict(reach=.35, sharp=60))

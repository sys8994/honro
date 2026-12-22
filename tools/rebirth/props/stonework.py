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


def girdle(tree, y, r, n, off, tilt=0., ph=0., dy=None):
    """Loop around a pile at height y: rays towards the axis, then relaxed so that it hangs like a rope."""
    a = np.arange(n) / n * 2 * np.pi + ph; R = np.zeros(n); Y = y + tilt * np.cos(a) + (dy(a) if dy else 0)
    for i in range(n):
        d = A(math.cos(a[i]), 0, math.sin(a[i])); h = tree.ray_cast(tuple(d * r + A(0, Y[i], 0)), tuple(-d), r); R[i] = r - h[3] if h[0] is not None else .06
    hull = R.copy()
    for _ in range(60): R = np.maximum(hull, (np.roll(R, 1) + np.roll(R, -1)) / 2 * .984)
    P = np.stack([np.cos(a) * (R + off), Y, np.sin(a) * (R + off)], 1); return np.vstack([P, P[:1]])


def paper_strip(p, L, w, rng, mat='RB_paper_rope', yaw=None, tint=1., wind=.14, n=6):
    """Torn strip of white hanji hung over a cord by its fold (Korean 금줄, not cut into zigzags): two uneven, dented tails."""
    yaw = rng.uniform(0, 360) if yaw is None else yaw; R = rot((0, 1, 0), yaw); g = Geo(); u0, v0, u1, v1 = cell('hanji', 6)
    for sg, l in ((1, L), (-1, L * rng.uniform(.25, .7))):
        t = np.linspace(0, 1, n + 1); kink = rng.uniform(.35, .75); tw = rng.normal(0, .35) + rng.normal(0, .9) * t; q = np.stack([sg * .12 * w * t + rng.normal(0, .10) * L * t * t, .004 - l * t, .006 + (wind + rng.normal(0, .06)) * l * np.where(t < kink, t * .5, kink * .5 + (t - kink) * rng.uniform(-.5, 1.4))], 1)
        f = min(1, w / .10); a = rng.uniform(0, 1 - f * .9); g.merge(strip(q @ R.T, np.stack([np.cos(tw), 0 * t, np.sin(tw)], 1) @ R.T, w * (1 + .10 * np.sin(t * 7 + l * 50)), rng.uniform(-.35, .35) + .2 * np.sin(t * 5 + sg), mat, rng, 1 if n < 5 else 2, tint, .12, 0, rect=(u0 + a * (u1 - u0), v0 + rng.uniform(0, .2) * (v1 - v0), u0 + min(1, a + f) * (u1 - u0), v1), crumple=.0022 if n >= 5 else 0))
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


_cairn = {}


def cairn_plan():
    """Stones of the prayer pile, settled by the rigid-body solver: list of (kind, scale, tint, cell, R, t)."""
    if _cairn: return _cairn['p']
    rng = np.random.default_rng(77); items = []; X = lambda k, w: w / st.KINDS[STONES[k]]['dims'][0]; turn = lambda lean=8.: rot((0, 1, 0), rng.uniform(0, 360)) @ rot((rng.normal(), 0, rng.normal()), rng.uniform(-lean, lean))
    def course(n, rx, rz, y, w, kinds, ph, group, cx=0., out=0.):
        for i in range(n):
            a = i / n * 2 * np.pi + ph + rng.uniform(-.10, .10); k = kinds[i % len(kinds)]; s = X(k, rng.uniform(*w)); long_ = rot((0, 1, 0), 90 - math.degrees(a) + rng.normal(0, 16) + 180 * rng.integers(0, 2)); items.append((group, k, s * rng.uniform(.92, 1.08, 3), rng.uniform(.82, 1.), long_ @ rot((rng.normal(), 0, rng.normal()), rng.uniform(4, 13)), A(cx + rx * math.cos(a), y, rz * math.sin(a))))
    for x, w in ((-.13, .36), (.13, .34), (0., .32)): items.append(('core', 'chunk', X('chunk', w), .7, turn(4), A(x, .10, 0)))
    items.append(('core', 'block', X('block', .34), .7, turn(4), A(0, .27, 0)))
    # the mound is packed: neighbours touch and bite into the course below; only the crown is balanced
    course(9, .405, .240, .062, (.30, .37), ('block', 'wedge', 'chunk', 'cobble', 'long', 'chunk', 'block', 'cobble', 'wedge'), 0., 'base')
    course(8, .290, .168, .205, (.25, .31), ('cobble', 'chunk', 'block', 'slab', 'wedge', 'cobble', 'long', 'chunk'), .4, 'base', -.010)
    course(6, .180, .108, .325, (.21, .26), ('cobble', 'block', 'wedge', 'cobble', 'chunk', 'slab'), 1., 'base', -.015)
    course(3, .078, .048, .415, (.19, .23), ('chunk', 'cobble', 'block'), .3, 'base', -.018)
    # the tower: flat, water-worn stones, each one smaller than the last
    y = .60
    for k, w, h in (('slab', .230, .098), ('river', .190, .076), ('slab', .158, .066), ('river', .126, .055), ('slab', .100, .046), ('small', .074, .050), ('river', .050, .026)):
        d = st.KINDS[STONES[k]]['dims']; s = X(k, w); items.append(('tower', k, s * np.array([1, np.clip(h / (d[1] * s), .8, 1.25), 1]), rng.uniform(.90, 1.), rot((0, 1, 0), rng.uniform(0, 360)), A(-.016, y, .002))); y += h + .010
    solid = lambda it: stone(it[1], .075, it[2]); mv = [i for i, it in enumerate(items) if it[0] in ('pile', 'tower')]; fixed = Geo()
    for it in items:
        if it[0] in ('core', 'base'): fixed.merge(solid(it), it[4], it[5])
    pose = {i: (it[4], it[5]) for i, it in enumerate(items)}; stat = fixed
    # one stone at a time, each lands on stones already at rest; one that rolls off is laid where it was meant to go
    for n_, i in enumerate(mv):
        g = solid(items[i]); R, t = pose[i]; q = Geo().merge(g, R, t).move((0, 1.2, 0)); t0 = t + A(0, 1.2 + lower(stat, q, 0.), 0); (R1, t1), = settle([g], [(R, t0 + A(0, .003, 0))], static=[stat], frames=55, friction=.95, damp=(.4, .75)); slid = np.linalg.norm((t1 - t0) * (1, 0, 1)); far = slid > (.085 if items[i][0] == 'pile' else .030) or t1[1] < t0[1] - .10
        if far or n_ < 3: R1, t1 = R @ rot((1, 0, .4), (3, -4, 2)[min(n_, 2)]), t0 - A(0, (.030, .016, .010)[min(n_, 2)], 0)          # the first flat ones are bedded, not balanced
        pose[i] = (R1, t1 - A(0, .002, 0)); stat = Geo().merge(stat).merge(g, R1, pose[i][1]); print('  stone', i, items[i][1], 'slid %.3f' % slid, 'laid' if far else '')
    materials(); _cairn['p'] = [(it[0], it[1], it[2], it[3], *pose[i]) for i, it in enumerate(items)]; return _cairn['p']


def g_cairn(lod):
    plan = cairn_plan(); rng = np.random.default_rng(78); g = Geo(); f = not lod; size = dict(core=.16, base=.082, pile=.070, tower=.048) if f else dict(core=.5, base=.17, pile=.16, tower=.10)
    for grp, k, s, tint, R, t in plan:
        if lod and grp == 'core': continue
        g.merge(stone(k, size[grp], s, R, t, tint))
    pile = Geo().merge(g); T = tree_of(pile)
    def ring(sx, sz, a, b): t = rng.uniform(0, 6.283); q = rng.uniform(a, b); return sx * q * math.cos(t), sz * q * math.sin(t)
    small = Geo(); taken = []
    def rest(spot, w, cell_):      # a loose stone may only lie where there is something level under its middle
        k = ('small', 'river', 'cobble', 'slab')[int(rng.integers(0, 4))]
        for _ in range(16):
            x, z = spot(); s = stone(k, cell_, w / st.KINDS[STONES[k]]['dims'][0], rot((0, 1, 0), rng.uniform(0, 360)), (x, 2., z), rng.uniform(.84, 1.)); h = T.ray_cast((x, 1.4, z), (0, -1, 0)); y, nrm = (h[0][1], h[1]) if h[0] is not None else (0., (0, 1, 0))
            if nrm[1] < .82 or y > .5: continue
            s = Geo().merge(s, None, (-x, -2, -z)); ax = np.cross((0, 1, 0), nrm); l = np.linalg.norm(ax); s = Geo().merge(s, rot(ax, math.degrees(math.asin(min(1, l)))) if l > 1e-3 else None, (x, y, z)); lo = lower(pile, Geo().merge(s).move((0, .5, 0)), .004) + .5
            if abs(lo) < .05 and all((x - a) ** 2 + (z - b) ** 2 > (w * .5 + c * .45) ** 2 for a, b, c in taken): taken.append((x, z, w)); small.merge(s.move((0, lo, 0))); return
    if f:
        for i in range(14): rest(lambda: ring(.47, .31, .95, 1.12), rng.uniform(.05, .10), .05)       # small stones added by travellers
        for i in range(12): rest(lambda: ring(.40, .24, .2, .85), rng.uniform(.035, .062), .04)
    g.merge(small)
    # straw rope laid round the pile: it hangs between the stones that stick out
    n = 36 if f else 12; P = girdle(T, .372, .9, n, .011, tilt=.022, ph=.6, dy=lambda a: -.034 * np.abs(np.sin(1.5 * a + .4)) + .008 * np.sin(5 * a)); g.merge(rope(P, .0125, 6 if f else 3, rng, ends=False, twist=f))
    out = lambda i: unit(P[i] * (1, 0, 1)); yaw = lambda i: math.degrees(math.atan2(out(i)[0], out(i)[2]))
    if f:
        e = P[10] + out(10) * .012; g.merge(tie(e, out(10), .0115, rng, drop=(.105, .155)))
        top = lambda i: P[i] + out(i) * .004 + A(0, .0125, 0)
        for i, L in ((1, .15), (4, .095), (7, .17), (14, .12), (17, .075), (22, .16), (28, .10), (33, .135)): g.merge(rag(top(i), out(i), L, rng.uniform(.026, .040), T, rng, 'RB_paper_rope', 7, True)); g.merge(rag(top(i) + A(0, .002, 0) + np.cross((0, 1, 0), out(i)) * .014, out(i), L * rng.uniform(.3, .6), rng.uniform(.022, .034), T, rng, 'RB_paper_rope', 4, True, .92))
        for i, m, L, w in ((12, 'RB_cloth_rust', .25, .046), (3, 'RB_cloth_hemp', .24, .036), (25, 'RB_cloth_rust', .19, .038), (19, 'RB_cloth_hemp', .21, .040), (30, 'RB_cloth_blue', .17, .032)):
            a_ = np.arange(8) / 8 * 2 * np.pi; tn = unit(P[i + 1] - P[i - 1]); c = P[i] + (out(i)[None] * np.cos(a_)[:, None] + A(0, 1, 0) * np.sin(a_)[:, None]) * .0165; g.merge(strap(c, c - P[i], .0085, .0038, 5, m, rng, True, .8, .12))
            for sg, l in ((-1, 1.), (1, rng.uniform(.5, .75))): g.merge(rag(P[i] + out(i) * .017 + tn * sg * .008, unit(out(i) + tn * sg * .5), L * l, w, T, rng, m, 8))
    else:
        for i, L, m in ((0, .15, 0), (2, .15, 0), (4, .20, 1), (7, .14, 0), (8, .15, 2), (9, .12, 0), (11, .22, 2)):
            o = out(i) * .02; s = np.cross((0, 1, 0), out(i)) * (.018 if not m else .020); p = P[i] + o; u0, v0, u1, v1 = cell('hanji', 8); d = s * rng.uniform(-.5, .5); g.add([p - s, p + s, p + s * .9 + d + o * .4 - A(0, L, 0), p - s * .8 + d + o * .4 - A(0, L * .9, 0)], [(0, 1, 2, 3)], [[(u0, v1), ((u0 + u1) / 2, v1), ((u0 + u1) / 2, v0), (u0, v0)] if not m else [(.1, .6), (.24, .6), (.24, 0.), (.1, 0.)]], ('RB_paper_rope', 'RB_cloth_rust', 'RB_cloth_hemp')[m], .9)
    return g


# --- stone lantern ---------------------------------------------------------------------------------------------------
def petals(y0, y1, h0, h1, per, rng, lift=.007):
    """Low flat lotus band on the slope of a square pedestal (복련): plain round-ended petals, tips down."""
    g = Geo()
    for s in range(4):
        R = rot((0, 1, 0), 90 * s)
        for i in range(per):
            w = 2 * h0 / per; c = (i + .5 - per / 2) * w; w0, w1 = w * .47 * rng.uniform(.95, 1.03), w * .40 * h1 / h0 * 1.12; O = []
            for t, k in ((.98, 1.), (.55, 1.0), (.26, .93), (.10, .66), (.03, .30)): O.append((k, t))
            pts = [(-k * (w1 + (w0 - w1) * (1 - t)), t) for k, t in O] + [(k * (w1 + (w0 - w1) * (1 - t)), t) for k, t in O[::-1]]; n = len(pts); pos = lambda x, t, d: A(c * (1 - t * (1 - h1 / h0)) + x, y0 + (y1 - y0) * t, h0 + (h1 - h0) * t) + unit(A(0, h0 - h1, y1 - y0)) * d
            V = [pos(x, t, -.004) for x, t in pts] + [pos(x * .86, .5 + (t - .5) * .90, lift) for x, t in pts]; F = [tuple(range(n, 2 * n))] + [(a, (a + 1) % n, n + (a + 1) % n, n + a) for a in range(n - 1)]; o = rng.uniform(0, 1), rng.uniform(.1, .4); q = Geo().add(np.array(V), F, [[gran((o[1], o[0]), (V[k][0] + .3, V[k][1] * 1.4), False) for k in f] for f in F], 'RB_rock_granite', .88)
            v = q.verts(); fc = q.f[0]
            if np.cross(v[fc[1]] - v[fc[0]], v[fc[2]] - v[fc[0]]) @ A(0, .5, 1) < 0: q.f = [f[::-1] for f in q.f]; q.uv = [u[::-1] for u in q.uv]
            g.merge(q, R)
    return g


def firebox(hw, y0, y1, wh, w0, w1, hi, rng):
    """Solid light chamber (화사석) with a plain rectangular opening in every side."""
    H, c = y1 - y0, (y0 + y1) / 2; ys = (w0 - c, w1 - c); inside = lambda d, sg, a, b: d != 1 and (abs(b) < wh and ys[0] < a < ys[1] if d == 0 else abs(a) < wh and ys[0] < b < ys[1])
    # face axes: d = 0 spans (y, z), d = 2 spans (x, y)
    g = block((2 * hw, H, 2 * hw), rng, bevel=.012 if hi else .004, rough=.003, grid=((-wh, wh), ys, (-wh, wh)), hole=lambda d, sg, a, b: inside(d, sg, a, b), moss=((2, -1),)).move((0, c, 0)); V, F = [], []; r = hw - .085
    for s in range(4):       # reveals and the inner wall, sooty from the flame
        R = rot((0, 1, 0), 90 * s); b = len(V); O = [(-wh, w0), (wh, w0), (wh, w1), (-wh, w1)]; V += [R @ A(x, y, hw - .001) for x, y in O] + [R @ A(x * .94, y + (.008 if y == w0 else -.004), r) for x, y in O] + [R @ A(x, y, r) for x, y in ((-r, w0 - .02), (r, w0 - .02), (r, w1 + .03), (-r, w1 + .03))]
        for i in range(4): k = (i + 1) % 4; F += [(b + i, b + k, b + 4 + k, b + 4 + i), (b + 4 + i, b + 4 + k, b + 8 + k, b + 8 + i)]
    b = len(V); V += [(x * r, w0 - .02, z * r) for x, z in ((-1, -1), (-1, 1), (1, 1), (1, -1))] + [(x * r, w1 + .03, z * r) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; F += [(b, b + 1, b + 2, b + 3), (b + 4, b + 5, b + 6, b + 7)]; V = np.array(V); U = []; ctr = A(0, (w0 + w1) / 2, 0)
    for i, f in enumerate(F):
        P = V[list(f)]; n = np.cross(P[1] - P[0], P[2] - P[0]); want = (A(0, (w0 + w1) / 2, 0) + (P.mean(0) - ctr) * (1, 0, 1)) - P.mean(0) if i < 32 and i % 2 == 0 else ctr - P.mean(0)
        if n @ want < 0: F[i] = f[::-1]; P = P[::-1]
        a, k = [(2, 1), (0, 2), (0, 1)][int(np.argmax(np.abs(n)))]; U.append([gran((.2, .3), (p[a] + .3, p[k]), False) for p in P])
    return g.add(V, F, U, 'RB_rock_granite', .55)


def g_lantern(lod):
    """Humble Joseon 석등: square plinth, pedestal with a flat lotus band, short plain shaft, solid firebox, heavy low roof, small bud."""
    rng = np.random.default_rng(91); g = Geo(); hi = not lod; m = 4 if hi else 1; ru = .004 if hi else 0; north = lambda s, r: s == 2
    g.merge(block((.70, .135, .655), rng, n=(4, 1, 4) if hi else (1, 1, 1), rough=.007 if hi else 0, bevel=.014, chips=5 if hi else 0), rot((0, 1, 0), 2), (.002, .055, -.002))
    g.merge(frustum([(.112, .262, .258), (.172, .264, .260), (.180, .256, .252), (.262, .168, .165), (.268, .158, .155)] if hi else [(.112, .262, .258), (.175, .262, .258), (.268, .16, .157)], m, rng, lambda s, r: r > 1 and s in (2, 3), rough=ru, bottom=False, top=True))
    if hi: g.merge(petals(.180, .262, .256, .168, 3, rng))
    g.merge(frustum([(.255, .124, .122), (.44, .119, .117), (.625, .116, .114)] if hi else [(.255, .124, .122), (.625, .116, .114)], 2 if hi else 1, rng, north, c=.026, rough=ru, top=False, bottom=False))
    g.merge(frustum([(.612, .128, .126), (.624, .140, .138), (.690, .222, .219), (.700, .234, .231), (.752, .236, .233), (.760, .226, .223)] if hi else [(.612, .13, .128), (.695, .230, .228), (.758, .234, .231)], m, rng, lambda s, r: r > 2 and s == 2, rough=ru, bottom=True, top=True))
    g.merge(firebox(.180, .757, 1.085, .078, .815, 1.020, hi, rng))
    # one heavy roof stone: straight eaves, the corners barely lifted, hips worn round
    R = [(1.078, .172, .170), (1.084, .268, .264), (1.074, .322, .318, .012), (1.086, .334, .330, .016), (1.142, .338, .334, .024), (1.156, .328, .324, .025), (1.200, .236, .233, .010), (1.250, .160, .158, .004), (1.296, .100, .099), (1.304, .090, .089)] if hi else [(1.078, .172, .170), (1.078, .33, .326, .012), (1.150, .334, .330, .022), (1.215, .21, .208, .008), (1.30, .095, .094)]
    top = len(R); roof = frustum(R, 6 if hi else 2, rng, (lambda s, r: r >= 5 and s in (2, 3)) if hi else (lambda s, r: r >= 2 and s in (2, 3)), c=.014, rough=ru, bottom=True, top=True)
    if hi:       # a bite out of one eave corner
        c = A(.334, 1.12, .33); roof.v = [v - unit(A(1, .15, 1)) * (np.clip(1 - np.linalg.norm(v - c, axis=1) / .105, 0, 1) ** .7 * .045)[:, None] for v in roof.v]
    g.merge(roof)
    n = 12 if hi else 6; prof = [(1.296, .070), (1.310, .074), (1.322, .058), (1.334, .053), (1.354, .066), (1.378, .072), (1.402, .065), (1.424, .043), (1.442, .010)] if hi else [(1.296, .072), (1.33, .053), (1.378, .072), (1.442, .012)]; a = np.arange(n) / n * 2 * np.pi; o = rng.uniform(0, .4)
    V = np.vstack([np.stack([np.cos(a) * r, np.full(n, y), np.sin(a) * r], 1) for y, r in prof]); V = V + V * (1, 0, 1) * (fbm(V * 12, 6, 2) * .05)[:, None]; F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(len(prof) - 1) for j in range(n)] + [tuple((len(prof) - 1) * n + j for j in range(n))[::-1]]; U = [[gran((o, .2), ((q % n + (1 if (q % n == 0 and f[0] % n == n - 1) else 0)) / n * .5, V[q][1]), True) for q in f] for f in F]; g.merge(orient(Geo().add(V, F, U, 'RB_rock_granite')))
    if hi:   # a stub of candle in a pool of wax
        u0, v0, u1, v1 = cell('wax', 6); C = np.array([(0, .797, 0), (0, .812, 0), (.001, .845, 0), (.002, .958, 0), (.002, .965, 0)]); g.merge(tube(C, [.052, .040, .024, .021, .012], 8, lambda i, j, s: (u0 + (u1 - u0) * j / 8, v0 + (v1 - v0) * min(1, s / .18)), 'RB_wood_relic', lambda k: (lambda x, y: ((u0 + u1) / 2 + x * .01, (v0 + v1) / 2 + y * .01))))
        u0, v0, u1, v1 = cell('dark', 8); g.merge(tube(np.array([(.002, .962, 0), (.004, .980, .001)]), [.003, .002], 4, lambda i, j, s: (u0 + .01 * j, v0 + s), 'RB_wood_relic'))
        for t, w in ((.5, .075), (1.9, .055), (2.6, .09), (4.1, .06), (5.3, .07)): g.merge(stone(('small', 'river', 'cobble')[int(t * 10) % 3], .05, w / .2, rot((0, 1, 0), 60 * t), (.375 * math.cos(t), .010, .352 * math.sin(t)), .9))
    L = rot((.4, 0, 1), .9); g.v = [np.where(v[:, 1:2] > .2, (v - A(0, .2, 0)) @ L.T + A(0, .2, 0), v) for v in g.v]; return g


_c = g_cairn
def g_cairn(lod): g = _c(lod); g.v = [v * (1.0, 1.07, 1.) for v in g.v]; return g          # to the height of the fixed collision


ALL = dict(seonang_cairn=g_cairn, stone_lantern=g_lantern)
BUDGET = dict(seonang_cairn=(7000, 1500), stone_lantern=(4000, 900))
AO = dict(stone_lantern=dict(sharp=40, reach=.35), seonang_cairn=dict(reach=.35, sharp=60))

"""Soul knots (넋매듭) and the taboo rope (금줄)."""
from kit import *
from stonework import paper_strip


def cord(P, r, segs, rng, mat, tint=1., twist=9.):
    """Twisted cloth cord; the lobes give the ply its silhouette."""
    o = rng.uniform(0, 1, 2); R, r = r, float(np.mean(r)); L = lambda a, s: 1 + .16 * np.cos(2 * a + s / r * .55)
    return tube(P, R, segs, lambda i, j, s: (o[0] + j / segs * 6.283 * r / CLOTH_M + s * twist * .12, o[1] + s / CLOTH_M), mat, lambda k: (lambda x, y: (o[0] + x * r / CLOTH_M, o[1] + y * r / CLOTH_M)), lobes=L if segs >= 6 else None, tint=tint)


def fade(n, t0, t1, rng, dirt=1.):
    """Vertex tint along a strip: deep colour in the knot, bleached and then soiled towards the end."""
    t = np.linspace(t0, t1, n)[:, None]; c = np.array([.74, .70, .68]) + (1 - np.array([.74, .70, .68])) * np.clip(t * 1.7, 0, 1); d = np.clip((t - .62) / .38, 0, 1) * dirt * rng.uniform(.5, 1.); return c * (1 - d * np.array([.34, .40, .45]))


def knot(mat):
    """넋매듭: torn cloth tied round a branch. A drawn-up knot of three crossings, two slack loops, uneven tails."""
    def make(lod):
        rng = np.random.default_rng(83); g = Geo(); f = not lod; Z = .018; c = 4 if f else 2
        # the strip that goes round the branch: up, over, and back down behind the knot
        q = spline([(-.007, .016, Z - .006), (-.016, .050, Z - .010), (-.005, .086, Z - .015), (-.017, .124, Z - .025), (-.002, .150, Z - .030), (.017, .143, Z - .017), (.019, .108, Z - .006), (.006, .078, Z - .004), (.014, .044, Z - .003), (.007, .016, Z - .004)], 24 if f else 9); t = np.linspace(0, 1, len(q)); tw = 1.2 + 2.2 * t
        g.merge(strip(q, np.stack([np.cos(tw), 0 * t, np.sin(tw)], 1), .019 + .004 * np.sin(t * 9), .95 + .25 * np.sin(t * 11), mat, rng, c, fade(len(q), .25, .25, rng), fray=0))
        # heart: a tight trefoil, every crossing passes over and under
        n = 34 if f else 15; t = np.arange(n) / n * 2 * np.pi; S = .0098; P = np.stack([np.sin(t) + 2 * np.sin(2 * t), np.cos(t) - 2 * np.cos(2 * t), -1.18 * np.sin(3 * t)], 1) * (S * 1.06, S * .98, S) @ rot((0, 0, 1), 21).T @ rot((1, 0, 0), -8).T; r = 1 + .10 * np.sin(2 * t + 1)
        g.merge(strap(P + (0, .001, Z), (0, 0, 1), .0118 * r, .0078, 7 if f else 4, mat, rng, True, .80 + .12 * np.cos(3 * t + .5)[:, None] * np.ones(3), .12 if f else 0))
        a = np.arange(9 if f else 5) / (9 if f else 5) * 2 * np.pi; ring = np.stack([.0165 * np.cos(a), -.032 + .003 * np.sin(a + 1), Z + .0125 * np.sin(a)], 1); g.merge(strap(ring, np.stack([np.cos(a), 0 * a, np.sin(a)], 1), .0085, .0050, 6 if f else 3, mat, rng, True, .78, .14 if f else 0))          # collar that gathers the tails
        # slack loops: they leave the knot, open, and sink under their own weight
        for pts, w, tw0, tw1 in (([(-.010, .008, Z + .004), (-.040, .030, Z + .012), (-.076, .024, Z + .010), (-.108, -.016, Z), (-.128, -.072, Z - .006), (-.116, -.122, Z + .002), (-.082, -.118, Z + .015), (-.050, -.066, Z + .018), (-.010, -.014, Z + .008)], .029, .45, 1.15), ([(.010, .006, Z + .004), (.036, .020, Z + .014), (.064, .006, Z + .012), (.078, -.034, Z + .002), (.064, -.070, Z), (.042, -.056, Z + .014), (.026, -.026, Z + .016), (.010, -.012, Z + .008)], .021, 2.6, 1.9)):
            m = 22 if f else 11; q = spline(pts, m); t = np.linspace(0, 1, m); T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; side = np.cross(T, (0, 0, 1.)); an = tw0 + (tw1 - tw0) * np.sin(np.pi * t) + .25 * np.sin(5 * t); open_ = np.clip(np.sin(np.pi * t) * 1.9, 0, 1)
            g.merge(strip(q, side * np.sin(an)[:, None] + A(0, 0, 1) * np.cos(an)[:, None], w * (.46 + .54 * open_) * (1 + .13 * np.sin(t * 11 + w * 90)), 1.15 - .62 * open_ + .22 * np.sin(t * 9 + 1), mat, rng, c, fade(m, .1, .1, rng) + .22 * open_[:, None], ragged=.08, fray=0, wave=.05))
        # tails: no two of the same width or length, folded where they leave the knot, turning as they fall
        for x, dx, dz, L, w, tw0, tw1, cl in ((-.008, -.040, .016, .208, .040, .35, 1.75, .45), (.010, .118, .014, .182, .030, -.5, -2.0, .60), (.001, .010, .036, .118, .022, .9, -.3, .75), (.012, .020, -.006, .196, .013, 0, 3.6, 1.1))[:4 if f else 3]:
            m = 13 if f else 6; t = np.linspace(0, 1, m); ph = rng.uniform(0, 6.28); q = np.stack([x + dx * (1 - np.exp(-t * 2.6)) + .009 * np.sin(t * 6 + ph) * t, -.026 - L * t ** 1.08, Z + dz * np.sin(t * 2.2) + .006 * np.sin(t * 7 + ph) * t], 1); an = tw0 + (tw1 - tw0) * t ** 1.3; op = np.clip(t * 3.2, 0, 1)
            g.merge(strip(q, np.stack([np.cos(an), 0 * t, np.sin(an)], 1), w * (.40 + .60 * op) * (1 + .06 * np.sin(t * 17 + ph)), cl + (1.2 - cl) * (1 - op) + .18 * np.sin(t * 8 + ph), mat, rng, c, fade(m, .15, 1., rng), ragged=.10, fray=6 if f else 2, wave=.05))
        if f:            # thin hemp cord whipped over the collar; its ends hang down
            a = np.linspace(0, 4 * np.pi, 21); g.merge(cord(np.stack([.0215 * np.cos(a), -.034 + .0045 * (a / (2 * np.pi) - 1) + .002 * np.sin(a), Z + .0175 * np.sin(a)], 1), .0021, 4, rng, 'RB_cloth_hemp', .72))
            for sg, L in ((-1, .080), (1, .112)): q = spline([(sg * .004, -.034, Z + .0185), (sg * .014, -.052, Z + .025), (sg * .020, -.034 - L * .6, Z + .018), (sg * .017, -.034 - L, Z + .014)], 7); g.merge(cord(q, .0019, 4, rng, 'RB_cloth_hemp', .80)); g.merge(straws(np.repeat(q[-1:], 4, 0), [A(rng.normal(0, .25), -1, rng.normal(0, .25)) for _ in range(4)], .014, rng, w=.0018, mat='RB_cloth_hemp', bend=.05))
        return g
    return make


def tail(p, d, L, w, rng, mat, n=9, tint=1., fray=6):
    """Single torn strip that falls from p, pushed out along d first."""
    t = np.linspace(0, 1, n); p, d = np.asarray(p, float), np.asarray(d, float); ph = rng.uniform(0, 6.28); an = rng.uniform(-.6, .6) + rng.uniform(.8, 1.9) * rng.choice((-1, 1)) * t; op = np.clip(t * 3, 0, 1)
    q = p + d * (1 - np.exp(-t * 3.2))[:, None] * .055 + np.stack([.010 * np.sin(t * 6 + ph) * t, -L * t ** 1.12, .008 * np.cos(t * 5 + ph) * t], 1); return strip(q, np.stack([np.cos(an), 0 * t, np.sin(an)], 1), w * (.45 + .55 * op), .5 + .7 * (1 - op), mat, rng, 3 if n > 6 else 2, fade(n, .3, 1., rng) * np.asarray(tint), fray=fray, wave=.05)


def chili(p, L, r, rng, yaw=0., segs=5, tint=1., lean=0.):
    """Dried red pepper hanging by its stalk."""
    u0, v0, u1, v1 = cell('pepper', 3); t = np.linspace(0, 1, 6); b = rng.uniform(.12, .34); R = rot((0, 1, 0), yaw) @ rot((0, 0, 1), lean); q = np.stack([b * L * t * t, -L * t, rng.normal(0, .03) * L * np.sin(t * 5)], 1) @ R.T + p; rr = r * np.array([.22, .30, 1., .92, .62, .05]); o = rng.uniform(0, .5)
    return tube(q, rr, segs, lambda i, j, s: (u0 + (u1 - u0) * (o + .5 * j / segs), v1 - (v1 - v0) * min(1, s / L)), 'RB_wood_relic', None, .16, rng, tint=tint)


def g_rope(lod):
    rng = np.random.default_rng(89); g = Geo(); f = not lod
    for sg in (-1, 1):       # two crooked stakes, one split at the top
        y = np.array([0, .10, .35, .65, .95, 1.195 if sg > 0 else 1.165]) if f else np.array([0, 1.18]); lean = -.028 * sg; x = sg * 1.185 + lean * (y / 1.2) + .010 * np.sin(y * 5 + sg); g.merge(pole(np.stack([x, y - .002, .010 * np.sin(y * 4 + sg)], 1), np.linspace(.037, .029, len(y)), 9 if f else 5, rng, column=int(sg > 0), end=1, rough=.12 if f else 0, capfan=(0, .006)))
        if f:
            for i in range(3): a = rng.uniform(0, 6.28); g.merge(fit((.10, .065, .085), rng, .06, rot((0, 1, 0), 50 * i), (sg * 1.18 + .035 * math.cos(a + i * 2), .020, .020 * math.sin(a + i * 2)), .85))
    xs = np.linspace(-1.165, 1.165, 46 if f else 14); sag = lambda x: 1.055 - .135 * (1 - (x / 1.165) ** 2) + .012 * np.sin(x * 3.1 + 1); P = np.stack([xs, sag(xs), .004 * np.sin(xs * 7) + .002], 1); g.merge(rope(P, .0165, 7 if f else 4, rng, twist=f))
    for sg in (-1, 1):
        for k in range(3 if f else 1): t = np.linspace(0, 2 * np.pi, 9 if f else 5); y = 1.050 + (k - 1) * .024; g.merge(rope(np.stack([sg * 1.160 + .044 * np.cos(t), y + .006 * np.sin(t + k), .044 * np.sin(t)], 1), .0125, 4, rng, ends=False, twist=False))
        if f: e = A(sg * 1.160, 1.02, .046); g.merge(rope(spline([e, e + (sg * .01, -.05, .010), e + (sg * .012, -.15, .004)], 6), .010, 5, rng)); g.merge(straws(np.repeat((e + (sg * .012, -.15, .004))[None], 9, 0), [A(rng.normal(0, .22), -1, rng.normal(0, .22)) for _ in range(9)], .075, rng))
    things = [(-.98, 'p'), (-.82, 'c'), (-.66, 'p'), (-.52, 's'), (-.38, 'c'), (-.20, 'p'), (-.05, 's'), (.10, 'c'), (.27, 'p'), (.42, 'c'), (.55, 's'), (.70, 'p'), (.86, 'c'), (1.00, 'p')]
    for x, k in things:
        x = x + rng.normal(0, .012); p = A(x, sag(x), .004)
        if k == 'p': g.merge(paper_strip(p + (0, .004, .010), rng.uniform(.21, .31), .050, rng, yaw=rng.normal(0, 16), n=5 if f else 2, wind=rng.uniform(.02, .10)))
        elif k == 'c':
            for j in range(3 if f else 1): g.merge(chili(p + (rng.normal(0, .012) + (j - 1) * .014, -.012, rng.choice((-1, 1)) * .012), rng.uniform(.085, .115), .0105, rng, rng.uniform(0, 360), 6 if f else 3, rng.uniform(.8, 1.05), rng.normal(0, 12)))
        elif f: g.merge(straws(p + np.stack([rng.normal(0, .008, 16), np.full(16, -.008), rng.normal(0, .006, 16)], 1), [A(rng.normal(0, .16), -1, rng.normal(0, .16)) for _ in range(16)], .17, rng, w=.005, bend=.06))
    if f:                    # loose ends of the left-hand twist stand out along the cord
        q = P[rng.integers(1, 45, 40)] + rng.normal(0, .008, (40, 3)); g.merge(straws(q, rng.normal(0, 1, (40, 3)) + (1.4, .1, 0), .055, rng, w=.0035, bend=.1))
    return g


ALL = {'soul_knot_' + c: knot('RB_cloth_' + c) for c in ('rust', 'wine', 'violet')} | dict(ritual_rope=g_rope)
BUDGET = {'soul_knot_' + c: (2000, 500) for c in ('rust', 'wine', 'violet')} | dict(ritual_rope=(3000, 600))
AO = {'soul_knot_' + c: dict(ground=False, reach=.12, sharp=70) for c in ('rust', 'wine', 'violet')} | dict(ritual_rope=dict(reach=.2, sharp=60))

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


def bend(pts, n, k=.035):
    """Spline through pts with n points, closer together where it turns."""
    q = spline(pts, 240); d = np.diff(q, axis=0); l = np.linalg.norm(d, axis=1); u = d / l[:, None]; turn = np.r_[0, np.arccos(np.clip((u[1:] * u[:-1]).sum(1), -1, 1))]; w = np.r_[0, np.cumsum(l + k * turn)]; i = np.interp(np.linspace(0, w[-1], n), w, np.arange(240)); return np.stack([np.interp(i, np.arange(240), q[:, c]) for c in range(3)], 1)


def ribbon(P, D, w, mat, rng, tint, cols=4, cup=.5, fold=.16, threads=0, scale=1.3, drift=.5):
    """Soft torn cloth strip: a rounded section with one lengthwise fold that wanders across it, uneven edges, single threads at the end."""
    P = np.asarray(P, float); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; D = D - T * (D * T).sum(1)[:, None]; D /= np.linalg.norm(D, axis=1)[:, None] + 1e-9; N = np.cross(T, D); w = np.broadcast_to(np.asarray(w, float), (n,)); cup = np.broadcast_to(np.asarray(cup, float), (n,)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; o = rng.uniform(0, 1, 2); ph = rng.uniform(0, 6.28); k = cols + 1; V = []; Q = []
    e = 1 - .10 * np.abs(fbm(np.stack([s / w.max() * 2.3, 0 * s, 0 * s], 1), int(rng.integers(0, 99)))), 1 - .10 * np.abs(fbm(np.stack([s / w.max() * 2.3, 0 * s + 9, 0 * s], 1), int(rng.integers(0, 99))))
    for i in range(n):
        c = drift * math.sin(s[i] / w.max() * .55 + ph) * .55; q = np.array([-1, c, 1]) if cols == 2 else np.r_[-1, c - .42, c, c + .42, 1] if cols == 4 else np.r_[-1, c - .3, c + .3, 1]; h = np.pi / 2 * max(1e-3, cup[i]); x = np.sin(q * h) / h * np.where(q < 0, e[0][i], e[1][i]) * w[i] / 2; y = (1 - np.cos(q * h)) / h * w[i] / 2 - fold * w[i] * np.exp(-((q - c) / .30) ** 2) * (1 - .5 * min(1, cup[i])); V.append(P[i] + D[i] * x[:, None] + N[i] * y[:, None]); Q.append(q)
    if threads: V[-1] = V[-1] + T[-1] * (rng.uniform(-.16, .12, k) * w[-1])[:, None]
    uv = lambda i, j: (o[0] + (Q[i][j] + 1) / 2 * w.max() / CLOTH_M * scale, o[1] + s[i] / CLOTH_M * scale); F = [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(n - 1) for j in range(cols)]; t = np.asarray(tint, float); g = Geo().add(np.vstack(V), F, [[uv(*divmod(c, k)) for c in f] for f in F], mat, np.repeat(t, k, 0) if t.ndim == 2 else t)
    for a in range(threads):          # drawn threads of very different length
        x = rng.uniform(0, cols - .01); j = int(x); p = V[-1][j] + (V[-1][j + 1] - V[-1][j]) * (x - j) - T[-1] * .002; l = w[-1] * rng.choice((.22, .35, .6, .95)) * rng.uniform(.7, 1.2); d = unit(T[-1] + D[-1] * rng.normal(0, .22) + N[-1] * rng.normal(0, .25)); m = p + d * l * .55; z = m + unit(d + A(0, -.5, 0) + rng.normal(0, .25, 3)) * l * .45; h = unit(D[-1] + N[-1] * rng.normal(0, .5)) * rng.uniform(.0006, .0011); u0 = uv(n - 1, j); u = [u0, (u0[0] + .006, u0[1]), (u0[0] + .006, u0[1] + .03), (u0[0], u0[1] + .03), (u0[0] + .003, u0[1] + .06)]; c = t[-1] if t.ndim == 2 else t
        g.add([p - h, p + h, m + h * .8, m - h * .8, z], [(0, 1, 2, 3), (3, 2, 4)], [u[:4], [u[3], u[2], u[4]]], mat, np.repeat(np.asarray(c, float).reshape(1, -1) * rng.uniform(.8, 1.), 5, 0) if np.ndim(c) else c)
    return g


# Fresh colour of the protected folds, as a multiplier on the rain-bleached cloth colour of the material.
DEEP = dict(rust=(.92, .66, .55), wine=(.90, .52, .60), violet=(.66, .50, .82))
# loops: points (x, y), width, side share of the width direction at start, middle and end; tails: x, sideways run, length, width, turn, curl of the tip
POSE = dict(
    rust=dict(back=True, loops=(([(-.010, .008), (-.034, .026), (-.066, .022), (-.096, -.010), (-.116, -.064), (-.110, -.112), (-.086, -.122), (-.060, -.088), (-.034, -.040), (-.010, -.014)], .034, (.35, .80, .45)), ([(.010, .006), (.034, .017), (.058, .004), (.073, -.032), (.066, -.066), (.048, -.066), (.028, -.032), (.010, -.012)], .026, (2.7, 2.2, 2.75))),
              tails=((-.008, -.034, .206, .043, .55, .026), (.010, .104, .176, .036, -.8, .020), (.001, .012, .118, .026, .9, .012), (.010, .030, .188, .013, 2.4, .006))),
    wine=dict(back=True, loops=(([(.009, .010), (.030, .029), (.057, .021), (.079, -.022), (.090, -.082), (.084, -.134), (.066, -.146), (.050, -.112), (.034, -.056), (.010, -.014)], .032, (2.7, 2.15, 2.6)), ([(-.010, .004), (-.030, .020), (-.053, .020), (-.069, -.004), (-.066, -.034), (-.049, -.043), (-.028, -.026), (-.010, -.012)], .029, (.40, .85, .45))),
              tails=((-.007, -.078, .212, .041, .9, .028), (.004, .010, .150, .034, -.6, .018), (-.004, -.022, .108, .022, 1.5, .008), (.008, .052, .206, .012, -2.8, .006))),
    violet=dict(back=False, loops=(([(-.010, .006), (-.034, .031), (-.067, .034), (-.100, .006), (-.119, -.044), (-.113, -.092), (-.090, -.101), (-.064, -.070), (-.036, -.032), (-.010, -.013)], .035, (.40, .82, .45)),),
                stub=([(.010, .007), (.032, .024), (.056, .020), (.076, -.008), (.086, -.052), (.083, -.094)], .030), tails=((-.007, -.030, .190, .043, .7, .004), (.009, .046, .220, .034, -.7, .004), (.001, .004, .104, .025, 1.1, .004))))


def knot(name):
    """넋매듭: torn cloth tied round a branch. A drawn-up knot of three crossings, slack loops, uneven tails, each colour in
    its own pose. Trunks carry it with +z towards the bark (bark at z = .034 and more), so rust and wine show their face to -z
    and let the tails curl away from it; the violet one also hangs on the guardian post, +z outwards (wood at z = .01), and
    stays flat enough to read from both sides."""
    mat = 'RB_cloth_' + name; pose = POSE[name]
    def make(lod):
        rng = np.random.default_rng(dict(rust=83, wine=84, violet=86)[name]); g = Geo(); f = not lod; Z = .023; c = 4 if f else 2; deep = np.array(DEEP[name]); away = 1
        def wash(t, keep=.0):          # deep colour in the folds, bleached where the rain gets at it, soiled at the tips
            t = np.asarray(t, float)[:, None]; k = np.clip(t * 1.5 - keep, 0, 1); k = k * k * (3 - 2 * k); d = np.clip((t - .72) / .28, 0, 1) * rng.uniform(.6, 1.); return (deep + (1 - deep) * k) * (1 - d * np.array([.26, .32, .38])) * rng.uniform(.93, 1.)
        # the strip that carries it: up, over a wooden peg, and back down behind the knot
        q = spline([(-.007, .016, Z + .004), (-.016, .050, Z + .004), (-.005, .086, Z + .006), (-.015, .122, Z + .002), (-.003, .144, Z), (.014, .137, Z - .003), (.019, .108, Z - .005), (.006, .078, Z - .006), (.014, .044, Z - .004), (.007, .016, Z - .004)], 24 if f else 12); t = np.linspace(0, 1, len(q)); tw = 1.2 + 2.2 * t
        g.merge(ribbon(q, np.stack([np.cos(tw), 0 * t, np.sin(tw)], 1), .018 + .003 * np.sin(t * 9), mat, rng, np.repeat((deep * .5 + .45)[None], len(q), 0), 2, .8, .14))
        g.merge(pole(np.array([(.001, .1275, Z - .044), (-.001, .1315, Z), (0, .1335, Z + .044)]), [.0070, .0078, .0072], 7 if f else 4, rng, column=1, end=1, rough=.05 if f else 0, capfan=(.002, .002), mat='RB_wood_old', tint=.8))
        # heart: a tight trefoil, every crossing passes over and under
        n = 30 if f else 14; t = np.arange(n) / n * 2 * np.pi; S = .0098; P = np.stack([np.sin(t) + 2 * np.sin(2 * t), np.cos(t) - 2 * np.cos(2 * t), -1.18 * np.sin(3 * t)], 1) * (S * 1.06, S * .98, S) @ rot((0, 0, 1), dict(rust=21, wine=-38, violet=64)[name]).T @ rot((1, 0, 0), -8).T; r = 1 + .10 * np.sin(2 * t + 1)
        g.merge(strap(P + (0, .001, Z), (0, 0, 1), .0118 * r, .0078, 7 if f else 4, mat, rng, True, (deep * .75 + .2) * (.90 + .10 * np.cos(3 * t + .5))[:, None], .16 if f else 0))
        a = np.arange(9 if f else 5) / (9 if f else 5) * 2 * np.pi; ring = np.stack([.0165 * np.cos(a), -.032 + .003 * np.sin(a + 1), Z + .0125 * np.sin(a)], 1); g.merge(strap(ring, np.stack([np.cos(a), 0 * a, np.sin(a)], 1), .0085, .0050, 5 if f else 3, mat, rng, True, np.repeat(deep[None] * .85, len(a), 0), .14 if f else 0))          # collar that gathers the tails
        def flat_(q, a): T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; side = np.cross(T, (0, 0, 1.)); return side * np.sin(a)[:, None] + A(0, 0, 1) * np.cos(a)[:, None]
        # slack loops: they leave the knot, open, and sink under their own weight; the flat side turns over in the bend
        for pts, w, (a0, a1, a2) in pose['loops']:
            m = 30 if f else 12; k = len(pts); z = Z + .004 * np.sin(np.linspace(0, np.pi * 2, k)); q = bend([(x, y, zz) for (x, y), zz in zip(pts, z)], m); t = np.linspace(0, 1, m); op = np.clip(np.sin(np.pi * t) * 1.9, 0, 1); an = np.interp(t, (0, .5, 1), (a0, a1, a2)) + .16 * np.sin(5 * t + k)
            g.merge(ribbon(q, flat_(q, an), w * (.46 + .54 * op) * (1 + .12 * np.sin(t * 9 + w * 90)), mat, rng, wash(op * .55), c, 1.15 - .70 * op, .15 * (1 if f else .5)))
        if 'stub' in pose:           # this loop has been pulled out: only a torn end sticks up and flops over
            pts, w = pose['stub']; m = 16 if f else 6; q = bend([(x, y, Z + .006 * math.sin(i)) for i, (x, y) in enumerate(pts)], m); t = np.linspace(0, 1, m); op = np.clip(t * 2.6, 0, 1); g.merge(ribbon(q, flat_(q, 2.65 - .55 * op + .3 * np.sin(4 * t)), w * (.45 + .55 * op), mat, rng, wash(t), c, 1.1 - .6 * op, .15, threads=9 if f else 0))
        # tails: no two of the same width or length, folded where they leave the knot, turning as they fall
        for x, dx, L, w, turn, tip in pose['tails'][:4 if f else 3]:
            m = 15 if f else 6; t = np.linspace(0, 1, m); ph = rng.uniform(0, 6.28); q = np.stack([x + dx * (1 - np.exp(-t * 2.4)) + .008 * np.sin(t * 6 + ph) * t, -.026 - L * t ** 1.08, Z + .004 * np.sin(t * 7 + ph) * t + tip * np.clip((t - .35) / .65, 0, 1) ** 1.6], 1); an = turn * t ** 1.2 + .25 * np.sin(t * 5 + ph) * t; op = np.clip(t * 3.0, 0, 1)
            g.merge(ribbon(q, np.stack([np.cos(an), 0 * t, np.sin(an)], 1), w * (.38 + .62 * op) * (1 + .11 * np.sin(t * 8 + ph) + .05 * np.sin(t * 19 + ph)), mat, rng, wash(.15 + .85 * t), c if w > .02 else 2, .45 + .75 * (1 - op) + .15 * np.sin(t * 7 + ph), .17, threads=(12 if w > .03 else 8 if w > .02 else 4) if f else 0))
        if f:            # thin hemp cord whipped over the collar; its ends hang down
            a = np.linspace(0, 4 * np.pi, 19); g.merge(cord(np.stack([.0215 * np.cos(a), -.034 + .0045 * (a / (2 * np.pi) - 1) + .002 * np.sin(a), Z + .0175 * np.sin(a)], 1), .0021, 3, rng, 'RB_cloth_hemp', .72))
            for sg, L in ((-1, .080), (1, .112)): q = spline([(sg * .004, -.034, Z + .0185), (sg * .014, -.052, Z + .025), (sg * .020, -.034 - L * .6, Z + .018), (sg * .017, -.034 - L, Z + .014)], 6); g.merge(cord(q, .0019, 3, rng, 'RB_cloth_hemp', .80)); g.merge(straws(np.repeat(q[-1:], 4, 0), [A(rng.normal(0, .25), -1, rng.normal(0, .25)) for _ in range(4)], .014, rng, w=.0018, mat='RB_cloth_hemp', bend=.05))
        if pose['back']: R = np.diag([-1., 1., -1.]); g = Geo().merge(g, R, (0, 0, 2 * Z - .012))          # face to -z, a little further out from the bark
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
    for sg in (-1, 1):       # two branches cut for stakes: crooked, leaning, with side stubs, held by a heap of stones and trodden earth
        top = 1.195 if sg > 0 else 1.165; y = np.array([-.03, .13, .31, .50, .71, .90, 1.06, top]) if f else np.array([0, .50, 1.06, top - .01]); X_ = lambda y: sg * (1.212 - .056 * (y / 1.06)) + (.019 * np.sin(y * 5.1 + sg) - .019 * math.sin(1.06 * 5.1 + sg)) * np.clip(1.4 - y, 0, 1); Z_ = lambda y: .024 * np.sin(y * 4.2 + sg * 1.3) * (1 - y / 1.25) ; bump = 1 + (rng.uniform(-.09, .12, len(y)) if f else 0)
        g.merge(pole(np.stack([X_(y), y, Z_(y)], 1), np.linspace(.041, .027, len(y)) * bump, 9 if f else 5, rng, column=int(sg > 0), end=1, rough=.16 if f else 0, capfan=(0, .010)), tint=.95 if sg > 0 else .84)
        if f:
            for h, an, L in ((.44, 200, .085), (.79, 20, .055), (.63, 110, .034)) if sg > 0 else ((.33, -30, .060), (.70, 150, .105), (.92, 60, .030)): d = unit(A(math.cos(math.radians(an)), .75, math.sin(math.radians(an)))); p = A(X_(h), h, Z_(h)); g.merge(pole(np.array([p + d * .012, p + d * (.03 + L * .5) + (0, .004, 0), p + d * (.03 + L)]), [.017, .0125, .010], 5, rng, column=1, end=1, rough=.14, capfan=(0, .004)), tint=.9)
            n = 11; a = np.arange(n) / n * 2 * np.pi; c = A(X_(0.) - sg * .018, 0, Z_(0.)); V = [c + A(math.cos(q) * r * w, h, math.sin(q) * r * w) for r, h in ((.030, .062), (.068, .046), (.104, -.004)) for q, w in zip(a, 1 + rng.uniform(-.13, .13, n))]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(2) for j in range(n)]; V = np.array(V); F = F if np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])[1] > 0 else [q[::-1] for q in F]; g.add(V, F, clay_uv(V, F, rng), 'RB_rock_field', .72)
            for i, (s_, r) in enumerate(((.112, .066), (.088, .070), (.125, .068), (.078, .074), (.100, .064))): an = i * 1.257 + rng.uniform(-.2, .2) + sg; g.merge(foot(fit((s_, s_ * .72, s_ * .8), rng, .06, rot((0, 1, 0), 70 * i) @ rot((0, 0, 1), rng.normal(0, 12)), c + A(math.cos(an) * r, s_ * .20, math.sin(an) * r), rng.uniform(.82, .98), kinds=(0, 3, 5, 7), tris=22), .02))
        else:
            c = A(X_(0.) - sg * .018, 0, Z_(0.))
            for i, (s_, r) in enumerate(((.150, .045), (.140, .050))): an = i * 2.9 + sg + .6; g.merge(foot(fit((s_, s_ * .62, s_ * .9), rng, .3, rot((0, 1, 0), 70 * i), c + A(math.cos(an) * r, s_ * .16, math.sin(an) * r), .88, kinds=(0, 3, 5, 7), tris=20), .02))
    xs = np.linspace(-1.165, 1.165, 40 if f else 14); sag = lambda x: 1.055 - .135 * (1 - (x / 1.165) ** 2) + .012 * np.sin(x * 3.1 + 1); P = np.stack([xs, sag(xs), .004 * np.sin(xs * 7) + .002], 1); g.merge(rope(P, .0165, 6 if f else 4, rng, twist=f))
    for sg in (-1, 1):
        for k in range(3 if f else 1): t = np.linspace(0, 2 * np.pi, 9 if f else 5); y = 1.050 + (k - 1) * .024; g.merge(rope(np.stack([sg * 1.160 + .044 * np.cos(t), y + .006 * np.sin(t + k), .044 * np.sin(t)], 1), .0125, 4, rng, ends=False, twist=False))
        if f: e = A(sg * 1.160, 1.02, .046); g.merge(rope(spline([e, e + (sg * .01, -.05, .010), e + (sg * .012, -.15, .004)], 6), .010, 5, rng)); g.merge(straws(np.repeat((e + (sg * .012, -.15, .004))[None], 9, 0), [A(rng.normal(0, .22), -1, rng.normal(0, .22)) for _ in range(9)], .075, rng))
    things = [(-.98, 'p'), (-.82, 'c'), (-.66, 'p'), (-.52, 's'), (-.38, 'c'), (-.20, 'p'), (-.05, 's'), (.10, 'c'), (.27, 'p'), (.42, 'c'), (.55, 's'), (.70, 'p'), (.86, 'c'), (1.00, 'p')]
    PAPER = {-.98: (.17, .040), -.66: (.30, .056), -.20: (.22, .034), .27: (.34, .050), .70: (.15, .060), 1.00: (.26, .037)}      # torn by hand: no two alike
    for x_, k in things:
        x = x_ + rng.normal(0, .012); p = A(x, sag(x), .004)
        if k == 'p': L, w = PAPER[x_]; g.merge(paper_strip(p + (0, .004, .010), L, w, rng, yaw=rng.normal(0, 24), n=6 if f else 2, wind=.10 + rng.uniform(-.05, .17), tint=A(1., .97, .90) * rng.uniform(.86, 1.), old=.55 if f else 0))
        elif k == 'c':
            for j in range(3 if f else 1): g.merge(chili(p + (rng.normal(0, .012) + (j - 1) * .014, -.012, rng.choice((-1, 1)) * .012), rng.uniform(.085, .115), .0105, rng, rng.uniform(0, 360), 5 if f else 3, rng.uniform(.8, 1.05), rng.normal(0, 12)))
        elif f: g.merge(straws(p + np.stack([rng.normal(0, .008, 16), np.full(16, -.008), rng.normal(0, .006, 16)], 1), [A(rng.normal(0, .16), -1, rng.normal(0, .16)) for _ in range(16)], .17, rng, w=.005, bend=.06))
    if f:                    # loose ends of the left-hand twist stand out along the cord
        q = P[rng.integers(1, 39, 40)] + rng.normal(0, .008, (40, 3)); g.merge(straws(q, rng.normal(0, 1, (40, 3)) + (1.4, .1, 0), .055, rng, w=.0035, bend=.1))
    return g


ALL = {'soul_knot_' + c: knot(c) for c in ('rust', 'wine', 'violet')} | dict(ritual_rope=g_rope)
BUDGET = {'soul_knot_' + c: (2000, 500) for c in ('rust', 'wine', 'violet')} | dict(ritual_rope=(3000, 600))
AO = {'soul_knot_' + c: dict(ground=False, reach=.12, sharp=70) for c in ('rust', 'wine', 'violet')} | dict(ritual_rope=dict(reach=.2, sharp=60))

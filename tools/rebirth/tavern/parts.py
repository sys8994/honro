"""Hand-made things of the tavern: masonry, vessels, straw goods, tools. All take (o, M, …) with M a local frame (front = -y)."""
from roof import *
RNG = np.random.default_rng
SMOKED, LACQUER, EARTH, SOOT, GOURD = 'RB_wood_smoked', 'RB_wood_lacquer', 'RB_plaster_earth', 'RB_plaster_soot', 'RB_ceramic_gourd'
WOOD, MUD, ROCK, WEAVE, STRAWM, JAR, IRON, CLOTH, BRASS = 'RB_wood_old', 'RB_plaster_mud', 'RB_rock_field', 'RB_thatch_weave', 'RB_thatch_straw', 'RB_ceramic_onggi', 'RB_metal_iron', 'RB_cloth_hemp', 'RB_metal_brass'


def shade(V, base, amp=.12, f=2.2, seed=0): return np.asarray(base) * (1 + amp * noise(V, f, seed, 2))[:, None] * np.ones(3)


def wood(o, geo, M=np.eye(4), tone=(1, 1, 1), amp=.14, seed=0, low=None, mat=WOOD):
    """Timber with uneven grime; low = height (local z) under which it is damp and dark. Dark tones go to the smoked material."""
    if mat == WOOD and np.mean(tone) < .66: mat = SMOKED
    C = shade(xform(o.M @ M, geo[0]), np.asarray(tone, float), amp, 2.6, seed)
    if low is not None: z = xform(M, geo[0])[:, 2]; C = C * (1 - .38 * (1 - smooth(low - .02, low + .28, z + .06 * noise(geo[0], 6, seed))))[:, None]
    return o.add(mat, geo, M, col=np.clip(C, 0, 1))


def post(o, p0, p1, r, seed, tone=(.92, .86, .8), crook=.035, sides=10, low=None, M=np.eye(4), taper=.88):
    p0, p1 = np.array(p0, float), np.array(p1, float); L = np.linalg.norm(p1 - p0); n = max(4, int(L / .16)); t = np.linspace(0, 1, n); rg = RNG(seed)
    a, b, f = rg.uniform(-1, 1), rg.uniform(-1, 1), rg.uniform(.8, 1.6); d = norm((p1 - p0)[None])[0]; s = norm(np.cross(d, (.3, .9, .1))[None])[0]; q = np.cross(d, s)
    P = p0 + (p1 - p0) * t[:, None] + s * (crook * a * np.sin(np.pi * t * f + .3) - crook * a * (np.sin(.3) * (1 - t) + np.sin(np.pi * f + .3) * t))[:, None] + q * (crook * b * np.sin(np.pi * t))[:, None]
    return wood(o, tube(P, r * (1 - (1 - taper) * t), sides, off=rg.random(2), lump=.07, seed=seed), M, tone, seed=seed, low=low)


def rocks(o, M, items, tint=(1, 1, 1), sub=3, seed=0, moss=.4, dirt=None, mat=ROCK):
    """items: (x, y, z, sx, sy, sz, yaw). z = centre."""
    r = RNG(seed)
    for k, (x, y, z, sx, sy, sz, yaw) in enumerate(items):
        sub_ = max(2, sub - 1) if sub > 3 and max(sx, sy) < .24 else sub
        X = T(x, y, z) @ rot('z', yaw) @ rot('x', r.normal(0, .06)) @ rot('y', r.normal(0, .06)); g = stone((sx, sy, sz), seed * 131 + k, sub_); W = xform(o.M @ M @ X, g[0]); n = norm(g[0] / (sx, sy, sz))[:, 2]
        base = np.asarray(tint) * r.uniform(.60, .96) * np.array([1, r.uniform(.95, 1.), r.uniform(.86, 1.)]); C = shade(W, base, .12, 5, k); f = noise(W, 9, 3, 2); m = np.clip(smooth(.25, .95, n + .35 * f + .5 * noise(W, 1.6, 5)) * moss * 1.7, 0, .85)[:, None]
        C = C * (1 - m) + np.array([.47, .52, .27]) * (.9 + .35 * f)[:, None] * m; lz = (g[0][:, 2] / sz + .5)
        if dirt is not None: C = C * (1 - .40 * (1 - smooth(0, .28, W[:, 2] - dirt + .03 * f)))[:, None] * np.array([1, .95, .88])
        o.add(mat, g, M @ X, col=np.clip(C, 0, 1))


def masonry(o, M, L, H, D, seed, sub=3, batter=.10, tint=(1, 1, 1), moss=.5, two=True, crest=True, rag=.06, size=(.17, .36), hfun=None, dirt=None, core=True, courseh=(.11, .19)):
    """Dry-laid field stone run along local x (centred), base at z=0, front face at -y."""
    r = RNG(seed); it = []
    for side in ((-1, 1) if two else (-1,)):
        z = -.07; row = 0
        while z < H - .03:
            h = r.uniform(*courseh) * (1.15 if row == 0 else 1); x = -L / 2 - r.uniform(0, .12)
            while x < L / 2:
                w = r.uniform(*size) * (1.1 if row == 0 else 1); top = H if hfun is None else hfun(x + w / 2)
                if z + h * .5 < top: d = r.uniform(.75, 1.1) * (D * .55 if two else D); hh = h * r.uniform(.92, 1.25); it.append((x + w / 2, side * (D / 2 - d / 2 - batter * (z + h / 2) + r.normal(0, .012)), z + hh / 2, w * 1.10, d, hh * 1.06, r.normal(0, .07) + (np.pi if side > 0 else 0)))
                x += w * .97
            z += h * .94; row += 1
    if crest:
        x = -L / 2 + .05
        while x < L / 2 - .1:
            w = r.uniform(.2, .42); top = (H if hfun is None else hfun(x + w / 2)); it.append((x + w / 2, r.normal(0, .02), top + r.uniform(-.02, .05), w * 1.08, D * r.uniform(.7, 1.0), r.uniform(.09, .17), r.normal(0, .15))); x += w * r.uniform(.9, 1.25)
    back = [i for i in it if i[1] > .02 and two]; rocks(o, M, [i for i in it if not (i[1] > .02 and two)], tint, sub, seed, moss, dirt); rocks(o, M, back, tint, 3 if sub > 3 else 2, seed + 1000, moss, dirt)
    if core:                                                       # rubble heart, follows the crest
        n = max(4, int(L / .18)); xs = np.linspace(-L * .46, L * .46, n); hh = np.array([(H if hfun is None else min(H, hfun(x))) for x in xs]) - .03; w = D * .30; G_ = np.stack([np.stack([xs, 0 * xs + y, hh * z - .05], 1) for y, z in ((-w, 0), (-w * .92, .8), (-w * .5, 1), (w * .5, 1), (w * .92, .8), (w, 0))], 1); G_ = np.concatenate([G_[:1] * (1, 0, 0) + (0, 0, -.05), G_, G_[-1:] * (1, 0, 0) + (0, 0, -.05)]); o.add(MUD, sheet(G_, G_[..., [0, 2]] / 2.), M, col=(.24, .21, .19))
    return it


# ---------- vessels ----------
# three kitchen-yard shapes, (r, z) from foot to lip: wide-mouthed, round-bellied, high-shouldered
JARS = (np.array([(.60, 0), (.63, .014), (.72, .12), (.86, .29), (.965, .46), (1., .59), (.985, .70), (.915, .81), (.835, .888), (.80, .925), (.83, .950), (.875, .968), (.86, .994), (.79, .996), (.745, .96), (.76, .90)]),
        np.array([(.47, 0), (.50, .014), (.64, .12), (.83, .28), (.965, .45), (1., .57), (.97, .69), (.86, .805), (.70, .885), (.63, .925), (.665, .948), (.715, .966), (.70, .994), (.62, .996), (.575, .96), (.59, .90)]),
        np.array([(.52, 0), (.54, .014), (.62, .13), (.75, .31), (.89, .50), (.985, .66), (1., .755), (.94, .845), (.80, .908), (.735, .938), (.77, .958), (.82, .974), (.81, .996), (.73, .998), (.69, .965), (.70, .91)]))
def jar(o, M, h, rm, seed, lid=True, sides=26, tone=1., shape=None, wave=False):
    """Onggi: ash-glazed, bare at the foot, a raised belt under the shoulder; wave: finger-drawn band (only then the belt is left out)."""
    r = RNG(seed); shape = seed % 3 if shape is None else shape; m = 25 if h > .3 else 16; p = spline(JARS[shape], m); nb = int(np.argmin(np.abs(p[:, 1] - r.uniform(.70, .76)))); L = np.concatenate([[0], np.cumsum(np.hypot(*(np.diff(p, axis=0) * (rm, h)).T))]); L = L / L[int(np.argmax(p[:, 1]))]; hue = np.array(((1., .93, .84), (.86, .84, .80), (.98, .97, .80), (.80, .72, .66))[r.integers(4)]) * tone
    v = np.interp(L, [0, .03, L[nb], 1.], [0, .05, .64, .995]) if not wave else np.interp(L, [0, .03, .50, .68, 1.], [0, .05, .64, .80, .995]); v = np.where(np.arange(m) > np.argmax(p[:, 1]), .97, v); q = p * (rm, h)
    if not wave:                                                         # belt: three rings, across which the map jumps past the wave band
        e, z = q[nb]; k = .012 + .004 * r.random(); q = np.concatenate([q[:nb], [(e, z - k), (e + .0065, z - k * .45), (e + .0065, z + k * .45), (e + .0065, z + k * .45), (e - .001, z + k)], q[nb + 1:]]); up = v[nb + 1:]; up = np.where(up > .96, up, .81 + (up - .64) / .36 * .185); v = np.concatenate([v[:nb], [.625, .635, .64, .80, .81], up])
    g = lathe(q, sides, wob=.016, seed=seed, u=np.array([0, 1.]) * (2 if h > .55 else 1) + r.random(), v=v)
    def tint(V): f = noise(V, 5, seed, 3); d = smooth(.25, .75, noise(V, 1.6, seed + 4, 2) + .5 * smooth(.6, .95, V[:, 2] / h)); return hue * ((1 - .22 * (1 - smooth(.0, .16, V[:, 2] / h + .06 * f))) * (.92 + .08 * f) * (1 - .10 * d))[:, None]
    o.add(JAR, g, M, col=tint(g[0]))
    if lid:
        R = rm * JARS[shape][:, 0][11] * 1.10; kind = r.random() < .72                         # shallow bowl turned over, or a knobbed lid
        if kind: q = np.array([(.01, .205), (.30, .205), (.36, .215), (.40, .245), (.45, .245), (.47, .205), (.70, .165), (.90, .080), (.985, .012), (1.03, -.012), (1.02, -.040), (.96, -.040), (.93, -.01)])
        else: q = np.array([(.02, .30), (.10, .30), (.14, .27), (.125, .215), (.17, .185), (.50, .155), (.84, .085), (.985, .012), (1., -.03), (.95, -.045), (.90, -.01)])
        q = spline(q * (R, R), 17 if h > .3 else 12)[::-1]; g = lathe(q, sides, wob=.014, seed=seed + 1, u=np.array([0, 1.]) + r.random(), v=np.linspace(.62, .30, len(q))); hue2 = np.array(((1., .90, .78), (.84, .82, .78), (.95, .92, .76))[r.integers(3)]); o.add(JAR, g, M @ T(r.normal(0, .006), r.normal(0, .006), h * .998 + .040 * R) @ rot('x', r.normal(0, .02)) @ rot('y', r.normal(0, .02)), col=hue2 * tone * r.uniform(.85, 1.))


def bowl(o, M, R, h, mat=JAR, col=1., seed=0, sides=20, foot=.45):
    p = spline(np.array([(.02, .10), (foot * .9, .08), (foot, 0), (foot * 1.08, 0), (foot * 1.1, .10), (.72, .28), (.92, .62), (1., 1.), (.955, 1.), (.87, .64), (.66, .32), (.35, .17), (.02, .14)]) * (R, h), 22 if sides > 18 else 15); g = lathe(p, sides, wob=.012, seed=seed, v=np.linspace(.70, .95, len(p))); o.add(mat, g, M, col=col)


def basket(o, M, r0, r1, h, seed=0, sides=22, handle=False, tone=(.9, .85, .78), square=0., lidless=True):
    t = np.linspace(0, 1, 7); rr = r0 + (r1 - r0) * t ** .75; pts = [(.01, .012)] + [(r0 * .55, .012)] + list(zip(rr, t * h)) + list(zip(rr[::-1] - .011, t[::-1] * h * .97 + .012)) + [(.01, .02)]; p = np.array(pts)
    V, F, U = lathe(p, sides, wob=.05, seed=seed); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); U = np.stack([U[:, 0] * round(2 * np.pi * (r0 + r1) / 2 / .5) * .5, np.repeat(L, sides + 1)], 1)
    if square: a = np.arctan2(V[:, 1], V[:, 0]); V[:, :2] *= (1 + square * (1 / np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a))) - 1))[:, None]
    z = V[:, 2] / h; inn = np.repeat(np.arange(len(p)) >= 9, sides + 1); C = shade(V, tone, .14, 9, seed) * np.where(inn, .55 + .35 * z, .78 + .22 * smooth(0, .4, z))[:, None]
    o.add(WEAVE, cells(V, F, U, 'basket'), M, col=np.clip(C, 0, 1)); th = np.linspace(0, 2 * np.pi, 28); f = (1 + square * (1 / np.maximum(np.abs(np.cos(th)), np.abs(np.sin(th))) - 1)) * r1
    for dz, k in ((0, 1.0), (-.022, 1.01)): o.add(WEAVE, tube(np.stack([f * k * np.cos(th), f * k * np.sin(th), h + dz + .006 * noise(np.stack([np.cos(th) * 2, np.sin(th) * 2, 0 * th + seed], 1), 1, seed)], 1), .0095, 6, uv=.8, mode='rope', caps=False), M, col=(.72, .62, .5))
    if handle:
        th = np.linspace(-.1, np.pi + .1, 16); P = np.stack([r1 * np.cos(th), .02 * np.sin(th * 2), h + r1 * .95 * np.sin(th)], 1); o.add(WEAVE, tube(P, .011, 6, uv=.8, mode='rope'), M, col=(.7, .6, .48))


def shingle(L, W, H, seed):
    """Split board without its hidden underside: long axis x, exposed butt at -x."""
    r = RNG(seed); w, h, b = W / 2, H / 2, .004; ring = np.array([(-w, -h), (-w, h - b), (-w + b, h), (w - b, h), (w, h - b), (w, -h)]); xs = np.array([-L / 2, -L / 2 + .006, L / 2]); V = np.zeros((3, 6, 3)); V[..., 0] = xs[:, None]; V[..., 1:] = ring; V[0, 1:5, 2] -= .003; V[:2, :, 0] += r.normal(0, .005) * np.linspace(-1, 1, 6); V[..., 1:] += r.normal(0, .0025, (3, 1, 2)) + ring * (1 + 0 * r.random()) * 0
    per = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(ring, axis=0).T))]); f = r.random(2); U = np.stack([np.broadcast_to(per / 1.5 + f[0], (3, 6)), np.broadcast_to((xs / 1.5 + f[1])[:, None], (3, 6))], -1); q = V[0]; return np.concatenate([V.reshape(-1, 3), q]), [grid_faces(3, 6), 18 + np.array([[0, 1, 4, 5], [1, 2, 3, 4]])], np.concatenate([U.reshape(-1, 2), q[:, 1:] / 1.5 + f])


def split_log(o, X, R, l, kind, seed, tone=1., ends=2):
    """One piece of split pine along local y: kind 0 round, 1 half, 2 quarter, 3 thin split. Pith at the local origin; closed solid."""
    r = RNG(seed); W = CELL['weave']; bk, sp, e = W['bark'], W[f'split{r.integers(2)}'], W[f'end{r.integers(5)}']; span = (2 * np.pi, np.pi * r.uniform(.86, 1.), np.pi * r.uniform(.44, .60), np.pi * r.uniform(.20, .30))[kind]; n = (10, 7, 5, 4)[kind]; a = np.pi / 2 + np.linspace(-span / 2, span / 2, n); f = 1 + .07 * r.normal(size=n); f = np.append(f[:-1], f[0]) if kind == 0 else f; arc = np.stack([np.cos(a), np.sin(a)], 1) * R * f[:, None]; ys = np.linspace(-l / 2, l / 2, 3); bend = r.normal(0, .007, 2)
    ring = lambda q: np.stack([np.concatenate([q[:, :1] + bend[0] * (1 - (2 * y / l) ** 2), np.full((len(q), 1), y), q[:, 1:] + bend[1] * (1 - (2 * y / l) ** 2)], 1) for y in ys]); keep, o.solid = o.solid, f'log{seed}'; c = np.array([1., .97, .93]) * tone
    k = span * R; v0 = r.uniform(0, max(0, 1 - k / .22)); G_ = ring(arc); u0 = r.uniform(0, .45); o.add(WEAVE, sheet(G_, np.stack([np.broadcast_to((bk[0] + (bk[2] - bk[0]) * (u0 + .5 * (ys / l + .5)))[:, None], G_.shape[:2]), np.broadcast_to(bk[1] + .004 + (bk[3] - bk[1] - .008) * (v0 + np.linspace(0, 1, n) * min(1 - v0, k / .22)), G_.shape[:2])], -1)), X, col=c * r.uniform(.72, 1.))
    if kind:                                                              # two fibrous faces meeting at the heart
        h = r.normal(0, .004, 2); t = r.uniform(.8, 1.08) * c
        for p, q in ((arc[-1], h), (h, arc[0])): G_ = ring(np.stack([p, q])); u0 = r.uniform(0, .4); s0 = r.uniform(0, .5); o.add(WEAVE, sheet(G_, np.stack([np.broadcast_to((sp[0] + (sp[2] - sp[0]) * (u0 + .6 * (ys / l + .5)))[:, None], (3, 2)), np.broadcast_to(sp[1] + .004 + (sp[3] - sp[1] - .008) * np.array([s0, s0 + .48]), (3, 2))], -1)), X, col=t)
    q = arc[:-1] if kind == 0 else np.concatenate([arc, [h]]); m = len(q); mid = q.mean(0) if kind < 2 else q.mean(0)
    for y, fl in ((ys[0], False), (ys[-1], True)):
        P = np.concatenate([q, [mid]]); V = np.stack([P[:, 0], np.full(m + 1, y), P[:, 1]], 1); th = r.uniform(0, 6.28); Q = (P @ np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])) / R * .46 + .5; i = np.arange(m); F = np.stack([i, (i + 1) % m, np.full(m, m)], 1); o.add(WEAVE, (V, F[:, ::-1] if fl else F, np.stack([e[0] + Q[:, 0] * (e[2] - e[0]), e[1] + Q[:, 1] * (e[3] - e[1])], 1)), X, col=np.array([1, r.uniform(.94, 1.), r.uniform(.86, 1.)]) * tone * (r.uniform(.52, .74) if r.random() < .3 else r.uniform(.78, 1.08)))
    o.solid = keep


def firewood(o, M, L, H, D, seed, tone=1., cover=False, backing=True):
    """Stack of split pine; sawn ends face -y in one plane. L wide, H high, D = log length."""
    r = RNG(seed); z = 0.; row = 0; k = seed * 1000
    while z < H - .04:
        hh = r.uniform(.082, .108); x = -L / 2 + r.uniform(0, .03); lim = L / 2 - .02 - .09 * max(0, z / H - .72); up = r.random() < .5
        while x < lim:
            u = r.random(); kind = 0 if u < .17 else (1 if u < .42 else (2 if u < .90 else 3)); up = not up; k += 1; R = hh * ((.50, .60, .95, 1.)[kind]) * r.uniform(.92, 1.08); w = (2 * R, 2 * R, 1.20 * R, .62 * R)[kind]; base = z + (R if kind == 0 else 0)
            if kind and not up: base = z + (0 if kind == 1 else .02); turn = r.normal(0, .07)                       # heart down
            elif kind: base = z + (R if kind == 1 else R * .96); turn = np.pi + r.normal(0, .07)                       # heart up, bark on the row below
            else: turn = r.uniform(0, 6.28)
            l = D * r.uniform(.94, 1.03); X = M @ T(x + w / 2, -D / 2 + l / 2 + r.normal(0, .012), base) @ rot('z', r.normal(0, .025)) @ rot('x', r.normal(0, .014)) @ rot('y', turn); split_log(o, X, R, l, kind, k, tone * r.uniform(.88, 1.05)); x += w * (1.0 if kind < 2 else .80)
        for _ in range(int(L * 5)): k += 1; a = r.uniform(.018, .030); split_log(o, M @ T(r.uniform(-L / 2 + .03, lim - .03), r.normal(0, .02), z + hh * r.uniform(.80, 1.05)) @ rot('z', r.normal(0, .05)) @ rot('y', r.uniform(0, 6.28)), a, D * r.uniform(.80, 1.0), 3 if r.random() < .5 else 2, k, tone * r.uniform(.8, 1.))    # kindling in the gaps
        z += hh * .93; row += 1
    if backing: o.add(MUD, plank(L - .12, .02, z - .05, seg=1), M @ T(-.02, -D / 2 + .10, (z - .05) / 2), col=(.16, .125, .10))
    if cover:                                                             # slabs of bark against the drip
        b = CELL['weave']['bark']
        for i in range(5):
            x = -L / 2 + .12 + i * (L - .2) / 4.4; w, l = r.uniform(.15, .20), D * r.uniform(1.12, 1.26); a, t = np.meshgrid(np.linspace(-1, 1, 6), np.linspace(-1, 1, 5), indexing='ij'); Z = .045 * (1 - a ** 2) + .006 * noise(np.stack([a * 3 + i, t * 3, 0 * a], -1).reshape(-1, 3), 1, i).reshape(a.shape) - .010 * t ** 2; G_ = np.stack([a * w * (1 - .12 * t ** 2 * np.sign(r.normal())), t * l / 2 + .02 * np.sin(a * 5 + i) * np.abs(t), Z], -1); U = np.stack([b[0] + (b[2] - b[0]) * (t * .42 + .5), b[1] + .004 + (b[3] - b[1] - .008) * (a * .5 + .5)], -1); X = M @ T(x, -.02, z + .012 + .018 * (i % 2)) @ rot('z', r.normal(0, .06)) @ rot('x', .05); o.add(WEAVE, sheet(G_, U), X, col=tone * r.uniform(.8, 1.)); o.add(WEAVE, sheet(G_ - (0, 0, .008), U, True), X, col=tone * .7)
    return z


def sack(o, M, s, seed, mat='coarse', tone=(.95, .9, .82)):
    """Stuffed straw sack lying or standing: size s, with rope ties."""
    V, F = icosphere(8); m = np.abs(V).max(1, keepdims=True); P = V * .45 + V / m * .52; P = P * (1 - .16 * np.abs(P[:, [2, 2, 2]]) ** 3 * (1, 1, 0)); P = P * (1 + .05 * noise(V + seed, 1.7, seed, 2) - .03 * np.exp(-((np.abs(P[:, 2]) - .42) / .07) ** 2))[:, None]; zt = P[:, 2] * 1.05; P[:, :2] *= (1 + .10 * (1 - smooth(-.95, .2, zt)) - .30 * smooth(.55, 1., zt))[:, None]; P[:, 0] += .07 * zt ** 2; P = P * np.asarray(s) / 2
    a = np.arctan2(P[:, 1], P[:, 0]); g = boxuv(P, F, 1.)
    if mat == 'cloth': o.add(CLOTH, (g[0], g[1], g[2] * 2), M, col=np.clip(shade(g[0], tone, .12, 7, seed), 0, 1))
    else: o.add(WEAVE, cells(g[0], g[1], np.abs(g[2]), 'coarse', su=1), M, col=np.clip(shade(g[0], tone, .15, 6, seed) * (.72 + .28 * smooth(-.5, .1, g[0][:, 2] / s[2]))[:, None], 0, 1))
    for z in (-.21, .21):
        th = np.linspace(0, 2 * np.pi, 26); d = np.stack([np.cos(th), np.sin(th)], 1); k = 1 / np.maximum(np.abs(d).max(1), 1e-6); rr = (.45 + .52 * k) * (1.045 if z < 0 else .985); o.add(WEAVE, tube(np.stack([d[:, 0] * rr * s[0] / 2 * .985, d[:, 1] * rr * s[1] / 2 * .985, np.full(26, z * s[2])], 1), .008, 5, uv=.8, mode='rope', caps=False), M, col=.75)


# ---------- hanging food ----------
def hang_rope(o, p, q, sag=.0, r=.006, col=.75, n=8):
    t = np.linspace(0, 1, n); p, q = np.asarray(p, float), np.asarray(q, float); P = p + (q - p) * t[:, None]; P[:, 2] -= sag * 4 * t * (1 - t); o.add(WEAVE, tube(P, r, 5, uv=.8, mode='rope'), col=col); return P


def tufts(o, P, d, L, W, seed, kind='tuft', cross=True, sway=.12, v0=0., n0=None, col=None):
    P = np.atleast_2d(np.asarray(P, float)); r = RNG(seed); m = len(P); d = norm(np.broadcast_to(np.asarray(d, float), (m, 3)) + r.normal(0, .05, (m, 3))); a = r.uniform(0, np.pi, m)
    for k in range(2 if cross else 1):
        h = np.stack([np.cos(a + k * 1.6), np.sin(a + k * 1.6), 0 * a], 1); t = norm(np.cross(d, h)); n = norm(np.cross(t, d)); n = n * np.sign(n @ np.array([0, -1, .3]))[:, None] if n0 is None else np.broadcast_to(np.asarray(n0, float), (m, 3))
        cards(o, P, d, t, n + (0, 0, .25), W, L, seed + k, kind=kind, v0=v0, sway=sway, seg=3, lift=r.uniform(-.02, .02), **(dict(mat=FRINGE, col=np.array(col)) if col is not None else {}))


def corn(o, p, seed, n=7):
    r = RNG(seed); cell = CELL['weave']['mat']
    for k in range(n):
        a = k / n * 6.28 + r.normal(0, .2); L = r.uniform(.13, .17); X = T(*p) @ rot('z', a) @ T(.022, 0, -.05 - .022 * (k % 3)) @ rot('y', np.pi - r.uniform(.12, .42)); t = np.linspace(0, 1, 12); rr = .021 * np.sqrt(np.clip(1.06 - t ** 3.2, 0.02, 1)) * smooth(-.12, .12, t); V, F, U = lathe(np.stack([rr, t * L], 1), 12); i = np.arange(len(V)); V[:, :2] *= (1 + .07 * np.where((i // 13 + i % 13 % 12) % 2, 1, -1))[:, None]
        U = np.stack([U[:, 0] * .3, cell[1] + .01 + (cell[3] - cell[1] - .02) * U[:, 1]], 1); c = [(1., .80, .34), (.98, .72, .28), (.62, .32, .22)][r.choice(3, p=[.6, .3, .1])]; o.add(WEAVE, (V, F, U), X, col=np.array(c) * r.uniform(.85, 1.))
    tufts(o, np.repeat([np.array(p) + (0, 0, .06)], 3, 0), (0, 0, -1), .16, .11, seed, v0=.1, col=(1.2, 1.1, .92))


def garlic(o, p, seed, n=12, L=.55):
    r = RNG(seed); P = hang_rope(o, np.array(p) + (0, 0, .05), np.array(p) - (0, 0, L), r=.013, col=.9)
    for k in range(n):
        a = k * 2.4 + r.normal(0, .2); z = -.05 - (L - .06) * k / n; s = r.uniform(.85, 1.15); X = T(*p) @ T(.030 * np.cos(a), .030 * np.sin(a), z) @ rot('z', a) @ rot('y', r.uniform(1.7, 2.4)) @ scl(s)
        q = spline(np.array([(.002, -.004), (.013, -.002), (.026, .010), (.029, .024), (.021, .040), (.008, .052), (.004, .066)]), 11); V, F, U = lathe(q, 12); th = np.arctan2(V[:, 1], V[:, 0]); V[:, :2] *= (1 + .06 * np.cos(th * 6))[:, None]; o.add('RB_ceramic_makgeolli', (V, F, U), X, col=np.array([.58, .47, .38]) * r.uniform(.7, 1.) * (1 - .25 * smooth(.045, .066, V[:, 2]))[:, None])
    tufts(o, [np.array(p) - (0, 0, L * .3), np.array(p) - (0, 0, L * .75)], (0, 0, -1), .26, .10, seed, col=(1.2, 1.1, .92))


def meju(o, p, seed):
    r = RNG(seed); s = np.array([.155, .115, .105]) * r.uniform(.92, 1.08); X = T(*p) @ rot('z', r.normal(0, .3)); L = r.uniform(.14, .24); g = plank(s[0], s[2], s[1], seg=4, bev=.022, wob=.008, seed=seed, uv=.6, end=.02); g = (g[0][:, [0, 2, 1]] * (1, 1, 1), [f[:, ::-1] for f in g[1]], g[2]); C = shade(g[0], (.60, .49, .37), .34, 26, seed)
    o.add(MUD, g, X @ T(0, 0, -L), col=np.clip(C, 0, 1)); w, h, d = s[0] / 2 + .006, s[2] / 2 + .006, s[1] / 2 + .006; h, d = s[2] / 2 + .007, s[1] / 2 + .007
    for x in (-.035, .035): P = np.array([(x, -d, -h), (x, d, -h), (x, d, h), (x, 0, h + .03), (x, -d, h), (x, -d, -h)]); q = xform(X @ T(0, 0, -L), P); o.add(WEAVE, tube(q, .006, 5, uv=.8, mode='rope', caps=False), col=.9)
    for x in (-.035, .035): hang_rope(o, xform(X, (x, 0, -L + h + .02)), xform(X, (0, 0, .0)), r=.0055, col=.9, n=3)


def gourd(o, M, R=.10, seed=0):
    """Halved bottle gourd used as a dipper."""
    V, F = icosphere(6); rim = .06 + .05 * noise(V, 2.2, seed); k = V[:, 2] < rim; keep = k[F].any(1); g = np.concatenate([V[:, :2], np.minimum(V[:, 2], rim)[:, None]], 1) * R; g[:, 0] += np.where(V[:, 0] > .2, (V[:, 0] - .2) * R * .9, 0); nk = 1 - .55 * smooth(.35, 1., V[:, 0]); g[:, 1] *= nk; g[:, 2] *= .9 * nk
    c = np.clip(shade(g, (1., .82, .60), .15, 14, seed), 0, 1); o.add(MUD, (g, F[keep], V[:, :2] * .06 + .3), M, col=c); o.add(MUD, (g * .95, F[keep][:, ::-1], V[:, :2] * .06 + .6), M, col=c * .8)


def broom(o, M, seed=0, L=1.15):
    r = RNG(seed); n = 9
    for k in range(n): a = k / n * 6.28; q = .014 * (k > 0); post(o, (q * np.cos(a), q * np.sin(a), .42), (q * np.cos(a) * .7, q * np.sin(a) * .7, L), .0075, seed + k, (.72, .55, .45), .01, 5, M=M)
    for z in (.44, .52, .95): th = np.linspace(0, 12.6, 22); o.add(WEAVE, tube(np.stack([.027 * np.cos(th), .027 * np.sin(th), z + th * .0015], 1), .005, 4, uv=.8, mode='rope'), M)
    s = Obj('t'); s.M = o.M @ M; P = np.stack([r.normal(0, .012, 14), r.normal(0, .012, 14), np.full(14, .56)], 1); d = np.stack([r.normal(0, .16, 14), r.normal(0, .07, 14), -np.ones(14)], 1); tufts(s, P, d, .58, .24, seed, kind='twig', sway=.03, v0=.02); o.parts += s.parts


def sheaf(o, M, seed=0, H=.80, R=.15):
    """볏단: rice straw tied at the waist, butts splayed, ragged ears on top."""
    r = RNG(seed); z = np.linspace(0, H, 9); w = .52 + .48 * np.abs(z / H - .58) ** 1.2 / .42 ** 1.2; V, F, U = lathe(np.stack([R * w, z], 1), 14, wob=.10, seed=seed); a = np.arctan2(V[:, 1], V[:, 0]); V[:, :2] *= (1 + .10 * noise(np.stack([np.cos(a) * 3, np.sin(a) * 3, V[:, 2]], 1), 1.6, seed))[:, None]
    C = shade(xform(o.M @ M, V), (.92, .88, .80), .16, 7, seed) * (.62 + .38 * smooth(0, .3, V[:, 2]))[:, None]; o.add(STRAWM, (V, F, np.stack([U[:, 0] * .6 + r.random(), V[:, 2] / 1.5 + r.random()], 1)), M, col=np.clip(C, 0, 1))
    for up, m, L in ((1, 26, .30), (-1, 20, .20), (1, 12, .20)):
        b = r.uniform(0, 6.28, m); q = np.sqrt(r.uniform(.25, 1, m)) * R; e = np.stack([np.cos(b), np.sin(b), 0 * b], 1); P = e * (q * (.95 if up > 0 else 1.0))[:, None] + (0, 0, H - .16 if up > 0 else .17); d = e * r.uniform(.15, .60, (m, 1)) + (0, 0, up * 1.) + r.normal(0, .08, (m, 3)); cards(o_local(o, M), P, d, np.stack([-e[:, 1], e[:, 0], 0 * b], 1), e + (0, 0, .35), r.uniform(.12, .20, m), L * r.uniform(.75, 1.15, m), seed + up, kind='tuft', v0=.3, curl=e * .03, mat=FRINGE, col=np.array([1.15, 1.08, .96]) * r.uniform(.8, 1.05, (m, 1)))
    t = np.linspace(0, 12.6, 28); k = R * .56; o.add(WEAVE, tube(np.stack([k * np.cos(t), k * np.sin(t), H * .56 + t * .0016 + .006 * np.sin(t * 2)], 1), .0075, 5, uv=.8, mode='rope'), M, col=.8)


class o_local:
    """View of an object through a local frame, for generators that only know o.add."""
    def __init__(s, o, M): s.o, s.X = o, M
    def add(s, mat, geo, M=None, **k): return s.o.add(mat, geo, s.X if M is None else s.X @ M, **k)


# ---------- tools ----------
def bucket(o, M, r0=.13, r1=.155, h=.25, seed=0, handle=True, tone=(.95, .82, .68)):
    r = RNG(seed); n = 13
    for k in range(n):
        a = k / n * 2 * np.pi; w = 2 * np.pi * (r0 + r1) / 2 / n; g = plank(h * r.uniform(.98, 1.02), w * .985, .016, seg=3, bev=.003, wob=.0012, seed=seed + k); X = rot('z', a) @ T((r0 + r1) / 2, 0, h / 2) @ rot('y', -np.pi / 2 + np.arctan2(r1 - r0, h)) ; wood(o, g, M @ X, np.array(tone) * r.uniform(.8, 1.05), seed=seed + k)
    o.add(WOOD, lathe([(r0 * .96, .03), (.001, .03)], 16, u=(0, .5)), M, col=(.5, .42, .35)); t = np.linspace(0, 2 * np.pi, 26)
    for z in (.25, .78): R = r0 + (r1 - r0) * z + .011; o.add(WEAVE, tube(np.stack([R * np.cos(t), R * np.sin(t), h * z + 0 * t], 1), .0075, 6, uv=.8, mode='rope', caps=False, ell=(1.5, .7)), M, col=(.7, .6, .46))
    if handle: post(o, (-r1 - .012, 0, h * 1.18), (r1 + .012, 0, h * 1.18), .012, seed + 40, tone, .004, 7, M=M); [wood(o, beam((s * r1, 0, h * .7), (s * r1, 0, h * 1.26), .035, .014, roll=0, seed=seed + 50), M, tone) for s in (-1, 1)]


def trough(o, M, L=.85, W=.32, H=.20, seed=0, tone=(.90, .82, .72)):
    """Feed trough hollowed from half a log: thick lips, solid sawn ends, adze marks inside. One closed solid."""
    keep, o.solid = o.solid, f'trough{seed}'; w = W / 2; e = .052; xs = np.concatenate([[-L / 2, -L / 2 + .008], -L / 2 + e + np.array([0, .014, .034]), np.linspace(-L / 2 + e + .09, L / 2 - e - .09, 11), L / 2 - e - np.array([.034, .014, 0]), [L / 2 - .008, L / 2]]); n = len(xs); m = 17; a = np.linspace(0, np.pi, m)
    half = w * (1 + .035 * np.sin(xs * 8 + seed) + .02 * np.sin(xs * 21)); half[[0, -1]] -= .007; low = H * (1 + .03 * np.sin(xs * 11 + 1)); low[[0, -1]] -= .006
    out = np.stack([np.broadcast_to(xs[:, None], (n, m)), half[:, None] * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .86, -low[:, None] * np.sin(a) ** .66], -1); out[:, 1:-1, 1:] += (.005 * noise(out[:, 1:-1].reshape(-1, 3) * (1, 3, 3), 5, seed, 2)).reshape(n, m - 2, 1); out[..., 2] = np.maximum(out[..., 2], -H * .97) + H
    q = np.array([1., .955, .80, .735, .66, .30, 0, -.30, -.66, -.735, -.80, -.955, -1.]); g = np.array([0, .007, .004, -.45, -.92, -1.02, -1.05, -1.02, -.92, -.45, .004, .007, 0]); dx = np.interp(np.abs(xs), [0, L / 2 - e - .09, L / 2 - e - .034, L / 2 - e - .014, L / 2 - e], [1, 1, .93, .5, 0]); k = len(q); D = H - .050
    top = np.stack([np.broadcast_to(xs[:, None], (n, k)), half[:, None] * q, H + np.where(g < 0, g * D * dx[:, None], g * (1 - (np.abs(xs) > L / 2 - .004))[:, None])], -1); inn = (g < -.6) * dx[:, None]; top[..., 2] += .006 * noise(top.reshape(-1, 3), 26, seed + 3).reshape(n, k) * inn; top[:, 0] = out[:, 0]; top[:, -1] = out[:, -1]
    tn = np.array(tone); per = np.linspace(0, .40, m); wood(o, sheet(out, np.stack([np.broadcast_to(per, (n, m)), np.broadcast_to(xs[:, None], (n, m))], -1) / (1, 1.5)), M, tn, seed=seed, low=.02); V = sheet(top, np.stack([np.broadcast_to(np.concatenate([[0], np.cumsum(np.hypot(np.diff(top[n // 2, :, 1]), np.diff(top[n // 2, :, 2])))]) / 1.2 + .45, (n, k)), np.broadcast_to(xs[:, None], (n, k)) / 1.5], -1), True); wood(o, V, M, tn * (1 - .30 * np.clip((H - V[0][:, 2]) / D, 0, 1))[:, None] if False else tn, seed=seed + 1)
    for i in (0, n - 1):
        P = np.concatenate([out[i], top[i, 1:-1][::-1]]); c = np.array([[xs[i], 0, H * .5]]); V = np.concatenate([P, c]); j = np.arange(len(P)); f = np.stack([j, (j + 1) % len(P), np.full(len(P), len(P))], 1); u0, v0, u1, v1 = CELL['weave'][f'end{1 + (i > 0)}']; Q = np.stack([V[:, 1] / W * .9 + .5, V[:, 2] / W * .9 + .12], 1); o.add(WEAVE, (V, f if i else f[:, ::-1], np.stack([u0 + (u1 - u0) * Q[:, 0], v0 + (v1 - v0) * Q[:, 1]], 1)), M, col=.92)
    o.solid = keep


def axe(o, M, seed=0):
    P = spline([(0, 0, 0), (.0, .015, .2), (0, -.008, .42), (0, .012, .62)], 10); wood(o, tube(P, .015, 8, ell=(.75, 1.25), lump=.05), M, (.95, .82, .66)); s = np.array([(-.030, -.016), (.055, -.016), (.17, -.0015), (.17, .0015), (.055, .016), (-.030, .016)]); V = []
    for z, k in ((-.038, 1.), (.035, 1.)): V += [(x, y, z * (1 + .55 * max(0, x) / .17) - .015) for x, y in s]
    V = np.array(V) @ np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]]); i = np.arange(6); F = np.stack([i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6], 1); caps = np.array([[0, 1, 4, 5], [1, 2, 3, 4]]); V4 = np.concatenate([V[f] for f in np.concatenate([F, caps[:, ::-1], caps + 6])]); o.add(IRON, (V4, np.arange(len(V4)).reshape(-1, 4), V4[:, 1:] * 2), M @ T(0, 0, .57), col=(1, .95, .9))


def stump(o, M, R=.21, H=.36, seed=0):
    t = np.linspace(0, 2 * np.pi, 21); b = CELL['weave']['bark']; zs = np.array([-.08, .0, .06, .16, .26, H - .012, H]); G = np.zeros((7, 21, 3)); f = 1 + .09 * noise(np.stack([np.cos(t[:-1]), np.sin(t[:-1]), 0 * t[:-1] + seed], 1), 1.4, seed, 2); f = np.append(f, f[0])
    for i, z in enumerate(zs): q = R * f * (1.30 - .30 * smooth(-.08, .16, z)) * (1 - .03 * (i == 6)); G[i] = np.stack([q * np.cos(t), q * np.sin(t), 0 * t + z], 1)
    u = b[0] + (b[2] - b[0]) * np.linspace(.0, .5, 7); v = b[1] + .01 + (b[3] - b[1] - .02) * np.abs((t / 6.2832 * 6) % 2 - 1); o.add(WEAVE, sheet(G, np.stack([np.broadcast_to(u[:, None], (7, 21)), np.broadcast_to(v, (7, 21))], -1), True), M, col=.85)
    e = CELL['weave']['end3']; V = np.concatenate([G[-1][:-1], [[0, 0, H]]]); U = np.stack([e[0] + (.5 + V[:, 0] / R * .43) * (e[2] - e[0]), e[1] + (.5 + V[:, 1] / R * .43) * (e[3] - e[1])], 1); i = np.arange(20); o.add(WEAVE, (V, np.stack([i, (i + 1) % 20, np.full(20, 20)], 1), U), M, col=(.62, .58, .52))


def jige(o, M, seed=0):
    """지게: A-frame carrier leaning against something behind (+y). Origin at the feet."""
    tn = (.88, .74, .60)
    for s in (-1, 1):
        P = spline([(s * .27, -.02, 0), (s * .235, 0, .35), (s * .165, .012, .75), (s * .085, -.02, 1.16)], 14); wood(o, tube(P, np.linspace(.027, .019, 14), 8, lump=.06, seed=seed + s, off=(.3 * s, .1)), M, tn, seed=3)
        q = np.array([s * .222, 0, .44]); P = spline([q, q + (s * .01, -.20, .10), q + (s * .02, -.42, .30)], 9); wood(o, tube(P, np.linspace(.021, .012, 9), 7, lump=.06), M, tn)
    for z, w in ((.14, .262), (.44, .225), (.72, .172), (1.0, .118)): wood(o, beam((-w - .03, 0, z), (w + .03, .004, z + .004), .032, .020, seg=2, seed=int(z * 50)), M, np.array(tn) * .92)
    zz = np.linspace(.42, 1.0, 7); G = np.array([[(x * (1.25 - .5 * (z - .42)), .026 + .012 * np.cos(x * 12), z) for z in zz] for x in np.linspace(-.12, .12, 5)]); U = np.stack([G[..., 0], np.broadcast_to(np.linspace(0, .5, 7), (5, 7))], -1); g = sheet(G, U); o.add(WEAVE, cells(*g, 'coarse'), M); o.add(WEAVE, cells(G.reshape(-1, 3) - (0, .012, 0), grid_faces(5, 7, True), U.reshape(-1, 2), 'coarse'), M)
    for s in (-1, 1): P = spline([(s * .10, .0, .99), (s * .15, .13, .85), (s * .17, .15, .60), (s * .19, .04, .32), (s * .225, .0, .16)], 14); o.add(WEAVE, tube(P, .015, 6, uv=.8, mode='rope', ell=(.5, 1.5)), M, col=.92)
    post(o, (.36, -.10, 0), (.10, .0, 1.12), .014, 7, tn, .012, 7, M=M)


def sandals(o, M, seed=0):
    for s in (-1, 1):
        X = M @ T(s * .058, .01 * s, 0) @ rot('z', -.10 * s + .05); t = np.linspace(-1, 1, 11); w = .038 * np.sqrt(np.clip(1.02 - np.abs(t) ** 3.4, 0, 1)) * (1 + .12 * (t < 0) * (1 - t ** 2)) + .003; y = t * .125; a = np.linspace(0, 2 * np.pi, 9); G = np.stack([np.stack([w * np.cos(q), y, .012 + .0095 * np.sin(q) + .006 * t ** 4], 1) for q in a], 1); U = np.stack([G[..., 1], G[..., 0] + .5 * (np.sin(a) > 0)], -1) + 1
        o.add(WEAVE, cells(*sheet(G, U), 'coarse'), X, col=(1, .95, .85)); r = .0042
        for k in range(3): z = .045 - k * .006; P = spline([(-.036 + .002 * k, -.03 - .012 * k, .016), (-.028, -.075 - .008 * k, z), (0, -.108 - .006 * k, z * .8), (.028, -.075 - .008 * k, z), (.036 - .002 * k, -.03 - .012 * k, .016)], 9); o.add(WEAVE, tube(P, r, 4, uv=.8, mode='rope', caps=False), X)
        P = spline([(-.034, -.04, .02), (-.040, .03, .045), (-.030, .105, .052), (0, .128, .05), (.030, .105, .052), (.040, .03, .045), (.034, -.04, .02)], 14); o.add(WEAVE, tube(P, r, 4, uv=.8, mode='rope', caps=False), X)
        for q in (-1, 1): [o.add(WEAVE, tube(np.array([(q * .035, yy, .014), (q * .040, yy + .01, .046)]), r * .8, 4, uv=.8, mode='rope', caps=False), X) for yy in (.0, .04, .08)]


def litter(o, pts, kinds, seed, ground):
    """Shallow drifts. pts: (x, y, size, height); the patch swells to that height in the middle and frays down to the ground. ground(x, y) already contains any bank."""
    r = RNG(seed); keep = o.M; o.M = np.eye(4); n = 6; g = np.linspace(-1, 1, n); X, Y = np.meshgrid(g, g, indexing='ij'); q = np.hypot(X, Y)
    for k, (x, y, s, h) in enumerate(pts):
        a = r.uniform(0, 6.28); s = s / 2; asp = r.uniform(.6, 1.); px = x + s * (X * np.cos(a) - Y * asp * np.sin(a)); py = y + s * (X * np.sin(a) + Y * asp * np.cos(a)); z = np.array([[ground(px[i, j], py[i, j]) for j in range(n)] for i in range(n)]) + .008 + h * np.clip(1 - q ** 2, 0, 1) + (.012 + .25 * h) * np.clip(noise(np.stack([px, py, 0 * px], -1).reshape(-1, 3), 9, seed + k).reshape(n, n), -.4, 1); c = CELL['foliage'][kinds[r.integers(len(kinds))]]; P = np.stack([px, -py, z], -1); U = np.stack([c[0] + (X * .5 + .5) * (c[2] - c[0]), c[1] + (Y * .5 + .5) * (c[3] - c[1])], -1)
        dx, dy = np.gradient(z, axis=0) / (s * .4), np.gradient(z, axis=1) / (s * asp * .4); N = norm(np.stack([-(dx * np.cos(a) - dy * np.sin(a)), (dx * np.sin(a) + dy * np.cos(a)), 0 * z + 1], -1)); o.add('RB_foliage_straw', sheet(P, U, True), data=(0., r.uniform(.6, 1)), N=N.reshape(-1, 3), lum=r.uniform(.50, .75))
    o.M = keep


def leaves(o, G, pts, seed, size=(.05, .09), z=None):
    """Curled single leaves; z(x, y) overrides the ground height."""
    r = RNG(seed); keep = o.M; o.M = np.eye(4); n = len(pts); g = np.linspace(-1, 1, 3); X, Y = np.meshgrid(g, g, indexing='ij'); V, F, U, H = [], [], [], []
    for k, (x, y) in enumerate(pts):
        s = r.uniform(*size) / 2; c = CELL['foliage'][f'leaf{r.integers(8)}']; cu, cv = r.uniform(.05, .5), r.uniform(-.15, .35); P = np.stack([X, Y, cu * X ** 2 + cv * Y ** 2 + .1 * X * Y], -1).reshape(-1, 3) * s; M = rot('z', r.uniform(0, 6.28)) @ rot('x', r.normal(0, .3)) @ rot('y', r.normal(0, .3)); P = xform(M, P); h = (G if z is None else z)(x, y); h = -3.13 if h is None else h
        P[:, 2] -= P[:, 2].min() - .002; V.append(P + (x, -y, h)); F.append(grid_faces(3, 3) + 9 * k); U.append(np.stack([c[0] + (X * .5 + .5) * (c[2] - c[0]), c[1] + (Y * .5 + .5) * (c[3] - c[1])], -1).reshape(-1, 2)); H += [r.uniform(.45, 1)] * 9
    o.add('RB_foliage_straw', (np.concatenate(V), np.concatenate(F), np.concatenate(U)), data=(.03, np.array(H)), N=np.tile([0, 0, 1.], (9 * n, 1)), lum=np.repeat(r.uniform(.55, .95, n), 9)); o.M = keep


def line_at(p, q, sag):
    """Point on a hanging line, its direction, and the horizontal normal."""
    p, q = np.asarray(p, float), np.asarray(q, float); L = np.linalg.norm(q - p); d = (q - p) / L; n = norm(np.array([[-d[1], d[0], 0]]))[0]; return (lambda x: p + d * np.asarray(x)[..., None] - np.array([0, 0, 1.]) * (sag * 4 * (np.asarray(x) / L) * (1 - np.asarray(x) / L))[..., None]), d, n, L


def garment(o, at, n, x0, w, top, bot, mat, col, seed, fold=.018, freq=16, nu=33, nv=13, puff=.025, flare=0., hem=None):
    """Front and back of a garment pegged to a line. top, bot: functions of s in -1..1 giving the drop below the line; flare widens the hem."""
    r = RNG(seed); s = np.linspace(-1, 1, nu); v = np.linspace(0, 1, nv); S, Vv = np.meshgrid(s, v, indexing='ij'); a, b = top(s)[:, None], bot(s)[:, None]; dn = a + (b - a) * Vv; ph = r.uniform(0, 6)
    sagb = .016 * np.sin(S * 7 + ph) * Vv                                                       # hem never quite level
    for sd in (1, -1):
        f = fold * (np.sin(S * freq + ph + .9 * np.sin(S * 5 + ph) + Vv * 1.1 * sd) + .45 * np.sin(S * freq * 2.3 + ph * 2 - Vv * 2)) * (.18 + .82 * smooth(0, .8, Vv)); edge = np.sqrt(np.clip(1 - S ** 6, 0, 1)); off = sd * (.006 + puff * np.sin(np.clip(Vv * 1.1, 0, 1) * np.pi * .62)) * edge + f
        P = at(x0 + S * w / 2 * (1 + flare * Vv)) + n * off[..., None]; P[..., 2] -= dn + sagb; U = np.stack([S * w / 2 * (1 + flare * Vv), dn], -1) * 2; G_ = P.reshape(-1, 3); C = np.asarray(col) * (1 + .07 * noise(G_, 6, seed, 2) - .16 * smooth(.86, 1., Vv.ravel()) * (.5 + .5 * noise(G_, 9, seed + 1)))[:, None]; o.add(mat, sheet(P, U, sd < 0), col=C)
        if hem: c2, h2 = hem; m = 3; q = np.linspace(1 - h2, 1.0, m); k = [np.array([np.interp(q, v, P[i, :, j]) for i in range(nu)]) for j in range(3)]; B = np.stack(k, -1) + n * sd * .0025; o.add(CLOTH, sheet(B, np.stack([np.broadcast_to(s[:, None] * w, (nu, m)), np.broadcast_to(q * .3, (nu, m))], -1), sd < 0), col=c2)
    return ph


def pegs(o, at, d, xs, seed):
    """Split-bamboo pegs pushed over the line."""
    r = RNG(seed)
    for x in xs:
        c = at(np.array(x)); X = T(*c) @ rot('z', np.arctan2(d[1], d[0])) @ rot('x', r.normal(0, .15)); [wood(o, plank(.075, .011, .006, seg=1, bev=.0015, wob=0, seed=int(x * 99)), X @ T(0, s * .013, -.012) @ rot('y', np.pi / 2) @ rot('x', s * .10), (.88, .76, .54)) for s in (-1, 1)]

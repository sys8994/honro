"""Hand-made things of the tavern: masonry, vessels, straw goods, tools. All take (o, M, …) with M a local frame (front = -y)."""
from roof import *
RNG = np.random.default_rng
SMOKED, LACQUER, EARTH, SOOT = 'RB_wood_smoked', 'RB_wood_lacquer', 'RB_plaster_earth', 'RB_plaster_soot'
WOOD, MUD, ROCK, WEAVE, STRAWM, JAR, CLOTH = 'RB_wood_old', 'RB_plaster_mud', 'RB_rock_field', 'RB_thatch_weave', 'RB_thatch_straw', 'RB_ceramic_onggi', 'RB_cloth_hemp'


def iron(o, geo, M=None, col=1.): return o.add(JAR, crock_flat(geo, 'iron'), M, col=np.broadcast_to(np.asarray(col, float) * np.ones(3), (len(geo[0]), 3)))


def normals(V, F):
    """Smooth vertex normals over welded positions."""
    F = np.concatenate([f if f.shape[1] == 3 else np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) for f in (F if isinstance(F, list) else [F])]); _, inv = np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); acc = np.zeros((inv.max() + 1, 3))
    for k in range(3): np.add.at(acc, inv[F[:, k]], fn)
    return norm(acc)[inv]


def clay(o, geo, M, col, N=None, base=EARTH):
    """Clay whose colour runs from daub to black soot: each face goes to the material whose range holds its colour, so the change of material cannot be seen."""
    V, F, U = geo; F = np.concatenate([f if f.shape[1] == 3 else np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) for f in (F if isinstance(F, list) else [F])]); N = normals(V, F) if N is None else N; col = np.clip(np.broadcast_to(col, V.shape), 0, 1); k = (col @ (.2126, .7152, .0722))[F].mean(1) < .235
    for mat, m in ((SOOT, k), (base, ~k)):
        if m.any(): used = np.unique(F[m]); new = np.zeros(len(V), int); new[used] = np.arange(len(used)); o.add(mat, (V[used], new[F[m]], U[used]), M, col=col[used], N=N[used])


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
        n = max(4, int(L / .18)); xs = np.linspace(-L * .46, L * .46, n); hh = np.array([(H if hfun is None else min(H, hfun(x))) for x in xs]) - .03; w = D * .30; G_ = np.stack([np.stack([xs, 0 * xs + y, hh * z - .05], 1) for y, z in ((-w, 0), (-w * .92, .8), (-w * .5, 1), (w * .5, 1), (w * .92, .8), (w, 0))], 1); G_ = np.concatenate([G_[:1] * (1, 0, 0) + (0, 0, -.05), G_, G_[-1:] * (1, 0, 0) + (0, 0, -.05)]); o.add(ROCK, sheet(G_, G_[..., [0, 2]] / .8), M, col=(.40, .385, .36))
    return it


# ---------- vessels ----------
# three kitchen-yard shapes, (r, z) from foot to lip: wide-mouthed, round-bellied, high-shouldered
JARS = (np.array([(.60, 0), (.63, .014), (.72, .12), (.86, .29), (.965, .46), (1., .59), (.985, .70), (.915, .81), (.835, .888), (.80, .925), (.83, .950), (.875, .968), (.86, .994), (.79, .996), (.745, .96), (.76, .90)]),
        np.array([(.47, 0), (.50, .014), (.64, .12), (.83, .28), (.965, .45), (1., .57), (.97, .69), (.86, .805), (.70, .885), (.63, .925), (.665, .948), (.715, .966), (.70, .994), (.62, .996), (.575, .96), (.59, .90)]),
        np.array([(.52, 0), (.54, .014), (.62, .13), (.75, .31), (.89, .50), (.985, .66), (1., .755), (.94, .845), (.80, .908), (.735, .938), (.77, .958), (.82, .974), (.81, .996), (.73, .998), (.69, .965), (.70, .91)]))
GLAZE = dict(brown=(1., .95, .88), red=(1., .80, .64), ochre=(1., 1., .66), dark=(.44, .38, .35), olive=(.84, .88, .70), smoke=(.64, .76, .92))
def jar(o, M, h, rm, seed, lid=True, sides=26, tone=1., shape=None, wave=False, glaze=None):
    """Onggi: ash-glazed, bare at the foot, a raised belt under the shoulder; wave: finger-drawn band (only then the belt is left out).
    smoke is 푸레독, fired in smoke without glaze and quite matt."""
    r = RNG(seed); shape = seed % 3 if shape is None else shape; m = 25 if h > .3 else 16; p = spline(JARS[shape], m); nb = int(np.argmin(np.abs(p[:, 1] - r.uniform(.70, .76)))); L = np.concatenate([[0], np.cumsum(np.hypot(*(np.diff(p, axis=0) * (rm, h)).T))]); L = L / L[int(np.argmax(p[:, 1]))]; glaze = glaze or ('brown', 'red', 'olive', 'brown')[r.integers(4)]; hue = np.array(GLAZE[glaze]) * tone
    v = np.interp(L, [0, .03, L[nb], 1.], [0, .05, .64, .995]) if not wave else np.interp(L, [0, .03, .50, .68, 1.], [0, .05, .64, .80, .995]); v = np.where(np.arange(m) > np.argmax(p[:, 1]), .97, v); q = p * (rm, h)
    if not wave:                                                         # belt: three rings, across which the map jumps past the wave band
        e, z = q[nb]; k = .012 + .004 * r.random(); q = np.concatenate([q[:nb], [(e, z - k), (e + .0065, z - k * .45), (e + .0065, z + k * .45), (e + .0065, z + k * .45), (e - .001, z + k)], q[nb + 1:]]); up = v[nb + 1:]; up = np.where(up > .96, up, .81 + (up - .64) / .36 * .185); v = np.concatenate([v[:nb], [.625, .635, .64, .80, .81], up])
    g = lathe(q, sides, wob=.016, seed=seed, u=np.array([0, 1.]) * (2 if h > .55 else 1) + r.random(), v=v)
    def tint(V): f = noise(V, 5, seed, 3); d = smooth(.25, .75, noise(V, 1.6, seed + 4, 2) + .5 * smooth(.6, .95, V[:, 2] / h)); return hue * ((1 - .20 * (1 - smooth(.0, .16, V[:, 2] / h + .06 * f))) * (.94 + .06 * f))[:, None] * (1 - .16 * d[:, None] * (0, .3, 1.))
    if glaze == 'smoke': g = (g[0], g[1], np.stack([g[2][:, 0], np.where(g[2][:, 1] > .965, .02, .10 + .70 * (1 - np.abs(2 * g[2][:, 1] - 1)))], 1)); g = crock(g, 'lid')
    else: g = crock(g, 'jar')
    C = tint(g[0]); lip = np.isclose(np.tile(np.arange(len(q))[:, None], (1, sides + 1)).ravel(), int(np.argmax(q[:, 1])), atol=1.1); C = np.where(lip[:, None], np.clip(C * 1.12, 0, 1), C); o.add(JAR, g, M, col=np.clip(C, 0, 1))
    if lid:
        R = rm * JARS[shape][:, 0][11] * 1.10; kind = r.random() < .72                         # shallow bowl turned over, or a knobbed lid
        if kind: q = np.array([(.01, .205), (.30, .205), (.36, .215), (.40, .245), (.45, .245), (.47, .205), (.70, .165), (.90, .080), (.985, .012), (1.03, -.012), (1.02, -.040), (.96, -.040), (.93, -.01)])
        else: q = np.array([(.02, .30), (.10, .30), (.14, .27), (.125, .215), (.17, .185), (.50, .155), (.84, .085), (.985, .012), (1., -.03), (.95, -.045), (.90, -.01)])
        q = spline(q * (R, R), 17 if h > .3 else 12)[::-1]; L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))]); g = crock(lathe(q, sides, wob=.014, seed=seed + 1, u=np.array([0, 1.]) + r.random(), v=1 - L / L[-1]), 'lid'); hue2 = np.array(GLAZE[('brown', 'red', 'olive', 'ochre')[r.integers(4)]]) if glaze != 'smoke' else np.array(GLAZE['smoke']) * 1.1; o.add(JAR, g, M @ T(r.normal(0, .006), r.normal(0, .006), h * .998 + .040 * R) @ rot('x', r.normal(0, .02)) @ rot('y', r.normal(0, .02)), col=np.broadcast_to(hue2 * tone * r.uniform(.88, 1.), g[0].shape))


def bowl(o, M, R, h, ware='jar', col=1., seed=0, sides=20, foot=.45):
    """ware: row of the crockery atlas; sabal is off-white with a bare foot ring, brass is spun metal."""
    p = spline(np.array([(.02, .10), (foot * .9, .08), (foot, 0), (foot * 1.08, 0), (foot * 1.1, .10), (.72, .28), (.92, .62), (1., 1.), (.955, 1.), (.87, .64), (.66, .32), (.35, .17), (.02, .14)]) * (R, h), 22 if sides > 18 else 15); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); L /= L[-1]
    v = np.interp(L, [0, L[np.argmin(np.abs(p[:, 0] - foot * 1.1 * R) + p[:, 1])], 1], (0, .10, .98) if ware == 'sabal' else (.05, .10, .90)) if ware != 'jar' else np.interp(L, [0, .5, 1.], [.10, .60, .30]); o.add(JAR, crock(lathe(p, sides, wob=.012, seed=seed, v=v, u=(0, 1. if ware == 'jar' else 2.)), ware), M, col=np.asarray(col) * np.ones(3) * np.ones((len(p) * (sides + 1), 1)))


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
    age = r.random(); cut = np.array([1, r.uniform(.84, .92), r.uniform(.60, .74)]) * r.uniform(.84, 1.08) if age > .55 else (np.array([.86, .68, .50]) * r.uniform(.66, .92) if age > .22 else np.array([.60, .56, .52]) * r.uniform(.72, 1.))     # fresh, seasoned, grey
    for y, fl in ((ys[0], False), (ys[-1], True)):
        P = np.concatenate([q, [mid]]); V = np.stack([P[:, 0], np.full(m + 1, y), P[:, 1]], 1); th = r.uniform(0, 6.28); Q = (P @ np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])) / R * .46 + .5; i = np.arange(m); F = np.stack([i, (i + 1) % m, np.full(m, m)], 1); o.add(WEAVE, (V, F[:, ::-1] if fl else F, np.stack([e[0] + Q[:, 0] * (e[2] - e[0]), e[1] + Q[:, 1] * (e[3] - e[1])], 1)), X, col=cut * tone)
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
    if backing: g = plank(L - .12, .02, z - .05, seg=1); b = CELL['weave']['bark']; o.add(WEAVE, (g[0], g[1], np.stack([b[0] + .02 + .1 * (g[2][:, 0] % 1), b[1] + .02 + .05 * (g[2][:, 1] % 1)], 1)), M @ T(-.02, -D / 2 + .10, (z - .05) / 2), col=.12)
    if cover:                                                             # 거적: old straw mats thrown over the top, held by poles and stones
        zt = z - hh * .93 + hh; r2 = RNG(seed + 5)
        for i, (x, w, dr, yw) in enumerate(((-.40, .56, .17, .05), (.36, .60, .12, -.06), (-.02, .54, .24, .02))): straw_mat(o, M @ T(x * L / 1.28, 0, zt + .016 + .012 * (i == 2)) @ rot('z', yw), w, D, dr, seed + 40 + i, tone * np.array((.70, .62, .50)) * (1., .88, 1.08)[i])
        for y, x0_, x1_, q in ((-.10, -.58, .66, 0), (.13, -.64, .52, 1)): post(o, (x0_ * L / 1.28, y, zt + .064), (x1_ * L / 1.28, y + .03, zt + .056), .020, seed + 60 + q, (.60, .52, .45), .02, 7, M=M)
        rocks(o, M, [(-.46, -.055, zt + .070, .17, .13, .095, .4), (.10, -.045, zt + .078, .20, .14, .10, 1.9), (.47, .02, zt + .070, .15, .15, .09, 2.8)], tint=(.92, .90, .86), seed=seed + 70, moss=.25, sub=3)
    return z


def straw_mat(o, M, w, D, drop, seed, tone):
    """Limp mat of coarse straw lying on a stack of depth D (front = -y): it follows the lumps below, folds over the front edge and hangs there, frayed."""
    r = RNG(seed); X = o_local(o, M); L = D + .06 + drop; nv, nu = 17, 11; q = np.linspace(0, L, nv); x = np.linspace(-w / 2, w / 2, nu); yf = -D / 2 - .035; rad = .035; ln = D + .06 - rad; a = np.clip((q - ln) / rad, 0, np.pi / 2 * .94); y = np.where(q < ln, D / 2 + .02 - q, yf + rad - rad * np.sin(a)); z = np.where(q < ln, 0, -rad * (1 - np.cos(a))) - np.maximum(0, q - ln - rad * 1.5) * .985
    G_ = np.stack([np.stack([x, 0 * x + y_, 0 * x + z_], 1) for y_, z_ in zip(y, z)], 1); k = np.stack([G_[..., 0] * 5 + seed, np.broadcast_to(q * 4, G_.shape[:2]), 0 * G_[..., 0]], -1).reshape(-1, 3); n = noise(k, 1, seed, 2).reshape(nu, nv); hang = smooth(ln, ln + .10, q)[None]; side = smooth(.70, 1., np.abs(x) / (w / 2))[:, None]
    G_[..., 2] += (.016 * n) * (1 - hang) - .040 * side * (1 - hang) - hang * (.035 * noise(np.stack([x * 6, 0 * x, 0 * x + seed], 1), 1, seed + 1)[:, None] + .02 * side) * np.linspace(0, 1, nv); G_[..., 1] -= hang * (.020 * n + .022 * np.sin(x * 13 + seed)[:, None] + .010) ; G_[..., 0] *= 1 - .05 * hang * np.linspace(0, 1, nv)
    U = np.stack([np.broadcast_to(x[:, None], (nu, nv)), np.broadcast_to(q, (nu, nv))], -1); N = -normals(*sheet(G_, U)[:2]).reshape(nu, nv, 3); N = N * np.sign(N[nu // 2, 3, 2]); C = np.clip(shade(G_.reshape(-1, 3), tone, .22, 6, seed), 0, 1); up = normals(G_.reshape(-1, 3), grid_faces(nu, nv))[nu // 2 * nv + 3, 2] > 0
    X.add(STRAWM, sheet(G_, U / 1.1 + r.random(2), not up), col=C); X.add(STRAWM, sheet(G_ - N * .014, U / 1.1 + r.random(2), up), col=C * .75)
    for j in (3, 8, 12, 15): X.add(WEAVE, tube(G_[:, j] + N[:, j] * .002, .0050, 4, uv=.8, mode='rope'), col=np.asarray(tone) * .92)            # the twine that holds the straws
    for i in (0, nu - 1): e = np.stack([G_[i], G_[i] - N[i] * .014], 1); X.add(WEAVE, tube(G_[i] - N[i] * .006, .0085, 5, uv=.8, mode='rope'), col=np.asarray(tone) * .95)
    for end, m in ((-1, 9), (0, 5)):
        b = np.linspace(0, nu - 1.001, m) + r.uniform(0, .001, m); i = b.astype(int); f = (b - i)[:, None]; P = G_[i, end] * (1 - f) + G_[i + 1, end] * f; d = norm(G_[i, end] - G_[i, end + (1 if end == 0 else -2)]); nn = N[i, end]; tg = np.tile([1., 0, 0], (m, 1)); cards(X, P - d * .05 + nn * .004, d + r.normal(0, .06, (m, 3)), tg, nn, w / m * 1.9, r.uniform(.11, .19, m), seed * 10 + end + 2, curl=np.tile([0, 0, -.03], (m, 1)), mat=FRINGE, col=np.clip(np.asarray(tone) * r.uniform(.85, 1.25, (m, 1)), 0, 1))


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


def corn(o, p, seed, n=6):
    """Ears tied by their peeled husks, tips down, under one knot."""
    r = RNG(seed); p = np.asarray(p, float)
    for k in range(n):
        a = k / n * 6.28 + r.normal(0, .2); L = r.uniform(.14, .18); sd = 12; X = T(*p) @ rot('z', a) @ T(.020 + .006 * (k % 2), 0, -.045 - .030 * (k % 3)) @ rot('y', np.pi - r.uniform(.10, .30)); t = np.array([0, .06, .2, .45, .7, .86, .96, 1.]); rr = .0225 * np.array([.55, .86, 1., 1., .92, .76, .48, .10]); V, F, U = lathe(np.stack([rr, t * L], 1), sd); q = np.tile(np.arange(sd + 1), len(t)); V[:, :2] *= (1 + .045 * np.where(q % 2, 1, -1))[:, None]
        g = crock((V, F, np.stack([np.repeat(t, sd + 1) + r.random(), 1 - np.abs(2 * q / sd - 1)], 1)), 'corn'); c = np.array([(1., 1., 1.), (1., .90, .74), (.74, .42, .34)][r.choice(3, p=[.62, .28, .10])]) * r.uniform(.70, .84); o.add(JAR, g, X, col=np.broadcast_to(c, V.shape))
        m = 4; b = np.arange(m) * 1.571 + r.normal(0, .3, m); e = np.stack([np.cos(b), np.sin(b), 0 * b], 1); Xi = o.M @ X; s_ = Obj('t'); s_.tag = o.tag; R3 = Xi[:3, :3]; d = (e * .55 + (0, 0, -1.) + r.normal(0, .12, (m, 3))) @ R3.T; root = xform(Xi, e * .013 + (0, 0, .012)); ol = r.uniform(.10, .15, m)
        cards(s_, root, d, np.stack([-e[:, 1], e[:, 0], 0 * b], 1) @ R3.T, e @ R3.T, .055, ol, seed * 40 + k, kind='husk', curl=(e * .035 + (0, 0, .015)) @ R3.T, seg=3, mat=FRINGE, col=np.array([1., .95, .82]) * r.uniform(.82, 1., (m, 1))); o.parts += s_.parts      # husks stripped back over the stalk
    P = p + np.stack([.014 * np.cos(np.linspace(0, 18.9, 22)), .014 * np.sin(np.linspace(0, 18.9, 22)), np.linspace(-.012, .016, 22)], 1); o.add(WEAVE, tube(P, .0055, 5, uv=.8, mode='rope'), col=.9)


def garlic(o, p, seed, rows=8):
    """마늘 타래: dry stems plaited into one tail, bulbs packed round its lower end, roots outward and down."""
    r = RNG(seed); p = np.asarray(p, float); gap = .0375; L = .13 + rows * gap; t = np.linspace(0, 1, 9); Q = p + np.stack([.006 * np.sin(t * 7 + seed), 0 * t, .05 - (L - .02) * t], 1); o.add(WEAVE, tube(Q, .0135 - .004 * t, 7, uv=.45, mode='rope', lump=.2, seed=seed), col=(1., .93, .78))
    prof = np.array([(.0075, .0), (.0195, .004), (.0255, .0165), (.0225, .030), (.0125, .041), (.0060, .054), (.0045, .072)]); v = np.array([0, .10, .34, .58, .76, .88, 1.]); sd = 10; k = 0
    for i in range(rows):
        m = 3 if i < rows - 1 else 2; f = 1 - .18 * (i == rows - 1)
        for j in range(m):
            a = j / m * 6.2832 + i * 1.047 + r.normal(0, .10); q = r.uniform(.92, 1.07) * f; tl = r.uniform(.80, 1.10) - .35 * (i == rows - 1); d = np.array([np.sin(tl) * np.cos(a), np.sin(tl) * np.sin(a), -np.cos(tl)]); X = T(*(p + (0, 0, -.10 - gap * i + r.normal(0, .003)) + d * .066 * q)) @ rot('z', a) @ rot('y', -tl) @ rot('z', r.uniform(0, 6.28)) @ scl(q); k += 1
            V, F, U = lathe(prof, sd, v=v, u=(0, 1)); c = np.tile(np.arange(sd + 1), len(prof)) % 2; b = np.repeat(np.array([0, .6, 1., .8, .3, 0, 0]), sd + 1); V[:, :2] *= (1 + b * np.where(c, .045, -.075))[:, None]; g = crock((V, F, U + (r.random(), 0)), 'garlic'); o.add(JAR, g, X, col=np.array([1., r.uniform(.92, .97), r.uniform(.82, .91)]) * (r.uniform(.68, .88) * np.where(c, 1, 1 - .14 * b))[:, None])
            root = xform(o.M @ X, np.array([[0, 0, .002]])); dn = (o.M @ X)[:3, :3] @ (0, 0, -1.); hz = norm(np.cross(dn, (.3, .8, .2))[None])[0]; s_ = Obj('t'); s_.tag = o.tag; cards(s_, np.repeat(root, 2, 0), np.tile(dn, (2, 1)), np.stack([hz, np.cross(dn, hz)]), np.stack([np.cross(dn, hz), hz]), .022, .017, seed * 100 + k, kind='tuft', seg=1, v0=.35, mat=FRINGE, col=np.array([.78, .66, .50])); o.parts += s_.parts     # beard of roots


def greens(o, p, q, seed, n=7):
    """시래기: radish tops folded over a rope by their stalks, wilted and wrinkled, every bunch of another length."""
    r = RNG(seed); X = o_local(o, np.eye(4)); p, q = np.asarray(p, float), np.asarray(q, float); hang_rope(o, p, q, .03, r=.0075, col=.8, n=12); tn = norm((q - p)[None])[0]; nr = np.cross(tn, UP)
    for i in range(n):
        s = (i + .5 + r.uniform(-.22, .22)) / n; c = p + (q - p) * s - UP * (.12 * s * (1 - s)); L0 = r.uniform(.27, .47); m = 6; side = np.array([1, 1, 1, 1, -1, -1]); w = r.uniform(.105, .15, m); Ln = L0 * np.where(side > 0, r.uniform(.72, 1.08, m), r.uniform(.5, .85, m)); off = r.normal(0, .022, m); down = np.stack([-UP + tn * (off[k] * 2.2) + nr * side[k] * r.uniform(.02, .10) for k in range(m)]); N = norm(nr * side[:, None] + tn * r.normal(0, .35, (m, 1)) + UP * .15)
        c0 = np.clip(np.array([.86, .90, .62]) * r.uniform(.62, 1., (m, 1)) * np.where(r.random((m, 1)) < .3, np.array([1.08, .92, .72]), 1), 0, 1)
        cards(X, c + UP * .010 + nr * side[:, None] * (.008 + .007 * (np.arange(m) % 4))[:, None] + tn * off[:, None], down, tn + nr * r.normal(0, .3, (m, 1)), N, w, Ln, seed * 50 + i, kind='greens', curl=nr * side[:, None] * r.uniform(-.03, .06, (m, 1)) + tn * r.normal(0, .035, (m, 1)), seg=4, lift=r.uniform(.01, .035), mat=FRINGE, col=c0)
        for k in range(3): z = tn * (off[k] * .7); o.add(WEAVE, tube(spline([c + z + nr * .012 - UP * .05, c + z + UP * .012, c + z - nr * .014 - UP * r.uniform(.05, .10)], 6), .0058, 5, uv=.8, mode='rope', caps=False), col=(.78, .80, .52))               # stalks bent over the rope


def meju(o, p, seed):
    r = RNG(seed); s = np.array([.155, .115, .105]) * r.uniform(.92, 1.08); X = T(*p) @ rot('z', r.normal(0, .3)); L = r.uniform(.14, .24); g = plank(s[0], s[2], s[1], seg=4, bev=.022, wob=.008, seed=seed, uv=.6, end=.02); g = (g[0][:, [0, 2, 1]] * (1, 1, 1), [f[:, ::-1] for f in g[1]], g[2]); C = shade(g[0], (.60, .49, .37), .34, 26, seed)
    o.add(MUD, g, X @ T(0, 0, -L), col=np.clip(C, 0, 1)); w, h, d = s[0] / 2 + .006, s[2] / 2 + .006, s[1] / 2 + .006; h, d = s[2] / 2 + .007, s[1] / 2 + .007
    for x in (-.035, .035): P = np.array([(x, -d, -h), (x, d, -h), (x, d, h), (x, 0, h + .03), (x, -d, h), (x, -d, -h)]); q = xform(X @ T(0, 0, -L), P); o.add(WEAVE, tube(q, .006, 5, uv=.8, mode='rope', caps=False), col=.9)
    for x in (-.035, .035): hang_rope(o, xform(X, (x, 0, -L + h + .02)), xform(X, (0, 0, .0)), r=.0055, col=.9, n=3)


def gourd(o, M, R=.10, seed=0):
    """Halved bottle gourd used as a dipper."""
    V, F = icosphere(6); rim = .06 + .05 * noise(V, 2.2, seed); k = V[:, 2] < rim; keep = k[F].any(1); g = np.concatenate([V[:, :2], np.minimum(V[:, 2], rim)[:, None]], 1) * R; g[:, 0] += np.where(V[:, 0] > .2, (V[:, 0] - .2) * R * .9, 0); nk = 1 - .55 * smooth(.35, 1., V[:, 0]); g[:, 1] *= nk; g[:, 2] *= .9 * nk
    c = np.clip(shade(g, (1., .92, .80), .12, 14, seed), 0, 1); U = V[:, :2] * .5 + .5; o.add(JAR, crock((g, F[keep], U), 'gourd'), M, col=c); o.add(JAR, crock((g * .95, F[keep][:, ::-1], U[:, ::-1]), 'gourd'), M, col=c * .66)


def broom(o, M, seed=0, L=1.15):
    r = RNG(seed); n = 9
    for k in range(n): a = k / n * 6.28; q = .014 * (k > 0); post(o, (q * np.cos(a), q * np.sin(a), .42), (q * np.cos(a) * .7, q * np.sin(a) * .7, L), .0075, seed + k, (.72, .55, .45), .01, 5, M=M)
    for z in (.44, .52, .95): th = np.linspace(0, 12.6, 22); o.add(WEAVE, tube(np.stack([.027 * np.cos(th), .027 * np.sin(th), z + th * .0015], 1), .005, 4, uv=.8, mode='rope'), M)
    s = Obj('t'); s.M = o.M @ M; P = np.stack([r.normal(0, .012, 14), r.normal(0, .012, 14), np.full(14, .56)], 1); d = np.stack([r.normal(0, .16, 14), r.normal(0, .07, 14), -np.ones(14)], 1); s.tag = o.tag; tufts(s, P, d, .58, .24, seed, kind='twig', sway=.03, v0=.02, col=np.array([.74, .60, .47]) * r.uniform(.7, 1.1, (14, 1))); o.parts += s.parts


def sheaf(o, M, seed=0, H=.80, R=.15, slump=0., tone=(.90, .82, .66)):
    """볏단: rice straw tied at the waist. Long straws start under the band and run out to both ends at different lengths; slump lets the bundle sag over."""
    r = RNG(seed); zw = .54 * H; X = o_local(o, M); tone = np.asarray(tone)
    def bend(P): P = P.copy(); q = np.clip(P[..., 2] / H, 0, 1.4); P[..., 0] += slump * H * q ** 2; P[..., 2] -= .42 * slump * H * q ** 2; return P
    z = np.array([.02, .16, .32, .46, .54, .62, .74, .86, .90]) * H; w = np.array([.72, .80, .82, .78, .76, .78, .80, .62, .05]); V, F, U = lathe(np.stack([R * w, z], 1), 12, wob=.10, seed=seed); X.add(STRAWM, (bend(V), F, np.stack([U[:, 0] * .6 + r.random(), V[:, 2] / 1.5 + r.random()], 1)), col=np.clip(shade(V, tone * .62, .14, 9, seed), 0, 1))
    t = np.linspace(0, 1, 5)
    for up, m, k0, k1, wd in ((1, 15, .80, 1.16, .105), (1, 11, .66, .92, .10), (1, 7, .4, .6, .09), (-1, 15, .80, 1.10, .105), (-1, 9, .68, .90, .10)):
        b = (np.arange(m) + r.uniform(-.35, .35, m)) / m * 2 * np.pi; e = np.stack([np.cos(b), np.sin(b), 0 * b], 1); tg = np.stack([-e[:, 1], e[:, 0], 0 * b], 1); z0 = zw - up * r.uniform(.03, .13, m); z1 = (H * r.uniform(.94, 1.18, m) if up > 0 else r.uniform(-.004, .03, m)); q = np.abs(t[None] * (z1 - z0)[:, None] + (z0 - zw)[:, None]) / np.abs(z1 - zw)[:, None]
        rad = R * (k0 + (k1 - k0) * smooth(0, 1., q)) * r.uniform(.94, 1.06, (m, 1)) * (.72 + .28 * smooth(0, .22, t)) + r.uniform(.0, .05, (m, 1)) * q ** 3 * (up > 0); c = e[:, None] * rad[..., None] + (tg * r.normal(0, .035, (m, 1)))[:, None] * (t ** 2)[None, :, None]; c[..., 2] = z0[:, None] + (z1 - z0)[:, None] * t; c[..., 2] -= (r.uniform(0, .05, (m, 1)) * q ** 4) * (up > 0)
        wide = wd * (.80 + .45 * t) * r.uniform(.8, 1.15, (m, 1)); P = np.stack([c - tg[:, None] * wide[..., None] / 2 * up, c + tg[:, None] * wide[..., None] / 2 * up], 2); P -= e[:, None, None] * (.35 * (wide[..., None, None] / 2) ** 2 / np.maximum(rad[..., None, None], .03)); C = tone * r.uniform(.72, 1.05, (m, 1)) * np.array([1, 1, .96]); C = np.repeat(np.repeat(C[:, None], 5, 1) * (.80 + .22 * smooth(0, .6, np.abs(q)))[..., None], 2, 1).reshape(m, 5, 2, 3); N = np.broadcast_to((e + (0, 0, .30 * up))[:, None, None], P.shape); strips(X, bend(P), seed * 10 + int(up > 0) + m, np.clip(C, 0, 1), norm(N.reshape(-1, 3)).reshape(P.shape), lift=.02)
    m = 9; b = r.uniform(0, 6.28, m); e = np.stack([np.cos(b), np.sin(b), 0 * b], 1); P0 = bend(e * R * .9 + np.stack([0 * b, 0 * b, H * r.uniform(.70, .98, m)], 1)); d = e * r.uniform(.4, 1.1, (m, 1)) + (slump, 0, 1.); cards(X, P0, d, np.stack([-e[:, 1], e[:, 0], 0 * b], 1), e + (0, 0, .4), .05, r.uniform(.14, .24, m), seed * 10 + 7, kind='tuft', curl=e * .05 - (0, 0, .09), seg=3, mat=FRINGE, col=np.clip(tone * r.uniform(.8, 1.1, (m, 1)), 0, 1))      # stalks that broke loose
    t = np.linspace(0, 12.9, 26); k = R * .845; X.add(WEAVE, tube(bend(np.stack([k * np.cos(t), k * np.sin(t), zw - .01 + t * .0020 + .008 * np.sin(t + seed)], 1)), .0085, 5, uv=.8, mode='rope'), col=.8); q = np.array([(k, 0, zw), (k + .03, .01, zw - .03), (k + .025, .03, zw - .11)]); X.add(WEAVE, tube(bend(spline(q, 5)), .007, 4, uv=.8, mode='rope'), col=.8)


class o_local:
    """View of an object through a local frame, for generators that only know o.add."""
    def __init__(s, o, M): s.o, s.X, s.tag = o, M, o.tag
    def add(s, mat, geo, M=None, **k): return s.o.add(mat, geo, s.X if M is None else s.X @ M, **k)


# ---------- tools ----------
def bucket(o, M, r0=.13, r1=.155, h=.25, seed=0, handle=True, tone=(.95, .82, .68)):
    r = RNG(seed); n = 13
    for k in range(n):
        a = k / n * 2 * np.pi; w = 2 * np.pi * (r0 + r1) / 2 / n; g = plank(h * r.uniform(.98, 1.02), w * .985, .016, seg=3, bev=.003, wob=.0012, seed=seed + k); X = rot('z', a) @ T((r0 + r1) / 2, 0, h / 2) @ rot('y', -np.pi / 2 + np.arctan2(r1 - r0, h)) ; wood(o, g, M @ X, np.array(tone) * r.uniform(.8, 1.05), seed=seed + k)
    o.add(WOOD, lathe([(r0 * .96, .03), (.001, .03)], 16, u=(0, .5)), M, col=(.5, .42, .35)); t = np.linspace(0, 2 * np.pi, 26)
    for z in (.25, .78): R = r0 + (r1 - r0) * z + .011; o.add(WEAVE, tube(np.stack([R * np.cos(t), R * np.sin(t), h * z + 0 * t], 1), .0075, 6, uv=.8, mode='rope', caps=False, ell=(1.5, .7)), M, col=(.7, .6, .46))
    if handle: post(o, (-r1 - .012, 0, h * 1.18), (r1 + .012, 0, h * 1.18), .012, seed + 40, tone, .004, 7, M=M); [wood(o, beam((s * r1, 0, h * .7), (s * r1, 0, h * 1.26), .035, .014, roll=0, seed=seed + 50), M, tone) for s in (-1, 1)]


def trough(o, M, L=.95, W=.34, H=.235, seed=0, tone=(.74, .66, .57)):
    """구유: a pine log hollowed with the adze. Rounded belly with the last of its bark, walls of uneven thickness, one end split and bound with straw rope. One closed solid."""
    r = RNG(seed); keep, o.solid = o.solid, f'trough{seed}'; n = 25; xs = np.concatenate([[-L / 2, -L / 2 + .010], np.linspace(-L / 2 + .035, L / 2 - .035, n - 4), [L / 2 - .010, L / 2]]); R = W / 2; al = np.arcsin(np.clip((H - R) / R, -1, .95)); a = np.unique(np.concatenate([np.linspace(-al, np.pi + al, 22), [.62, .66, .70]])); m = len(a)      # from the right lip under the belly to the left lip
    f = 1 + .045 * noise(np.stack([np.repeat(xs, m) * 1.2, np.tile(np.cos(a), n) * .8, np.tile(np.sin(a), n) * .8 + seed], 1), 1.7, seed, 2).reshape(n, m); f[[0, -1]] *= .965; cut = smooth(L / 2 - .30, L / 2, xs)[:, None] * np.exp(-((a - .66) / .030) ** 2); f = f - .20 * cut; bent = .012 * np.sin(xs * 2.6 + seed)
    out = np.stack([np.broadcast_to(xs[:, None], (n, m)), R * f * np.cos(a) + bent[:, None], R - R * f * np.sin(a)], -1); out[..., 2] = np.where(np.sin(a) > .93, np.maximum(out[..., 2], .004), out[..., 2]); lip = np.maximum(out[:, 0, 2], out[:, -1, 2]) + .006 * noise(np.stack([xs * 9, 0 * xs, 0 * xs], 1), 1, seed + 2); out[:, 0, 2] = lip; out[:, -1, 2] = lip - .008
    k = 15; q = np.linspace(-1, 1, k); th = .034 + .014 * noise(np.stack([xs * 4, 0 * xs, 0 * xs + 3], 1), 1, seed, 2); dx = smooth(0, .085, xs + L / 2 - .055) * smooth(0, .13, L / 2 - .050 - xs); prof = np.sign(q) * np.abs(q) ** .80; dep = (1 - np.abs(q) ** 3.2); y0, y1 = out[:, 0, 1] - th, out[:, -1, 1] + th * 1.25; Y = (y0 + y1)[:, None] / 2 - (y0 - y1)[:, None] / 2 * prof; Z = lip[:, None] - .004 - (H - .058) * dep * dx[:, None]; adz = .0075 * (np.abs(((xs[:, None] * 15 + .6 * np.sin(q * 3 + xs[:, None] * 7)) % 1) - .5) * 2 - .5) * dep * dx[:, None]; Z = Z + adz
    top = np.concatenate([out[:, :1], np.stack([np.broadcast_to(xs[:, None], (n, k)), Y, Z], -1), out[:, -1:]], 1); tn = np.array(tone)
    bk = CELL['weave']['bark']; per = np.concatenate([[0], np.cumsum(np.diff(a) * R)]); bare = smooth(.05, .35, noise(out.reshape(-1, 3), 4.5, seed + 5, 2)).reshape(n, m); U = np.stack([np.broadcast_to((bk[0] + (bk[2] - bk[0]) * (.05 + .9 * (xs / L + .5)))[:, None], (n, m)), np.broadcast_to(bk[1] + .005 + (bk[3] - bk[1] - .01) * (1 - np.abs((per / .20) % 2 - 1)), (n, m))], -1)
    damp = .45 + .55 * smooth(.0, .16, out[..., 2]); C = (np.array([.80, .74, .68]) * (1 - bare[..., None]) + np.array([1., .92, .80]) * bare[..., None]) * .80 * damp[..., None] * (1 - .6 * cut[..., None]); o.add(WEAVE, sheet(out, U), M, col=np.clip(C.reshape(-1, 3), 0, 1))
    wet = smooth(.02, .13, lip[:, None] - top[..., 2]); C = tn * (1 - .62 * wet[..., None]) * (1 + .10 * noise(top.reshape(-1, 3), 14, seed + 6).reshape(n, k + 2)[..., None]); w_ = np.concatenate([[0], np.cumsum(np.hypot(np.diff(top[n // 2, :, 1]), np.diff(top[n // 2, :, 2])))]); o.add(SMOKED, sheet(top, np.stack([np.broadcast_to(w_ / 1.2 + .3, (n, k + 2)), np.broadcast_to(xs[:, None] / 1.5, (n, k + 2))], -1), True), M, col=np.clip(C.reshape(-1, 3), 0, 1))
    for i in (0, n - 1):
        P = np.concatenate([out[i], top[i, 1:-1][::-1]]); c = np.array([[xs[i], bent[i], R * .92]]); V = np.concatenate([P, c]); j = np.arange(len(P)); fc = np.stack([j, (j + 1) % len(P), np.full(len(P), len(P))], 1); u0, v0, u1, v1 = CELL['weave'][f'end{1 + (i > 0)}']; Q = np.stack([(V[:, 1] - bent[i]) / W * .88 + .5, (V[:, 2] - R) / W * .88 + .5], 1); o.add(WEAVE, (V, fc[:, ::-1] if i else fc, np.stack([u0 + (u1 - u0) * Q[:, 0], v0 + (v1 - v0) * Q[:, 1]], 1)), M, col=np.array([.66, .58, .50]) * (.6 + .4 * smooth(0, .12, V[:, 2]))[:, None])
    o.solid = keep
    for x, sl in ((L / 2 - .085, .3), (L / 2 - .108, -.2), (L / 2 - .070, .9)): i = int(np.argmin(np.abs(xs - x))); P = np.concatenate([out[i], top[i, 1:-1][::-1][[0, 3, 7, 11, 14]] + (0, 0, .012), out[i][:1]]) - (xs[i], bent[i], R); P = P * (1, 1.05, 1.05) + (x, bent[i], R); P[:, 0] += .012 * np.sin(np.linspace(0, 6.28, len(P)) + sl); P[len(out[i]):-1, 2] = np.maximum(P[len(out[i]):-1, 2], lip[i] + .006); o.add(WEAVE, tube(P, .0085, 5, uv=.8, mode='rope', caps=False), M, col=.72)
    X = o_local(o, M); g, h_ = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(-1, 1, 5), indexing='ij'); V = np.stack([g * L * .33 - .04, h_ * W * .27 + .004, .122 + .034 * (1 - g ** 2) * (1 - .5 * h_ ** 2) + .012 * noise(np.stack([g * 5, h_ * 3, 0 * g], -1).reshape(-1, 3), 1, seed).reshape(g.shape)], -1); g = sheet(V, V[..., [1, 0]] / 1.2); X.add(STRAWM, g if normals(*g[:2])[22, 2] > 0 else (g[0], g[1][:, ::-1], g[2]), col=(.62, .55, .40)); m = 16; P = V.reshape(-1, 3)[r.integers(0, 45, m)] + (0, 0, .004); b = r.uniform(0, 6.28, m); d = np.stack([np.cos(b), .5 * np.sin(b), r.uniform(.0, .35, m)], 1); cards(X, P - norm(d) * .05, d, np.stack([-np.sin(b), np.cos(b), 0 * b], 1), np.tile([0, 0, 1.], (m, 1)), .08, r.uniform(.11, .17, m), seed, kind='tuft', curl=np.tile([0, 0, -.025], (m, 1)), mat=FRINGE, col=np.array([.92, .84, .60]) * r.uniform(.55, .95, (m, 1)))       # a little chopped straw left


def axe(o, M, seed=0):
    P = spline([(0, 0, 0), (.0, .015, .2), (0, -.008, .42), (0, .012, .62)], 10); wood(o, tube(P, .015, 8, ell=(.75, 1.25), lump=.05), M, (.95, .82, .66)); s = np.array([(-.030, -.016), (.055, -.016), (.17, -.0015), (.17, .0015), (.055, .016), (-.030, .016)]); V = []
    for z, k in ((-.038, 1.), (.035, 1.)): V += [(x, y, z * (1 + .55 * max(0, x) / .17) - .015) for x, y in s]
    V = np.array(V) @ np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]]); i = np.arange(6); F = np.stack([i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6], 1); caps = np.array([[0, 1, 4, 5], [1, 2, 3, 4]]); V4 = np.concatenate([V[f] for f in np.concatenate([F, caps[:, ::-1], caps + 6])]); iron(o, (V4, np.arange(len(V4)).reshape(-1, 4), V4[:, 1:] * 2), M @ T(0, 0, .57), col=(1, .95, .9))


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
        s = min(s, .46) if kinds[k % len(kinds)] in ('litter2', 'litter3') else s; a = r.uniform(0, 6.28); s = s / 2; asp = r.uniform(.6, 1.); px = x + s * (X * np.cos(a) - Y * asp * np.sin(a)); py = y + s * (X * np.sin(a) + Y * asp * np.cos(a)); z = np.array([[ground(px[i, j], py[i, j]) for j in range(n)] for i in range(n)]) + .008 + h * np.clip(1 - q ** 2, 0, 1) + (.012 + .25 * h) * np.clip(noise(np.stack([px, py, 0 * px], -1).reshape(-1, 3), 9, seed + k).reshape(n, n), -.4, 1); c = CELL['foliage'][kinds[k % len(kinds)]]; P = np.stack([px, -py, z], -1); U = np.stack([c[0] + (X * .5 + .5) * (c[2] - c[0]), c[1] + (Y * .5 + .5) * (c[3] - c[1])], -1)
        dx, dy = np.gradient(z, axis=0) / (s * .4), np.gradient(z, axis=1) / (s * asp * .4); N = norm(np.stack([-(dx * np.cos(a) - dy * np.sin(a)), (dx * np.sin(a) + dy * np.cos(a)), 0 * z + 1], -1)); o.add('RB_foliage_straw', sheet(P, U, True), data=(0., r.uniform(.6, 1)), N=N.reshape(-1, 3), lum=r.uniform(.42, .62))
    o.M = keep


def leaves(o, G, pts, seed, size=(.05, .09), z=None):
    """Curled single leaves; z(x, y) overrides the ground height."""
    r = RNG(seed); keep = o.M; o.M = np.eye(4); n = len(pts); g = np.linspace(-1, 1, 3); X, Y = np.meshgrid(g, g, indexing='ij'); V, F, U, H = [], [], [], []
    for k, (x, y) in enumerate(pts):
        s = r.uniform(*size) / 2; c = CELL['foliage'][f'leaf{r.integers(8)}']; cu, cv = r.uniform(.05, .5), r.uniform(-.15, .35); P = np.stack([X, Y, cu * X ** 2 + cv * Y ** 2 + .1 * X * Y], -1).reshape(-1, 3) * s; M = rot('z', r.uniform(0, 6.28)) @ rot('x', r.normal(0, .3)) @ rot('y', r.normal(0, .3)); P = xform(M, P); h = (G if z is None else z)(x, y); h = -3.13 if h is None else h
        P[:, 2] -= P[:, 2].min() - .002; V.append(P + (x, -y, h)); F.append(grid_faces(3, 3) + 9 * k); U.append(np.stack([c[0] + (X * .5 + .5) * (c[2] - c[0]), c[1] + (Y * .5 + .5) * (c[3] - c[1])], -1).reshape(-1, 2)); H += [r.uniform(.45, 1)] * 9
    o.add('RB_foliage_straw', (np.concatenate(V), np.concatenate(F), np.concatenate(U)), data=(.03, np.array(H)), N=np.tile([0, 0, 1.], (9 * n, 1)), lum=np.repeat(r.uniform(.40, .75, n), 9)); o.M = keep


def pegs(o, line, xs, seed):
    """Split-bamboo pegs pushed over the line."""
    r = RNG(seed)
    for x in xs: X = T(*line.at(np.array(x))) @ rot('z', np.arctan2(line.d[1], line.d[0])) @ rot('x', r.normal(0, .15)); [wood(o, plank(.075, .011, .006, seg=1, bev=.0015, wob=0, seed=int(abs(x) * 99)), X @ T(0, s * .013, -.012) @ rot('y', np.pi / 2) @ rot('x', s * .10), (.88, .76, .54)) for s in (-1, 1)]



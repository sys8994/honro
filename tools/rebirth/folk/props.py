"""What people carry and wear on their feet and heads.  All return pieces."""
from trim import *
from head import sweep, tube, outward

STRAW, WOOD, BARK, LEATHER, IRON, ROPE = (.36, .245, .115), (.19, .105, .052), (.105, .068, .042), (.085, .048, .028), (.13, .13, .135), (.27, .19, .10)


def rope(name, line, r, dye, W, part='gear', stuff='straw', n=6, flat=1., step=.02, up=(0, 0, 1), cap=True, twist=0.):
    line = resample(np.asarray(line, float), step); r = np.interp(np.linspace(0, 1, len(line)), np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r)); P, uv, T = sweep(line, r, n, flat, up, twist, us=1.); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; uv = np.c_[uv[:, 0] * 2 * np.pi * r.mean(), np.repeat(L, n + 1)]
    if cap:                                            # closed ends
        for k, o in ((0, 0), (len(line) - 1, (len(line) - 1) * (n + 1))): c = len(P); P = np.r_[P, line[k:k + 1]]; uv = np.r_[uv, [[0, uv[o, 1]]]]; ring = np.arange(n + 1) + o; t = np.stack([np.full(n, c), ring[:-1], ring[1:]], 1); d = line[k] - line[1 if k == 0 else -2]; nn = np.cross(P[t[0, 1]] - P[t[0, 0]], P[t[0, 2]] - P[t[0, 0]]); T = np.r_[T, t if nn @ d > 0 else t[:, ::-1]]
    return piece(name, P, T, uv, W if np.ndim(W) == 2 else (W(P) if callable(W) else np.tile(W, (len(P), 1))), dye, part, stuff)


def billet(name, a, b, r, W, rng, n=9):
    """a length of firewood, bark round it and a pale sawn end"""
    a, b = np.asarray(a, float), np.asarray(b, float); d = unit(b - a); u = unit(np.cross(d, [.2, .3, .9])); w = np.cross(d, u); th = np.arange(n) * 2 * np.pi / n; f = r * (1 + rng.uniform(-.10, .10, n)); G = np.stack([a + (b - a) * t + np.cos(th)[:, None] * u * f[:, None] * s + np.sin(th)[:, None] * w * f[:, None] * s for t, s in ((0, .97), (.02, 1), (.5, rng.uniform(.95, 1.05)), (.98, 1), (1, .95))]); p = tube_piece(name, G, W, BARK, 'gear', 'wood'); out = [p]; out[0].uv = out[0].uv[:, ::-1]
    for c, ring, s in ((a, G[0], -1), (b, G[-1], 1)): P = np.r_[ring, [c]]; t = np.stack([np.arange(n), np.roll(np.arange(n), -1), np.full(n, n)], 1); nn = np.cross(P[t[0, 1]] - P[t[0, 0]], P[t[0, 2]] - P[t[0, 0]]); t = t if nn @ d * s > 0 else t[:, ::-1]; out.append(piece(name + 'end', P, t, np.r_[np.c_[np.cos(th), np.sin(th)] * r, [[0, 0]]], np.tile(W, (n + 1, 1)), (.40, .27, .15), 'gear', 'wood', marks=(rings,)))
    return out


def rings(p, loc, pos, tone, tint): r = np.linalg.norm(loc, axis=1); return tone * (.88 + .12 * np.cos(r * 1500)), tint


def frame_pack(W, k, back, rng, load=9, low=.78, high=1.42, wide=.17, lw=.44):
    """지게 with firewood.  back(x, y): how far behind the coat reaches"""
    out = []; z0 = min(back(0, y) for y in (1.05, 1.15, 1.25)) - .018; pole = lambda s: [[s * wide * 1.15 * k, low * k, z0 - .05], [s * wide * .86 * k, 1.05 * k, z0 - .012], [s * wide * .55 * k, high * k, z0 - .006]]
    for s in (1, -1): out.append(rope('jige', pole(s), [.017, .0165, .012], WOOD, W, stuff='wood', n=7, step=.12)); out.append(rope('jigearm', [np.array([s * wide * .98 * k, .925 * k, z0 - .028]), np.array([s * wide * .93 * k, .955 * k, z0 - .15]), np.array([s * wide * .90 * k, 1.03 * k, z0 - .25])], [.014, .013, .009], WOOD, W, stuff='wood', n=6, step=.1))
    at = lambda y: np.interp(y, [low, 1.05, high], [wide * 1.15, wide * .86, wide * .55]) * k
    for y in (.90, 1.10, 1.30): out.append(rope('jigebar', [[-at(y) - .02, y * k, z0 - .01], [at(y) + .02, y * k, z0 - .01]], .0115, WOOD, W, stuff='wood', n=6, step=.2))
    P = []; y = .985 * k; rows = [(4, .046), (3, .050), (3, .043), (2, .046), (1, .04)]; h = y
    for i, (n, r) in enumerate(rows):
        for j in range(n): R = r * rng.uniform(.86, 1.08) * k; z = z0 - .055 - (j + .28 * (i % 2)) * .073 * k; l = lw * rng.uniform(.88, 1.06) * k / 2 * 1.; o = rng.uniform(-.03, .03); q = rng.uniform(-.012, .012, 4); out += billet('log', [-l + o, h + q[0], z + q[1]], [l + o, h + q[2], z + q[3]], R, W, rng)
        h += r * 1.66 * k
    for x in (-.10, .11): out.append(rope('lash', [[x * k, y - .03, z0 - .01], [x * k, y - .055 * k, z0 - .16 * k], [x * k, y + .0 * k, z0 - .325 * k], [x * k, y + .19 * k, z0 - .27 * k], [x * k, h + .005, z0 - .10 * k], [x * k, h - .07 * k, z0 - .02]], .006, ROPE, W, n=5, step=.05))
    return out


def straps(rays, W, k, dye=ROPE, low=.985, wide=.012, x=(.082, .150), front=None):
    """멜빵: up the chest from the side of the waist, over the shoulder and down to the load"""
    out = []
    for s in (1, -1):
        y = np.linspace(low, 1.30, 16) * k; X = s * k * np.interp(y / k, [low, 1.10, 1.22, 1.30], [x[1], (x[0] + x[1]) / 2, x[0] + .008, x[0]]); o = np.c_[X, y, np.full(16, .6)]; t, h = rays.cast(o, np.tile([0, 0, -1.], (16, 1)), 0, .8); f = np.c_[X, y, .6 - t + .005][h >= 0]
        z = np.linspace(.05, -.13, 9) * k; o = np.c_[np.full(9, s * x[0] * k), np.full(9, 1.7 * k), z]; t, h = rays.cast(o, np.tile([0, -1., 0], (9, 1)), 0, .8); g = np.c_[o[:, 0], 1.7 * k - t + .005, z][h >= 0]; g = g[g[:, 1] > 1.20 * k]; P = resample(np.r_[f, g], .01); P = gauss(P, 2.6); P = resample(P, .025); out.append(rope('strap', P, wide, dye, W, n=6, flat=.40, step=.03, up=(0, 0, 1)))
    return out


def satgat(W, c, r=.235, h=.125, seed=0, dye=STRAW, k=1.):
    """삿갓: a cone of split bamboo and reed, its rim a little uneven"""
    n = 28; a = np.arange(n) * 2 * np.pi / n; rng = np.random.default_rng(seed); w = 1 + .012 * np.sin(3 * a + 1) + .012 * np.sin(5 * a); t = np.array([1, .97, .70, .40, .16, .001]); y = np.array([0, .010, .042, .080, .110, .125]) / .125 * h; up = np.stack([np.stack([np.cos(a) * r * s * w, np.full(n, yy) + .006 * np.sin(2 * a + 1) * s, np.sin(a) * r * s * w], 1) for s, yy in zip(t, y)]); lo = np.stack([np.stack([np.cos(a) * r * s * w, np.full(n, yy - .007) + .006 * np.sin(2 * a + 1) * s, np.sin(a) * r * s * w], 1) for s, yy in zip(t[[0, 2, 4]], y[[0, 2, 4]])]); R = axis_rot([1, 0, 0], np.deg2rad(5)); f = lambda G: (G * k) @ R.T + c; radial = lambda p, loc, pos, tone, tint: (tone * (1 + .10 * np.sin(np.arctan2(pos[:, 2] - c[2], pos[:, 0] - c[0]) * 110) + .07 * np.sin(np.linalg.norm(pos - c, axis=1) * 520)), tint)
    A = tube_piece('satgat', f(up), W, dye, 'gear', 'straw', marks=(radial,)); B = tube_piece('satgatin', f(lo), W, np.asarray(dye) * .55, 'gear', 'straw'); B.tri = B.tri[:, ::-1]; B.N = -B.N; return [A, B]


# ---------------------------------------------------------------- feet
def foot(fit, s):
    """slices of one foot from heel to toe in the bind pose: z, centre, half width, height"""
    b = fit.b; v = b.v[:BODY_N][b.W[:BODY_N, fit.rig.idx['boot' + s]] > .5]; v = v[v[:, 1] < .10]; a = v[:, 2].min(), v[:, 2].max(); z = np.linspace(a[0] + .008, a[1] - .008, 9); Q = [v[np.abs(v[:, 2] - q) < .012] for q in z]; return z, np.array([(q[:, 0].max() + q[:, 0].min()) / 2 for q in Q]), np.array([(q[:, 0].max() - q[:, 0].min()) / 2 for q in Q]), np.array([np.percentile(q[:, 1], 97) for q in Q]), a


def shoes(fit, kind='straw', sock=(.60, .57, .49), dye=None, only=None):
    """버선 and 짚신, 갖신 or 목화"""
    out = []; ix = fit.rig.idx
    for s in 'LR':
        W = np.zeros(len(ix)); W[ix['boot' + s]] = 1; z, x, w, h, (z0, z1) = foot(fit, s); u = np.linspace(0, 1, 9); Z = np.interp(u, [0, 1], [z0 + .002, z1 + .006]); X = gauss(np.interp(Z, z, x), 1.2); wide = np.interp(u, [0, .06, .2, .45, .70, .86, .95, 1], [.022, .029, .033, .034, .043, .038, .025, .009]) * np.clip(w.max() / .043, .5, 1.05); n = 12; a = np.arange(n) * 2 * np.pi / n; kk = np.clip(w.max() / .043, .5, 1.05)
        def loft(grow, top, base, name, dy, part, stuff, rows=None, pinch=0.):
            G = []
            for i in range(len(u)):
                t = np.interp(u[i], [0, .12, .30, .50, .72, .90, 1], top) * kk; c, q = np.cos(a), np.sin(a); y = np.where(q > 0, base + (t - base) * np.abs(q) ** .85, base - (base - .002) * np.minimum(1, np.abs(q) * 3)); G.append(np.stack([X[i] + np.sign(c) * np.abs(c) ** .75 * (wide[i] + grow), y + pinch * np.maximum(0, 1 - np.abs(c) * 2.4) * (q > 0) * smooth(u[i], .45, .9), np.full(n, Z[i] + (u[i] - .5) * 2 * grow)], 1))
            G = np.stack(G); G[0, :, 2] += .006 * (1 - np.abs(np.cos(a))); cap0, cap1 = G[:1].mean(1, keepdims=True), G[-1:].mean(1, keepdims=True); G = np.concatenate([np.broadcast_to(cap0, (1, n, 3)), G, np.broadcast_to(cap1 + [0, .004, .003], (1, n, 3))]); return tube_piece(name, G, W, dy, part, stuff)
        full = [.095, .115, .118, .088, .058, .046, .044]
        if kind == 'black':
            p = loft(.004, [.115, .135, .135, .092, .060, .048, .040], .022, 'shoe' + s, dye or (.022, .021, .022), 'gear', 'leather'); out.append(p); out.append(loft(.007, [.016] * 7, .010, 'sole' + s, (.30, .27, .22), 'gear', 'leather'))
        elif kind == 'white':
            out.append(loft(.001, full, .020, 'sock' + s, sock, 'white', 'cloth', pinch=.004)); out.append(loft(.006, [.045, .043, .034, .032, .038, .046, .050], .018, 'shoe' + s, dye or (.42, .40, .36), 'gear', 'leather'))
        else:
            out.append(loft(0, full, .020, 'sock' + s, sock, 'white', 'cloth', pinch=.004)) if only is None or s in only else None
            if only is None or s in only:
                out.append(loft(.0065, [.020, .017, .015, .014, .015, .020, .024], .012, 'sole' + s, dye or STRAW, 'gear', 'straw')); P = out[-1]
                # 총: the cords over the toes and the heel loop
                f = lambda uu, side, y: np.array([np.interp(uu, u, X) + side * (np.interp(uu, u, wide) + .003), y * kk, np.interp(uu, u, Z)]); T = lambda uu, y: np.array([np.interp(uu, u, X), y * kk, np.interp(uu, u, Z)]); top = lambda uu: np.interp(uu, [0, .12, .30, .50, .72, .90, 1], full) + .003
                for uu in (.60, .70, .80, .89): q = [f(uu, -1, .016), f(uu + .01, -.78, top(uu) * .72), T(uu + .015, top(uu) + .003), f(uu + .01, .78, top(uu) * .72), f(uu, 1, .016)]; out.append(rope('cord' + s, q, .0042 * kk, dye or STRAW, W, n=5, step=.022))
                q = [f(.60, 1, .040), f(.40, 1.04, .038), f(.16, 1.05, .044), T(-.0, .052) + [0, 0, -.007], f(.16, -1.05, .044), f(.40, -1.04, .038), f(.60, -1, .040)]; out.append(rope('heel' + s, q, .0042 * kk, dye or STRAW, W, n=5, step=.03)); out += [rope('tie' + s, [f(uu, sd, .014), f(uu, sd * 1.05, .042)], .0036 * kk, dye or STRAW, W, n=4, step=.03) for uu in (.12, .38) for sd in (1, -1)]
    return out

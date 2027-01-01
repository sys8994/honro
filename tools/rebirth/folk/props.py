"""What people carry and wear on their feet and heads.  All return pieces."""
from trim import *
from drape import *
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


# ---------------------------------------------------------------- hats
def felt(W, c, k, brim=.185, crown=.098, high=.105, dye=(.030, .029, .031), curl=.012, band=None, sharp=.35, stuff='cloth'):
    """전립 (round crown) or 갓 (straight crown, sharp near 1) over the topknot"""
    n = 28; a = np.arange(n) * 2 * np.pi / n; ring = lambda r, y, up=0.: np.stack([np.cos(a) * r, np.full(n, y) + up * np.cos(2 * a), np.sin(a) * r * 1.08], 1)
    rows = [ring(crown * .96, .001), ring(brim, -.006, curl), ring(brim + .003, -.002, curl), ring(brim, .003, curl), ring(crown + .012, .006), ring(crown, .016)]
    for t in np.linspace(.25, 1, 5): rows.append(ring(crown * (np.cos(t * np.pi / 2) ** (1 - sharp * .85) if t < 1 else .02) if sharp < .8 else crown * (1 - .14 * t if t < 1 else .02), .016 + (high - .016) * (np.sin(t * np.pi / 2) if sharp < .8 else min(1, t * 1.25))))
    out = [tube_piece('hat', np.asarray(c) + np.stack(rows) * k, W, dye, 'gear', stuff)]
    if band is not None: out.append(tube_piece('hatband', np.asarray(c) + np.stack([ring(crown + .002, .012), ring(crown + .006, .016), ring(crown + .005, .030), ring(crown, .034)]) * k, W, band, 'band', 'cloth'))
    return out


def chinstrap(h, W, dye, low=-.112):
    """갓끈: from the brim past the ears to a knot under the chin"""
    k = h.k; e = h.eye[1]; z = h.c[2]; out = []
    for s in (1, -1): out.append(rope('strap', np.array([[s * .078 * k, e + .045 * k, z + .010], [s * .077 * k, e - .025 * k, z + .022 * k], [s * .056 * k, e - .085 * k, z + .050 * k], [s * .012 * k, e + low * k, h.v[:, 2].max() - .038 * k]]), .0028 * k, dye, W, 'band', 'cloth', n=4, step=.03))
    return out


# ---------------------------------------------------------------- things worn over the coat
def grid_piece(name, G, W, dye, part='over', stuff='cloth', back=.004):
    """a sheet given as rows x columns of places, with a little thickness at its edge"""
    r, m = G.shape[:2]; I = np.arange(r * m).reshape(r, m); a, b, c, d = I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]; T = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]); P = G.reshape(-1, 3); N = vertex_normals(P, T)
    if (N * (P - [0, 0, P[:, 2].mean() - .25])).sum() < 0: T = T[:, ::-1]
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2).mean(0))]; v = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]; return piece(name, P, T, np.stack(np.meshgrid(u, v), -1).reshape(-1, 2), W(P) if callable(W) else np.tile(W, (len(P), 1)), dye, part, stuff)


def wrap(rays, near, top, low, span, name, dye, n=30, rows=16, gap=.007, soft=1.6, part='over', stuff='cloth', flare=.010, wave=.006, z0=.0, open_=0.):
    """cloth drawn round the body between two heights (functions of the angle; 0 = front, +90 = her left): apron, 가사, wrap skirt"""
    a = np.deg2rad(np.linspace(*span, n)); D = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); t = np.linspace(0, 1, rows); hi, lo = (f(np.rad2deg(a)) if callable(f) else np.full(n, f) for f in (top, low)); G = np.zeros((rows, n, 3)); R = np.zeros((rows, n))
    for i, u in enumerate(t):
        o = np.stack([0 * a, hi + (lo - hi) * u, np.full(n, z0)], 1); tt, h = rays.cast(o + D * .6, -D, 0, .6); r = np.where(h >= 0, .6 - tt, np.nan); k = np.isnan(r); r[k] = np.interp(np.nonzero(k)[0], np.nonzero(~k)[0], r[~k]) if (~k).any() else .12; R[i] = r
    from scipy.ndimage import gaussian_filter, maximum_filter; R = gaussian_filter(maximum_filter(R, (3, 3)), (soft, soft), mode='nearest')
    for i in range(1, rows): R[i] = np.maximum(R[i], R[i - 1] - .010)                 # hangs, does not cling below what holds it out
    for i, u in enumerate(t): y = hi + (lo - hi) * u; r = R[i] + gap + flare * u + wave * u * np.sin(a * 9 + 1) * (.6 + .4 * np.sin(a * 4)); G[i] = np.stack([D[:, 0] * r, y, D[:, 2] * r + z0], 1)
    return grid_piece(name, G, near, dye, part, stuff)


def shawl(self, dye, low=.215, dark=.8, front=.012):
    """어깨에 두른 천: over both shoulders, tied on the chest"""
    k = self.k; name = self.names[-1]; b_ = self.flesh(); b_.tri = b_.tri[self.b.W[:, self.ix['head']][b_.tri].max(1) < .35]; rays = rays_of(self.solid([name]) + [b_]); near = self.near([name]); head = self.ix['head']; move = (self.M[head] @ np.r_[self.rig.rest[head], 1])[:3] - self.rig.rest[head]; stoop = move[2] > .10; lean = move[2] * .8 if stoop else 0; y0 = self.fit.ny + (move[1] if stoop else 0) - .004 * k; prof = [(y, t) for y, t in zip(np.linspace(0, -low * k, 15), np.interp(np.linspace(0, 8, 15), range(9), [.004, .010, .012, .012, .012, .013, .014, .015, .012]))]; prof = [(.012 * k, -.004)] + prof
    G, a = hug(rays, [0, y0, -.005 + lean], [0, 1, 0], [0, 0, 1], prof, n=64, reach=.40, gap=.007, soft=1.6, wob=.16, conv=.35, seed=5); G = np.stack([gauss(G[..., q].T, .01).T for q in range(3)], -1)
    dip = np.exp(-(((a + np.pi) % (2 * np.pi) - np.pi) / .5) ** 2); G[..., 1] -= (np.linspace(.0, 1, len(G))[:, None] * .055 + front) * dip * k; r2 = [tube_piece('shawl', G, near, dye, 'over', 'cloth')]; rr = rays_of(r2 + self.solid([name], False)); y = y0 - .115 * k; t, h = rr.cast(np.array([[0, y, .6]]), np.array([[0, 0, -1.]]), 0, 1); z = .6 - t[0]; w0 = near(np.array([[0, y, z]]))[0]
    r2.append(lump('knot', [0, y, z + .010], (.028, .024, .017), dye, w0, 'over', 'cloth', turn=.2))
    for i, (dx, L) in enumerate(((-.045, .17), (.035, .14))): r2.append(laid(rr, np.array([[0, y - .008], [dx * .6, y - L * .45 * k], [dx, y - L * k]]), [.022, .040, .046], dye, w0, 'tail', 'over', gap=.007 + .003 * i, t=.004, cols=4, twist=[0, .2 * (-1) ** i, -.1]))
    return r2


def thatch(self, dye, rows=((-.015, .30, 26), (-.085, .36, 30), (-.17, .40, 32)), r=.019, seed=6):
    """도롱이: blades of straw tied round the shoulders in courses, in the pose of the fitting"""
    k = self.k; rng = np.random.default_rng(seed); name = self.names[-1]; rays = rays_of(self.solid([name]) + [self.flesh()]); near = self.near([name]); M = self.M[self.ix['head']] @ np.r_[self.rig.rest[self.ix['head']], 1]; c = M[:3] - [0, .03 * k, .03 * k]; self.soft_arms = np.where([q[:3] in ('arm', 'for', 'han') for q in self.ix], .45, 1.); out = []
    for j, (y0, long, count) in enumerate(rows):
        for a in np.linspace(.42, 2 * np.pi - .42, count) + rng.normal(0, .05, count):
            D = np.array([np.sin(a), 0, np.cos(a)]); n = 7; L = long * k * rng.uniform(.75, 1.15); y = c[1] + y0 * k - np.linspace(0, 1, n) ** 1.2 * L; o = np.c_[np.full(n, c[0]), y, np.full(n, c[2])]; t, hit = rays.cast(o + D * .6, np.tile(-D, (n, 1)), 0, .6); q = np.where(hit >= 0, .6 - t, 0) + (.010 + .007 * (2 - j)) * k; q[0] = min(q[0], .13 * k)
            for i in range(1, n): q[i] = max(q[i], q[i - 1] + .06 * (y[i - 1] - y[i]))
            line = o + D * np.minimum(q, .34 * k)[:, None] + np.array([D[2], 0, -D[0]]) * (np.linspace(0, 1, n) * rng.normal(0, .035) * k)[:, None]; b = sweep(line, r * k * np.array([.6, 1, 1.05, 1, .85, .55, .05]) * rng.uniform(.8, 1.2), 4, flat=.30, up=D, us=.4)
            w = near(line[1:2])[0] * self.soft_arms; w = w + self.on('core') * (1 - w.sum())          # a blade is stiff: it follows the place it is tied to
            out.append(piece('straw', b[0], b[2], b[1], np.tile(w, (len(b[0]), 1)), np.asarray(dye) * rng.uniform(.62, 1.15), 'over', 'straw'))
    return out


def apron(self, dye, top, low, half=62, tie=None, stuff='hemp', part='over', over=None):
    """행주치마 / 앞치마, its string round the waist"""
    names = over or self.names; rays = rays_of(self.solid(names, False)); base = [n for n in names if n in ('chima', 'baji')] or names; near = self.near([names[-1] if 'chima' not in names else 'chima'], arms=False); k = self.k
    out = [wrap(rays, near, top * k, low * k, (-half, half), 'apron', dye, n=24, rows=22, gap=.012, part=part, stuff=stuff)]; c = [0, top * k, 0]; r = rays_of(self.solid(names, False) + out); G, _ = hug(r, c, [0, 1, 0], [0, 0, 1], [(-.013, -.002), (-.011, .004), (0, .006), (.011, .004), (.013, -.002)], n=36, reach=.35, soft=1.6, wob=.1, seed=2); out.append(tube_piece('string', G, near, tie if tie is not None else np.asarray(dye) * .8, part, stuff)); return out


def kasa(self, dye):
    """가사: wound under the right arm, thrown over the left shoulder, a ring on the chest"""
    k = self.k; name = self.names[-1]; body = self.solid([name], False); near = self.near([name], arms=False); r = rays_of(body); top = lambda a: k * (1.10 + .10 * np.sin(np.deg2rad(a))); low = lambda a: k * (.40 + .05 * np.sin(np.deg2rad(a * 2 + 40)))
    G = wrap(r, near, top, low, (-178, 178), 'kasa', dye, n=46, rows=18, flare=.022, wave=.010, soft=1.8); out = [G]; full = rays_of(self.solid([name]) + [self.flesh()] + out); near2 = self.near([name])
    y = np.linspace(1.05, 1.27, 14) * k; X = np.interp(y / k, [1.05, 1.27], [-.055, .118]) * k; f, _ = full.cast(np.c_[X, y, np.full(14, .6)], np.tile([0, 0, -1.], (14, 1)), 0, .9); F = np.c_[X, y, .6 - f + .008]; z = np.linspace(.07, -.09, 8) * k; t, h = full.cast(np.c_[np.full(8, .128 * k), np.full(8, 1.7 * k), z], np.tile([0, -1., 0], (8, 1)), 0, .9); T = np.c_[np.full(8, .128 * k), 1.7 * k - t + .008, z]; y = np.linspace(1.27, 1.03, 14) * k; X = np.interp(y / k, [1.03, 1.27], [.02, .118]) * k; b, _ = full.cast(np.c_[X, y, np.full(14, -.6)], np.tile([0, 0, 1.], (14, 1)), 0, .9); B = np.c_[X, y, -.6 + b - .008]
    q = resample(gauss(np.concatenate([F, T, B]), 1.6), .018); q = q[~np.isnan(q).any(1)]; tx = unit(np.gradient(q, axis=0)); nr = unit(q - np.array([.03 * k, 1.16 * k, 0]) * [1, 1, 1]); nr = unit(nr - tx * (nr * tx).sum(1, keepdims=True)); rr = np.cross(tx, nr); u = np.linspace(-.5, .5, 9); wide = .150 * k; rows = []
    for s in u:
        p = q + rr * (s * wide); d = nr; t, h = full.cast(p + d * .15, -d, 0, .30); lift = np.where(h >= 0, .15 - t, -.02); rows.append(p + d * (np.clip(gauss(lift[:, None], 1.5)[:, 0], -.05, .06) + .010 + .003 * np.sin(s * 26))[:, None])
    out.append(grid_piece('kasastrap', np.stack(rows, 1), near2, dye, 'over', 'cloth')); P = out[-1].P.reshape(len(q), 9, 3); N = unit(out[-1].N.reshape(len(q), 9, 3)); 
    if (N[6, 4] @ [0, 0, 1]) < 0: N = -N
    c = P[8, 4] + N[8, 4] * .006; e = unit(np.cross(N[8, 4], [0, 1., 0])); g = np.cross(N[8, 4], e); th = np.linspace(0, 2 * np.pi, 15); out.append(rope('ring', np.stack([c + (np.cos(x) * e + np.sin(x) * g) * .024 * k for x in th]), .0048 * k, (.30, .22, .10), near2(c[None])[0], 'gear', 'wood', n=6, step=.010, cap=False)); return out


def bundle(self, dye, cord=ROPE):
    """괴나리봇짐: a cloth roll across the back, its strings over the shoulders"""
    k = self.k; name = self.names[-1]; W = self.on('chest' if 'chest' in self.ix else 'core'); r = rays_of(self.solid([name])); y = 1.13 * k; t, h = r.cast(np.array([[0, y, -.6]]), np.array([[0, 0, 1.]]), 0, .9); z = -.6 + t[0] - .046 * k; n = 14; a = np.arange(n) * 2 * np.pi / n; xs = np.array([-.205, -.198, -.17, -.11, -.05, 0, .05, .11, .17, .198, .205]) * k; rr = np.array([.004, .040, .066, .080, .076, .082, .076, .080, .066, .040, .004]) * k; f = 1 + .05 * np.sin(3 * a + 1)
    G = np.stack([np.stack([np.full(n, x), y + np.sin(a) * q * f + .010 * np.sin(x * 14), z + np.cos(a) * q * f * .58], 1) for x, q in zip(xs, rr)]); out = [tube_piece('bundle', G, W, dye, 'gear', 'cloth')]
    for x in (-.075, .075): out.append(rope('lash', [[x * k, y + np.sin(b) * .083 * k, z + np.cos(b) * .051 * k] for b in np.linspace(0, 2 * np.pi, 13)], .005 * k, cord, W, n=5, step=.03, cap=False))
    return out + straps(r, self.near([name]), k, dye=np.asarray(dye) * .8, wide=.016)


def legacy(self, *joints, dye=None, stuff='wood', part='gear', name='tool', move=(0, 0, 0)):
    """pieces hung on bones of their own (tools, swords, cords) kept from the first model of this person; FOLK_OLD: folder of those models"""
    from rig import accessor
    from base import read_glb
    import os
    j, d = read_glb(os.path.join(os.environ['FOLK_OLD'], self.kind + '.glb')); p = j['meshes'][0]['primitives'][0]; A = p['attributes']; g = lambda q: np.asarray(accessor(j, d, A[q]), float); P, U, C, J, W = (g(q) for q in ('POSITION', 'TEXCOORD_0', 'COLOR_0', 'JOINTS_0', 'WEIGHTS_0')); T = np.asarray(accessor(j, d, p['indices'])).reshape(-1, 3).astype(int); W = W / W.sum(1, keepdims=True); F = np.zeros((len(P), len(self.ix)))
    for c in range(4): np.add.at(F, (np.arange(len(P)), J[:, c].astype(int)), W[:, c])
    on = F[:, [self.ix[q] for q in joints if q in self.ix]].sum(1) > .5; k = on[T].all(1)
    if not k.any(): print('nothing on', joints); return []
    T = T[k]; u = np.unique(T); m = np.full(len(P), -1); m[u] = np.arange(len(u)); q = piece(name, P[u] + np.asarray(move, float), m[T], np.c_[P[u][:, 0] + P[u][:, 2], P[u][:, 1]], F[u], dye if dye is not None else C[u][:, :3], part, stuff); return [self.idle(q)]

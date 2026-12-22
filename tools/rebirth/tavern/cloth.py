"""Washing on a line: garments cut flat, pegged and left to hang by a small position-based cloth solver."""
from parts import *
from kit import _h
INDIGO = 'RB_cloth_indigo'


class Line:
    """Straw line through p and q with sag; at(x) = point x metres along, n = horizontal normal (face = -1: the other side), d = direction."""
    def __init__(s, p, q, sag, face=1): p, q = np.asarray(p, float), np.asarray(q, float); s.p, s.L, s.sag = p, np.linalg.norm(q - p), sag; s.d = (q - p) / s.L; s.n = norm(np.array([[-s.d[1], s.d[0], 0]]))[0] * face
    def at(s, x): x = np.asarray(x, float); return s.p + s.d * x[..., None] - UP * (s.sag * 4 * (x / s.L) * (1 - x / s.L))[..., None]


def drape(line, x0, X, Z, mask, pegs, slack=.10, layers=2, seam=None, gap=.010, seed=0, wind=.9, steps=60, iters=22, puff=.0, drop=.012, fold=(.016, 9.), full=.07, bend=.03):
    """X, Z (nu, nv): the flat cut, metres across and down. pegs: x of the pegs on the cut; between them the cloth has slack to sag and fold.
    fold = (depth, creases per metre), full = extra width below the line; full None: X is gathered, pleats start as a wave of that depth.
    seam (nu, nv): where front and back are sewn together. Returns (layers, nu, nv, 3); layer 0 faces +n."""
    nu, nv = X.shape; n = line.n; h = 1 / 30; a, f = fold; w0 = x0 + (X if full is not None else X[:, :1]) * (1 - slack); q = np.stack([X[:, :1] * f + .5 * noise(np.stack([X * 5, Z * 3, 0 * X + seed], -1).reshape(-1, 3), 1., seed + 5, 2).reshape(nu, nv), Z * .8], -1).reshape(-1, 2); crease = a * noise(q, 1., seed + 6, 2).reshape(nu, nv) * 1.8 * np.clip(Z / .22, .1, 1) if full is not None else a * np.sin(2 * np.pi * f * (X[:, :1] + .018 * np.sin(X[:, :1] * 31 + seed) + .02 * noise(np.stack([X[:, 0] * 9, 0 * X[:, 0]], 1), 1., seed + 7)[:, None])) * (.35 + .65 * smooth(.05, .3, Z)); X = X * (1 + (full or 0) * smooth(.02, .30, Z))
    P = np.stack([line.at(w0) - UP * (Z + drop)[..., None] + n * ((.5 - k) * gap * 1.6 * (layers > 1) + crease)[..., None] for k in range(layers)])
    W = np.broadcast_to(mask, P.shape[:3]).astype(float).copy(); top = mask.argmax(1); pin = []
    for p in pegs:
        i = int(np.argmin(np.abs(X[np.arange(nu), top] - p)))
        for j in (i, min(i + 1, nu - 1)): W[:, j, top[j]] = 0; pin.append((j, top[j], line.at(x0 + p * (1 - slack) + (j - i) * abs(X[j, top[j]] - X[i, top[i]])) - UP * drop))
    C = []
    for di, dj, k in ((1, 0, 1.), (0, 1, 1.), (1, 1, .35), (1, -1, .35), (2, 0, bend), (0, 2, bend * 2)):
        a = np.s_[:nu - di, max(0, -dj):nv - max(0, dj)]; I, J = np.meshgrid(np.arange(nu), np.arange(nv), indexing='ij'); ia, ja = I[a].ravel(), J[a].ravel(); ib, jb = ia + di, ja + dj; ok = mask[ia, ja] & mask[ib, jb] & mask[(ia + ib) // 2, (ja + jb) // 2]; ia, ja, ib, jb = (q[ok] for q in (ia, ja, ib, jb)); L = np.hypot(X[ib, jb] - X[ia, ja], Z[ib, jb] - Z[ia, ja]); q = (ia if di else ja) // max(di, dj, 1) % 2
        for c in (0, 1): m = q == c; C.append((ia[m], ja[m], ib[m], jb[m], L[m], k, max(di, dj) == 2))
    V = np.zeros_like(P); blow = wind * noise(np.stack([X * 2.2, Z * 1.2, 0 * X + seed], -1).reshape(-1, 3), 1., seed + 3, 2).reshape(nu, nv) + .35 * wind; g = -UP * 9.8
    for _ in range(steps):
        Q = P.copy(); V = V * .965 + h * (g + n * (blow * np.clip(Z / .5, 0, 1.2))[None, ..., None] + (n * np.array([1, -1.])[:layers, None, None, None] * puff if puff else 0)); P = P + h * V * (W > 0)[..., None]
        for _ in range(iters):
            for ia, ja, ib, jb, L, k, soft in C:
                D = P[:, ib, jb] - P[:, ia, ja]; l = np.sqrt((D ** 2).sum(-1)) + 1e-9; e = (l - L) / l * k
                if soft: e = np.minimum(e, 0)
                wa, wb = W[:, ia, ja], W[:, ib, jb]; s = np.maximum(wa + wb, 1e-9); P[:, ia, ja] += D * (e * wa / s)[..., None]; P[:, ib, jb] -= D * (e * wb / s)[..., None]
            if layers > 1:
                f = np.maximum(0, gap - ((P[0] - P[1]) @ n)) * .5; f = f * ~seam; P[0] += n * f[..., None]; P[1] -= n * f[..., None]; m = P.mean(0); P[:, seam] = m[seam]
            for i, j, p in pin: P[:, i, j] = p + n * (np.array([.5, -.5])[:layers, None] * gap * .6)
        V = (P - Q) / h * .985
    return P


def wrinkle(P, X, Z, line, pegs, seed, pull=.018, hang=.016, freq=9., pleat=0.):
    """What the solver is too coarse for: creases that fan out from the pegs and long soft folds; pleat = depth of gathered pleats, uneven and opening towards the hem."""
    r = RNG(seed); q = np.stack([X, Z, 0 * X], -1).reshape(-1, 3); w = hang * noise(q * (freq, 1.3, 1) + seed, 1., seed, 2).reshape(X.shape) * smooth(.0, .25, Z)
    for p in pegs: a, b = np.arctan2(X - p, Z + .03), np.hypot(X - p, Z + .03); w = w + pull * np.exp(-b / .20) * np.sin(a * r.uniform(6, 8) + r.uniform(0, 6)) * smooth(.02, .08, b)
    if pleat: u = X[:, :1] / np.ptp(X[:, 0]); u = u + .010 * np.sin(u * 47 + seed) + .016 * noise(np.stack([u[:, 0] * 14, 0 * u[:, 0]], 1), 1., seed + 1)[:, None]; m = np.abs(((u * 11.) + .12 * Z * np.sin(u * 21)) % 1. * 2 - 1); depth = .55 + .9 * _h(np.floor(u * 11.), 0 * u, 0 * u, seed); w = w - pleat * (m ** 1.6 - .4) * depth * (.35 + .65 * smooth(.05, .7, Z)) * smooth(.03, .12, Z)
    return P + line.n * (w * (1 if len(P) == 1 else np.array([1., -.7])[:, None, None]))[..., None]


def cut(o, P, X, Z, mask, mat, col, seed, damp=.12, front=False):
    """Mesh of the hanging cloth; lower edges stay damp longest."""
    nu, nv = X.shape; F = grid_faces(nu, nv); F = F[mask.ravel()[F].all(1)]; low = np.array([np.where(mask[i])[0].max() for i in range(nu)]); rise = Z[np.arange(nu), low][:, None] - Z; q = np.stack([X, Z, 0 * X + seed], -1).reshape(-1, 3); c = np.asarray(col, float) if np.ndim(col) == 1 else np.asarray(col).reshape(-1, 3)
    C = c * (1 + .06 * noise(q, 5, seed, 2) - .30 * (1 - smooth(0, damp, rise.ravel() + .05 * noise(q, 7, seed + 1, 2))))[:, None] * np.ones((nu * nv, 1))
    for k in range(len(P)): o.add(mat, (P[k].reshape(-1, 3), F if k == 0 else F[:, ::-1], np.stack([X, Z], -1).reshape(-1, 2) * 2), col=np.clip(C, 0, 1) * (1 if k == 0 else .92))


def on(P, X, Z, mask):
    """Function (x, z) of the cut → point on that layer."""
    from scipy.interpolate import LinearNDInterpolator as LI, NearestNDInterpolator as NI
    q = np.stack([X[mask], Z[mask]], -1); a, b = LI(q, P[mask]), NI(q, P[mask]); return lambda x, z: (lambda s, t: np.where(np.isfinite(s), s, t))(a(np.stack([x, z], -1)), b(np.stack([x, z], -1)))


def ribbon(o, f, n, x, z, w, col, off, mat=CLOTH):
    """Strip sewn on along (x, z) of the cut, w wide."""
    d = norm(np.stack([np.gradient(x), np.gradient(z)], 1)); a = np.stack([-d[:, 1], d[:, 0]], 1); P = np.stack([f(x + a[:, 0] * w * k, z + a[:, 1] * w * k) + n * off for k in (-.5, 0, .5)], 1); L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(z)))]); o.add(mat, sheet(P, np.stack([np.broadcast_to(np.array([-w / 2, 0, w / 2]), (len(x), 3)), np.broadcast_to(L[:, None], (len(x), 3))], -1) * 2), col=col)


def jacket(o, line, x0, seed, col=(.96, .92, .84)):
    """저고리: short body, long sleeves with the round lower seam, collar, white neckband, two ties."""
    x = np.unique(np.concatenate([np.linspace(-.57, -.25, 12), np.linspace(-.25, .25, 17), np.linspace(.25, .57, 12)])); nu = len(x); a = np.abs(x); js, nv = 7, 17; top = .010 + .050 * smooth(.08, .57, a); sl = top + .205 - .030 * smooth(.30, .57, a) + .030 * np.sin(np.clip((a - .25) / .32, 0, 1) * np.pi); bot = .475 + .012 * np.cos(x * 9); j = np.arange(nv)
    Z = np.where(j[None] <= js, top[:, None] + (sl - top)[:, None] * j / js, sl[:, None] + (bot - sl)[:, None] * (j - js) / (nv - 1 - js)); body = a <= .2501; X = x[:, None] * (1 + .10 * np.clip((Z - .2) / .28, 0, 1) * body[:, None]); mask = (j[None] <= js) | body[:, None]
    seam = np.zeros_like(mask); seam[:, 0] = a > .07; seam[~body, js] = True; seam[(np.abs(a - .25) < 1e-6), js:] = True; pg = (-.52, -.16, .15, .52); P = drape(line, x0, X, Z, mask, pg, .045, 2, seam & mask, .016, seed, 1.2, puff=2.2, fold=(.022, 10.), full=.09); P = wrinkle(P, X, Z, line, pg, seed); cut(o, P, X, Z, mask, CLOTH, col, seed); n = line.n
    for k, sg in ((0, 1), (1, -1)):
        f = on(P[k], X, Z, mask); q = np.linspace(0, 1, 11)
        if k == 0:
            xx, zz = np.interp(q, [0, .3, 1], [-.075, -.052, .085]), .012 + .30 * q ** 1.1; ribbon(o, f, n, xx, zz, .044, (.78, .70, .58), .004); ribbon(o, f, n, xx[:8] + .016, zz[:8] - .004, .018, (1., .98, .93), .006); ribbon(o, f, n, -xx[:6], zz[:6], .044, (.74, .66, .55), .002)
            for i, ln in enumerate((.36, .28)): s_ = np.linspace(0, 1, 9); Q = f(np.full(9, .088 + .018 * i) + .012 * np.sin(s_ * 5 + i * 2), np.minimum(.31 + ln * s_, .46)); Q = Q - UP * np.maximum(.31 + ln * s_ - .46, 0)[:, None] + n * (.012 + .008 * i + .010 * np.sin(s_ * 4 + i) ** 2)[:, None]; G_ = np.stack([Q - line.d * .015, Q + line.d * .015], 1); o.add(CLOTH, sheet(G_, np.stack([np.broadcast_to([0, .06], (9, 2)), np.broadcast_to(ln * s_[:, None] * 2, (9, 2))], -1)), col=(.62, .36, .30))
        for e in (-1, 1): ribbon(o, f, n * sg, np.full(7, e * .548), np.linspace(.065, .235, 7), .030, (.80, .74, .64), .002)
    return [x0 + q * (1 - .045) for q in pg]


def trousers(o, line, x0, seed, col=(.88, .81, .69)):
    """바지: broad waistband, two full legs with daylight between them."""
    x = np.linspace(-.27, .27, 25); nu = len(x); ic = nu // 2; jb, js, nv = 3, 9, 26; j = np.arange(nv); z = np.concatenate([np.linspace(.008, .115, jb + 1), np.linspace(.115, .36, js - jb + 1)[1:], np.linspace(.36, .87, nv - js)[1:]]); Z = np.broadcast_to(z, (nu, nv)).copy(); t = np.clip((z - .36) / .51, 0, 1); full = 1 + .16 * smooth(.10, .20, z)
    s = np.sign(x)[:, None]; X = x[:, None] * full; leg = s * (.036 * t ** .7 + .042 * t + (np.abs(x[:, None]) * full - 0) * (1 - .22 * t)); X = np.where(z[None] > .36, leg, X); Z[:, -4:] += .012 * np.sin(x * 14)[:, None] * np.linspace(0, 1, 4); mask = np.ones((nu, nv), bool); mask[ic, js + 1:] = False
    seam = np.zeros_like(mask); seam[[0, -1]] = True; seam[ic - 1, js + 2:] = seam[ic + 1, js + 2:] = True; seam[ic, js] = True; pg = (-.25, .01, .25); P = drape(line, x0, X, Z, mask, pg, .055, 2, seam & mask, .018, seed, 1.1, puff=2.6, fold=(.030, 9.), full=.12); P = wrinkle(P, X, Z, line, pg, seed, .022, .026, 11.)
    c = np.where((z < .118)[None, :, None], np.array([.97, .94, .87]), np.array(col)) * np.ones((nu, nv, 1)); cut(o, P, X, Z, mask, CLOTH, c, seed); f = on(P[0], X, Z, mask); ribbon(o, f, line.n, np.linspace(-.262, .262, 15), np.full(15, .118), .010, (.66, .58, .46), .002); return [x0 + q * (1 - .055) for q in pg]


def skirt(o, line, x0, seed):
    """치마: white band, indigo cloth gathered into it; far more cloth than band, so it falls in uneven pleats."""
    x = np.linspace(-.29, .29, 47); nu = len(x); jb, nv = 2, 24; z = np.concatenate([np.linspace(.008, .10, jb + 1), np.linspace(.10, .95, nv - jb)[1:]]); Z = np.broadcast_to(z, (nu, nv)).copy(); k = 1 + .10 * smooth(.09, .30, z) + .22 * smooth(.3, .95, z); X = x[:, None] * k; Z[:, jb + 1:] += (.026 * np.sin(x * 11 + 1.) + .05 * (x / .29) ** 2)[:, None] * np.linspace(0, 1, nv - jb - 1); mask = np.ones((nu, nv), bool); pg = (-.27, -.09, .08, .27)
    W0 = X.copy(); P = drape(line, x0, W0, Z, mask, pg, .025, 1, None, seed=seed, wind=1.0, steps=40, iters=30, fold=(.030, 15.), full=.0, bend=.05); P = wrinkle(P, X, Z, line, pg, seed, .006, .012, 8., .044); band = mask.copy(); band[:, jb + 1:] = False; rest = mask.copy(); rest[:, :jb] = False; cut(o, P, X, Z, band, CLOTH, (.97, .94, .87), seed); cut(o, P, X, Z, rest, INDIGO, (.15, .20, .32), seed + 1, .16)
    for q, w in ((-.285, .42), (-.27, .34)): s_ = np.linspace(0, 1, 9); Q = P[0, 0, 1] + line.n * .012 - UP * (w * s_)[:, None] + line.d * (q + .285 + .014 * np.sin(s_ * 4 + q * 40))[:, None]; o.add(CLOTH, sheet(np.stack([Q - line.d * .014, Q + line.d * .014], 1), np.stack([np.broadcast_to([0, .056], (9, 2)), np.broadcast_to(w * s_[:, None] * 2, (9, 2))], -1)), col=(.95, .92, .84))
    return [x0 + q * (1 - .025) for q in pg]



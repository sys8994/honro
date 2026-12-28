"""Her head: Mint's CC0 'Southeast Asian Woman Head' (SOURCES.md) set on the body of the 주모, about 48, sun-browned and greying.

The donor is one closed surface with painted eyes. Here it loses its ponytail and the shirt, its lips are cut open along their
line, two lids are laid under the edge of the upper lashes, and a 쪽 with its 비녀 is put where the hair was gathered. Everything
that says how old she is and where she works is painted by place on the head, in units of the donor ("u": 143 mm).

  python face.py out.glb      the head alone, for a quick look
"""
import io, os, sys
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
from rig import SRC, read_glb, accessor, vertex_normals, static_glb
from kit import raster

DONOR = os.environ.get('JUMO_HEAD') or os.path.join(SRC, 'work/jumo/src/mint/southeast-asian-woman-head.glb')
K, AT = .143, np.array([.0004, 1.4820, .0405])          # donor units to metres of the pose space
MOVES = ('blinkMid', 'blink', 'jaw', 'round', 'wide', 'press', 'raise', 'soft')
EYES = {-1: ((-.120, .112), (-.312, .140)), 1: ((.118, .108), (.330, .140))}          # inner and outer corner
LIP = .168                                               # half the width of the mouth
BUN = np.array([0, .055, -.500])


def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bell(x, m, s): return np.exp(-((x - m) / s) ** 2)
def mix(a, b, t): return a + (np.asarray(b, float) - a) * np.asarray(t)[..., None]


def donor():
    j, d = read_glb(DONOR); p = j['meshes'][0]['primitives'][0]; a = p['attributes']; get = lambda i: accessor(j, d, i).astype(float); im = []
    for i in j['images']: v = j['bufferViews'][i['bufferView']]; o = v.get('byteOffset', 0); im.append(np.asarray(Image.open(io.BytesIO(d[o:o + v['byteLength']])).convert('RGB'), float))
    return get(a['POSITION']), get(a['TEXCOORD_0']), accessor(j, d, p['indices'])[:, 0].reshape(-1, 3).astype(int), im


def weld(P): _, i, inv = np.unique((P / 1e-5).round(), axis=0, return_index=True, return_inverse=True); return i, inv.ravel()
def normals(P, T): i, inv = weld(P); return vertex_normals(P[i], inv[T])[inv]


def trimmed(P, U, T):
    """without the ponytail and the shirt"""
    h = -P[:, 2]; tail = h > np.interp(P[:, 1], [-.95, -.34, -.12, .33, .40], [.395, .385, .425, .490, 9]); shirt = P[:, 1] < -.775 + .30 * np.clip(h + .20, 0, .6) ; keep = ~(tail | shirt)[T].any(1); T = T[keep]
    i, inv = weld(P); T0 = inv[T]; lab = np.arange(len(i))                                  # the largest piece only
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    l = connected_components(coo_matrix((np.ones(T0.size), (T0.ravel(), np.roll(T0, 1, 1).ravel())), (len(i),) * 2), directed=False)[1][T0[:, 0]]; T = T[l == np.bincount(l).argmax()]
    u, v = np.unique(T, return_inverse=True); return P[u], U[u], v.reshape(-1, 3)


def front(P, T, C=None, s=700, box=(-.6, .6, -.6, .7)):
    """what the front view shows: depth (and C) on a grid; returns a sampler"""
    x0, x1, y0, y1 = box; W, H = int((x1 - x0) * s), int((y1 - y0) * s); f = T[(P[T][:, :, 2] > .2).all(1)]; n = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); f = f[n[:, 2] > 0]
    f = f[np.argsort(P[f][:, :, 2].mean(1))]; i, b = raster(np.stack([(P[f][:, :, 0] - x0) * s, (y1 - P[f][:, :, 1]) * s], -1), W, H); ok = i >= 0; F = P[:, 2:] if C is None else np.c_[P[:, 2:], C]; O = np.full((H, W, F.shape[1]), np.nan); O[ok] = np.einsum('tk,tkf->tf', b[ok], F[f[i[ok]]])
    from scipy.ndimage import distance_transform_edt; k = distance_transform_edt(~ok, return_distances=False, return_indices=True); O = O[k[0], k[1]]
    return lambda x, y: np.stack([map_coordinates(O[..., c], [(y1 - y) * s, (x - x0) * s], order=1, mode='nearest') for c in range(O.shape[2])], -1)


def lip_line(P, U, T, col):
    """height of the line between the lips over x: the darkest red between them"""
    f = front(P, T, U); x = np.linspace(-LIP, LIP, 61); y = np.linspace(-.335, -.245, 91); X, Y = np.meshgrid(x, y); q = f(X.ravel(), Y.ravel())[:, 1:]; c = map_coordinates(col[..., 1], [q[:, 1] * 2048, q[:, 0] * 2048], order=1).reshape(X.shape)
    c = gaussian_filter(c, (1.2, 1.5)) + 900 * (Y + .287) ** 2 * 10; return np.poly1d(np.polyfit(x, gaussian_filter1d(y[c.argmin(0)], 2.), 6))


def cut(P, U, T, yc):
    """splits the surface along the lip line. returns new arrays, and the pairs of edges that now face each other"""
    f = P[:, 1] - yc(np.clip(P[:, 0], -LIP, LIP)); f = np.where(np.abs(f) < 1e-5, 1e-5, f); t = P[T]; m = (np.abs(t[:, :, 0]).max(1) < LIP) & (t[:, :, 2].min(1) > .5) & (np.abs(f[T]).max(1) < .08); s = f[T] > 0; c = m & (s.any(1) != s.all(1)); keep = [T[~c]]; Pn, Un, o = [P], [U], len(P); up, lo = [], []; side = np.where(f > 0, 1, -1)
    sd = [side]; new = []
    for q in T[c]:
        g = f[q]; k = next(i for i in range(3) if (g[i] > 0) != (g[(i + 1) % 3] > 0) and (g[i] > 0) != (g[(i + 2) % 3] > 0)); a, b, d = q[k], q[(k + 1) % 3], q[(k + 2) % 3]; r = []
        for e in (b, d):
            i, j_ = (a, e) if tuple(P[a]) < tuple(P[e]) else (e, a); w = f[i] / (f[i] - f[j_]); r.append((P[i] + (P[j_] - P[i]) * w, U[i] + (U[j_] - U[i]) * w))
        for v, u in r + r: Pn.append(v[None]); Un.append(u[None])
        sa = side[a]; sd.append([sa, sa, -sa, -sa]); new += [[a, o, o + 1], [o + 2, b, d], [o + 2, d, o + 3]]; (up if sa > 0 else lo).append((o, o + 1)); (lo if sa > 0 else up).append((o + 3, o + 2)); o += 4
    return np.concatenate(Pn), np.concatenate(Un), np.concatenate(keep + [np.array(new)]), np.concatenate(sd), np.array(up), np.array(lo)


# ---- shape ----------------------------------------------------------------------------------------------------------------

def aged(P, hair):
    """what thirty years do to the shape: folds beside the mouth, heavier lids and jaw, thinner lips; the hair sinks onto the head"""
    x, y, z = P.T; a = np.abs(x); f = smooth(z, .30, .50) * (1 - hair); d = np.zeros_like(P); n = np.array([x * 1.1, 0 * y, z]).T; n /= np.linalg.norm(n, axis=1, keepdims=True)
    fold = np.interp(y, [-.40, -.30, -.18, -.08, -.02], [.235, .228, .190, .145, .120]); k = smooth(y, -.40, -.28) * (1 - smooth(y, -.08, -.01)) * f
    d -= n * (.012 * bell(a, fold - .004, .020) * k)[:, None]; d += n * (.012 * bell(a, fold + .065, .050) * k)[:, None]
    jow = bell(a, .315, .085) * bell(y, -.345, .10) * f; d += (n * .016 + [0, -.014, 0]) * jow[:, None]                          # the jaw line softens
    d += (n * .010 + [0, -.006, 0]) * (bell(a, .24, .11) * bell(y, .000, .07) * f)[:, None]                                    # cheeks a little lower
    lid = bell(a, .225, .085) * f; d[:, 1] -= .013 * lid * bell(y, .185, .022) + .010 * bell(a, .30, .05) * bell(y, .185, .04) * f; d += n * (.007 * lid * bell(y, .072, .020) - .007 * lid * bell(y, .038, .016))[:, None]          # lids and what lies under the eyes
    lips = bell(x, 0, .13) * f; d[:, 2] -= .012 * lips * (bell(y, -.255, .025) + bell(y, -.325, .028)); d[:, 1] += lips * (-.008 * bell(y, -.235, .022) + .010 * bell(y, -.350, .024)); d[:, 1] += .007 * bell(a, .165, .040) * bell(y, -.29, .03) * f
    d[:, 0] += np.sign(x) * .006 * bell(a, .11, .03) * bell(y, -.10, .04) * f
    out = P + d; c = np.array([0, .30, .06]); q = out - c; rim = smooth(-out[:, 1], -.55, -.16); s = 1 - hair * (.030 + .045 * rim * smooth(np.abs(q[:, 0]), .25, .45)); out = c + q * np.stack([s, 1 - hair * .030, 1 - hair * .022], 1); return out


def seat(x): t = np.clip(np.abs(x) / LIP, 0, 1); return t


def twin(P, U, T, im):
    """the donor's right eye has a torn lower lid: shape and colour come from the left one"""
    f = front(P, T, U); w = lambda x, y: (1 - smooth(np.hypot((x + .222) / .150, (y - .135) / .078), .72, 1.0)); x, y, z = P.T; k = w(x, y) * (z > .4); g = f(-x, y)[:, 0]; Q = P.copy(); Q[:, 2] += (g - z) * k * (z > f(x, y)[:, 0] - .06)
    S = 2048; i, b = raster(U[T] * S, S, S); ok = i >= 0; p = np.einsum('tk,tkf->tf', b[ok], P[T[i[ok]]]); k = w(p[:, 0], p[:, 1]) * (p[:, 2] > .4); uv = f(-p[:, 0], p[:, 1])[:, 1:]; c = im[0].copy(); m = k > 0; o = c[ok]; o[m] += (np.stack([map_coordinates(im[0][..., q], [uv[m, 1] * S - .5, uv[m, 0] * S - .5], order=1) for q in range(3)], 1) - o[m]) * k[m, None]; c[ok] = o; n = im[2].copy(); v = n[ok]; v[k > .3] = [128, 128, 255]; n[ok] = v
    return Q, [c, im[1], n]


def knot(P):
    """쪽 and 비녀 where the hair is gathered, in metres of the pose space"""
    import hair; uz = np.array([0, -.16, -1.]); uz /= np.linalg.norm(uz); ux = np.array([1., 0, 0]); uy = np.cross(uz, ux); cb = place(BUN) - uz * .006
    G, t = hair.coil(cb, ux, uy, uz); n = G.shape[1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G.mean(1), axis=0), axis=1))]; q = hair.piece('bun', G, np.stack(np.broadcast_arrays(np.linspace(0, 1, n)[None], (l / l[-1])[:, None]), -1))
    a = np.linspace(0, 2 * np.pi, 9); s = np.interp(np.linspace(0, 11, 16), np.arange(12), [-.069, -.065, -.045, 0, .045, .058, .062, .0645, .069, .074, .078, .080]); r = np.interp(np.linspace(0, 11, 16), np.arange(12), [.0006, .0020, .0027, .0031, .0034, .0035, .0030, .0046, .0060, .0058, .0040, .0008]); ax = np.array([.985, .17, .02]); ax /= np.linalg.norm(ax); u = np.cross(ax, [0, 0, 1]); u /= np.linalg.norm(u); v = np.cross(ax, u)
    B = cb + uz * .009 + uy * .004 + ax * s[:, None, None] + (np.cos(a)[None, :, None] * u + np.sin(a)[None, :, None] * v) * r[:, None, None]; pin = hair.piece('pin', B, np.stack(np.broadcast_arrays(((s - s[0]) / np.ptp(s))[:, None], (a / a[-1])[None]), -1))
    for g, k in ((q, G), (pin, B)):
        if (g['N'] * (k - k[:, :-1].mean(1, keepdims=True)).reshape(-1, 3)).sum() < 0: g['tri'] = g['tri'][:, ::-1]; g['N'] = -g['N']
    return q, pin


def strands(rng, W=256, H=1024):
    """the hair of the knot: strands along v"""
    b = lambda w, k: (lambda m: m / m.std())(gaussian_filter(rng.standard_normal((H, W)), (k, w), mode='wrap')); st = .6 * b(.7, 90) + .4 * b(1.8, 160) + .3 * b(7, 200); g = np.clip(b(.8, 80) - 1.15, 0, 1.3) / 1.3; c = mix(np.array([44, 37, 33]) * (1 + .22 * st)[..., None], (138, 130, 122), np.clip(g, 0, .8)); x = np.gradient(st, axis=1); n = np.stack([-x * .35, 0 * x, np.ones_like(x)], -1); n /= np.linalg.norm(n, axis=2, keepdims=True); u8 = lambda m: Image.fromarray(np.clip(m, 0, 255).round().astype(np.uint8))
    return dict(color=u8(c), normal=u8(n * 127.5 + 127.5), orm=u8(np.stack([255 + 0 * st, (.56 + .06 * st) * 255, 0 * st], -1)))


def motions(P, side):
    """displacement of the skin for every one of MOVES but the lids"""
    x, y, z = P.T; a = np.abs(x); f = smooth(z, .25, .55); t = seat(x); low = smooth(-y, .22, .40); edge = .22
    g = np.where(a < LIP, np.where((side < 0) & (y > -.44), edge + (1 - edge) * (1 - t ** 2.4), np.where(side > 0, edge * t ** 3 * smooth(-y, .14, .30), low)), 0); lat = edge + (1 - edge) * smooth(-y, .29, .43); g = np.where(a < LIP, np.where(y < -.36, np.maximum(g, lat) if False else g + (lat - g) * smooth(-y, .36, .44), g), lat * smooth(-y, .16, .29) * (1 - .55 * smooth(a, LIP, .42)))
    jaw = np.zeros_like(P); h = np.array([0, .02, -.02]); q = P - h; th = .095 * g * smooth(z, .02, .34); c, s = np.cos(th), np.sin(th); jaw[:, 1] = q[:, 1] * c - q[:, 2] * s - q[:, 1]; jaw[:, 2] = q[:, 1] * s + q[:, 2] * c - q[:, 2]
    m = bell(x, 0, .20) * bell(y, -.29, .085) * f; r = np.stack([-x * .26 * m, 0 * y, .030 * m * (1 - .4 * t)], 1); r[:, 1] = -(y + .29) * .05 * m
    c1 = bell(a, .175, .075) * bell(y, -.28, .07) * f; wide = np.stack([np.sign(x) * .022 * c1, .004 * c1, -.010 * c1], 1); wide[:, 1] -= (y + .29) * .16 * m
    press = np.stack([0 * x, -(y + .29) * .30 * m, -.010 * m], 1); br = bell(a, .22, .13) * bell(y, .27, .075) * f; up = np.stack([0 * x, .026 * br * (1 + .35 * bell(a, .10, .06)), 0 * x], 1)
    soft = np.stack([np.sign(x) * .010 * c1, .020 * c1 + .010 * bell(a, .27, .09) * bell(y, .00, .07) * f, 0 * x], 1); soft[:, 1] += .005 * bell(a, .22, .08) * bell(y, .08, .025) * f
    return dict(jaw=jaw, round=r, wide=wide, press=press, **{'raise': up}, soft=soft)


def lids(f, uvof):
    """a lid for either eye: rolled up under the upper lashes, half down, shut. rows run down, the last one carries the lashes"""
    out = []
    for s, ((ax, ay), (bx, by)) in EYES.items():
        n, m = 21, 11; t = np.linspace(0, 1, n); x = ax + (bx - ax) * t; arc = np.sin(np.pi * t ** (.80 if s else 1)) ** .72; ch = ay + (by - ay) * t; top = ch + .062 * arc + .006; bot = ch - .032 * np.sin(np.pi * t) ** .7 - .006; v = np.linspace(0, 1, m)[:, None]; X = np.repeat(x[None], m, 0)
        def sheet(k, lift): Y = top + .006 * (1 - v) - (top - bot) * k * v; return np.stack([X, Y, f(X.ravel(), Y.ravel())[:, 0].reshape(X.shape) + lift], -1)
        S0 = sheet(.02, -.030); mid = sheet(.55, .010); shut = sheet(1., .010); mid[-1, :, 2] += .004; shut[-1, :, 2] += .005
        for q in (mid, shut): q[0, :, 2] -= .014; q[:, 0, 2] -= .008; q[:, -1, 2] -= .008          # the borders dive into the skin
        T = np.array([[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(m - 1) for j in range(n - 1)]); T = np.concatenate([T[:, [0, 1, 2]], T[:, [0, 2, 3]]]); T = T if s < 0 else T[:, ::-1]
        nz = lambda G: normals(G.reshape(-1, 3), T);
        if nz(shut)[:, 2].mean() < 0: T = T[:, ::-1]
        uv = uvof(X.ravel(), (.222 + .016 * (1 - v) + 0 * X).ravel()); col = np.repeat((.50 + .08 * bell(v, .5, .25)) * (1 - .88 * smooth(v, .74, .86)), n, 1).reshape(-1, 1) * np.ones(3)
        flat = np.stack([.9 * (X - (ax + bx) / 2) + .35 * X, .10 + 0 * X, 1 + 0 * X], -1).reshape(-1, 3); flat /= np.linalg.norm(flat, axis=1, keepdims=True); out.append(dict(P=S0.reshape(-1, 3), N=flat, uv=uv, tri=T, col=col, moves=dict(blinkMid=(mid - (S0 + shut) / 2).reshape(-1, 3), blink=(shut - S0).reshape(-1, 3))))
    return out


def mouth(P, up, lo, mv, yc, z):
    """inside of the lips, a row of teeth and the dark behind them"""
    out = []
    for e, up_ in ((up, True), (lo, False)):
        a, b = P[e[:, 0]], P[e[:, 1]]; back = np.array([0, .010 if up_ else -.010, -.060]); G = np.stack([a, b, b + back, a + back], 1).reshape(-1, 3); T = np.arange(len(e))[:, None] * 4 + np.array([[0, 2, 1, 0, 3, 2]]); T = T.reshape(-1, 3); i = np.stack([e[:, 0], e[:, 1], e[:, 1], e[:, 0]], 1).ravel(); N = np.tile([0, -.8 if up_ else .8, .6], (len(G), 1))
        out.append(dict(P=G, N=N, tri=np.concatenate([T, T[:, ::-1]]), tone=np.tile([[.30, .11, .10]] * 2 + [[.03, .008, .008]] * 2, (len(e), 1)), moves={k: v[i] for k, v in mv.items()}))
    x = np.linspace(-.115, .115, 13)
    def strip(y0, y1, dz, tone, drop):
        G = np.stack([np.stack([x, yc(x) + y, z(x, yc(x))[:, 0] - dz - .25 * x ** 2 / .15], 1) for y in (y0, y1)]).reshape(-1, 3); n = len(x); T = np.array([[i, i + n, i + 1, i + 1, i + n, i + n + 1] for i in range(n - 1)]).reshape(-1, 3); w = np.repeat([[0.], [1.]], n, 0) * (1 - (np.tile(x, 2) / .17) ** 2)[:, None]
        return dict(P=G, N=np.tile([0, 0, 1.], (len(G), 1)), tri=T, tone=np.tile(tone, (len(G), 1)), moves=dict(jaw=w * [0, -drop, 0]))
    return out + [strip(.030, -.002, .070, (.10, .085, .065), 0), strip(.060, -.030, .095, (.010, .004, .004), .095)]


# ---- paint ----------------------------------------------------------------------------------------------------------------

def paint(P, U, T, im, hair, yc, rng):
    """the donor's own colour, older: P are the places on the unaged head"""
    S = 2048; i, b = raster(U[T] * S, S, S); ok = i >= 0; t = T[i[ok]]; F = np.einsum('tk,tkf->tf', b[ok], np.c_[P, hair][t]); p = F[:, :3]; x, y, z = p.T; a = np.abs(x); c0 = im[0][ok]; c = c0.copy(); f = smooth(z, .25, .45)
    from skin import solid_noise; no = lambda s: solid_noise(p, s, rng); L = c0.mean(1); dark = 1 - smooth(L, 55, 150); hr = np.clip(dark * np.maximum(smooth(F[:, 3], .2, .6), smooth(-z, -.50, -.30) * smooth(y, -.45, -.25)), 0, 1) * (1 - bell(a, .22, .16) * bell(y, .18, .16) * smooth(z, .4, .5))
    H = np.zeros(len(p)); face = f * (1 - hr)
    brow = face * smooth(-L, -150, -95) * (np.abs(y - .262) < .07) * (a > .06) * (a < .42)
    lips = face * (a < LIP + .02) * smooth(c0[:, 0] - c0[:, 1] * 1.32, 6, 40) * (y < -.205) * (y > -.385)
    # skin: browner, less rosy and less even than the donor's make-up
    skin = c * [.875, .800, .725]; g = skin.mean(1, keepdims=True); skin = g + (skin - g) * .90; hot = np.clip(c0[:, 0] - c0[:, 1] - 78, 0, 70)[:, None] * f[:, None] * (1 - lips[:, None]); skin = skin + hot * [-.35, .22, .16]; skin = skin * (1 + .016 * no(.11) + .012 * no(.02))[:, None]
    skin = mix(skin, (150, 84, 60), np.clip(.16 * bell(a, .27, .11) * bell(y, -.01, .07) * f + .12 * bell(x, 0, .06) * bell(y, -.06, .06) * f, 0, .3) * (1 + .15 * no(.03)).clip(0, 2))
    spots = np.clip(no(.010) - 1.9, 0, 1) * smooth(z, .2, .6) * (bell(y, .02, .13) + .4 * bell(y, .42, .12)); skin = mix(skin, (104, 66, 44), np.clip(spots * .45, 0, .20))
    skin = mix(skin, (112, 66, 50), np.clip(.34 * bell(a, .215, .085) * bell(y, .060, .026) * f + .16 * bell(a, .15, .05) * bell(y, .10, .05) * f, 0, .5))          # tired under the eyes
    # folds: a soft shade in the colour, a groove in the relief
    def line(d, w, k, on): nonlocal skin, H; e = np.exp(-(d / w) ** 2) * on * face; skin = mix(skin, (96, 54, 40), np.clip(k * e, 0, .6)); H = H - 1.0 * k * np.exp(-(d / (w * .8)) ** 2) * on * face
    wob = .005 * no(.12)
    fold = np.interp(y, [-.40, -.30, -.18, -.08, -.02], [.235, .228, .190, .145, .120]); line(a - fold + wob, .013, .34, smooth(y, -.36, -.24) * (1 - smooth(y, -.09, -.02)))
    for h_, k in ((.390, .15), (.440, .19), (.492, .13)): line(y - h_ - .022 * np.cos(a * 9) + wob * .6, .0080, k * .85, (1 - smooth(a, .12, .27)) * np.clip(.75 + .25 * no(.12), 0, 1))
    for an, k in ((-.42, .20), (-.05, .24), (.32, .20)): u, v = a - .345, y - .135; r = np.hypot(u, v); line(u * np.sin(an) - v * np.cos(an) + .10 * r ** 2 * np.sign(an + .01), .0048, k, smooth(r, .015, .04) * (1 - smooth(r, .07, .125)) * (u > 0))
    line(y - .083 + .35 * (a - .20) ** 2 / .1 + wob * .5, .0055, .18, bell(a, .22, .08)); line(np.hypot(a - .155, 0) - .012 - (.02 - .3 * (y + .32)).clip(0, .05) + wob, .009, .16, bell(y, -.345, .045)); line(a - .028 + wob, .006, .15, bell(y, .265, .045))
    for h_, k in ((-.60, .13), (-.68, .15)): line(y - h_ - .10 * a ** 2 / .1 * .3 + wob, .008, k, 1.)
    skin = mix(skin, skin.mean(1, keepdims=True) * [1.10, .80, .72], lips * .62); skin = mix(skin, (150, 92, 76), lips * .42); skin = mix(skin, (74, 34, 30), .62 * np.exp(-((y - yc(np.clip(x, -LIP, LIP))) / .0065) ** 2) * (a < LIP - .01) * face)
    eye = np.zeros(len(p))
    for s, ((ax, ay), (bx, by)) in EYES.items(): u = np.clip((x - ax) / (bx - ax), 0, 1); ch = ay + (by - ay) * u; eye = np.maximum(eye, ((x - ax) / (bx - ax) > -.03) * ((x - ax) / (bx - ax) < 1.03) * smooth(y, ch - .040, ch - .024) * (1 - smooth(y, ch + .058, ch + .072)) * f)
    skin = mix(skin, c * [.90, .87, .82], eye)
    skin = mix(skin, skin * .5 + np.array([54, 48, 44]), brow * .75); comb = map_coordinates(gaussian_filter1d(rng.standard_normal(700), .8), [((x + .55 * (y - .26) * np.sign(x)) * 330 + 350) % 699], order=1); skin = mix(skin, (178, 128, 98), brow * np.clip(.16 + .30 * comb + .40 * smooth(a, .29, .38), 0, .7))          # thin, greying brows
    # hair: strands run from the parting round the head into the knot. Dark brown with grey, most of it at the temples
    q = p - BUN; ang = np.arctan2(x, q[:, 1] * .9 + .10); run = np.linalg.norm(q, axis=1); u = (ang / (2 * np.pi) + .5); st = 0
    for n_, w_ in ((1500, .60), (520, .40), (120, .22)): r_ = gaussian_filter1d(rng.standard_normal((8, n_)), .7, axis=1, mode='wrap'); r_ /= r_.std(); st = st + w_ * map_coordinates(r_, [np.clip(run / 1.3 * 7, 0, 7), u * n_], order=1, mode='grid-wrap')
    gm = gaussian_filter1d(rng.standard_normal((8, 1500)), .6, axis=1, mode='wrap'); gm /= gm.std(); grey = np.clip(map_coordinates(gm, [np.clip(run / 1.3 * 7, 0, 7), u * 1500], order=1, mode='grid-wrap') - .95 + .75 * bell(a, .46, .14) * smooth(z, .0, .3) * smooth(y, .16, .30) + .45 * bell(a, .12, .14) * smooth(z, .3, .6) - 1.2 * (1 - smooth(y, .10, .20)), 0, 1.4) / 1.4
    hc = np.array([44, 37, 33]) * (1 + .20 * st)[:, None]; hc = mix(hc, (138, 130, 122), np.clip(grey, 0, .85)); part = bell(x, 0, .0085) * smooth(z, .10, .25) * smooth(y, .45, .6) * hr; hc = mix(hc, (142, 100, 78), part * .75)
    edge = np.clip(hr * 1.15 + .35 * st * hr * (1 - hr) * 2, 0, 1); out = mix(skin, hc, edge); H = H + .55 * st * edge
    pore = no(.0055); H = H + .10 * np.clip(pore, -2, 1) * (1 - edge) * (1 - eye) * (1 - lips) * .55
    col = np.zeros((S, S, 3)); hm = np.zeros((S, S)); rg = np.ones((S, S)) * .8; nm = im[2] / 127.5 - 1; col[ok] = out; hm[ok] = H; oil = bell(x, 0, .10) * smooth(y, -.15, .1) * f
    rg[ok] = (.66 - .10 * oil + .04 * no(.02)) * (1 - edge) + edge * (.58 + .06 * st); rg[ok] = rg[ok] * (1 - eye) + eye * np.where(dark > .5, .28, .40); rg[ok] -= .10 * lips
    from scipy.ndimage import distance_transform_edt; k = distance_transform_edt(~ok, return_distances=False, return_indices=True); col, hm, rg = (m[k[0], k[1]] for m in (col, hm, rg))
    gy, gx = np.gradient(gaussian_filter(hm, .6)); nm[..., 0] -= gx * .55; nm[..., 1] += gy * .55; nm /= np.linalg.norm(nm, axis=2, keepdims=True); u8 = lambda m: Image.fromarray(np.clip(m, 0, 255).round().astype(np.uint8))
    # a free place of the map, for the throat
    pad = cv2.boxFilter((~ok).astype(np.float32), -1, (320, 320), borderType=cv2.BORDER_CONSTANT) > .99999; yy, xx = np.nonzero(pad); free = None if not len(yy) else (int(xx[0]) - 148, int(yy[0]) - 148, 296, 296)
    return free, dict(color=u8(col), normal=u8(nm * 127.5 + 127.5), orm=u8(np.stack([im[1][..., 0], rg * 255, 0 * rg], -1)))


# ---- the whole head ----------------------------------------------------------------------------------------------------------

def head(seed=5):
    """parts in donor units: skin with hair, lids, mouth; and the maps"""
    rng = np.random.default_rng(seed); P, U, T, im = donor(); P, U, T = trimmed(P, U, T); P, im = twin(P, U, T, im); yc = lip_line(P, U, T, im[0]); P, U, T, side, up, lo = cut(P, U, T, yc)
    c = np.stack([map_coordinates(im[0][..., k], [U[:, 1] * 2048 - .5, U[:, 0] * 2048 - .5], order=1) for k in range(3)], 1); x, y, z = P.T
    hair = (1 - smooth(c.mean(1), 65, 105)) * np.maximum(smooth(y, .15, .24) * (np.abs(x) > .40), np.maximum(y > .33, (z < .36) & (y > .14))); i, inv = weld(P); e = inv[np.concatenate([T, T[:, ::-1]])]; h = np.zeros(len(i)); n = np.zeros(len(i)); np.add.at(h, inv, hair); np.add.at(n, inv, 1); h /= n
    for _ in range(4): s = np.zeros(len(i)); k = np.zeros(len(i)); [(np.add.at(s, e[:, a], h[e[:, b]]), np.add.at(k, e[:, a], 1)) for a, b in ((0, 1), (1, 2), (2, 0))]; h = .5 * h + .5 * s / np.maximum(k, 1)
    hair = h[inv]; free, maps = paint(P, U, T, im, hair, yc, rng); Q = aged(P, hair); mv = motions(Q, side); f = front(Q, T, U); N = normals(Q, T); lip = np.zeros(len(Q), bool); lip[len(P) - 4 * len(up):] = True
    fn = front(Q, T, N); k = ((1 - smooth(np.hypot((Q[:, 0] + .222) / .150, (Q[:, 1] - .135) / .078), .75, 1.0)) * (Q[:, 2] > .4))[:, None]; m = fn(-Q[:, 0], Q[:, 1])[:, 1:] * [-1, 1, 1]; N = N + (m - N) * k; N /= np.linalg.norm(N, axis=1, keepdims=True)
    # both edges of the cut keep the normal they had together
    N0 = normals(aged(P, hair), T); j = np.nonzero(lip)[0]; pair = j.reshape(-1, 4); s_ = N0[pair[:, :2]] + N0[pair[:, 2:]]; s_ /= np.linalg.norm(s_, axis=2, keepdims=True); N[pair[:, :2]] = s_; N[pair[:, 2:]] = s_
    return dict(skin=dict(P=Q, N=N, uv=U, tri=T, col=None, moves=mv), lids=lids(f, lambda x, y: f(x, y)[:, 1:]), mouth=mouth(Q, up, lo, mv, yc, lambda x, y: f(x, y)), maps=maps, free=free, knot=knot(Q), strands=strands(rng))


def place(q): return q * K + AT


def chest(h, w, line):
    """her throat down to the opening of the collar: runs out of the donor's neck onto the body under the clothes, and is painted
    on a free place of the same map. line(p): height of the collar. changes the lower edge of the neck to lie on it"""
    from kit import Rays
    sk = h['skin']; P = sk['P']; C = np.array([.002, 0, .034]); body = w.tri[(w.tri < 13380).all(1)]; body = body[(np.abs(w.v0[body][:, :, 0]) < .16).all(1)]; new, old = Rays(P, sk['tri']), Rays(w.p, body)
    n, m = 32, 13; th = np.linspace(-np.pi, np.pi, n); Y = np.linspace(1.402, 1.235, m); d = np.stack([np.sin(th), 0 * th, np.cos(th)], 1)
    def ring(ry, y, far=.16): o = C + d * far + [0, y, 0]; t, k = ry.cast(o, -d, 0, far); return np.where(k >= 0, far - t, np.nan)
    ring_ = lambda ry, y: (lambda r: np.interp(th, th[~np.isnan(r)], r[~np.isnan(r)]))(ring(ry, y)); edge = np.stack([ring_(new, y) for y in (1.402, 1.397, 1.392)]).mean(0); slope_ = np.clip(ring_(new, 1.392) - ring_(new, 1.402), -.001, .004); R = np.zeros((m, n)); low = np.stack([ring_(old, min(y, 1.352)) for y in Y])
    for i, y in enumerate(Y): k = smooth(-y, -1.392, -1.335); R[i] = (edge + slope_ * (1.397 - y) / .010 * .5) * (1 - k) + low[i] * k
    R = gaussian_filter(np.concatenate([R[:, :-1]] * 3, 1), (1.1, .9))[:, n - 1:2 * n - 2]; R = np.c_[R, R[:, 0]]; G = C + d[None] * (R - .005 * smooth(Y, 1.386, 1.398)[:, None])[..., None] + Y[:, None, None] * [0, 1, 0]
    T = np.array([[i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j, (i + 1) * n + j + 1, i * n + j + 1] for i in range(m - 1) for j in range(n - 1)]).reshape(-1, 3); Q = G.reshape(-1, 3); N = normals(Q, T)
    c = Q[T].mean(1); a = np.abs(np.arctan2(c[:, 0], c[:, 2] - C[2])); keep = (c[:, 1] > line(c) - .035) | (a < 1.05) & (c[:, 1] > line(c) - .085); T = T[keep]
    # the ragged edge of the neck comes to lie on it
    j = np.nonzero(P[:, 1] < 1.400)[0]; q = P[j] - C; r = np.hypot(q[:, 0], q[:, 2]); u = (np.arctan2(q[:, 0], q[:, 2]) + np.pi) / (2 * np.pi) * (n - 1); v = (Y[0] - P[j, 1]) / (Y[0] - Y[-1]) * (m - 1); at = lambda F: map_coordinates(F, [v, u], order=1, mode='nearest'); k = 1 - smooth(P[j, 1], 1.388, 1.400); P[j] += (q / r[:, None] * [1, 0, 1]) * ((at(R) + .0006 - r) * k)[:, None]
    g = np.stack([at(N.reshape(m, n, 3)[..., i]) for i in range(3)], 1); sk['N'][j] += (g - sk['N'][j]) * k[:, None]; sk['N'][j] /= np.linalg.norm(sk['N'][j], axis=1, keepdims=True)
    # colour: what the neck has above it, going over into the brown of the sun
    S = 2048; col = np.asarray(h['maps']['color'], float).copy(); x0, y0, W, H = h['free']; e = np.nonzero((P[:, 1] < 1.402) & (P[:, 1] > 1.380))[0]; ce = np.stack([map_coordinates(col[..., i], [sk['uv'][e, 1] * S, sk['uv'][e, 0] * S], order=1) for i in range(3)], 1); ae = np.arctan2(P[e, 0] - C[0], P[e, 2] - C[2]); tx = np.linspace(-np.pi, np.pi, W)
    k = np.exp(-(((tx[:, None] - ae + np.pi) % (2 * np.pi) - np.pi) / .16) ** 2) + 1e-6; top = (k[..., None] * ce).sum(1) / k.sum(1, keepdims=True); rng = np.random.default_rng(3); f = smooth(np.linspace(0, 1, H), .15, .6)[:, None, None]; mean = top[np.abs(tx) < 1].mean(0) * [1.02, .97, .92]; img = top[None] * (1 - f) + mean * f; z = gaussian_filter(rng.standard_normal((H, W)), 2.2); img = img * (1 + .012 * z / z.std())[..., None]
    col[y0:y0 + H, x0:x0 + W] = img; h['maps']['color'] = Image.fromarray(np.clip(col, 0, 255).round().astype(np.uint8))
    for key, val in (('normal', (128, 128, 255)), ('orm', (255, 172, 0))): im = np.asarray(h['maps'][key]).copy(); im[y0:y0 + H, x0:x0 + W] = val; h['maps'][key] = Image.fromarray(im)
    uu, vv = np.meshgrid(np.linspace(.03, .97, n), np.linspace(.03, .97, m)); return dict(P=Q, N=N, uv=np.stack([(x0 + uu.ravel() * W) / S, (y0 + vv.ravel() * H) / S], 1), tri=T, col=None, moves={})


if __name__ == '__main__':
    h = head(); sk = h['skin']; low = '--open' in sys.argv; k = {'jaw': .6, 'blink': 1.} if low else {}; go = lambda q: place(q['P'] + sum(q['moves'][m] * v for m, v in k.items() if m in q['moves'])); g = [(go(sk), sk['N'], sk['uv'], sk['tri'], dict(name='RB_skin_jumo', **h['maps']))]
    for q in h['lids']: g.append((go(q), q['N'], q['uv'], q['tri'], dict(name='RB_lid', color=h['maps']['color'], rough=.7, vcol=q['col'])))
    for q in h['mouth']: g.append((go(q), q['N'], None, q['tri'], dict(name='RB_mouth', rough=.6, vcol=q['tone'])))
    q, pin = h['knot']; g += [(q['P'], q['N'], q['uv'], q['tri'], dict(name='RB_hair_jumo', **h['strands'])), (pin['P'], pin['N'], pin['uv'], pin['tri'], dict(name='pin', base=(.12, .06, .035, 1), rough=.45))]
    static_glb(sys.argv[1], g); print(len(sk['tri']), sk['P'].min(0), sk['P'].max(0))

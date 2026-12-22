"""Jangseung, the village guardian post. Sculpted as a displacement over (angle, profile) at texture resolution,
decimated to the game mesh and baked to colour / normal / roughness. `python post.py` refreshes the bake."""
import pickle
from kit import *
import texlib as tx
from texlib import noise, smooth, lerp, blur
from scipy import ndimage as ndi

H, W = 2048, 1024
CACHE = os.path.join(WORK, 'post.pkl')
# base silhouette (height, radius); the brim overhangs, the crown closes on the axis
PROFILE = [(-.05, .197), (.05, .190), (.25, .176), (.60, .166), (1.0, .160), (1.35, .157), (1.485, .152), (1.525, .137), (1.555, .137), (1.585, .160), (1.63, .176), (1.72, .186), (1.82, .186),
           (1.895, .181), (1.908, .183), (1.913, .199), (1.921, .206), (1.944, .206), (1.952, .198), (1.957, .183), (1.99, .185), (2.030, .180), (2.062, .162), (2.078, .125), (2.084, .060), (2.085, .0005)]


def seg_dist(x, y, pts):
    """Distance to a polyline and the running parameter 0..1 at the closest point."""
    d = np.full(x.shape, 9., np.float32); t = np.zeros_like(d); p = np.asarray(pts, float); n = len(p) - 1
    for i in range(n):
        a, b = p[i], p[i + 1]; ab = b - a; k = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1]) / (ab @ ab), 0, 1); q = np.hypot(x - a[0] - k * ab[0], y - a[1] - k * ab[1]); m = q < d; d = np.where(m, q, d); t = np.where(m, (i + k) / n, t)
    return d.astype(np.float32), t.astype(np.float32)


def glyph_column():
    """天下大將軍 as a carved mask, thickened and wobbled so that it looks cut by hand."""
    im = tx.load(f'{WORK}/glyph/post.png', mode='L'); ys, xs = np.where(im > .5); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    im = np.pad(im, 24); im = ndi.maximum_filter(im, (11, 3)); h, w = im.shape; y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return np.clip(ndi.map_coordinates(im, [y + (noise((h, w), 120, 1, 3) - .5) * 26, x + (noise((h, w), 120, 2, 3) - .5) * 24], order=1), 0, 1)


def planar(im, x, z, k=487.):
    """Samples a tiling sheet from above: rows along z, columns along x (metres * k)."""
    crd = [(z * k) % im.shape[0], (x * k + 311) % im.shape[1]]
    return np.stack([ndi.map_coordinates(im[..., q], crd, order=1, mode='wrap') for q in range(3)], -1) if im.ndim == 3 else ndi.map_coordinates(im, crd, order=1, mode='wrap')


def sculpt():
    prof = np.array(PROFILE); d = np.r_[0, np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]; fine = np.linspace(0, d[-1], 900); yb = np.interp(fine, d, prof[:, 0]); rb = ndi.gaussian_filter1d(np.interp(fine, d, prof[:, 1]), 1.6, mode='nearest'); rb[-3:] = [.012, .006, .0005]
    t = (np.arange(H) + .5) / H; Y0 = np.interp(t * d[-1], fine, yb).astype(np.float32)[:, None].repeat(W, 1); R0 = np.interp(t * d[-1], fine, rb).astype(np.float32)[:, None].repeat(W, 1)
    th = ((np.arange(W) + .5) / W * 2 - 1) * np.pi; TH = th[None].repeat(H, 0).astype(np.float32); s, c = np.sin(TH), np.cos(TH); front = smooth(.02, .42, c); rows = Y0[:, 0]; body = rows < 1.90
    n = lambda scale, seed, o=4: noise((H, W), scale, seed, o)
    # a tree, not a cylinder: slow lobes, knots swelling
    R = R0 * (1 + .030 * np.cos(2 * TH + 1.1 + Y0 * .8) + .022 * np.cos(3 * TH - Y0 * 1.9) + (n((520, 260), 1, 3) - .5) * .085)
    face = smooth(1.55, 1.60, Y0) * smooth(1.93, 1.905, Y0)
    ax = lambda r: r * s
    def features(X):
        A_ = np.abs(X); L = X < 0; D = np.zeros((H, W), np.float32)
        D -= .012 * np.exp(-((X / .11) ** 2 + ((Y0 - 1.70) / .05) ** 2))                      # muzzle set back under the cheekbones
        for sg in (-1, 1):                                                                       # eyes: socket, ball, lids, bored pupil
            ex, ey, er = sg * .0835 + .001, 1.826 + (.004 if sg < 0 else 0), (.0450 if sg < 0 else .0425); q = np.hypot((X - ex), (Y0 - ey) * 1.06) / er
            D -= .030 * smooth(1.75, 1.0, q) * front; ball = np.sqrt(np.clip(1 - np.minimum(q, 1) ** 2, 0, 1)); D += np.where(q < 1, .010 + .040 * ball ** .85, 0)
            lid = smooth(.0010, .0028, (Y0 - ey) - er * (.36 - .22 * ((X - ex) * sg / er))) * smooth(1.12, 1.02, q); D += lid * .0062
            D += .0135 * np.exp(-((q - 1.17) / .13) ** 2) * (1 + .5 * (Y0 > ey)); D -= .0030 * np.exp(-((q - .60) / .05) ** 2); D -= .019 * smooth(.37, .27, q)
        for sg in (-1, 1):                                                                       # brows like flames, notched with the chisel
            q, t_ = seg_dist(X, Y0, [(sg * .014, 1.868), (sg * .050, 1.887), (sg * .100, 1.889), (sg * .150, 1.905)]); w = .0175 * (1 - .45 * t_) ; ridge = np.exp(-(q / w) ** 2.4); strokes = np.abs(np.sin((X * sg * 1.0 + (Y0 - 1.88) * 1.5) * 300))
            D += .034 * ridge * (1 - .25 * t_) - .0075 * ridge * smooth(.35, .0, strokes)
        q, t_ = seg_dist(X, Y0, [(0, 1.862), (0.002, 1.79), (0, 1.745)]); w = lerp(.0165, .031, t_ ** 1.5); nose = lerp(.028, .068, t_ ** 1.3) * np.clip(1 - (q / (w * 1.5)) ** 2.4, 0, 1) ** .7
        for cx, cy, rx, ry, h in ((0, 1.738, .043, .037, .090), (-.042, 1.727, .029, .026, .062), (.043, 1.728, .030, .027, .059)):      # a clenched-fist tip with two wings
            q = np.hypot((X - cx) / rx, (Y0 - cy) / ry); nose = np.maximum(nose, h * np.clip(1 - q ** 3.4, 0, 1) ** .42)
        D = np.maximum(D, 0) * (nose > .004) * .35 + D * (nose <= .004) + nose; D -= .010 * np.exp(-(((np.abs(X) - .019) / .009) ** 2 + ((Y0 - 1.708) / .006) ** 2))
        for sg in (-1, 1):                                                                       # folds from nostril to jaw, cheekbones
            q, t_ = seg_dist(X, Y0, [(sg * .066, 1.733), (sg * .110, 1.700), (sg * .131, 1.655), (sg * .118, 1.615)]); D -= .0135 * np.exp(-(q / .0062) ** 2) * (1 - .5 * t_)
            D += .024 * np.exp(-(((X - sg * .124) / .033) ** 2 + ((Y0 - 1.744) / .027) ** 2))
        ym = 1.6575 - .62 * X ** 2 + .10 * X * X * np.sign(X); half = .0285 * np.clip(1 - np.abs(X / .112) ** 5, 0, 1); v = (Y0 - ym); inm = smooth(1.03, .93, np.abs(v) / np.maximum(half, 1e-4)) * (A_ < .112)
        D += .017 * np.exp(-((np.abs(v) - half - .009) / .0085) ** 2) * smooth(.128, .108, A_)     # lips
        px = X + .004 * np.sin(X * 90) + np.where(v > 0, .010, 0); tooth = np.abs((px / .0262 + 50) % 1 - .5) * 2; gap = smooth(.86, .99, tooth); fang = np.exp(-((A_ - .082) / .010) ** 2)
        teeth = .0165 * (1 - gap) * (1 - .35 * tooth ** 2) * smooth(.0005, .0032, np.abs(v)) + .010 * fang * smooth(.004, .010, np.abs(v)); D = D * (1 - inm) + inm * (-.020 + teeth)
        D += .016 * np.exp(-((X / .062) ** 2 + ((Y0 - 1.602) / .017) ** 2))                      # chin knob
        for k, yy in enumerate((1.9005, 1.9085)): q, _ = seg_dist(X, Y0, [(-.05, yy - .004), (0, yy), (.05, yy - .004)]); D -= .003 * np.exp(-(q / .0022) ** 2)
        q = np.hypot(X, (Y0 - 1.856) * 1.0) / .0105; D += .010 * np.sqrt(np.clip(1 - q * q, 0, 1))  # the bead between the brows
        return D * front, inm * front, front
    r = R.copy()
    for _ in range(14): D, inm, _f = features(r * s); r = r * .5 + (R + D * smooth(1.56, 1.59, Y0)) * .5
    X = r * s
    # ears
    for sg in (-1, 1):
        e = (sg * TH - 1.60) * .186; q = np.hypot(e / .027, (Y0 - 1.785) / .066 + e * 5); r += .020 * np.exp(-((q - .82) / .20) ** 2) - .009 * smooth(.6, .2, q) + .012 * np.exp(-((e / .012) ** 2 + ((Y0 - 1.722) / .014) ** 2))
    # flat hewn board for the name
    lim = .1435 + .004 * (n((40, 60), 11, 3) - .5); zmax = lim / np.maximum(c, .05); pan = smooth(.40, .43, Y0) * smooth(1.475, 1.445, Y0) * smooth(.45, .6, c); cut = np.minimum(r, zmax); r = lerp(r, cut, pan); panel = pan * (r > zmax - .0008)
    g = glyph_column(); gh, gw = g.shape; y0, y1 = .455, 1.425; gx = X / (y1 - y0) * gh + gw / 2; gy = (y1 - Y0) / (y1 - y0) * gh; G = ndi.map_coordinates(g, [gy, gx], order=1, mode='constant') * (c > .3)
    Gs = blur(G, 1.4); worn = smooth(.18, .58, n((110, 70), 12, 4) + .08); r -= .0085 * Gs * lerp(.35, 1, worn)
    # crown of the cap: cloth band and gathered lobes
    cap = smooth(1.950, 1.960, Y0); r += cap * (.007 * np.cos(TH * 4 + .6) + .006 * np.cos(TH * 7)) * smooth(.02, .10, R0)
    brim = smooth(1.906, 1.913, Y0) * smooth(1.957, 1.950, Y0); chips = smooth(.60, .85, n((40, 40), 21, 4)); r -= brim * chips * .016; bite = np.exp(-((TH - 1.02) / .20) ** 2); r -= brim * bite * .020
    # adze facets, weathered grain, drying checks
    fac = n((95, 74), 31, 1); r += (fac - .5) * .0075 * (1 - .75 * face) * (1 - .8 * panel); grain = n((230, 3.2), 32, 3); grain2 = n((420, 11), 33, 3); crown = cap * smooth(.183, .150, R0); grain, grain2 = lerp(grain, planar(noise((1024, 1024), (230, 3.2), 34, 3), R0 * s, R0 * c), crown), lerp(grain2, planar(noise((1024, 1024), (420, 11), 35, 3), R0 * s, R0 * c), crown); wear = 1 - .45 * inm
    r += ((grain - .5) * .0030 + (grain2 - .5) * .0052) * wear
    crack = np.zeros((H, W), np.float32); rng = np.random.default_rng(9)
    lines = [(-.60, 1.32, 1.99, .0085), (.50, .10, 1.05, .0075), (-.30, .30, .62, .004), (.20, 1.04, 1.30, .0030), (2.5, .0, 1.9, .012), (-2.2, .2, 1.4, .010), (1.75, .5, 1.62, .008), (-1.5, -.05, .8, .007), (3.0, .9, 1.97, .006), (-2.8, 1.1, 1.85, .006), (.98, 1.52, 1.72, .0032), (-1.05, .7, 1.22, .004), (1.15, -.05, .42, .006)]
    for i, (t0, a, b, w) in enumerate(lines):
        walk = ndi.gaussian_filter1d(rng.normal(0, 1, H), 26); walk = walk / walk.std() * .022 + ndi.gaussian_filter1d(rng.normal(0, 1, H), 5) * .010; walk += np.linspace(0, rng.normal(0, .12), H); k = np.clip((rows - a) / (b - a), 0, 1); env = np.where((rows > a) & (rows < b), np.clip(np.sin(np.pi * k), 0, 1) ** .45, 0) * (.7 + .6 * ndi.gaussian_filter1d(rng.random(H), 14))
        q = np.abs(np.angle(np.exp(1j * (TH - t0 - walk[:, None])))) * np.maximum(R0, .05); ww = (w * env)[:, None] * .5 + 1e-5; crack = np.maximum(crack, smooth(1.35, .45, q / ww) * (env[:, None] > .05))
    r -= crack * .020
    foot = smooth(.26, .02, Y0 + (n(90, 41, 4) - .5) * .22); r -= foot * (.010 * n((60, 24), 42, 4) + .006)
    # rounded log centre line leans a little; the old post has settled
    cx = .016 * np.sin(Y0 * 2.1 + .3) - .010; cz = -.012 + .013 * np.cos(Y0 * 1.9); topy = np.where(R0 < .17, (n(120, 51, 3) - .5) * .02 * (Y0 > 2.0), 0)
    zz = r * c; step = smooth(-.012, .030, zz + (n(70, 52, 3) - .5) * .02); lift = np.clip(Y0 - 1.962, 0, None); yy = Y0 + topy - lift * .66 * step + cap * .030 * smooth(.03, -.02, zz) * smooth(1.96, 2.06, Y0)
    P = np.stack([r * s + cx, yy, zz + cz], -1); aux = dict(Y=Y0, TH=TH, r=r, R0=R0, inm=inm, G=Gs, panel=panel, crack=crack, foot=foot, grain=grain, grain2=grain2, face=face * front, X=X, cap=cap, brim=brim, crown=crown, worn=worn, c=c)
    return P.astype(np.float32), aux


def paint(P, a):
    n = lambda scale, seed, o=4: noise((H, W), scale, seed, o); Y, X = a['Y'], a['X']
    src = tx.ph('rough_wood', 'diffuse', (1024, 1024)); src = src[::-1]; A1 = np.concatenate([src, src])[:H]; A2 = np.roll(A1[:, ::-1], (390, 333), (0, 1)); m = smooth(.42, .58, n((420, 160), 61, 3))[..., None]; w = lerp(A1, A2, m); w = lerp(w, planar(src, a['R0'] * np.sin(a['TH']), a['R0'] * a['c']), a['crown'][..., None]).astype(np.float32); g = tx.gray(w)
    c = lerp(tx.desat(w, .45), np.array([.505, .485, .45], np.float32) * (g / g.mean())[..., None], .45)
    warm = smooth(.35, .85, n((300, 120), 62, 4)); c = lerp(c, c * np.array([1.04, .92, .78], np.float32), (warm * .6)[..., None]); head = smooth(1.54, 1.60, Y) * (1 - a['crown']); c = lerp(c, blur(c.mean(-1), 9)[..., None] * c.mean((0, 1)) / c.mean() + (c - c.mean(-1, keepdims=True)) * .8, (head * .42)[..., None]); c *= (.80 + .34 * lerp(a['grain'], .5, head * .45))[..., None] * (.88 + .22 * a['grain2'])[..., None]
    # surface relief for cavity and pigment retention
    h = a['r'] * 487; cav = tx.cavity(h, (3, 8, 24)); hollow = np.clip((blur(h, 14) - h) / 5, 0, 1); proud = np.clip((h - blur(h, 20)) / 7, 0, 1)
    keep = np.clip(n((150, 80), 63, 5) * 1.0 + hollow * .45 - proud * .30, 0, 1)
    def pig(mask, col, lo, hi, amount): nonlocal c; k = np.clip(mask * smooth(lo, hi, keep) * amount, 0, 1)[..., None]; c = lerp(c, np.array(col, np.float32) * (.62 + .55 * a['grain'])[..., None] * (.8 + .4 * (g / g.mean()))[..., None], k)
    f = a['face']; pig(f * (1 - a['inm']) * smooth(1.57, 1.61, Y), (.41, .175, .115), .36, .72, .72); pig(a['cap'], (.17, .165, .17), .30, .62, .75); pig(a['brim'], (.17, .165, .17), .34, .62, .72)
    for sg in (-1, 1):
        ex, ey, er = sg * .0835 + .001, 1.826 + (.004 if sg < 0 else 0), (.0450 if sg < 0 else .0425); q = np.hypot(X - ex, (Y - ey) * 1.06) / er
        lid = smooth(.0, .002, (Y - ey) - er * (.36 - .22 * ((X - ex) * sg / er))); pig(smooth(1.02, .95, q) * (a['c'] > 0) * (1 - lid), (.61, .575, .49), .30, .68, .72 if sg < 0 else .46); pig(smooth(.42, .34, q) * (a['c'] > 0), (.085, .08, .08), -.6, -.2, 1.); pig(smooth(.70, .60, q) * (a['c'] > 0), (.13, .125, .125), .30, .60, .75); pig(np.exp(-((q - 1.13) / .10) ** 2) * (a['c'] > 0), (.13, .12, .12), .3, .6, .6)
        q, t_ = seg_dist(X, Y, [(sg * .014, 1.868), (sg * .050, 1.887), (sg * .100, 1.889), (sg * .150, 1.905)]); pig(np.exp(-(q / .015) ** 2.4) * (a['c'] > 0), (.13, .12, .12), .26, .58, .85)
    pig(a['inm'], (.67, .63, .53), .22, .6, .75); lip = np.clip(blur(a['inm'], 7) * 2.4, 0, 1) * (1 - a['inm']); pig(lip, (.40, .12, .085), .32, .65, .7)
    ink = np.clip(a['G'] * 1.25, 0, 1) * lerp(.35, 1, a['worn']); pig(ink, (.115, .105, .10), .18, .62, .90); c = lerp(c, c * .80, (ink * .8)[..., None])
    c *= lerp(.44, 1.05, cav)[..., None]; c = lerp(c, np.array([.115, .10, .088], np.float32), (a['crack'] * .88)[..., None])
    # rain streaks, silver bleaching on proud edges
    c = lerp(c, np.array([.60, .59, .56], np.float32) * (.75 + .4 * a['grain'])[..., None], (proud * .34)[..., None]); st = smooth(.5, .9, n((520, 14), 64, 3)); c *= (1 - .22 * st * (1 - a['crown']))[..., None]
    # damp, moss and lichen
    damp = smooth(.55, .0, Y + (n((160, 60), 65, 4) - .5) * .4); c *= lerp(1, .58, damp)[..., None]
    N = normals(P); up = np.clip(N[..., 1], 0, 1); back = smooth(.2, -.8, a['c']); pn = lambda sc, sd, o, own: lerp(own, planar(noise((1024, 1024), sc, sd, o), a['R0'] * np.sin(a['TH']), a['R0'] * a['c']), a['crown']); ms = pn(70, 76, 5, n(70, 66, 5)) * .75 + hollow * .22 + .72 * smooth(.42, .02, Y) + .50 * up * smooth(1.6, 1.95, Y) + .26 * back * smooth(1.5, .2, Y) - a['face'] * .2
    fz = pn(4, 77, 2, noise((H, W), 4, 67, 2)); moss = smooth(.76, .90, ms + (fz - .5) * .16); c = lerp(c, lerp(np.array([.150, .160, .078], np.float32), np.array([.315, .318, .165], np.float32), (fz * .8 + .2 * n(30, 68, 3))[..., None]), (moss * .92)[..., None])
    li = smooth(.79, .84, pn(46, 79, 5, n(46, 69, 5)) + (fz - .5) * .15 + .05 * back) * .7 * (1 - a['face'] * .7); c = lerp(c, np.array([.56, .58, .50], np.float32) * (.75 + .4 * fz)[..., None], li[..., None])
    soil = smooth(.13, .0, Y + (fz - .5) * .05); c = lerp(c, np.array([.20, .165, .125], np.float32) * (.7 + .6 * fz)[..., None], (soil * .8)[..., None])
    micro = (a['grain'] - .5) * 1.8 + moss * (blur(moss, 4) * 3 + fz * 2.6) + li * 1.2; rough = np.clip(.80 + .10 * a['grain'] + .10 * moss - .10 * damp * (1 - moss), 0, 1)
    return np.clip(c, 0, 1), micro, rough


def normals(P):
    du = np.roll(P, -1, 1) - np.roll(P, 1, 1); dv = np.gradient(P, axis=0); n = np.cross(dv, du); n = -n if (n[..., 0] * P[..., 0] + n[..., 2] * P[..., 2]).mean() < 0 else n; return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)


def lowpoly(P, target, brow=1.50, body=(30, 26)):
    """Head: dense grid; shaft: coarse rings stitched below it; then one quadric decimation over both.
    Returns vertices, triangles and grid uvs (v up)."""
    split_ = int(np.argmin(np.abs(P[:, W // 2, 1] - brow))); hr = np.unique(np.r_[np.arange(split_, H, 6), H - 1]); hc = np.arange(0, W, 6); V, F, U = [], [], []; base = 0
    def grid(rows, cols):
        nonlocal base
        src = np.stack([ndi.gaussian_filter(P[..., k], ((9, 9) if rows[1] - rows[0] > 6 else (2.6, 2.6)), mode=('nearest', 'wrap')) for k in range(3)], -1); V.append(src[rows][:, cols].reshape(-1, 3)); r, c = len(rows), len(cols); uu = np.r_[(cols + .5) / W, 1 + .5 / W]; vv = (rows + .5) / H; o = base
        for i in range(r - 1):
            for j in range(c): q = (j + 1) % c; F.append((o + i * c + j, o + i * c + q, o + (i + 1) * c + q, o + (i + 1) * c + j)); U.append([(uu[j], vv[i]), (uu[j + 1], vv[i]), (uu[j + 1], vv[i + 1]), (uu[j], vv[i + 1])])
        base += r * c; return o, r, c, uu, vv
    bc = np.round(np.arange(body[1]) * W / body[1]).astype(int); br = np.round(np.linspace(0, 1, body[0]) ** .92 * (split_ - 14)).astype(int); o1, r1, c1, u1, v1 = grid(br, bc); o2, r2, c2, u2, v2 = grid(hr, hc)
    lo, hi = o1 + (r1 - 1) * c1, o2; i = j = 0                          # stitch the coarse ring to the dense one
    while i < c1 or j < c2:
        if j < c2 and (i >= c1 or u2[j + 1] <= u1[i + 1]): F.append((lo + i % c1, hi + (j + 1) % c2, hi + j % c2)); U.append([(u1[i], v1[-1]), (u2[j + 1], v2[0]), (u2[j], v2[0])]); j += 1
        else: F.append((lo + i % c1, lo + (i + 1) % c1, hi + j % c2)); U.append([(u1[i], v1[-1]), (u1[i + 1], v1[-1]), (u2[j], v2[0])]); i += 1
    V = np.vstack(V); V[-c2:] = V[-c2:].mean(0); me = bpy.data.meshes.new('p'); me.from_pydata(V.tolist(), [], F); l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.array([q for w in U for q in w], np.float32).ravel()); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free()      # closes the crown
    ob = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(ob)
    n = sum(len(f) - 2 for f in F); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = target / n; m.use_collapse_triangulate = True; apply_mods(ob); me = ob.data
    v = np.array([p.co for p in me.vertices]); u = np.array([q.uv for q in me.uv_layers[0].data]); f = [tuple(p.vertices) for p in me.polygons]; w = [u[list(p.loop_indices)] for p in me.polygons]; bpy.data.objects.remove(ob); return v, f, w


def corner_normals(N, f, w):
    """Normals of the smoothed sculpt at each corner, continuous across the seam."""
    Ns = ndi.gaussian_filter(N, (7, 7, 0), mode=('nearest', 'wrap', 'nearest')); Ns /= np.linalg.norm(Ns, axis=-1, keepdims=True); out = []
    for uv in w: out.append([Ns[min(H - 1, max(0, int(q[1] * H))), int(q[0] * W) % W] for q in uv])
    return out


def bake(P, micro, v, f, w, nor):
    """Tangent-space normal map against the low mesh, with the same derivative frame as the runtime shader."""
    S = np.stack([ndi.gaussian_filter(P[..., k], 1.5, mode=('nearest', 'wrap')) for k in range(3)], -1); fm = (smooth(1.55, 1.60, P[..., 1]) * .85)[..., None]; N = lerp(normals(P), normals(S), fm); N /= np.linalg.norm(N, axis=-1, keepdims=True); mh = micro / 487; gx = np.gradient(mh, axis=1); gy = np.gradient(mh, axis=0); du = (np.roll(P, -1, 1) - np.roll(P, 1, 1)) / 2; dv = np.gradient(P, axis=0); lu = (du ** 2).sum(-1, keepdims=True) + 1e-9; lv = (dv ** 2).sum(-1, keepdims=True) + 1e-9
    N = N - du / lu * gx[..., None] - dv / lv * gy[..., None]; N /= np.linalg.norm(N, axis=-1, keepdims=True); out = np.zeros((H, W, 3), np.float32); out[..., 2] = 1; cov = np.zeros((H, W), bool)
    for fc, uv, nn in zip(f, w, nor):
        q = uv * (W, H) - .5; p = v[list(fc)]; nn = np.array(nn); x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 2; xs, ys = np.meshgrid(np.arange(x0, x1), np.arange(max(0, y0), min(H, y1))); e1, e2 = q[1] - q[0], q[2] - q[0]; det = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(det) < 1e-9 or xs.size == 0: continue
        dx, dy = xs - q[0][0], ys - q[0][1]; b1 = (dx * e2[1] - dy * e2[0]) / det; b2 = (e1[0] * dy - e1[1] * dx) / det; b0 = 1 - b1 - b2; ins = (b0 > -.02) & (b1 > -.02) & (b2 > -.02)
        if not ins.any(): continue
        n = b0[ins][:, None] * nn[0] + b1[ins][:, None] * nn[1] + b2[ins][:, None] * nn[2]; n /= np.linalg.norm(n, axis=1)[:, None]
        P1, P2 = p[1] - p[0], p[2] - p[0]; Tu = (P1 * e2[1] - P2 * e1[1]) / det; Tv = (P2 * e1[0] - P1 * e2[0]) / det   # dP/du, dP/dv (per px), v grows up like the runtime uv
        q1p = np.cross(Tv, n); q0p = np.cross(n, Tu); T, B = q1p, q0p; T = q1p; B = q0p; sc = 1 / np.sqrt(np.maximum((T * T).sum(1), (B * B).sum(1)) + 1e-18)[:, None]; T, B = T * sc, B * sc
        yy, xx = ys[ins], xs[ins] % W; hi = N[yy, xx]; M = np.stack([T, B, n], 2); t = np.linalg.solve(M + np.eye(3) * 1e-6, hi[..., None])[..., 0]; t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; t[:, 2] = np.maximum(t[:, 2], .15); out[yy, xx] = t; cov[yy, xx] = True
    if (~cov).any(): i = ndi.distance_transform_edt(~cov, return_distances=False, return_indices=True); out = out[i[0], i[1]]
    out /= np.linalg.norm(out, axis=-1, keepdims=True); return out * .5 + .5


def make():
    P, a = sculpt(); c, micro, rough = paint(P, a); reset(); N = normals(P); res = {}
    for lod, tgt, bd in ((0, 5900, (30, 26)), (1, 1160, (9, 12))):
        v, f, w = lowpoly(P, tgt, body=bd); nor = corner_normals(N, f, w); res[lod] = (v, f, w, nor)
        if lod == 0: nm = bake(P, micro, v, f, w, nor)
    pickle.dump(res, open(CACHE, 'wb'))
    flip = lambda q: q[::-1]       # row 0 = top
    tx.save('post_color', flip(c)); tx.save('post_normal', flip(nm)); tx.save('post_orm', flip(tx.orm(rough)))


def g_jangseung(lod):
    v, f, w, nor = pickle.load(open(CACHE, 'rb'))[lod]; u0, v0, u1, v1 = cell('post', 0); g = Geo(); g.add(v, f, [[(u0 + (q[0]) * (u1 - u0), v0 + q[1] * (v1 - v0)) for q in uv] for uv in w], 'RB_wood_post', 1., nor)
    # the hat's side flaps: rounded wooden paddles pegged into the crown, one of them snapped off short
    rng = np.random.default_rng(4); sec = [(1, 0), (.72, 1), (-.72, 1), (-1, 0), (-.72, -1), (.72, -1)] if not lod else [(1, 0), (0, 1), (-1, 0), (0, -1)]; m = len(sec)
    uv = lambda p: (u0 + (.200 + (p[1] - 1.99) * .85) * (u1 - u0), v0 + (.515 + (abs(p[0]) - .12) * .47) * (v1 - v0))
    for sg, xs in ((-1, (0, .30, .55, .78, .94, 1.) if not lod else (0, .62, 1.)), (1, (0, .22, .42, .56, .62) if not lod else (0, .6))):
        V = []; cut = sg > 0
        for i, t in enumerate(xs):
            hw = .019 + .023 * math.sin(min(1, t / .72) * 1.571) ** 2 if t < .72 else .042 * math.sqrt(max(.05, 1 - ((t - .72) / .285) ** 2)); th = .0125 * (1 if t < .9 else .7)
            for e, z in sec: V.append((sg * (.128 + .115 * t + (.010 * math.sin(e * 9 + z * 4) if cut and i == len(xs) - 1 else 0)), 1.990 + e * hw + .014 * t, -.080 - .020 * t + z * th))
        n = len(xs) - 1; F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n) for j in range(m)]; V += V[-m:]; F.append(tuple(range((n + 1) * m, (n + 2) * m)))
        V = np.array(V); g.merge(orient(Geo().add(V, F, [[uv(V[k]) for k in q] for q in F], 'RB_wood_post', .92)))
    g.move((0, 0, .030)); return g


ALL = dict(jangseung=g_jangseung)
BUDGET = dict(jangseung=(6000, 1200))
AO = dict(jangseung=dict(weighted=False, sharp=180, reach=.35))

if __name__ == '__main__': make()

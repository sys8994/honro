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
PROFILE = [(-.05, .214), (.03, .205), (.10, .193), (.22, .181), (.42, .172), (.70, .165), (1.0, .160), (1.35, .157), (1.485, .152), (1.525, .137), (1.555, .137), (1.585, .160), (1.63, .176), (1.72, .186), (1.82, .186),
           (1.890, .182), (1.900, .186), (1.905, .203), (1.932, .205), (1.939, .195), (1.990, .187), (1.999, .178), (2.003, .147), (2.012, .142), (2.052, .137), (2.067, .128), (2.075, .100), (2.077, .050), (2.078, .0005)]


def cells(x, y, sx, sy, seed):
    """Flat chisel facets: Voronoi cells of size sx, sy (metres) with a random tilt each; returns relief in -1..1."""
    rng = np.random.default_rng(seed); nx, ny = int(2.6 / sx), int(2.3 / sy); J = rng.uniform(.1, .9, (nx, ny, 2)); K = rng.normal(0, .5, (nx, ny, 2)); C = rng.uniform(-.25, .25, (nx, ny)); u, v = (x + 1.3) / sx, (y + .1) / sy; i0, j0 = np.floor(u).astype(int), np.floor(v).astype(int); best = np.full(x.shape, 9., np.float32); out = np.zeros(x.shape, np.float32)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            i, j = np.clip(i0 + di, 0, nx - 1), np.clip(j0 + dj, 0, ny - 1); q = J[i, j]; dx, dy = u - i - q[..., 0], v - j - q[..., 1]; d = dx * dx + dy * dy; m = d < best; k = K[i, j]; best = np.where(m, d, best); out = np.where(m, C[i, j] + k[..., 0] * dx + k[..., 1] * dy, out)
    return out.astype(np.float32)


def solid(P, scale, seed, o=3):
    """3D noise in metres sampled at the carved surface, 0..1: nothing stretches over the forms."""
    return np.clip(.5 + .62 * st.fbm((P / np.asarray(scale, np.float32)).astype(np.float32), seed, o), 0, 1)


def seg_dist(x, y, pts):
    """Distance to a polyline and the running parameter 0..1 at the closest point."""
    d = np.full(x.shape, 9., np.float32); t = np.zeros_like(d); p = np.asarray(pts, float); n = len(p) - 1
    for i in range(n):
        a, b = p[i], p[i + 1]; ab = b - a; k = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1]) / (ab @ ab), 0, 1); q = np.hypot(x - a[0] - k * ab[0], y - a[1] - k * ab[1]); m = q < d; d = np.where(m, q, d); t = np.where(m, (i + k) / n, t)
    return d.astype(np.float32), t.astype(np.float32)


def glyph_column():
    """天下大將軍 cut stroke by stroke with a chisel: every sign has its own size, lean and offset; edges are ragged."""
    im = tx.load(f'{WORK}/glyph/post.png', mode='L'); ys, xs = np.where(im > .5); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; rows = im.max(1) > .4; e = np.flatnonzero(np.diff(np.r_[0, rows, 0])); runs = [[a, b] for a, b in zip(e[::2], e[1::2])]; pitch = im.shape[0] / 5
    out = np.zeros((int(im.shape[0] * 1.02) + 60, im.shape[1] + 120), np.float32); rng = np.random.default_rng(12)
    for i, (sc, an, dx, dy) in enumerate(((1.08, -4, 6, 0), (1.00, 5, -12, 2), (1.10, -2, 9, -10), (1.04, 3.0, -4, -4), (1.17, -2, 4, -4))):
        c = im[int(i * pitch):int((i + 1) * pitch)]; c = np.pad(c, 20); c = ndi.rotate(ndi.zoom(c, (sc * rng.uniform(.92, 1.04), sc), order=1), an, reshape=False, order=1); h, w = c.shape; cy, cx = int((i + .5) * pitch + 30 + dy), out.shape[1] // 2 + dx; y0, x0 = max(0, cy - h // 2), max(0, cx - w // 2); c = c[:out.shape[0] - y0, :out.shape[1] - x0]; q = out[y0:y0 + c.shape[0], x0:x0 + c.shape[1]]; np.maximum(q, c, out=q)
    h, w = out.shape; y, x = np.mgrid[0:h, 0:w].astype(np.float32); m = ndi.map_coordinates(out, [y + (noise((h, w), 90, 1, 3) - .5) * 34, x + (noise((h, w), 90, 2, 3) - .5) * 30], order=1); k = smooth(.56, .64, y / h); f = lerp(blur(m, 5, False), blur(m, 2, False) * 1.05, k) + ((noise((h, w), 26, 3, 3) - .5) * .42 + (noise((h, w), 9, 4, 2) - .5) * .16) * (1 - .62 * k)
    return smooth(.34, .54, f)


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
    # the hat: a carved official's cap (사모), squarish, a low front step and a taller rear one that ends in a flat saw cut
    crown = smooth(.099, .091, R0) * (Y0 > 2.05); hatm = smooth(1.899, 1.906, Y0); brim = hatm * smooth(1.944, 1.936, Y0); cap = smooth(1.936, 1.944, Y0); tier = smooth(1.9975, 2.004, Y0); sq = (np.abs(c) ** 3.4 + np.abs(s) ** 3.4) ** (-1 / 3.4); r = r * lerp(1, .95 * sq, hatm * (1 - crown * .5))
    B = np.stack([r * s, Y0, r * c], -1); chips = smooth(.60, .82, solid(B, .045, 21)); bite = np.exp(-((TH - .98) / .13) ** 2) + .8 * np.exp(-((TH + 2.35) / .12) ** 2); r = r - brim * (chips * .007 + bite * .011) - cap * (1 - crown) * (.016 * np.exp(-(((TH + .72) / .20) ** 2 + ((Y0 - 2.068) / .016) ** 2)) + .012 * np.exp(-(((TH - .75) / .16) ** 2 + ((Y0 - 1.990) / .012) ** 2)))
    root = smooth(.24, .0, Y0); r = r + root * (.010 * np.cos(4 * TH + .7) + .007 * np.cos(7 * TH))
    B = np.stack([r * s, Y0, r * c], -1).astype(np.float32); g = glyph_column(); gh, gw = g.shape; y0, y1 = .425, 1.430; gx = X / (y1 - y0) * gh + gw / 2; gy = (y1 - Y0) / (y1 - y0) * gh; G = ndi.map_coordinates(g, [gy, gx], order=1, mode='constant') * (c > .3)
    worn = np.maximum(smooth(.30, .52, solid(B, (.075, .13, .075), 12, 4) + .04 * np.sin(Y0 * 11)), .80 * smooth(.88, .80, Y0)); dep = ndi.distance_transform_edt(G > .5); V = np.clip(dep / 9., 0, 1); r = r - (.0105 * V + .0022 * blur(G, 1.2)) * lerp(.20, 1, worn) * (.65 + .7 * solid(B, .05, 13, 2))
    # solid wood: growth rings around the pith and fibres along the trunk, so that the figure bends round every carved form
    fibre = lerp(solid(B, (.0060, .16, .0060), 32), solid(B, (.0035, .05, .0035), 34, 2), .35); streak = solid(B, (.022, .42, .022), 33); ring = (np.hypot(B[..., 0] - .012, B[..., 2] + .008) + .012 * (solid(B, (.12, .55, .12), 35, 2) - .5)) / .0068; fr = ring % 1; late = smooth(.45, .86, fr) * smooth(1.0, .94, fr)
    fac = n((95, 74), 31, 1); hd = smooth(1.28, 1.56, Y0 + (solid(B, (.05, .3, .05), 38, 2) - .5) * .16); r = r + (fac - .5) * .0075 * (1 - .75 * face) * (1 - .8 * panel) * (1 - crown); wear = (1 - .45 * inm) * (1 - crown); r = r + ((fibre - .5) * .0032 + (streak - .5) * .0050 + late * .0003 * (.35 + .65 * hd)) * wear; facet = cells(TH * .18, Y0, .021, .044, 51) * (.55 + .45 * smooth(1.60, 1.56, Y0) + .35 * hatm) * hd * (1 - .75 * front * smooth(1.62, 1.66, Y0) * smooth(1.90, 1.88, Y0) * smooth(.35, .75, c)) * (1 - crown); r = r + facet * .0034 * wear
    crack = np.zeros((H, W), np.float32); rng = np.random.default_rng(9)
    lines = [(-.62, 1.30, 2.10, .0085, 1.), (.50, .10, 1.05, .0075, 1.), (-.30, .30, .80, .0045, 1.), (.17, .98, 1.36, .0040, 1.), (2.5, -.05, 1.9, .017, 2.6), (-2.2, .1, 1.45, .013, 2.), (1.75, .5, 1.62, .012, 2.2), (-1.42, -.05, .95, .012, 2.4), (3.0, .9, 2.10, .010, 1.6), (-2.8, 1.1, 1.85, .006, 1.), (.98, 1.52, 1.72, .0032, 1.), (-1.05, .7, 1.22, .005, 1.), (1.15, -.05, .52, .010, 2.2), (.12, 1.95, 2.10, .006, 1.2), (1.9, 1.94, 2.10, .008, 1.5)]; depth = np.zeros((H, W), np.float32)
    for i, (t0, a, b, w, dk) in enumerate(lines):
        walk = ndi.gaussian_filter1d(rng.normal(0, 1, H), 26); walk = walk / walk.std() * .022 + ndi.gaussian_filter1d(rng.normal(0, 1, H), 5) * .010; walk += np.linspace(0, rng.normal(0, .12), H); k = np.clip((rows - a) / (b - a), 0, 1); env = np.where((rows > a) & (rows < b), np.clip(np.sin(np.pi * k), 0, 1) ** .45, 0) * (.7 + .6 * ndi.gaussian_filter1d(rng.random(H), 14))
        if b > 2.09: env = np.where(k > .5, .9 + 0 * env, env) * (rows > a)
        q = np.abs(np.angle(np.exp(1j * (TH - t0 - walk[:, None])))) * np.maximum(R0, .02); ww = (w * env)[:, None] * .5 + 1e-5; z = smooth(1.35, .35, q / ww) * (env[:, None] > .05) * smooth(.012, .05, R0); crack = np.maximum(crack, z); depth = np.maximum(depth, z * .018 * dk)
    r = r - depth * (1 - crown); foot = smooth(.26, .02, Y0 + (n(90, 41, 4) - .5) * .22); r = r - foot * (.010 * n((60, 24), 42, 4) + .006)
    # the trunk grew with a bend and has settled out of plumb; the neck stays where the soul knot hangs
    cz_ = -.024 * tier; cx = -.0176 + .046 * np.sin(np.pi * (Y0 - 1.59) / 1.95); cz = -.025 + .018 * np.sin(np.pi * (Y0 - 1.59) / 2.4) + cz_
    x, z = r * s, r * c; end = (np.hypot(x - .012, z + .008) + .005 * (solid(B, .05, 36, 2) - .5)) / .0070; fe = end % 1; elate = smooth(.45, .86, fe) * smooth(1.0, .94, fe)
    yy = Y0 + cap * (.035 * x - .07 * z) * smooth(1.945, 2.04, Y0) + brim * .004 * np.sin(2 * TH + .9) - crown * (depth * .55 + .0016 * (1 - elate) + .0035 * solid(B, .03, 37, 2))
    P = np.stack([x + cx, yy, z + cz], -1); aux = dict(Y=Y0, TH=TH, r=r, R0=R0, inm=inm, G=G * smooth(.0, .5, V + .3), panel=panel, crack=crack, foot=foot, grain=fibre, grain2=streak, late=late, facet=facet, elate=elate, face=face * front, X=X, cap=cap, brim=brim, crown=crown, worn=worn, c=c, hd=hd, B=np.stack([x, yy, z], -1).astype(np.float32))
    return P.astype(np.float32), aux


def paint(P, a):
    n = lambda scale, seed, o=4: solid(a['B'], np.asarray(scale) / 860., seed, o); Y, X = a['Y'], a['X']; K = lambda *q: np.array(q, np.float32); N = normals(P); up = np.clip(N[..., 1], 0, 1)
    src = tx.ph('rough_wood', 'diffuse', (1024, 1024)); src = src[::-1]; A1 = np.concatenate([src, src])[:H]; A2 = np.roll(A1[:, ::-1], (390, 333), (0, 1)); m = smooth(.42, .58, noise((H, W), (420, 160), 61, 3))[..., None]; w = lerp(A1, A2, m); g = tx.gray(w)
    photo = lerp(tx.desat(w, .45), K(.505, .485, .45) * (g / g.mean())[..., None], .45); carved = K(.500, .468, .420) * (.66 + .42 * a['grain'] + .26 * a['grain2'])[..., None] * (lerp(1., .95, 1 - a['late']) * (1 + .13 * a['facet']))[..., None]; end = K(.455, .425, .385) * (.84 + .30 * n(9, 81, 2))[..., None] * lerp(.70, 1.06, a['elate'])[..., None]
    c = lerp(photo * (.86 + .20 * a['grain'] + .12 * a['grain2'])[..., None], carved, a['hd'][..., None]); c = lerp(c, end, a['crown'][..., None]); warm = smooth(.40, .75, n((90, 260, 90), 62)); c = lerp(c, c * K(1.04, .92, .78), (warm * .6)[..., None])
    h = a['r'] * 860 * .57; cav = tx.cavity(h, (3, 8, 24)); hollow = np.clip((blur(h, 14) - h) / 5, 0, 1) * (1 - a['crown']); proud = np.clip((h - blur(h, 20)) / 7, 0, 1) * (1 - a['crown']); keep = np.clip(n((60, 100, 60), 63, 4) + hollow * .45 - proud * .30, 0, 1)
    def pig(mask, col, lo, hi, amount): nonlocal c; k = np.clip(mask * smooth(lo, hi, keep) * amount, 0, 1)[..., None]; c = lerp(c, K(*col) * (.66 + .40 * a['grain'] + .06 * a['late'] + .10)[..., None], k)
    f = a['face']; pig(f * (1 - a['inm']) * smooth(1.57, 1.61, Y), (.43, .185, .120), .36, .72, .72); hat = np.maximum(a['cap'] * (1 - a['crown']), a['brim']); pig(hat, (.150, .142, .145), .22, .60, .86);
    for sg in (-1, 1):
        ex, ey, er = sg * .0835 + .001, 1.826 + (.004 if sg < 0 else 0), (.0450 if sg < 0 else .0425); q = np.hypot(X - ex, (Y - ey) * 1.06) / er
        lid = smooth(.0, .002, (Y - ey) - er * (.36 - .22 * ((X - ex) * sg / er))); pig(smooth(1.02, .95, q) * (a['c'] > 0) * (1 - lid), (.61, .575, .49), .30, .68, .72 if sg < 0 else .46); pig(smooth(.42, .34, q) * (a['c'] > 0), (.105, .098, .095), -.6, -.2, .9); pig(smooth(.70, .60, q) * (a['c'] > 0), (.16, .15, .145), .30, .60, .65)
        q, t_ = seg_dist(X, Y, [(sg * .014, 1.868), (sg * .050, 1.887), (sg * .100, 1.889), (sg * .150, 1.905)]); pig(np.exp(-(q / .015) ** 2.4) * (a['c'] > 0), (.15, .14, .135), .26, .58, .8)
    pig(a['inm'], (.67, .63, .53), .22, .6, .75); lip = np.clip(blur(a['inm'], 7) * 2.4, 0, 1) * (1 - a['inm']); pig(lip, (.40, .12, .085), .32, .65, .7)
    # ink survives only at the bottom of the deeper cuts
    pig(a['G'] * smooth(.25, .8, a['worn']) * smooth(.36, .58, n(26, 82, 3) + .12 * a['worn']), (.165, .150, .140), -.2, .3, .88)
    c *= lerp(.56, 1.04, cav)[..., None]; c = lerp(c, K(.115, .10, .088), (a['crack'] * .88)[..., None])
    c = lerp(c, K(.60, .59, .56) * (.75 + .4 * a['grain'])[..., None], (proud * .30)[..., None]); st_ = smooth(.55, .85, solid(a['B'], (.016, .7, .016), 64)); c *= (1 - .20 * st_ * (1 - a['crown']))[..., None]          # silvered edges, rain streaks
    damp = smooth(.55, .0, Y + (n(120, 65, 3) - .5) * .4); c *= lerp(1, .60, damp)[..., None]; back = smooth(.2, -.8, a['c']); fz = np.clip(.5 + .30 * st.vnoise(a['B'] * 330, 301) + .18 * st.vnoise(a['B'] * 610, 302) + .40 * st.fbm(a['B'] * 95, 303, 2), 0, 1)
    ms = n(95, 76, 4) * .80 + hollow * .10 + .62 * smooth(.40, .02, Y) + up * smooth(1.88, 1.93, Y) * (.12 + .30 * back) + .16 * back * smooth(1.5, .2, Y) - a['face'] * .2; moss = smooth(.76, .90, ms + (fz - .5) * .16); c = lerp(c, lerp(K(.150, .160, .078), K(.40, .395, .195), (fz ** 1.3)[..., None]), (moss * .92)[..., None])
    li = smooth(.76, .81, n(52, 79, 4) + (fz - .5) * .12 + .05 * back) * .65 * (1 - a['face'] * .7); c = lerp(c, K(.55, .565, .49) * (.75 + .4 * fz)[..., None], li[..., None])
    soil = smooth(.13, .0, Y + (fz - .5) * .05); c = lerp(c, K(.20, .165, .125) * (.7 + .6 * fz)[..., None], (soil * .8)[..., None])
    micro = (a['grain'] - .5) * 2.0 + moss * (blur(moss, 4) * 3 + fz * 3.) + li * 1.0 + a['crown'] * a['elate'] * 1.2; rough = np.clip(.80 + .10 * a['grain'] + .10 * moss - .10 * damp * (1 - moss), 0, 1)
    return np.clip(c, 0, 1), micro, rough


def normals(P):
    du = np.roll(P, -1, 1) - np.roll(P, 1, 1); dv = np.gradient(P, axis=0); n = np.cross(dv, du); n = -n if (n[..., 0] * P[..., 0] + n[..., 2] * P[..., 2]).mean() < 0 else n; return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)


def lowpoly(P, target, brow=1.50, body=(30, 26), bl=(9, 9)):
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
    for lod, tgt, bd, bl in ((0, 5780, (56, 92), (5, 3)), (1, 1120, (9, 12), (9, 9))):
        v, f, w = lowpoly(P, tgt, body=bd, bl=bl); nor = corner_normals(N, f, w); res[lod] = (v, f, w, nor)
        if lod == 0: nm = bake(P, micro, v, f, w, nor)
    pickle.dump(res, open(CACHE, 'wb'))
    flip = lambda q: q[::-1]       # row 0 = top
    tx.save('post_color', flip(c)); tx.save('post_normal', flip(nm)); tx.save('post_orm', flip(tx.orm(rough)))


def wing(L, h, sg, rng, broken, lod, uvc):
    """Side wing of the cap: a thin leaf of wood let into the back corner; both have lost their ends."""
    X = np.array([-.03, .3, .75, 1.]) * L if not lod else np.array([-.03, 1.]) * L; V, F, U = [], [], []; n = 6 if not lod else 4
    for i, x in enumerate(X):
        k = h * (.62 + .38 * math.sin(min(1., max(0, x / .075)) * 2.4)); th = .010 * (1 - .25 * i / len(X)); sec = [(-k, -th * .5), (-k, th * .5), (0, th * .72), (k, th * .5), (k, -th * .5), (0, -th * .72)] if n == 6 else [(-k, -th * .5), (-k, th * .5), (k, th * .5), (k, -th * .5)]
        for j, (y, z) in enumerate(sec): jag = (broken * (.55 * (y / h) + rng.uniform(-.35, .35)) * .022 if i == len(X) - 1 else 0); V.append((x + jag, y + .10 * x + rng.normal(0, .0008), z - .9 * x * x))
    m = len(X); uv = lambda q: (uvc[0] + V[q][1] * 1.0, uvc[1] + V[q][0] * .55 + .02 * ((q % n) > n // 2))
    for i in range(m - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    F += [tuple(range((m - 1) * n, m * n)), tuple(range(n))[::-1]]; U = [[uv(q) for q in f] for f in F]; g = orient(Geo().add(np.array(V), F, U, 'RB_wood_post', .62)); R = np.diag([float(sg), 1., 1.]); q = Geo().merge(g, R); return orient(q) if sg < 0 else q


def g_jangseung(lod):
    v, f, w, nor = pickle.load(open(CACHE, 'rb'))[lod]; u0, v0, u1, v1 = cell('post', 0); g = Geo(); g.add(v, f, [[(u0 + (q[0]) * (u1 - u0), v0 + q[1] * (v1 - v0)) for q in uv] for uv in w], 'RB_wood_post', 1., nor); rng = np.random.default_rng(21)
    for sg, L, h, b in ((-1, .078, .027, .7), (1, .050, .025, 1.3)): g.merge(wing(L, h, sg, rng, b, lod, (u0 + .04 * (u1 - u0), v0 + (.40 if sg < 0 else .33) * (v1 - v0))), rot((0, 0, 1), -4 * sg) @ rot((0, 1, 0), 10 * sg), (.006 + sg * .172, 1.966, -.098))
    g.move((0, 0, .030)); return g


ALL = dict(jangseung=g_jangseung)
BUDGET = dict(jangseung=(6000, 1200))
AO = dict(jangseung=dict(weighted=False, sharp=180, reach=.35))

if __name__ == '__main__': make()

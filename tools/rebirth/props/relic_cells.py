"""Right half of the relic sheet. Every function returns (colour, normal, orm) for its cell size."""
from texlib import *
from PIL import ImageDraw, ImageFilter
import math

K = lambda *c: np.array(c, np.float32)
fin = lambda c, h, r, k=1.: (np.clip(c, 0, 1), normal_from_height(h, False, k), orm(np.broadcast_to(np.asarray(r, np.float32), h.shape)))
nz = lambda s, sc, seed, o=4: noise(s, sc, seed, o, wrap=False)


def polyline(d, P, w0, w1, fill=255):
    """Tapering stroke through the points P on a PIL canvas."""
    P = np.asarray(P, float); n = len(P)
    for i in range(n - 1):
        w = w0 + (w1 - w0) * i / max(1, n - 2); t = P[i + 1] - P[i]; t = t / (np.hypot(*t) + 1e-9); q = np.array([-t[1], t[0]]) * w / 2; r = np.array([-t[1], t[0]]) * (w0 + (w1 - w0) * (i + 1) / max(1, n - 2)) / 2; d.polygon([tuple(v) for v in (P[i] - q, P[i] + q, P[i + 1] + r, P[i + 1] - r)], fill=fill); d.ellipse([P[i][0] - w / 2, P[i][1] - w / 2, P[i][0] + w / 2, P[i][1] + w / 2], fill=fill)


def wall(h, w):
    """Lime-washed clay wall, 600 px/m: soft trowel relief, a few straight cracks, water stains from the eaves,
    plaster fallen off the wet foot down to clay and split laths."""
    rng = np.random.default_rng(18); y, x = np.mgrid[0:h, 0:w].astype(np.float32); a = nz((h, w), 190, 1, 5); b = nz((h, w), 34, 2, 4); f = nz((h, w), 4, 3, 2); k = 3
    trowel = nz((h, w), (26, 130), 4, 3) * .6 + np.roll(nz((h, w), (130, 30), 5, 3), 40, 1) * .4; c = K(.690, .655, .580) * (.84 + .16 * a + .07 * b + .05 * f + .06 * trowel)[..., None]; hh = a * 14 + trowel * 6 + b * 2 + f * .8
    # cracks run from corners and laths, nearly straight, and thin out; some send off a branch
    im = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(im)
    def crack(p, an, L, w0, br=1):
        P = [np.array(p, float)]; n = int(L / 9)
        for i in range(n):
            an += rng.normal(0, .17) + (rng.choice((-.5, .5)) if rng.random() < .05 else 0); P.append(P[-1] + 9 * np.array([math.cos(an), math.sin(an)]))
            if br and rng.random() < .045 and i > 4: crack(P[-1], an + rng.choice((-1, 1)) * rng.uniform(.5, 1.0), L * rng.uniform(.15, .35), w0 * .55, 0)
        polyline(d, np.array(P) * k, w0 * k, .35 * k)
    for p, an, L, w0 in (((0, 40), .75, 330, 2.6), ((1023, 170), 2.7, 300, 2.3), ((372, 0), 1.45, 270, 2.2), ((700, 0), 1.9, 190, 1.7), ((250, 470), -.9, 210, 1.9), ((900, 560), -1.9, 260, 2.2), ((520, 520), -.35, 170, 1.6), ((610, 236), .15, 130, 1.3)): crack(p, an, L, w0)
    cr = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; slight = blur(cr, 3.5, False)
    # water has run in under the eaves: tongues with a tide line
    st = np.zeros((h, w), np.float32); tide = np.zeros_like(st); wx = (nz((h, w), 70, 21, 4) - .5) * 80; wy = (nz((h, w), 60, 22, 4) - .5) * 110
    for cx, ww, L in ((120, 78, 330), (335, 44, 190), (560, 120, 250), (838, 60, 400), (985, 70, 210)): e = np.hypot((x + wx - cx) / ww, np.maximum(0, y + wy) / L); m = smooth(1.08, .84, e); st = np.maximum(st, m * (.55 + .45 * smooth(L, 0, y))); tide = np.maximum(tide, np.exp(-((e - .95) / .05) ** 2) * smooth(-10, 60, y))
    st *= .55 + .7 * nz((h, w), (150, 26), 23, 3); c = lerp(c, c * K(.70, .635, .545), (np.clip(st, 0, 1) * .50)[..., None]); c *= (1 - .10 * tide * (.2 + 1.0 * b))[..., None]
    # only the back wall shows the first 130 columns: a leak has opened the corner, below it an old mend in yellower clay
    pm = (np.abs((x - 66 + (b - .5) * 40) / 56) ** 2.6 + np.abs((y - 322 + (a - .5) * 90) / 108) ** 2.6) ** (1 / 2.6); mend = smooth(1.06, .94, pm); c = lerp(c, K(.585, .505, .385) * (.80 + .25 * nz((h, w), (14, 50), 24, 3) + .14 * f)[..., None], (mend * .80)[..., None]); hh += mend * (3 + nz((h, w), (12, 40), 25, 3) * 5); c *= (1 - .16 * np.exp(-((pm - 1.) / .05) ** 2))[..., None]
    # foot: plaster gone, clay body, laths where it is deepest
    v = y / h; e = nz((h, w), 105, 7, 5) * .75 + .72 * smooth(.66, 1.02, v) + .15 * np.exp(-(((x - 130) / 110) ** 2 + ((y - 560) / 120) ** 2)); chip = (b - .5) * .06; e = np.maximum(e, 1.32 - np.hypot(x / 118, y / 150) * .50 - (a - .5) * .55 - (b - .5) * .25); lost = smooth(.800, .815, e + chip); deep = smooth(.955, .985, e + chip * 1.4)
    S = Splat(h * 2, w * 2, -5., (False, False)); it = []
    for _ in range(1700): x0, y0, t, L = rng.uniform(0, 2 * w), rng.uniform(h, 2 * h), rng.uniform(0, 3.14), rng.uniform(12, 52); it.append((np.array([(x0, y0), (x0 + math.cos(t) * L, y0 + math.sin(t) * L)]), rng.uniform(2.2, 4.4), rng.uniform(-3, 2), 2., K(.58, .48, .32) * rng.uniform(.7, 1.12), .3))
    S.fibres(it); sh, sc, sa = S.down(2); clay = K(.455, .375, .275) * (.62 + .40 * nz((h, w), 26, 9, 4) + .20 * f)[..., None]; clay = lerp(clay, sc / np.maximum(sa, .05)[..., None], np.clip(sa, 0, 1)[..., None] * .8); ch = sh * 1.1 + nz((h, w), 16, 10, 3) * 9
    lath = np.zeros((h, w), np.float32); lc = np.zeros((h, w, 3), np.float32)
    for i, y0 in enumerate(range(8, h, 25)): q = np.clip(1 - ((y - y0 - (nz((1, w), 120, 200 + i, 2)[0] - .5) * 9) / 7.2) ** 2, 0, 1); m = q > lath; lath = np.where(m, q, lath); lc = np.where(m[..., None], K(.50, .405, .275) * rng.uniform(.72, 1.1), lc)
    for i, x0 in enumerate(range(34, w, 96)): q = np.clip(1 - ((x - x0 - (nz((h, 1), 90, 300 + i, 2) - .5) * 10) / 8.5) ** 2, 0, 1) * 1.25; m = q > lath; lath = np.where(m, q, lath); lc = np.where(m[..., None], K(.43, .345, .235) * rng.uniform(.8, 1.1), lc)
    lc = lerp(K(.13, .105, .085) * np.ones((h, w, 1)), lc * (.72 + .5 * nz((h, w), (3, 40), 27, 2))[..., None], smooth(.05, .35, lath)[..., None]); clay = lerp(clay, lc, deep[..., None]); ch = lerp(ch, np.sqrt(np.clip(lath, 0, 1.25)) * 13 - 12, deep)
    c = lerp(c, c * .40, cr[..., None]); c *= (1 - .10 * slight)[..., None]; hh -= cr * 5; edge = np.clip(blur(lost, 5, False) - lost, 0, 1); lip = np.clip(lost - blur(lost, 5, False), 0, 1); c = lerp(c, clay * (1 - .42 * lip)[..., None], lost[..., None]); c = lerp(c, c * 1.07, (edge * (1 - lost))[..., None]); hh = lerp(hh + edge * 2, ch - 10, lost)
    damp = smooth(.60, 1.03, v + (a - .5) * .35); c *= (1 - .36 * damp)[..., None]; splash = smooth(.86, 1.0, v + (b - .5) * .22) * .5; c = lerp(c, K(.33, .265, .195) * (.7 + .5 * f)[..., None], splash[..., None]); ms = smooth(.70, .84, nz((h, w), 58, 28, 5) * .62 + .52 * smooth(.62, 1.0, v)) * .75; c = lerp(c, lerp(K(.170, .172, .095), K(.315, .312, .185), f[..., None]), ms[..., None]); return fin(c, hh + ms * 3 * f, .93)


def beam(h, w):
    k = 4; im = Image.new('RGB', (w * k, h * k), (78, 98, 82)); d = ImageDraw.Draw(im); red, ora, wht, blu, blk, gr2 = (134, 58, 42), (186, 112, 62), (196, 188, 168), (62, 80, 112), (44, 42, 42), (112, 134, 104); H, W = h * k, w * k
    for ex, sg in ((0, 1), (W, -1)):
        cx = ex + sg * 120 * k; cy = H / 2
        for x0, x1, col in ((0, 14, blk), (14, 26, wht), (26, 58, red), (58, 64, wht), (64, 84, blu), (84, 90, wht)): d.rectangle([min(ex + sg * x0 * k, ex + sg * x1 * k), 0, max(ex + sg * x0 * k, ex + sg * x1 * k), H], fill=col)
        for r, col in ((66, blk), (63, wht), (59, red), (50, ora), (43, wht), (40, blu), (31, gr2), (22, wht), (19, red), (9, ora)): d.ellipse([cx - r * k, cy - r * k, cx + r * k, cy + r * k], fill=col)
        for i in range(8): a = i / 8 * 6.283; d.ellipse([cx + math.cos(a) * 52 * k - 9 * k, cy + math.sin(a) * 52 * k - 9 * k, cx + math.cos(a) * 52 * k + 9 * k, cy + math.sin(a) * 52 * k + 9 * k], fill=wht if i % 2 else ora, outline=blk, width=k)
        for i, col in enumerate((blk, wht, blu, wht, red, ora, wht)):
            r = (66 - i * 7) * k; x = cx + sg * 62 * k
            for yy in (0, H): d.ellipse([x - r, yy - r, x + r, yy + r], fill=col)
        x = cx + sg * 118 * k
        for i, col in enumerate((blk, wht, ora, red)): r = (26 - 6 * i) * k; d.polygon([(x + sg * (40 - i * 9) * k, cy), (x, cy - r), (x - sg * 8 * k, cy), (x, cy + r)], fill=col)
    d.rectangle([0, 0, W, 5 * k], fill=blk); d.rectangle([0, H - 5 * k, W, H], fill=blk); d.rectangle([0, 5 * k, W, 7 * k], fill=wht)
    p = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; src = np.rot90(ph('rough_wood', 'diffuse', (1024, 1024)))[300:300 + h, :w]; g = gray(src); g = g / g.mean(); n = nz((h, w), (4, 190), 21, 3); keep = smooth(.30, .72, nz((h, w), (22, 70), 22, 5) * .75 + (n - .5) * .5 + .24)
    wood = lerp(desat(src, .4), K(.42, .37, .31) * g[..., None], .5) * .9; c = lerp(wood, p * (.70 + .34 * g)[..., None] * .92, (keep * .86)[..., None]); return fin(c, (g - 1) * 9 + n * 4 + keep * 1.6, .86 - .04 * keep)


def giwa(h, w):
    a = nz((h, w), 70, 31, 5); f = nz((h, w), 4, 32, 2); b = nz((h, w), 18, 33, 4); c = K(.255, .258, .262) * (.72 + .45 * a + .18 * f)[..., None]; c = lerp(c, K(.40, .40, .395) * (.8 + .3 * f)[..., None], (smooth(.55, .85, b) * .45)[..., None]); c = lerp(c, K(.30, .245, .20), (smooth(.7, .95, nz((h, w), 50, 34, 4)) * .5)[..., None])
    ms = smooth(.62, .85, nz((h, w), 60, 35, 5)); c = lerp(c, lerp(K(.15, .165, .07), K(.31, .32, .15), f[..., None]), (ms * .85)[..., None]); li = smooth(.80, .85, nz((h, w), 30, 36, 5)); c = lerp(c, K(.52, .54, .47) * (.75 + .4 * f)[..., None], (li * .75)[..., None]); return fin(c, a * 9 + b * 4 + f * 1.5 + ms * (2 + 3 * f), .80 + .14 * ms)


def paper(h, w, tone, seed):
    a = nz((h, w), 60, seed, 5); fib = nz((h, w), (3, 40), seed + 1, 2) * .5 + nz((h, w), (40, 3), seed + 2, 2) * .5; return tone * (.90 + .10 * a + .07 * fib)[..., None], a, fib


def brushwork(h, w, paths, seed, tone=(.61, .505, .30)):
    """Yellow talisman paper with cinnabar brush strokes: each path swells, dries out and lifts off."""
    from kit import spline
    c, a, f = paper(h, w, K(*tone), seed); k = 5; m = np.zeros((h, w), np.float32); rng = np.random.default_rng(seed)
    for P, w0 in paths:
        im = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(im); P = np.asarray(P, float); q = spline([(x, y, 0) for x, y in P], max(8, 9 * len(P)))[:, :2] if len(P) > 2 else P[0] + (P[1] - P[0]) * np.linspace(0, 1, 9)[:, None]; n = len(q); t = np.linspace(0, 1, n); ww = w0 * (1.25 - .35 * np.sin(np.pi * np.clip(t * 1.4, 0, 1)) - .75 * t ** 5 + .10 * np.sin(t * 9 + rng.uniform(0, 6)))
        for i in range(n - 1): polyline(d, q[i:i + 2] * k, max(.4, ww[i]) * k, max(.4, ww[i + 1]) * k)
        g = np.asarray(im.filter(ImageFilter.GaussianBlur(1.5)).resize((w, h), Image.LANCZOS), np.float32) / 255; m = np.maximum(m, g * rng.uniform(.80, 1.))
    dry = .55 + .45 * smooth(.25, .55, nz((h, w), (9, 3), seed + 5, 3)); y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(y, h - 1 - y), np.minimum(x, w - 1 - x)); c = lerp(c, K(.46, .115, .075) * (.86 + .25 * f)[..., None], (np.clip(m, 0, 1) * dry * .92)[..., None]); run = smooth(.62, .85, nz((h, w), (120, 30), seed + 7, 3)); c *= (1 - .16 * run)[..., None]; c *= (.74 + .26 * smooth(0, 12, e + a * 8))[..., None]; return fin(c, a * 8 + f * 2, .92)


def talisman(h, w):
    p = [([(38, 20), (90, 17)], 6), ([(30, 36), (99, 32)], 7), ([(64, 12), (63, 60)], 6.5), ([(44, 48), (36, 62)], 5), ([(82, 46), (93, 61)], 5), ([(26, 74), (62, 66), (101, 73), (104, 100), (66, 108), (28, 101), (25, 78)], 5), ([(42, 86), (88, 84)], 5), ([(64, 68), (65, 128)], 5.5),
         ([(30, 124), (64, 116), (96, 126), (70, 140), (36, 146), (68, 156), (98, 150)], 4.5), ([(64, 150), (40, 172), (88, 184), (42, 200), (84, 212), (56, 232), (74, 246)], 5.5), ([(28, 176), (24, 214), (34, 238)], 4.5), ([(102, 172), (106, 212), (96, 240)], 4.5)]; return brushwork(h, w, p, 41)


def talisman2(h, w):
    ring = lambda cx, cy, r, t0=0., n=8, e=1.: [(cx + math.cos(t0 + i / n * 6.6) * r, cy + math.sin(t0 + i / n * 6.6) * r * e) for i in range(n + 1)]
    p = [(ring(40, 24, 9, 2), 4), (ring(88, 22, 9, 1), 4), ([(49, 24), (79, 22)], 3.5), ([(24, 46), (62, 40), (104, 48)], 7), ([(36, 58), (34, 96), (92, 98), (94, 56), (40, 57)], 5.5), ([(38, 77), (90, 76)], 5), ([(64, 48), (64, 98)], 5), ([(22, 112), (106, 108)], 7.5), ([(64, 108), (60, 140), (30, 164)], 6.5), ([(63, 134), (84, 146), (104, 166)], 6.5),
         (ring(64, 178, 21, 3.4, 9, .8), 5), (ring(64, 178, 9, 0, 7, .8), 4), ([(64, 196), (64, 222)], 5), ([(28, 214), (46, 206), (64, 218), (84, 206), (102, 216)], 5.5), ([(34, 236), (66, 230), (98, 238)], 6)]; return brushwork(h, w, p, 47, (.585, .49, .315))


def strokes(d, x, y, s, rng, k, ink):
    """One illegible brushed character inside a cell of size s."""
    n = rng.integers(3, 7)
    for _ in range(n):
        t = rng.random(); x0, y0 = x + rng.uniform(-.34, .1) * s, y + rng.uniform(-.38, .38) * s
        if t < .45: q = [(x0, y0), (x0 + rng.uniform(.3, .6) * s, y0 - rng.uniform(.0, .10) * s)]
        elif t < .75: q = [(x + rng.uniform(-.2, .25) * s, y - rng.uniform(.1, .4) * s)]; q.append((q[0][0] + rng.uniform(-.06, .03) * s, q[0][1] + rng.uniform(.3, .6) * s))
        else: q = [(x + .05 * s, y0), (x + rng.choice((-1, 1)) * rng.uniform(.2, .36) * s, y0 + rng.uniform(.2, .36) * s)]
        d.line(q, fill=int(ink * rng.uniform(.75, 1)), width=max(1, int(rng.uniform(.07, .15) * s)))


def pages(h, w):
    c, a, f = paper(h, w, K(.735, .675, .555), 51); k = 4; im = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(im); ru = Image.new('L', (w * k, h * k), 0); e = ImageDraw.Draw(ru); rng = np.random.default_rng(12)
    for pg in (0, 1):
        x0, x1 = (18, 240) if pg == 0 else (272, 494); y0, y1 = 34, h - 26; e.rectangle([x0 * k, y0 * k, x1 * k, y1 * k], outline=230, width=int(1.6 * k)); cols = 8; p = (x1 - x0) / cols
        for i in range(1, cols): e.line([((x0 + p * i) * k, y0 * k), ((x0 + p * i) * k, y1 * k)], fill=130, width=k)
        for i in range(cols):
            if pg == 0 and i < 3: continue          # the last entry stops here
            x = (x0 + p * (i + .5)) * k; y = (y0 + 13) * k; end = (y1 - 8 - (rng.uniform(0, 90) if rng.random() < .35 or (pg == 0 and i == 3) else 0)) * k; s = p * .74 * k
            while y < end: strokes(d, x + rng.normal(0, .5 * k), y, s * rng.uniform(.85, 1.08), rng, k, 255); y += s * rng.uniform(.92, 1.12)
    g = lambda i: np.asarray(i.filter(ImageFilter.GaussianBlur(1.6)).resize((w, h), Image.LANCZOS), np.float32) / 255; ink, rule = g(im), g(ru); c = lerp(c, K(.36, .20, .15), (rule * .55)[..., None]); c = lerp(c, K(.115, .105, .10), (np.clip(ink * 1.25, 0, 1) * (.72 + .28 * f))[..., None])
    y, x = np.mgrid[0:h, 0:w]; ed = np.minimum(np.minimum(y, h - 1 - y), np.minimum(x, w - 1 - x)); c = lerp(c * K(.80, .72, .58), c, smooth(0, 26, ed + (a - .5) * 30)[..., None]); st = np.hypot(x - 96, y - 300); c = lerp(c, c * K(.80, .70, .55), (smooth(46, 40, st + (a - .5) * 14) * .5 + .4 * np.exp(-((st - 43 + (a - .5) * 14) / 2.4) ** 2))[..., None])
    c *= (1 - .30 * np.exp(-((x - w / 2) / 7.) ** 2))[..., None]; return fin(c, a * 12 + f * 1.2, .93)


def cover(h, w):
    a = nz((h, w), 60, 61, 5); wv = nz((h, w), (2, 14), 62, 2) * .5 + nz((h, w), (14, 2), 63, 2) * .5; c = K(.125, .165, .255) * (.72 + .30 * a + .35 * wv)[..., None]; y, x = np.mgrid[0:h, 0:w]; ed = np.minimum(np.minimum(y, h - 1 - y), np.minimum(x, w - 1 - x)); wear = smooth(20, 2, ed + (a - .5) * 34) + smooth(.72, .9, nz((h, w), 40, 64, 5)) * .5; c = lerp(c, K(.38, .385, .39) * (.7 + .5 * wv)[..., None], (np.clip(wear, 0, 1) * .6)[..., None])
    k = 4; im = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(im); rng = np.random.default_rng(6); yy = 52 * k
    while yy < 168 * k: strokes(d, 47 * k, yy, 26 * k, rng, k, 255); yy += 27 * k
    m = np.asarray(im.filter(ImageFilter.GaussianBlur(2)).resize((w, h), Image.LANCZOS), np.float32) / 255; slip = (np.abs(x - 47) < 21) & (y > 26) & (y < 214); pc = lerp(K(.66, .61, .50) * (.85 + .15 * a)[..., None], K(.12, .11, .10), (m * .9)[..., None]); c = np.where(slip[..., None], pc, c); return fin(c, a * 6 + wv * 3 + slip * 1.5, .88)


def sign(h, w):
    """고갯길 cut into a pale riven board and rubbed with soot."""
    src = np.rot90(ph('rough_wood', 'diffuse', (1400, 1400)))[500:500 + h, 180:180 + w]; sn = np.rot90(ph('rough_wood', 'nor_gl', (1400, 1400)))[500:500 + h, 180:180 + w]; sn = np.stack([sn[..., 1], 1 - sn[..., 0], sn[..., 2]], -1); g = gray(src); g = g / g.mean(); c = lerp(desat(src, .3), K(.60, .548, .462) * g[..., None], .72); k = 3
    m = load(f'{WORK}/glyph/sign.png', mode='L'); ys, xs = np.where(m > .5); m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; T = np.zeros((h * k, w * k), np.float32); pitch = m.shape[1] / 3; rng = np.random.default_rng(3); cx = w * k * .345
    for i, (sc, an, dy) in enumerate(((1.0, -2.5, 3), (1.05, 1.5, -2), (1.0, -1, 2))):       # each syllable a little off
        q = np.pad(m[:, int(i * pitch):int((i + 1) * pitch)], 20); z = h * k * .545 / m.shape[0] * sc; q = ndi.rotate(ndi.zoom(q, z, order=1), an, reshape=False, order=1); gh, gw = q.shape; y0, x0 = int(h * k * .5 - gh / 2 + dy * k), int(cx + i * h * k * .475 - gw / 2); s_ = T[y0:y0 + gh, x0:x0 + gw]; np.maximum(s_, q[:s_.shape[0], :s_.shape[1]], out=s_)
    T = blur(T, 2.2 * k, False) + (nz(T.shape, 26 * k, 71, 2) - .5) * .20; inside = smooth(.40, .56, T); dist = ndi.distance_transform_edt(T > .48) / k; depth = blur(np.clip(dist / 8., 0, 1) ** .8 * (.55 + .75 * nz(T.shape, 60 * k, 73, 3)), 1.3 * k, False); dn = lambda a: a.reshape(h, k, w, k).mean((1, 3)); inside, depth = dn(inside), dn(depth)
    pale = smooth(.25, .75, nz((h, w), (40, 200), 76, 4)); c = c * (.86 + .20 * pale)[..., None]; al = smooth(.62, .9, nz((h, w), (60, 160), 75, 5)); c = lerp(c, c * K(.80, .92, .66), (al * .5)[..., None]); soot = inside * smooth(.10, .42, nz((h, w), (10, 34), 74, 4) * .8 + .5 * np.clip(depth, 0, 1)); c = lerp(c, K(.085, .076, .070) * (.75 + .4 * g)[..., None], (soot * .95)[..., None])
    return np.clip(c, 0, 1), blend_normals(sn, normal_from_height(-depth * 8.5, False)), orm(.88 - .08 * soot)


def hanji(h, w):
    c, a, f = paper(h, w, K(.80, .775, .70), 81); from textures import crackle; d, v = crackle((h, w), 46, 82); c *= (.92 + .10 * v)[..., None]; c = lerp(c, c * K(.72, .62, .47), (smooth(.6, .9, a) * .55)[..., None]); return fin(c, v * 6 + np.clip(d, 0, 12) * .35 + a * 5, .93)


def pepper(h, w):
    y = np.linspace(0, 1, h)[:, None]; r = nz((h, w), (60, 7), 91, 3); c = lerp(K(.42, .062, .035), K(.27, .035, .025), smooth(.2, .9, r)[..., None]); c = np.where((y < .085)[..., None], K(.33, .31, .16), c) * (.8 + .4 * nz((h, w), 9, 92, 2))[..., None]; return fin(c, r * 9, .38 + .3 * r)


def wax(h, w): a = nz((h, w), 40, 95, 4); return fin(K(.74, .665, .50) * (.86 + .2 * a)[..., None], a * 7, .48)
def ink(h, w): a = nz((h, w), 40, 96, 4); f = nz((h, w), 3, 97, 2); return fin(K(.185, .185, .195) * (.75 + .4 * a + .2 * f)[..., None], a * 4 + f, .42 + .3 * f)
def brush(h, w): y = np.linspace(0, 1, h)[:, None]; f = nz((h, w), (120, 3), 98, 3); c = K(.56, .44, .26) * (.78 + .36 * f)[..., None]; node = np.exp(-((np.abs(y - .33)) / .012) ** 2) + np.exp(-((np.abs(y - .74)) / .012) ** 2); c *= (1 - .45 * node)[..., None]; c = np.where((y > .90)[..., None], K(.13, .12, .115) * (.7 + .6 * f)[..., None], c); return fin(c, f * 2 + node * 3, .55)


def tail(h, w):
    """Round eaves tile with a worn eight-petal lotus, left square; plain drip tile right."""
    c, n, o = giwa(h, w); y, x = np.mgrid[0:h, 0:w].astype(np.float32); cx = cy = h / 2; r = np.hypot(x - cx, y - cy) / (h / 2); t = np.arctan2(y - cy, x - cx); pet = np.abs(np.cos(4 * t)); L = np.clip((.70 * (.55 + .45 * pet ** .6) - r) / .16, 0, 1) * smooth(.22, .30, r); H = 10 * smooth(.80, .86, r) * smooth(1.0, .95, r) + 9 * np.sqrt(L) + 8 * np.sqrt(np.clip(1 - (r / .19) ** 2, 0, 1)) + 3 * np.exp(-((np.abs(np.sin(4 * t)) * r) / .02) ** 2) * smooth(.3, .4, r) * smooth(.75, .7, r); H *= x < h; H += np.where(x > h + 6, 6 * np.exp(-((np.abs(y - cy) - h * .36) / 7) ** 2) + 6 * np.abs(np.sin((x - h) * .09)) * np.exp(-((y - cy) / 34) ** 2), 0)
    H = blur(H, 1.4, False); cav = cavity(H, (4, 9), False); c = c * lerp(.55, 1.12, cav)[..., None]; return np.clip(c, 0, 1), blend_normals(n, normal_from_height(H, False)), o


def bowl(h, w):  # crazed, tea-stained white ware, darker below
    from textures import crackle; a = nz((h, w), 70, 101, 4); d, _ = crackle((h, w), 26, 102); c = K(.70, .69, .645) * (.86 + .18 * a)[..., None]; c = lerp(c, c * K(.72, .62, .48), (smooth(1.2, .2, d) * .35 + smooth(.6, .9, a) * .35)[..., None]); return fin(c, a * 4, .30 + .1 * a)


def iron(h, w): a = nz((h, w), 22, 105, 5); c = lerp(K(.215, .195, .185), K(.36, .215, .13), smooth(.45, .8, a)[..., None]) * (.75 + .4 * nz((h, w), 5, 106, 2))[..., None]; return np.clip(c, 0, 1), normal_from_height(a * 9, False), orm(.70 + .2 * a, .55 * smooth(.6, .4, a))
def ochre(h, w):  # tarnished brass
    a = nz((h, w), 50, 111, 5); b = smooth(.5, .8, nz((h, w), 26, 112, 5)); c = lerp(K(.60, .46, .25) * (.8 + .3 * a)[..., None], K(.27, .23, .165) * (.8 + .4 * a)[..., None], (b * .75)[..., None]); return np.clip(c, 0, 1), normal_from_height(a * 3 + b * 2, False), orm(.36 + .34 * b, .85 * (1 - .6 * b))
def dark(h, w): a = nz((h, w), 24, 115, 5); return fin(K(.155, .14, .125) * (.65 + .7 * a)[..., None], a * 5, .95)


def grain(h, w):
    """Spilt unhulled rice, about 9 px a grain."""
    k = 4; im = Image.new('RGB', (w * k, h * k), (92, 70, 44)); hm = Image.new('L', (w * k, h * k), 60); d, e = ImageDraw.Draw(im), ImageDraw.Draw(hm); rng = np.random.default_rng(120); t = np.linspace(0, 2 * np.pi, 11)[:-1]
    for i in range(3400):
        x, y = rng.uniform(-6, w + 6) * k, rng.uniform(-6, h + 6) * k; an = rng.uniform(0, np.pi); L, W = rng.uniform(4., 5.4) * k, rng.uniform(1.7, 2.3) * k; z = i / 3400; c = np.array((206, 170, 104)) * (.62 + .38 * z) * rng.uniform(.82, 1.08)
        for s_, col, hh in ((1.18, c * .55, 90 + 90 * z), (1., c, 120 + 100 * z), (.55, c * 1.10, 150 + 105 * z)): px = [(x + math.cos(an) * math.cos(q) * L * s_ - math.sin(an) * math.sin(q) * W * s_, y + math.sin(an) * math.cos(q) * L * s_ + math.cos(an) * math.sin(q) * W * s_) for q in t]; d.polygon(px, fill=tuple(int(min(255, v)) for v in col)); e.polygon(px, fill=int(hh))
    c = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; H = np.asarray(hm.resize((w, h), Image.LANCZOS), np.float32) / 255; return fin(c * (.92 + .14 * nz((h, w), 60, 121, 3))[..., None], H * 6, .82)


CELLS = {k: globals()[k] for k in 'wall beam giwa talisman pages cover sign hanji pepper wax ink brush tail bowl iron grain ochre dark talisman2'.split()}

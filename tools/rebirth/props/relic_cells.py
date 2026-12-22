"""Right half of the relic sheet. Every function returns (colour, normal, orm) for its cell size."""
from texlib import *
from PIL import ImageDraw, ImageFilter
import math

K = lambda *c: np.array(c, np.float32)
fin = lambda c, h, r, k=1.: (np.clip(c, 0, 1), normal_from_height(h, False, k), orm(np.broadcast_to(np.asarray(r, np.float32), h.shape)))
nz = lambda s, sc, seed, o=4: noise(s, sc, seed, o, wrap=False)


def wall(h, w):
    from textures import crackle
    y = np.linspace(0, 1, h)[:, None]; a = nz((h, w), 190, 1, 5); b = nz((h, w), 34, 2, 4); f = nz((h, w), 4, 3, 2)
    c = K(.655, .615, .535) * (.80 + .22 * a + .16 * b + .06 * f)[..., None]; streak = smooth(.45, .9, nz((h, w), (420, 12), 4, 3)) * (1 - y * .5); c = lerp(c, c * K(.62, .57, .49), (streak * .55)[..., None])
    d, _ = crackle((h, w), 150, 5); d2, _ = crackle((h, w), 52, 6); cr = np.maximum(smooth(2.4, .4, d), .7 * smooth(1.6, .3, d2) * smooth(.55, .8, b)); hh = a * 26 + b * 7 + f * 1.4 - cr * 5
    lost = smooth(.62, .66, nz((h, w), 120, 7, 5) * .62 + .55 * smooth(.62, 1.02, y) + .10 * smooth(.04, .0, y)); S = Splat(h * 2, w * 2, -5., (False, False)); rng = np.random.default_rng(8); it = []
    for _ in range(1500): x0, y0, t, L = rng.uniform(0, 2 * w), rng.uniform(0, 2 * h), rng.uniform(0, 3.14), rng.uniform(14, 70); it.append((np.array([(x0, y0), (x0 + math.cos(t) * L, y0 + math.sin(t) * L)]), rng.uniform(2.5, 5), rng.uniform(-3, 2), 2., K(.56, .46, .30) * rng.uniform(.7, 1.15), .3))
    S.fibres(it); sh, sc, sa = S.down(2); clay = K(.405, .315, .225) * (.68 + .42 * nz((h, w), 26, 9, 4) + .18 * f)[..., None]; clay = lerp(clay, sc / np.maximum(sa, .05)[..., None], np.clip(sa, 0, 1)[..., None] * .85)
    c = lerp(lerp(c, c * .45, cr[..., None]), clay, lost[..., None]); edge = np.clip(blur(lost, 3, False) - lost, 0, 1); c *= (1 - edge * .5)[..., None]; hh = lerp(hh, sh * 1.2 + nz((h, w), 16, 10, 3) * 8 - 9, lost)
    damp = smooth(.55, 1.05, y + (a - .5) * .4); c *= (1 - .42 * damp)[..., None]; ms = smooth(.86, 1.05, y + (b - .5) * .5) * .7; c = lerp(c, K(.27, .28, .15) * (.7 + .5 * f)[..., None], ms[..., None]); return fin(c, hh, .93)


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


def talisman(h, w):
    c, a, f = paper(h, w, K(.61, .50, .285), 41); k = 4; im = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(im); rng = np.random.default_rng(4)
    d.line([(30 * k, 18 * k), (98 * k, 18 * k)], fill=255, width=5 * k); d.line([(64 * k, 10 * k), (64 * k, 66 * k)], fill=255, width=5 * k)
    for i in range(4): y = (62 + i * 24) * k; d.arc([(28 + 3 * i) * k, y - 16 * k, (100 - 3 * i) * k, y + 26 * k], 10, 340 - 20 * i, fill=255, width=4 * k); d.line([(40 * k, y + 8 * k), (88 * k, y + 4 * k)], fill=255, width=4 * k)
    pts = [(64 * k, 160 * k)] + [((64 + (18 + i) * (-1) ** i) * k, (168 + i * 9) * k) for i in range(8)]; d.line(pts, fill=255, width=5 * k, joint='curve'); m = np.asarray(im.filter(ImageFilter.GaussianBlur(3)).resize((w, h), Image.LANCZOS), np.float32) / 255
    c = lerp(c, K(.44, .125, .085), (m * smooth(.1, .5, f + .3) * .80)[..., None]); e = np.minimum(np.minimum(np.mgrid[0:h, 0:w][0], h - 1 - np.mgrid[0:h, 0:w][0]), np.minimum(np.mgrid[0:h, 0:w][1], w - 1 - np.mgrid[0:h, 0:w][1])); c *= (.72 + .28 * smooth(0, 14, e + a * 8))[..., None]; return fin(c, a * 8 + f * 2, .92)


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
    src = np.rot90(ph('rough_wood', 'diffuse', (1400, 1400)))[500:500 + h, 180:180 + w]; sn = np.rot90(ph('rough_wood', 'nor_gl', (1400, 1400)))[500:500 + h, 180:180 + w]; sn = np.stack([sn[..., 1], 1 - sn[..., 0], sn[..., 2]], -1); g = gray(src); g = g / g.mean(); c = lerp(desat(src, .3), K(.475, .425, .355) * g[..., None], .55) * .96
    m = load(f'{WORK}/glyph/sign.png', mode='L'); ys, xs = np.where(m > .5); m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; gh = int(h * .56); gw = int(m.shape[1] * gh / m.shape[0]); m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((gw, gh), Image.LANCZOS), np.float32) / 255; T = np.zeros((h, w), np.float32); y0, x0 = int(h * .22), int(w * .545 - gw / 2); T[y0:y0 + gh, x0:x0 + gw] = m
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); T = ndi.map_coordinates(T, [yy + (nz((h, w), 90, 71, 3) - .5) * 14, xx + (nz((h, w), 90, 72, 3) - .5) * 14], order=1); T = np.clip(T, 0, 1)
    dist = ndi.distance_transform_edt(T > .5); depth = np.clip(dist / 9, 0, 1); chis = .5 + .5 * np.sin(xx * .22 + yy * .5 + nz((h, w), 40, 73, 2) * 9); keep = smooth(.18, .6, nz((h, w), (20, 60), 74, 5) + .22 * depth); c = lerp(c, K(.12, .105, .095) * (.7 + .5 * g)[..., None], (T * keep * .88)[..., None]); rim = np.clip(blur(T, 3, False) - T, 0, 1); c = lerp(c, c * 1.22, rim[..., None]); c *= (1 - .3 * T * (1 - depth))[..., None]
    al = smooth(.6, .9, nz((h, w), (60, 160), 75, 5)); c = lerp(c, c * K(.80, .92, .66), (al * .6)[..., None]); hh = -depth * 9 + chis * T * 1.6; return np.clip(c, 0, 1), blend_normals(sn, normal_from_height(hh, False)), orm(.87 - .05 * T)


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


CELLS = {k: globals()[k] for k in 'wall beam giwa talisman pages cover sign hanji pepper wax ink brush tail bowl iron ochre dark'.split()}

"""Compose the shared 2k ground-cover atlas (colour+alpha, normal, ORM) and its region table."""
from common import *
import json, math
A = 2048
col = np.zeros((A, A, 3), np.float32); nor = np.zeros((A, A, 3), np.float32); nor[..., 2] = 1
alp = np.zeros((A, A), np.float32); rou = np.full((A, A), .9, np.float32)
REG = {}
cache = {}


def src(name):
    if name not in cache:
        cache[name] = (lin(acg(name, 'Color')), acg(name, 'NormalGL') * 2 - 1, acg(name, 'Opacity'), acg(name, 'Roughness'))
    return cache[name]


def pieces(name, min_px=3000, grow=3):
    """connected components (slices) in reading order"""
    op = src(name)[2]; lab, n = ndi.label(ndi.binary_dilation(op > .4, iterations=grow)); out = []
    sizes = ndi.sum_labels(np.ones_like(lab), lab, range(1, n + 1))
    for i, s in enumerate(ndi.find_objects(lab)):
        if sizes[i] > min_px: out.append((s, lab[s] == i + 1))
    out.sort(key=lambda o: ((o[0][0].start + o[0][0].stop) // 2 // (op.shape[0] // 5), o[0][1].start)); return out


def rot90(p, k):
    c, n, a, r = p; k %= 4; c, n, a, r = (np.rot90(x, k) for x in (c, n, a, r)); n = n.copy()
    for _ in range(k): n = np.stack([-n[..., 1], n[..., 0], n[..., 2]], -1)
    return c, n, a, r


def extract(name, i, rot=0, crop=None, **kw):
    s, m = pieces(name, **kw)[i]; c, n, a, r = src(name)
    p = c[s], n[s], a[s] * m, r[s]; p = rot90(p, rot)
    if crop:                                    # fractions x0,y0,x1,y1
        h, w = p[2].shape; y = slice(int(crop[1] * h), int(crop[3] * h)); x = slice(int(crop[0] * w), int(crop[2] * w)); p = tuple(q[y, x] for q in p)
    return p


def grade(p, target, keep=.75, sat=1., contrast=1.):
    """move the mean colour to target (sRGB 0-255), keep relative variation"""
    c, n, a, r = p; m = a > .6; mean = c[m].mean(0); t = lin(np.array(target, np.float32) / 255)
    q = np.maximum(c / mean, .02); l = lum(q)[..., None]; q = l ** contrast * (1 + (q / np.maximum(l, .02) - 1) * sat * keep)
    return np.clip(q * t, .004, .8), n, a, r


def fatten(a, amt=1.35, s=.6):
    return np.clip(ndi.gaussian_filter(a, s) * amt, 0, 1)


def place(key, p, x, y, w, h, pad=3, keep_aspect=True, anchor='bottom', nscale=1., fat=1.25, rough=None, bleed=False):
    """paste into cell (x, y, w, h); region = uv rectangle of the piece, v up"""
    c, n, a, r = p; H, W = a.shape; iw, ih = (w, h) if bleed else (w - 2 * pad, h - 2 * pad)
    if keep_aspect:
        k = min(iw / W, ih / H); tw, th = max(4, round(W * k)), max(4, round(H * k))
    else: tw, th = iw, ih
    pre = lambda q: resize(q * a[..., None], tw, th)
    al = np.clip(resize(a, tw, th), 0, 1); d = np.maximum(al, .02)[..., None]
    cc = np.clip(pre(c) / d, 0, 1); nn = pre(n) / d; rr = np.clip(resize(r * a, tw, th) / d[..., 0], 0, 1)
    ox = x + (w - tw) // 2; oy = y + (h - th if bleed else h - pad - th) if anchor == 'bottom' else y + (h - th) // 2
    solid = al > .35; cc = dilate_fill(cc, solid); nn = dilate_fill(nn, solid)
    if fat: al = fatten(al, fat)
    # fill the whole cell with dilated colour so that mips never pull in foreign colours
    cell = np.zeros((h, w), bool); cell[oy - y:oy - y + th, ox - x:ox - x + tw] = solid
    C = np.zeros((h, w, 3), np.float32); N = np.zeros((h, w, 3), np.float32); R = np.zeros((h, w), np.float32); L = np.zeros((h, w), np.float32)
    ys, xs = slice(oy - y, oy - y + th), slice(ox - x, ox - x + tw); C[ys, xs] = cc; N[ys, xs] = nn; R[ys, xs] = rr; L[ys, xs] = al
    C, N, R = dilate_fill(C, cell), dilate_fill(N, cell), dilate_fill(R, cell)
    N[..., :2] *= nscale; N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-4)
    ys, xs = slice(y, y + h), slice(x, x + w); col[ys, xs] = C; nor[ys, xs] = N; alp[ys, xs] = L; rou[ys, xs] = R if rough is None else rough
    REG[key] = [ox / A, 1 - (oy + th) / A, (ox + tw) / A, 1 - oy / A, tw / th]


def canvas(h, w):
    return [np.zeros((h, w, 3), np.float32), np.zeros((h, w, 3), np.float32), np.zeros((h, w), np.float32), np.full((h, w), .85, np.float32)]


def stamp(cv, p, cx, cy, ang, sc, shade=1., px=.5, py=.5, flip=False):
    """alpha-over an affine-transformed piece; (px,py) pivot fraction in the piece, ang degrees ccw, sc = scale"""
    c, n, a, r = p
    if flip: c, n, a, r = c[:, ::-1], n[:, ::-1] * np.array([-1, 1, 1]), a[:, ::-1], r[:, ::-1]
    if sc < .5: f = max(1, int(.7 / sc)); g = lambda q: ndi.uniform_filter(q, (f, f) + (0,) * (q.ndim - 2)); c, n, r = g(c * a[..., None]), g(n * a[..., None]), r; a = g(a); c = c / np.maximum(a, .02)[..., None]; n = n / np.maximum(a, .02)[..., None]
    H, W = a.shape; h, w = cv[2].shape; t = math.radians(ang); R = math.hypot(H, W) * sc + 2
    x0, x1, y0, y1 = int(max(0, cx - R)), int(min(w, cx + R)), int(max(0, cy - R)), int(min(h, cy + R))
    if x1 <= x0 or y1 <= y0: return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); dx, dy = (xx - cx) / sc, (yy - cy) / sc
    u = math.cos(t) * dx - math.sin(t) * dy + px * W; v = math.sin(t) * dx + math.cos(t) * dy + py * H
    s = lambda q: ndi.map_coordinates(q, [v, u], order=1, mode='constant')
    al = np.clip(s(a), 0, 1); k = al[..., None]; b = (slice(y0, y1), slice(x0, x1))
    cc = np.stack([s(c[..., i] * a) for i in range(3)], -1) * shade; nn = np.stack([s(n[..., i] * a) for i in range(3)], -1)
    nn = np.stack([math.cos(t) * nn[..., 0] - math.sin(t) * nn[..., 1], math.sin(t) * nn[..., 0] + math.cos(t) * nn[..., 1], nn[..., 2]], -1)
    old = cv[2][b][..., None]
    cv[0][b] = cc + cv[0][b] * (1 - k); cv[1][b] = nn + cv[1][b] * (1 - k); cv[2][b] = al + cv[2][b] * (1 - al); cv[3][b] = s(r * a) + cv[3][b] * (1 - al)


def finish(cv):                                 # canvases are premultiplied
    a = np.maximum(cv[2], .02)[..., None]; return cv[0] / a, cv[1] / a, cv[2], cv[3]


rng = np.random.default_rng(5)
# ---- row A: tall grass, seed heads, fern, dandelion (y 0..512)
x = 0
for k in ('mid0', 'mid1', 'dry0', 'dry1'):
    d = np.load(f'{WORK}/cards/{k}.npz'); p = (d['color'], d['normal'] * 2 - 1, d['alpha'], np.full(d['alpha'].shape, .82, np.float32))
    place('g_' + k, p, x, 0, 288, 512, pad=0, bleed=True, fat=1.3); x += 288
for i, k in enumerate((1, 2)): place(f'seed{i}', (lambda q: (q[0], q[1], np.clip((q[2] - .3) * 1.1, 0, 1), q[3]))(grade(extract('Foliage002', k), (132, 110, 76), .5)), x, 0, 96, 512, fat=0, nscale=.35); x += 96

leaflet = extract('Leaf003', 0, crop=(.13, 0, .83, .50))
leaflet = tuple(resize(q, int(q.shape[1] * .52), q.shape[0]) for q in leaflet)      # slimmer pinnae


def frond(seed, tones, w=420, h=900):
    r = np.random.default_rng(seed); cv = canvas(h, w); n = 13; path = []
    for t in np.linspace(0, 1, 60): path.append((w / 2 + 26 * math.sin(t * 2.2 + seed) * t, h - 8 - t * (h - 60)))
    at = lambda t: (np.interp(t, np.linspace(0, 1, 60), [q[0] for q in path]), np.interp(t, np.linspace(0, 1, 60), [q[1] for q in path]))
    stem = (np.tile(lin(np.array([[[120, 96, 58]]]) / 255), (20, 20, 1)).astype(np.float32), np.tile(np.array([0, 0, 1.], np.float32), (20, 20, 1)), np.ones((20, 20), np.float32), np.full((20, 20), .8, np.float32))
    for t in np.linspace(0, .97, 160):
        X, Y = at(t); stamp(cv, stem, X, Y, 0, (.42 - .30 * t), 1)
    for i in range(n, -1, -1):
        t = .20 + .78 * (i / n) ** .92; X, Y = at(t); L = (math.sin(min(1, (1 - t) * 1.15 + .04) * math.pi * .62)) * 1.06 * (.82 if i == 0 else 1)
        for sd in (-1, 1):
            tone = np.array(tones[r.integers(len(tones))], np.float32) * r.uniform(.85, 1.12); tone = tone * (1 - .25 * t) + np.array([140, 104, 50]) * .25 * t
            q = grade(leaflet, tone, .5); H, W = q[2].shape; s = L * w * .47 / H
            stamp(cv, q, X, Y, (sd * -1) * (68 - 24 * t + r.normal(0, 3)), s, r.uniform(.82, 1.08), .5, .985, sd > 0)
    q = grade(leaflet, tones[0], .5); X, Y = at(.96); stamp(cv, q, X, Y, 0, 52 / q[2].shape[0], 1, .5, .95)
    return finish(cv)


place('fern0', frond(1, [(92, 95, 48), (104, 98, 48), (84, 89, 48)]), x, 0, 256, 512, fat=1.1, nscale=.55); x += 256
place('fern1', frond(4, [(126, 96, 50), (136, 92, 48), (112, 98, 50)]), x, 0, 256, 512, fat=1.1, nscale=.55); x += 256
place('dand', grade(extract('Leaf002', 1), (92, 102, 56), .8), x, 0, 192, 512, fat=1.2); x += 192
# ---- row B: short grass, herbs (y 512..768)
x = 0
for k in ('short0', 'short1', 'short2'):
    d = np.load(f'{WORK}/cards/{k}.npz'); p = (d['color'], d['normal'] * 2 - 1, d['alpha'], np.full(d['alpha'].shape, .82, np.float32))
    place('g_' + k, p, x, 512, 256, 256, pad=0, bleed=True, fat=1.3); x += 256
place('worm0', grade(extract('Leaf003', 0), (88, 97, 62), .6), x, 512, 160, 256, fat=1.2); x += 160
place('worm1', grade(extract('Leaf003', 1), (104, 108, 74), .6), x, 512, 160, 256, fat=1.2); x += 160
for i, (k, t) in enumerate(((0, (88, 96, 52)), (3, (104, 102, 50)))):
    place(f'viola{i}', grade(extract('LeafSet023', k, 1), t, .8), x, 512, 160, 256, fat=1.1); x += 160
for i, (k, t) in enumerate(((1, (96, 98, 54)), (4, (118, 94, 56)))):
    place(f'sprig{i}', grade(extract('LeafSet002', k), t, .7), x, 512, 128, 256, fat=1.15); x += 128
for i, (k, t) in enumerate(((0, (104, 106, 56)), (3, (134, 108, 58)))):
    place(f'lance{i}', grade(extract('LeafSet020', k), t, .8), x, 512, 96, 256, fat=1.15); x += 96
# ---- row C: fallen leaves 10 x 2 cells of 192 (y 768..1152), stem at the bottom
RUST, OCH, BRN, PALE, WINE, DRK = (138, 84, 46), (166, 118, 56), (112, 76, 50), (160, 128, 88), (124, 54, 40), (84, 62, 46)
leaves = [('oak', 'LeafSet012', 0, -1, RUST), ('oak', 'LeafSet012', 2, -1, OCH), ('oak', 'LeafSet012', 4, -1, BRN), ('oak', 'LeafSet012', 5, -1, PALE), ('oak', 'LeafSet012', 6, -1, RUST), ('oak', 'LeafSet012', 3, -1, DRK),
          ('zel', 'LeafSet011', 0, 0, BRN), ('zel', 'LeafSet011', 2, 0, RUST), ('zel', 'LeafSet011', 5, 0, OCH), ('zel', 'LeafSet011', 4, 0, DRK), ('zel', 'LeafSet011', 1, 0, PALE),
          ('map', 'LeafSet028', 7, 1, WINE), ('map', 'LeafSet028', 5, 1, OCH), ('map', 'LeafSet028', 9, 1, RUST), ('map', 'LeafSet028', 15, 1, (172, 112, 48)), ('map', 'LeafSet028', 12, 1, (104, 52, 40)),
          ('map', 'LeafSet021', 3, 0, PALE), ('zel', 'LeafSet015', 0, 0, (132, 92, 52)), ('zel', 'LeafSet015', 1, 0, OCH), ('oak', 'LeafSet012', 7, -1, OCH)]
for i, (kind, s, k, r, t) in enumerate(leaves):
    ps = pieces(s); k = min(k, len(ps) - 1); place(f'leaf{i}', grade(extract(s, k, r), t, .85, sat=.55, contrast=.9), i % 10 * 192, 768 + i // 10 * 192, 192, 192, fat=1.15); REG[f'leaf{i}'].append(kind)
# ---- row D: needle drift, moss cushion, litter crumbs (y 1152..1664)
nd = [grade(extract('PineNeedles001', k, grow=6, min_px=1500), t, .7) for k, t in zip(range(len(pieces('PineNeedles001', 1500, 6))), [(132, 98, 62), (116, 86, 56), (148, 114, 74), (100, 78, 56), (126, 90, 54)] * 3)]


def drift(w, h, n, seed, sc, bits=0):
    r = np.random.default_rng(seed); cv = canvas(h, w)
    for i in range(n):
        q = nd[r.integers(len(nd))]; rad = r.random() ** .75 * .39; a = r.uniform(0, 6.283); X, Y = w * (.5 + rad * math.cos(a)), h * (.5 + rad * math.sin(a))
        stamp(cv, q, X, Y, r.normal(20, 48) + (180 if r.random() < .5 else 0), sc * r.uniform(.8, 1.15), .55 + .5 * i / n)
    return finish(cv)


place('needles0', drift(700, 560, 88, 2, .46), 0, 1152, 640, 512, pad=2, fat=1.35)
place('needles1', drift(560, 560, 46, 3, .46), 640, 1152, 512, 512, pad=2, fat=1.35)
N3 = Noise(3); m1 = src('Moss001') if False else (lin(acg('Moss001', 'Color')), acg('Moss001', 'NormalGL') * 2 - 1, None, acg('Moss001', 'Roughness'))
dis = acg('Moss001', 'Displacement'); yy, xx = np.mgrid[0:1024, 0:1024] / 1024.
rr = np.hypot(xx - .5, yy - .5) * 2; ang = np.arctan2(yy - .5, xx - .5)
edge = .80 + .22 * (N3.fbm(np.stack([np.cos(ang) * 2 + 5, np.sin(ang) * 2 + 5, xx * 0], -1), 1, 3) - .5) + .30 * (dis[:1024, :1024] - .5) + .10 * (N3(np.stack([xx * 40, yy * 40, xx * 0], -1)) - .5)
moss = (m1[0][:1024, :1024], m1[1][:1024, :1024], smooth(edge - rr, -.01, .02), m1[3][:1024, :1024])
place('moss', grade(moss, (92, 96, 50), .85, contrast=1.05), 1152, 1152, 512, 512, pad=2, fat=1.1, nscale=1.3)
# ---- daisies, stems, twigs, bark, cone, mushroom (rest)
for i, k in enumerate((0, 1, 3)): place(f'daisy{i}', (lambda q: (q[0] * np.array([.80, .77, .80]), *q[1:]))(extract('FlowerSet001', k)), 1664 + i * 128, 1152, 128, 128, fat=1.1, anchor='center')


def patch(path, box, target, keep=.6, rot=0, nor_path=None):
    im = lin(np.asarray(Image.open(path).convert('RGB'), np.float32) / 255); x0, y0, x1, y1 = box; c = im[y0:y1, x0:x1]
    n = (np.asarray(Image.open(nor_path).convert('RGB'), np.float32) / 255 * 2 - 1)[y0:y1, x0:x1] if nor_path else np.tile(np.array([0, 0, 1.]), (*c.shape[:2], 1))
    p = rot90((c, n, np.ones(c.shape[:2], np.float32), np.full(c.shape[:2], .9, np.float32)), rot); return grade(p, target, keep)


db = f'{WORK}/scan/dry_branches_medium_01/textures/dry_branches_medium_01_%s_2k.jpg'; bd = f'{WORK}/scan/bark_debris_01/textures/bark_debris_01_%s_2k.jpg'
place('twig0', patch(db % 'diff', (840, 1180, 980, 2030), (104, 88, 74), .7, 1, db % 'nor_gl'), 0, 1664, 768, 96, keep_aspect=False, fat=0, bleed=True)
place('twig1', patch(db % 'diff', (480, 1180, 640, 2030), (122, 108, 94), .7, 1, db % 'nor_gl'), 0, 1760, 768, 96, keep_aspect=False, fat=0, bleed=True)
place('stem', patch(db % 'diff', (840, 1180, 900, 2030), (116, 112, 66), .15, 1, None), 0, 1856, 768, 32, keep_aspect=False, fat=0, bleed=True)
place('bark0', patch(bd % 'diff', (40, 340, 440, 640), (110, 90, 74), .85, 0, bd % 'nor_gl'), 0, 1888, 256, 160, keep_aspect=False, fat=0, bleed=True)
place('bark1', patch(bd % 'diff', (1140, 340, 1540, 640), (122, 88, 62), .85, 0, bd % 'nor_gl'), 256, 1888, 256, 160, keep_aspect=False, fat=0, bleed=True)
if os.path.exists(WORK + '/cards/cone.npz'):
    d = np.load(WORK + '/cards/cone.npz'); place('cone', (d['color'], d['normal'] * 2 - 1, d['alpha'], np.full(d['alpha'].shape, .85, np.float32)), 512, 1888, 128, 160, fat=1.05)


def mush():                                     # top: cap (centre left radial brown to pale rim), bottom: stem
    yy, xx = np.mgrid[0:160, 0:128] / 128.; q = np.stack([xx, yy, xx * 0], -1); n = N3.fbm(q, 14, 4); s = N3.fbm(q * np.array([1, .08, 1]), 60, 2)
    cap = lin(np.array([150, 104, 66]) / 255) * (.6 + .8 * n[..., None]); stm = lin(np.array([178, 158, 128]) / 255) * (.65 + .7 * s[..., None])
    t = smooth(yy, .60, .64)[..., None]; rim = smooth(yy, .38, .60)[..., None]; c = (cap * (1 - rim) + lin(np.array([184, 148, 104]) / 255) * (.8 + .4 * s[..., None]) * rim) * (1 - t) + stm * t
    return c.astype(np.float32), np.tile(np.array([0, 0, 1.], np.float32), (160, 128, 1)), np.ones((160, 128), np.float32), np.full((160, 128), .6, np.float32)


place('mush', mush(), 640, 1888, 128, 160, keep_aspect=False, fat=0, bleed=True)
ms = [f'{WORK}/scan/moss_01/textures/moss_01_%s_2k.jpg' % s for s in ('diff', 'nor_gl')]
mc, mn = lin(np.asarray(Image.open(ms[0]).convert('RGB'), np.float32) / 255), np.asarray(Image.open(ms[1]).convert('RGB'), np.float32) / 255 * 2 - 1
ma = smooth(mc.max(-1), .004, .02); lab, n = ndi.label(ndi.binary_dilation(ma > .5, iterations=5)); ob = [s for s in ndi.find_objects(lab) if (s[0].stop - s[0].start) > 200]
cv = canvas(300, 1000); r = np.random.default_rng(9)
for i in range(34):
    s = ob[r.integers(len(ob))]; q = grade((mc[s], mn[s], ma[s], np.full(ma[s].shape, .85, np.float32)), [(88, 94, 48), (80, 88, 46), (100, 98, 50)][r.integers(3)], .7); hh = q[2].shape[0]
    stamp(cv, q, 40 + 920 * (i + .5) / 34 + r.normal(0, 8), 296, r.normal(0, 16), min(1.4, 240 / hh) * r.uniform(.6, 1), r.uniform(.7, 1.1), .5, .98, r.random() < .5)
place('fringe', finish(cv), 768, 1664, 640, 192, pad=2, fat=1.35)

save(TMP + '/cover_color.png', np.dstack([srgb(dilate_fill(col, alp > -1) if False else col), alp])); save(TMP + '/cover_normal.png', nor * .5 + .5)
save(TMP + '/cover_orm.png', np.dstack([np.ones((A, A)), np.clip(rou, .55, 1), np.zeros((A, A))])); json.dump(REG, open(TMP + '/cover_regions.json', 'w'), indent=0)
v = np.full((A, A, 3), .22, np.float32); save(TMP + '/cover_preview.jpg', np.concatenate([srgb(col) * alp[..., None] + v * (1 - alp[..., None]), nor * .5 + .5], 1)[::2, ::2])

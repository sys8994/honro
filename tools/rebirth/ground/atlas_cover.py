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
    t_ = np.hypot(nn[..., 0], nn[..., 1])[..., None]; nn = np.concatenate([nn[..., :2] * np.minimum(1, .55 / np.maximum(t_, 1e-3)), np.maximum(nn[..., 2:], .4)], -1)      # scanned rims roll over: limit the slope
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

def frond(seed, tones, dead=0., w=124, h=512, pairs=20):
    """arching fern frond drawn from single pinnules: thin rachis, narrow pinnae that stay apart down to the rachis; four times supersampled"""
    r = np.random.default_rng(seed); q = 4; W, H = w * q, h * q; from PIL import ImageDraw
    ic, ino, ia = Image.new('RGB', (W, H)), Image.new('RGB', (W, H), (128, 128, 255)), Image.new('L', (W, H)); dc, dn, da = map(ImageDraw.Draw, (ic, ino, ia))
    def shape(p, c, n): p = [tuple(x) for x in p]; dc.polygon(p, tuple(int(min(255, max(0, v))) for v in c)); dn.polygon(p, tuple(int(127.5 + 127.5 * v) for v in n / np.linalg.norm(n))); da.polygon(p, 255)
    ts = np.linspace(0, 1, 80); X = W / 2 + W * .035 * np.sin(ts * 2.4 + seed) * ts; Y = H - 4 - ts * (H - 14 * q); at = lambda t: np.array([np.interp(t, ts, X), np.interp(t, ts, Y)])
    def pinnule(p, d, L, wd, tone, side):          # two halves of a blunt leaflet, folded along its nerve
        e = np.array([-d[1], d[0]]); prof = [(0, .55), (.35, 1.), (.75, .80), (1., .12)]
        for s in (-1, 1): shape([p] + [p + d * L * t + e * s * wd * .5 * k for t, k in prof] + [p + d * L], np.array(tone) * (1.10 if s * side > 0 else .86), np.array([e[0] * s * .45, -e[1] * s * .45, .85]))
    for i in range(pairs - 1, -1, -1):
        t = .17 + .80 * (i / (pairs - 1)) ** .95; L = W * .47 * (math.sin(min(1., (1 - t) * 1.55 + .10) * math.pi / 2) ** .8) * (.70 if i == 0 else .88 if i == 1 else 1.)
        for sd in (-1, 1):
            if dead and r.random() < .10 * dead: continue
            p = at(t + (.010 if sd > 0 else 0)); ang = math.radians(74 - 30 * t + r.normal(0, 3.5 + 7 * dead)); droop = r.normal(.10, .08) + .25 * dead * r.random(); L_ = L * r.uniform(.90, 1.06); n = max(4, int(L_ / (q * 4.3))); base = np.array(tones[r.integers(len(tones))], float) * r.uniform(.86, 1.14); pts = [p]; a = ang
            for k in range(n): d = np.array([math.sin(a) * sd, -math.cos(a)]); pts.append(pts[-1] + d * L_ / n); a += droop / n * 2.
            for k in range(n):
                v = k / n; d = (pts[k + 1] - pts[k]) / (L_ / n); wl = L_ * .140 * (1 - v ** 1.6 * .80) + q * .9; tone = base * (1 - .10 * v) * r.uniform(.90, 1.10)
                if r.random() < .10 + .22 * v * (1 + dead): tone = tone * .5 + np.array([118, 88, 56]) * .5
                for s in (-1, 1): g = np.array([d[0] * .62 - s * d[1] * .80, d[1] * .62 + s * d[0] * .80]); pinnule(pts[k], g / np.linalg.norm(g), wl, L_ / n * .92, tone, s)
            for k in range(n): f = q * .55 * (1 - .7 * k / n) + .3; d = (pts[k + 1] - pts[k]); e = np.array([-d[1], d[0]]) / np.linalg.norm(d) * f; shape([pts[k] - e, pts[k + 1] - e * .85, pts[k + 1] + e * .85, pts[k] + e], base * .78 + np.array([26, 18, 6]), np.array([0, 0, 1.]))
    for k in range(79): f = q * (1.55 - 1.15 * ts[k]); p0, p1 = at(ts[k]), at(ts[k + 1]); shape([p0 - [f, 0], p1 - [f, 0], p1 + [f, 0], p0 + [f, 0]], np.array([104, 84, 54]) * (1.05 - .25 * dead), np.array([0, 0, 1.]))
    al = resize(np.asarray(ia, np.float32) / 255, w, h); a_ = np.asarray(ia, np.float32)[..., None] / 255; c = resize(lin(np.asarray(ic, np.float32) / 255) * a_, w, h); n_ = resize((np.asarray(ino, np.float32) / 127.5 - 1) * a_, w, h); e = np.maximum(al, .02)[..., None]; f = Noise(seed + 60).fbm(np.stack(np.broadcast_arrays(np.arange(w)[None] / 40., np.arange(h)[:, None] / 40., seed), -1), 1., 3)[..., None]
    return c / e * (.72 + .56 * f), n_ / e, np.clip(al, 0, 1), np.full((h, w), .82, np.float32)


GREEN, FADE, TAN = [(80, 90, 46), (88, 92, 48), (74, 84, 44)], [(104, 96, 50), (94, 94, 48), (114, 96, 56)], [(120, 92, 58), (108, 80, 52), (126, 100, 66)]
for i, (sd, tn, dd) in enumerate(((1, GREEN, 0.), (4, GREEN + FADE, .2), (7, FADE, .5), (9, TAN, 1.))): place(f'fern{i}', frond(sd, tn, dd), x, 0, 128, 512, pad=2, fat=0, nscale=.8); x += 128


def wither(p, amount, seed, tone=(104, 80, 54), reach=.16):
    """brown, dry rims and blotches of a frost-bitten leaf"""
    c, n, a, r = p; h, w = a.shape; d = ndi.distance_transform_edt(a > .5) / (min(h, w) * reach); yy, xx = np.mgrid[0:h, 0:w] / float(min(h, w)); f = Noise(seed).fbm(np.stack([xx * 4, yy * 4, xx * 0], -1), 1.5, 4); k = smooth(amount + .9 * (f - .5) - .55 * np.clip(d, 0, 1.6), -.12, .22)[..., None]; l = lum(c)[..., None]; return c * (1 - k) + l / max(l[a > .6].mean(), 1e-3) * lin(np.array(tone, np.float32) / 255) * k, n, a, r


place('dand', wither(grade(extract('Leaf002', 1), (74, 80, 46), .75, sat=.8), .16, 71), x, 0, 192, 512, fat=1.2); x += 192
# ---- row B: short grass, herbs (y 512..768)
x = 0
for k in ('short0', 'short1', 'short2'):
    d = np.load(f'{WORK}/cards/{k}.npz'); p = (d['color'], d['normal'] * 2 - 1, d['alpha'], np.full(d['alpha'].shape, .82, np.float32))
    place('g_' + k, p, x, 512, 256, 256, pad=0, bleed=True, fat=1.3); x += 256
place('worm0', wither(grade(extract('Leaf003', 0), (84, 90, 62), .6), -.06, 72), x, 512, 160, 256, fat=1.2); x += 160
place('worm1', wither(grade(extract('Leaf003', 1), (98, 98, 68), .6), .10, 73), x, 512, 160, 256, fat=1.2); x += 160
for i, (k, t) in enumerate(((0, (76, 78, 46)), (3, (86, 80, 48)))):
    place(f'viola{i}', wither(grade(extract('LeafSet023', k, 1), t, .75, sat=.55), (.14, .32)[i], 74 + i), x, 512, 160, 256, fat=1.1); x += 160
place('dand1', wither(grade(extract('Leaf002', 1), (84, 80, 48), .75, sat=.7), .36, 76, (112, 86, 56)), x, 512, 96, 256, fat=1.2); x += 96
place('basal', wither(grade(extract('LeafSet020', 3), (98, 80, 54), .7, sat=.7), .45, 77, (92, 70, 50)), x, 512, 96, 256, fat=1.15); x += 96      # dead basal leaf
# ---- row C: fallen leaves 10 x 2 cells of 192 (y 768..1152), stem at the bottom
RUST, OCH, BRN, PALE, WINE, DRK = (122, 80, 50), (142, 106, 60), (102, 73, 51), (144, 119, 88), (104, 56, 42), (79, 60, 46)
leaves = [('oak', 'LeafSet012', 0, -1, RUST), ('oak', 'LeafSet012', 2, -1, OCH), ('oak', 'LeafSet012', 4, -1, BRN), ('oak', 'LeafSet012', 5, -1, PALE), ('oak', 'LeafSet012', 6, -1, RUST), ('oak', 'LeafSet012', 3, -1, DRK),
          ('zel', 'LeafSet011', 0, 0, BRN), ('zel', 'LeafSet011', 2, 0, RUST), ('zel', 'LeafSet011', 5, 0, OCH), ('zel', 'LeafSet011', 4, 0, DRK), ('zel', 'LeafSet011', 1, 0, PALE),
          ('map', 'LeafSet028', 7, 1, WINE), ('map', 'LeafSet028', 5, 1, OCH), ('map', 'LeafSet028', 9, 1, RUST), ('map', 'LeafSet028', 15, 1, (146, 100, 52)), ('map', 'LeafSet028', 12, 1, (90, 52, 42)),
          ('map', 'LeafSet021', 3, 0, PALE), ('zel', 'LeafSet015', 0, 0, (118, 86, 54)), ('zel', 'LeafSet015', 1, 0, OCH), ('oak', 'LeafSet012', 7, -1, OCH)]
for i, (kind, s, k, r, t) in enumerate(leaves):
    ps = pieces(s); k = min(k, len(ps) - 1); place(f'leaf{i}', grade(extract(s, k, r), t, .85, sat=.45, contrast=.95), i % 10 * 192, 768 + i // 10 * 192, 192, 192, fat=1.15); REG[f'leaf{i}'].append(kind)
# ---- row D: needle drift, moss cushion, litter crumbs (y 1152..1664)
def needle_card(w, h, seed, px_m, cover=None, tuft=0):
    """pairs of dead pine needles, 8-12 cm long and about 1.6 mm thick, drawn at three times the size"""
    r = np.random.default_rng(seed); q = 3; W, H = w * q, h * q; C = np.zeros((H, W, 3), np.float32); N = np.zeros((H, W, 3), np.float32); A = np.zeros((H, W), np.float32); n = Noise(seed); tones = lin(np.array([(108, 77, 52), (98, 83, 68), (76, 59, 46), (128, 105, 79), (114, 85, 58), (90, 75, 62)], np.float32) / 255); S = px_m * q

    def strand(p, a, L, bend, tone, sh):
        m = int(L * S * 1.6); t = np.linspace(0, 1, m)[:, None]; hw = .00080 * S * np.minimum(1, (1.03 - t) * 9) ** .6 * np.where(t < .07, 1.35, 1.); an = a + bend * t; step = L * S / m; x = p[0] + np.cumsum(np.cos(an), 0) * step; y = p[1] + np.cumsum(np.sin(an), 0) * step; u = np.linspace(-1, 1, int(hw.max() * 4) + 3)[None]; X = np.round(x - np.sin(an) * u * hw).astype(int); Y = np.round(y + np.cos(an) * u * hw).astype(int); ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < H); shade = (.70 + .42 * (1 - u * u)) * np.where(t < .07, .55, 1.) * (1 - .25 * smooth(t, .8, 1.)) * sh * (.85 + .3 * n(np.stack([t * 14 + a, t * 0, t * 0], -1).reshape(-1, 3))[:, None]); c = tone * shade[..., None]; nn = np.stack([-np.sin(an) * u * .75, -np.cos(an) * u * .75, np.sqrt(1 - .56 * u * u) * np.ones_like(t)], -1); C[Y[ok], X[ok]] = c[ok]; N[Y[ok], X[ok]] = nn[ok]; A[Y[ok], X[ok]] = 1
    if tuft:                                    # the tip of a twig that fell with its needles
        for i in range(tuft): a = -math.pi / 2 + r.normal(0, .62); strand((W / 2 + r.normal(0, 3), H - 8 - r.uniform(0, H * .12)), a, r.uniform(.70, .98) * h / px_m * .96, r.normal(0, .35), tones[r.integers(6)], .6 + .5 * i / tuft)
    else:
        k = 0; tries = 0
        while (A[::4, ::4].mean() < cover) and tries < 4000:
            tries += 1; x, y = r.uniform(-.44, .44, 2); d = n.fbm(np.array([[x * 3.3 + 5, y * 3.3 * h / w + 5, seed]], np.float32), 1., 3)[0]
            if d + .30 * r.random() - 1.15 * max(0, math.hypot(x, y) - .16) < .50: continue
            L = r.uniform(.080, .120); a = r.normal(.5, .75) + (math.pi if r.random() < .5 else 0); p = ((x + .5) * W - math.cos(a) * L * S / 2, (y + .5) * H - math.sin(a) * L * S / 2); tone = tones[r.integers(6)] * r.uniform(.8, 1.15); sh = min(1, .55 + tries / 700); b = r.normal(0, .28); strand(p, a, L, b, tone, sh); strand(p, a + r.uniform(.05, .30) * r.choice([-1, 1]), L * r.uniform(.94, 1.), b + r.normal(0, .12), tone * r.uniform(.9, 1.1), sh); k += 1
    d = lambda v: resize(v, w, h); al = d(A); C, N = d(C), d(N); e = np.maximum(al, .02)[..., None]; return C / e, N / e, al, np.full((h, w), .8, np.float32)


place('needles0', needle_card(640, 512, 2, 1160, .36), 0, 1152, 640, 512, pad=2, fat=1.5)
place('needles1', needle_card(512, 512, 3, 1050, .31), 640, 1152, 512, 512, pad=2, fat=1.5)
for i in range(4): place(f'nclump{i}', needle_card(152, 184, 20 + i, 1500, tuft=[16, 11, 20, 9][i]), 768 + 160 * i, 1664, 160, 192, fat=1.4)
N3 = Noise(3); m1 = (lin(acg('Moss001', 'Color')), acg('Moss001', 'NormalGL') * 2 - 1, None, acg('Moss001', 'Roughness')); dis = acg('Moss001', 'Displacement'); dis = dis[..., 0] if dis.ndim == 3 else dis


def moss_mat(seed, x0, y0, asp):
    """irregular mat that breaks up into single tufts at its edge; olive, rust and dark brown parts"""
    yy, xx = np.mgrid[0:1024, 0:1024] / 1024.; Q = np.stack([xx, yy, xx * 0 + seed], -1); h = dis[y0:y0 + 1024, x0:x0 + 1024]; h = (h - np.percentile(h, 2)) / (np.percentile(h, 98) - np.percentile(h, 2)); n1, n2 = Noise(seed), Noise(seed + 1); r = np.hypot((xx - .5) * 2, (yy - .5) * 2 * asp); e = 1.02 + .95 * (n1.fbm(Q, 3.2, 3) - .5) + .42 * (n2.fbm(Q, 13., 3) - .5) + .40 * (h - .5) - r * 1.18; a = smooth(e, .0, .07); t = lin(np.array([(88, 86, 50), (112, 98, 56), (74, 60, 42)], np.float32) / 255); k1, k2 = smooth(n2.fbm(Q, 5., 3), .48, .62)[..., None], smooth(n1.fbm(Q, 8., 3) + .22 * (.25 - np.clip(e, 0, 1)), .56, .70)[..., None]; tone = (t[0] * (1 - k1) + t[1] * k1) * (1 - k2) + t[2] * k2; c = m1[0][y0:y0 + 1024, x0:x0 + 1024]; l = lum(c)[..., None]; l = l / l.mean(); c = tone * (.45 + .55 * (c / c.mean((0, 1)))) * l ** .35 * np.clip(.35 + 1.1 * h, .3, 1.5)[..., None] * (.70 + .30 * smooth(e, 0, .35))[..., None]; return c.astype(np.float32), m1[1][y0:y0 + 1024, x0:x0 + 1024], a, m1[3][y0:y0 + 1024, x0:x0 + 1024]


place('moss', moss_mat(5, 0, 0, 1.), 1152, 1152, 512, 512, pad=2, fat=1.1, nscale=1.2); place('moss1', moss_mat(17, 900, 700, 1.22), 1664, 1280, 384, 384, pad=2, fat=1.1, nscale=1.2)
# ---- daisies, stems, twigs, bark, cone, mushroom (rest)
for i, k in enumerate((0, 1, 3)): place(f'daisy{i}', (lambda q: (q[0] * np.array([.80, .77, .80]), *q[1:]))(extract('FlowerSet001', k)), 1664 + i * 128, 1152, 128, 128, fat=1.1, anchor='center')


def patch(path, box, target, keep=.6, rot=0, nor_path=None):
    im = lin(np.asarray(Image.open(path).convert('RGB'), np.float32) / 255); x0, y0, x1, y1 = box; c = im[y0:y1, x0:x1]
    n = (np.asarray(Image.open(nor_path).convert('RGB'), np.float32) / 255 * 2 - 1)[y0:y1, x0:x1] if nor_path else np.tile(np.array([0, 0, 1.]), (*c.shape[:2], 1))
    p = rot90((c, n, np.ones(c.shape[:2], np.float32), np.full(c.shape[:2], .9, np.float32)), rot); return grade(p, target, keep)


db = f'{WORK}/scan/dry_branches_medium_01/textures/dry_branches_medium_01_%s_2k.jpg'
place('twig0', patch(db % 'diff', (840, 1270, 980, 1930), (98, 80, 62), .7, 1, db % 'nor_gl'), 0, 1664, 768, 96, keep_aspect=False, fat=0, bleed=True)
place('twig1', patch(db % 'diff', (840, 1270, 980, 1930), (114, 98, 80), .55, 3, db % 'nor_gl'), 0, 1760, 768, 96, keep_aspect=False, fat=0, bleed=True)
place('stem', patch(db % 'diff', (840, 1180, 900, 2030), (88, 84, 52), .15, 1, None), 0, 1856, 768, 32, keep_aspect=False, fat=0, bleed=True)


def flake(seed, x0, y0):
    """flake of pine bark with a torn outline and a paler, layered rim"""
    pb = SRC + '/tex/pine_bark/'; n = 1024; box = (x0, y0, x0 + 168, y0 + 200); c = lin(np.asarray(Image.open(pb + 'diffuse.jpg').convert('RGB').resize((2048, 2048)).crop(box), np.float32) / 255); nr = np.asarray(Image.open(pb + 'nor_gl.jpg').convert('RGB').resize((2048, 2048)).crop(box), np.float32) / 127.5 - 1; yy, xx = np.mgrid[0:200, 0:168].astype(np.float32); u, v = xx / 168 * 2 - 1, yy / 200 * 2 - 1; Q = np.stack([xx / 168, yy / 168, xx * 0 + seed], -1); f = Noise(seed); e = .84 - ((np.abs(u) * [1.15, 1.5, 1.25, 1.75][seed % 4]) ** 2.6 + np.abs(v + .2 * u) ** 3.2) ** (1 / 2.8) + .42 * (f.fbm(Q, 3.2, 3) - .5) + .16 * (f.fbm(Q * np.array([3., .6, 1]), 7., 2) - .5); a = smooth(e, 0, .035); rim = 1 - smooth(e, .02, .13); c = c / c.mean((0, 1)); l = lum(c)[..., None]; c = (l + (c - l) * .55) * lin(np.array([(104, 80, 62), (92, 78, 66), (118, 86, 62), (86, 70, 56)][seed % 4], np.float32) / 255); c = c * (1 - .45 * rim[..., None]) + lin(np.array([146, 104, 70], np.float32) / 255) * .45 * rim[..., None]; gy, gx = np.gradient(np.clip(e, 0, .12)); nr = nr + np.stack([-gx * 14, gy * 14, 0 * gx], -1); return c.astype(np.float32), (nr / np.linalg.norm(nr, axis=-1, keepdims=True)).astype(np.float32), a, np.full(a.shape, .88, np.float32)


for i, (x, y) in enumerate([(100, 300), (700, 900), (1240, 420), (400, 1500)]): place(f'flake{i}', flake(40 + i, x, y), 1408 + 160 * i, 1664, 160, 192, fat=1.1)
if os.path.exists(WORK + '/cards/cone.npz'):
    d = np.load(WORK + '/cards/cone.npz'); place('cone', (d['color'], d['normal'] * 2 - 1, d['alpha'], np.full(d['alpha'].shape, .85, np.float32)), 512, 1888, 128, 160, fat=1.05)


def mush():                                     # top: cap (centre left radial brown to pale rim), bottom: stem
    yy, xx = np.mgrid[0:160, 0:128] / 128.; q = np.stack([xx, yy, xx * 0], -1); n = N3.fbm(q, 14, 4); s = N3.fbm(q * np.array([1, .08, 1]), 60, 2)
    cap = lin(np.array([150, 104, 66]) / 255) * (.6 + .8 * n[..., None]); stm = lin(np.array([178, 158, 128]) / 255) * (.65 + .7 * s[..., None])
    t = smooth(yy, .60, .64)[..., None]; rim = smooth(yy, .38, .60)[..., None]; c = (cap * (1 - rim) + lin(np.array([184, 148, 104]) / 255) * (.8 + .4 * s[..., None]) * rim) * (1 - t) + stm * t
    return c.astype(np.float32), np.tile(np.array([0, 0, 1.], np.float32), (160, 128, 1)), np.ones((160, 128), np.float32), np.full((160, 128), .6, np.float32)


place('mush', mush(), 640, 1888, 128, 160, keep_aspect=False, fat=0, bleed=True)
keep = np.zeros((A, A), bool)
for k in ('mush', 'viola0', 'viola1', 'cone'): x0, y0, x1, y1 = (int(q * A) for q in REG[k][:4]); keep[A - y1:A - y0, x0:x1] = True
rou = np.where(keep, rou, .46 + .54 * rou)       # dead leaves, grass and moss are matt
for k in ('moss', 'moss1'): x0, y0, x1, y1 = (int(q * A) for q in REG[k][:4]); rou[A - y1:A - y0, x0:x1] = .95
save(TMP + '/cover_color.png', np.dstack([srgb(dilate_fill(col, alp > -1) if False else col), alp])); save(TMP + '/cover_normal.png', nor * .5 + .5)
r2 = np.clip(resize(rou, 512, 512), .55, 1); save(TMP + '/cover_orm.png', np.dstack([np.ones_like(r2), r2, np.zeros_like(r2)])); json.dump(REG, open(TMP + '/cover_regions.json', 'w'), indent=0)
v = np.full((A, A, 3), .22, np.float32); save(TMP + '/cover_preview.jpg', np.concatenate([srgb(col) * alp[..., None] + v * (1 - alp[..., None]), nor * .5 + .5], 1)[::2, ::2])

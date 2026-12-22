"""Builds every texture of the tavern set into work/tavern/tex. Usage: textures.py [name …]"""
import sys, os, zipfile, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from strand import *

SRC = os.path.dirname(os.path.dirname(WORK)); TEX = SRC + '/tex'; OUT = WORK + '/tex'
os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng

STRAW = [lin(c) for c in ((176, 149, 100), (160, 140, 104), (142, 129, 106), (122, 98, 66), (192, 172, 130), (92, 76, 56), (150, 120, 74))]
STRAW_P = np.array([.24, .24, .18, .12, .08, .06, .08])


def path(x, y, ang, length, n, r, bend=.12, wob=.02, z0=0., z1=0., w0=2., w1=1.):
    """Bent strand from its root, walking along ang (radians, 0 = image down)."""
    t = np.linspace(0, 1, n); a = ang + np.cumsum(r.normal(0, wob, n)) + bend * r.normal() * t
    s = length / (n - 1)
    xs = x + np.concatenate([[0], np.cumsum(np.sin(a[:-1]) * s)]); ys = y + np.concatenate([[0], np.cumsum(np.cos(a[:-1]) * s)])
    return np.stack([xs, ys, z0 + (z1 - z0) * t, w0 + (w1 - w0) * t], 1)


def straw(c, r, x, y, ang, L, z0, z1, w, tone=1., stalk=.62, **k):
    col = STRAW[r.choice(len(STRAW), p=STRAW_P / STRAW_P.sum())] * tone * r.uniform(.78, 1.16)
    if r.random() < stalk:
        c.add(path(x, y, ang, L, 9, r, w0=w * .9, w1=w * r.uniform(.55, .9), z0=z0, z1=z1, **k), col, 0., .30)
    else:
        c.add(path(x, y, ang, L, 10, r, w0=w * 1.7, w1=w * .35, z0=z0, z1=z1, **{**dict(bend=.28, wob=.05), **k}), col * 1.08, .8, .4)


def thatch():
    """2048 px = 1.6 m. Rice straw laid down the slope in soft bundles."""
    n = 2048; r = R(1); c = Canvas(n, n)
    # soft dark bed
    for i in range(2600):
        straw(c, r, r.uniform(0, n), r.uniform(0, n), r.normal(0, .12), r.uniform(300, 620), -14, -8, r.uniform(2.2, 3.4), .62)
    clumps = 900
    for i in range(clumps):
        cx, cy = r.uniform(0, n, 2); a0 = r.normal(0, .075); z = r.uniform(-8, 13); tone = r.uniform(.8, 1.14); wid = r.uniform(12, 34); L0 = r.uniform(260, 600)
        for j in range(int(wid * .62)):
            dx = r.normal(0, wid * .5)
            straw(c, r, cx + dx, cy + r.normal(0, 46), a0 + r.normal(0, .035) + dx * .0011, L0 * r.uniform(.75, 1.15),
                  z - 7 - abs(dx) * .12, z + 5 - abs(dx) * .16, r.uniform(1.9, 3.1), tone)
    for i in range(230):  # strays
        straw(c, r, r.uniform(0, n), r.uniform(0, n), r.normal(0, .42), r.uniform(80, 260), 14, 18, r.uniform(1.5, 2.6), 1.1)
    for i in range(500):  # chaff and broken bits
        straw(c, r, r.uniform(0, n), r.uniform(0, n), r.uniform(0, 6.3), r.uniform(14, 50), 13, 14, r.uniform(1.4, 2.4), 1.)
    rgb, nor, a, h, ao = c.result(bg=lin((58, 46, 34)), macro=1.6, cavity=.8)
    rgb *= (.42 + .58 * ao)[..., None]
    grey = rgb.mean(-1, keepdims=True); m = tile_noise(n, 5, 3)[..., None]
    rgb = rgb * (1 - .30 * m) + grey * np.array([1.06, 1., .92]) * .30 * m
    rgb *= (.92 + .16 * tile_noise(n, 7, 4))[..., None]
    rgb = np.minimum(rgb * (np.array([.305, .262, .190]) / rgb.mean((0, 1))), .62)              # sun-bleached: the roof tints it back to gold, brown or moss
    save_rgb(OUT + '/thatch_col.png', rgb); save_nor(OUT + '/thatch_nor.png', nor)
    save_orm(OUT + '/thatch_orm.png', ao, .80 + .16 * (1 - ao))
    print('thatch mean', srgb(rgb.mean((0, 1))) * 255)


def paste(dst, src, x, y):
    dst[y:y + src.shape[0], x:x + src.shape[1]] = src


CELLS = {}


def cell(name, x, y, w, h, n=2048):
    CELLS[name] = [x / n, 1 - (y + h) / n, (x + w) / n, 1 - y / n]  # u0 v0 u1 v1, v up


def ambient(i):
    """CC0 ambientCG set, downloaded once into work/tavern/dl."""
    d = f'{WORK}/dl/{i}'
    if not os.path.exists(f'{d}/{i}_2K-JPG_Color.jpg'):
        os.makedirs(d, exist_ok=True)
        with urllib.request.urlopen(f'https://ambientcg.com/get?file={i}_2K-JPG.zip', timeout=90) as f: open(d + '.zip', 'wb').write(f.read())
        with zipfile.ZipFile(d + '.zip') as z: z.extractall(d)
    return f'{d}/{i}_2K-JPG_'


def foliage():
    """Alpha atlas: loose straw lying on the thatch, tufts, dried radish greens, twigs, dry grass, gourd leaves, fallen leaves, litter."""
    n = 2048; r = R(5)
    RGB = np.zeros((n, n, 3), np.float32); A = np.zeros((n, n), np.float32); N = np.zeros((n, n, 3), np.float32); N[..., 2] = 1; O = np.ones((n, n), np.float32)

    def put(name, c, x, y, cavity=.6):
        rgb, nor, a, h, ao = c.result(macro=1.2, cavity=cavity)
        rgb = rgb / np.maximum(a, .02)[..., None]
        rgb = dilate(rgb * (.5 + .5 * ao)[..., None], a)
        if name[:4] == 'frin': rgb = rgb * body / (rgb * a[..., None]).sum((0, 1)) * a.sum()       # same mean as the straw it lies on
        if name[:4] == 'tuft': rgb = rgb * (.90, .86, .78)                                          # a little more weathered than the thatch
        if name[:4] == 'leaf' or name in ('litter2', 'litter3'): g = rgb.mean(-1, keepdims=True); rgb = (rgb * .66 + g * np.array([1.16, .98, .72]) * .34) * .94   # last year's leaves, bleached
        for d, s in ((RGB, rgb), (N, nor), (A, a), (O, ao)): paste(d, s, x, y)
        cell(name, x, y, c.w, c.h)
    body = load(OUT + '/thatch_col.png').mean((0, 1))
    for k in range(4):   # straw lying on straw: both ends ragged, thinning out to every side
        c = Canvas(512, 512, wrap=(False, False))
        for i in range((430, 380, 330, 280)[k]):
            q = r.uniform(-1, 1); x = 256 + 222 * np.sign(q) * abs(q) ** .85; e = 1 - .55 * abs(q) ** 2.2; y0 = 14 + r.uniform(0, 1) ** 1.3 * 250 + 120 * abs(q) ** 3; L = r.uniform(130, 300) * e
            straw(c, r, x, y0, r.normal(0, .07) + (x - 256) * .00015, min(L, 500 - y0), r.uniform(-8, 4), r.uniform(-8, 8), r.uniform(1.9, 3.2), r.uniform(.80, 1.08), bend=.14)
        for i in range(16): straw(c, r, r.uniform(120, 390), r.uniform(40, 200), r.normal(0, .55), r.uniform(120, 260), 8, 10, r.uniform(1.6, 2.6), 1.08)
        put(f'fringe{k}', c, k * 512, 0)
    for k in range(4):   # loose tufts
        c = Canvas(256, 512, wrap=(False, False))
        for i in range(70):
            straw(c, r, 128 + r.normal(0, 26), r.uniform(-20, 20), r.normal(0, .16), r.uniform(240, 490), r.uniform(-8, 4), r.uniform(-8, 8), r.uniform(1.7, 3.1), r.uniform(.8, 1.15), bend=.3)
        put(f'tuft{k}', c, k * 256, 512)
    for k in range(2):   # siraegi: limp radish leaves dried on the rope; pale stalks, then broad crumpled blades
        w, h = 256, 512; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); rgb, a, H = np.zeros((h, w, 3), np.float32), np.zeros((h, w), np.float32), np.zeros((h, w), np.float32); sh = np.ones((h, w), np.float32); m = 7
        for i in range(m):
            L = r.uniform(370, 500) * (.82 if i < 2 else 1); x0 = 128 + r.normal(0, 20); dx = r.normal(0, 26) + (i - (m - 1) / 2) * 13; ph = r.uniform(0, 6, 3); t = yy / L
            cx = x0 + dx * t + 7 * np.sin(t * 5 + ph[0]) * t; e = r.uniform(20, 34); wb, wc = tile_noise(512, 11, 700 + 20 * k + i, 4)[:h, :w], tile_noise(512, (20, 34), 740 + 20 * k + i, 3)[:h, :w]
            half = 5.5 * (1 - .35 * t) + e * np.clip((t - .24) / .30, 0, 1) ** .8 * np.clip((1.02 - t) / .20, 0, 1) ** .55 * (1 + .34 * np.sin(t * 23 + ph[1] + (xx > cx) * 1.9) + .9 * (wb - .5)); d = np.abs(xx - cx); al = np.clip((half - d) * .9, 0, 1) * (t < 1.02)
            rib = np.clip(1.4 - d / (4.6 * (1 - .7 * np.clip(t, 0, 1))), 0, 1); vein = np.clip(np.sin((t * 30 - d / 17.) * 2.2 + ph[2]) * 3 - 2.2, 0, 1) * (t > .26); hh = 15 * wc + 9 * wb + rib * 7 + vein * 2.5 + 3.5 * np.sin(np.clip(d / np.maximum(half, 1), 0, 1) * np.pi)
            c0, c1 = lin([(112, 108, 64), (96, 96, 56), (122, 108, 66), (100, 90, 56)][r.integers(4)]), lin((74, 66, 42)); q = np.clip(1.7 * (1 - wc) - .35, 0, 1)[..., None]; col = (c0 * (1 - q) + c1 * q) * (.72 + .56 * wb)[..., None]; col = col * (1 - .62 * rib[..., None]) + lin((166, 152, 104)) * .62 * rib[..., None]; st = np.clip((.30 - t) / .07, 0, 1)[..., None]; col = col * (1 - st) + lin((158, 146, 98)) * (.75 + .4 * wb)[..., None] * st
            soft = ndi.gaussian_filter(al, 9); sh = sh * (1 - .55 * soft) * (1 - al) + al * (1 - .30 * np.clip(d / np.maximum(half, 1) * 2 - 1, 0, 1)); rgb = rgb * (1 - al[..., None]) + col * al[..., None]; H = H * (1 - al) + (hh + i * 5) * al; a = np.maximum(a, al)
        gy, gx = np.gradient(ndi.gaussian_filter(H, 1.5)); nn = np.stack([-gx * .34, gy * .34, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); x = 1024 + k * 256; rgb = rgb * sh[..., None]
        paste(RGB, dilate(rgb, a), x, 512); paste(A, a, x, 512); paste(N, nn, x, 512); paste(O, .4 + .6 * sh, x, 512); cell(f'greens{k}', x, 512, 256, 512)
    for k in range(2):   # corn husk peeled back: broad papery blades, roots at the top
        c = Canvas(256, 256, wrap=(False, False))
        for i in range(13):
            q = r.uniform(-1, 1); col = lin([(204, 184, 138), (186, 160, 112), (214, 198, 156), (168, 140, 98)][r.integers(4)]) * r.uniform(.75, 1.05)
            c.add(path(128 + q * 34, -6, q * .42 + r.normal(0, .06), r.uniform(150, 246), 14, r, bend=.45, wob=.03, w0=r.uniform(10, 16), w1=1.2, z0=r.uniform(-9, 9), z1=r.uniform(-9, 9)), col, .6, .75)
        put(f'husk{k}', c, 512 + k * 256, 1280)
    for k in range(2):   # brushwood twigs, tips down
        c = Canvas(256, 512, wrap=(False, False))
        for i in range(26):
            col = lin([(96, 70, 54), (112, 84, 62), (78, 58, 48), (124, 100, 78)][r.integers(4)]) * r.uniform(.75, 1.2)
            p = path(128 + r.normal(0, 34), -10, r.normal(0, .08), r.uniform(300, 490), 14, r, bend=.2, wob=.05, w0=r.uniform(2.4, 4), w1=1.1, z0=r.uniform(-9, 9), z1=r.uniform(-9, 9)); c.add(p, col, 0., .4)
            for q in range(4, 14, 2):
                c.add(path(p[q, 0], p[q, 1], r.choice([-1, 1]) * r.uniform(.25, .6), r.uniform(50, 150), 7, r, bend=.3, wob=.06, w0=1.6, w1=.8, z0=p[q, 2], z1=p[q, 2] + 5), col * 1.1, 0., .4)
        put(f'twig{k}', c, 1536 + k * 256, 512)
    for k in range(4):   # dry grass growing up from the bottom edge
        c = Canvas(256, 512, wrap=(False, False)); pal = [(150, 132, 84), (124, 116, 70), (104, 104, 62), (168, 150, 104), (92, 92, 54)]
        for i in range(64):
            col = lin(pal[r.integers(5)]) * r.uniform(.75, 1.15)
            c.add(path(128 + r.normal(0, 16), 520, np.pi + r.normal(0, .26), r.uniform(180, 480), 12, r, bend=.75, wob=.04, w0=r.uniform(3.4, 5.6), w1=1.2, z0=r.uniform(-6, 6), z1=r.uniform(-6, 6)), col, .75, .35)
        put(f'grass{k}', c, k * 256, 1024) if k < 2 else None
    for k in range(2):   # withered gourd leaf: broad, five soft lobes, notched at the stalk
        m = 256; yy, xx = np.mgrid[0:m, 0:m].astype(np.float32); w1, w2 = tile_noise(m, 4, 70 + k, 3) - .5, tile_noise(m, 4, 80 + k, 3) - .5
        X, Y = (xx - 128) / 116 + .34 * w1, (yy - 92) / 128 + .34 * w2; th = np.arctan2(X, Y); d = np.hypot(X, Y); lob = np.zeros_like(d)   # tip points down
        for t0, am, wd in ((0, 1., .42), (.98, .90, .40), (-.98, .94, .40), (1.95, .74, .42), (-1.95, .70, .42)): lob = np.maximum(lob, am * np.exp(-((th - t0) / wd) ** 2))
        R_ = (.60 + .40 * lob) * (1 - .62 * np.exp(-((np.abs(th) - np.pi) / .26) ** 2)) + .05 * (tile_noise(m, 22, 90 + k, 2) - .5); al = np.clip((R_ - d) * 60, 0, 1)
        hole = np.clip((tile_noise(m, 7, 95 + k, 3) - .70) * 26, 0, 1); al = al * (1 - hole) if k else al
        vein = np.zeros_like(d); h = 9 * tile_noise(m, 9, 99 + k, 4)
        for t0 in (0, .98, -.98, 1.95, -1.95): vein = np.maximum(vein, np.clip(1.3 - np.abs(np.sin(th - t0)) * d / (.020 + .012 * (1 - d)), 0, 1) * (np.cos(th - t0) > 0) * np.clip((1.0 - d) * 6, 0, 1))
        side = np.clip(np.sin((d * 7.5 - np.abs(np.angle(np.exp(1j * th * 5))) * .9) * 6.28) * 3 - 2.2, 0, 1); h += vein * 7 + side * 2; bl = tile_noise(m, 6, 110 + k, 4); col = lin((176, 148, 98)) * (1 - bl[..., None]) + lin((126, 98, 64)) * bl[..., None]
        col = col * (.62 + .76 * tile_noise(m, 18, 120 + k, 3))[..., None] * (1 - .3 * np.clip(d / np.maximum(R_, .1) * 3 - 2.2, 0, 1))[..., None]; col = col * (1 - .45 * vein[..., None]) + lin((196, 174, 126)) * .45 * vein[..., None]
        gy, gx = np.gradient(ndi.gaussian_filter(h, 1.2)); nn = np.stack([-gx * .55, gy * .55, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); x = 512 + 256 * k
        paste(RGB, dilate(col.astype(np.float32), al), x, 1024); paste(A, al, x, 1024); paste(N, nn, x, 1024); cell(f'vine{k}', x, 1024, 256, 256)
    # fallen leaves recoloured from CC0 scans
    k = 0; LV = [('LeafSet024', (0, 0)), ('LeafSet024', (1, 1)), ('LeafSet024', (2, 2)), ('LeafSet022', (0, 0)), ('LeafSet022', (1, 0)), ('LeafSet014', (0, 1)), ('LeafSet014', (1, 0)), ('LeafSet024', (0, 2))]
    HUE = [(116, 94, 68), (98, 82, 62), (132, 112, 80), (104, 84, 64), (92, 80, 64), (138, 122, 90), (110, 90, 66), (98, 88, 72)]   # last year's oak: grey-brown, never red
    from PIL import Image
    for (s, (i, j)), hue in zip(LV, HUE):
        b = ambient(s); col = load(b + 'Color.jpg'); op = load(b + 'Opacity.jpg', linear=False)[..., 0]; nr = load(b + 'NormalGL.jpg', linear=False) * 2 - 1
        rows = 3 if s == 'LeafSet024' else 2; w, h = 2048 // 3, 2048 // rows; sl = np.s_[j * h:(j + 1) * h, i * w:(i + 1) * w]
        o = op[sl]; ys, xs = np.where(o > .5); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); m = max(y1 - y0, x1 - x0) + 12; cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
        Y, X = np.meshgrid(np.linspace(cy - m / 2, cy + m / 2, 256), np.linspace(cx - m / 2, cx + m / 2, 256), indexing='ij')
        samp = lambda im: ndi.map_coordinates(ndi.gaussian_filter(im, m / 512), [Y.clip(0, h - 1), X.clip(0, w - 1)], order=1, mode='constant')
        a = samp(o); lum = samp(col[sl].mean(-1)); lum = lum / max(1e-4, lum[a > .6].mean())
        blot = tile_noise(256, 5, 90 + k); tint = lin(hue)
        rgb = tint * (lum ** 1.3)[..., None] * (.62 + .76 * blot)[..., None]
        rgb = rgb * (1 - .5 * np.clip(blot * 2.2 - 1.25, 0, 1))[..., None]
        nn = np.stack([samp(nr[sl][..., q]) for q in range(3)], -1); nn[..., 2] = np.maximum(nn[..., 2], .3); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        x, y = 1024 + (k % 4) * 256, 1024 + (k // 4) * 256
        paste(RGB, dilate(rgb.astype(np.float32), a), x, y); paste(A, a, x, y); paste(N, nn, x, y); cell(f'leaf{k}', x, y, 256, 256); k += 1
    leaves = [(RGB[1024 + (q // 4) * 256:1280 + (q // 4) * 256, 1024 + (q % 4) * 256:1280 + (q % 4) * 256], A[1024 + (q // 4) * 256:1280 + (q // 4) * 256, 1024 + (q % 4) * 256:1280 + (q % 4) * 256]) for q in range(8)]
    for k in range(4):   # litter patches seen from above; bold strokes so that the alpha test survives mip mapping
        c = Canvas(512, 512, wrap=(False, False)); rad = lambda s: np.clip(256 + r.normal(0, s, 2), 40, 472)
        for i in range((260, 150, 0, 40)[k]):
            straw(c, r, *rad(88), r.uniform(0, 6.3), r.uniform(50, 190) * (.7 if k else 1), r.uniform(-6, 6), r.uniform(-6, 6), r.uniform(2.6, 4.6), r.uniform(.6, 1.05), stalk=.95, bend=.3)
        for i in range((0, 70, 520, 170)[k]):
            x, y = rad(92); a0 = r.uniform(0, 6.3); col = lin([(110, 90, 66), (96, 80, 60), (126, 106, 78)][r.integers(3)]) * r.uniform(.7, 1.15); z = r.uniform(-6, 6); L = r.uniform(70, 125)
            for sg in (-1, 1): c.add(path(x, y, a0 + sg * r.uniform(.03, .10), L, 7, r, bend=.25, w0=2.9, w1=1.8, z0=z, z1=z + 2), col, 0., .2)
        rgb, nor, a, h, ao = c.result(macro=1.2, cavity=.5); rgb = rgb / np.maximum(a, .02)[..., None]
        if k == 3:
            for i in range(46):
                lr, la = leaves[r.integers(8)]; ang = r.uniform(0, 360); z = r.uniform(.26, .42)
                t = lambda im: ndi.zoom(ndi.rotate(im, ang, reshape=False, order=1), z, order=1)
                aa = t(la); cc = np.dstack([t(lr[..., q]) for q in range(3)]); s = aa.shape[0]; x, y = (np.clip(256 + r.normal(0, 90, 2), s // 2 + 4, 508 - s // 2) - s // 2).astype(int)
                m = np.clip(aa * 1.6 - .3, 0, 1)[..., None]; sl = np.s_[y:y + s, x:x + s]
                rgb[sl] = rgb[sl] * (1 - m) + cc * r.uniform(.75, 1.15) * m; a[sl] = np.maximum(a[sl], m[..., 0]); nor[sl] = nor[sl] * (1 - m) + np.array([0, 0, 1]) * m
        rgb = dilate(rgb * (.5 + .5 * ao)[..., None], a)
        for d, s in ((RGB, rgb), (N, nor), (A, a), (O, ao)): paste(d, s, k * 512, 1536)
        cell(f'litter{k}', k * 512, 1536, 512, 512)
    save_rgb(OUT + '/foliage_col.png', RGB, A); save_nor(OUT + '/foliage_nor.png', N); save_orm(OUT + '/foliage_orm.png', O, .78 + .15 * (1 - O))
    import json; json.dump(CELLS, open(OUT + '/foliage.json', 'w'))


def weave():
    """Opaque trims, all rows tile in u: rope, basket, sedge mat, coarse straw weave, bark + end grain."""
    n = 2048; r = R(8)
    RGB = np.zeros((n, n, 3)); N = np.zeros((n, n, 3)); O = np.ones((n, n)); RO = np.full((n, n), .85); CELLS.clear()

    def put(name, c, y, cav=.6, macro=1.4, dark=.45):
        rgb, nor, a, h, ao = c.result(bg=lin((52, 40, 29)), macro=macro, cavity=cav)
        paste(RGB, rgb * (1 - dark + dark * ao)[..., None], 0, y); paste(N, nor, 0, y); paste(O, ao, 0, y); cell(name, 0, y, c.w, c.h)
    c = Canvas(n, 256); pitch = n / 13          # rope: 2048 px = .8 m, v = circumference
    for i in range(2300):
        ply = r.integers(2); u0 = r.uniform(0, n); o0 = r.uniform(-1, 1); L = r.uniform(120, 330); t = np.linspace(0, 1, 12); u = u0 + t * L * .52
        o = np.clip(o0 + (t - .5) * r.uniform(-.5, .2), -.97, .97); v = 256 * ((u / pitch) + ply / 2) + o * 60 - 256 * int(u0 / pitch)
        z = 46 * np.sqrt(1 - o ** 2) + r.uniform(-4, 4)
        col = STRAW[r.choice(7, p=STRAW_P / STRAW_P.sum())] * r.uniform(.7, 1.12)
        c.add(np.stack([u, v, z, np.full(12, r.uniform(2.2, 4.2))], 1), col, .2, .35)
    put('rope', c, 0, .5)
    c = Canvas(n, 512); ribs = 40; rp = n / ribs; rows = 30; rh = 512 / rows       # splint basket: 1.0 × .25 m
    for i in range(ribs):
        c.add(np.stack([np.full(24, (i + .5) * rp) + r.normal(0, .8, 24), np.linspace(-20, 532, 24), np.zeros(24), np.full(24, 9.)], 1), lin((150, 118, 76)) * r.uniform(.75, 1.1), .9, .3)
    for j in range(rows):
        t = np.arange(0, n + 1, rp / 6); col = lin([(164, 130, 82), (148, 114, 70), (176, 144, 96), (130, 98, 62)][r.integers(4)]) * r.uniform(.85, 1.1)
        c.add(np.stack([t, (j + .5) * rh + ndi.gaussian_filter1d(r.normal(0, 6, len(t)), 9, mode='wrap'), 7.5 * np.cos(np.pi * (t / rp - .5 + j)), np.full(len(t), rh * .56)], 1), col, .75, .4)
    put('basket', c, 256, .8)
    c = Canvas(n, 256); warp = 40; wp = n / warp; rows = 42; rh = 256 / rows    # sedge mat: 1.0 × .125 m
    for j in range(rows):
        x = r.uniform(0, n)
        while x < n * 1.98:
            L = r.uniform(500, 1500); t = np.linspace(0, L, 40); col = lin([(178, 156, 108), (166, 142, 94), (186, 168, 124), (150, 126, 82)][r.choice(4, p=[.4, .3, .2, .1])]) * r.uniform(.88, 1.1)
            c.add(np.stack([x + t, (j + .5) * rh + np.cumsum(r.normal(0, .06, 40)), 2.2 * np.cos(np.pi * ((x + t) / wp + j)), np.full(40, rh * .58)], 1), col, .55, .28); x += L
    for i in range(warp):
        t = np.arange(0, 257, rh / 3)
        for s in (0, 1): c.add(np.stack([np.full(len(t), (i + .5) * wp) + 1.6 * np.cos(np.pi * (t / rh + s)), t, 1.6 + 2.4 * np.cos(np.pi * (t / rh + s)), np.full(len(t), 1.5)], 1), lin((128, 104, 70)), 0., .2)
    put('mat', c, 1280, .9)
    c = Canvas(n, 512); warp = 24; wp = n / warp; rows = 20; rh = 512 / rows    # coarse straw sacking / threshing mat: 1.0 × .25 m
    for j in range(rows):
        for i in range(150):
            x = r.uniform(0, n); L = r.uniform(180, 420); t = np.linspace(0, 1, 26); o = r.uniform(-1, 1); xs = x + t * L
            col = STRAW[r.choice(7, p=STRAW_P / STRAW_P.sum())] * r.uniform(.75, 1.12)
            c.add(np.stack([xs, (j + .5) * rh + o * rh * .42 + np.sin(xs * .02 + o * 3) * 2, 8 * np.cos(np.pi * (xs / wp + j)) + 9 * np.sqrt(1 - o * o), np.full(26, r.uniform(1.8, 3.2))], 1), col, .3, .35)
    for i in range(warp):
        t = np.arange(0, 513, rh / 4)
        for q in range(9): o = (q - 4) / 4; c.add(np.stack([np.full(len(t), (i + .5) * wp) + o * 6, t + r.uniform(0, 5), 7 - 11 * np.cos(np.pi * (t / rh + .5 + i)) + 4 * np.sqrt(1 - o * o * .9), np.full(len(t), 1.8)], 1), lin((138, 112, 74)) * r.uniform(.8, 1.1), 0., .3)
    put('coarse', c, 768, .5)
    b = TEX + '/jolcham_oak_bark_01'; col = load(b + '/diffuse.jpg'); nr = load(b + '/nor_gl.jpg', linear=False) * 2 - 1   # bark, trunk axis along u
    g = col.mean(-1, keepdims=True); g = g / g.mean(); col = lin((112, 96, 80)) * (.35 + .65 * g) * (col / np.maximum(col.mean(-1, keepdims=True), 1e-3)) ** .35
    crop = lambda im: ndi.zoom(np.rot90(im[300:1580, 500:1012]), (.5, 1, 1), order=1)
    cc, nn = crop(col), crop(nr); nn = np.stack([nn[..., 1], -nn[..., 0], nn[..., 2]], -1)
    paste(RGB, np.clip(cc, .01, .5), 0, 1536); paste(N, nn / np.linalg.norm(nn, axis=-1, keepdims=True), 0, 1536); cell('bark', 0, 1536, 1280, 256)
    for k in range(5):   # end grain of cut wood: pith, growth rings, drying cracks from the heart, saw marks, weathered grey
        m = 256; yy, xx = np.mgrid[0:m, 0:m].astype(np.float32); cx, cy = 128 + r.normal(0, 7, 2); X, Y = (xx - cx) / 120, (yy - cy) / 120; d = np.hypot(X, Y) * (1 + .16 * (tile_noise(m, 3, 40 + k, 2) - .5)); a = np.arctan2(Y, X)
        ph = (d ** .8 * r.uniform(9, 14) + .5 * tile_noise(m, 4, 44 + k, 2)) % 1.; ring = np.clip(ph * 1.25 - .25, 0, 1) ** 2.2; fine = tile_noise(m, 70, 60 + k, 2); q = r.uniform(0, 3.1); saw = np.sin((xx * np.cos(q) + yy * np.sin(q)) * .62 + 5 * tile_noise(m, 3, 130 + k, 2)) * .5 + .5
        crack = np.zeros((m, m)); a0 = r.uniform(-np.pi, np.pi)
        for j in range(3 + k % 3):
            t0 = a0 + j * 6.283 / (3 + k % 3) + r.normal(0, .3); wd = r.uniform(.020, .045) * (1.6 if j == 0 else 1); s0 = 0 if j < 2 else r.uniform(.1, .4)
            off = np.angle(np.exp(1j * (a - t0 - .10 * np.sin(d * 7 + j)))) * d; crack = np.maximum(crack, np.clip(1.25 - np.abs(off) / (wd * np.clip(d * 1.3, .22, 1)), 0, 1) * np.clip((d - s0) * 14, 0, 1) * (np.cos(a - t0) > 0))
        for j in range(16): t0 = r.uniform(-np.pi, np.pi); s0 = r.uniform(.25, .8); off = np.angle(np.exp(1j * (a - t0))) * d; crack = np.maximum(crack, .55 * np.clip(1 - np.abs(off) / .010, 0, 1) * np.clip((d - s0) * 30, 0, 1) * np.clip((s0 + .28 - d) * 30, 0, 1))
        grey = np.clip(tile_noise(m, 3, 140 + k, 4) * 2.2 - .55 + (.35, -.1, .15, .5, .0)[k], 0, 1)[..., None]; base = lin((180, 148, 108)) * (1 - .8 * grey) + lin((150, 132, 110)) * .8 * grey
        base = base * (1 - .22 * np.clip(d * 1.7 - .5, 0, 1))[..., None] * (1 - .42 * ring)[..., None] * (.80 + .28 * fine)[..., None] * (.92 + .10 * saw)[..., None]; base = base * (1 - .30 * np.exp(-(d / .10) ** 2))[..., None]; base = base * (1 - .90 * crack)[..., None]
        rim = np.clip((d - .925) * 22, 0, 1)[..., None]; base = base * (1 - rim) + lin((66, 53, 43)) * (.5 + fine)[..., None] * rim
        h = -ring * 1.4 + fine * 2 - crack * 10 + saw * .8 - rim[..., 0] * 3; gy, gx = np.gradient(ndi.gaussian_filter(h, .8)); nn = np.stack([-gx * .5, gy * .5, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); x = 256 * k
        paste(RGB, base, x, 1792); paste(N, nn, x, 1792); paste(O, 1 - .6 * crack, x, 1792); cell(f'end{k}', x, 1792, 256, 256)
    for k in range(2):   # freshly split face: torn pale fibres along u
        W_, H_ = 768, 256; c = Canvas(W_, H_, wrap=(True, True)); bend = 7 * np.sin(np.linspace(0, 6.283, 40) + k * 2)
        for i in range(1500):
            x = r.uniform(0, W_); L = r.uniform(90, 420); t = np.linspace(0, 1, 12); xs = x + t * L; y = r.uniform(0, H_); pal = [(196, 162, 116), (182, 144, 98), (206, 178, 134), (160, 124, 84), (168, 146, 116)][r.choice(5, p=[.32, .28, .16, .14, .10])]
            c.add(np.stack([xs, y + np.interp(xs % W_, np.linspace(0, W_, 40), bend) + np.cumsum(r.normal(0, .3, 12)), r.uniform(-5, 5) + 2 * np.sin(t * 3.14), np.full(12, r.uniform(1.6, 5.))], 1), lin(pal) * r.uniform(.82, 1.08), .75, .35)
        for i in range(12): x = r.uniform(0, W_); t = np.linspace(0, 1, 12); L = r.uniform(80, 300); c.add(np.stack([x + t * L, r.uniform(0, H_) + np.cumsum(r.normal(0, .5, 12)), np.full(12, 9.), 1.8 * np.sin(t * 3.0 + .07)], 1), lin((70, 50, 36)), .9, .2)
        rgb, nor, a, h, ao = c.result(bg=lin((150, 116, 78)), macro=1.7, cavity=.7); paste(RGB, rgb * (.55 + .45 * ao)[..., None], 1280, 1536 + 256 * k); paste(N, nor, 1280, 1536 + 256 * k); paste(O, ao, 1280, 1536 + 256 * k); cell(f'split{k}', 1280, 1536 + 256 * k, W_, H_)
    save_rgb(OUT + '/weave_col.png', RGB); save_nor(OUT + '/weave_nor.png', N); save_orm(OUT + '/weave_orm.png', O, RO)
    import json; json.dump(CELLS, open(OUT + '/weave.json', 'w'))


def smooth_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def nor_from_h(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
    n = np.stack([-gx, gy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)


def mixn(*ns):
    n = sum(np.stack([m[..., 0] / m[..., 2], m[..., 1] / m[..., 2], np.zeros(m.shape[:2])], -1) for m in ns); n[..., 2] = 1
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


def voronoi_edge(n, k, seed, warp=0.):
    """Periodic distance to the nearest cell border, in cell sizes."""
    from scipy.spatial import cKDTree
    r = R(seed); p = r.random((k * k, 2)); yy, xx = np.mgrid[0:n, 0:n] / n
    q = np.stack([xx + warp * (tile_noise(n, 6, seed + 1) - .5) + warp * .35 * (tile_noise(n, 28, seed + 5, 3) - .5), yy + warp * (tile_noise(n, 6, seed + 2) - .5) + warp * .35 * (tile_noise(n, 28, seed + 6, 3) - .5)], -1) % 1.
    d, _ = cKDTree(p, boxsize=1).query(q.reshape(-1, 2), k=2, workers=2)
    return ((d[:, 1] - d[:, 0]) * k).reshape(n, n).astype(np.float32)


def plaster():
    """2048 px = 2.0 m. Yellow-earth daub with chopped straw, hand marks, drying cracks."""
    n = 2048; r = R(12); b = TEX + '/clay_plaster'; s = TEX + '/excavated_soil_wall'
    base = load(b + '/diffuse.jpg'); soil = load(s + '/diffuse.jpg'); lum = lambda c: c.mean(-1) / c.mean()
    soft = lambda x: x / ndi.gaussian_filter(x, 220, mode='wrap')
    m = tile_noise(n, 6, 1); g = tile_noise(n, 90, 2, 4)
    L = .55 * soft(lum(base)) + .45 * soft(lum(soil)) * (.8 + .4 * g)
    col = lin((172, 138, 96)) * (1 - m[..., None]) + lin((152, 118, 80)) * m[..., None]; col = col * L[..., None] * (.88 + .24 * g)[..., None]
    c = Canvas(n, n)                                             # chopped straw binder
    for i in range(5200): straw(c, r, r.uniform(0, n), r.uniform(0, n), r.uniform(0, 6.3), r.uniform(12, 74), r.uniform(-6, 2), r.uniform(-6, 2), r.uniform(.9, 1.9), 1.02, bend=.35)
    srgbc, sn, sa, sh, sao = c.result(macro=1., cavity=.3)
    buried = np.clip(tile_noise(n, 34, 7, 4) * 3.4 - 1.35, 0, 1) * sa
    col = col * (1 - .8 * buried)[..., None] + srgbc / np.maximum(sa, .05)[..., None] * (.8 * buried)[..., None] * .95
    e = voronoi_edge(n, 9, 21, .10); e2 = voronoi_edge(n, 23, 31, .07)
    where = np.clip(tile_noise(n, 4, 33, 3) * 3.6 - 1.55, 0, 1); crack = np.clip(1 - e / (.010 + .035 * where), 0, 1) * where
    w2 = np.clip(tile_noise(n, 5, 35, 3) * 4 - 2.15, 0, 1); crack = np.maximum(crack, .7 * np.clip(1 - e2 / .035, 0, 1) * w2)
    col *= (1 - .62 * crack)[..., None]
    hand = tile_noise(n, (10, 5), 41, 3) * 26 + tile_noise(n, 40, 42, 3) * 5
    h = hand + g * 2.4 + buried * 1.4 - ndi.gaussian_filter(crack, 1.2, mode='wrap') * 7
    nn = mixn(nor_from_h(ndi.gaussian_filter(h, 1.1, mode='wrap'), .55), load(b + '/nor_gl.jpg', linear=False) * 2 - 1)
    save_rgb(OUT + '/plaster_col.png', col); save_nor(OUT + '/plaster_nor.png', nn); save_orm(OUT + '/plaster_orm.png', 1 - crack * .5, .93 - .05 * buried)
    print('plaster mean', srgb(col.mean((0, 1))) * 255)


def wood():
    """2048 px = 1.5 m, grain along v. Grey weathered softwood, warmed."""
    b = TEX + '/rough_wood'; col = load(b + '/diffuse.jpg'); nr = load(b + '/nor_gl.jpg', linear=False) * 2 - 1; arm = load(b + '/arm.jpg', linear=False)
    n = 2048; g = col.mean(-1); g = g / ndi.gaussian_filter(g, 260, mode='wrap'); g = np.clip(g, 0, 2.2) ** 1.05
    warm = tile_noise(n, (3, 14), 5, 4)[..., None]; tint = lin((136, 114, 90)) * (1 - warm) + lin((122, 106, 92)) * warm
    col = tint * g[..., None]
    save_rgb(OUT + '/wood_col.png', col); save_nor(OUT + '/wood_nor.png', nr); save_orm(OUT + '/wood_orm.png', arm[..., 0], np.clip(arm[..., 1] * .95, .55, 1))
    print('wood mean', srgb(col.mean((0, 1))) * 255)


def rock():
    """1024 px = .9 m. Weathered granite, grey lichen crust, a little ochre and moss."""
    n = 1024; a, b = TEX + '/worn_rock_natural_01', TEX + '/mossy_rock'
    A, B = load(a + '/diffuse.jpg', n), load(b + '/diffuse.jpg', n); la, lb = A.mean(-1), B.mean(-1); la, lb = la / la.mean(), lb / ndi.gaussian_filter(lb, 160, mode='wrap')
    sat = np.clip((B[..., 1] - B[..., 2]) / np.maximum(B.mean(-1), 1e-3), 0, 1.4)
    m = np.clip(tile_noise(n, 4, 3, 4) * 3 - 1., 0, 1); lich = np.clip(sat * 1.25 - .15, 0, 1) * m
    col = lin((124, 118, 108)) * (np.clip(la, 0, 2) ** 1.7 * .70 + np.clip(lb, 0, 2) ** 1.3 * .30)[..., None] * (.72 + .56 * tile_noise(n, 9, 51, 5))[..., None]
    col = col * (1 - .55 * lich)[..., None] + lin((126, 124, 88)) * (lb * lich * .55)[..., None]
    och = np.clip(tile_noise(n, 6, 9, 4) * 3 - 1.7, 0, 1)[..., None]; col = col * (1 - .35 * och) + col * np.array([1.25, 1., .72]) * .35 * och
    nn = mixn(load(a + '/nor_gl.jpg', n, False) * 2 - 1, load(b + '/nor_gl.jpg', n, False) * 2 - 1); nn[..., :2] *= 1.5; nn /= np.linalg.norm(nn, axis=-1, keepdims=True); arm = load(a + '/arm.jpg', n, False)
    save_rgb(OUT + '/rock_col.png', col); save_nor(OUT + '/rock_nor.png', nn); save_orm(OUT + '/rock_orm.png', arm[..., 0], np.clip(arm[..., 1], .7, 1))
    print('rock mean', srgb(col.mean((0, 1))) * 255)


ROWS = (('jar', 1024), ('lid', 160), ('sabal', 112), ('iron', 112), ('brass', 48), ('gourd', 112), ('garlic', 128), ('corn', 192), ('persimmon', 48), ('chilli', 40), ('cream', 48))


def onggi():
    """1024 x 2048: rows that repeat in u, top to bottom as in ROWS. Jar glaze first, then lids, white bowls, cast iron, brass and the food that hangs about."""
    n = 1024; r = R(17); yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); v = 1 - yy / n; u = xx / n; mix = lambda a, b, k: a * (1 - k[..., None]) + np.asarray(b) * k[..., None]
    COL = np.zeros((2048, n, 3), np.float32); H = np.zeros((2048, n), np.float32); RO = np.full((2048, n), .7, np.float32); ME = np.zeros((2048, n), np.float32); cells = {}; at = 0
    def put(name, col, h, rough, metal=0.):
        nonlocal at
        k = dict(ROWS)[name]; COL[at:at + k] = col; H[at:at + k] = h - np.mean(h); RO[at:at + k] = rough; ME[at:at + k] = metal; e = 5 if k < 1000 else 0
        cells[name] = [0., 1 - (at + k - e) / 2048, 1., 1 - (at + e) / 2048]; at += k
    # ---- jar. v .00-.05 bare foot, .05-.64 body, .64-.80 finger-wiped waves (skipped by plain jars), .80-.96 shoulder and neck, .97-1 worn lip
    lines = tile_noise(n, (150, 2), 1, 2) * .6 + tile_noise(n, (56, 2), 2, 2) * .4; blot = tile_noise(n, 4, 3, 5); fine = tile_noise(n, 120, 4, 3); cloud = tile_noise(n, (3, 9), 5, 5)
    ash = np.zeros((n, n), np.float32); edge = np.zeros((n, n), np.float32)   # runs: ash melts on the shoulder and creeps down in tongues
    for i in range(70):
        u0 = r.random(); v0 = r.uniform(.74, 1.); L = r.uniform(.05, .42) * r.uniform(.4, 1); w = r.uniform(.0035, .013); m = 60; t = np.linspace(0, 1, m); uu = u0 + .006 * np.cumsum(r.normal(0, .12, m))
        y0, y1 = int((1 - v0) * n), min(n - 1, int((1 - v0 + L) * n) + 14); rows = np.arange(max(0, y0), y1); tt = np.clip((rows / n - (1 - v0)) / L, 0, 1.2); cu = np.interp(tt, t, uu); wd = w * (1.25 - .55 * np.clip(tt, 0, 1) + .55 * np.exp(-((tt - .97) / .05) ** 2)) * (tt < 1.03)
        q = np.abs((u[rows] - cu[:, None] + .5) % 1. - .5) / np.maximum(wd, 1e-4)[:, None]; a_ = np.clip(1.35 - q, 0, 1) * r.uniform(.35, 1) * np.clip(tt * 5, 0, 1)[:, None]; ash[rows] = np.maximum(ash[rows], a_); edge[rows] = np.maximum(edge[rows], np.exp(-((q - 1.1) / .25) ** 2) * .8)
    ash = ndi.gaussian_filter(ash, (5, 2.2), mode='wrap'); edge = ndi.gaussian_filter(edge, (4, 1.6), mode='wrap'); ash = np.clip(ash * (.45 + 1.0 * blot) + .85 * np.clip(cloud * 1.9 - .72, 0, 1) * smooth_(.35, .95, v), 0, 1)
    thin = np.clip(.30 + 1.05 * (blot - .42) + .30 * (lines - .5), 0, 1); col = mix(mix(lin((86, 52, 36)), lin((138, 87, 56)), thin), lin((142, 112, 70)), .50 * ash); col *= (1 - .25 * edge * (1 - ash))[..., None]
    wave = np.zeros((n, n), np.float32)                          # three fingers through the wet glaze
    for q in range(3):
        c = .705 + q * .018 + .030 * np.sin(u * 2 * np.pi * 6 + q * .22) * (1 + .3 * np.sin(u * 2 * np.pi * 3)); wave = np.maximum(wave, np.clip(1.4 - np.abs(v - c) / .0056, 0, 1))
    wave *= np.clip(tile_noise(n, (2, 40), 6, 3) * 1.8 - .1, .2, 1); col = mix(col, lin((176, 128, 84)), .62 * wave)
    raw = np.clip((.045 + .022 * tile_noise(n, (2, 9), 7, 3) - v) / .010, 0, 1); col = col * (1 - raw[..., None]) + lin((146, 100, 74)) * (.7 + .6 * fine)[..., None] * raw[..., None]
    col *= (.88 + .24 * fine)[..., None]; pit = np.clip((tile_noise(n, 210, 8, 2) - .80) * 9, 0, 1); col = col * (1 - .4 * pit)[..., None]
    dust = np.clip(tile_noise(n, 9, 9, 5) * 2 - .62, 0, 1) * smooth_(.74, .90, v); drip = np.clip(tile_noise(n, (5, 60), 10, 3) * 2.2 - .9, 0, 1) * smooth_(.25, .8, v) * (1 - .6 * smooth_(.80, .9, v)); haze = np.clip(.55 * dust + .30 * drip, 0, .7); col = mix(col, lin((158, 142, 118)), .55 * haze)   # dust, and the lime that rain leaves
    worn = np.clip((v - .966 - .012 * (fine - .5) - .010 * (tile_noise(n, (2, 26), 12, 3) - .5)) / .006, 0, 1); col = mix(col, lin((176, 136, 100)) * (.75 + .5 * fine)[..., None], .85 * worn)
    rough = np.clip(.47 + .16 * (blot - .5) + .10 * (fine - .5) - .05 * ash + .32 * haze + .10 * wave + .25 * worn, .38, 1) * (1 - raw) + .92 * raw
    put('jar', col, ndi.gaussian_filter(lines * 2.6 + fine * .4 - wave * 3.2 + (1 - raw) * 2 + blot * 4 + ash * 1.1 - pit * 1.5, 1.2, mode='wrap'), rough)
    # ---- the others: k rows high; y runs 0 (bottom) to 1 (top) inside the row
    def row(name): k = dict(ROWS)[name]; return k, 1 - (np.arange(k)[:, None] + .5) / k + 0 * u[:k], (lambda c, s, o=4: tile_noise(n, c, s, o)[:k]), u[:k]
    k, y, N, U = row('lid'); a, f, c = N((40, 3), 20, 3), N(110, 21, 3), N(7, 22, 5)     # y 0 = knob, .9 = shoulder, over .93 = lip. Matt, under a skin of dust
    q = mix(lin((92, 60, 43)), lin((132, 91, 64)), np.clip(a * 1.3 - .15 + .5 * (c - .5), 0, 1)); d = np.clip(c * 1.9 - .52, 0, 1) * (1 - .6 * smooth_(.8, 1, y)); q = mix(q, lin((160, 143, 118)), .48 * d); e = np.clip((y - .925 - .03 * (f - .5) - .03 * (N((2, 22), 23, 3) - .5)) / .02, 0, 1); q = mix(q * (.86 + .28 * f)[..., None], lin((178, 138, 102)), .8 * e); put('lid', q, a * 2.6 + f * .7, np.clip(.60 + .10 * d + .08 * (f - .5) + .08 * e, .5, .85))
    k, y, N, U = row('sabal'); f, c = N(130, 30, 3), N(5, 31, 4); cr = np.clip(1 - np.abs(N(16, 32, 3) - .5) / .020, 0, 1); ir = np.clip((N(170, 33, 2) - .82) * 9, 0, 1); q = mix(lin((205, 199, 182)), lin((182, 180, 168)), np.clip(c * 1.5 - .3, 0, 1)); q = mix(mix(q, lin((150, 128, 100)), .22 * cr), lin((120, 84, 56)), .38 * ir); ft = np.clip((.10 - y + .03 * (c - .5)) / .03, 0, 1); q = mix(q * (.94 + .12 * f)[..., None], lin((156, 122, 92)), ft); put('sabal', q, c * 2 + f * .3, .34 + .10 * c + .5 * ft)
    k, y, N, U = row('iron'); f, c, g = N(150, 40, 3), N(9, 41, 5), N((60, 5), 42, 2); rs = np.clip(c * 2.4 - 1.25 + .5 * (f - .5), 0, 1); q = mix(lin((58, 55, 53)) * (.8 + .4 * f)[..., None], lin((104, 66, 44)), .55 * rs); put('iron', q, f * 1.6 + c * 2 + g * 1.2, np.clip(.50 + .14 * (c - .5) + .28 * rs, .4, .9), .35 * (1 - rs))
    k, y, N, U = row('brass'); f, c = N((40, 6), 50, 3), N(9, 51, 4); put('brass', lin((206, 164, 106)) * (.74 + .30 * c + .12 * f)[..., None], f * .5, .30 + .24 * c, 1.)
    k, y, N, U = row('gourd'); f, c = N(60, 60, 4), N(6, 61, 5); sp = np.clip((N(34, 62, 3) - .66) * 7, 0, 1); q = mix(lin((166, 150, 92)), lin((140, 112, 72)), np.clip(c * 1.8 - .4, 0, 1)); put('gourd', mix(q * (.82 + .36 * f)[..., None], lin((92, 72, 48)), .55 * sp), f * 1.4 - sp * 2, .62 + .14 * c)
    k, y, N, U = row('garlic'); f, c = N((3, 130), 70, 3), N(8, 71, 4); pu = np.clip(N((2, 70), 72, 3) * 2.6 - 1.25, 0, 1) * smooth_(.06, .3, y) * (1 - .5 * smooth_(.6, .95, y)); q = mix(lin((212, 196, 170)), lin((186, 164, 134)), np.clip(c * 1.6 - .3, 0, 1)); q = mix(q * (.80 + .40 * f)[..., None], lin((142, 92, 104)), .62 * pu); q = mix(q, lin((172, 146, 104)), .8 * smooth_(.78, .95, y)); put('garlic', q, f * 2.4, .56 + .12 * f)
    k, y, N, U = row('corn'); a, b = U * 32, y * 7; ia, ib = np.floor(a), np.floor(b); hs = np.sin(ia * 12.9898 + ib * 78.233) * 43758.5453; hs = hs - np.floor(hs); da, db = (a - ia) * 2 - 1, (b - ib) * 2 - 1; dm = np.clip(1.12 - (np.abs(da) ** 3.2 + np.abs(db) ** 3.2), 0, 1) ** .5; q = mix(lin((232, 178, 72)), lin((208, 138, 44)), hs.astype(np.float32)); q = mix(q, lin((150, 72, 34)), (hs > .93) * .7); q = q * (.34 + .66 * smooth_(.0, .75, dm))[..., None] * (.92 + .16 * N(80, 80, 2))[..., None]; put('corn', q.astype(np.float32), dm * 13, .46 + .3 * (1 - dm))
    k, y, N, U = row('persimmon'); c, f = N(7, 90, 4), N(90, 91, 2); put('persimmon', mix(lin((214, 122, 44)), lin((190, 84, 32)), np.clip(c * 1.6 - .3, 0, 1)) * (.9 + .2 * f)[..., None], c, .50 + .12 * c)
    k, y, N, U = row('chilli'); c = N(9, 92, 4); put('chilli', mix(lin((168, 52, 34)), lin((120, 34, 26)), c), c * 2, .42 + .2 * c)
    k, y, N, U = row('cream'); c = N(9, 93, 4); put('cream', mix(lin((222, 214, 194)), lin((206, 194, 168)), c), c * .4, .5 + 0 * c)
    assert at <= 2048; COL[at:] = COL[at - 1]
    save_rgb(OUT + '/onggi_col.png', COL); save_nor(OUT + '/onggi_nor.png', nor_from_h(H, .34)); z = np.ones((2048, n)); Image.fromarray((np.stack([z, RO, ME], -1).clip(0, 1) * 255 + .5).astype(np.uint8)).save(OUT + '/onggi_orm.png')
    import json; json.dump(cells, open(OUT + '/onggi.json', 'w')); print('onggi', at, 'jar mean', (srgb(COL[:1024].mean((0, 1))) * 255).round(), 'rough', np.median(RO[:1024]).round(2), 'lid', (srgb(COL[1024:1184].mean((0, 1))) * 255).round())


def cloth():
    """1024 px = .5 m. Undyed hemp/cotton plain weave with faint stains; vertex colour dyes it."""
    b = TEX + '/rough_linen'; n = 1024; g = load(b + '/diffuse.jpg', n).mean(-1); g /= ndi.gaussian_filter(g, 60, mode='wrap'); st = tile_noise(n, 4, 5, 5)
    col = (lin((206, 194, 170)) * (1 - st[..., None]) + lin((184, 168, 140)) * st[..., None]) * (np.clip(g, 0, 1.6) ** 1.8)[..., None]
    save_rgb(OUT + '/cloth_col.png', col); arm = load(b + '/arm.jpg', n, False)
    save_nor(OUT + '/cloth_nor.png', load(b + '/nor_gl.jpg', n, False) * 2 - 1); save_orm(OUT + '/cloth_orm.png', arm[..., 0], np.clip(arm[..., 1], .8, 1))


def paper():
    """hanji_*: 1024² mulberry paper, about 1 m; the emissive map glows unevenly from a low lamp. room.py packs it with the room behind the door."""
    n = 1024; r = R(23); c = Canvas(n, n)
    for i in range(5200): c.add(path(*r.uniform(0, n, 2), r.uniform(0, 6.3), r.uniform(12, 62), 8, r, bend=1.1, wob=.14, w0=.95, w1=.5), lin((214, 192, 152)) * r.uniform(.8, 1.1), .3, .2)
    frgb, fn, fa, fh, fao = c.result(macro=.6, cavity=0); st = tile_noise(n, 5, 2, 5); fine = tile_noise(n, 80, 3, 4); yy, xx = np.mgrid[0:n, 0:n] / n
    trans = (.80 + .22 * st) * (.93 + .14 * fine) * (1 - .20 * fa) * (1 - .25 * np.clip(tile_noise(n, 3, 6, 4) * 3 - 1.9, 0, 1))      # rain stains
    save_rgb(OUT + '/hanji_plain.png', lin((176, 126, 78)) * (trans * .95)[..., None])                                                  # unpatched, for the room
    for (x, y, w, h, a) in ((.18, .30, .080, .060, .2), (.62, .70, .11, .055, -.3), (.80, .22, .055, .075, .1)):   # pasted repairs
        X = (xx - x) * np.cos(a) + (yy - y) * np.sin(a); Y = -(xx - x) * np.sin(a) + (yy - y) * np.cos(a); trans *= 1 - .24 * np.clip(6 - 6 * np.maximum(np.abs(X) / w, np.abs(Y) / h) + 1.2 * (fine - .5), 0, 1)
    col = lin((176, 126, 78)) * (trans * .95)[..., None]
    low = np.exp(-((yy - .66) ** 2 / .13 + (xx - .5) ** 2 / .40))
    glow = trans * (.22 + .78 * low); em = np.stack([glow * 1.0, glow ** 1.28 * .45, glow ** 1.65 * .13], -1)
    save_rgb(OUT + '/hanji_col.png', col); save_rgb(OUT + '/hanji_emi.png', em)


def ember():
    """512 × 256, emissive only. Left: glowing cracks of charcoal; right: heat on the firebox walls, hottest at v = 0."""
    n = 256; a = tile_noise(n, 5, 31, 4); b = tile_noise(n, 14, 32, 3); hot = np.clip(1.10 - np.abs(a - .5) * 10, 0, 1) * np.clip(b * 1.7 - .25, 0, 1); hot = np.clip(hot + .10 * np.clip(b * 1.5 - .3, 0, 1) + np.clip(tile_noise(n, 3, 33, 3) - .62, 0, 1) * 1.8, 0, 1)
    t = 1 - (np.arange(n)[:, None] + .5) / n; g = (np.exp(-t * 3.4) - np.exp(-3.4)) * (.55 + .8 * tile_noise(n, 6, 34, 4)); two = np.concatenate([hot, np.clip(g, 0, 1)], 1)
    save_rgb(OUT + '/ember_emi.png', np.stack([two ** 1.2 * .95, two ** 2.4 * .22, two ** 4.4 * .02], -1))


if __name__ == '__main__':
    todo = sys.argv[1:] or ['thatch', 'foliage', 'weave', 'plaster', 'wood', 'rock', 'onggi', 'cloth', 'paper', 'ember']
    for t in todo: globals()[t](); print('done', t, flush=True)

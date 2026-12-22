"""2k strand atlas. V runs root (image top) to tip. The upper 1536 rows hold 8 lock strips that close into points over their last
third, the bottom rows the opaque streaks (scalp, bun coils), the lash strip, two thin strands and the tie cord.
The albedo is a neutral black: strands differ in value only, every highlight comes from roughness and normals.
Output work/hair_color.png (RGBA), hair_normal.png, hair_orm.png and STRIPS (uv boxes)."""
from common import *
from raster import *
from scipy.ndimage import grey_closing
SZ = 2048
# name: (x0, x1, y0, y1) in pixels
STRIPS = {**{f's{i}': (4 + i * 256, 252 + i * 256, 4, 1500) for i in range(8)},
          'cap': (4, 1020, 1520, 2040), 'lash': (1040, 1530, 1530, 1860), 'wisp0': (1550, 1700, 1520, 2040), 'wisp1': (1716, 1866, 1520, 2040), 'cord': (1880, 2040, 1520, 2040), 'solid': (1040, 1530, 1880, 2040)}
BLACK = np.array([41., 39.5, 41.])


def box(name):
    x0, x1, y0, y1 = STRIPS[name]; return np.array([x0 / SZ, 1 - y1 / SZ, x1 / SZ, 1 - y0 / SZ])      # u0,v0,u1,v1 (v up): root at v1


def tress(w, h, points, n, seed, split=.45, wmin=1.8, wmax=3.4, root=.05, spread=.94, wave=5., close=.16, lmin=.74, strays=4, ss=2, fill=1.):
    """painter's-order strands. They fill the strip at the root, divide into `points` clumps after `split` and each clump closes into a tapered point.
    returns alpha, shade, sideways slope, depth"""
    rng = np.random.default_rng(seed); W, H = w * ss, h * ss; sh = np.zeros((H, W), np.float32); nx = sh.copy(); dep = sh.copy(); al = np.zeros((H, W), bool); t = np.arange(H) / H; s = smoothstep(split, 1., t)
    e = np.r_[0, np.cumsum(rng.uniform(.7, 1.3, points))]; e = e / e[-1] - .5; cr = (e[1:] + e[:-1]) / 2; hw = np.diff(e) / 2; ct = np.clip(cr * rng.uniform(.75, 1.05) + rng.normal(0, .05, points), -.42, .42); Lk = rng.uniform(lmin, 1., points); Lk[rng.integers(points)] = 1.; tone = rng.normal(0, .35, points); todo = []
    bend = wave * ss * (np.sin(rng.uniform(0, 6.3) + t * 4.5) * t + .4 * np.sin(rng.uniform(0, 6.3) + t * 11) * t)
    for i in range(n):
        k = np.searchsorted(e, (i + rng.random()) / n - .5) - 1; k = np.clip(k, 0, points - 1); u = np.clip(((i + .5) / n - .5 - cr[k]) / hw[k], -1, 1); L = Lk[k] * (1 - .30 * abs(u) ** 1.6 * rng.uniform(.5, 1.) - .10 * rng.random()); g = rng.uniform(.8, 1.2)
        xc = (.5 + spread * (cr[k] * (1 - s) + ct[k] * s + u * hw[k] * fill * (1 - s * (1 - close)) * g)) * W + bend + 1.3 * ss * np.sin(rng.uniform(0, 6.3) + t * rng.uniform(4, 10)) * np.clip(t * 4, 0, 1)
        wd = rng.uniform(wmin, wmax) * ss * np.clip((L - t) / .22, 0, 1) ** .7 * (t >= root * rng.random() ** 1.5); todo.append((xc, wd, tone[k] + rng.normal(0, .8) + .35 * np.sin(t * rng.uniform(3, 8) + rng.uniform(0, 6)), rng.random() * .7 + .3 * (1 - abs(u))))
    for i in range(strays):
        x0, x1 = rng.uniform(.25, .75), rng.uniform(.08, .92); L = rng.uniform(.75, .98); todo.append(((x0 + (x1 - x0) * t ** 1.6) * W + 7 * ss * np.sin(rng.uniform(0, 6.3) + t * 5) * t, 2.6 * ss * np.clip((L - t) / .25, 0, 1) ** .6 * (t > .1), np.full(H, rng.normal(0, .8)), 1.1))
    todo.sort(key=lambda q: q[3]); y = np.arange(H)
    for o, (xc, wd, val, _) in enumerate(todo):
        k = int(np.ceil(wmax * ss / 2)) + 1; z = o / len(todo)
        for j in range(-k, k + 1):
            px = np.floor(xc).astype(int) + j; off = (px + .5 - xc) / np.maximum(wd / 2, 1e-3); m = (abs(off) <= 1) & (px >= 2) & (px < W - 2) & (wd > .3); yy, xx = y[m], px[m]; al[yy, xx] = True; sh[yy, xx] = val[m]; nx[yy, xx] = off[m]; dep[yy, xx] = z
    f = lambda a: a.reshape(h, ss, w, ss).mean((1, 3)); a = f(al.astype(np.float32)); q = np.maximum(a, 1e-3); return a, f(sh * al) / q, f(nx * al) / q, f(dep * al) / q


def build():
    from PIL import Image, ImageDraw
    col = np.zeros((SZ, SZ, 4), np.float32); col[..., :3] = BLACK; nor = np.zeros((SZ, SZ, 3), np.float32); nor[..., 2] = 1; rough = np.full((SZ, SZ), .5, np.float32); occ = np.ones((SZ, SZ), np.float32); S = lambda n: (STRIPS[n][1] - STRIPS[n][0], STRIPS[n][3] - STRIPS[n][2])
    def put(name, r, opaque=False, k=.62):
        x0, x1, y0, y1 = STRIPS[name]; a, s, q, d = r; a = np.maximum(a, grey_closing(a, (1, 7)) * .9) if name in ('s0', 's1', 's2', 's3') else a; m = a > .02; c = BLACK + (np.clip(s, -1.6, 1.6) * 8.5)[..., None] * [1., 1., .98]; c = c * (.80 + .20 * d)[..., None]; c = np.where(m[..., None], c, BLACK); col[y0:y1, x0:x1, :3] = c; col[y0:y1, x0:x1, 3] = 1 if opaque else np.clip(a * 1.15, 0, 1)
        n_ = np.stack([q * k, np.zeros_like(q), np.sqrt(np.clip(1 - (q * k) ** 2, .2, 1))], 2); n_ = np.where(m[..., None], n_, [0, 0, 1]); nor[y0:y1, x0:x1] = n_ / np.linalg.norm(n_, axis=2, keepdims=True); rough[y0:y1, x0:x1] = np.clip(.47 - .07 * np.clip(s, -1.6, 1.6) + .10 * (1 - d), .34, .72); occ[y0:y1, x0:x1] = .50 + .50 * d
    # 0-2 full locks (one, two, three points), 3-4 locks that divide, 5 thin lock, 6 sparse, 7 a few strands
    for name, k in dict(s0=dict(points=3, n=250, split=.62, close=.45, root=.10), s1=dict(points=2, n=240, split=.50, close=.18), s2=dict(points=1, n=230, split=.35, close=.10, wave=8), s3=dict(points=3, n=230, split=.38, close=.12, lmin=.68), s4=dict(points=4, n=200, split=.30, close=.10, lmin=.62), s5=dict(points=2, n=110, split=.30, close=.10, spread=.62, wave=9), s6=dict(points=5, n=90, split=.18, close=.08, lmin=.6, wave=8, strays=6), s7=dict(points=3, n=48, split=.30, close=.25, fill=.20, spread=.70, wave=12, strays=1, wmax=4.4, lmin=.7)).items():
        put(name, tress(*S(name), seed=20 + int(name[1]), **k))
    put('wisp0', tress(*S('wisp0'), points=2, n=34, seed=41, split=.3, close=.2, fill=.34, spread=.8, wmax=4.2, strays=1)); put('wisp1', tress(*S('wisp1'), points=1, n=14, seed=42, split=.4, close=.3, fill=.18, spread=.9, wmin=2.4, wmax=4.6, strays=0))
    a, s, q, d = tress(*S('cap'), points=26, n=620, seed=50, split=5., root=0., spread=1.06, wave=3, lmin=1., strays=0); put('cap', (np.ones_like(a), s * 1.5, q, d * .8), True, .72)
    # lashes: rooted on the lid (image top), tapered, in small groups, leaning outwards
    x0, x1, y0, y1 = STRIPS['lash']; w, h = x1 - x0, y1 - y0; rng = np.random.default_rng(4); im = Image.new('L', (w * 4, h * 4), 0); dr = ImageDraw.Draw(im); M = 46
    for i in range(M):
        t = (i + .5 + rng.uniform(-.25, .25)) / M; g = 1.8 * np.sin(i * 2.1); cx, cy = 12 + (w - 70) * t, -4.; an = np.radians(94 - 42 * t + 8 * g + rng.normal(0, 3)); L = (h - 12) * rng.uniform(.78, 1.) * (.50 + .50 * np.sin(np.clip(.10 + t * .92, 0, 1) * 2.7)); p = []
        for k in range(13): p.append((cx * 4, cy * 4, 4 * (8.6 * (1 - k / 13) + 1.6))); cx += np.cos(an) * L / 12; cy += np.sin(an) * L / 12; an -= .040
        for k in range(12):
            (ax, ay, aw), (bx, by, bw) = p[k], p[k + 1]; d_ = np.hypot(bx - ax, by - ay); ux, uy = (by - ay) / d_, -(bx - ax) / d_; dr.polygon([(ax + ux * aw / 2, ay + uy * aw / 2), (bx + ux * bw / 2, by + uy * bw / 2), (bx - ux * bw / 2, by - uy * bw / 2), (ax - ux * aw / 2, ay - uy * aw / 2)], fill=255)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; col[y0:y1, x0:x1, :3] = [20, 18, 18]; col[y0:y1, x0:x1, 3] = a; rough[y0:y1, x0:x1] = .6
    # tie cord: twisted dull red cotton, solid patch
    x0, x1, y0, y1 = STRIPS['cord']; yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0]; ph = (yy * .9 + xx * .55) / 13; tw = .5 + .5 * np.cos(ph * 6.283 / 2); th = noise2(xx.shape, 5, 8, 2)
    col[y0:y1, x0:x1, :3] = np.array([92., 42., 38.]) * (.62 + .42 * tw + .12 * th)[..., None]; col[y0:y1, x0:x1, 3] = 1; rough[y0:y1, x0:x1] = .85; hgt = tw * 1.6 + .3 * th; nor[y0:y1, x0:x1] = height_normal(hgt.astype(np.float32), 1.)
    x0, x1, y0, y1 = STRIPS['solid']; col[y0:y1, x0:x1] = [30, 30, 32, 1]
    out = np.concatenate([np.clip(col[..., :3], 0, 255) / 255, np.clip(col[..., 3:], 0, 1)], 2); save(f'{WORK}/hair_color.png', out, 'RGBA'); save(f'{WORK}/hair_normal.png', nor * .5 + .5); save(f'{WORK}/hair_orm.png', np.stack([occ, rough, np.zeros_like(rough)], 2))


if __name__ == '__main__':
    build()
    from PIL import Image
    im = Image.open(f'{WORK}/hair_color.png'); bg = Image.new('RGBA', im.size, (170, 170, 170, 255)); bg.alpha_composite(im); bg.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(f'{WORK}/hairprev.jpg')

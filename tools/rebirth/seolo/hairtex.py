"""2k strand atlas. V runs root (image top) to tip. Columns of the upper 1536 rows are 8 clump strips, the bottom rows hold the
opaque scalp streaks, brow and lash strips. Output work/hair_color.png (RGBA), hair_normal.png, hair_orm.png and STRIPS (uv boxes)."""
from common import *
from raster import *
from scipy.ndimage import gaussian_filter, zoom
SZ = 2048
# name: (x0, x1, y0, y1) in pixels
STRIPS = {**{f's{i}': (4 + i * 256, 252 + i * 256, 4, 1500) for i in range(8)},
          'cap': (4, 1020, 1520, 2040), 'brow': (1040, 1530, 1530, 1700), 'lash': (1040, 1530, 1730, 1860), 'wisp0': (1550, 1700, 1520, 2040), 'wisp1': (1716, 1866, 1520, 2040), 'cord': (1880, 2040, 1520, 2040), 'solid': (1040, 1530, 1880, 2040)}


def box(name):
    x0, x1, y0, y1 = STRIPS[name]; return np.array([x0 / SZ, 1 - y1 / SZ, x1 / SZ, 1 - y0 / SZ])      # u0,v0,u1,v1 (v up): root at v1


def strip(w, h, n, seed, spread=.96, tip=.35, wmin=1.1, wmax=2.6, wave=6., lmin=.62, clumps=5, gap=0., ss=2, taper=.35, fringe=0.):
    """painter's-order strands. returns alpha, shade, nx (per pixel)"""
    rng = np.random.default_rng(seed); W, H = w * ss, h * ss
    sh = np.zeros((H, W), np.float32); nx = np.zeros((H, W), np.float32); al = np.zeros((H, W), bool); dep = np.zeros((H, W), np.float32)
    cl = np.sort(rng.uniform(.5 - tip / 2, .5 + tip / 2, clumps)); y = np.arange(H); t = y / H
    order = rng.permutation(n)
    for o, i in enumerate(order):
        x0 = .5 + spread * ((i + rng.uniform(.1, .9)) / n - .5); c = cl[np.argmin(abs(cl - (.5 + (x0 - .5) * tip) + rng.normal(0, .06)))]
        x1 = c + rng.normal(0, .025) + (x0 - .5) * taper * .4; e = 1.25 + rng.uniform(0, .9)
        ph, fr = rng.uniform(0, 6.28), rng.uniform(1.2, 3.2); L = np.clip(1 - rng.beta(1.2, 3.2) * (1 - lmin) * 1.6, .2, .995)
        xc = (x0 * (1 - t ** e) + x1 * t ** e) * W + wave * ss * np.sin(ph + fr * t * 6.28) * (t * (1 - .3 * t)) + rng.normal(0, 1.5)
        wd = rng.uniform(wmin, wmax) * ss * np.clip((L - t) / .30, 0, 1) ** .7 * np.clip(.6 + t / .04, 0, 1)
        if fringe: wd = wd * (t > rng.uniform(0, fringe))
        val = rng.normal(0, 1) + .45 * np.sin(t * rng.uniform(3, 9) + ph); z = o / n
        k = int(np.ceil(wmax * ss / 2)) + 1
        for j in range(-k, k + 1):
            px = np.floor(xc).astype(int) + j; off = (px + .5 - xc) / np.maximum(wd / 2, 1e-3); m = (abs(off) <= 1) & (px >= 0) & (px < W) & (wd > .35)
            yy, xx = y[m], px[m]; al[yy, xx] = True; sh[yy, xx] = val[m] if np.ndim(val) else val; nx[yy, xx] = off[m]; dep[yy, xx] = z
    f = lambda a: a.reshape(h, ss, w, ss).mean((1, 3))
    a = f(al.astype(np.float32)); s = f(sh * al) / np.maximum(a, 1e-3); q = f(nx * al) / np.maximum(a, 1e-3); d = f(dep * al) / np.maximum(a, 1e-3)
    return a, s, q, d


def locks(w, h, spec, seed, wmin=1.6, wmax=3.2, ss=2, strays=5, wave=5.):
    """tapered locks. spec: (root x, tip x, half width, length, strands) in strip units; strands run parallel and close into a point"""
    rng = np.random.default_rng(seed); W, H = w * ss, h * ss; sh = np.zeros((H, W), np.float32); nx = np.zeros((H, W), np.float32); al = np.zeros((H, W), bool); dep = np.zeros((H, W), np.float32); y = np.arange(H); t = y / H; todo = []
    for ci, (x0, x1, hw, L, n) in enumerate(spec):
        ph, a = rng.uniform(0, 6.28), rng.uniform(.6, 1.3) * wave * ss; c = (x0 + (x1 - x0) * t ** 1.4) * W + a * np.sin(ph + t * 5.2) * t; hwt = hw * W * np.clip((1 - t / L), 0, 1) ** .85 * np.clip(.80 + .5 * t, 0, 1); cv = rng.normal(0, .5)
        for i in range(n):
            u = np.clip(rng.normal(0, .52), -1, 1) if i > n * .35 else 2 * (i + .5) / (n * .35) - 1; Li = L * (1 - .34 * rng.random() ** 2 - .08 * abs(u)); p2 = rng.uniform(0, 6.28); xc = c + u * hwt + 1.6 * ss * np.sin(p2 + t * rng.uniform(4, 11)); wd = rng.uniform(wmin, wmax) * ss * np.clip((Li - t) / .16, 0, 1) ** .6; todo.append((xc, wd, rng.normal(0, 1) + cv + .45 * np.sin(t * rng.uniform(3, 9) + p2), rng.random() * .8 + .2 * (1 - abs(u))))
    for i in range(strays):
        x0 = rng.uniform(.2, .8); x1 = rng.uniform(.08, .92); p2 = rng.uniform(0, 6.28); L = rng.uniform(.6, .97); xc = (x0 + (x1 - x0) * t ** 1.6) * W + 9 * ss * np.sin(p2 + t * rng.uniform(3, 7)) * t; todo.append((xc, 2.0 * ss * np.clip((L - t) / .2, 0, 1) ** .5, rng.normal(0, 1), .9))
    order = rng.permutation(len(todo))
    for o, i in enumerate(order):
        xc, wd, val, z = todo[i]; val = np.broadcast_to(val, t.shape); k = int(np.ceil(wmax * ss / 2)) + 1; z = o / len(todo)
        for j in range(-k, k + 1):
            px = np.floor(xc).astype(int) + j; off = (px + .5 - xc) / np.maximum(wd / 2, 1e-3); m = (abs(off) <= 1) & (px >= 2) & (px < W - 2) & (wd > .35); yy, xx = y[m], px[m]; al[yy, xx] = True; sh[yy, xx] = val[m]; nx[yy, xx] = off[m]; dep[yy, xx] = z
    f = lambda a: a.reshape(h, ss, w, ss).mean((1, 3)); a = f(al.astype(np.float32)); return a, f(sh * al) / np.maximum(a, 1e-3), f(nx * al) / np.maximum(a, 1e-3), f(dep * al) / np.maximum(a, 1e-3)


def build():
    col = np.zeros((SZ, SZ, 4), np.float32); nor = np.zeros((SZ, SZ, 3), np.float32); nor[..., 2] = 1; rough = np.full((SZ, SZ), .5, np.float32); occ = np.ones((SZ, SZ), np.float32)
    base, warm, deep = np.array([60., 50., 45.]), np.array([92., 75., 65.]), np.array([38., 32., 30.])
    def put(name, r, dens=1., tone=1., rowgrad=True):
        x0, x1, y0, y1 = STRIPS[name]; a, s, q, d = r; h, w = a.shape; t = np.linspace(0, 1, h)[:, None]
        g = np.clip(.5 + .22 * s, 0, 1)[..., None]; c = deep * (1 - g) ** 2 + 2 * g * (1 - g) * base + warm * g ** 2
        c = c * (.62 + .38 * d)[..., None] * tone                                    # strands that lie deeper are darker
        if rowgrad: c = c * (.86 + .22 * t)[..., None]
        m = a > .02; from_ = c.copy(); c = dilate(from_, m, 0) if not m.all() else c
        col[y0:y1, x0:x1, :3] = c; col[y0:y1, x0:x1, 3] = np.clip(a * dens, 0, 1)
        n_ = np.stack([q * .75, np.zeros_like(q), np.sqrt(np.clip(1 - (q * .75) ** 2, .2, 1))], 2); n_ = np.where(m[..., None], n_, [0, 0, 1]); nor[y0:y1, x0:x1] = n_ / np.linalg.norm(n_, axis=2, keepdims=True)
        rough[y0:y1, x0:x1] = np.clip(.60 - .06 * s, .42, .80); occ[y0:y1, x0:x1] = .30 + .55 * d
    S = lambda n: (STRIPS[n][1] - STRIPS[n][0], STRIPS[n][3] - STRIPS[n][2])
    # 0-2 dense clumps, 3-4 medium, 5-6 sparse locks, 7 very thin wisps
    put('s0', strip(*S('s0'), 175, 10, wmax=3.4, fringe=.075, tip=.62, clumps=9, lmin=.72)); put('s1', strip(*S('s1'), 160, 11, wmax=3.4, fringe=.075, tip=.45, clumps=6, lmin=.66)); put('s2', strip(*S('s2'), 160, 12, wmax=3.3, fringe=.075, tip=.55, clumps=11, lmin=.6, wave=9))
    # every lock strip is a bundle of thin locks of different lengths that part towards the tips
    def bundle(n, spread, tips, hw, strands, seed, lmin=.60):
        r = np.random.default_rng(seed); x = np.linspace(.5 - spread / 2, .5 + spread / 2, n) + r.normal(0, .012, n); q = np.linspace(.5 - tips / 2, .5 + tips / 2, n) + r.normal(0, .05, n); L = r.uniform(lmin, .99, n); L[r.integers(n)] = .99
        return [(a, np.clip(b, .06, .94), hw * r.uniform(.75, 1.3), l, int(strands * r.uniform(.8, 1.2))) for a, b, l in zip(x, q, L)]
    put('s3', locks(*S('s3'), bundle(8, .74, .78, .085, 30, 31, .66), 13, wmin=1.4, wmax=2.7, strays=7)); put('s4', locks(*S('s4'), bundle(6, .60, .80, .080, 26, 35, .58), 14, wmin=1.4, wmax=2.7, strays=7))
    put('s5', locks(*S('s5'), bundle(4, .34, .50, .070, 20, 33, .62), 15, wmin=1.4, wmax=2.7, strays=5)); put('s6', locks(*S('s6'), bundle(5, .66, .86, .062, 17, 34, .55), 16, wmin=1.4, wmax=2.7, wave=9, strays=6)); put('s7', locks(*S('s7'), [(.5, .5, .05, .97, 8)], 17, wmax=2.8, strays=6))
    put('wisp0', locks(*S('wisp0'), [(.5, .45, .22, .98, 30)], 18, strays=2, wave=7)); put('wisp1', locks(*S('wisp1'), [(.45, .55, .07, .97, 7)], 19, wmax=2.8, strays=2, wave=9))
    # opaque scalp streaks (tiles in u)
    a, s, q, d = strip(*S('cap'), 520, 20, spread=1.02, tip=1.0, clumps=200, lmin=.98, wave=4, taper=0); put('cap', (np.ones_like(a), s, q * .8, d * .6 + .15), tone=.72, rowgrad=False)
    # brow hairs lie across the strip: short strands growing to +u and up
    x0, x1, y0, y1 = STRIPS['brow']; w, h = x1 - x0, y1 - y0; rng = np.random.default_rng(4); from PIL import Image, ImageDraw
    im = Image.new('L', (w * 4, h * 4), 0); dr = ImageDraw.Draw(im)
    for i in range(430):
        t = rng.uniform(.0, .97); o = rng.uniform(-1, 1); cx, cy = 14 + (w - 60) * t, h * (.58 - .05 * o) + o * h * .20 * np.clip(.7 + 1.2 * t, 0, 1) * np.clip((1.05 - t) / .5, 0, 1); an = np.radians(66 - 52 * smoothstep(0, .4, np.array(t)) - 34 * smoothstep(.5, 1, np.array(t)) + rng.normal(0, 9)); L = rng.uniform(26, 46); p = []
        for k in range(7): p.append((cx * 4, cy * 4)); cx += np.cos(an) * L / 6; cy -= np.sin(an) * L / 6; an -= .07
        for k in range(6): dr.line([p[k], p[k + 1]], fill=255, width=max(1, int(9 * (1 - k / 7.5))))
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; col[y0:y1, x0:x1, :3] = np.array([26., 22., 21.]) + 10 * noise2((h, w), 14, 3, 2)[..., None]; col[y0:y1, x0:x1, 3] = a; rough[y0:y1, x0:x1] = .6
    # lashes: root line at the top, curving outwards to the right
    x0, x1, y0, y1 = STRIPS['lash']; w, h = x1 - x0, y1 - y0; im = Image.new('L', (w * 4, h * 4), 0); dr = ImageDraw.Draw(im)
    for i in range(120):
        t = (i + rng.uniform(0, 1)) / 120; cx, cy = 6 + (w - 30) * t, 0.; an = np.radians(84 - 34 * t + rng.normal(0, 6)); L = h * rng.uniform(.55, .95) * (.55 + .45 * np.sin(np.clip(t * 1.1, 0, 1) * 2.6)); p = []
        for k in range(8): p.append((cx * 4, cy * 4)); cx += np.cos(an) * L / 7; cy += np.sin(an) * L / 7; an -= .06
        for k in range(7): dr.line([p[k], p[k + 1]], fill=255, width=max(1, int(9 * (1 - k / 8.5))))
    dr.rectangle([0, 0, w * 4, 84], fill=255)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; col[y0:y1, x0:x1, :3] = [20, 16, 15]; col[y0:y1, x0:x1, 3] = a; rough[y0:y1, x0:x1] = .6
    # tie cord: twisted rust-brown cotton, solid patch
    x0, x1, y0, y1 = STRIPS['cord']; yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0]; ph = (yy * .9 + xx * .55) / 13; tw = .5 + .5 * np.cos(ph * 6.283 / 2); th = noise2(xx.shape, 5, 8, 2)
    col[y0:y1, x0:x1, :3] = np.array([104., 44., 38.]) * (.55 + .5 * tw + .16 * th)[..., None]; col[y0:y1, x0:x1, 3] = 1; rough[y0:y1, x0:x1] = .85; hgt = tw * 1.6 + .3 * th; nor[y0:y1, x0:x1] = height_normal(hgt.astype(np.float32), 1.)
    x0, x1, y0, y1 = STRIPS['solid']; col[y0:y1, x0:x1] = [24, 21, 21, 1]
    # keep strand coverage in the mip chain: alpha is slightly widened
    out = np.concatenate([np.clip(col[..., :3], 0, 255) / 255, np.clip(col[..., 3:], 0, 1)], 2)
    save(f'{WORK}/hair_color.png', out, 'RGBA'); save(f'{WORK}/hair_normal.png', nor * .5 + .5); save(f'{WORK}/hair_orm.png', np.stack([occ, rough, np.zeros_like(rough)], 2))


if __name__ == '__main__':
    build()
    from PIL import Image
    im = Image.open(f'{WORK}/hair_color.png'); bg = Image.new('RGBA', im.size, (170, 170, 170, 255)); bg.alpha_composite(im); bg.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(f'{WORK}/hairprev.jpg')

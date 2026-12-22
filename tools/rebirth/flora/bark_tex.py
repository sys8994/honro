"""Tileable bark sets for the flora GLBs, processed from Poly Haven scans.

Output (work/flora/tex): pine_bark_{color,normal,orm}.webp (2k, 1 UV unit = 1 m of trunk), pine_upper_* (1k, .5 m),
maple_bark_* and snag_wood_* (1k). The plated bark is neutral grey-brown: the vertex colour of the trunk alone turns it
orange-red towards the top, where the thin flaky bark (pine_upper) takes over.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = os.environ.get('REBIRTH_SRC', '/home/user/rebirth-src')
OUT = os.path.join(SRC, 'work/flora/tex')
os.makedirs(OUT, exist_ok=True)
blur = lambda a, s: ndi.gaussian_filter(a, (s, s) + (0,) * (a.ndim - 2), mode='wrap')


def lin(a): return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


def load(name, f, size=2048, gray=False):
    im = Image.open(os.path.join(SRC, 'tex', name, f))
    if gray:
        a = np.asarray(im).astype(np.float64)
        a = (a - a.min()) / (np.ptp(a) + 1e-9)
        return np.asarray(Image.fromarray(a.astype(np.float32)).resize((size, size), Image.LANCZOS)).astype(np.float64)
    return np.asarray(im.convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float64) / 255


def save(a, name, q=88):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, name + '.webp'), quality=q, method=6)


def slope_normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    return -dx, dy          # tangent space, +Y up (image rows run down)


def scan(name='pine_bark'):
    """Poly Haven pine bark without its white resin streaks: colour (linear), normal, arm, height, streak mask free."""
    col, nor, arm, hgt = lin(load(name, 'diffuse.jpg')), load(name, 'nor_gl.jpg'), load(name, 'arm.jpg'), load(name, 'displacement.png', gray=True)
    v, sat = col.max(2), (col.max(2) - col.min(2)) / (col.max(2) + 1e-6)
    streak = ((v > .30) & (sat < .45)).astype(float)
    mask = np.clip(blur(ndi.maximum_filter(blur(streak, 2) > .12, 23, mode='wrap').astype(float), 7) * 1.6, 0, 1)
    best = min(((mask * np.roll(mask, (dy, dx), (0, 1))).sum(), dy, dx) for dy in range(0, 2048, 128) for dx in range(0, 2048, 128) if (dy, dx) != (0, 0))
    m3 = mask[..., None]; sh = lambda a: np.roll(a, best[1:], (0, 1))
    return tuple(a * (1 - (m3 if a.ndim == 3 else mask)) + sh(a) * (m3 if a.ndim == 3 else mask) for a in (col, nor, arm, hgt))


LUM = np.array([.2126, .7152, .0722])
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def fractal(n, seed, base=4, octaves=5, stretch=(1, 1)):
    """Tileable value noise, about 0..1."""
    rng = np.random.default_rng(seed); out = np.zeros((n, n)); amp = 1.; tot = 0
    for o in range(octaves):
        g = (base * 2 ** o * stretch[0], base * 2 ** o * stretch[1]); r = rng.uniform(0, 1, g)
        out += amp * ndi.zoom(np.pad(r, 3, 'wrap'), (n / g[0], n / g[1]), order=3, grid_mode=True, mode='nearest')[int(3 * n / g[0]):int(3 * n / g[0]) + n, int(3 * n / g[1]):int(3 * n / g[1]) + n]; tot += amp; amp *= .55
    return np.clip(out / tot, 0, 1)


def pine():
    """Old lower bark: thick weathered grey-brown plates over dark fissures. Neutral, so vertex colour alone decides how orange it gets."""
    col, nor, arm, hgt = scan(); L = col @ LUM
    fine = L / blur(L, 26)                                              # surface grain of the plates without their colour patches
    top = blur(ndi.maximum_filter(blur(hgt, 1.5), 61, mode='wrap'), 24); depth = top - hgt; depth /= .5 * np.percentile(depth, 97) + .5 * 2.3 * np.sqrt(blur(depth ** 2, 170))      # even out where the scan is flat
    crack = step(.34, .92, blur(depth, 1.2)); plate = 1 - step(.12, .60, blur(depth, 2.0))
    tone = blur(L, 30); tone = np.clip(tone / tone.mean(), .7, 1.4) ** .5 * (.86 + .28 * fractal(2048, 5, 6, 4, (1, 3)))      # plates differ from each other
    grey, warm, moss = (np.array(c) / 255. for c in ((160, 150, 141), (160, 137, 119), (134, 132, 116))); grey, warm, moss = lin(grey), lin(warm), lin(moss)
    k = np.clip(fractal(2048, 9, 5, 4, (1, 3)) * 1.7 - .45, 0, 1)[..., None]; m = np.clip(fractal(2048, 14, 4, 4) * 2.2 - 1.35, 0, 1)[..., None] * .55
    c = grey * (1 - k) + warm * k; c = c * (1 - m) + moss * m
    c = c * (tone * np.clip(fine, .45, 1.7) ** .85 * (.84 + .26 * plate))[..., None]
    floor = lin(np.array([66, 57, 50]) / 255.) * np.clip(fine, .6, 1.5)[..., None]; c = c * (1 - crack[..., None]) + floor * crack[..., None]
    edge = np.clip(blur(hgt, 1.2) - blur(hgt, 5), 0, 1); c *= (1 + np.clip(edge / edge.std() * .05, 0, .28))[..., None]                 # worn plate rims
    save(srgb(np.clip(c, .012, .8)), 'pine_bark_color', 90)
    n = nor * 2 - 1; hi = np.clip((hgt - blur(hgt, 60)) / (hgt - blur(hgt, 60)).std() / 2.4, -1, 1); gx, gy = slope_normal(blur(hi, 1.4), 3.4)
    x, y = n[..., 0] * 1.1 + gx, n[..., 1] * 1.1 + gy; z = np.maximum(n[..., 2], .2); l = np.sqrt(x * x + y * y + z * z)
    save(np.stack([x / l, y / l, z / l], 2) * .5 + .5, 'pine_bark_normal', 90)
    ao = np.clip(1 - .75 * crack - .25 * (1 - plate), .2, 1); rough = np.clip(.88 + (arm[..., 1] - arm[..., 1].mean()) * .5 + .06 * crack, .74, .98)
    save(np.stack([ao, rough, ao * 0], 2), 'pine_bark_orm', 80); s = srgb(c)
    print('pine plates', (s[plate > .8]).mean(0) * 255, 'cracks', (s[crack > .8]).mean(0) * 255, 'mean', srgb(c.mean((0, 1))) * 255)


def upper():
    """Young bark of the upper trunk and limbs: thin papery scales, glowing orange underneath, buff grey where a flake still sits. 1k = .5 m."""
    n = 1024; rng = np.random.default_rng(3); yy, xx = np.mgrid[0:n, 0:n] / n; h = np.zeros((n, n)); tone = np.zeros((n, n)); ident = np.zeros((n, n)); rim = np.zeros((n, n))
    wx, wy = (fractal(n, s, 8, 5) - .5 for s in (21, 22)); half = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((n, n), Image.LANCZOS)).astype(np.float64)
    col, nor, _, _ = scan(); L = col @ LUM; fine = half(np.clip(L / blur(L, 34), .4, 1.8)); sx, sy = (half(nor[..., i] * 2 - 1) for i in (0, 1)); wx2, wy2 = (fractal(n, s, 32, 3) - .5 for s in (23, 24))
    for layer, (gx, gy, keep, lift) in enumerate(((9, 5, 1., .35), (15, 8, .62, .30), (22, 11, .42, .28), (13, 6, .24, .34))):
        # jittered cells, wider than they are high once mapped; each surviving cell is one paper-thin scale lying on the layer below
        X, Y = (xx + wx * .10 + wx2 * .030) * gx, (yy + wy * .10 + wy2 * .030) * gy; jx, jy = rng.uniform(.12, .88, (2, gy, gx)); live = rng.uniform(0, 1, (gy, gx)) < keep; val = rng.uniform(0, 1, (gy, gx)); d1 = np.full((n, n), 9.); d2 = d1.copy(); who = np.zeros((n, n, 2), int)
        for oy in (-1, 0, 1):
            for ox in (-1, 0, 1):
                cx, cy = np.floor(X).astype(int) + ox, np.floor(Y).astype(int) + oy; d = np.hypot(X - cx - jx[cy % gy, cx % gx], (Y - cy - jy[cy % gy, cx % gx]) * 1.0); near = d < d1
                d2 = np.where(near, d1, np.minimum(d2, d)); d1 = np.where(near, d, d1); who = np.where(near[..., None], np.stack([cy % gy, cx % gx], -1), who)
        on = live[who[..., 0], who[..., 1]] if layer else np.ones((n, n), bool); border = d2 - d1; v = val[who[..., 0], who[..., 1]]; m = on * step(.02, .07, border); curl = np.exp(-(border / .10) ** 2) * on * step(.0, .05, border)
        h = h + m * lift * (.75 + .5 * v) + curl * .10; tone = tone * (1 - m) + (layer / 3 * .55 + .45 * v) * m; ident = ident * (1 - m) + v * m; rim = np.maximum(rim * (1 - m), curl)
    grain = fractal(n, 31, 64, 3, (1, 4)); soft = fractal(n, 33, 6, 4); drop = blur(h, 5) - h; shade = step(.03, .22, drop)
    glow, rust, buff, grey = (lin(np.array(c) / 255.) for c in ((200, 132, 86), (172, 100, 64), (184, 146, 116), (156, 136, 122)))
    k = np.clip(soft * 1.8 - .4, 0, 1)[..., None]; c = glow * (1 - k) + rust * k; f = np.clip(tone * 1.55 - .55, 0, 1)[..., None]; c = c * (1 - f * .72) + buff * f * .72; g = (step(.66, .84, ident) * step(.5, .9, tone))[..., None] * .7; c = c * (1 - g) + grey * g
    c = c * ((.80 + .40 * grain) * (.74 + .44 * ident) * (1 - .62 * shade) * (1 + .16 * rim) * fine ** .62)[..., None]; c = c * (.88 + .24 * fractal(n, 35, 3, 3))[..., None]; Lc = (c @ LUM)[..., None]; c = Lc + (c - Lc) * .84
    save(srgb(np.clip(c, .012, .8)), 'pine_upper_color', 90); gx, gy = slope_normal(blur(h, .9) + grain * .05, 1.5); gx, gy = gx + sx * .42, gy + sy * .42; l = np.sqrt(gx * gx + gy * gy + 1)
    save(np.stack([gx / l, gy / l, 1 / l], 2) * .5 + .5, 'pine_upper_normal', 88)
    save(np.stack([1 - .5 * shade, np.clip(.80 + .10 * soft + .06 * shade - .06 * f[..., 0], .7, .95), shade * 0], 2), 'pine_upper_orm', 80); print('upper mean', srgb(c.mean((0, 1))) * 255)


def maple():
    """Thin smooth grey bark for the maple, shrubs' bare twigs and the snag's exposed wood."""
    n = 'japanese_zelkova_bark'
    col, nor, arm = lin(load(n, 'diffuse.jpg', 1024)), load(n, 'nor_gl.jpg', 1024), load(n, 'arm.jpg', 1024)
    low = blur(col, 90); col = col * (low.mean((0, 1)) / low) ** .8
    L = (col * [.2126, .7152, .0722]).sum(2, keepdims=True); col = L + (col - L) * .7
    col *= .20 / (col * [.2126, .7152, .0722]).sum(2).mean()
    save(srgb(col), 'maple_bark_color', 88); save(nor, 'maple_bark_normal', 86)
    save(np.stack([arm[..., 0], np.clip(arm[..., 1], .55, .95), arm[..., 0] * 0], 2), 'maple_bark_orm', 78)


def snag():
    """Silver weathered wood fibre for the dead pine."""
    n = 'japanese_cedar_bark'; cut = lambda a: a[:1024, :1024]
    src = lambda f: np.asarray(Image.open(os.path.join(SRC, 'tex', n, f)).convert('RGB').resize((1024, 2048), Image.LANCZOS)).astype(np.float64) / 255
    col, nor, arm = lin(src('diffuse.jpg')), src('nor_gl.jpg'), src('arm.jpg'); col, nor, arm = (cut(a * w + np.roll(a, 1024, 0) * (1 - w)) for a, w in ((a, smooth_v(2048)) for a in (col, nor, arm)))
    L = (col * [.2126, .7152, .0722]).sum(2, keepdims=True); col = lerp3(L * [1.02, 1., .95], col, .30); d = L / blur(L, 40); col = blur(col, 30) * d ** 1.35; col *= .26 / col.mean()
    save(srgb(col), 'snag_wood_color', 86); save(nor, 'snag_wood_normal', 84); save(np.stack([arm[..., 0], np.clip(arm[..., 1], .7, .95), arm[..., 0] * 0], 2), 'snag_wood_orm', 76)


def lerp3(a, b, t): return a + (b - a) * t
def smooth_v(n):
    """Cross-fade weight that keeps the 1024 crop tileable vertically."""
    t = np.clip((np.arange(n) % 1024) / 200., 0, 1); return (t * t * (3 - 2 * t))[:, None, None]


if __name__ == '__main__':
    todo = sys.argv[1:] or ['pine', 'upper', 'maple', 'snag']; [globals()[k]() for k in todo]

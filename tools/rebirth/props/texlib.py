"""Numpy image tools for the prop texture sets (all images float 0..1, row 0 = top, sRGB for colour)."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = os.environ.get('REBIRTH_SRC', '/home/user/rebirth-src')
WORK = os.path.join(SRC, 'work/props')
TEX = os.path.join(WORK, 'tex')


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def load(path, size=None, mode='RGB'):
    im = Image.open(path)
    if im.mode.startswith('I'):
        a = np.asarray(im, np.float32); a = (a - a.min()) / max(1e-6, a.max() - a.min())
        if size:
            a = np.asarray(Image.fromarray(a).resize(size, Image.LANCZOS))
        return a
    im = im.convert(mode)
    if size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


def ph(name, part, size=None, mode='RGB'):
    d = f'{SRC}/tex/{name}'
    for e in ('jpg', 'png'):
        if os.path.exists(f'{d}/{part}.{e}'):
            return load(f'{d}/{part}.{e}', size, mode)
    raise FileNotFoundError(f'{d}/{part}')


def save(name, a):
    os.makedirs(TEX, exist_ok=True)
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{TEX}/{name}.png')


def gray(a):
    return a @ np.array([.299, .587, .114], np.float32) if a.ndim == 3 else a


def desat(a, k):
    return lerp(a, gray(a)[..., None], k)


def blur(a, s, wrap=True):
    s = (s, s) if np.isscalar(s) else tuple(s)
    return ndi.gaussian_filter(a, s + (0,) * (a.ndim - 2), mode='wrap' if wrap else 'nearest')


def noise(shape, scale, seed=0, octaves=4, gain=.5, wrap=True):
    """Periodic gaussian-filtered noise, 0..1. scale = feature size in px (scalar or (rows, cols))."""
    rng = np.random.default_rng(seed); sy, sx = (scale, scale) if np.isscalar(scale) else scale
    out = np.zeros(shape, np.float32); amp = 1.
    for _ in range(octaves):
        # Filter at reduced resolution for the wide octaves.
        fy, fx = max(1, int(sy // 6)), max(1, int(sx // 6))
        h, w = max(4, shape[0] // fy), max(4, shape[1] // fx)
        n = ndi.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), (sy / fy / 2.2, sx / fx / 2.2), mode='wrap')
        if (h, w) != shape:
            y = (np.arange(shape[0]) + .5) * h / shape[0] - .5; x = (np.arange(shape[1]) + .5) * w / shape[1] - .5
            n = ndi.map_coordinates(n, np.meshgrid(y, x, indexing='ij'), order=1, mode='grid-wrap')
        out += amp * n / (n.std() + 1e-9); amp *= gain; sy, sx = max(sy / 2, 1), max(sx / 2, 1)
    lo, hi = np.percentile(out, (.5, 99.5))
    return np.clip((out - lo) / (hi - lo), 0, 1)


def normal_from_height(h, wrap=True, k=1.):
    """h in pixels. Green up (OpenGL)."""
    m = 'wrap' if wrap else 'nearest'
    dx = ndi.sobel(h, 1, mode=m) / 8 * k; dy = ndi.sobel(h, 0, mode=m) / 8 * k
    n = np.stack([-dx, dy, np.ones_like(h)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5


def blend_normals(a, b):
    """UDN blend of two 0..1 encoded normal maps."""
    a = a * 2 - 1; b = b * 2 - 1
    n = np.stack([a[..., 0] + b[..., 0], a[..., 1] + b[..., 1], a[..., 2] * np.clip(b[..., 2], .2, 1)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5


def cavity(h, sizes=(3, 9, 27), wrap=True):
    """0 in the pits, 1 on open surface."""
    c = np.ones_like(h)
    for s in sizes:
        c *= np.clip(1 - np.maximum(0, blur(h, s, wrap) - h) / s * 1.6, .15, 1)
    return c


def tileable(a, axis, m):
    """Cross-fade the first m px of an axis with the px beyond the kept length. Returns length-m."""
    a = np.moveaxis(a, axis, 0); n = len(a) - m
    t = smooth(0, 1, np.arange(m) / m).reshape((m,) + (1,) * (a.ndim - 1)).astype(np.float32)
    out = a[:n].copy(); out[:m] = a[:m] * t + a[n:] * (1 - t)
    return np.moveaxis(out, 0, axis)


def orm(rough, metal=0, ao=1):
    s = np.shape(rough)
    return np.stack([np.broadcast_to(ao, s), rough, np.broadcast_to(metal, s)], -1).astype(np.float32)


class Splat:
    """Z-buffered splatting of round fibres into a height/colour/id image. Wraps on both axes by default."""
    def __init__(self, h, w, base=0., wrap=(True, True)):
        self.h, self.w, self.wrap = h, w, wrap
        self.H = np.full((h, w), base, np.float32); self.C = np.zeros((h, w, 3), np.float32); self.A = np.zeros((h, w), np.float32)

    def fibres(self, items, step=.6):
        """items: (pts (n,2) as x,y px; width px; z (scalar or n,); bulge px; colour (3) or (n,3); taper)."""
        I, Z, Cc = [], [], []
        for pts, width, z, bulge, col, taper in items:
            pts = np.asarray(pts, np.float32); d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
            n = max(2, int(d[-1] / step)); s = np.linspace(0, d[-1], n)
            x = np.interp(s, d, pts[:, 0]); y = np.interp(s, d, pts[:, 1])
            zz = np.full(n, z, np.float32) if np.isscalar(z) else np.interp(s, d, z)
            tx, ty = np.gradient(x), np.gradient(y); l = np.hypot(tx, ty) + 1e-9
            m = max(2, int(width / step) + 1); c = np.linspace(-1, 1, m); f = s / max(d[-1], 1e-6)
            wid = width / 2 * (1 - taper * np.abs(2 * f - 1) ** 3)
            X = x[:, None] - ty[:, None] / l[:, None] * c * wid[:, None]; Y = y[:, None] + tx[:, None] / l[:, None] * c * wid[:, None]
            col = np.asarray(col, np.float32)
            K = np.broadcast_to(col, (n, 3)) if col.ndim == 1 else np.stack([np.interp(s, d, col[:, k]) for k in range(3)], 1)
            zs = zz[:, None] + bulge * np.sqrt(np.clip(1 - c * c, 0, 1))
            xi = np.floor(X).astype(int); yi = np.floor(Y).astype(int); ok = np.ones(xi.shape, bool)
            if self.wrap[0]: yi %= self.h
            else: ok &= (yi >= 0) & (yi < self.h)
            if self.wrap[1]: xi %= self.w
            else: ok &= (xi >= 0) & (xi < self.w)
            I.append((yi * self.w + xi)[ok]); Z.append(zs[ok]); Cc.append(np.broadcast_to(K[:, None], (n, m, 3))[ok])
        if not I: return
        I, Z, Cc = np.concatenate(I), np.concatenate(Z), np.concatenate(Cc)
        o = np.argsort(Z, kind='stable'); I, Z, Cc = I[o], Z[o], Cc[o]
        keep = Z >= self.H.ravel()[I]; I, Z, Cc = I[keep], Z[keep], Cc[keep]
        self.H.ravel()[I] = Z; self.C.reshape(-1, 3)[I] = Cc; self.A.ravel()[I] = 1

    def down(self, k=2):
        f = lambda a: a.reshape(self.h // k, k, self.w // k, k, *a.shape[2:]).mean((1, 3))
        return f(self.H) / k, f(self.C), f(self.A)

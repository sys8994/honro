"""Python front end of strand.c plus small image helpers used by textures.py."""
import ctypes, os, subprocess
import numpy as np
from scipy import ndimage as ndi
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.environ.get('REBIRTH_SRC', '/home/user/rebirth-src'), 'work/tavern')
os.makedirs(WORK + '/c', exist_ok=True)
_so = WORK + '/c/strand.so'
if not os.path.exists(_so) or os.path.getmtime(_so) < os.path.getmtime(HERE + '/strand.c'):
    subprocess.check_call(['gcc', '-O3', '-ffast-math', '-shared', '-fPIC', '-o', _so, HERE + '/strand.c', '-lm'])
_lib = ctypes.CDLL(_so)
F, I = ctypes.POINTER(ctypes.c_float), ctypes.POINTER(ctypes.c_int)


def lin(c):
    c = np.asarray(c, np.float64) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)


class Canvas:
    """Supersampled strand canvas; all coordinates are given in output pixels (y down)."""
    def __init__(self, w, h, ss=2, wrap=(True, True)):
        self.w, self.h, self.ss, self.wrap = w, h, ss, wrap
        W, H = w * ss, h * ss
        self.Z = np.full((H, W), -1e6, np.float32); self.RGB = np.zeros((H, W, 3), np.float32)
        self.N = np.zeros((H, W, 2), np.float32); self.A = np.zeros((H, W), np.float32)
        self.S = []; self.C = []

    def add(self, pts, col, flat=0., streak=.35, seed=None):
        """pts (n,4): x, y, z, half width."""
        self.S.append(np.asarray(pts, np.float32) * self.ss)
        self.C.append((*col, flat, len(self.C) * 13 + 7 if seed is None else seed, streak))

    def draw(self):
        if not self.S: return
        off = np.concatenate([[0], np.cumsum([len(s) for s in self.S])]).astype(np.int32)
        P = np.ascontiguousarray(np.concatenate(self.S), np.float32); C = np.ascontiguousarray(self.C, np.float32)
        f = lambda a: a.ctypes.data_as(F)
        _lib.strands(self.w * self.ss, self.h * self.ss, int(self.wrap[0]), int(self.wrap[1]), len(self.S),
                     off.ctypes.data_as(I), f(P), f(C), f(self.Z), f(self.RGB), f(self.N), f(self.A))
        self.S, self.C = [], []

    def down(self, a):
        s = self.ss
        return a.reshape(self.h, s, self.w, s, *a.shape[2:]).mean((1, 3))

    def result(self, bg=(0, 0, 0), macro=2., cavity=1., floor=None):
        """-> albedo (linear), normal xyz (GL, y up), alpha, height, ao"""
        self.draw()
        s, mode = self.ss, ['wrap' if w else 'nearest' for w in self.wrap[::-1]]
        A = self.down(self.A); Z = self.Z.copy()
        lo = float(Z[self.A > 0].min()) if floor is None else floor * s
        Z[self.A == 0] = lo
        a = np.maximum(A, 1e-3)[..., None]
        rgb = self.down(self.RGB * self.A[..., None]) / a
        rgb = rgb * A[..., None] + np.asarray(bg) * (1 - A[..., None])
        h = self.down(Z) / s
        blur = lambda im, r: ndi.gaussian_filter(im, r, mode=mode)
        hb = blur(h, 1.6)
        gy, gx = np.gradient(np.pad(hb, 1, mode='wrap'))
        gx, gy = gx[1:-1, 1:-1], gy[1:-1, 1:-1]
        n = self.down(self.N * self.A[..., None]) / a
        nx = n[..., 0] - np.clip(gx * macro * .25, -.6, .6); ny = -n[..., 1] + np.clip(gy * macro * .25, -.6, .6)
        ao = np.ones_like(h)
        for r, k in ((2, .10), (6, .075), (18, .045)):
            ao *= np.exp(-np.maximum(0, blur(h, r) - h) * k * cavity)
        nz = np.sqrt(np.maximum(.08, 1 - nx ** 2 - ny ** 2)); l = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
        return rgb, np.stack([nx / l, ny / l, nz / l], -1), A, h, ao


def save_rgb(path, linear, alpha=None):
    im = (srgb(linear) * 255 + .5).astype(np.uint8)
    if alpha is not None:
        im = np.dstack([im, (np.clip(alpha, 0, 1) * 255 + .5).astype(np.uint8)])
    Image.fromarray(im).save(path)


def save_nor(path, n):
    Image.fromarray(((n * .5 + .5).clip(0, 1) * 255 + .5).astype(np.uint8)).save(path)


def save_orm(path, ao, rough, metal=0.):
    z = np.zeros_like(rough) + metal
    im = Image.fromarray((np.stack([ao, rough, z], -1).clip(0, 1) * 255 + .5).astype(np.uint8)); (im.reduce(2) if im.width > 1024 else im).save(path)   # occlusion and roughness: half size is enough


def load(path, size=None, linear=True):
    im = Image.open(path)
    if im.mode in ('I;16', 'I'): im = Image.fromarray((np.asarray(im).astype(np.float32) / 256).astype(np.uint8))
    im = im.convert('RGB')
    if size: im = im.resize((size, size), Image.LANCZOS)
    a = np.asarray(im)
    return lin(a).astype(np.float32) if linear else a.astype(np.float32) / 255


def dilate(rgb, alpha, it=24):
    """Bleed colour under transparent texels so that mip maps stay clean."""
    m = alpha > .35
    idx = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True)
    out = rgb[idx[0], idx[1]]
    k = np.clip(alpha, 0, 1)[..., None]
    return np.where(m[..., None], rgb, out)


def tile_noise(n, cells, seed, octaves=4, gain=.5):
    """Periodic value-noise fbm in 0..1, n×n (cells may be a pair)."""
    r = np.random.default_rng(seed); out = 0; amp = 1; tot = 0
    cy, cx = (cells, cells) if np.isscalar(cells) else cells
    for _ in range(octaves):
        g = r.random((cy, cx)); up = ndi.zoom(np.pad(g, 3, mode='wrap'), (n / cy, n / cx), order=3, mode='grid-wrap', grid_mode=True)
        a, b = round(3 * n / cy), round(3 * n / cx)
        out = out + amp * up[a:a + n, b:b + n]; tot += amp; amp *= gain; cy *= 2; cx *= 2
        if max(cy, cx) > n // 2: break
    return (out / tot).astype(np.float32)

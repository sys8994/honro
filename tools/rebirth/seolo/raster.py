"""UV-space rasteriser (numpy) used for every bake: writes interpolated attributes of triangles into a texture."""
import numpy as np


def raster(uv, attr, size, pad=.5):
    """uv (t,3,2) in 0..1 (v up), attr (t,3,c). Returns image (size,size,c) with row 0 = v 1, and coverage mask.
    pad: conservative margin in texels."""
    w = h = size
    if isinstance(size, tuple): w, h = size
    P = np.stack([uv[..., 0] * w - .5, (1 - uv[..., 1]) * h - .5], -1).astype(np.float64)
    c = attr.shape[2]; img = np.zeros((h, w, c), np.float32); best = np.full((h, w), -1e9, np.float32)
    lo = np.floor(P.min(1) - pad).astype(int); hi = np.ceil(P.max(1) + pad).astype(int); ext = (hi - lo).max(1) + 1
    d = (P[:, 1, 0] - P[:, 0, 0]) * (P[:, 2, 1] - P[:, 0, 1]) - (P[:, 2, 0] - P[:, 0, 0]) * (P[:, 1, 1] - P[:, 0, 1])
    ok = abs(d) > 1e-12
    kmax = 1
    todo = np.where(ok)[0]; order = np.argsort(ext[todo]); todo = todo[order]; i = 0
    while i < len(todo):
        k = max(4, int(ext[todo[i]])); k = int(np.ceil(k * 1.3)); j = np.searchsorted(ext[todo], k, 'right'); chunk = max(1, int(3e6 // (k * k)))
        for a in range(i, j, chunk):
            t = todo[a:min(j, a + chunk)]
            gx, gy = np.meshgrid(np.arange(k), np.arange(k)); X = lo[t, 0][:, None] + gx.ravel(); Y = lo[t, 1][:, None] + gy.ravel()
            p0, p1, p2 = P[t, 0], P[t, 1], P[t, 2]; D = d[t][:, None]
            b1 = ((X - p0[:, :1]) * (p2 - p0)[:, 1:] - (Y - p0[:, 1:]) * (p2 - p0)[:, :1]) / D
            b2 = (-(X - p0[:, :1]) * (p1 - p0)[:, 1:] + (Y - p0[:, 1:]) * (p1 - p0)[:, :1]) / D
            b0 = 1 - b1 - b2
            # signed distance to the edges in texels
            e = lambda q, r: np.linalg.norm(q - r, axis=1)[:, None] + 1e-9
            dist = np.minimum(np.minimum(b0 * abs(D) / e(p1, p2), b1 * abs(D) / e(p0, p2)), b2 * abs(D) / e(p0, p1))
            m = (dist > -pad) & (X >= 0) & (Y >= 0) & (X < w) & (Y < h)
            r, q = np.nonzero(m)
            x, y, ds = X[r, q], Y[r, q], dist[r, q].astype(np.float32); ds = np.minimum(ds, 0)
            B = np.stack([b0[r, q], b1[r, q], b2[r, q]], 1); B = np.clip(B, 0, 1); B /= B.sum(1, keepdims=True)
            val = np.einsum('nk,nkc->nc', B, attr[t[r]])
            o = np.argsort(ds, kind='stable'); x, y, ds, val = x[o], y[o], ds[o], val[o]
            win = ds >= best[y, x]; x, y, ds, val = x[win], y[win], ds[win], val[win]
            img[y, x] = val; best[y, x] = ds
        i = j
    return img, best > -1e8


def dilate(img, mask, n=16):
    """push colours outwards over n texels so mip maps do not bleed"""
    img = img.copy(); mask = mask.copy()
    from scipy.ndimage import distance_transform_edt
    d, (iy, ix) = distance_transform_edt(~mask, return_indices=True)
    m = (d > 0) & (d <= n) if n else d > 0
    img[m] = img[iy[m], ix[m]]
    return img


def tangent_frames(uv, v, n, f):
    """per-corner tangent/bitangent of triangles in the glTF convention (T along +u, B along +v of the image-up axis)"""
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; e1, e2 = b - a, c - a
    d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; r = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; r = np.where(abs(r) < 1e-14, 1e-14, r)[:, None]
    T = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / r; B = (e2 * d1[:, :1] - e1 * d2[:, :1]) / r
    return T, B


def bake_normal(uvl, vl, nl, fl, hi_n, mask):
    """tangent-space normal map: hi_n (h,w,3) object-space normals already in this UV space; low mesh vl/nl/fl with corner uvs uvl (t,3,2)."""
    h, w = hi_n.shape[:2]
    T, B = tangent_frames(uvl, vl, nl, fl)
    # average tangents per vertex+uv corner
    key = np.c_[fl.reshape(-1), np.round(uvl.reshape(-1, 2) * 1e5).astype(int)]; _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    acc = lambda X: (lambda a: (np.add.at(a, inv, np.repeat(X / (np.linalg.norm(X, axis=1, keepdims=True) + 1e-20), 3, 0)), a)[1])(np.zeros((inv.max() + 1, 3)))[inv].reshape(-1, 3, 3)
    T, B = acc(T), acc(B)
    at = np.concatenate([nl[fl], T, B], 2); im, m = raster(uvl, at, (w, h))
    N = im[..., :3]; N = N / (np.linalg.norm(N, axis=2, keepdims=True) + 1e-9)
    T = im[..., 3:6]; T = T - N * (T * N).sum(2, keepdims=True); T /= np.linalg.norm(T, axis=2, keepdims=True) + 1e-9
    Bt = np.cross(N, T); sgn = np.sign((Bt * im[..., 6:9]).sum(2, keepdims=True)); Bt = Bt * np.where(sgn == 0, 1, sgn)
    out = np.stack([(hi_n * T).sum(2), (hi_n * Bt).sum(2), (hi_n * N).sum(2)], 2)
    out[~(m & mask)] = [0, 0, 1]; out[..., 2] = np.maximum(out[..., 2], .05)
    return out / np.linalg.norm(out, axis=2, keepdims=True), m & mask


def height_normal(h, px_per_m):
    """tangent normal of a height map in metres"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * px_per_m; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * px_per_m
    n = np.stack([-gx, gy, np.ones_like(h)], 2); return n / np.linalg.norm(n, axis=2, keepdims=True)


def blend_normal(a, b):
    """reoriented detail blending: detail b on base a"""
    n = np.stack([a[..., 0] + b[..., 0] / np.maximum(b[..., 2], .2) * a[..., 2], a[..., 1] + b[..., 1] / np.maximum(b[..., 2], .2) * a[..., 2], a[..., 2]], 2)
    return n / np.linalg.norm(n, axis=2, keepdims=True)


def save(path, img, mode=None):
    from PIL import Image
    a = np.clip(img * 255 + .5, 0, 255).astype(np.uint8); Image.fromarray(a, mode).save(path, compress_level=1)


def srgb(x):
    x = np.clip(x, 0, 1); return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)


def linear(x):
    x = np.asarray(x, np.float32); return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)


# ---------------------------------------------------------------- noise
def noise2(shape, cell, seed=0, octaves=4, gain=.5):
    """tileable value noise, roughly -1..1"""
    from scipy.ndimage import zoom
    rng = np.random.default_rng(seed); out = np.zeros(shape, np.float32); amp = 1; tot = 0
    for o in range(octaves):
        n = (max(2, int(round(shape[0] / cell))), max(2, int(round(shape[1] / cell)))); g = rng.uniform(-1, 1, n)
        g = np.pad(g, 3, mode='wrap'); y = np.linspace(0, n[0], shape[0], endpoint=False) + 3; x = np.linspace(0, n[1], shape[1], endpoint=False) + 3
        out += amp * _bicubic(g, y, x); tot += amp; amp *= gain; cell /= 2
        if cell < 1.5: break
    return out / tot


def _bicubic(g, y, x):
    def w(t): return np.stack([((-t + 3) * t - 3) * t + 1, (3 * t - 6) * t * t + 4, ((-3 * t + 3) * t + 3) * t + 1, t ** 3], 0) / 6
    iy, ix = np.floor(y).astype(int), np.floor(x).astype(int); wy, wx = w(y - iy), w(x - ix)
    r = sum(wx[k] * g[:, ix - 1 + k] for k in range(4)); return sum(wy[k][:, None] * r[iy - 1 + k] for k in range(4)) * 1.6


def noise3(p, scale, seed=0, octaves=4):
    """value noise at 3-D points p (n,3)"""
    from scipy.ndimage import map_coordinates
    rng = np.random.default_rng(seed); g = rng.uniform(-1, 1, (32, 32, 32)).astype(np.float32); out = 0; amp = 1; tot = 0; q = p / scale
    for o in range(octaves):
        out = out + amp * map_coordinates(g, (q * 2 ** o + o * 7.3).T, order=3 if len(p) < 6e6 else 1, mode='grid-wrap', prefilter=False); tot += amp; amp *= .5
    return out / tot * 1.6


# ---------------------------------------------------------------- real leather detail (CC0 photo, the seam in it is cut away)
_LEA = {}
def hide(H, W, px_x, px_y, seed=0, size=.55, turn=False):
    """grain, creases and scuffs of an old hide, roughly -2..3 (light = worn crease). px per metre along x and y"""
    from PIL import Image
    from scipy.ndimage import gaussian_filter, map_coordinates
    from common import SRC
    if not _LEA:
        a = np.asarray(Image.open(f'{SRC}/tex/fabric_leather_02/diffuse.jpg').convert('L'), np.float32) / 255; a = np.roll(a, -830, 1)[:, 12:2010]; a = a - gaussian_filter(a, 90, mode='reflect'); _LEA[0] = a / a.std()
    a = _LEA[0]; k = 2048 / size; sx, sy = k / px_x, k / px_y; b = gaussian_filter(a, (max(0, .45 * (sx if turn else sy) - .3), max(0, .45 * (sy if turn else sx) - .3)), mode='reflect'); rng = np.random.default_rng(seed); oy, ox = rng.uniform(0, 2048, 2)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); y, x = y * sy + oy, x * sx + ox
    if turn: y, x = x, y
    r = map_coordinates(b, [y, x], order=1, mode='grid-wrap'); return np.clip(r / r.std(), -2.5, 3.5)

"""near range detail for every RB_rock_* material, sampled triplanar in world space by topview/src/rebirth/rock-detail.mjs.
rock_detail.webp  granite grain, 1024 px for a 0.6 m tile;  moss_detail.webp  moss tufts, 512 px for a 0.3 m tile
R, G = OpenGL normal x, y (0.5 = flat), B = albedo multiplier (0.5 = unchanged). Data, not colour: load without sRGB decoding."""
import photo
from common import *
wrap = lambda x, s: ndi.gaussian_filter(x, s, mode='wrap')


def pack(name, H, g, slope, contrast):
    """height H and log albedo g -> one map"""
    n = H.shape[0]; sx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2; sy = (np.roll(H, 1, 0) - np.roll(H, -1, 0)) / 2; k = slope / np.sqrt((sx ** 2 + sy ** 2).mean()); q = np.dstack([-sx * k, -sy * k, np.ones_like(H)]); q /= np.linalg.norm(q, axis=-1, keepdims=True); g = (g - g.mean()) / g.std() * contrast; v = np.exp(g); v = np.clip(v / v.mean() / 2, .12, .98); v *= .5 / v.mean()
    # steps of 5 keep the lossless file small
    out = np.dstack([q[..., 0] * .5 + .5, q[..., 1] * .5 + .5, v]); out[..., :2] += .5 - out[..., :2].mean((0, 1)); Image.fromarray(np.uint8(np.clip(np.round((out * 255 - 128) / 5) * 5 + 128, 0, 255))).save(f'{OUT}/{name}.webp', lossless=True, quality=100, method=6); print(name, 'albedo mean %.3f' % v.mean(), os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KiB')


def tileable(a, m=.18):
    """cross fade the borders of a crop so that it repeats"""
    n = a.shape[0]; k = int(n * m); e = n - k; t = smooth(np.arange(k) / (k - 1.), 0, 1); b = a[:e].copy(); b[:k] = a[:k] * t[:, None] + a[e:] * (1 - t[:, None]); c = b[:, :e].copy(); c[:, :k] = b[:, :k] * t[None] + b[:, e:] * (1 - t[None]); return c


def rock(N=1024):
    a, _ = photo.load('rock_08', N, 1.); b, _ = photo.load('rock_boulder_dry', N, 1.); l = np.log(np.maximum(lum(a[..., :3]), .004)); m = np.log(np.maximum(lum(b[..., :3]), .004)); g = .6 * (l - wrap(l, 26)) + .5 * (m - wrap(m, 26)); r = np.random.default_rng(4); sp = wrap(r.normal(0, 1, (N, N)), 1.1); sp /= sp.std(); mica = smooth(sp, 1.7, 2.5); q = wrap(r.normal(0, 1, (N, N)), 2.0); q /= q.std(); g = g - .55 * mica + .10 * np.clip(q, -1.5, 1.5); h = [wrap(x, .6) - wrap(x, 9) for x in (a[..., 3], b[..., 3])]; pack('rock_detail', .5 * h[0] / h[0].std() + .6 * h[1] / h[1].std() - .5 * mica, g, .30, .26)


def moss(N=512):
    d, _ = photo.load('Moss001', 2048 / .55, .55); n = int(N / .82) + 1; k = int(.3 / .82 / .55 * d.shape[0]); c = d[200:200 + k, 300:300 + k]; h, l = (tileable(resize(x, n, n)) for x in (c[..., 3], np.log(np.maximum(lum(c[..., :3]), .003)))); h, l = resize(h, N, N), resize(l, N, N); h = wrap(h, .5) - wrap(h, 60); l = l - wrap(l, 50); pack('moss_detail', h / h.std(), .75 * l / l.std() + .45 * h / h.std(), .62, .42)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); rock(); moss()
    for f in ('rock_detail_normal.webp', 'rock_detail_albedo.webp'):      # names of the previous delivery
        if os.path.exists(f'{OUT}/{f}'): os.remove(f'{OUT}/{f}')

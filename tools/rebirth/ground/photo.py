"""Photo scanned tile maps (CC0) projected in 3D: colour, height and surface slope, always at true scale."""
from common import *
_c = {}
DIM = dict(rock_boulder_dry=1.8, rock_01=1.5, rock_08=1.5, rock_surface=2., dark_rock=2.42, rock_face_04=2., forrest_ground_01=2., forest_leaves_04=1.5, pine_bark=2., rough_wood=.5)      # edge of the photo tile, metres
CH = dict(color=slice(0, 3), height=slice(3, 4), slope=slice(4, 6))


def find(name, kind):
    pats = [f'{SRC}/tex/{name}/{kind}.*', f'{WORK}/tex/{name}/{kind}.*'] if kind != 'nor_gl' else [f'{SRC}/tex/{name}/nor_gl.*', f'{WORK}/tex/{name}/nor_gl.*']; a = dict(diffuse='Color', displacement='Displacement', nor_gl='NormalGL')[kind]
    for p in pats + [f'{WORK}/acg/{name}/*_{a}.jpg']:
        if glob.glob(p): return glob.glob(p)[0]
    raise FileNotFoundError(name + ' ' + kind)


def load(name, px_m, size=None):
    """(n, n, 6) array: linear colour, height 0..1, slopes dh/du, dh/dv(up) of the normal map; and the tile size in metres"""
    k = (name, int(px_m), size)
    if k in _c: return _c[k]
    dim = size or DIM[name]; n = int(min(2048, max(64, round(dim * px_m)))); im = Image.open(find(name, 'diffuse')).convert('RGB'); c = resize(lin(np.asarray(im, np.float32) / 255), n, n)
    h = Image.open(find(name, 'displacement')); h = np.asarray(h.convert('I') if h.mode.startswith('I') else h.convert('L'), np.float32); h = resize(h, n, n); a, b = np.percentile(h[::4, ::4], [1, 99]); h = np.clip((h - a) / (b - a), -.15, 1.15)
    q = np.asarray(Image.open(find(name, 'nor_gl')).convert('RGB'), np.float32) / 127.5 - 1; q = resize(q[..., :2] / np.maximum(q[..., 2:], .25), n, n); _c[k] = (np.dstack([np.maximum(c, .001), h, -q]).astype(np.float32), dim); return _c[k]


def bilinear(a, u, v):
    h, w = a.shape[:2]; x, y = (u % 1) * w - .5, (v % 1) * h - .5; x0, y0 = np.floor(x), np.floor(y); fx, fy = (x - x0)[:, None], (y - y0)[:, None]; x0 = x0.astype(np.int32) % w; y0 = y0.astype(np.int32) % h; x1, y1 = (x0 + 1) % w, (y0 + 1) % h
    return (a[y0, x0] * (1 - fx) + a[y0, x1] * fx) * (1 - fy) + (a[y1, x0] * (1 - fx) + a[y1, x1] * fx) * fy


def weights(N, hard=7.): w = np.abs(N) ** hard + 1e-6; w /= w.sum(1, keepdims=True); w = np.clip((w - .03) / .94, 0, 1); return w / w.sum(1, keepdims=True)


# image right / image up of the three projections
AX = [((0, 1, 0), (0, 0, 1)), ((1, 0, 0), (0, 0, 1)), ((1, 0, 0), (0, 1, 0))]


def project(layer, P, W, seed=0, scale=1., axes=AX, channels=slice(0, 6)):
    """returns (n, c) samples and the world space slope vector (n, 3) of the photo relief (metres per metre)"""
    a, dim = layer; a = a[..., channels] if channels != slice(0, 6) else a; d = dim * scale; o = np.random.default_rng(seed).random((3, 2)); nc = a.shape[2]; out = np.zeros((len(P), nc), np.float32); G = np.zeros((len(P), 3), np.float32)
    for k in range(3):
        i = np.flatnonzero(W[:, k] > 0)
        if not len(i): continue
        U, V = np.array(axes[k][0], np.float32), np.array(axes[k][1], np.float32); q = P[i]; s = bilinear(a, q @ U / d + o[k, 0], -(q @ V) / d + o[k, 1]); w = W[i, k][:, None]; out[i] += s * w
        if nc == 6: G[i] += (s[:, 4:5] * U + s[:, 5:6] * V) * w
    return out, G

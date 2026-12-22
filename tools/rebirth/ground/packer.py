"""Bitmap packer for uv islands: large charts first by correlation, crumbs into the gaps; real shapes, all quarter turns, true relative scale."""
import numpy as np, math
from scipy import fft, ndimage as ndi
from PIL import Image, ImageDraw


TURNS, MANY = 8, 350                              # more islands than MANY: four turns only and fewer tries, otherwise it takes too long


def shape_of(T, s, cell):
    """cells touched by the triangles T (n, 3, 2) at scale s plus one cell of margin; and the origin of the bitmap"""
    q = T * s / cell; lo = q.reshape(-1, 2).min(0); w, h = (np.ceil(q.reshape(-1, 2).max(0) - lo).astype(int) + 4); im = Image.new('1', (int(w), int(h))); d = ImageDraw.Draw(im)
    for t in (q - lo + 1.5).tolist(): d.polygon([tuple(p) for p in t], fill=1, outline=1)
    return ndi.binary_dilation(np.asarray(im), np.ones((3, 3), bool)), lo - 1.5


def turn(T, a): c, s = math.cos(a), math.sin(a); return T @ np.array([[c, s], [-s, c]], T.dtype)


def best_angle(T):
    """rotation with the smallest bounding box"""
    from scipy.spatial import ConvexHull
    p = T.reshape(-1, 2)
    try: h = p[ConvexHull(p).vertices]
    except Exception: return 0.
    e = np.diff(np.concatenate([h, h[:1]]), axis=0); an = np.arctan2(e[:, 1], e[:, 0]); return min((np.prod(np.ptp(turn(h, -a), axis=0)), -a) for a in an)[1]


def attempt(isl, s, n):
    turns = TURNS if len(isl) < MANY else 4; occ = np.zeros((n, n), bool); cell = 1. / n; out = [None] * len(isl); sizes = [np.abs((T[:, 1, 0] - T[:, 0, 0]) * (T[:, 2, 1] - T[:, 0, 1]) - (T[:, 1, 1] - T[:, 0, 1]) * (T[:, 2, 0] - T[:, 0, 0])).sum() / 2 * s * s * n * n for T in isl]; order = np.argsort(sizes)[::-1]; O = None; W = 96; at = 0; last = 0
    wins = [(y, x) for y in range(0, n, W // 2) for x in range(0, n, W // 2)]
    for i in order:
        T = isl[i]
        if sizes[i] > 60:
            if O is None: O = fft.rfft2(occ.astype(np.float32), workers=2)
            best = None
            for k in range(turns):
                R = turn(T, k * 2 * math.pi / turns); m, lo = shape_of(R, s, cell); h, w = m.shape
                if h >= n or w >= n: continue
                C = fft.irfft2(O * np.conj(fft.rfft2(m.astype(np.float32), (n, n), workers=2)), (n, n), workers=2)[:n - h + 1, :n - w + 1] < .5; j = int(np.argmax(C)); y, x = divmod(j, C.shape[1])
                if C[y, x] and (best is None or (y + h * .5, x) < best[0]): best = ((y + h * .5, x), y, x, m, lo, R)
            if best is None: return None
            _, y, x, m, lo, R = best; occ[y:y + m.shape[0], x:x + m.shape[1]] |= m; O = None; out[i] = (R * s / cell - lo + [x, y]) * cell; continue
        if sizes[i] < last * .5 or last == 0: at = 0; last = sizes[i]
        m, lo = shape_of(T, s, cell); opts = [(m, lo, T)]; R = turn(T, math.pi / 2); opts.append((*shape_of(R, s, cell), R)); done = False
        while at < len(wins) and not done:
            y0, x0 = wins[at]; q = occ[y0:y0 + W, x0:x0 + W]
            for m, lo, R in opts:
                h, w = m.shape
                if h > q.shape[0] or w > q.shape[1]: continue
                bad = np.zeros((q.shape[0] - h + 1, q.shape[1] - w + 1), bool)
                for a, b in np.argwhere(m): bad |= q[a:a + bad.shape[0], b:b + bad.shape[1]]
                if not bad.all(): y, x = divmod(int(np.argmin(bad)), bad.shape[1]); occ[y0 + y:y0 + y + h, x0 + x:x0 + x + w] |= m; out[i] = (R * s / cell - lo + [x0 + x, y0 + y]) * cell; done = True; break
            else: at += 1
        if not done: return None
    return out


def pack(isl, size, start=.88, step=.03):
    """isl: list of (n, 3, 2) uv triangles in metres; returns the packed uv and the covered share of the square"""
    isl = [turn(T.astype(np.float64), best_angle(T)) for T in isl]; A = sum(np.abs((T[:, 1, 0] - T[:, 0, 0]) * (T[:, 2, 1] - T[:, 0, 1]) - (T[:, 1, 1] - T[:, 0, 1]) * (T[:, 2, 0] - T[:, 0, 0])).sum() / 2 for T in isl); c = start if len(isl) < MANY else .78
    while c > .2:
        r = attempt(isl, math.sqrt(c / A), size // 2)
        if r is not None:
            for d in (step * 2 / 3, step / 3) if len(isl) < MANY else ():    # finer tries between the last two steps
                q = attempt(isl, math.sqrt((c + d) / A), size // 2)
                if q is not None: return q, c + d
            return r, c
        c -= step; print('   packing: %d islands do not fit at %.2f' % (len(isl), c + step), flush=True)
    raise RuntimeError('atlas does not fit')

"""Heads: MakeHuman faces shaped to the portraits, their skin, brows, beards and eyes on one small sheet, hair gathered into 쪽, 상투 or a braid.
Everything is made in the bind pose, where the head joint has no turn of its own."""
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
from base import *
from body import proxy
from kit import raster, Rays

SHEET = (1024, 512)                                  # skin sheet: face on the left, hands and eyes on the right
MOVES = ('blink', 'lookDown', 'lookUp', 'raise', 'focus', 'soft', 'jaw', 'round', 'wide', 'press')
U = 'expression/units/asian/'
UNITS = dict(blink={U + 'eye-*-closure': 1.}, lookDown={U + 'eye-*-closure': .55}, lookUp={U + 'eye-*-opened-up': .5}, raise_={U + 'eyebrows-*-up': .6}, focus={U + 'eye-*-slit': .5, U + 'eyebrows-*-down': .35}, soft={U + 'eye-*-slit': .22, U + 'mouth-corner-puller': .25},
             jaw={U + 'mouth-open': .62}, round={U + 'mouth-protusion': .5, U + 'mouth-pursing': .55, U + 'mouth-open': .12}, wide={U + 'mouth-retraction': .5, U + 'mouth-part-later': .4}, press={U + 'mouth-compression': .7})
srgb = lambda c: np.where(np.asarray(c, float) <= .0031308, np.asarray(c, float) * 12.92, 1.055 * np.maximum(np.asarray(c, float), 0) ** (1 / 2.4) - .055)
linear = lambda c: np.where(np.asarray(c, float) <= .04045, np.asarray(c, float) / 12.92, ((np.asarray(c, float) + .055) / 1.055) ** 2.4)
hexed = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
_im = {}


def picture(path, mode='RGB'):
    if path not in _im: _im[path] = np.asarray(Image.open(path).convert(mode), np.float32) / 255
    return _im[path]


def skins(sex, age, child=False):
    """MakeHuman's photographs, mixed by age"""
    f = lambda a: picture(f'{SYS}/skins/{a}_asian_{sex}/' + {('young', 'female'): 'young_lightskinned_female_diffuse3.png', ('middleage', 'female'): 'middleage_lightskinned_female_diffuse2.png', ('old', 'female'): 'old_lightskinned_female_diffuse2.png', ('young', 'male'): 'young_lightskinned_male_diffuse3.png', ('middleage', 'male'): 'middleage_lightskinned_male_diffuse2.png', ('old', 'male'): 'old_lightskinned_male_diffuse2.png'}[a, sex])
    if child: return f('young')
    k = np.interp(age, [0, .12, .40, .62, 1], [0, 0, 1, 2, 2]); a = ['young', 'middleage', 'old']; i = min(int(k), 1); t = k - i
    x, y = f(a[i]), f(a[i + 1]); m = lambda q: q[400:1500, 1500:1900].reshape(-1, 3).mean(0); return x * (1 - t) + y * (m(x) / m(y)) * t


def sample(im, uv):
    h, w = im.shape[:2]; x = np.clip(uv[..., 0] * w - .5, 0, w - 1); y = np.clip(uv[..., 1] * h - .5, 0, h - 1); return np.stack([map_coordinates(im[..., c], [y, x], order=1, mode='nearest') for c in range(im.shape[2])], -1) if im.ndim == 3 else map_coordinates(im, [y, x], order=1, mode='nearest')


LINE = dict(male=[(0, .057), (12, .060), (28, .063), (40, .056), (50, .037), (60, .013), (70, -.006), (80, -.002), (90, .010), (106, .008), (120, -.014), (140, -.058), (180, -.066)], female=[(0, .049), (20, .046), (36, .038), (50, .022), (62, .003), (72, -.008), (81, -.002), (92, .010), (106, .006), (120, -.018), (140, -.060), (180, -.068)])


def hairline(h, P, sex, lift=0., soft=.004):
    """1 where hair grows: above a line drawn round the head, given by its height over the eyes against the bearing from straight ahead"""
    q = np.asarray(LINE[sex]); az = np.degrees(np.arctan2(np.abs(P[..., 0]), P[..., 2] - h.c[2])); y = np.interp(az, q[:, 0], gaussian_filter1d(np.interp(np.arange(181), q[:, 0], q[:, 1]), 4)[q[:, 0].astype(int)]) + lift * np.interp(az, [0, 45, 70], [1, 1, 0]); return np.clip(((P[..., 1] - h.eye[1]) / h.k - y) / soft + .5, 0, 1)


class Head:
    """measures of one head in the bind pose"""
    def __init__(self, body):
        self.b = body; v = self.v = body.v; rig = body.rig; h = rig.idx['head']; q = v[:BODY_N]; self.on = body.W[:BODY_N, h]; self.mh = body.v0; X = body.X['head']; self.scale = float(np.cbrt(np.linalg.det(X[:3, :3])))
        eyes = [np.unique([i[0] for f in groups()[f'helper-{s}-eye'] for i in f]) for s in 'lr']; self.eye = v[eyes[0]].mean(0); self.top = q[:, 1].max(); self.k = (self.top - self.eye[1]) / .112; f = q[self.on > .9]; self.c = np.array([0, self.eye[1] + .022 * self.k, (f[:, 2].max() - .02 + f[:, 2].min()) / 2 - .004])
        self.vi, self.uv, self.tri = corners(body.quads, uvs()); ear = np.zeros(BODY_N, bool); [ear.__setitem__(i[(i < BODY_N)][np.linalg.norm(d, axis=1)[i < BODY_N] > .02], True) for i, d in (target(f'ears/{q}-ear-scale-incr') for q in 'lr')]; self.ear = ear; self.skull = Rays(v[:BODY_N], body.tri[(self.on[body.tri] > .55).all(1) & ~ear[body.tri].any(1)])

    def moves(self):
        """displacement of every body vertex per face move, in the bind pose"""
        s = .1 * self.scale * (self.b.v0[:BODY_N, 1].max() / 1.) ; out = {}; n = len(self.v); unit_ = self.b.unit
        for k, d in UNITS.items():
            D = np.zeros((n, 3))
            for name, w in d.items():
                for sd in (('left', 'right') if '*' in name else ('',)): i, x = target(name.replace('*', sd)); D[i] += x * w
            out[k.strip('_')] = D * unit_ * self.scale
        return out


# ---------------------------------------------------------------- hair
def directions(axis, up):
    """frame whose pole is `axis`; `up` lies at angle 0"""
    z = unit(np.asarray(axis, float)); x = unit(np.asarray(up, float) - z * (z @ np.asarray(up, float))); return x, np.cross(z, x), z


def cap(h, pole, up=(0, 1, 0), n=44, rows=9, thick=(.0055, .014), back=None, part=0., low=0., puff=.004, line=0., sex='male', centre=None):
    """hair drawn tight from the hairline to one place, as a grid: columns run round the pole, rows from the hairline to the pole.
    thick: over the skin at the hairline and near the gathering; part: depth of the parting"""
    x, y, z = directions(pole, up); C = h.c if centre is None else np.array([h.c[0], h.eye[1] + centre * h.k, h.c[2]]); phi = np.arange(n * 4) * 2 * np.pi / n / 4; th = np.linspace(.02, 2.9, 180); D = np.sin(th)[None, :, None] * (np.cos(phi)[:, None, None] * x + np.sin(phi)[:, None, None] * y) + np.cos(th)[None, :, None] * z
    o = np.broadcast_to(C, D.shape).reshape(-1, 3); t, hit = h.skull.cast(o + D.reshape(-1, 3) * .25, -D.reshape(-1, 3), 0, .25); r = np.where(hit >= 0, .25 - t, 0).reshape(D.shape[:2]); tri = h.b.tri[(h.on[h.b.tri] > .55).all(1)]
    # is there hair at the point the ray meets?
    w = gaussian_filter((r > 0).astype(float), 3, mode=('wrap', 'nearest')); r = np.where(r > 0, r, gaussian_filter(r, 3, mode=('wrap', 'nearest')) / np.maximum(w, 1e-3)); P = C + D * r[..., None]; s = hairline(h, P, sex, line)
    end = np.array([np.argmax(np.r_[s[i, 8:] < .5, True]) + 8 for i in range(len(phi))]); end = np.minimum(end, len(th) - 1); lim = th[end]; from scipy.ndimage import median_filter; lim = median_filter(lim, 9, mode='wrap'); lim = gaussian_filter1d(lim, 1.6, mode='wrap')
    lim = lim[::4]; phi = phi[::4]; out = []; T = 1 - .90 * np.linspace(0, 1, rows) ** 1.25
    grid = np.zeros((rows, n, 3)); R = np.zeros((rows, n))
    from scipy.interpolate import RegularGridInterpolator; F = RegularGridInterpolator((np.r_[np.arange(n * 4) * 2 * np.pi / n / 4, 2 * np.pi], th), np.r_[r, r[:1]], bounds_error=False, fill_value=None)
    for a, t_ in enumerate(T):
        tt = lim * t_; rr = gaussian_filter1d(F(np.c_[phi, tt]), .8, mode='wrap'); e = 1 - t_; g = thick[0] + (thick[1] - thick[0]) * min(1, e / .35) + puff * np.sin(np.pi * min(1, e / .8)); g = np.full(n, g)
        if a == 0: g[:] = -.0006
        if part: g -= part * np.exp(-(((phi + np.pi) % (2 * np.pi) - np.pi) / .10) ** 2) * (t_ > .35)
        d = np.sin(tt)[:, None] * (np.cos(phi)[:, None] * x + np.sin(phi)[:, None] * y) + np.cos(tt)[:, None] * z; q = C + d * (rr + g * h.k)[:, None]
        if a:
            for _ in range(3): dd, nn = _gap(h, q); q = q + nn * np.maximum(g * h.k * .92 - dd, 0)[:, None]
        grid[a] = q
    # length along the strands for the texture
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(grid, axis=0), axis=2).mean(1))]; P, uv, tri = tube(grid, np.linspace(0, 6, n + 1), L / .16); q = np.cumsum(np.r_[np.zeros((1, n)), np.linalg.norm(np.diff(grid, axis=0), axis=2)], 0); q = np.c_[q, q[:, :1]] / .30; uv = np.array(uv); uv[:q.size, 1] = q.ravel(); 
    # every strand measured by itself: the frayed line is as narrow over the brow as at the temples
    return dict(P=P, uv=uv, tri=tri, grid=grid, phi=phi, end=grid[-1], pole=C + z * (np.linalg.norm(grid[-1].mean(0) - C)), axis=z, lim=(phi, lim, x, y, z))


def _gap(h, q):
    if not hasattr(h, '_skin'): t = h.b.tri; n = vertex_normals(h.v[:BODY_N], t[(t < BODY_N).all(1)]); k = np.nonzero((h.on > .3) & ~h.ear)[0]; h._skin = h.v[k], n[k], cKDTree(h.v[k])
    v, n, t = h._skin; _, i = t.query(q); return ((q - v[i]) * n[i]).sum(1), n[i]


def tube(G, us, vs, closed=True, flip=False):
    """grid rows x columns x 3 -> vertices, uv, triangles; the first column is repeated for the seam of the map"""
    r, n = G.shape[:2]; G = np.concatenate([G, G[:, :1]], 1) if closed else G; m = G.shape[1]; I = np.arange(r * m).reshape(r, m); a, b, c, d = I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]; T = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]); vs = np.asarray(vs, float); uv = np.stack(np.broadcast_arrays(np.asarray(us, float)[None, :], vs[:, None] if vs.ndim == 1 else vs), -1).reshape(-1, 2); return G.reshape(-1, 3), uv, T[:, ::-1] if flip else T


def outward(P, tri, c):
    """triangles turned so that they face away from c"""
    a, b, d = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; n = np.cross(b - a, d - a); return tri if ((n * ((a + b + d) / 3 - c)).sum() > 0) else tri[:, ::-1]


def sweep(line, rad, n=10, flat=1., up=(0, 0, 1), twist=0., us=1., vs=None):
    """a rope along a line; rad per point, flat: thickness against width"""
    line = np.asarray(line, float); rad = np.broadcast_to(np.asarray(rad, float), len(line)); t = unit(np.gradient(line, axis=0)); u = np.zeros_like(t); q = np.asarray(up, float)
    for i in range(len(t)): q = unit(q - t[i] * (q @ t[i])); u[i] = q
    w = np.cross(t, u); a = np.arange(n) * 2 * np.pi / n; tw = np.linspace(0, twist, len(line)); G = np.stack([line + (np.cos(b + tw)[:, None] * w + np.sin(b + tw)[:, None] * u * flat) * rad[:, None] for b in a], 1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; P, uv, T = tube(G, np.linspace(0, us, n + 1), s / .16 if vs is None else vs)
    return P, uv, outward(P, T, 0) if False else (T if side_ok(P, T, line) else T[:, ::-1])


def side_ok(P, T, line):
    a, b, d = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; n = np.cross(b - a, d - a); c = (a + b + d) / 3; _, i = cKDTree(line).query(c); return (n * (c - line[i])).sum() > 0


def knot(h, at, axis, size=(.034, .026, .024), turns=2.3, seed=0):
    """쪽: a coil of hair, tucked in at the nape.  size: half width, half height, depth"""
    z = unit(np.asarray(axis, float)); x = np.array([1., 0, 0]); y = np.cross(z, x); rows, n = 9, 18; G = np.zeros((rows, n, 3))
    for i, t in enumerate(np.linspace(0, 1, rows)):
        a = np.arange(n) * 2 * np.pi / n; e = np.sin(np.pi * (.10 + .86 * t)) ** .62; w = 1 + .07 * np.sin(3 * a + t * 5 + seed); G[i] = at + (np.cos(a)[:, None] * x * size[0] + np.sin(a)[:, None] * y * size[1]) * (e * w)[:, None] * h.k + z * (t * 1.25 - .28) * size[2] * h.k * 1.55
    uv = np.stack(np.meshgrid(np.linspace(0, 3, n + 1), np.linspace(0, .5, rows)), -1); uv[..., 1] += uv[..., 0] * .22; P, _, T = tube(G, np.zeros(n + 1), np.zeros(rows)); return dict(P=P, uv=uv.reshape(-1, 2), tri=outward(P, T, at))


def topknot(h, at, tall=.058, r=.017, lean=(0, 0, -.12)):
    """상투: wound at the foot, a loop of hair above"""
    ax = unit(np.array([0, 1., 0]) + lean); t = np.linspace(0, 1, 9); line = at + np.outer(t * tall * h.k - .008, ax); rad = np.interp(t, [0, .10, .22, .30, .62, .86, 1], [1.5, 1.25, .86, .92, 1.22, 1.0, .28]) * r * h.k; P, uv, T = sweep(line, rad, 12, up=(0, 0, 1), twist=1.1, us=2, vs=t * .5); return dict(P=P, uv=uv, tri=T, tie=(line[2], ax, rad[2]))


def beard(h, long=.05, w=.019, fore=.012, top=.030):
    """수염 below the chin, fraying at the tip"""
    k = h.k; y = h.eye[1] + (h.mouth[1] - top) * k; q = h.v[:BODY_N][h.on > .5]; f = lambda yy: q[(np.abs(q[:, 1] - yy) < .004) & (np.abs(q[:, 0]) < .006)][:, 2].max(); z = f(y); t = np.linspace(1, 0, 8); n = 14; a = np.arange(n) * 2 * np.pi / n; G = np.zeros((8, n, 3)); e = lambda u: np.interp(u, [0, .15, .45, .8, 1], [.96, 1.08, .92, .50, .06])
    for i, u in enumerate(t): r = w * k * e(u); G[i] = np.stack([np.cos(a) * r, y - u * (long + .012) * k + .010 * k - .10 * r * np.cos(2 * a), z - .013 * k + fore * k * u ** 1.6 + np.sin(a) * r * .62], 1)
    P, uv, T = tube(G, np.linspace(0, 2, n + 1), np.linspace(0, .42, 8)); return dict(P=P, uv=uv, tri=outward(P, T, G.reshape(-1, 3).mean(0)))


def strand_sheet(size=(256, 512), seed=3):
    """combed hair: along v, neutral grey; alpha frays at the hairline (v = 0)"""
    w, h = size; rng = np.random.default_rng(seed); a = rng.normal(size=(h, w)); f = lambda sx, sy: (lambda q: (q - q.mean()) / q.std())(gaussian_filter(a, (sy, sx), mode='wrap')); l = f(.6, 60) * .5 + f(1.8, 90) * .35 + f(5., 120) * .3; tone = np.clip(.72 + .11 * l, .35, 1.); al = np.where(np.arange(h)[:, None] < h * .06, np.clip((np.arange(h)[:, None] / h - .002 - .022 * np.clip(.5 + .45 * f(.7, 30)[5][None, :], 0, 1)) / .010 + .5, 0, 1), 1.); return tone, al


# ---------------------------------------------------------------- skin sheet
BOX = dict(face=(0, 0, 768, 512), hand=(770, 2, 252, 216), neck=(770, 222, 252, 76), fore=(770, 302, 252, 78), eye=(770, 384, 126, 126), mouth=(900, 384, 60, 60))
CROP = dict(hair=(.700, .176, .995, .866), bald=(.636, .175, .995, .865))


class Skin:
    """the visible skin of one person: which corners belong where on the sheet"""
    def __init__(self, h, bald=False):
        self.h = h; b = h.b; vi, uv, tri = h.vi, h.uv, h.tri; W = b.W[vi]; ix = b.rig.idx; c = uv[tri].mean(1); w = lambda *n: W[tri][:, :, [ix[a + s] for a in n if a + 'L' in ix for s in 'LR']].sum(2).mean(1); self.crop = CROP['bald' if bald else 'hair']; x0, y0, x1, y1 = self.crop
        self.kind = np.full(len(tri), 'none', object); inner = (c[:, 0] < .17) & (c[:, 1] > .34) & (c[:, 1] < .47) | (c[:, 0] > .74) & (c[:, 1] > .868); head = W[tri][:, :, ix['head']].mean(1); inner &= head > .02     # a hand shares the corner of the face in the source map
        face = (c[:, 0] > .63) & (c[:, 1] > .17) & (c[:, 1] < .87) & ~inner & (head > .02); self.kind[face & (uv[tri][:, :, 0].min(1) > x0) & (uv[tri][:, :, 1].min(1) > y0) & (uv[tri][:, :, 1].max(1) < y1)] = 'face'; self.kind[~face & ~inner & (head > .02)] = 'neck'; body = ~face & ~inner & (head <= .02); pv = b.v[vi][tri].mean(1); self.kind[body & (np.abs(pv[:, 0]) < .13) & (pv[:, 1] > b.rig.rest[ix['armL']][1] - .10)] = 'neck'; self.kind[inner & (head > .5)] = 'mouth'
        self.kind[body & (w('hand', 'curl') > .5)] = 'hand'; self.kind[body & (w('fore') >= .45) & (w('hand', 'curl') <= .5)] = 'fore'; self.boxes = {}

    def lay(self, keep):
        """triangles (bool) -> source vertex, sheet uv, triangles"""
        V, UV, T, K = [], [], [], []; o = 0; h = self.h; left = h.b.v[h.vi][:, 0] > 0
        for k in ('face', 'hand', 'neck', 'fore', 'mouth'):
            t = h.tri[keep & (self.kind == k)]
            if not len(t): continue
            u = np.unique(t); q = h.uv[u].copy()
            if k in ('hand', 'fore'):                    # both sides share the left one's place
                m = self.mirror(k); q[~left[u]] = m(q[~left[u]])
            if k == 'face': bx = self.crop
            else: bx = self.boxes.setdefault(k, (*q.min(0), *q.max(0)))
            X, Y, w, h_ = BOX[k]; a = (q - bx[:2]) / (np.array(bx[2:]) - bx[:2]); a = np.clip(a, 0, 1)
            if k in ('face',): a = np.stack([a[:, 1], a[:, 0]], 1)
            m = np.zeros(len(h.vi), int); m[u] = np.arange(len(u)) + o; V.append(h.vi[u]); UV.append((np.array([X + 1.5, Y + 1.5]) + a * [w - 3, h_ - 3]) / SHEET); T.append(m[t]); K += [k] * len(u); o += len(u)
        return np.concatenate(V), np.concatenate(UV), np.concatenate(T), np.array(K)

    def mirror(self, k):
        """right hand's place on the photograph -> the left one's"""
        h = self.h; b = h.b; t = h.tri[self.kind == k]; u = np.unique(t); p = b.v0[h.vi[u]]; q = h.uv[u]; L, R = p[:, 0] > 0, p[:, 0] < 0; d, i = cKDTree(p[L]).query(p[R] * [-1, 1, 1]); A = np.c_[q[R], np.ones(R.sum())]; s = d < .002; M, *_ = np.linalg.lstsq(A[s], q[L][i[s]], rcond=None); return lambda x: np.c_[x, np.ones(len(x))] @ M

    def photo(self, im):
        """the sheet filled from the photograph"""
        W, H = SHEET; out = np.zeros((H, W, 3), np.float32) + im[1000:1050, 1700:1750].mean((0, 1))
        for k, (X, Y, w, h) in BOX.items():
            if k == 'face': bx = self.crop
            elif k in self.boxes: bx = self.boxes[k]
            else: continue
            j, i = np.mgrid[0:h, 0:w]; a = np.stack([(i - 1) / (w - 3), (j - 1) / (h - 3)], -1); a = a[..., ::-1] if k == 'face' else a; q = sample(im, np.array(bx[:2]) + a * (np.array(bx[2:]) - bx[:2])); q = q if k == 'face' else srgb(linear(q) * (linear(im[1000:1050, 1700:1750]).mean((0, 1)) / np.median(linear(q).reshape(-1, 3), 0))); out[Y:Y + h, X:X + w] = q
        return out


def bake_place(uv, tri, P):
    """position per texel of the sheet (nan outside)"""
    W, H = SHEET; i, b = raster(uv[tri] * [W, H], W, H); out = np.full((H, W, 3), np.nan); m = i >= 0; out[m] = np.einsum('kj,kja->ka', b[m], P[tri[i[m]]]); return out, m


def spill(im, m, n=6):
    """carry colours over the edge of the charts"""
    from scipy.ndimage import distance_transform_edt
    d, (j, i) = distance_transform_edt(~m, return_indices=True); o = im.copy(); k = (~m) & (d < n); o[k] = im[j[k], i[k]]; return o


def brow_alpha(h, P, m, which, lift=0.):
    """MakeHuman's brow cards read onto the skin"""
    d = f'{SYS}/eyebrows/eyebrow{which:03d}/eyebrow{which:03d}'; v, vt, q = proxy(h.mh, d + '.mhclo'); X = h.b.X['head']; v = v @ X[:3, :3].T + X[:3, 3]; v[:, 1] += lift; vi, uv, t = corners(q, vt); v = v[vi]; im = picture(d + '.png', 'RGBA')[..., 3]; a = np.zeros(m.shape, np.float32); j, i = np.nonzero(m & (np.abs(P[..., 1] - h.eye[1] - .02) < .04) & (P[..., 2] > h.c[2])); o = P[j, i]; ry = Rays(v, t)
    tt, hit = ry.cast(o + [0, 0, .03], np.broadcast_to([0, 0, -1.], o.shape).copy(), 0, .06); k = hit >= 0; q_ = (o + [0, 0, .03])[k] - np.outer(tt[k], [0, 0, 1.]); A = v[t[hit[k]]]; e1, e2, w = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0], q_ - A[:, 0]; d11, d12, d22 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1); w1, w2 = (w * e1).sum(1), (w * e2).sum(1); D = d11 * d22 - d12 ** 2; s, r = (d22 * w1 - d12 * w2) / D, (d11 * w2 - d12 * w1) / D; T = uv[t[hit[k]]]; g = T[:, 0] * (1 - s - r)[:, None] + T[:, 1] * s[:, None] + T[:, 2] * r[:, None]; a[j[k], i[k]] = sample(im, g); return 1 - (1 - np.clip(gaussian_filter(a, .7), 0, 1)) ** 2.2


def paint(skin, vi, uv, tri, K, sex, age, tone, hair, grey=0., brow=1, browlift=0., browink=.9, stubble=0., goatee=0., moustache=0., chinbeard=0., flush=.25, spots=0., bald=False, lips=.35, seed=1, child=False, lid=.85, contrast=1.45, line=0.):
    """the sheet of one face.  tone: linear colour of the skin at rest, hair: linear"""
    tone, hair = np.asarray(tone, float), np.asarray(hair, float)
    h = skin.h; k = h.k; P, m = bake_place(uv, tri, h.v[vi]); im = skin.photo(skins(sex, age, child)); L = linear(im); base = np.median(L[330:440, 250:520].reshape(-1, 3), 0); rel = L / base; g = rel.mean(-1, keepdims=True); rel = (g + (rel - g) * .75) ; rel = np.where(rel < 1, rel ** contrast, rel ** .8); rng = np.random.default_rng(seed); H, W = m.shape; noise = lambda s: (lambda q: q / q.std())(gaussian_filter(rng.normal(size=(H, W)), s))
    rel[:, 768:] = np.clip(rel[:, 768:].mean(-1, keepdims=True) / np.maximum(gaussian_filter(rel[:, 768:].mean(-1), 14)[..., None], .02), .6, 1.15) ** .8
    out = rel * tone; X, Y, Z = (P[..., 0] / k, (P[..., 1] - h.eye[1]) / k, P[..., 2] / k); X, Y, Z = (np.nan_to_num(q, nan=9) for q in (X, Y, Z)); ax = np.abs(X); face = np.zeros((H, W), bool); face[:, :768] = m[:, :768]; ahead = face & (Z > h.c[2] / k + .01); blob = lambda x, y, sx, sy: np.exp(-((ax - x) / sx) ** 2 - ((Y - y) / sy) ** 2) * ahead
    mix = lambda a, col: out * (1 - a[..., None]) + np.asarray(col) * a[..., None]; lum = out.mean(-1, keepdims=True)
    # scalp in the colour of the hair, thinning out at the line
    s = np.where(m, hairline(h, np.nan_to_num(P), sex, line, .006), 0); s[:, 768:] = 0; hc = np.asarray(hair) * (1 - grey) + np.array([.16, .147, .135]) * grey; out = mix(np.clip(s * (.55 if bald else 1.), 0, .45 if bald else .97) * face, hc * (2.2 if bald else .6) + tone * (.35 if bald else .02))
    # lips less red than the studio's, cheeks and nose flushed by weather
    mouth = h.mouth; lip = np.exp(-(X / .026) ** 4 - ((Y - mouth[1]) / .0085) ** 4) * face; redness = np.clip((out[..., 0] / np.maximum(out[..., 1], 1e-4)) / (tone[0] / tone[1]) - 1.04, 0, 1); a = lip * np.clip(redness * 4, 0, 1); out = out * (1 - a[..., None]) + a[..., None] * (out.mean(-1, keepdims=True) / np.mean(tone) * np.asarray(tone) * (np.array([1, .72, .66]) * lips + np.array([.92, .86, .84]) * (1 - lips)))
    fl = blob(.040, -.034, .020, .017) + .7 * blob(0, -.030, .011, .014) + .4 * blob(0, .050, .05, .018); out = out * (1 + flush * fl[..., None] * np.array([.10, -.16, -.20]))
    if spots: q = np.clip(noise(3.2) - 2.1, 0, 1) * face * np.clip(blob(.045, -.01, .035, .06) + blob(0, .06, .06, .03), 0, 1); out = out * (1 - spots * q[..., None] * np.array([.30, .42, .50]))
    out = out * (1 + .035 * noise(9)[..., None] + .02 * noise(1.2)[..., None])
    # beard: shadow under the skin and hairs over it
    hairs = np.clip(.80 + .15 * noise((3.5, .6)), 0, 1); my = mouth[1]; edge = lambda q, w=.0035: np.clip(q / w + .5, 0, 1) * ahead; wob = .0012 * noise(5); d = Y - my + wob
    up = edge(d - .0062) * edge(.0185 - .22 * ax - d) * edge(.027 - ax) * (.55 + .45 * np.clip(ax / .006, 0, 1)); drop = edge(.0050 - np.abs(ax - .0275 - .10 * np.clip(-d, 0, 1))) * edge(.010 - d, .006) * edge(d + .034, .008); ch = edge(.0175 + .10 * (-d - .02) - ax, .005) * edge(-d - .0205) * edge(d + .052, .008); soul = edge(.0055 - ax, .004) * edge(-d - .0135) * edge(d + .022); jaw = np.clip(blob(.0, my - .034, .040, .018) + blob(.052, my - .012, .020, .030) + blob(.030, my - .036, .026, .017) + blob(.064, my + .012, .010, .026), 0, 1) * np.clip((Z - h.c[2] / k - .012) / .022, 0, 1) * (1 - lip) * edge(-d - .006 + .55 * np.clip(ax - .028, 0, 1), .010)
    ink = hc * 1.1 + .004; out = mix(np.clip(stubble * np.maximum(jaw, up) * (.30 + .45 * hairs), 0, .75), ink + tone * .22); out = mix(np.clip(moustache * up * (.45 + .72 * hairs), 0, .96), ink); out = mix(np.clip(goatee * np.maximum(np.maximum(ch, soul), .75 * drop) * (.45 + .72 * hairs), 0, .96), ink); out = mix(np.clip(chinbeard * np.maximum(np.maximum(ch, soul), np.maximum(drop, .72 * jaw)) * (.45 + .72 * hairs), 0, .96), ink)
    if brow: out = mix(np.clip(brow_alpha(h, P, m, brow, browlift * k) * browink * 1.15, 0, .97), hc * (1 - .35 * grey) + .003)
    # rims of the lids, the dark between the lips
    e = h.lidline(vi, uv, tri, K); out = out * (1 - lid * e[..., None] * np.array([.80, .86, .90])) ; X_, Y_, w, h_ = BOX['mouth']; out[Y_:Y_ + h_, X_:X_ + w] = np.asarray(tone) * [.16, .05, .045]
    out = spill(np.clip(out, .002, .95), m | (np.indices((H, W))[1] >= 768)); 
    X_, Y_, w, h_ = BOX['eye']; ey = picture(f'{SYS}/eyes/materials/brown_eye.png'); q = np.asarray(Image.fromarray((ey * 255).astype(np.uint8)).resize((w, h_), Image.LANCZOS), float) / 255; out[Y_:Y_ + h_, X_:X_ + w] = linear(q @ (np.eye(3) * .35 + .65 / 3 * np.ones((3, 3)))) * [.80, .73, .66] + .012
    return Image.fromarray((np.clip(srgb(out), 0, 1) * 255 + .5).astype(np.uint8))


def _lidline(h, vi, uv, tri, K):
    """how close a place of the sheet lies to the rim of an eye"""
    W, H = SHEET; e = h.b.v[np.unique([i[0] for f in groups()['helper-l-eyelashes-1'] + groups()['helper-r-eyelashes-1'] + groups()['helper-l-eyelashes-2'] + groups()['helper-r-eyelashes-2'] for i in f])]; P, m = bake_place(uv, tri, h.v[vi]); d = np.full(m.shape, 9.); q = m.copy(); q[:, 768:] = False; q &= np.abs(np.nan_to_num(P[..., 1], nan=9) - h.eye[1]) < .02; root = e[h.skull_dist(e) < .0016 * h.k] if hasattr(h, 'skull_dist') else e; d[q] = cKDTree(root).query(P[q])[0]; up = np.where(np.nan_to_num(P[..., 1]) > h.eye[1], 1., .45); return np.exp(-(d / (.0016 * h.k)) ** 2) * up


Head.lidline = _lidline
Head.skull_dist = lambda h, p: cKDTree(h.v[:BODY_N][h.on > .9]).query(p)[0]
Head.mouth = property(lambda h: np.array([0, (h.v[_lips(h)][:, 1].mean() - h.eye[1]) / h.k, 0]))


def _lips(h):
    """vertices along the line between the lips"""
    i, d = target(U + 'mouth-parling'); k = (np.abs(h.b.v0[i][:, 0]) < .012) & (i < BODY_N); i, n = i[k], np.linalg.norm(d[k], axis=1); return i[n > .5 * n.max()]


def eyes(h):
    """both balls: positions, uv on the sheet, triangles"""
    X = h.b.X['head']; v, vt, q = proxy(h.mh, f'{SYS}/eyes/low-poly/low-poly.mhclo'); v = v @ X[:3, :3].T + X[:3, 3]; vi, uv, t = corners(q, vt); v = v[vi]; X_, Y_, w, h_ = BOX['eye']; keep = v[t][:, :, 2].mean(1) > np.array([v[v[:, 0] * s > 0][:, 2].mean() for s in np.sign(v[t][:, :, 0].mean(1))]) - .002; t = t[keep]; u = np.unique(t); m = np.zeros(len(v), int); m[u] = np.arange(len(u)); return v[u], (np.array([X_, Y_]) + uv[u] * [w, h_]) / SHEET, m[t]

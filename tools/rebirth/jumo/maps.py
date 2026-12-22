"""Bakes the cloth atlas (2k): folds of the simulated meshes, weave, seams, stitches, dye, dirt and AO."""
import os, sys
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *

MAPS = os.path.join(WORK, 'maps'); os.makedirs(MAPS, exist_ok=True)


def noise(shape, sig, rng):
    n = gaussian_filter(rng.standard_normal(shape), sig, mode='wrap'); return n / n.std()


def fbm(shape, s0, rng, octaves=4, gain=.55, aspect=(1, 1)):
    t, a = 0, 1.
    for i in range(octaves):
        k = s0 / 2 ** i
        if k < .5: break
        t = t + a * coarse(shape, (k * aspect[0], k * aspect[1]), rng); a *= gain
    return t / np.std(t)


def coarse(shape, sig, rng):
    """gaussian noise of any size, computed on a coarse grid"""
    f = [max(1, int(s // 3)) for s in sig]; m = [int(np.ceil(n / k)) + 4 for n, k in zip(shape, f)]; n = gaussian_filter(rng.standard_normal(m), [s / k for s, k in zip(sig, f)], mode='wrap')
    y = np.arange(shape[0]) / f[0] + 1; x = np.arange(shape[1]) / f[1] + 1; o = map_coordinates(n, np.meshgrid(y, x, indexing='ij'), order=1); return o / o.std()


def ridged(shape, s0, rng, aspect=(1, 1), octaves=3):
    t, a = 0, 1.
    for i in range(octaves): k = s0 / 1.9 ** i; t = t + a * (1 - np.minimum(np.abs(coarse(shape, (k * aspect[0], k * aspect[1]), rng)), 2.)); a *= .5
    return (t - t.mean()) / t.std()


def interp(q, uv, tri, F, box):
    """rasterise F (per vertex) over the uv triangles into the box"""
    x0, y0, x1, y1 = box; i, b = raster((uv[tri] - [x0, y0]), x1 - x0, y1 - y0); ok = i >= 0; o = np.zeros(i.shape + (F.shape[1],)); t = tri[i[ok]]
    o[ok] = np.einsum('tk,tkf->tf', b[ok], F[t]); return o, ok, i


SLOPE = .72                             # steepest slope of the normal map: folds level off softly instead of being cut


def tangent_encode(n_obj, N, e1, e2, d1, d2):
    """object normals -> tangent space of the derivative based frame used at run time (green up)"""
    q1 = np.cross(e2, N); q0 = np.cross(N, e1); T = q1 * d1[:, :1] + q0 * d2[:, :1]; B = q1 * d1[:, 1:] + q0 * d2[:, 1:]
    s = 1 / np.sqrt(np.maximum((T * T).sum(1), (B * B).sum(1)) + 1e-30)[:, None]; M = np.stack([T * s, B * s, N], 2)
    det = np.linalg.det(M); bad = np.abs(det) < 1e-3; M[bad] = np.eye(3); m = np.linalg.solve(M, n_obj[:, :, None])[:, :, 0]; m[bad] = [0, 0, 1]; m[:, 1] *= -1; xy = m[:, :2] / np.maximum(m[:, 2:], .05); r_ = np.linalg.norm(xy, axis=1, keepdims=True) + 1e-9; m = np.c_[xy / r_ * SLOPE * np.tanh(r_ / SLOPE), np.ones(len(m))]
    return m / np.linalg.norm(m, axis=1, keepdims=True)


class Atlas:
    def __init__(self, n=A):
        self.n = n; self.col = np.zeros((n, n, 3)); self.nrm = np.zeros((n, n, 3)); self.nrm[..., 2] = 1; self.rgh = np.ones((n, n)); self.ao = np.ones((n, n)); self.h = np.zeros((n, n)); self.mask = np.zeros((n, n), bool)

    def bake(self, q, rays, dist=.22, step=2, nrays=72, calm=None):
        lo = np.floor(q.uv.min(0)).astype(int) - 2; hi = np.ceil(q.uv.max(0)).astype(int) + 3; lo = np.maximum(lo, 0); hi = np.minimum(hi, self.n); box = tuple(int(v) for v in (*lo, *hi)); sl = np.s_[lo[1]:hi[1], lo[0]:hi[0]]
        tri = q.tri[:getattr(q, 'front', None)]; LN, ok, ti = interp(q, q.uv, tri, getattr(q, 'N', None) if hasattr(q, 'N') else welded_normals(q.P, tri), box); H, okh, _ = interp(q, q.Huv, q.Ht, np.concatenate([q.HP, q.HN], 1), box)
        fresh = ok & ~self.mask[sl]
        t = tri[ti[fresh]]; N = LN[fresh]; N /= np.linalg.norm(N, axis=1, keepdims=True); hn = np.where(okh[fresh][:, None], H[fresh][:, 3:], N); hn /= np.linalg.norm(hn, axis=1, keepdims=True) + 1e-9
        boost = dict(jacket=1.4, chima=1.15, apron=1.3, chima2=1.1).get(q.kind, 1.); hn = N + (hn - N) * boost; hn /= np.linalg.norm(hn, axis=1, keepdims=True) + 1e-9; hn = np.where((hn * N).sum(1, keepdims=True) < 0, N, hn); self.nrm[sl][fresh] = tangent_encode(hn, N, q.P[t[:, 1]] - q.P[t[:, 0]], q.P[t[:, 2]] - q.P[t[:, 0]], q.uv[t[:, 1]] - q.uv[t[:, 0]], q.uv[t[:, 2]] - q.uv[t[:, 0]])
        # occlusion on a coarser grid, seen from outside
        P, _, _ = interp(q, q.uv, tri, q.P, box); s = np.zeros_like(ok); s[::step, ::step] = True; k = fresh & s; o = np.ones(ok.shape)
        n3 = LN[k] / np.linalg.norm(LN[k], axis=1, keepdims=True); v = np.maximum.reduce([rays.ao(P[k] + n3 * .0008, n3, nrays, .0015, dist), .8 * rays.ao(P[k] - n3 * .0008, -n3, nrays // 2, .0015, dist), np.full(k.sum(), .16)]).clip(0, 1); v = v if calm is None else .12 * v + .88 * np.maximum(calm.ao(P[k] + n3 * .0008, n3, nrays, .0015, dist).clip(0, 1), .2); wgt = gaussian_filter(k * 1., step * .9); num = np.zeros(ok.shape); num[k] = v; o = np.where(wgt > 1e-4, gaussian_filter(num, step * .9) / np.maximum(wgt, 1e-4), 1)
        self.ao[sl][fresh] = o[fresh]; self.mask[sl] |= ok; q.box = box; q.area = ok; return box

    def detail(self, box, h_mm, sc, m, k=1.):
        """add a height field (millimetres) to the baked normals; sc = texels per metre"""
        x0, y0, x1, y1 = box; sl = np.s_[y0:y1, x0:x1]; gy, gx = np.gradient(h_mm * 1e-3 * sc * k); n = self.nrm[sl]; a = np.stack([n[..., 0] - gx * n[..., 2], n[..., 1] + gy * n[..., 2], n[..., 2]], -1)
        a /= np.linalg.norm(a, axis=-1, keepdims=True); self.nrm[sl] = np.where(m[..., None], a, n); self.h[sl] = np.where(m, h_mm, self.h[sl])

    def finish(self):
        i = distance_transform_edt(~self.mask, return_distances=False, return_indices=True); f = lambda a: a[i[0], i[1]]
        self.col, self.nrm, self.rgh, self.ao = map(f, (self.col, self.nrm, self.rgh, self.ao))

    def images(self, size=None):
        u8 = lambda x: np.clip(x, 0, 255).round().astype(np.uint8); orm = np.stack([self.ao, self.rgh, 0 * self.ao], -1)
        r = dict(color=Image.fromarray(u8(self.col)), normal=Image.fromarray(u8(self.nrm * 127.5 + 127.5)), orm=Image.fromarray(u8(orm * 255)))
        return {k: v if size is None else v.resize((size, size), Image.LANCZOS) for k, v in r.items()}


# ---- cloth recipes -----------------------------------------------------------------------------------------------------------------

THREAD = .0040          # thread pitch of all cloth, metres: coarse homespun, just wide enough for the texels


def weave(shape, rng, sc, slub=1.):
    """plain weave of hand-spun yarn: every thread has its own thickness and tone and wanders a little; returns height (mm), tone (-1..1) and gloss (-1..1)"""
    H, W = shape; p = THREAD * sc; yy, xx = np.mgrid[0:H, 0:W].astype(float); xx = xx / p + .16 * coarse(shape, (10 * p, 3 * p), rng) + 40; yy = yy / p + .16 * coarse(shape, (3 * p, 10 * p), rng) + 40; i, j = np.floor(xx).astype(int), np.floor(yy).astype(int); n = max(i.max(), j.max()) + 2

    def yarn(along): t = rng.standard_normal((n, int(max(H, W) / p / 9) + 90)); t = gaussian_filter(t, (0, 1.1)); t /= t.std(); return lambda k, z: map_coordinates(t, [k.astype(float), z / 9. + 2], order=1, mode='nearest')
    ta, tb = yarn(0)(i, yy), yarn(1)(j, xx); wa, wb = np.sin(np.pi * (xx - i)), np.sin(np.pi * (yy - j)); up = (i + j) % 2 == 0; a = wa * (.45 + .55 * wb) * (1 + .22 * ta * slub); b = wb * (.45 + .55 * wa) * (1 + .22 * tb * slub); h = np.where(up, a, b); fuzz = rng.standard_normal(shape); fuzz = gaussian_filter(fuzz, .6); fuzz /= fuzz.std()
    gap = 1 - np.clip(np.maximum(wa, wb) * 1.15, 0, 1); return .215 * h + .014 * fuzz, np.where(up, .55 * ta + .30, .55 * tb - .30) + .30 * fuzz - 1.6 * gap, h - h.mean()


def stitch(shape, path, sc, pitch=.0056, duty=.55, w=.0010):
    """running stitches along a polyline (texel coordinates): returns thread mask and pulled-in groove"""
    H, W = shape; path = np.asarray(path, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; n = int(d[-1] * 2) + 2; s = np.linspace(0, d[-1], n); p = np.stack([np.interp(s, d, path[:, k]) for k in (0, 1)], 1)
    ok = (p[:, 0] >= 0) & (p[:, 0] < W - 1) & (p[:, 1] >= 0) & (p[:, 1] < H - 1); on = (s / sc % pitch) < pitch * duty; M = np.zeros(shape); G = np.zeros(shape); q = p[ok & on].round().astype(int); M[q[:, 1], q[:, 0]] = 1; q = p[ok].round().astype(int); G[q[:, 1], q[:, 0]] = 1
    r = w * sc; M = np.clip(gaussian_filter(M, r * .55) * r * 2.6, 0, 1); g = gaussian_filter(G, r * 2.2); g /= g.max() + 1e-9; return M, g


def seam(shape, path, sc, w=.0024, high=1.1, pucker=.15, rng=np.random.default_rng(77)):
    """joined seam: a sharp little valley beside a ridge of folded-in cloth, which the stitches draw into small puckers (height in mm); and a dirt mask"""
    H, W = shape; path = np.asarray(path, float); L = np.zeros(shape); S = np.zeros(shape); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; s = np.linspace(0, d[-1], int(d[-1] * 2) + 2); p = np.stack([np.interp(s, d, path[:, k]) for k in (0, 1)], 1); q = p.round().astype(int); ok = (q[:, 0] >= 0) & (q[:, 0] < W) & (q[:, 1] >= 0) & (q[:, 1] < H)
    if not ok.any(): return np.zeros(shape), np.zeros(shape)
    L[q[ok, 1], q[ok, 0]] = 1; S[q[ok, 1], q[ok, 0]] = s[ok] / sc; e, i = distance_transform_edt(L == 0, return_indices=True); e = e / sc; at = S[i[0], i[1]]; t = path[-1] - path[0]; t = t / (np.linalg.norm(t) + 1e-9); yy, xx = np.mgrid[0:H, 0:W]; side = (xx - i[1]) * t[1] - (yy - i[0]) * t[0]; e1 = np.where(side >= 0, e, -e)
    ph = np.cumsum(rng.uniform(.6, 1.5, int(d[-1] / sc / .0025) + 8)); wave = np.sin(np.interp(at, np.arange(len(ph)) * .0025, ph) * 1.55); body = high * smooth(e1, -.0008, .0010) * (1 - smooth(e1, w * 1.5, w * 2.6)); come = .35 + .65 * np.interp(at, np.linspace(0, d[-1] / sc + .01, 24), rng.random(24)); return body - .55 * np.exp(-(e / (w * .30)) ** 2) + pucker * come * wave * np.exp(-((e / .0085) ** 1.3)), np.exp(-(e / w) ** 2)


def lin(c): c = np.asarray(c, float); return c


def dye(shape, rng, base, light, dark, sc, amt=1., scale=.09):
    """uneven, washed-out dye: big soft fades, small mottling"""
    a = fbm(shape, scale * sc, rng, 4); b = fbm(shape, .012 * sc, rng, 3); t = np.clip(.42 * a + .20 * b, -1.6, 1.6)[..., None] * amt; base, light, dark = (np.array(c, float) for c in (base, light, dark))
    return np.where(t > 0, base + (light - base) * np.minimum(t, 1), base + (dark - base) * np.minimum(-t, 1))


def stains(shape, rng, n, sc, rmin, rmax, region=None):
    """tide-marked spots: amount 0..1"""
    H, W = shape; yy, xx = np.mgrid[0:H, 0:W].astype(float); o = np.zeros(shape); wob = fbm(shape, .02 * sc, rng, 4)
    for _ in range(n):
        x, y = (rng.uniform(0, W), rng.uniform(0, H)) if region is None else (rng.uniform(region[0], region[2]) * W, rng.uniform(region[1], region[3]) * H); r = rng.uniform(rmin, rmax) * sc; d = np.hypot((xx - x) * rng.uniform(.7, 1.3), (yy - y) * rng.uniform(.7, 1.3)) / r + wob * .16
        o = np.maximum(o, rng.uniform(.35, 1) * (np.clip((1 - d) * 4, 0, 1) * .55 + .6 * np.exp(-((d - .93) / .07) ** 2)))
    return np.clip(o, 0, 1)


DUST = np.array([138, 116, 90.])


def mix(a, b, t): return a + (np.asarray(b, float) - a) * np.asarray(t)[..., None]


def grain(sh, rng, a=(.6, 14), b=(1.6, 40), ang=0.):
    """straw fibres, along x or at an angle"""
    n = int(np.hypot(*sh)) + 8; f = gaussian_filter(rng.standard_normal((n, n)), a, mode='wrap'); g = gaussian_filter(rng.standard_normal((n, n)), b, mode='wrap'); t = .55 * f / f.std() + .45 * g / g.std()
    if not ang: return t[:sh[0], :sh[1]]
    yy, xx = np.mgrid[0:sh[0], 0:sh[1]] * 1.; c, z = np.cos(ang), np.sin(ang); return map_coordinates(t, [(yy * c - xx * z) % (n - 1), (xx * c + yy * z) % (n - 1)], order=1)


def crumple(sh, sc, rng, size=.012):
    """small sharp creases (mm, about 0..1)"""
    return .6 * ridged(sh, size * sc, rng) + .4 * ridged(sh, size * .5 * sc, rng)


def paint(at, q, rng):
    """albedo, roughness and detail height of one piece; coordinates in metres inside the piece"""
    x0, y0, x1, y1 = q.box; H, W = y1 - y0, x1 - x0; m = q.area; sl = np.s_[y0:y1, x0:x1]; k = q.kind; yy, xx = np.mgrid[0:H, 0:W].astype(float); sh = (H, W); rgh = np.full(sh, .92)
    if k == 'jacket':
        ux, uy = UV['jacket']; sc = q.sc; X = (xx + x0 - ux) / sc - J.CUFF; off = (J.SH - J.HEM + .034) * sc; back = yy + y0 - uy > off - .016 * sc; Yf = J.SH - (yy + y0 - uy) / sc; Yb = Yf + off / sc; Y = np.where(back, Yb, Yf)
        px = lambda x, y, b: jacket_uv(np.stack([np.asarray(x, float), np.asarray(y, float)], -1), np.full(len(x), not b)) - [x0, y0]; top = J.shoulder(np.abs(X))
        fold = np.where(back, 1, -1) * (top - Y); g = (int(.9 * sc), int(1.45 * sc)); big = dye(g, rng, (134, 72, 57), (147, 84, 68), (118, 59, 48), sc, .7, .16); c = np.stack([map_coordinates(big[..., i], [(fold + .45) * sc, (X + .72) * sc], order=1, mode='nearest') for i in range(3)], -1); wh, wt, wg = weave(sh, rng, sc, 1.15)
        # the hand-laid folds again: their crests are rubbed pale, the hollows keep their dye
        st = 4; pts = np.stack([X[::st, ::st] * np.where(back[::st, ::st], -1, 1), Y[::st, ::st]], -1).reshape(-1, 2); cr = creased(pts, np.where(back[::st, ::st], -1, 1).ravel()).reshape(X[::st, ::st].shape) * 1000; cr = np.asarray(Image.fromarray(cr.astype(np.float32)).resize((W, H), Image.BICUBIC)); xe = .37; n = fbm(sh, .022 * sc, rng, 4)
        elbow = np.exp(-(((np.abs(X) - xe) / .055) ** 2 + ((top - Y - .075) / .055) ** 2)); hem = np.exp(-np.maximum(Y - J.HEM, 0) / .010); cuf = smooth(np.abs(X), J.CUFF - .20, J.CUFF - .04); pit = np.exp(-(((np.abs(X) - .232) / .035) ** 2 + ((Y - 1.150) / .045) ** 2)); shoulder = smooth(-(top - Y), -.075, -.005) * smooth(np.abs(X), .04, .10) * (1 - smooth(np.abs(X), .30, .42)); neck = np.exp(-(cKDTree(np.concatenate([neck_path(z, 0)[0] for z in (1, -1)])).query(pts)[0].reshape(X[::st, ::st].shape) / .075) ** 2); neck = np.asarray(Image.fromarray(neck.astype(np.float32)).resize((W, H), Image.BICUBIC))
        work = np.clip(.25 + .9 * elbow + .8 * cuf + .6 * pit + .5 * hem, 0, 1.3); hh = wh + .24 * crumple(sh, sc, rng, .011) * work + .10 * cr * .5
        lines = []
        for b in (0, 1):
            for s in (1, -1): lines.append(px([s * .214, s * .205, s * .222], [J.shoulder(.214), 1.26, 1.15], b))
        lines.append(px([0, 0], [1.335, 1.02], 1)); G = np.zeros(sh)
        for p in lines + [px([.036, .040], [1.19, 1.03], 0)]: h, d = seam(sh, p, sc); hh = hh + h; G = np.maximum(G, d)
        for b in (0, 1):
            for sg in (1, -1): t = np.linspace(.085, .30, 24); h, d = seam(sh, px(sg * t, J.shoulder(t) - .010, b), sc, high=.8 if b else .0, pucker=.09 if b else 0.); hh = hh + h * b; G = np.maximum(G, d * .6 * b)
            t = np.linspace(-.25, .25, 40); yh = J.HEM + .016 * (np.abs(t) / J.HALF) ** 2 - .010 * b; h, d = seam(sh, px(t, yh + .017, b), sc, high=.7, pucker=.17); hh = hh + h
        e = np.array(CUT[1:]); p = px(e[:, 0] + .005, e[:, 1], 0); st_, g_ = stitch(sh, p, sc); c = mix(c, (92, 42, 34), st_ * .6); hh = hh + .16 * st_ - .14 * g_
        for b in (0, 1): t = np.linspace(-.25, .25, 30); st_, g_ = stitch(sh, px(t, J.HEM + .016 * (np.abs(t) / J.HALF) ** 2 + .012 - .010 * b, b), sc); c = mix(c, (92, 42, 34), st_ * .55); hh = hh + .15 * st_ - .20 * g_
        c = mix(c, (166, 100, 80), np.clip(.42 * elbow * (1 + .35 * n) + .22 * shoulder + .040 * np.clip(cr, 0, 6) + .32 * hem * (.8 + .4 * n), 0, .62)); c = mix(c, (84, 42, 34), np.clip(.050 * np.clip(-cr, 0, 4) + .20 * pit + .22 * neck * (1 + .3 * n), 0, .45)); c = mix(c, (82, 54, 44), np.clip(cuf * (.26 + .15 * n), 0, .5)); c = mix(c, (88, 42, 34), G * .45); rgh += .03 * elbow - .05 * cuf
        s1 = stains(sh, rng, 5, sc, .008, .022, (.35, .10, .62, .42)); c = mix(c, (96, 54, 42), s1 * .32)
        pc = px([-.475, -.408, -.404, -.470, -.475], [1.296, 1.290, 1.232, 1.236, 1.296], 0); c, hh = patch(sh, c, hh, pc, sc, (124, 78, 64), rng, (170, 140, 112)); c = c * (1 + .050 * np.clip(wt, -1.6, 1.2))[..., None]; rgh -= .05 * wg
    elif k in ('chima', 'apron', 'under', 'chima2'):
        ux, uy = UV[k] if k != 'chima2' else (x0, y0); sc = SC.get(k, 780); L = (yy + y0 - uy) / sc; Xc = (xx + x0 - ux) / sc; n = fbm(sh, .05 * sc, rng, 5); tot = dict(chima=.900, apron=.565, under=.300, chima2=9)[k]; bot = tot - L; width = W / sc
        if k[:5] == 'chima': c = dye(sh, rng, *(((82, 87, 97), (98, 102, 110), (66, 70, 80)) if k == 'chima' else ((94, 100, 111), (110, 114, 122), (78, 83, 94))), sc, .8, .15); wh, wt, wg = weave(sh, rng, sc, 1.25); seams = [.36 * i for i in range(1, 8)] if k == 'chima' else []
        elif k == 'apron': c = dye(sh, rng, (178, 163, 134), (198, 185, 158), (152, 135, 107), sc, .8, .08); wh, wt, wg = weave(sh, rng, sc, 1.4); seams = [width / 2]
        else: c = dye(sh, rng, (196, 187, 166), (210, 202, 184), (172, 160, 138), sc, .7, .08); wh, wt, wg = weave(sh, rng, sc, 1.1); seams = [.45, .9, 1.35]
        hh = wh + .22 * crumple(sh, sc, rng, .010) * np.clip(.6 + .5 * n, .1, 1.4); G = np.zeros(sh)
        for s in seams: h, d = seam(sh, [[s * sc, 0], [s * sc, H]], sc, high=.7, pucker=.16); hh = hh + h; G = np.maximum(G, d)
        thread = dict(chima=(140, 138, 134), chima2=(140, 138, 134), apron=(150, 128, 98), under=(170, 158, 136))[k]
        if k != 'chima2': yh = (tot - .022) * sc + uy - y0; st, g = stitch(sh, [[0, yh], [W, yh + 1]], sc); hh = hh + .5 * smooth(-bot, -.0225, -.0205) + .15 * st - .22 * g; c = mix(c, thread, st * .7)
        c = mix(c, c.mean((0, 1)) * .72, G * .4)
        if q.ridge is not None: r = q.ridge[:H, :W]; c = mix(c, (128, 131, 137) if k[:5] == 'chima' else (206, 195, 170), np.clip(smooth(r, .35, 1.8) * (.42 + .16 * n) * (1 if k[:5] == 'chima' else .6), 0, .6)); c = mix(c, c * .70, np.clip(smooth(-r, .4, 1.8) * (.55 if k[:5] == 'chima' else .16), 0, .55))
        if k == 'chima':
            seat = np.exp(-(((np.abs(wrap((Xc / width) * 2 * np.pi - np.pi)) - .55) / .45) ** 2 + ((L - .17) / .09) ** 2)); c = mix(c, (122, 125, 131), np.clip(seat * (.26 + .12 * n), 0, .4))
            pc = np.array([[1.62, .47], [1.722, .478], [1.718, .576], [1.615, .568], [1.62, .47]]) * sc + [ux - x0, uy - y0]; c, hh = patch(sh, c, hh, pc, sc, (92, 96, 104), rng, (150, 146, 136))
        if k in ('chima', 'under'):                                 # the hem has dragged through wet yards: an uneven, tide-marked band of mud, splashes above it
            w2 = np.clip(fbm(sh, .075 * sc, rng, 5), -2, 2); low = 1 - (.72 * np.exp(-np.abs((Xc / width - .26) / .20) ** 6) if k == 'chima' else 0); edge = (.095 + .034 * w2) * low; d = (bot - edge) / .05; mud = low / (1 + np.exp(np.clip(d * 3.2 + .5 * n, -30, 30))); tide = np.exp(-((bot - edge - .006) / .005) ** 2) * low; wet = smooth(-bot, -.044 - .010 * w2, -.022) * low; hh = hh + .30 * mud * np.clip(coarse(sh, (.003 * sc, .003 * sc), rng), 0, 2)
            c = mix(c, (118, 103, 82), np.clip(mud * (.54 + .16 * n), 0, .80)); c = mix(c, (104, 90, 70), np.clip(tide * .13, 0, .3))
            for size, thr, up, col, amt in ((.0040, 1.95, .26, (96, 82, 63), .62), (.0022, 1.75, .40, (102, 88, 68), .55), (.0028, 2.05, .34, (140, 125, 100), .55)): sp = smooth(coarse(sh, (size * sc * 1.25, size * sc), rng), thr, thr + .7) * smooth(-bot, -up, -.05) * low; c = mix(c, col, sp * amt); hh = hh + .35 * sp          # splashes thrown up by the heels, wet and dried
            c = mix(c, (62, 52, 42), np.clip(wet * (.70 + .10 * n), 0, .85)); rgh += .04 * mud - .22 * wet
        if k == 'apron':
            c = mix(c, DUST, np.clip(smooth(-bot, -.10, 0) * (.24 + .1 * n), 0, .4)); s1 = stains(sh, rng, 9, sc, .012, .05, (.25, .2, .8, .8)); s2 = stains(sh, rng, 5, sc, .03, .075, (.2, .35, .85, .95)); wipe = np.clip(fbm(sh, .05 * sc, rng, 4, aspect=(1.4, 1)) * .5 + .15, 0, 1) * np.exp(-(((Xc - width * .5) / .17) ** 2 + ((L - .30) / .13) ** 2))
            c = mix(c, (128, 98, 62), s1 * .52); c = mix(c, (146, 122, 88), s2 * .5); c = mix(c, (118, 103, 82), wipe * .34); rgh -= .10 * s1
            for a in (.012, width - .012): st, g = stitch(sh, [[a * sc, 0], [a * sc, H]], sc); hh = hh + .15 * st - .2 * g; c = mix(c, thread, st * .7)
            pc = np.array([[.12, .36], [.205, .368], [.198, .452], [.116, .446], [.12, .36]]) * sc; c, hh = patch(sh, c, hh, pc, sc, (162, 140, 108), rng, (112, 88, 62))
        c = c * (1 + (.056 if k[:5] != 'chima' else .056) * np.clip(wt, -1.6, 1.2))[..., None]; rgh -= .05 * wg
    elif k in ('git', 'dongjeong', 'inner', 'cuff', 'goreum', 'sock', 'band', 'rag'):
        sc = dict(git=1100, dongjeong=1000, inner=1000, cuff=880, goreum=1000, sock=900, band=1000, rag=600)[k]; base = dict(git=((126, 60, 47), (140, 73, 58), (108, 50, 40)), dongjeong=((206, 198, 180), (218, 212, 198), (180, 166, 142)), inner=((198, 190, 172), (208, 201, 186), (176, 164, 142)), cuff=((192, 180, 156), (206, 196, 176), (164, 148, 120)), goreum=((70, 42, 42), (90, 60, 57), (54, 32, 33)), sock=((196, 188, 170), (210, 204, 190), (170, 158, 136)), band=((172, 157, 129), (192, 179, 152), (148, 131, 104)), rag=((176, 153, 118), (192, 173, 141), (148, 126, 93)))[k]
        c = dye(sh, rng, *base, sc, .8, .04); wh, wt, wg = weave(sh, rng, sc, 1.); hh = wh + (.22 if k != 'dongjeong' else .05) * crumple(sh, sc, rng, .008); v = yy / H; n = fbm(sh, .02 * sc, rng, 4); c = c * (1 + .044 * np.clip(wt, -1.6, 1.2))[..., None]; rgh -= .05 * wg
        if k in ('git', 'dongjeong', 'inner'): c = mix(c, base[0], 1 - smooth(xx, 12, 90))            # both halves meet in one tone at the nape
        if k in ('dongjeong', 'inner'): c = mix(c, (150, 126, 98), np.clip((1 - smooth(v, 0, .45)) * (.32 + .12 * n), 0, .5)); rgh -= .06
        if k == 'git': st, g = stitch(sh, [[0, H * .84], [W, H * .84]], sc); hh = hh + .12 * st - .12 * g; c = mix(c, (84, 40, 32), st * .6); c = mix(c, (92, 46, 37), np.clip((1 - smooth(v, .0, .55)) * (.28 + .12 * n), 0, .45)); c = mix(c, (158, 92, 74), np.exp(-((v - .97) / .05) ** 2) * .4)
        if k == 'cuff': c = mix(c, (128, 106, 80), np.clip(np.exp(-((v - .40) / .09) ** 2) * (.42 + .16 * n) + np.exp(-((v - 1.) / .06) ** 2) * .24, 0, .6)); st, g = stitch(sh, [[0, H * .87], [W, H * .87]], sc); hh = hh + .15 * st - .18 * g; c = mix(c, (150, 130, 100), st * .6); s1 = stains(sh, rng, 4, sc, .008, .02); c = mix(c, (134, 104, 70), s1 * .35)
        if k == 'goreum':
            for f in (.07, .43, .57, .93): st, g = stitch(sh, [[0, H * f], [W, H * f]], sc, w=.0008); hh = hh + .1 * st - .08 * g; c = mix(c, (44, 26, 27), st * .5)
            c = mix(c, (112, 80, 74), np.clip((np.exp(-(v / .035) ** 2) + np.exp(-((v - .5) / .035) ** 2) + np.exp(-((v - 1) / .035) ** 2)) * (.34 + .1 * n), 0, .5))
        if k == 'band':
            for f in (.12, .40, .62, .90): st, g = stitch(sh, [[0, H * f], [W, H * f]], sc, w=.0009); hh = hh + .12 * st - .12 * g; c = mix(c, (146, 124, 94), st * .6)
            c = mix(c, (132, 112, 84), np.clip(.18 * n, 0, .3))
        if k == 'rag': s1 = stains(sh, rng, 9, sc, .010, .035); c = mix(c, (118, 90, 60), s1 * .42); c = mix(c, (110, 98, 84), np.clip(.20 * n + .05, 0, .35)); e = np.minimum(np.abs(xx - 98), np.abs(xx - W + 4)); st, g = stitch(sh, [[91, 0], [91, H]], sc); s2, g2 = stitch(sh, [[W - 12, 0], [W - 12, H]], sc); hh = hh + .16 * (st + s2) - .2 * (g + g2); c = mix(c, (120, 100, 74), np.maximum(st, s2) * .6); c = mix(c, (196, 180, 152), np.exp(-(e / 5.) ** 2) * .35)
        if k == 'sock':
            Lg = xx / W; c = mix(c, DUST, np.clip(smooth(Lg, .25, 1.) * (.34 + .12 * n), 0, .6)); h, d = seam(sh, [[0, 1], [W, 1]], sc); h2, d2 = seam(sh, [[0, H - 2], [W, H - 2]], sc); hh = hh + h + h2; c = mix(c, (150, 138, 116), np.maximum(d, d2) * .5)
    elif k == 'hem':                                               # inside | rounded edge | where the skirt is hitched up, a hand of its paler reverse
        sc = SC['chima']; v = (yy + .5) / H; pr = q.prof; at_ = lambda i: pr[i]; Xc = (xx + x0 - UV['chima'][0]) / sc; n = fbm(sh, .03 * sc, rng, 4); up = np.exp(-np.abs((Xc / (W / sc) - .26) / .205) ** 6); c = dye(sh, rng, (106, 113, 126), (122, 127, 136), (90, 96, 109), sc, .8, .10); wh, wt, wg = weave(sh, rng, sc, 1.25); hh = wh; band = smooth(v, at_(5), at_(6)); c = c * (1 + .06 * wt)[..., None]; rgh -= .05 * wg
        st, g = stitch(sh, [[0, H * (at_(7) * .25 + at_(8) * .75)], [W, H * (at_(7) * .25 + at_(8) * .75)]], sc); hh = hh + .16 * st - .2 * g; c = mix(c, (146, 144, 140), st * .7 * up); low = 1 - .72 * up; ed = np.exp(-((v - at_(4)) / .12) ** 2); c = mix(c, (112, 98, 78), np.clip(low * (.52 + .16 * n) + .16 * ed * up, 0, .8)); c = mix(c, (60, 50, 40), np.clip(low * (.66 + .1 * n), 0, .85)); c = mix(c, (134, 134, 134), np.clip(ed * up * (.30 + .12 * n), 0, .5)); c = mix(c, (130, 131, 134), up * np.exp(-((v - at_(8)) / .05) ** 2) * .4); rgh -= .18 * low
    elif k in ('straw', 'rope'):
        t = grain(sh, rng, ang=0 if k == 'straw' else -.55); n = fbm(sh, 14, rng, 3); c = np.array([166, 135, 84.]) + t[..., None] * np.array([19, 18, 15.]); c = mix(c, (112, 88, 56), np.clip(.22 + .20 * n, 0, .55)); hh = .26 * t; sc = 900; rgh[:] = .84
        if k == 'rope': c = mix(c, (92, 70, 42), np.clip(-(at.nrm[sl][..., 0] * 1.4 - .25), 0, .5) * 0 + np.clip(1 - at.ao[sl], 0, .4)); c = mix(c, (96, 82, 62), np.clip((yy / H > .5) * (.22 + .1 * n), 0, .4))
        else:
            lane = yy * 4 / H % 1; ply = np.sin((xx * .50 + lane * 9)); c = mix(c, (106, 82, 50), np.clip(-ply * .30 + .05, 0, .4)); hh = hh + .30 * ply
    elif k == 'mat':
        # plain weave of straw bundles across the sole over a few long cords
        sc = 900; pw, pl = 7.5, 19.; row = np.floor(xx / pw); col = np.floor(yy / pl + .5 * (row % 2)); over = np.cos((xx / pw % 1 - .5) * np.pi); bump = np.cos(((yy / pl + .5 * (row % 2)) % 1 - .5) * np.pi); t = grain(sh, rng, (14, .7), (40, 1.8)); n = fbm(sh, 18, rng, 3); tone = rng.uniform(-1, 1, (int(row.max()) + 2, int(col.max()) + 3))[row.astype(int), col.astype(int)]
        c = np.array([164, 134, 84.]) + (t * .8 + tone * .8)[..., None] * np.array([18, 17, 14.]); c = mix(c, (84, 64, 40), np.clip(1 - over * (.5 + .5 * bump) * 1.25, 0, .62)); c = mix(c, (112, 94, 68), np.clip(.24 + .18 * n, 0, .5)); hh = 1.1 * over * (.55 + .45 * bump) + .22 * t; rgh[:] = .86
    at.col[sl] = np.where(m[..., None], c, at.col[sl]); at.rgh[sl] = np.where(m, rgh, at.rgh[sl]); at.detail(q.box, hh, sc, m)


def patch(sh, c, hh, poly, sc, colour, rng, thread):
    """a mended place: darker or paler scrap with a raised edge and visible stitches"""
    from PIL import ImageDraw
    im = Image.new('L', (sh[1] * 2, sh[0] * 2)); ImageDraw.Draw(im).polygon([(x * 2, y * 2) for x, y in poly], fill=255); a = np.asarray(im.resize((sh[1], sh[0]), Image.BOX)) / 255.; wob = coarse(sh, (6, 6), rng) * .06; a = np.clip((gaussian_filter(a, 1.2) + wob * (gaussian_filter(a, 3) > .05) - .5) * 3 + .5, 0, 1)
    p = dye(sh, rng, colour, np.array(colour) * 1.12, np.array(colour) * .84, sc, .8, .03); c = mix(c, 0, 0 * a); c = c * (1 - a[..., None]) + p * a[..., None]; ctr = poly[:-1].mean(0); inner = ctr + (poly - ctr) * .90; st, g = stitch(sh, inner, sc, .0085, .5, .0013); rim = np.clip(gaussian_filter(a, .003 * sc) * (1 - a) * 2.5, 0, 1)
    c = mix(c, np.array(colour) * .6, rim * .45); return mix(c, thread, st * .85), hh + .75 * a + .22 * st - .30 * g


def ridges(d, sigma=(1., 11.)):
    """how far each point of a draped grid stands out from its neighbourhood, in standard deviations: crests of the folds +, hollows -"""
    G = d['v'].reshape(int(d['nr']), int(d['nc']), 3); r = np.hypot(G[..., 0], G[..., 2]); return lambda closed: (lambda e: e / e.std())(gaussian_filter(r, (sigma[0], 1.2), mode=('nearest', 'wrap' if closed else 'nearest')) - gaussian_filter(r, (sigma[0] * 3, sigma[1]), mode=('nearest', 'wrap' if closed else 'nearest')))


def bake_cloth(w, ps, extra, only=None):
    """ps: pieces; extra: other solids (body, hair) that shadow the cloth. Pieces that share a place in the atlas are baked once"""
    at = Atlas(); V, T = solid(ps); o = len(V); V = np.concatenate([V, extra[0]]); T = np.concatenate([T, extra[1] + o]); rays = Rays(V, T); calm = Rays(*solid([q for q in ps if q.name[:4] not in ('cuff', 'jack', 'tail', 'loop', 'knot', 'wrap', 'rag')])); rng = np.random.default_rng(20); done = set()
    for q in ps:
        if hasattr(q, 'lip'): continue
        if q.name[:4] == 'shoe':
            if 'shoe' in done: continue
            done.add('shoe'); r = next(p for p in q.parts if p.name == 'sole edge'); r.box = at.bake(r, Rays(r.HP, r.Ht), .012); r.ridge = None; r.area = np.ones_like(r.area); paint(at, r, rng); at.mask[r.box[1]:r.box[3], r.box[0]:r.box[2]] = True
            for k in ('straw', 'mat'): x0, y0, x1, y1 = UV[k]; p = Piece(k, k, box=(x0, y0, x1, y1), area=np.ones((y1 - y0, x1 - x0), bool), ridge=None); paint(at, p, rng); at.mask[y0:y1, x0:x1] = True
            continue
        q.box = at.bake(q, rays, calm=calm if q.kind in ('apron', 'chima') else None); q.ridge = None
        if q.kind == 'apron': x0, y0, x1, y1 = q.box; s_ = np.s_[y0:y1, x0:x1]; at.ao[s_] = 1 - (1 - at.ao[s_]) * (1 - .5 * smooth(np.arange(y1 - y0) / SC['apron'], .05, .13))[:, None]          # the hollows her hands press into it keep little of their shade
        if q.kind in ('chima', 'apron', 'under'):
            f = ridges(load(q.kind))(q.kind != 'apron'); f = np.concatenate([f, f[:, :1]], 1) if q.kind != 'apron' else f; q.ridge = interp(q, q.Huv, q.Ht, f.reshape(-1, 1), q.box)[0][..., 0]
        key = q.kind + str(q.box)
        if q.area.any() and key not in done and (q.kind not in ('band', 'goreum') or q.name in ('band', 'string0', 'btail0', 'tail0', 'tail1', 'loop', 'knot')): paint(at, q, rng); done.add(key)
        print('baked', q.name, q.box, flush=True)
    at.finish(); return at


def wood(n=256):
    """dark, hand-polished wood of the hair pin: grain along u"""
    rng = np.random.default_rng(6); sh = (n // 2, n); g = gaussian_filter(rng.standard_normal(sh), (1.3, 34), mode='wrap'); g /= g.std(); f = gaussian_filter(rng.standard_normal(sh), (.6, 9), mode='wrap'); f /= f.std(); c = np.array([96, 62, 40.]) + (.6 * g + .4 * f)[..., None] * np.array([15, 11, 8.]); wear = smooth(np.abs(np.linspace(-1, 1, n)), .55, 1.)[None, :, None]; c = c + wear * 14
    gy, gx = np.gradient(.35 * f + .3 * g); nn = np.stack([-gx * .5, gy * .5, np.ones(sh)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); u8 = lambda x: Image.fromarray(np.clip(x, 0, 255).round().astype(np.uint8))
    return dict(color=u8(c), normal=u8(nn * 127.5 + 127.5), orm=u8(np.stack([np.ones(sh) * 255, 118 + 14 * g, 0 * g], -1)))

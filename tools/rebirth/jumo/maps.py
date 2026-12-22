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


def tangent_encode(n_obj, N, e1, e2, d1, d2):
    """object normals -> tangent space of the derivative based frame used at run time (green up)"""
    q1 = np.cross(e2, N); q0 = np.cross(N, e1); T = q1 * d1[:, :1] + q0 * d2[:, :1]; B = q1 * d1[:, 1:] + q0 * d2[:, 1:]
    s = 1 / np.sqrt(np.maximum((T * T).sum(1), (B * B).sum(1)) + 1e-30)[:, None]; M = np.stack([T * s, B * s, N], 2)
    det = np.linalg.det(M); bad = np.abs(det) < 1e-3; M[bad] = np.eye(3); m = np.linalg.solve(M, n_obj[:, :, None])[:, :, 0]; m[bad] = [0, 0, 1]; m[:, 1] *= -1; m[:, 2] = np.maximum(m[:, 2], .34)
    return m / np.linalg.norm(m, axis=1, keepdims=True)


class Atlas:
    def __init__(self, n=A):
        self.n = n; self.col = np.zeros((n, n, 3)); self.nrm = np.zeros((n, n, 3)); self.nrm[..., 2] = 1; self.rgh = np.ones((n, n)); self.ao = np.ones((n, n)); self.h = np.zeros((n, n)); self.mask = np.zeros((n, n), bool)

    def bake(self, q, rays, dist=.22, step=2, nrays=72, calm=None):
        lo = np.floor(q.uv.min(0)).astype(int) - 2; hi = np.ceil(q.uv.max(0)).astype(int) + 3; lo = np.maximum(lo, 0); hi = np.minimum(hi, self.n); box = tuple(int(v) for v in (*lo, *hi)); sl = np.s_[lo[1]:hi[1], lo[0]:hi[0]]
        LN, ok, ti = interp(q, q.uv, q.tri, welded_normals(q.P, q.tri), box); H, okh, _ = interp(q, q.Huv, q.Ht, np.concatenate([q.HP, q.HN], 1), box)
        fresh = ok & ~self.mask[sl]
        t = q.tri[ti[fresh]]; N = LN[fresh]; N /= np.linalg.norm(N, axis=1, keepdims=True); hn = np.where(okh[fresh][:, None], H[fresh][:, 3:], N); hn /= np.linalg.norm(hn, axis=1, keepdims=True) + 1e-9
        hn = np.where((hn * N).sum(1, keepdims=True) < 0, N, hn); self.nrm[sl][fresh] = tangent_encode(hn, N, q.P[t[:, 1]] - q.P[t[:, 0]], q.P[t[:, 2]] - q.P[t[:, 0]], q.uv[t[:, 1]] - q.uv[t[:, 0]], q.uv[t[:, 2]] - q.uv[t[:, 0]])
        # occlusion on a coarser grid, seen from outside
        P, _, _ = interp(q, q.uv, q.tri, q.P, box); s = np.zeros_like(ok); s[::step, ::step] = True; k = fresh & s; o = np.ones(ok.shape)
        n3 = LN[k] / np.linalg.norm(LN[k], axis=1, keepdims=True); v = np.maximum.reduce([rays.ao(P[k] + n3 * .0008, n3, nrays, .0015, dist), .8 * rays.ao(P[k] - n3 * .0008, -n3, nrays // 2, .0015, dist), np.full(k.sum(), .16)]).clip(0, 1); v = v if calm is None else .4 * v + .6 * np.maximum(calm.ao(P[k] + n3 * .0008, n3, nrays, .0015, dist).clip(0, 1), .2); wgt = gaussian_filter(k * 1., step * .9); num = np.zeros(ok.shape); num[k] = v; o = np.where(wgt > 1e-4, gaussian_filter(num, step * .9) / np.maximum(wgt, 1e-4), 1)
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

def weave(shape, rng, slub=1.):
    """hand woven cotton/ramie: uneven threads both ways; returns height (mm) and tone (-1..1)"""
    H, W = shape; yy, xx = np.mgrid[0:H, 0:W]; warp = gaussian_filter(rng.standard_normal((H // 24 + 2, W)), (1.2, .55)); weft = gaussian_filter(rng.standard_normal((H, W // 24 + 2)), (.55, 1.2))
    warp = map_coordinates(warp, [yy / 24, xx], order=1); weft = map_coordinates(weft, [yy, xx / 24], order=1); warp /= warp.std(); weft /= weft.std(); f = rng.standard_normal(shape); f = gaussian_filter(f, .6); f /= f.std()
    h = .050 * slub * (warp + weft) + .035 * f; return h, .30 * warp + .38 * weft + .55 * f


def stitch(shape, path, sc, pitch=.0075, duty=.55, w=.0011):
    """running stitches along a polyline (texel coordinates): returns thread mask and pulled-in groove"""
    H, W = shape; path = np.asarray(path, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; n = int(d[-1] * 2) + 2; s = np.linspace(0, d[-1], n); p = np.stack([np.interp(s, d, path[:, k]) for k in (0, 1)], 1)
    ok = (p[:, 0] >= 0) & (p[:, 0] < W - 1) & (p[:, 1] >= 0) & (p[:, 1] < H - 1); on = (s / sc % pitch) < pitch * duty; M = np.zeros(shape); G = np.zeros(shape); q = p[ok & on].round().astype(int); M[q[:, 1], q[:, 0]] = 1; q = p[ok].round().astype(int); G[q[:, 1], q[:, 0]] = 1
    r = w * sc; M = np.clip(gaussian_filter(M, r * .55) * r * 2.6, 0, 1); g = gaussian_filter(G, r * 2.2); g /= g.max() + 1e-9; return M, g


def seam(shape, path, sc, w=.0022):
    """joined seam: a sharp little valley with a ridge to one side (height mm) and a dirt mask"""
    H, W = shape; path = np.asarray(path, float); L = np.zeros(shape); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; s = np.linspace(0, d[-1], int(d[-1] * 2) + 2); p = np.stack([np.interp(s, d, path[:, k]) for k in (0, 1)], 1).round().astype(int); ok = (p[:, 0] >= 0) & (p[:, 0] < W) & (p[:, 1] >= 0) & (p[:, 1] < H); L[p[ok, 1], p[ok, 0]] = 1
    e = distance_transform_edt(L == 0) / sc; return -.55 * np.exp(-(e / (w * .45)) ** 2) + .22 * np.exp(-((e - w * 1.3) / (w * .9)) ** 2), np.exp(-(e / w) ** 2)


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


def paint(at, q, rng):
    """albedo, roughness and detail height of one piece; coordinates in metres inside the piece"""
    x0, y0, x1, y1 = q.box; H, W = y1 - y0, x1 - x0; m = q.area; sl = np.s_[y0:y1, x0:x1]; k = q.kind; yy, xx = np.mgrid[0:H, 0:W].astype(float); edge = distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]; sh = (H, W); rgh = np.full(sh, .90)
    if k == 'jacket':
        sc = q.sc; X = (xx + x0 - 20) / sc - J.CUFF; off = (J.SH - J.HEM + .034) * sc; back = yy + y0 - 880 > off - .5 * 0 + 0; Yf = J.SH - (yy + y0 - 880) / sc; Yb = Yf + off / sc
        px = lambda x, y, b: np.stack([(np.asarray(x, float) * (-1 if b else 1) + J.CUFF) * sc + 20 - x0, (J.SH - np.asarray(y, float)) * sc + 880 - y0 + (off if b else 0)], -1)
        fold = np.where(back, 1, -1) * (np.interp(np.abs(X), np.linspace(0, .62, 40), J.shoulder(np.linspace(0, .62, 40))) - np.where(back, Yb, Yf)); big = dye((int(.9 * sc), int(1.3 * sc)), rng, (144, 72, 55), (166, 96, 75), (114, 52, 42), sc); c = np.stack([map_coordinates(big[..., i], [(fold + .45) * sc, (X + .65) * sc], order=1, mode='nearest') for i in range(3)], -1); wh, wt = weave(sh, rng, 1.15); hh = wh + .32 * ridged(sh, .016 * sc, rng) * .8 + .5 * coarse(sh, (.03 * sc, .02 * sc), rng) * .35
        lines = []
        for b in (0, 1):
            for s in (1, -1): lines.append(px([s * .214, s * .205, s * .222], [J.shoulder(.214), 1.26, 1.15], b))
        lines.append(px([0, 0], [1.335, 1.02], 1)); G = np.zeros(sh)
        for p in lines: h, d = seam(sh, p, sc); hh = hh + h; G = np.maximum(G, d)
        path, side = neck_path(1, .082); e = path[-1]
        # the overlapping front: the left panel lies on top, its edge runs from the end of the collar to the hem
        ed = px([e[0] - .004, e[0] - .012, e[0] - .010], [e[1] + .01, 1.12, 1.03], 0); xe = np.interp(yy, ed[:, 1], ed[:, 0]); d = (xx - xe) / sc; on = (yy > ed[0, 1]) & (yy < ed[-1, 1] + 40) & ~(yy + y0 - 880 > off + (J.SH - 1.30) * sc); on = (yy > ed[0, 1]) & (yy < (J.SH - 1.03) * sc + 880 - y0)
        ramp = smooth(yy, ed[0, 1], ed[0, 1] + .010 * sc) * np.exp(-np.maximum(d, 0) / .035); hh = hh + np.where(on, 1.9 / (1 + np.exp(np.clip(-d / .00045, -40, 40))) * ramp, 0); at.ao[sl] = np.where(on & m & (d < .0008), at.ao[sl] * (1 - .55 * np.exp(-np.maximum(-d, 0) / .004)), at.ao[sl]); G = np.where(on, np.maximum(G, np.exp(-(d / .0016) ** 2)), G)
        s2 = px([.036, .040], [1.19, 1.03], 0); h, d2 = seam(sh, s2, sc); hh = hh + h; G = np.maximum(G, d2)
        for p in (px([e[0] + .004, e[0] - .004], [e[1], 1.03], 0),): st, g = stitch(sh, p, sc); c = mix(c, (96, 44, 36), st * .7); hh = hh + .18 * st - .12 * g
        for b in (0, 1): st, g = stitch(sh, px([-.24, .24], [J.HEM + .020 - b * .026] * 2, b), sc); c = mix(c, (100, 46, 38), st * .6); hh = hh + .15 * st - .16 * g
        # wear: lighter along the shoulders, upper arms and elbows, darker grime towards the cuffs and hem
        Y = np.where(back, Yb, Yf); up = smooth(Y, 1.30, 1.36); cuf = smooth(np.abs(X), .44, .60); el = np.exp(-(((np.abs(X) - .47) / .07) ** 2 + ((Y - 1.26) / .05) ** 2)); n = fbm(sh, .03 * sc, rng, 4)
        c = mix(c, (176, 112, 90), np.clip(.34 * up + .30 * el + .06 * n * up, 0, .6)); c = mix(c, (96, 58, 46), np.clip(cuf * (.26 + .14 * n), 0, .5)); c = mix(c, (92, 46, 38), G * .45)
        # a small patch on her right sleeve
        pc = px([-.40, -.335, -.330, -.396, -.40], [1.300, 1.294, 1.236, 1.240, 1.300], 0); c, hh = patch(sh, c, hh, pc, sc, (132, 84, 70), rng, (188, 160, 130))
        c = c * (1 + .040 * wt + 0 * n)[..., None]
    elif k in ('chima', 'apron', 'under'):
        sc = q.sc; L = (yy + y0 - (q.uv0y)) / sc; X = (xx + x0 - q.uv0x) / sc; tot = q.length; bot = tot - L; n = fbm(sh, .05 * sc, rng, 5)
        if k == 'chima': c = dye(sh, rng, (76, 92, 116), (98, 113, 134), (57, 71, 95), sc, .75, .13); wh, wt = weave(sh, rng, 1.25); amp = (.55, .45); seams = [.36 * i for i in range(1, 7)]
        elif k == 'apron': c = dye(sh, rng, (178, 163, 134), (198, 185, 158), (152, 135, 107), sc, .8, .08); wh, wt = weave(sh, rng, 1.4); amp = (.40, .40); seams = [q.width / 2]
        else: c = dye(sh, rng, (196, 187, 166), (210, 202, 184), (172, 160, 138), sc, .7, .08); wh, wt = weave(sh, rng, 1.1); amp = (.6, .5); seams = [.5, 1., 1.5]
        # creases: long soft ones along the drop, crumples everywhere
        hh = wh + amp[0] * ridged(sh, .013 * sc, rng, (3.2, 1)) + amp[1] * ridged(sh, .020 * sc, rng) * .7
        G = np.zeros(sh)
        for s in seams: h, d = seam(sh, [[s * sc + q.uv0x - x0, 0], [s * sc + q.uv0x - x0, H]], sc); hh = hh + h; G = np.maximum(G, d)
        # hem: folded edge, stitches
        yh = (tot - .022) * sc + q.uv0y - y0; st, g = stitch(sh, [[0, yh], [W, yh + 1]], sc); hh = hh + .5 * smooth(-bot, -.0225, -.0205) + .15 * st - .22 * g
        thread = dict(chima=(150, 150, 146), apron=(150, 128, 98), under=(170, 158, 136))[k]; c = mix(c, thread, st * .75)
        c = mix(c, c.mean((0, 1)) * .72, G * .4)
        d = np.clip(smooth(-bot, -(.20 if k == 'chima' else .16), -.005) ** 1.6 * (.62 + .22 * n), 0, .80) if k != 'apron' else np.clip(smooth(-bot, -.10, 0) * (.20 + .1 * n), 0, .4); c = mix(c, DUST * (.92 if k == 'chima' else 1.), d); rgh += .05 * d
        if k == 'chima':
            c = mix(c, (120, 132, 148), np.clip(.13 * n + .05, 0, .3)); pc = np.array([[.16, .74], [.262, .748], [.258, .846], [.155, .838], [.16, .74]]) * sc + [q.uv0x - x0, q.uv0y - y0]; c, hh = patch(sh, c, hh, pc, sc, (88, 98, 112), rng, (168, 162, 150))
        if k == 'apron':
            s1 = stains(sh, rng, 9, sc, .012, .05, (.25, .2, .8, .8)); s2 = stains(sh, rng, 5, sc, .03, .075, (.2, .35, .85, .95)); wipe = np.clip(fbm(sh, .05 * sc, rng, 4, aspect=(1.7, 1)) * .5 + .15, 0, 1) * np.exp(-(((X - q.width * .5) / .17) ** 2 + ((L - .30) / .13) ** 2))
            c = mix(c, (128, 98, 62), s1 * .52); c = mix(c, (146, 122, 88), s2 * .5); c = mix(c, (112, 98, 80), wipe * .50); rgh -= .10 * s1
            for a in (.012, q.width - .012): st, g = stitch(sh, [[a * sc + q.uv0x - x0, 0], [a * sc + q.uv0x - x0, H]], sc); hh = hh + .15 * st - .2 * g; c = mix(c, thread, st * .7)
            pc = np.array([[.12, .40], [.205, .408], [.198, .492], [.116, .486], [.12, .40]]) * sc + [q.uv0x - x0, q.uv0y - y0]; c, hh = patch(sh, c, hh, pc, sc, (162, 140, 108), rng, (112, 88, 62))
        c = c * (1 + (.040 if k != 'chima' else .055) * wt)[..., None]
    elif k in ('git', 'dongjeong', 'cuff', 'goreum', 'sock'):
        sc = dict(git=1100, dongjeong=1000, cuff=1000, goreum=690, sock=900)[k]; base = dict(git=((122, 58, 48), (146, 80, 64), (98, 44, 38)), dongjeong=((206, 198, 180), (218, 212, 198), (180, 166, 142)), cuff=((192, 180, 156), (206, 196, 176), (164, 148, 120)), goreum=((86, 46, 48), (108, 66, 64), (66, 34, 38)), sock=((196, 188, 170), (210, 204, 190), (170, 158, 136)))[k]
        c = dye(sh, rng, *base, sc, .8, .04); wh, wt = weave(sh, rng, 1.); hh = wh + (.30 if k != 'dongjeong' else .08) * ridged(sh, .010 * sc, rng) * .7; v = yy / H; n = fbm(sh, .02 * sc, rng, 4); c = c * (1 + .035 * wt)[..., None]
        if k in ('git', 'dongjeong'): c = mix(c, base[0], 1 - smooth(xx, 12, 90))            # both halves meet in one tone at the nape
        if k == 'dongjeong': c = mix(c, (150, 126, 98), np.clip((1 - smooth(v, 0, .45)) * (.32 + .12 * n), 0, .5)); rgh -= .06
        if k == 'git': st, g = stitch(sh, [[0, H * .86], [W, H * .86]], sc); hh = hh + .12 * st - .1 * g; c = mix(c, (84, 40, 34), st * .6)
        if k == 'cuff': c = mix(c, (130, 108, 82), np.clip(np.exp(-((v - .42) / .13) ** 2) * (.30 + .14 * n), 0, .5)); st, g = stitch(sh, [[0, H * .90], [W, H * .90]], sc); hh = hh + .15 * st - .15 * g; c = mix(c, (150, 130, 100), st * .6)
        if k == 'goreum': st, g = stitch(sh, [[0, H * .1], [W, H * .1]], sc); hh = hh + .1 * st
        if k == 'sock':
            Lg = xx / W; c = mix(c, DUST, np.clip(smooth(Lg, .25, 1.) * (.34 + .12 * n), 0, .6)); h, d = seam(sh, [[0, 1], [W, 1]], sc); h2, d2 = seam(sh, [[0, H - 2], [W, H - 2]], sc); hh = hh + h + h2; c = mix(c, (150, 138, 116), np.maximum(d, d2) * .5)
    elif k == 'straw':
        # twisted straw: long fibres along x, plies as diagonal waves
        f = gaussian_filter(rng.standard_normal(sh), (.6, 14)); f /= f.std(); g = gaussian_filter(rng.standard_normal(sh), (1.6, 40)); g /= g.std(); ply = np.sin((xx * .42 + yy * .55)); t = .5 * f + .5 * g
        c = np.array([168, 137, 86.]) + t[..., None] * np.array([17, 16, 13.]); c = mix(c, (112, 86, 52), np.clip(-ply * .35 + .12, 0, .5)); n = fbm(sh, 14, rng, 3); c = mix(c, (118, 98, 72), np.clip(.18 + .16 * n, 0, .5)); hh = .55 * ply + .22 * f; sc = 900; rgh[:] = .84
    at.col[sl] = np.where(m[..., None], c, at.col[sl]); at.rgh[sl] = np.where(m, rgh, at.rgh[sl]); at.detail(q.box, hh, sc, m)


def patch(sh, c, hh, poly, sc, colour, rng, thread):
    """a mended place: darker or paler scrap with a raised edge and visible stitches"""
    from PIL import ImageDraw
    im = Image.new('L', (sh[1] * 2, sh[0] * 2)); ImageDraw.Draw(im).polygon([(x * 2, y * 2) for x, y in poly], fill=255); a = np.asarray(im.resize((sh[1], sh[0]), Image.BOX)) / 255.; wob = coarse(sh, (6, 6), rng) * .06; a = np.clip((gaussian_filter(a, 1.2) + wob * (gaussian_filter(a, 3) > .05) - .5) * 3 + .5, 0, 1)
    p = dye(sh, rng, colour, np.array(colour) * 1.12, np.array(colour) * .84, sc, .8, .03); c = mix(c, 0, 0 * a); c = c * (1 - a[..., None]) + p * a[..., None]; ctr = poly[:-1].mean(0); inner = ctr + (poly - ctr) * .90; st, g = stitch(sh, inner, sc, .0085, .5, .0013); rim = np.clip(gaussian_filter(a, .003 * sc) * (1 - a) * 2.5, 0, 1)
    c = mix(c, np.array(colour) * .6, rim * .45); return mix(c, thread, st * .85), hh + .75 * a + .22 * st - .30 * g


def bake_cloth(w, ps, extra, only=None):
    """ps: pieces; extra: other solids (body, hair) that shadow the cloth"""
    at = Atlas(); V, T = solid([q for q in ps]); o = len(V); V = np.concatenate([V, extra[0]]); T = np.concatenate([T, extra[1] + o]); rays = Rays(V, T); U = solid([q for q in ps if q.name[:4] not in ('cuff', 'jack', 'tail', 'loop', 'knot')]); calm = Rays(*U); rng = np.random.default_rng(20)
    for q in ps:
        if q.kind in ('chima', 'apron', 'under') and not hasattr(q, 'uv0x'): q.uv0x, q.uv0y = q.Huv.min(0); q.width, q.length = np.ptp(q.Huv, axis=0) / q.sc
        q.box = at.bake(q, rays, calm=calm if q.kind in ('apron', 'chima') else None)
        if q.area.any(): paint(at, q, rng)
        print('baked', q.name, q.box, flush=True)
    at.finish(); return at


def wood(n=256):
    """dark, hand-polished wood of the hair pin: grain along u"""
    rng = np.random.default_rng(6); sh = (n // 2, n); g = gaussian_filter(rng.standard_normal(sh), (1.3, 34), mode='wrap'); g /= g.std(); f = gaussian_filter(rng.standard_normal(sh), (.6, 9), mode='wrap'); f /= f.std(); c = np.array([96, 62, 40.]) + (.6 * g + .4 * f)[..., None] * np.array([15, 11, 8.]); wear = smooth(np.abs(np.linspace(-1, 1, n)), .55, 1.)[None, :, None]; c = c + wear * 14
    gy, gx = np.gradient(.35 * f + .3 * g); nn = np.stack([-gx * .5, gy * .5, np.ones(sh)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); u8 = lambda x: Image.fromarray(np.clip(x, 0, 255).round().astype(np.uint8))
    return dict(color=u8(c), normal=u8(nn * 127.5 + 127.5), orm=u8(np.stack([np.ones(sh) * 255, 118 + 14 * g, 0 * g], -1)))

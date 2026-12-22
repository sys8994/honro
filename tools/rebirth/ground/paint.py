"""Texture-space painter: turns baked scan passes into one coherent palette (cool granite, lichen, moss, damp soil)."""
from common import *
TEX = SRC + '/tex'
_c = {}


def tex(name, kind='diffuse', px_m=512, size=None):
    """tile map resampled to px_m; returns array, metres per tile"""
    k = (name, kind, px_m)
    if k not in _c:
        import json; meta = json.load(open(SRC + '/textures.json')).get(name, {}); dim = (meta.get('dimensions') or [2000])[0] / 1000 if size is None else size
        p = glob.glob(f'{TEX}/{name}/{kind}.*') or glob.glob(f'{WORK}/acg/{name}/*_{dict(diffuse="Color", displacement="Displacement")[kind]}.jpg')
        im = Image.open(p[0]); n = int(min(2048, max(64, round(dim * px_m)))); im = im.convert('RGB') if kind == 'diffuse' else im.convert('I;16') if im.mode.startswith('I') else im.convert('L')
        a = np.asarray(im, np.float32); a = a / (65535 if a.max() > 260 else 255); a = resize(a, n, n); _c[k] = (lin(np.clip(a, 0, 1)) if kind == 'diffuse' else a, dim)
    return _c[k]


def samp(a, u, v):
    h, w = a.shape[:2]; x, y = (u % 1) * w, (v % 1) * h; x0, y0 = np.floor(x).astype(int) % w, np.floor(y).astype(int) % h; fx, fy = (x - np.floor(x)), (y - np.floor(y)); x1, y1 = (x0 + 1) % w, (y0 + 1) % h
    if a.ndim == 3: fx, fy = fx[:, None], fy[:, None]
    return (a[y0, x0] * (1 - fx) + a[y0, x1] * fx) * (1 - fy) + (a[y1, x0] * (1 - fx) + a[y1, x1] * fx) * fy


def triplanar(tx, P, N, seed=0, scale=1.):
    """P metres (blender axes, z up), N unit normals"""
    a, dim = tx; w = np.abs(N) ** 5; w /= w.sum(1, keepdims=True); o = np.random.default_rng(seed).random(6); d = dim * scale; e = (lambda q: q[:, None]) if a.ndim == 3 else (lambda q: q)
    return samp(a, P[:, 1] / d + o[0], -P[:, 2] / d + o[1]) * e(w[:, 0]) + samp(a, P[:, 0] / d + o[2], -P[:, 2] / d + o[3]) * e(w[:, 1]) + samp(a, P[:, 0] / d + o[4], P[:, 1] / d + o[5]) * e(w[:, 2])


def mblur(x, m, s):
    """blur inside mask"""
    k = ndi.gaussian_filter(m.astype(np.float32), s); g = (lambda q: ndi.gaussian_filter(q * m, s) / np.maximum(k, 1e-3)); return g(x) if x.ndim == 2 else np.stack([g(x[..., i]) for i in range(x.shape[2])], -1)


def srgb8(*c): return lin(np.array(c, np.float32) / 255)


def paint(res, ids, density, opt):
    """res: baked maps; density px/m of the atlas; opt[i] dict per stone: tone, moss, lichen, soil(height or None), seed, scan (chroma kept), wet. returns colour(linear), normal, rough"""
    S = ids.shape[0]; m = ids >= 0; I = ids[m]; P = res['pos'][m].astype(np.float32); W = res['wn'][m]; W = W / np.maximum(np.linalg.norm(W, axis=1, keepdims=True), 1e-4); AO = np.clip(res['ao'][m].mean(1), 0, 1)
    g = lambda k, d=0.: np.array([opt[i].get(k, d) for i in range(len(opt))], np.float32)[I]
    off = np.array([[3.7 * i, 1.9 * i, .77 * i] for i in range(len(opt))], np.float32)[I]; Q = P + off * (1 - 0) ; n0, n1, n2 = Noise(1), Noise(2), Noise(3)
    full = lambda x: (lambda f: (f.__setitem__(m, x), f)[1])(np.zeros((S, S) + x.shape[1:], np.float32))
    # smooth macro normal decides where moss and snow-like deposits can sit
    Wm = mblur(full(W), m, density * .025)[m]; Wm /= np.maximum(np.linalg.norm(Wm, axis=1, keepdims=True), 1e-4); AOl = mblur(full(AO), m, density * .03)[m]
    # ---- base rock from the scan: remove baked light, unify hue
    A = res['color'][m]; L = lum(A); lo = mblur(full(L), m, density * .10)[m]; md = np.array([np.median(L[I == i]) if (I == i).any() else 1 for i in range(len(opt))], np.float32)[I]
    rel = (L / np.maximum(lo, .004)) ** .85 * (lo / md) ** .30; ch = A / np.maximum(L, .004)[:, None]; tone = np.array([lin(np.array(o['tone'], np.float32) / 255) for o in opt], np.float32)[I]; keep = g('scan', .16)[:, None]
    base = tone * np.clip(rel, .25, 2.6)[:, None] * (1 + (np.clip(ch, .3, 2.2) - 1) * keep)
    wood = g('wood')[:, None]; base0 = base * np.clip(rel, .3, 2.4)[:, None] ** .1
    st_ = g('strata')[:, None]; d1 = triplanar(tex('rock_face_03', px_m=700), Q, Wm, 1, .8)
    if st_.max() > 0:                               # bedded schist: horizontal strata photo, tilted a little
        Qs = Q + np.stack([0 * Q[:, 0], 0 * Q[:, 0], .06 * P[:, 0] - .04 * P[:, 1]], 1); d2 = triplanar(tex('cliff_side', px_m=700), Qs, Wm, 5, .62); hs = triplanar(tex('cliff_side', 'displacement', 700), Qs, Wm, 5, .62); d1 = d1 * (1 - st_) + d2 * (d1.mean() / d2.mean()) * st_
    dl = lum(d1); base *= np.clip(dl / dl.mean(), .4, 2)[:, None] ** (.45 + .25 * st_)
    grain = n0(Q, 210.) * .6 + n1(Q, 390.) * .4; base *= (1 + .34 * (grain - .5))[:, None]                    # feldspar / mica speckle
    warm = smooth(n1.fbm(Q, 1.6, 4), .50, .68) * g('warm', .5); base *= 1 + warm[:, None] * (np.array([1.16, .99, .80]) - 1)
    streak = smooth(n2.fbm(Q * np.array([1, 1, .16]), 7., 4), .48, .72) * smooth(1 - Wm[:, 2], .35, .9); base *= (1 - .34 * streak * g('streak', 1.))[:, None]
    cav = 1 - smooth(AO, .35, .92); base *= (1 - .45 * cav)[:, None] * (1 + cav[:, None] * (np.array([1.06, 1., .90]) - 1))         # dirt in cracks
    h = (0 if st_.max() == 0 else .016 * (hs - .5) * st_[:, 0] * (1 - np.abs(Wm[:, 2]))) - .0022 * (1 - np.clip(dl / dl.mean(), .3, 1.6)); rough = np.full(len(I), .86, np.float32) - .06 * (rel - 1).clip(-1, 1)
    # ---- crustose lichen from the lichen-covered rock photo: keep only its pale and yellow-green crusts
    lt = triplanar(tex('mossy_rock', px_m=700), Q, Wm, 2, .55); ll = lum(lt); yel = (lt[:, 1] / np.maximum(lt[:, 2], .004)); pal = smooth(ll, .16, .30); yg = smooth(yel, 1.7, 3.0); zone = smooth(n2.fbm(Q, 2.1, 4), .56 - .20 * g('lichen', .5), .74 - .12 * g('lichen', .5)) * smooth(Wm[:, 2], -.35, .35)
    lk = np.clip(np.maximum(pal, yg * .9), 0, 1) * zone; lc = np.where((yg > .5)[:, None], srgb8(134, 132, 84), srgb8(158, 160, 148)) * np.clip(ll / .22, .55, 1.5)[:, None]; base = base * (1 - .8 * lk[:, None]) + lc * .8 * lk[:, None]; h = h + .0012 * lk; rough = rough + .06 * lk
    base = base * (1 - wood) + base0 * wood * (1 - .30 * cav)[:, None]; h = h * (1 - wood[:, 0]); rough = rough * (1 - wood[:, 0]) + .88 * wood[:, 0]
    # ---- moss cushions on top faces, in cracks and near the ground
    mt = triplanar(tex('Moss001', px_m=700, size=.55), Q, Wm, 3); md_ = triplanar(tex('Moss001', 'displacement', 700, .55), Q, Wm, 3); nz = n0.fbm(Q, 2.3, 5); fine = n1.fbm(Q, 26., 3)
    cover = Wm[:, 2] * .95 + 1.35 * (nz - .5) * 2 + .9 * (1 - AOl) + .28 * (fine - .5) + .5 * np.exp(-np.maximum(P[:, 2], 0) / .16); t = 1.62 - 1.05 * g('moss', .5)
    cov = cover + .42 * (md_ - .5) + .20 * (n2.fbm(Q, 70., 2) - .5); mk = smooth(cov, t - .02, t + .05); mk = np.maximum(mk, .85 * smooth(cov, t - .24, t - .10) * smooth(n0.fbm(Q, 38., 2), .56, .66)); thick = smooth(cover, t - .05, t + .5); ml = lum(mt); v = n2.fbm(Q, 4.5, 3)[:, None]; tip = smooth(md_, .35, .75)[:, None] * (.35 + .65 * thick[:, None])
    mc = srgb8(66, 74, 38) * (1 - tip) + srgb8(112, 114, 56) * tip; mc = mc * (1 - .75 * smooth(v, .55, .72)) + srgb8(104, 90, 52) * (.6 + .6 * tip) * .75 * smooth(v, .55, .72); mc = mc * np.clip(ml / ml.mean(), .35, 2.2)[:, None] ** .8
    mc = mc * .75 + .25 * mt * (srgb8(86, 90, 48).sum() / mt.mean(0).sum()); edge = np.clip(1 - np.abs(cover - t) / .14, 0, 1) * (1 - mk); base *= (1 - .30 * edge)[:, None]      # damp rim
    base = base * (1 - mk[:, None]) + mc * mk[:, None]; h = h * (1 - .7 * mk) + mk * (.007 + .013 * thick + .011 * (md_ - .5)); rough = rough * (1 - mk) + .95 * mk
    # ---- damp soil splash and caught needles near the ground
    sh = g('soil', .10); so = smooth(sh + .16 * (n1.fbm(Q, 5., 4) - .5) * 2 - P[:, 2], -.05, .09) * (sh > -.5); st = triplanar(tex('forrest_ground_01', px_m=600), Q, Wm, 4); sl = lum(st); sc = srgb8(74, 61, 49) * np.clip(sl / sl.mean(), .35, 2)[:, None]
    base = base * (1 - .82 * so[:, None]) + sc * .82 * so[:, None]; h = h + .002 * so * (sl / sl.mean() - 1); wet = smooth(sh + .35 - P[:, 2], 0, .4) * g('wet', .5); base *= (1 - .25 * wet)[:, None]; rough = rough - .12 * wet * (1 - mk)
    pk = g('pocket')
    if pk.max() > 0:                                # soil and litter caught on ledges
        nn = n2.fbm(Q, 1.9, 4) + .22 * (n1.fbm(Q, 17., 3) - .5); po = smooth(Wm[:, 2] + .9 * (nn - .5) + .35 * (1 - AOl), 1.06, 1.16) * pk * (1 - .55 * mk); lt2 = triplanar(tex('forest_leaves_04', px_m=600), Q, Wm, 6); lh = triplanar(tex('forest_leaves_04', 'displacement', 600), Q, Wm, 6); ll2 = lum(lt2)[:, None]
        pc = (lt2 * .55 + ll2 * .45 * np.array([1.12, 1, .84])) * (srgb8(96, 78, 56).sum() / lt2.mean(0).sum()); base = base * (1 - po[:, None]) + pc * po[:, None]; h = h * (1 - .6 * po) + po * (.010 + .014 * lh); rough = rough * (1 - po) + .95 * po
    # ---- normals: scan normal + gradient of the painted height
    H = full(h); fil = dilate_fill(H, m); gy, gx = np.gradient(ndi.gaussian_filter(fil, .5)); k = density; T = res['normal'] * 2 - 1; flat = (1 - .55 * mk); nx = T[..., 0][m] * flat * 1.12 - np.clip(gx[m] * k, -1.2, 1.2); ny = T[..., 1][m] * flat * 1.12 + np.clip(gy[m] * k, -1.2, 1.2); nzz = np.maximum(T[..., 2][m], .15)
    Nn = np.stack([nx, ny, nzz], 1); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True); C = np.clip(base, .012, .62)
    for i in range(len(opt)): q = I == i; print('   stone', i, 'mean sRGB', np.round(srgb(C[q].mean(0)) * 255).astype(int), 'moss %.2f' % mk[q].mean()) if q.any() else None
    col, nor, rou = dilate_fill(full(C), m), full(Nn), dilate_fill(full(rough), m); nor = dilate_fill(nor, m); return col, nor, rou


def write_set(prefix, col, nor, rou, orm_size=1024):
    save(f'{TMP}/{prefix}_color.png', srgb(col)); save(f'{TMP}/{prefix}_normal.png', nor * .5 + .5); r = resize(rou, orm_size, orm_size); save(f'{TMP}/{prefix}_orm.png', np.dstack([np.ones_like(r), np.clip(r, .45, 1), np.zeros_like(r)]))
    return [f'{TMP}/{prefix}_{k}.png' for k in ('color', 'normal', 'orm')]

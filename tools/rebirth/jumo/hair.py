"""Hair: swept sheet from the centre parting and hairline to a low coiled bun (쪽진머리), loose locks, wisps, wooden 비녀.
Built around the unposed head, moved to pose space with the head joint. Procedural strand atlas 2048 x 1024."""
import os, sys
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, gaussian_filter1d
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *

C0 = np.array([0, 1.545, .02]); HW, HH = 2048, 1024
# strand families: (sagittal angle phi, lateral angle lam) in degrees from the start (parting / hairline) to the rim of the bun
a_ = lambda az, el: (np.degrees(np.arctan2(np.sin(np.radians(el)), np.cos(np.radians(el)) * np.cos(np.radians(az)))), np.degrees(np.arcsin(np.cos(np.radians(el)) * np.sin(np.radians(az)))))   # azimuth, elevation
GUIDES = [((142, -3), (156, -3), (169, -3), (182, -3), (193, -2)),
          ((124, -1), (131, 13), (145, 24), (165, 22), (194, 7)),
          ((100, 0), (104, 24), (119, 44), (149, 42), (196, 11)),
          ((60, 0), (66, 27), (84, 54), (134, 58), (199, 16)),
          ((29, 0), a_(27, 28), a_(54, 22), a_(104, 12), a_(160, -18)),
          (a_(31, 24.5), a_(44, 21), a_(62, 13), a_(107, 4), a_(160, -21)),
          (a_(51, 10), a_(59, 7), a_(74, 3), a_(109, -3), a_(161, -24)),
          (a_(65, -11), a_(72, -8), a_(86, -6), a_(113, -10), a_(163, -26)),
          (a_(100, -27), a_(113, -26), a_(130, -25), a_(148, -25), a_(166, -27)),
          (a_(112, -48), a_(125, -44), a_(141, -39), a_(156, -34), a_(170, -28)),
          (a_(143, -55), a_(150, -49), a_(159, -42), a_(167, -35), a_(175, -28)),
          (a_(183, -58), a_(183, -51), a_(183, -43), a_(183, -36), a_(183, -29))]
KEY = np.array([0, .9, 1.8, 2.8, 3.8, 4.6, 5.3, 6.0, 7.2, 8.0, 8.7, 9.3]); KEY = KEY / KEY[-1]
BUN = (199, 1.)                       # bun centre on the head (phi), distance factor


def direction(phi, lam):
    p, l = np.radians(phi), np.radians(lam); return np.stack([np.sin(l), np.cos(l) * np.sin(p), np.cos(l) * np.cos(p)], -1)


def sheet(ry, K, R, side, rng):
    """K strands x R points on the raised hair surface"""
    g = np.array(GUIDES, float); k = np.linspace(0, 1, K); t = np.linspace(0, 1, g.shape[1]); D = direction(g[..., 0], g[..., 1])
    a = PchipInterpolator(KEY, D, axis=0)(k); s = np.linspace(0, 1, R) ** .92; d = CubicSpline(t, a, axis=1)(s) if R else a; d /= np.linalg.norm(d, axis=-1, keepdims=True)
    d[..., 0] = d[..., 0] * side; o = np.broadcast_to(C0, d.shape).reshape(-1, 3); e = d.reshape(-1, 3) + [side * .004, 0, 0]; e /= np.linalg.norm(e, axis=1, keepdims=True); far = ry.cast(o + e * .22, -e, 0, .22)[0]; r = (.22 - far).reshape(K, R)
    r = gaussian_filter(r, (1.2, .8), mode='nearest')
    kk, ss = np.meshgrid(k, s, indexing='ij'); part = 1 - smooth(kk, KEY[4] - .02, KEY[4] + .10); nape = smooth(kk, KEY[7], KEY[8])
    lift = (.0030 + .0105 * smooth(ss, 0, .42) + .004 * (1 - smooth(kk, KEY[0], KEY[1]))) * part + (.0002 + .0140 * smooth(ss, .0, .42)) * (1 - part) * (1 - nape) + (.0016 + .0085 * smooth(ss, 0, .5)) * nape
    lift *= (1 - .35 * smooth(ss, .75, 1.)) * (1 - .62 * np.exp(-((kk - KEY[7]) / .075) ** 2))
    # clumps: hair gathers in soft locks that run along the strands
    x = kk * 46 + side * 3; env = smooth(ss, .04, .3) * (1 - .3 * smooth(ss, .8, 1)); wav = gaussian_filter1d(rng.standard_normal(K), 1.1); wav /= np.abs(wav).max(); w2 = gaussian_filter1d(rng.standard_normal(K), 3.5); w2 /= np.abs(w2).max()
    lift += env * (.0026 * wav[:, None] + .0034 * w2[:, None] * np.sin(ss * 3 + 1))
    return C0 + d * (r + lift)[..., None], d, kk, ss


def coil(cb, ux, uy, uz):
    """twisted knot seen from behind: a thick rope wound 1.75 turns, sinking to the middle. uz points away from the head"""
    n = 74; t = np.linspace(0, 1, n); a = 2 * np.pi * (1.78 * t) + 2.2; r = .0315 * (1 - .74 * t ** 1.15); z = .004 + .016 * np.sin(np.pi * np.clip(t * 1.1, 0, 1) * .55); q = .0165 * (1 - .22 * t) * (.55 + .45 * smooth(t, 0, .10)) * (1 - .55 * smooth(t, .93, 1.))
    line = cb + (np.cos(a) * r)[:, None] * ux + (np.sin(a) * r * 1.06)[:, None] * uy + z[:, None] * uz
    m = 14; ph = np.linspace(0, 2 * np.pi, m + 1); d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.cross(d, uz); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(u, d)
    tw = ph[None] + 5.5 * t[:, None]; rr = q[:, None] * (1 + .085 * np.cos(3 * ph[None] + 0 * t[:, None]))                      # three plies twisting along the rope
    return line[:, None] + (np.cos(tw) * rr)[..., None] * u[:, None] + (np.sin(tw) * rr * .92)[..., None] * v[:, None], t


def piece(name, G, uv, flip=False, col=None):
    P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(*G.shape[:2])); tri = tri[:, ::-1] if flip else tri
    return dict(name=name, P=P, tri=tri, uv=uv.reshape(-1, 2), N=welded_normals(P, tri), col=col)


def card(line, across, width, box, flip_v=False):
    G = ribbon(line, across, width)[:, ::1]; G = G[:, [0, 2, 3, 5]] if False else G[:, [0, 2, 5]]; R = len(line); x0, y0, x1, y1 = box; t = np.linspace(0, 1, R)
    uv = np.stack(np.broadcast_arrays(np.array([x0, x0 + (x1 - x0) * .4, x1])[None], (y0 + (y1 - y0) * t)[:, None]), -1); return G, uv


SHEET = (4, 4, 1276, 700); ROPE = (4, 716, 1276, 1012); LOCKS = [(1300 + 124 * i, 4, 1300 + 124 * i + 112, 740) for i in range(6)]; FINE = [(1700 + 86 * i, 760, 1700 + 86 * i + 74, 1016) for i in range(4)]


def build(w):
    hv = w.v0.copy(); q = hv[:, 1] > 1.42; hv[q, 0] = np.clip(hv[q, 0], -.0795, .0795); ry = Rays(hv, w.tri); rng = np.random.default_rng(11); out = []; X = w.X['head']; sheets = {}
    for sd in (1, -1):
        G, d, kk, ss = sheet(ry, 60, 21, sd, rng); x0, y0, x1, y1 = SHEET; uv = np.stack([x0 + (x1 - x0) * kk, y0 + (y1 - y0) * ss], -1); q = piece('sheet', G, uv); q['ref'] = d.reshape(-1, 3); out.append(q); sheets[sd] = (G, d)
    # bun and pin
    bd = direction(BUN[0], 0); r0 = .22 - ry.cast((C0 + bd * .22)[None], -bd[None], 0, .22)[0][0]; cb = C0 + bd * (r0 + .0045); uz = bd * .92 + np.array([0, .10, -.12]); uz /= np.linalg.norm(uz); ux = np.array([1., 0, 0]); uy = np.cross(uz, ux); uy /= np.linalg.norm(uy)
    G, t = coil(cb, ux, uy, uz); x0, y0, x1, y1 = ROPE; uv = np.stack(np.broadcast_arrays((y0 + (y1 - y0) * np.linspace(0, 1, G.shape[1]))[None], (x0 + (x1 - x0) * t)[:, None])[::-1], -1); q = piece('bun', G, uv); q['ref'] = (G - G[:, :-1].mean(1, keepdims=True)).reshape(-1, 3); out.append(q)
    # locks lying on the sheet: break up the surface
    for sd in (1, -1):
        G, d = sheets[sd]; K, R = G.shape[:2]
        for i in range(30):
            k = rng.uniform(.06, .66) * (K - 1); dk = rng.uniform(-2.2, 2.2); s0 = rng.uniform(0, .25); s1 = rng.uniform(.75, 1.); t = np.linspace(0, 1, 9); s = (s0 + (s1 - s0) * t) * (R - 1); kt = np.clip(k + dk * (t - .3) ** 2 * 2, 0, K - 1.01)
            i0, j0 = kt.astype(int), np.minimum(s.astype(int), R - 2); f, h = (kt - i0)[:, None], (s - j0)[:, None]
            sm = lambda A: (A[i0, j0] * (1 - h) + A[i0, j0 + 1] * h) * (1 - f) + (A[i0 + 1, j0] * (1 - h) + A[i0 + 1, j0 + 1] * h) * f
            L, D = sm(G), sm(d); L = L + D * (.0010 + .0020 * np.sin(np.pi * t) * rng.uniform(.4, 1.2))[:, None]; dd = np.gradient(L, axis=0); a = np.cross(dd, D); a /= np.linalg.norm(a, axis=1, keepdims=True)
            g, uv = card(L, a, rng.uniform(.014, .024), LOCKS[rng.integers(6)]); q = piece('lock', g, uv); q['ref'] = np.repeat(D, 3, 0); out.append(q)
        # fringe of short hair that hides the hard edge of the hairline
        for i, k in enumerate(np.linspace(KEY[4] - .015, KEY[7] + .02, 34)):
            kt = k * (K - 1); i0 = int(kt); f = kt - i0; row = G[i0] * (1 - f) + G[min(i0 + 1, K - 1)] * f; D = d[i0] * (1 - f) + d[min(i0 + 1, K - 1)] * f; tt = np.linspace(0, 1, 5); j = tt * 5.5; j0 = j.astype(int); h = (j - j0)[:, None]; L = row[j0] * (1 - h) + row[j0 + 1] * h; D = D[j0]
            st = L[0] - L[1]; st /= np.linalg.norm(st); L = L + D * (.0004 + .0016 * tt)[:, None]; L[0] += st * rng.uniform(.001, .004) - D[0] * .0008; dd = np.gradient(L, axis=0); a = np.cross(dd, D); a /= np.linalg.norm(a, axis=1, keepdims=True)
            g, uv = card(L, a, .0135, FINE[i % 4]); q = piece('fringe', g, uv); q['ref'] = np.repeat(D, 3, 0); out.append(q)
        # loose strands at the temple, in front of the ear and at the nape
        for i, (ph, la, ln, sw, wd) in enumerate(((*a_(20, 26), .040, .030, .005), (*a_(39, 21), .058, .024, .005), (*a_(56, 5), .066, .014, .006), (*a_(66, -10), .066, .004, .007), (*a_(69, -9), .050, -.003, .006), (*a_(122, -28), .055, .010, .008), (*a_(140, -42), .050, .008, .008), (*a_(162, -48), .042, .006, .008), (*a_(196, -48), .040, .004, .008))):
            ph += rng.uniform(-3, 3); la += rng.uniform(-4, 4); D = direction(ph, la) * [sd, 1, 1]; tt = np.linspace(0, 1, 8); r = .22 - ry.cast((C0 + D * .22)[None], -D[None], 0, .22)[0][0]; p0 = C0 + D * (r + .004)
            if False: line = p0 + D * (.006 + .010 * np.sin(tt * 2.4))[:, None] + np.array([sd * .3, -.1, -1]) * (tt * ln)[:, None]
            else:
                side = np.cross(D, [0, 1, 0]) * sd; line = p0 + np.array([0, -1., 0]) * (tt * ln)[:, None] + D * [1, 0, 1] * (.007 * np.sin(tt * 3) + .003)[:, None] + side * ((.002 + .004 * rng.random()) * np.sin(tt * rng.uniform(1.8, 3.6) + rng.uniform(-.4, .4)))[:, None] + np.array([sd * .5, 0, -.8 if i < 3 else .1]) * (sw * tt ** 1.7)[:, None]
                q = line - C0; rr = np.linalg.norm(q, axis=1); u = q / rr[:, None]; hit = .22 - ry.cast(np.tile(C0, (8, 1)) + u * .22, -u, 0, .22)[0]; line = C0 + u * np.maximum(rr, hit + .0025)[:, None]
            a = np.cross(np.gradient(line, axis=0), D); a /= np.linalg.norm(a, axis=1, keepdims=True)
            for z in range(rng.integers(3, 6)):                    # single solid strands fanning out of one root: stay crisp at any distance
                e = rng.uniform(.62, 1.05); L_ = np.stack([np.interp(tt * e, tt, line[:, c]) for c in range(3)], 1) + a * (wd * rng.uniform(-.5, .5) + wd * rng.uniform(-1.4, 1.4) * tt ** 1.6)[:, None] + D * (rng.uniform(0, .0022) * tt)[:, None]
                g = np.stack([L_ - a * (.00055 * (1 - .8 * tt) * rng.uniform(.7, 1.3))[:, None], L_ + a * (.00055 * (1 - .8 * tt))[:, None]], 1); u0 = SHEET[0] + rng.uniform(.05, .35) * 1200; uv = np.stack(np.broadcast_arrays(np.array([u0, u0 + 5])[None], (SHEET[1] + 60 + 500 * tt)[:, None]), -1); q = piece('wisp', g, uv); q['ref'] = np.tile(D, (16, 1)); out.append(q)
    for q in out:
        flip = (q['N'] * q['ref']).sum() < 0
        if flip: q['tri'] = q['tri'][:, ::-1]; q['N'] = -q['N']
        if q['name'] in ('lock', 'fringe', 'wisp'): n = q['N'] * .35 + q['ref'] * .65; q['N'] = n / np.linalg.norm(n, axis=1, keepdims=True)
    # 비녀: turned wood, tapered, with a rounded budded head on her left
    s = np.array([-.079, -.074, -.05, 0, .05, .066, .070, .0725, .077, .083, .088, .0905]); r = np.array([.0006, .0022, .0031, .0036, .0039, .0040, .0033, .0052, .0068, .0066, .0044, .0008]); a = np.linspace(0, 2 * np.pi, 11); ax = np.array([.985, .165, .03]); ax /= np.linalg.norm(ax); u = np.cross(ax, [0, 0, 1]); u /= np.linalg.norm(u); v = np.cross(ax, u)
    pc = cb + uz * .013 + uy * .004; s = CubicSpline(np.arange(12), s)(np.linspace(0, 11, 23)); r = np.maximum(PchipInterpolator(np.arange(12), r)(np.linspace(0, 11, 23)), .0006)
    G = pc + ax * s[:, None, None] + (np.cos(a)[None, :, None] * u + np.sin(a)[None, :, None] * v) * r[:, None, None] + np.array([0, -.002, 0]) * (np.sin(s * 14) ** 2)[:, None, None]
    uv = np.stack(np.broadcast_arrays(((s - s[0]) / np.ptp(s))[:, None], (a / a[-1])[None]), -1); pin = piece('pin', G, uv); 
    if (pin['N'] * (G - G[:, :-1].mean(1, keepdims=True)).reshape(-1, 3)).sum() < 0: pin['tri'] = pin['tri'][:, ::-1]; pin['N'] = -pin['N']
    for q in out + [pin]: q['P'] = q['P'] @ X[:3, :3].T + X[:3, 3]; q['N'] = q['N'] @ X[:3, :3].T
    return out, pin


# ---- strand atlas ----------------------------------------------------------------------------------------------------------

def strands(W, H, rng, n, wave=2.5, width=(1.0, 2.2), cover=True, grey=None, taper=False, edge=0., scale=1.):
    """vertical strands -> height, tint (0 dark..1 grey), alpha"""
    hgt = np.zeros((H, W)); tint = np.zeros((H, W)); al = np.zeros((H, W)); y = np.arange(H); X = np.arange(W)
    if cover: hgt += gaussian_filter(rng.random((1, W)), (0, 1.2)) * .3
    fl = gaussian_filter(rng.standard_normal((H, W)), (H / 5, 26), mode='wrap'); fl *= wave / fl.std()
    for i in range(n):
        x0 = rng.uniform(0, W); w = rng.uniform(*width); f = rng.uniform(.4, 1.6, 2); p = rng.uniform(0, 6.3, 2); z = rng.uniform(.25, 1.); g = grey(x0 / W, rng); z = max(z, .72 + .3 * rng.random()) if g > .4 else z
        if taper: c = (x0 - W / 2) * (1 - rng.uniform(.25, .8) * (y / H) ** 1.6) + W / 2
        else: c = np.full(H, x0)
        c = c + fl[:, int(np.clip(x0, 0, W - 1))] + wave * (.13 if cover else .8) * (np.sin(y / H * 6.283 * f[0] + p[0]) + .5 * np.sin(y / H * 6.283 * 2 * f[1] + p[1])); e0 = rng.uniform(-.05, edge) if edge else -1; e1 = rng.uniform(.55, 1.08) if taper else 2.; prof = np.clip((y / H - e0) / .10, 0, 1) if edge else 1.
        ww = w * np.clip((e1 - y / H) / .25, 0, 1) * prof if taper else w * np.ones(H) * prof
        lo = np.floor(c - 3).astype(int)
        for k in range(7):
            xi = lo + k; d = np.abs(xi - c) / np.maximum(ww, .05); a = np.clip(1.25 - d, 0, 1) * (ww > .15); xx = xi % W if cover else np.clip(xi, 0, W - 1); h = z * np.sqrt(np.clip(1 - d * d, 0, 1)) + z * .35
            top = (h > hgt[y, xx]) & (a > .02); hgt[y, xx] = np.where(top, h, hgt[y, xx]); tint[y, xx] = np.where(top, g, tint[y, xx]); al[y, xx] = np.maximum(al[y, xx], a)
    return hgt, tint, al


def textures(seed=4):
    rng = np.random.default_rng(seed); H = np.zeros((HH, HW)); T = np.zeros((HH, HW)); A = np.zeros((HH, HW))

    def put(box, q):
        x0, y0, x1, y1 = [int(v) for v in box]
        for D, s in zip((H, T, A), q): D[y0:y1, x0:x1] = s
    # more grey at the temples, streaks elsewhere
    streak = gaussian_filter1d(rng.random(400), 3, mode='wrap'); streak = (streak - streak.min()) / np.ptp(streak)
    def grey(u, r): a = np.exp(-((u - .52) / .13) ** 2) * .15 + .035 + .13 * max(streak[int(u * 399)] - .55, 0) * 2; return r.uniform(.55, 1.) if r.random() < a else r.uniform(0, .16)
    x0, y0, x1, y1 = SHEET; h, t, a = strands(x1 - x0, y1 - y0, rng, 3600, 2.2, (.8, 1.9), True, grey); a[:] = 1
    # ragged start along the hairline; the parting stays a clean thin line
    W, R = x1 - x0, y1 - y0; k = np.arange(W) / W; hl = smooth(k, KEY[4] - .01, KEY[4] + .02) * (1 - 0 * k); st = gaussian_filter1d(rng.random(W), .8); st = (st - .5) * 60 * hl + 26 * hl + (1 - hl) * (3 + 5 * (st - .5)); a = np.where(np.arange(R)[:, None] < st[None], 0, 1.); put(SHEET, (h, t, a))
    x0, y0, x1, y1 = ROPE; h, t, a = strands(y1 - y0, x1 - x0, rng, 760, 5, (.8, 2.), True, lambda u, r: r.uniform(.5, .95) if r.random() < .13 else r.uniform(0, .16)); put(ROPE, (h.T, t.T, a.T * 0 + 1))
    for b in LOCKS: g0 = rng.uniform(.05, .22); put(b, strands(b[2] - b[0], b[3] - b[1], rng, int(rng.integers(60, 95)), 4, (.8, 1.7), False, lambda u, r: r.uniform(.5, 1.) if r.random() < g0 else r.uniform(0, .16), True, .22))
    for b in FINE: put(b, strands(b[2] - b[0], b[3] - b[1], rng, int(rng.integers(5, 9)), 9, (1.3, 2.2), False, lambda u, r: r.uniform(.5, .9) if r.random() < .25 else r.uniform(0, .2), True, .06))
    # one solid dark spot for the lashes
    for D, v in ((T, 0), (H, .6), (A, 1)): D[SHEET[1] + 294:SHEET[1] + 307, SHEET[0] + 294:SHEET[0] + 307] = v
    dark = np.array([35, 30, 27.]); grey_ = np.array([116, 109, 101.]); hn = np.clip(H, 0, 1.3) / 1.3; col = dark + (grey_ - dark) * T[..., None] ** 1.1; col *= (.72 + .42 * hn)[..., None]
    col += rng.normal(0, 1.2, H.shape)[..., None]
    # keep colour under transparent texels
    dy, dx = np.gradient(gaussian_filter(H, .5)); s = .75; n = np.stack([-dx * s, dy * s, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    orm = np.stack([.62 + .38 * hn, .64 + .16 * (1 - hn) + .05 * T, 0 * hn], -1); u8 = lambda x: np.clip(x, 0, 255).round().astype(np.uint8)
    return dict(color=Image.fromarray(np.dstack([u8(col), u8(A * 255)]), 'RGBA'), normal=Image.fromarray(u8(n * 127.5 + 127.5)), orm=Image.fromarray(u8(orm * 255)))

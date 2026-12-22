"""Shared texture sets of the props: python textures.py [wood bark fibre granite cloth char relic]; the stones have their own script, stones.py. Output: work/props/tex/<set>_{color,normal,orm}.png"""
import sys
from texlib import *
from sheets import *


def rand_col(rng, cols, n, jitter=.05):
    cols = np.asarray(cols, np.float32)
    w = rng.dirichlet(np.ones(len(cols)) * .55, n).astype(np.float32)
    return np.clip(w @ cols * (1 + rng.normal(0, jitter, (n, 1))), 0, 1)


def end_grain(n, seed, tones, spacing=.034, centre=(.02, .03), square=False, checks=7, bark=None, stain=.4):
    """Sawn/axed end of a log. tones = (early wood, late wood, heart, weather). Returns colour, height(px), rough."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); x = (x + .5) / n * 2 - 1; y = (y + .5) / n * 2 - 1
    wob = (noise((n, n), n / 3, seed, 3, wrap=False) - .5) * .16
    X, Y = x - centre[0], y - centre[1]; th = np.arctan2(Y, X)
    lob = sum(a * np.cos(k * th + p) for k, a, p in ((2, .05, rng.uniform(0, 6)), (3, .03, rng.uniform(0, 6)), (5, .015, rng.uniform(0, 6))))
    r = np.hypot(X, Y) * (1 + lob) + wob * .35 + (noise((n, n), 9, seed + 9, 2) - .5) * .008
    # Growth rings narrow outward and vary year by year.
    edges = np.cumsum(spacing * rng.uniform(.45, 1.35, 200) * np.linspace(1.5, .7, 200)); k = np.searchsorted(edges, r)
    lo = np.r_[0, edges][k]; f = np.clip((r - lo) / (edges[np.minimum(k, 199)] - lo), 0, 1)
    late = smooth(.45, .95, f) * smooth(1.0, .97, f); shade = rng.uniform(-.06, .06, 202)[k]
    rays = noise((n, 720), (n, 1.6), seed + 3, 1); rays = ndi.map_coordinates(rays, [np.clip(r * n / 2.2, 0, n - 1), (th / np.pi * .5 + .5) * 719], order=1, mode='wrap')
    e, l, heart, w = [np.asarray(t, np.float32) for t in tones]
    c = lerp(e, l, (late * .8)[..., None]); c = lerp(heart, c, smooth(.12, .5, r)[..., None]) * (1 + shade + (rays - .5) * .13)[..., None]
    h = -late * -1.2 + (rays - .5) * 1.2 + (noise((n, n), 5, seed + 5, 2) - .5) * 1.6
    # Saw/axe marks and weather stain.
    a = rng.uniform(0, 3.1); s = noise((n, n), (n / 5, 5), seed + 6, 2, wrap=False)
    s = ndi.rotate(s, np.degrees(a), reshape=False, mode='reflect', order=1); h += (s - .5) * 3
    st = smooth(.35, .8, noise((n, n), n / 3.5, seed + 7, 5, wrap=False)) * stain; c = lerp(c, w * (.75 + .5 * noise((n, n), 12, seed + 8, 3))[..., None], st[..., None])
    R = np.hypot(x, y) if not square else np.maximum(abs(x), abs(y))
    crack = np.zeros((n, n), np.float32)
    for i in range(checks):
        t0 = rng.uniform(-np.pi, np.pi); reach = rng.uniform(.05, .7) if i else .04; wid = rng.uniform(.004, .012) * (1.7 if i == 0 else 1)
        bend = (noise((1, n), 90, seed + 20 + i, 2)[0] - .5) * .16
        d = np.angle(np.exp(1j * (th - t0 - bend[np.clip((r * n / 2.4).astype(int), 0, n - 1)]))) * np.maximum(r, .02)
        ww = wid * np.clip((r - reach) / (1.05 - reach), 0, 1) ** .7
        crack = np.maximum(crack, np.where(r > reach, smooth(1.25, .55, np.abs(d) / np.maximum(ww, 1e-4)), 0))
    c = c * lerp(1, np.array([.24, .21, .19], np.float32), crack[..., None]); h -= crack * 14
    if bark is not None:
        edge = .905 + (noise((n, n), 26, seed + 30, 3, wrap=False) - .5) * .07; b = smooth(edge - .012, edge + .012, R)
        flake = noise((n, n), 12, seed + 31, 3); c = lerp(c, np.asarray(bark, np.float32) * (.5 + .9 * flake)[..., None], b[..., None])
        h += b * (flake * 7 - 1) - smooth(.03, 0, abs(R - edge)) * 5
        c *= (1 - .35 * smooth(edge - .06, edge, R) * (1 - b))[..., None]
    else:
        c *= (1 - .3 * smooth(.88, 1., R))[..., None]
    return np.clip(c, 0, 1), h, np.clip(.86 + .08 * st - .05 * late, 0, 1)


def wood():
    N = 2048; col = ph('rough_wood', 'diffuse', (N, N)); nor = ph('rough_wood', 'nor_gl', (N, N)); arm = ph('rough_wood', 'arm', (N, N))
    C = np.zeros((N, N, 3), np.float32); M = np.zeros_like(C); M[:] = (.5, .5, 1); O = np.zeros_like(C); O[:] = (1, .9, 0)
    pad = 0
    for k, x0 in enumerate((40, 1130)):
        s = slice(k * 768, (k + 1) * 768); c = col[:, x0:x0 + 768]; g = gray(c)
        if k == 0:   # silver-grey, long exposed
            c = lerp(desat(c, .42), np.array([.60, .585, .555], np.float32) * (g / g.mean())[..., None], .30) * .93
        else:        # sheltered: browner, tighter
            c = lerp(desat(c, .12), np.array([.50, .425, .345], np.float32) * (g / g.mean())[..., None], .42) * .92
        C[:, s] = c; M[:, s] = nor[:, x0:x0 + 768]; O[:, s] = arm[:, x0:x0 + 768]
    # Eye-catching knots and gouges would repeat on every board: paint them out with clean grain from the same column.
    yy, xx = np.mgrid[0:N, 0:N]
    for cy, cx, ry, rx, sh in ((1090, 330, 190, 250, 620), (770, 690, 110, 110, -420), (1500, 540, 80, 90, 330), (120, 1090, 95, 200, 330), (105, 1270, 90, 150, 330), *((y, x, 80, 85, 430) for x, y in ((1085, 1415), (1140, 1345), (1200, 1290), (1255, 1240), (1310, 1180), (1360, 1125), (1410, 1080), (1460, 1030), (1505, 985)))):
        m = np.clip(1.6 - np.hypot((yy - cy) / ry, (xx - cx) / rx) * 1.25, 0, 1)[..., None]; m = m * m * (3 - 2 * m); m[:, 768:] = (0 if cx < 768 else m[:, 768:]); m[:, :768] = (0 if cx > 768 else m[:, :768]); m[:, 1536:] = 0
        for a in (C, M, O): a[:] = lerp(a, np.roll(a, -sh, 0), m)
    # Thin algae film and rain streaks break up the repeat.
    al = smooth(.55, .95, noise((N, N), (300, 60), 4, 5)); C = lerp(C, C * np.array([.86, .97, .74], np.float32), (al * .55)[..., None])
    C *= (0.90 + .2 * noise((N, N), (700, 40), 5, 4))[..., None]
    M[..., :2] = (M[..., :2] - .5) * 1.15 + .5
    grey = ((.52, .50, .465), (.30, .275, .245), (.40, .36, .32), (.37, .37, .34)); brown = ((.50, .43, .35), (.28, .225, .175), (.36, .28, .22), (.33, .33, .30))
    cells = [dict(tones=grey, seed=1, checks=8), dict(tones=brown, seed=2, checks=6), dict(tones=grey, seed=3, centre=(.35, 1.55), spacing=.06, square=True, checks=5), dict(tones=brown, seed=4, centre=(-.22, .18), square=True, checks=6)]
    for i, kw in enumerate(cells):
        c, h, r = end_grain(512, **kw); s = (slice(i * 512, (i + 1) * 512), slice(1536, 2048)); C[s] = c; M[s] = normal_from_height(h * 1.3, False); O[s] = orm(r)
    save('wood_color', C); save('wood_normal', M); save('wood_orm', O[::2, ::2])


def bark():
    H, W = 1024, 768; m = 128; o = (300, 260)
    crop = lambda a: tileable(tileable(a[o[0]:o[0] + H + m, o[1]:o[1] + W + m], 0, m), 1, m)
    c = crop(ph('pine_bark', 'diffuse', (2048, 2048))); n = crop(ph('pine_bark', 'nor_gl', (2048, 2048))); a = crop(ph('pine_bark', 'arm', (2048, 2048)))
    d = crop(ph('pine_bark', 'displacement', (2048, 2048), 'L')); d = (d - d.min()) / (d.max() - d.min())
    g = gray(c)[..., None]; c = lerp(c, g * np.array([1.06, .97, .88], np.float32), .52); c = c * lerp(.62, 1.22, smooth(.15, .75, d))[..., None]
    lich = smooth(.62, .86, noise((H, W), 60, 11, 5)) * smooth(.4, .7, d); c = lerp(c, np.array([.45, .47, .40], np.float32) * (.7 + .6 * noise((H, W), 6, 12, 2))[..., None], (lich * .55)[..., None])
    n2 = normal_from_height(blur(d, 1.2) * 16); n = blend_normals(n, n2)
    C = np.zeros((1024, 1536, 3), np.float32); M = C.copy(); O = C.copy(); C[:, :W], M[:, :W], O[:, :W] = c, n, orm(np.clip(a[..., 1], .72, 1))
    fresh = ((.62, .505, .36), (.44, .315, .20), (.52, .38, .255), (.40, .36, .31)); old = ((.52, .455, .365), (.34, .27, .20), (.41, .32, .24), (.34, .325, .29))
    for i, t in enumerate((fresh, old)):
        ec, eh, er = end_grain(512, seed=40 + i, tones=t, bark=(.30, .235, .185), checks=5 + 4 * i, spacing=.045, stain=.35 + .35 * i, centre=(.05 - .12 * i, .06))
        s = (slice(i * 512, (i + 1) * 512), slice(W, 1280)); C[s] = ec; M[s] = normal_from_height(eh * .9, False); O[s] = orm(er)
    # Riven face: straight pine grain with torn fibres, resin streaks.
    w = 256; src = gray(ph('rough_wood', 'diffuse', (2048, 2048)))[::2, 1300:1300 + 2 * w:2]; src = src / blur(src, 40, False); y = np.arange(1024)[:, None]; x = np.arange(w)[None].repeat(1024, 0)
    sl = noise((1024, w), (900, 26), 60, 2); fib = noise((1024, w), (120, 2.4), 61, 3); year = .5 + .5 * np.sin((x + (sl - .5) * 26 + 5 * np.sin(y / 163)) * .33)
    c = lerp(np.array([.60, .475, .325], np.float32), np.array([.45, .315, .20], np.float32), (year ** 2 * .6)[..., None]) * (.78 + .30 * fib + .14 * (src - 1))[..., None]
    c = lerp(c, np.array([.40, .37, .32], np.float32) * (.7 + .5 * fib)[..., None], (smooth(.4, .85, noise((1024, w), (240, 60), 62, 4)) * .6)[..., None])
    s = (slice(None), slice(1280, 1536)); C[s] = c; M[s] = normal_from_height(year * 2.2 + fib * 5 + sl * 14); O[s] = orm(.84 + .08 * fib)
    save('bark_color', C); save('bark_normal', M); save('bark_orm', O[::2, ::2])


STRAW = [(.66, .56, .37), (.58, .51, .37), (.74, .63, .40), (.47, .43, .34), (.55, .44, .27)]


def shade(S, k=2, base=(.12, .10, .075), occ=(4, 12), amount=.8):
    H, C, A = S.down(k); cav = np.ones_like(H)
    for s in occ: cav *= np.clip(1 - np.maximum(0, blur(H, s) - H) / s * 1.5, .25, 1)
    C = np.where(A[..., None] > .02, C / np.maximum(A[..., None], 1e-3), np.array(base, np.float32)) * lerp(1, cav, amount)[..., None]
    return H, C


def rope_band(rows=144, W=2048, seed=1):
    """Two-ply straw cord unrolled: u along the rope, rows once around the circumference."""
    rng = np.random.default_rng(seed); k = 2; h, w = rows * k, W * k; S = Splat(h, w, -40.); turns = 12; pitch = w / turns; R = h / (2 * np.pi)
    prof = lambda x, y: np.sqrt(np.clip(1 - (2 * ((y / h + x / pitch) * 2 % 1) - 1) ** 2, 0, 1)) * R * .55
    it = []; n = 4600; cols = rand_col(rng, STRAW, n)
    for i in range(n):
        L = rng.uniform(.35, .9) * pitch; x0 = rng.uniform(0, w); y0 = rng.uniform(0, h); s = rng.normal(-.12, .07)
        t = np.linspace(0, 1, 26); x = x0 + L * t; y = y0 + s * L * t + rng.normal(0, 3) * np.sin(t * 3); z = prof(x, y) + rng.uniform(-3, 3)
        fade = np.linspace(rng.uniform(.84, 1.04), rng.uniform(.80, 1.04), 26)[:, None]
        it.append((np.stack([x, y], 1), rng.uniform(5, 9), z, 2.6, cols[i] * fade, .4))
    S.fibres(it); return shade(S, base=(.42, .35, .24), occ=(4, 14), amount=.50)


def gamani_band(rows=448, W=2048, seed=2):
    """Straw sacking (가마니): fine straw weft held by twisted warp cords a hand's width apart. 1024 px/m along u, 520 px/m across."""
    rng = np.random.default_rng(seed); k = 2; h, w = rows * k, W * k; S = Splat(h, w, -20.); cords = 22; warp = w / cords; nr = 88; ph_ = h / nr; it = []
    for i in range(nr):
        tone = rng.uniform(.88, 1.08); drift = rng.normal(0, .25)
        for j in range(7):
            x = rng.uniform(-300, 0)
            while x < w:
                L = rng.uniform(300, 1100); xs = np.arange(0, L + 16, 16.) + x; off = rng.normal(0, .42); lift = np.cos(np.pi * (xs / warp + i)) * np.exp(-((((xs / warp + .5) % 1) - .5) / .16) ** 2)
                ys = (i + .5 + off * (1 - .3 * np.abs(lift)) + drift * np.sin(xs / 400 + i)) * ph_ + rng.normal(0, .9) * np.sin(xs / 70 + j)
                it.append((np.stack([xs, ys], 1), rng.uniform(3.6, 6.4), lift * 6 - abs(off) * 3 + rng.uniform(-2.2, 2.2), 2.2, rand_col(rng, STRAW, 1)[0] * tone, .12)); x += L - rng.uniform(0, 40)
    for j in range(cords):
        x0 = j * warp + rng.normal(0, 4)
        for q in range(2):
            t = np.arange(0, h + 6, 6.); it.append((np.stack([x0 + 4.5 * np.sin(t / 15 + q * np.pi + j) + 3 * np.sin(t / 170 + j), t], 1), 7.5, 5 + 3 * np.cos(t / 15 + q * np.pi + j) + 3.5 * np.cos(np.pi * (t / ph_ + j)), 3., rand_col(rng, STRAW, 1)[0] * .84, 0))
    for _ in range(150):   # broken straws standing off the surface
        x0, y0 = rng.uniform(0, w), rng.uniform(0, h); a = rng.normal(0, .3); L = rng.uniform(30, 120)
        t = np.linspace(0, 1, 8); it.append((np.stack([x0 + np.cos(a) * L * t, y0 + np.sin(a) * L * t + 5 * t * t * rng.normal()], 1), rng.uniform(3, 4.5), 9 + 4 * t, 2., rand_col(rng, STRAW, 1)[0] * 1.03, .5))
    S.fibres(it); return shade(S, base=(.37, .31, .21), occ=(3, 9), amount=.62)


ROD = [(.500, .435, .345), (.425, .370, .295), (.565, .500, .395), (.450, .425, .375), (.365, .305, .235), (.520, .420, .300)]


def basket_band(rows=320, W=2048, seed=3):
    """Bush-clover rods (싸리), weathered grey-tan, over and under split stakes."""
    rng = np.random.default_rng(seed); k = 2; h, w = rows * k, W * k; S = Splat(h, w, -26.); stake = 64 * k; nr = 20; it = []
    ys = np.cumsum(np.r_[0, rng.uniform(.72, 1.28, nr)]); ys = ys / ys[-1] * h
    for j in range(w // stake):
        for q in (-1, 1): t = np.linspace(-.1, 1.1, 40); it.append((np.stack([np.full(40, (j + .5) * stake + q * 7 + rng.normal(0, 1.5)), t * h], 1), 13, 0., 7, rand_col(rng, ROD, 1)[0] * .88, 0))
    for i in range(nr):
        x = rng.uniform(-900, 0); y, wd = (ys[i] + ys[i + 1]) / 2, ys[i + 1] - ys[i]
        while x < w:
            L = rng.uniform(700, 1900) if x + 1900 < w else w - x + rng.uniform(0, 200); xs = np.arange(0, L, 10.) + x; lift = np.cos(np.pi * (xs / stake - .5 + i)); c = rand_col(rng, ROD, 1)[0] * rng.uniform(.86, 1.10); cv = c * (1 + .08 * np.interp(xs, np.linspace(x, x + L, 9), rng.normal(0, 1, 9)))[:, None]; end = smooth(L - 150, L, xs - x)
            it.append((np.stack([xs, y + rng.normal(0, 1.2) + (rng.normal(0, 14) if rng.random() < .35 else 0) * end ** 2], 1), wd * rng.uniform(.82, 1.0), lift * 11 + rng.uniform(-2, 2) + rng.uniform(-6, 6) * end, 8, np.clip(cv, 0, 1), .16)); x += L - 50
    S.fibres(it); H, C = shade(S, base=(.17, .145, .115), occ=(3, 9), amount=.78); g = noise(H.shape, (2, 120), 5, 2); C *= (.90 + .20 * g)[..., None]; H += (g - .5) * 1.1
    return H, C


def straw_band(rows=96, W=2048, seed=4):
    rng = np.random.default_rng(seed); k = 2; h, w = rows * k, W * k; S = Splat(h, w, -20.); it = []
    for _ in range(900):
        x0, y0 = rng.uniform(0, w), rng.uniform(0, h); L = rng.uniform(200, 900); t = np.linspace(0, 1, 10); s = rng.normal(0, .04)
        it.append((np.stack([x0 + L * t, y0 + s * L * t + rng.normal(0, 5) * np.sin(3 * t)], 1), rng.uniform(5, 10), rng.uniform(-6, 8), 3, rand_col(rng, STRAW, 1)[0], .3))
    S.fibres(it); return shade(S, base=(.40, .33, .22), amount=.65)


def fibre():
    W, HH = 2048, 1024; C = np.zeros((HH, W, 3), np.float32); M = np.zeros_like(C); R = np.zeros((HH, W), np.float32)
    grime = noise((HH, W), 160, 77, 5)
    for name, fn in (('rope', rope_band), ('gamani', gamani_band), ('basket', basket_band), ('straw', straw_band)):
        y0, y1, pad = FIBRE[name]; H, c = fn(rows=y1 - y0 - 2 * pad); n = normal_from_height(H * (1. if name != 'basket' else .8))
        ext = lambda a: np.concatenate([a[-pad:], a, a[:pad]]) if pad else a
        C[y0:y1] = ext(c); M[y0:y1] = ext(n); R[y0:y1] = ext(np.clip(.93 - .25 * (1 - cavity(H, (4,))) * 0 - (.12 if name == 'basket' else .03) * gray(c), .6, 1))
    # Rain-greyed patches and dirt.
    C = lerp(C, desat(C, .75) * .86, (smooth(.45, .85, grime) * .6)[..., None])
    save('fibre_color', C); save('fibre_normal', M); save('fibre_orm', orm(R)[::2, ::2])


def granite():
    """2048 x 1024: left metre dry fine-grained granite, right metre the same stone under moss (up and north faces)."""
    N = 1024; rng = np.random.default_rng(5)
    C = np.ones((N, N, 3), np.float32) * np.array([.545, .530, .500], np.float32); C *= (.90 + .20 * noise((N, N), 200, 1, 5))[..., None]
    def flecks(scale, thr, col, a, seed):
        nonlocal C
        m = smooth(thr, thr + .10, noise((N, N), scale, seed, 2, .6)) * a; C = lerp(C, np.array(col, np.float32), m[..., None]); return m
    flecks(2.6, .58, (.64, .62, .59), .45, 2); flecks(2.4, .66, (.58, .52, .47), .35, 3); flecks(2.2, .64, (.44, .44, .435), .45, 4); bio = flecks(1.9, .76, (.25, .245, .24), .60, 5)
    # Point-chisel dressing: short parallel pecks, a slightly different slant in every patch.
    pk = np.zeros((N, N), np.float32); n = 2100; Yp, Xp = np.mgrid[-14:15, -14:15].astype(np.float32); slant = noise((N, N), 260, 12, 2)
    for y, x, a in zip(rng.integers(0, N, n), rng.integers(0, N, n), rng.uniform(.35, 1, n)):
        t = np.pi * (.25 + (slant[y, x] - .5) * .5) + rng.normal(0, .12); u = Xp * np.cos(t) + Yp * np.sin(t); v = -Xp * np.sin(t) + Yp * np.cos(t); d = a * np.exp(-(u / 8.) ** 2 - (v / 2.6) ** 2); iy, ix = (y + np.arange(-14, 15)) % N, (x + np.arange(-14, 15)) % N; pk[np.ix_(iy, ix)] = np.maximum(pk[np.ix_(iy, ix)], d)
    big = noise((N, N), 190, 6, 4); h = big * 7 - pk * 3.4 + noise((N, N), 5, 7, 3) * 1.8 - bio * .5; pits = smooth(.86, .97, noise((N, N), 12, 8, 3)); h -= pits * 4
    M = normal_from_height(h); cav = cavity(h, (4, 12)); C *= lerp(.84, 1.02, cav)[..., None]
    C = lerp(C, C * np.array([.70, .68, .63], np.float32), (smooth(.45, .9, noise((N, N), (280, 130), 9, 5)) * .7)[..., None]); och = smooth(.6, .95, noise((N, N), 150, 14, 4))[..., None]; C = lerp(C, C * np.array([1.08, .97, .80], np.float32), och * .6)
    for i, (cc, thr, a) in enumerate((((.56, .575, .51), .80, .55), ((.46, .47, .42), .84, .5), ((.64, .635, .60), .86, .6))):          # thin crustose lichen
        b = noise((N, N), 60 - i * 9, 20 + i, 5, .62); e = noise((N, N), 7, 30 + i, 3); m = smooth(thr, thr + .05, b + (e - .5) * .22) * a; C = lerp(C, np.array(cc, np.float32) * (.8 + .4 * e)[..., None], m[..., None])
    R = np.clip(.84 + .05 * pits - .08 * bio, 0, 1); fz = np.clip(.5 + 1.1 * (noise((N, N), 3.2, 42, 2) - .5) + .9 * (noise((N, N), 14, 43, 3) - .5), 0, 1)
    ms = smooth(.40, .62, noise((N, N), 150, 41, 5) * .8 + .2 * fz + (1 - cav) * .15); Cm = lerp(C * np.array([.80, .81, .72], np.float32), lerp(np.array([.155, .165, .080], np.float32), np.array([.43, .42, .20], np.float32), (fz ** 1.3)[..., None]), (ms * .94)[..., None]); Mm = normal_from_height(lerp(h, blur(ms, 5) * 10 + fz * 4.5, ms))
    save('granite_color', np.concatenate([C, Cm], 1)); save('granite_normal', np.concatenate([M, Mm], 1)); save('granite_orm', orm(np.concatenate([R, lerp(R, .97, ms)], 1))[::2, ::2])


def cloth():
    """Coarse hemp (삼베), pale so that materials can dye it. 1 tile = .26 m."""
    N = 1024; k = 2; rng = np.random.default_rng(6); w = N * k; S = Splat(w, w, -9.); it = []; n = 128; p = w / n
    tone = lambda: np.array([.80, .775, .72], np.float32) * rng.uniform(.84, 1.08) * np.array([1, rng.uniform(.98, 1.01), rng.uniform(.93, 1.02)], np.float32)
    for ax in (0, 1):
        for i in range(n):
            s = np.arange(0, w + 8, 8.); wob = np.interp(s, np.linspace(0, w, 20), np.r_[rng.normal(0, 1.4, 19), 0]); wob[-1] = wob[0]
            z = np.cos(np.pi * (s / p + i + ax - .5)) * 3.; wd = rng.uniform(.62, 1.02) * p; c = tone() * (1 + .10 * np.interp(s, np.linspace(0, w, 30), rng.normal(0, 1, 30)))[:, None]
            q = (i + .5) * p + wob; it.append((np.stack([s, q] if ax else [q, s], 1), wd, z, 3.4, np.clip(c, 0, 1), 0))
    S.fibres(it); H, C = shade(S, base=(.33, .31, .27), occ=(3, 8), amount=.8)
    fold = noise((N, N), 230, 3, 4); H2 = H * .9 + fold * 16; st = noise((N, N), 180, 9, 5)
    C = lerp(C, C * np.array([.66, .60, .50], np.float32), (smooth(.55, .95, st) * .6)[..., None]) * (.9 + .16 * fold)[..., None]
    save('cloth_color', C); save('cloth_normal', normal_from_height(H2 * .85)); save('cloth_orm', orm(np.clip(.93 - .04 * gray(C), 0, 1))[::2, ::2])


def crackle(shape, cell, seed, elong=(1, 1)):
    """Voronoi border distance (periodic): returns edge distance in px and cell id value."""
    from scipy.spatial import cKDTree
    h, w = shape; rng = np.random.default_rng(seed); ny, nx = max(2, int(h / (cell * elong[0]))), max(2, int(w / (cell * elong[1])))
    gy, gx = np.mgrid[0:ny, 0:nx]; gx = gx + .5 * (gy % 2); p = np.stack([(gy + .5 + rng.uniform(-.36, .36, gy.shape)) / ny * h, (gx + .5 + rng.uniform(-.36, .36, gx.shape)) / nx * w], -1).reshape(-1, 2)
    v = rng.random(len(p)); P = np.concatenate([p + (a * h, b * w) for a in (-1, 0, 1) for b in (-1, 0, 1)]); sc = np.array([1 / elong[0], 1 / elong[1]])
    wy = (noise(shape, 40, seed + 1, 3) - .5) * cell * .55; wx = (noise(shape, 40, seed + 2, 3) - .5) * cell * .55
    y, x = np.mgrid[0:h, 0:w]; q = np.stack([y + wy, x + wx], -1).reshape(-1, 2); d, i = cKDTree(P * sc).query(q * sc, k=2, workers=2)
    return (d[:, 1] - d[:, 0]).reshape(shape).astype(np.float32), v[i[:, 0] % len(p)].reshape(shape).astype(np.float32)


def ember(T): return np.stack([T ** .75, .36 * T ** 1.4 + .44 * T ** 4.5, .05 * T ** 2 + .32 * T ** 7], -1)


def blocks(h, w, nu, lv, seed, wob=.5):
    """Burnt wood splits along the grain, then across: distance to the nearest crack (px) and a random value per block."""
    rng = np.random.default_rng(seed); y, x = np.mgrid[0:h, 0:w].astype(np.float32); e = np.cumsum(np.r_[0, rng.uniform(.6, 1.45, nu)]); e = e / e[-1] * w; X = (x + (noise((h, w), (150, 46), seed + 1, 3) - .5) * w / nu * wob * 2) % w
    c = np.clip(np.searchsorted(e, X.ravel(), 'right') - 1, 0, nu - 1).reshape(h, w); lo, hi = e[c], e[c + 1]; du = np.minimum(X - lo, hi - X); dv = np.full((h, w), 1e3, np.float32); v = np.zeros((h, w), np.float32); yy = y + (noise((h, w), 26, seed + 2, 3) - .5) * 16
    for k in range(nu):
        q = np.cumsum(rng.uniform(.45, 1.9, int(h / lv * 1.6) + 4)) * lv - lv; s = rng.normal(0, .22); m = c == k; Y = yy[m] + (X[m] - lo[m]) * s; i = np.clip(np.searchsorted(q, Y), 1, len(q) - 1); dv[m] = np.minimum(np.abs(Y - q[i - 1]), np.abs(q[i] - Y)); v[m] = rng.random(len(q))[i]
    return np.minimum(du, dv * 1.15), v, du


def char_cells(h, w, cell, elong, seed):
    """Alligator char: uneven pillows, longer along the grain (v), wrapped around the log. Border distance (px) and id."""
    return crackle((h, w), cell, seed, (max(1., elong), 1.))


def char():
    """1024: left 3/8 a burning log unrolled (u around, glowing side in the middle; v 0 raw bark -> 1 burnt tip), next 1/8 the
    same for a split face, top right the ash bed with an alpha edge (one square metre), below it burnt end, raw end, coals."""
    N = 1024; C = np.zeros((N, N, 3), np.float32); M = C.copy(); M[:] = (.5, .5, 1); E = C.copy(); R = np.full((N, N), .85, np.float32); A = np.ones((N, N), np.float32); K = lambda *c: np.array(c, np.float32)
    def burn(h, w, nu, lv, seed, raw, rawh, face):
        t = 1 - (np.arange(h)[:, None] + .5) / h; u = (np.arange(w)[None] + .5) / w; n1 = noise((h, w), (110, 60), seed, 5); q = t + (n1 - .5) * .26; k = smooth(.20, .31, q); brown = smooth(.06, .24, q)
        d, v = char_cells(h, w, w / nu, lv / (w / nu), seed + 3); d2, v2 = char_cells(h, w, w / nu * .52, 1.15, seed + 9); g = noise((h, w), (60, 2.0), seed + 5, 3); crack = smooth(6.5, 1.2, d); fine = smooth(3.2, .4, d2) * smooth(.40, .62, noise((h, w), 70, seed + 6, 3))
        dome = np.sqrt(np.clip(d / 9, 0, 1)); H = dome * 6.5 - crack * 6 - fine * 4 + g * 2.6 + v * 3.5; c = K(.105, .100, .098) * (.82 + .26 * g + .20 * v)[..., None] * lerp(1, .62, np.maximum(crack, fine * .7))[..., None]
        up = smooth(.13, .02, u) + smooth(.87, .98, u) if not face else np.full((1, w), .35, np.float32)      # the log's top side is at the seam
        ash = smooth(8, 2.5, d) * smooth(.52, .70, noise((h, w), 30, seed + 7, 4) * .8 + .2 * smooth(.4, 1, t)) * (.25 + .75 * up); tip = smooth(.80, 1.0, t + (noise((h, w), 24, seed + 8, 4) - .5) * .26); ash = np.clip(ash + tip * .55 * (.4 + .6 * smooth(.35, .7, noise((h, w), 12, seed + 12, 3))), 0, 1)
        c = lerp(c, K(.56, .55, .535) * (.8 + .3 * g)[..., None], (ash * .72)[..., None])
        r = raw * lerp(K(1, 1, 1), K(.46, .38, .32), brown[..., None]); r = lerp(r, r * .45, (smooth(.20, .36, q) * .8)[..., None]); c = lerp(r, c, k[..., None]); H = lerp(rawh, H, k)
        under = np.exp(-((u - .5) / .19) ** 2) if not face else np.full((1, w), .52, np.float32); hot = np.exp(-((t - .74) / .20) ** 2); field = noise((h, w), 74, seed + 13, 4); heat = np.clip(smooth(.44, .70, field * .62 + .30 * under + .16 * hot - .06 + .10 * (v - .5)) * under ** .6 * smooth(.40, .56, t), 0, 1)
        flake = smooth(.42, .62, noise((h, w), (17, 11), seed + 14, 4)); T = heat * (.40 + .60 * np.exp(-d / 5.)) * (1 - .55 * flake * smooth(1.5, 5, d)) + .85 * smooth(2.8, .4, d) * smooth(.42, .62, field + .12 * hot) * smooth(.40, .58, t) * (.25 + .75 * under)
        T = np.clip(T + blur(T, 5) * .22, 0, 1) * k; c = lerp(c, K(.33, .20, .13), (T * .5)[..., None]); return c, H, ember(T), lerp(.92, .76 + .20 * ash + .08 * (1 - g), k)
    def put(x0, y0, c, H, e, r, wrap=True):
        h, w = H.shape; s = (slice(y0, y0 + h), slice(x0, x0 + w)); C[s] = c; M[s] = normal_from_height(H * .8, wrap); E[s] = e; R[s] = r
    src = ph('pine_bark', 'diffuse', (2048, 2048)); hs = ph('pine_bark', 'displacement', (2048, 2048), 'L'); w = 384; m = 60; crop = lambda a, o: tileable(a[600:600 + N, o:o + w + m], 1, m)
    b = crop(src, 420); b = lerp(b, gray(b)[..., None] * K(1.06, .97, .88), .5); bh = crop(hs, 420); bh = (bh - bh.min()) / (bh.max() - bh.min()); put(0, 0, *burn(N, w, 15, 40, 300, b * (.55 + .6 * bh)[..., None], bh * 16, False))
    w = 128; g = noise((N, w), (150, 2.4), 320, 3); yr = .5 + .5 * np.sin(np.arange(w)[None] * .42 + 5 * noise((N, w), (500, 40), 321, 2)); raw = lerp(K(.60, .475, .325), K(.44, .31, .20), (yr ** 2 * .6)[..., None]) * (.78 + .34 * g)[..., None]; put(384, 0, *burn(N, w, 4, 44, 330, raw, g * 5 + yr * 2, True))
    # Ash bed (1.64 m square): pale ash in the middle, embers, soot, then scorched and trodden earth that thins out into single clods.
    n = 512; y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x - n / 2, y - n / 2) / (n / 2) * .82; cl = noise((n, n), 27, 20, 5, .65); fi = noise((n, n), 2.4, 21, 3); lump = noise((n, n), 62, 22, 4); q = r + (lump - .5) * .16 + (cl - .5) * .07
    a = lerp(K(.52, .505, .485), K(.33, .315, .30), smooth(.35, .7, cl)[..., None]) * (.74 + .42 * fi)[..., None]; coal = smooth(.60, .68, noise((n, n), 7, 23, 3) + .16 * smooth(.30, .08, r)); a = lerp(a, K(.135, .13, .128) * (.7 + .8 * fi)[..., None], (coal * smooth(.62, .30, r))[..., None])
    a = lerp(a, K(.145, .132, .122) * (.7 + .7 * fi)[..., None], smooth(.26, .37, q)[..., None]); a = lerp(a, K(.250, .200, .156) * (.60 + .5 * fi + .35 * cl)[..., None], (smooth(.47, .68, q) * .9)[..., None]); a = lerp(a, a * K(1.18, 1.0, .86), smooth(.56, .72, q)[..., None]); dust = smooth(.60, .84, noise((n, n), 13, 27, 5)) * smooth(.10, .30, r) * smooth(.70, .45, r); a = lerp(a, K(.40, .385, .365) * (.7 + .5 * fi)[..., None], (dust * .6)[..., None])
    hot = smooth(.24, .06, r + (cl - .5) * .16); em = np.clip(hot * (.25 + .95 * smooth(.42, .72, noise((n, n), 9, 24, 3))) * (.45 + .55 * coal), 0, 1); em = np.clip(em + blur(em, 5, False) * .30, 0, 1); a = lerp(a, K(.30, .17, .11), (em * .6)[..., None])
    thin = .42 * noise((n, n), 40, 25, 4) + .32 * noise((n, n), 8, 26, 3) + .26 * noise((n, n), 90, 28, 3); lo, hi = np.percentile(thin, (4, 96)); thin = (thin - lo) / (hi - lo)
    put(512, 0, a, (lump * 9 + cl * 8 + fi * 2 + coal * 4) * lerp(1., .42, smooth(.26, .48, r)), ember(em), .97 - .2 * coal, False); A[0:n, 512:] = smooth(-.05, .05, thin - 1.02 * smooth(.50, .80, r)); A[0:n, 512:][r > .805] = 0
    ec, eh, er = end_grain(256, seed=60, tones=((.20, .18, .17), (.13, .12, .115), (.18, .16, .145), (.36, .35, .34)), checks=9, spacing=.06, stain=.4, centre=(.02, .05)); y, x = np.mgrid[0:256, 0:256]; rr = np.hypot(x - 128, y - 128) / 128; dk, _ = char_cells(256, 256, 30, 1.1, 61)
    T = np.clip(smooth(.92, .45, rr) * (.55 * np.exp(-dk / 3.) + .5 * smooth(.45, .7, noise((256, 256), 34, 62, 3))), 0, 1); put(512, 512, ec * lerp(1, .6, smooth(4, 1, dk))[..., None], eh * .5 - smooth(5, 0, dk) * 5, ember(T), er, False)
    ec, eh, er = end_grain(256, seed=41, tones=((.58, .47, .34), (.40, .29, .19), (.48, .35, .24), (.36, .33, .29)), bark=(.28, .22, .175), checks=6, spacing=.06, stain=.4); put(768, 512, ec, eh * .5, ember(ec[..., 0] * 0), er, False)
    d, v = char_cells(256, 512, 34, 1.1, 70); g = noise((256, 512), (3, 24), 71, 3); hot = smooth(.10, .02, np.abs(np.linspace(0, 1, 512) - .25) - .16)[None] * smooth(.40, .62, noise((256, 512), 30, 72, 3)); T = np.clip(hot * (.45 + .6 * np.exp(-d / 5.)), 0, 1)
    ash = smooth(.62, .8, noise((256, 512), 18, 73, 4)) * .6; put(512, 768, lerp(K(.118, .113, .110) * (.8 + .5 * g)[..., None], K(.50, .49, .475), ash[..., None]), smooth(0, 9, d) * 7 + g * 2, ember(T), .72 + .2 * ash)
    save('char_color', np.concatenate([C, A[..., None]], -1)); save('char_normal', M); save('char_emit', E); save('char_orm', orm(R)[::2, ::2])


ALL = dict(wood=wood, bark=bark, fibre=fibre, granite=granite, cloth=cloth, char=char)

if __name__ == '__main__':
    import time
    try:
        from relic import relic; ALL['relic'] = relic
    except ImportError:
        pass
    for k in sys.argv[1:] or ALL:
        t = time.time(); ALL[k](); print(k, round(time.time() - t, 1), 's', flush=True)

"""Second cloth atlas (2048 x 1152): sash, tie, collar, forearm wraps, boots, cords, tassel and wooden tag."""
from common import *
from raster import *
SW, SH = 2048, 1152
BOX = dict(sash=(0, 0, 1536, 232), tie=(0, 240, 620, 360), collar=(640, 240, 1536, 304), cord=(640, 312, 1536, 340), lash=(640, 346, 1536, 378), tassel=(1544, 264, 1700, 420), tag=(1544, 4, 1704, 256), tagside=(1712, 4, 1760, 256), bead=(1712, 264, 1776, 328), wraps=(0, 488, 700, 1070),
           boot=(708, 488, 1620, 960), sole=(708, 968, 1620, 1012), tread=(1628, 488, 1800, 900), lace=(0, 1080, 1024, 1112), thong=(0, 1118, 1024, 1146), ring=(1780, 264, 1900, 328))
def box(k, inset=1.5): x0, y0, x1, y1 = BOX[k]; return ((x0 + inset) / SW, 1 - (y1 - inset) / SH, (x1 - inset) / SW, 1 - (y0 + inset) / SH)
c8 = lambda *c: np.array(c, np.float32) / 255
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
def streaks(H, W, cy, cx, seed):
    from scipy.ndimage import zoom
    a = noise2((H, max(8, int(W * cy / cx))), cy, seed, 4); return zoom(a, (1, W / a.shape[1]), order=1)[:, :W]
def wrap_x(a, k=48):
    """make a map seamless across x by cross-fading its ends"""
    w = np.linspace(0, 1, k)[None]; b = a.copy(); b[:, :k] = a[:, :k] * w + a[:, -k:] * (1 - w); b[:, -k:] = b[:, :k][:, ::-1] * 0 + a[:, -k:]; return b
# ---------------------------------------------------------------- lacing of the boots: first and last ring, turns; x = 0 rim .. 43 toe, angle 0 = front (shared with the geometry)
LACE = (1.6, 21.8, 3.0)
lace_angle = lambda x, sg: sg * np.pi * (.06 + (np.asarray(x) - LACE[0]) / (LACE[1] - LACE[0]) * (2 * LACE[2] - .06))
band_toe = lambda a: (a, 34.5 - 2.2 * np.cos(a))                                     # (angle, x) of the strap over the toes
band_foot = lambda a, sg: (sg * a, 22.2 + 8.6 * np.clip((a + 1.7) / 3.75, 0, 1.1))         # and of the pair that comes from behind the heel and crosses over the instep
# ---------------------------------------------------------------- shared relief of the sash (also displaces its geometry); x = angle, y = 0 bottom .. 1 top
def sash_relief(H=232, W=1536):
    t = np.linspace(1, 0, H)[:, None] * np.ones((1, W)); x = np.linspace(0, 1, W)[None] * np.ones((H, 1)); a = 2 * np.pi * x
    wave = lambda s: .030 * np.sin(a + s) + .018 * np.sin(2 * a + 2.1 * s) + .010 * np.sin(5 * a + 3 * s)
    top = [(-.02, .30), (.20, .53), (.43, .80), (.72, 1.03)]; layer = np.zeros((H, W), int); h = np.zeros((H, W)); edge = np.full((H, W), 9.); loc = np.zeros((H, W))
    for k, (lo, hi) in enumerate(top):
        b0, b1 = lo + wave(k * 1.7) * (k > 0), hi + wave(k * 2.3 + 1) * (k < 3); q = (t - b0) / (b1 - b0); m = (q >= 0) & (q <= 1); lift = [.0, .0016, .0008, .0030][k] + .0042 * np.sin(np.pi * np.clip(q, 0, 1)) ** .6; new = m & (lift + .0004 * k > h - 9)
        ov = m & ((k in (1, 3)) | (h == 0)); layer[ov] = k; h[ov] = lift[ov]; e = np.minimum(q, 1 - q) * (b1 - b0); edge[ov] = e[ov]; loc[ov] = q[ov]
    return t, x, layer, h, edge, loc
if __name__ == '__main__':
    col = np.zeros((SH, SW, 3), np.float32); h = np.zeros((SH, SW), np.float32); rough = np.full((SH, SW), .85, np.float32); metal = np.zeros((SH, SW), np.float32); ao = np.ones((SH, SW), np.float32); ppm = np.full((SH, SW), 1500., np.float32)
    from PIL import Image
    from scipy.ndimage import gaussian_filter
    lin = np.asarray(Image.open(f'{SRC}/tex/rough_linen/diffuse.jpg').convert('L').resize((1024, 1024), 3), np.float32) / 255; lin = np.clip((lin - gaussian_filter(lin, 40, mode='wrap')) / lin.std(), -2.4, 2.4)
    def sl(k): x0, y0, x1, y1 = BOX[k]; return slice(y0, y1), slice(x0, x1), y1 - y0, x1 - x0
    def grid(H, W): return np.mgrid[0:H, 0:W].astype(np.float32)
    def weave(H, W, sd): r = np.random.default_rng(sd); a, b = r.integers(0, 1024, 2); return lin[np.ix_((np.arange(H) + a) % 1024, (np.arange(W) + b) % 1024)]
    def cloth(base, H, W, sd, amt=.05):
        w = weave(H, W, sd); f1, f2 = noise2((H, W), 120, sd), noise2((H, W), 26, sd + 1); return base * (1 + .11 * f1 + .07 * f2 + amt * w)[..., None], w * .00011 + f2 * .0001, .86 + .05 * f2
    dash = lambda s, p, d, w: np.exp(-(d / w) ** 2) * smoothstep(0, .12, (s / p) % 1) * smoothstep(.62, .5, (s / p) % 1)
    RED, DARK, TAN, IV = c8(112, 47, 42), c8(58, 50, 46), c8(134, 110, 84), c8(208, 194, 174)
    # sash
    ys, xs, H, W = sl('sash'); t, x, L, rel, edge, loc = sash_relief(H, W); f = wrap_x(streaks(H, W, 9, 260, 5)); f2 = wrap_x(streaks(H, W, 26, 520, 6)); c = np.zeros((H, W, 3), np.float32); hh = rel * .55 + f * .0011 + f2 * .0016; r = np.full((H, W), .85)
    for k, base in enumerate((DARK, TAN * .80, DARK * 1.08, RED)):
        cc, w, rr = cloth(base, H, W, 10 + k); m = L == k; c[m] = cc[m]; hh = hh + np.where(m, w, 0); r = np.where(m, rr, r)
    c = c * (1 + .22 * np.clip(f + .6 * f2, -.9, .9))[..., None]; sh = np.exp(-((loc) / .10) ** 2) * (L > 0); c = c * (1 - .15 * np.exp(-(edge / .010) ** 2))[..., None]
    st = dash(x * 1.02, .0056, (edge - .030) * .15, .0007); col[ys, xs] = mix(c, c * 1.24 + .01, st * .8); h[ys, xs] = hh; rough[ys, xs] = r; ao[ys, xs] = np.clip(1 - .45 * np.exp(-(edge / .035) ** 2) + .15 * f, .4, 1)
    # tie: x along, y across
    ys, xs, H, W = sl('tie'); yy, xx = grid(H, W); c, w, r = cloth(RED, H, W, 20); f = streaks(H, W, 13, 330, 21); e = np.minimum(yy, H - 1 - yy) / 1500; c = c * (1 + .20 * f)[..., None]; st = dash(xx / 1500, .0056, e - .006, .0007); c = mix(c, RED * 1.22 + .01, st * .8); c = mix(c, c8(96, 70, 52), smoothstep(.80, 1.02, xx / W + .05 * f) * .5); col[ys, xs] = c; h[ys, xs] = w + f * .0014 + st * .0003 + smoothstep(.0085, .0075, e) * .0006; rough[ys, xs] = r
    # ivory collar: x along, y across (0 = free edge at the top)
    ys, xs, H, W = sl('collar'); yy, xx = grid(H, W); c, w, r = cloth(IV, H, W, 30, .03); q = yy / 1500; f = streaks(H, W, 12, 260, 31); c = c * (1 + .05 * f)[..., None]; st = dash(xx / 1500, .0056, q - .0060, .0006); c = mix(c, IV * .80, st * .8); ln = np.exp(-((q - .0225) / .0009) ** 2); c = c * (1 - .22 * ln)[..., None]; c = mix(c, c8(168, 146, 118), smoothstep(.006, .0, q + .003 * f) * .35); col[ys, xs] = c; h[ys, xs] = w + f * .0007 - ln * .0008 + st * .0003; rough[ys, xs] = r
    for k, a_, b_, p, hb in (('cord', c8(134, 54, 46), c8(66, 27, 26), 13, .0010), ('lash', c8(112, 84, 60), c8(62, 46, 35), 9, .0008)):
        ys, xs, H, W = sl(k); yy, xx = grid(H, W); th = abs(np.sin(np.pi * (xx + yy * .55) / p)); n = noise2((H, W), 3, 40, 2); col[ys, xs] = mix(np.broadcast_to(b_, (H, W, 3)), a_, th + .3 * n); h[ys, xs] = th * hb; rough[ys, xs] = .8; ao[ys, xs] = .55 + .45 * th
    ys, xs, H, W = sl('tassel'); yy, xx = grid(H, W); n = noise2((1, W), 4, 50, 3)[0][None] + .3 * noise2((H, W), 6, 51); col[ys, xs] = mix(np.broadcast_to(c8(74, 27, 27), (H, W, 3)), c8(146, 58, 50), .5 + .8 * n); h[ys, xs] = n * .0006; rough[ys, xs] = .72; ao[ys, xs] = .8 + .3 * n
    # wooden tag with the burnt mountain mark
    ys, xs, H, W = sl('tag'); yy, xx = grid(H, W); g = streaks(W, H, 5, 190, 60).T; g2 = streaks(W, H, 17, 300, 61).T; c = mix(np.broadcast_to(c8(132, 98, 66), (H, W, 3)), c8(84, 60, 42), .42 + .75 * g + .3 * g2); u, v = xx / W, yy / H; X, Y = (u - .5) * W / H, v - .56; d = np.full((H, W), 9.)
    def seg(ax, ay, bx, by): px, py = X - ax, Y - ay; bx, by = bx - ax, by - ay; q = np.clip((px * bx + py * by) / (bx * bx + by * by), 0, 1); return np.hypot(px - q * bx, py - q * by)
    for P in ([(-.22, .10), (-.12, -.03), (-.07, .03), (.0, -.14), (.08, .02), (.125, -.045), (.22, .10)], [(-.12, .10), (-.03, .0), (.0, .045), (.045, -.015), (.13, .10)], [(-.20, .145), (.20, .145)]):
        for a, b in zip(P[:-1], P[1:]): d = np.minimum(d, seg(*a, *b))
    d = d + .004 * noise2((H, W), 9, 62); mk = smoothstep(.016, .008, d); halo = np.exp(-(d / .030) ** 2); fr = np.minimum(np.minimum(xx, W - xx), np.minimum(yy, H - yy)) / H; rim = np.exp(-((fr - .035) / .006) ** 2); hole = smoothstep(.030, .024, np.hypot(X, v - .085)); c = c * (1 - .22 * halo)[..., None]; c = mix(c, c8(40, 28, 22), np.maximum(mk, np.maximum(rim * .7, hole))); c = mix(c, c8(176, 138, 98), smoothstep(.016, .003, fr) * .5)
    col[ys, xs] = c; ppm[ys, xs] = 4000; h[ys, xs] = g * .00012 - mk * .0007 - rim * .0004 - hole * .001; rough[ys, xs] = .56 + .10 * g + .1 * mk; ao[ys, xs] = 1 - .4 * mk
    ys, xs, H, W = sl('tagside'); g = streaks(W, H, 4, 160, 64).T; col[ys, xs] = mix(np.broadcast_to(c8(118, 86, 58), (H, W, 3)), c8(74, 52, 37), .5 + g); rough[ys, xs] = .62
    ys, xs, H, W = sl('bead'); n = noise2((H, W), 22, 66); col[ys, xs] = mix(np.broadcast_to(c8(72, 104, 74), (H, W, 3)), c8(120, 144, 104), .4 + .7 * n); rough[ys, xs] = .24
    ys, xs, H, W = sl('ring'); g = streaks(H, W, 5, 60, 67); col[ys, xs] = mix(np.broadcast_to(c8(172, 138, 98), (H, W, 3)), c8(112, 82, 56), .4 + .9 * g); rough[ys, xs] = .38; h[ys, xs] = g * .00008
    # forearm wraps: x along the arm, y around. Overlapping spiral of dark cloth with a lighter leather look on the edges
    ys, xs, H, W = sl('wraps'); yy, xx = grid(H, W); s = xx / 2400; a = yy / H; ppm[ys, xs] = 2400; w = weave(H, W, 70); f = streaks(W, H, 8, 150, 71).T; f = f[:H, :W] if f.shape == (H, W) else noise2((H, W), 20, 71); n = noise2((H, W), 70, 72); ph = s / .0235 + a + .06 * np.sin(2 * np.pi * a * 2 + s * 40) + .05 * n; q = ph % 1; bid = np.floor(ph).astype(int); jit = np.random.default_rng(4).uniform(-1, 1, 64)[bid % 64]
    c = mix(np.broadcast_to(c8(66, 55, 49), (H, W, 3)), c8(48, 40, 37), .5 + .4 * n + .3 * jit); c = c * (1 + .06 * w + .14 * f)[..., None]; ed = np.exp(-((q - .02) / .035) ** 2) + np.exp(-((q - .985) / .03) ** 2) ; c = mix(c, c8(116, 92, 72), np.exp(-((q - .05) / .030) ** 2) * .55 * (.6 + .5 * n)); c = c * (1 - .42 * np.exp(-((q - 1.0) / .030) ** 2) - .3 * np.exp(-((q - .0) / .018) ** 2))[..., None]
    prof = np.where(q < .06, q / .06, 1 - .55 * (q - .06)) * .0013; st = dash(a, .024, (q - .13) * .0235, .0006); c = mix(c, c * 1.25 + .02, st * .8); col[ys, xs] = c; h[ys, xs] = prof + w * .00010 + f * .00045 + st * .0002; rough[ys, xs] = .74 + .08 * n; ao[ys, xs] = 1 - .4 * np.exp(-((q - 1.0) / .05) ** 2)
    # boot: x along (shaft top -> toe), y around (0 = front/top centre line)
    ys, xs, H, W = sl('boot'); yy, xx = grid(H, W); s = xx / W; a = yy / H; n = noise2((H, W), 90, 80); n2 = noise2((H, W), 18, 81); g = hide(H, W, 2200, 1500, 82, .45); cr = np.clip(g * .5, 0, 1); c = mix(np.broadcast_to(c8(56, 44, 37), (H, W, 3)), c8(36, 30, 27), .5 + .6 * n); c = mix(c, c8(96, 74, 57), np.clip(n2 * .9 - .12, 0, 1) * .40 + .16 * np.clip(g, 0, 1.5)); hh = -cr * .00009 + n2 * .00020
    fold = np.sin((s * 58 + 1.6 * np.sin(2 * np.pi * a) + 2.2 * n) * 1.0) * np.exp(-((s - .50) / .10) ** 2); hh = hh + fold * .0011; c = c * (1 + .10 * fold)[..., None]
    for s0, sg in ((.045, 1), (.735, 1)): e = s - s0 - (.05 * np.cos(2 * np.pi * a) if s0 > .5 else 0); hh = hh + smoothstep(-.003, .001, e if s0 > .5 else -e) * .0009; stc = dash(a * .30, .0056, (abs(e) - .009) * .58, .0008); c = mix(c, c * 1.25 + .02, stc * .8); c = c * (1 - .3 * np.exp(-(e / .003) ** 2))[..., None]
    bs = np.exp(-((a - .5) / .006) ** 2) * smoothstep(.62, .58, s); hh = hh - bs * .0009; c = c * (1 - .3 * bs)[..., None]; stc = dash(s * .58, .0056, (abs(a - .5) - .022) * .3, .0008) * (s < .6); c = mix(c, c * 1.25 + .02, stc * .8)
    lx = (s - .004) / .992 * 44.; la = a * 2 * np.pi; wr_ = lambda t: (t + np.pi) % (2 * np.pi) - np.pi; rr_ = np.interp(lx, [0, 10, 18, 24, 34, 43], [.058, .049, .041, .044, .046, .03]); dl = np.full((H, W), 9.)     # the lacing sinks into the leather: groove, raised rims, contact shade
    for sg in (1, -1): slope_ = np.pi * 2 * LACE[2] / (LACE[1] - LACE[0]) / .0082; dd = abs(wr_(la - lace_angle(lx, sg))) * rr_ / np.sqrt(1 + (slope_ * rr_) ** 2); dl = np.minimum(dl, np.where((lx > LACE[0]) & (lx < LACE[1] + .5), dd, 9.))
    for x0 in (1.5, 3.1, 14.4): dl = np.minimum(dl, abs(lx - x0 - .30 * np.sin(la * 2 + x0) * np.sin(la / 2) ** 2) * .0082)
    dl = np.minimum(dl, np.where(abs(wr_(la)) < 2.4, abs(lx - band_toe(la)[1]) * .0058, 9.))
    for sg in (1, -1): w_ = wr_(la) * sg; dl = np.minimum(dl, np.where(w_ < 2.4, abs(lx - band_foot(w_, 1)[1]) * .0050, 9.))
    gv = smoothstep(.0062, .0036, dl); hh = hh - gv * .0007 + np.exp(-((dl - .0074) / .0018) ** 2) * .0002; c = c * (1 - .24 * smoothstep(.0070, .0040, dl))[..., None]
    dust = smoothstep(.62, .95, s) * .30 + smoothstep(.55, .9, s) * smoothstep(.22, .42, np.minimum(a, 1 - a)) * .35; c = mix(c, c8(122, 104, 84), dust * (.6 + .5 * n2)); col[ys, xs] = c; h[ys, xs] = hh; rough[ys, xs] = np.clip(.66 + .10 * n + .1 * cr + .1 * dust, .45, .95); ao[ys, xs] = 1 - .35 * smoothstep(.0070, .0040, dl)
    for k in ('sole', 'tread'):
        ys, xs, H, W = sl(k); yy, xx = grid(H, W); n = noise2((H, W), 30, 90); l = abs(np.sin(np.pi * yy / 11.)) if k == 'sole' else np.ones((H, W)); c = mix(np.broadcast_to(c8(98, 82, 66), (H, W, 3)), c8(60, 49, 40), .45 + .8 * n + .4 * (1 - l)); st = dash(xx / 1500, .0095, (yy - 8) / 1500, .0010) if k == 'sole' else 0 * n; col[ys, xs] = mix(c, c8(150, 126, 96), st * .7); h[ys, xs] = l * .0004 + n * .0003 + st * .0004; rough[ys, xs] = .88
    for k, base in (('lace', c8(118, 95, 68)), ('thong', c8(88, 66, 49))):
        ys, xs, H, W = sl(k); yy, xx = grid(H, W); n = streaks(H, W, 5, 60, 95); n1 = noise2((H, W), 60, 96); e = np.minimum(yy, H - 1 - yy) / H; c = base * (1 + .14 * n + .14 * n1)[..., None]; c = c * (1 - .35 * np.exp(-(e / .07) ** 2))[..., None]; st = dash(xx, 14, (e - .20) * H, 1.4) if k == 'lace' else 0; col[ys, xs] = mix(c, base * 1.25, st * .5) if k == 'lace' else c; h[ys, xs] = n * .0002 + (st * .0002 if k == 'lace' else 0); rough[ys, xs] = .74
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * ppm; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * ppm; N = np.stack([-gx, gy, np.ones_like(h)], 2)
    for x0, y0, x1, y1 in BOX.values(): N[[y0, y1 - 1], x0:x1, 1] = 0; N[y0:y1, [x0, x1 - 1], 0] = 0
    N /= np.linalg.norm(N, axis=2, keepdims=True); cav = np.clip(1 + (h - gaussian_filter(h, 5)) * 420, .5, 1); save(f'{WORK}/trim_color.png', np.clip(col, 0, 1)); save(f'{WORK}/trim_normal.png', N * .5 + .5); save(f'{WORK}/trim_orm.png', np.stack([ao * cav, rough, metal], 2)); print('trim atlas')

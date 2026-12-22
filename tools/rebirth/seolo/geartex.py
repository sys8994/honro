"""1k gear atlas: bow limb, arrow, quiver and strap leather, metal. Painted as height + material, then turned into colour / normal / ORM."""
from common import *
from raster import *
S = 1024
BOX = dict(limb=(0, 0, 1024, 168), shaft=(0, 172, 1024, 208), quiver=(0, 212, 600, 612), strap=(0, 616, 1024, 700), rim=(604, 212, 1024, 262), feather=(604, 268, 860, 356), feather2=(604, 360, 860, 448), head=(864, 268, 1020, 340), metal=(864, 344, 1020, 500),
           string=(604, 452, 860, 468), cord=(604, 472, 860, 504), arrowwrap=(604, 508, 1020, 540), wood=(604, 544, 1020, 610), sole=(0, 704, 1024, 760), bootl=(0, 764, 1024, 1020))


def box(k, inset=1.):
    x0, y0, x1, y1 = BOX[k]; return ((x0 + inset) / S, 1 - (y1 - inset) / S, (x1 - inset) / S, 1 - (y0 + inset) / S)


if __name__ == '__main__':
    col = np.zeros((S, S, 3), np.float32); h = np.zeros((S, S), np.float32); rough = np.full((S, S), .7, np.float32); metal = np.zeros((S, S), np.float32); ao = np.ones((S, S), np.float32); ppm = np.full((S, S), 1700., np.float32)
    rng = np.random.default_rng(3); c8 = lambda *c: np.array(c, np.float32) / 255
    def sl(k): x0, y0, x1, y1 = BOX[k]; return slice(y0, y1), slice(x0, x1), y1 - y0, x1 - x0
    mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
    fbm = lambda sh, cell, seed, o=4: noise2(sh, cell, seed, o)
    def streaks(H, W, cy, cx, seed):           # grain stretched along x
        a = noise2((H, max(8, int(W * cy / cx))), cy, seed, 4); from scipy.ndimage import zoom
        return zoom(a, (1, W / a.shape[1]), order=1)[:, :W]
    # ---------------------------------------------------------------- leather
    def leather(k, base, dark, light, seed, wear=.5, grain=1., px=1200):
        ys, xs, H, W = sl(k); f1 = fbm((H, W), 90, seed); f2 = fbm((H, W), 14, seed + 1); g = fbm((H, W), 4.2, seed + 2, 2); cr = 1 - abs(fbm((H, W), 22, seed + 3, 3)) * 2.2; cr = np.clip((cr - .82) / .18, 0, 1)
        c = mix(np.broadcast_to(base, (H, W, 3)), dark, .55 * np.clip(f1 * 1.4, 0, 1) + .25 * np.clip(-g, 0, 1) + .35 * cr); c = mix(c, light, np.clip(f2 * .8 - .12, 0, 1) * wear + .16 * np.clip(g, 0, 1))
        col[ys, xs] = c; h[ys, xs] = (g * .00010 - cr * .00016 + f2 * .00010) * grain; rough[ys, xs] = np.clip(.62 - .16 * f1 + .10 * cr - .06 * g, .38, .9); ppm[ys, xs] = px
        return ys, xs, H, W
    def stitch(ys, xs, line, axis, step=11, w=2.2, colr=c8(176, 146, 104), length=.62, dep=.0004):
        """dashed thread along a line: axis 0 = horizontal line at y=line, 1 = vertical at x=line"""
        H, W = h[ys, xs].shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d, s = (yy - line, xx) if axis == 0 else (xx - line, yy); q = (s / step) % 1; on = smoothstep(0, .12, q) * smoothstep(length + .12, length, q); b = np.clip(1 - (d / w) ** 2, 0, 1) ** .5
        a = on * (b > 0); col[ys, xs] = mix(col[ys, xs], colr * (.75 + .25 * b[..., None]), a * .95); groove = np.exp(-(d / (w * 1.9)) ** 2); h[ys, xs] += -groove * dep * .8 + a * b * dep * 1.5; rough[ys, xs] = rough[ys, xs] * (1 - a) + .8 * a; ao[ys, xs] *= 1 - .35 * groove * (1 - a)
    BR, BD, BL = c8(104, 71, 47), c8(58, 39, 28), c8(150, 112, 76)
    ys, xs, H, W = leather('quiver', BR, BD, BL, 10, .55); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u = xx / W; t = yy / H
    # seam along the length, tooled bands across, darker lower end from handling
    for y0 in (14, H - 14): stitch(ys, xs, y0, 0)
    h[ys, xs] += .0009 * np.exp(-((yy - 3) / 6.) ** 2) + .0009 * np.exp(-((yy - H + 3) / 6.) ** 2)
    for x0, w in ((62, 40), (300, 34), (520, 44)):
        b = smoothstep(w / 2 + 2, w / 2 - 1, abs(xx - x0)); col[ys, xs] = mix(col[ys, xs], col[ys, xs] * .62, b); h[ys, xs] += b * .0013; ao[ys, xs] *= 1 - .45 * np.exp(-((abs(xx - x0) - w / 2 - 3) / 4.) ** 2)
        stitch(ys, xs, x0 - w / 2 + 6, 1, 10); stitch(ys, xs, x0 + w / 2 - 6, 1, 10)
    lat = abs(((xx - 180) / 46 + yy / 46) % 1 - .5); lat2 = abs(((xx - 180) / 46 - yy / 46) % 1 - .5); inb = smoothstep(96, 102, xx) * smoothstep(276, 268, xx); gr = np.maximum(np.exp(-((lat - .5) / .035) ** 2), np.exp(-((lat2 - .5) / .035) ** 2)) * inb; h[ys, xs] -= gr * .0004; col[ys, xs] *= (1 - .28 * gr)[..., None]
    leather('rim', c8(74, 51, 37), BD, BL, 20, .6); ys, xs, H, W = sl('rim'); stitch(ys, xs, 10, 0, 10); stitch(ys, xs, H - 10, 0, 10)
    ys, xs, H, W = leather('strap', c8(98, 66, 44), BD, BL, 30, .6, px=1000); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); e = np.minimum(yy, H - 1 - yy); col[ys, xs] = mix(col[ys, xs], c8(62, 42, 31), np.exp(-(e / 5.) ** 2) * .8); h[ys, xs] -= .0008 * np.exp(-(e / 3.) ** 2); h[ys, xs] -= .0004 * np.exp(-((e - 8) / 1.6) ** 2)
    stitch(ys, xs, 14, 0, 12); stitch(ys, xs, H - 15, 0, 12)
    # ---------------------------------------------------------------- bow limb: x = distance from the grip centre, y = around (0 = side, .25 = back/front, .75 = belly)
    ys, xs, H, W = sl('limb'); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); y = xx / W * .610; a = yy / H; st = streaks(H, W, 5, 170, 40); st2 = streaks(H, W, 14, 420, 41); pol = fbm((H, W), 60, 42)
    back = smoothstep(.0, .06, a) * smoothstep(.50, .44, a)
    c = mix(np.broadcast_to(c8(62, 47, 38), (H, W, 3)), c8(38, 31, 28), .5 + st * .9); c = mix(c, c8(104, 76, 52), np.clip(st2 * .9 - .15, 0, 1))                     # horn / dark lacquered wood
    bk = mix(np.broadcast_to(c8(84, 58, 42), (H, W, 3)), c8(56, 40, 32), .5 + st * .9); c = c * (1 - back[..., None]) + bk * back[..., None]
    hh = st * .00012; r = np.clip(.36 + .10 * pol + .05 * st, .25, .6)
    line = np.exp(-((a - .03) / .012) ** 2) + np.exp(-((a - .47) / .012) ** 2); c = mix(c, c8(168, 132, 92), line * .8); hh = hh - line * .00015      # pale laminate line between horn and wood
    tan = smoothstep(.448, .452, y) ; tc = mix(np.broadcast_to(c8(172, 138, 100), (H, W, 3)), c8(118, 88, 60), .45 + st * .9); c = mix(c, tc, tan); r = r + tan * .10
    for y0, w, cc, step, dep in ((.440, .020, c8(116, 44, 40), 3.4, 1), (.112, .030, c8(116, 44, 40), 3.4, 1), (.262, .018, c8(44, 36, 33), 3.2, 1), (.286, .010, c8(170, 134, 94), 3.2, 1), (.522, .014, c8(52, 40, 34), 3.2, 1), (.150, .012, c8(170, 134, 94), 3.2, 1)):
        q = smoothstep(w / 2 + .0008, w / 2 - .0002, abs(y - y0)); ph = (xx + yy * .02) / step; th = abs(np.sin(np.pi * ph)); n_ = fbm((H, W), 3, 50 + int(y0 * 1000), 2); c = mix(c, cc * (.62 + .42 * th[..., None] + .10 * n_[..., None]), q); hh = hh * (1 - q) + q * (.0010 + th * .00045); r = r * (1 - q) + .72 * q
    inl = sum(np.exp(-(((y - .335 - .030 * k) / .0085) ** 2 + ((a - .25) / .085) ** 2) ** 3) for k in (-1, 0, 1)); rg = np.clip(inl * 4 * (1 - inl) * 1.2, 0, 1); c = mix(c, c8(186, 154, 112), inl); c = mix(c, c8(36, 29, 26), rg * .7); r = r * (1 - inl) + .42 * inl                                # tan lozenge inlay
    gp = smoothstep(.094, .091, y); ph = ((y + a * .017) / .0085) % 1; edge = np.exp(-((ph - .5) / .10) ** 2); gl = fbm((H, W), 4, 60, 2); lc = mix(np.broadcast_to(c8(80, 54, 39), (H, W, 3)), c8(50, 35, 28), .5 + .6 * fbm((H, W), 40, 61)) * (1 + .12 * gl[..., None]); lc = mix(lc, c8(36, 26, 22), edge); lc = mix(lc, c8(132, 98, 68), np.exp(-((ph - .85) / .10) ** 2) * .35)
    c = mix(c, lc, gp); hh = hh * (1 - gp) + gp * (.0014 - edge * .0009 + gl * .0001); r = r * (1 - gp) + gp * (.60 + .1 * gl); col[ys, xs] = c; h[ys, xs] = hh; rough[ys, xs] = r
    # ---------------------------------------------------------------- arrow
    ys, xs, H, W = sl('shaft'); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); st = streaks(H, W, 3, 120, 70); z = xx / W * .67; c = mix(np.broadcast_to(c8(168, 134, 92), (H, W, 3)), c8(112, 82, 54), .4 + st); nod = sum(np.exp(-((z - k) / .0016) ** 2) for k in (.205, .36, .52)); c = mix(c, c8(76, 54, 38), nod * .8); hh = nod * .0006
    for z0, w, cc in ((.022, .020, c8(116, 44, 40)), (.178, .016, c8(116, 44, 40)), (.634, .036, c8(96, 74, 54))):
        q = smoothstep(w / 2 + .001, w / 2 - .0005, abs(z - z0)); th = abs(np.sin(np.pi * xx / 3.)); c = mix(c, cc * (.65 + .4 * th[..., None]), q); hh = hh + q * (.0004 + .0003 * th)
    col[ys, xs] = c; h[ys, xs] = hh; rough[ys, xs] = .52 + .1 * st
    for k, sd in (('feather', 80), ('feather2', 81)):       # barbs slant towards the tail; row 0 = outer edge, last row = quill
        ys, xs, H, W = sl(k); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); t = 1 - yy / H; q = xx - t * 46 + 3 * np.sin(yy / 9.); b = noise2((1, W + 160), 3.0, sd, 3)[0]; bb = np.interp(q, np.arange(W + 160) - 60., b); b2 = np.interp(q, np.arange(W + 160) - 60., noise2((1, W + 160), 26, sd + 5, 2)[0]); c = mix(np.broadcast_to(c8(206, 196, 178), (H, W, 3)), c8(150, 136, 116), .35 + .55 * bb); bar = smoothstep(.1, .35, np.sin(xx / W * 19 + t * 2.4 + 2 * b2) - .3); c = mix(c, c8(104, 84, 66), bar * .75 * (.6 + .4 * t)); quill = smoothstep(7, 4, H - 1 - yy); c = mix(c, c8(190, 168, 132), quill); col[ys, xs] = c; h[ys, xs] = bb * .00022 + quill * .0008; rough[ys, xs] = .74; ao[ys, xs] = 1 - .3 * smoothstep(.25, 0, t)
    # ---------------------------------------------------------------- metal (x-brushed iron with worn edges), arrowhead
    for k, sd, base in (('metal', 90, c8(150, 138, 120)), ('head', 94, c8(142, 140, 138))):
        ys, xs, H, W = sl(k); n1 = fbm((H, W), 24, sd); n2 = streaks(H, W, 3, 40, sd + 1); sp = np.clip(fbm((H, W), 9, sd + 2) * 2 - .5, 0, 1); col[ys, xs] = mix(mix(np.broadcast_to(base, (H, W, 3)), base * .55, .3 + n1 * .7), c8(92, 68, 50), sp * .55); h[ys, xs] = n1 * .0001 + n2 * .00005 - sp * .0001; rough[ys, xs] = np.clip(.40 + .12 * n1 + .25 * sp + .05 * n2, .25, .8); metal[ys, xs] = 1 - sp * .5
    ys, xs, H, W = sl('head'); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); e = np.minimum(yy, H - 1 - yy) / H; col[ys, xs] = mix(col[ys, xs], c8(196, 194, 188), smoothstep(.09, .02, e) * .8); rough[ys, xs] -= .1 * smoothstep(.09, .02, e)
    # ---------------------------------------------------------------- twisted cords, string, spare wood, boot leather
    for k, a_, b_, pitch in (('string', c8(196, 180, 150), c8(140, 122, 96), 5), ('cord', c8(136, 52, 46), c8(74, 28, 28), 11), ('arrowwrap', c8(92, 74, 56), c8(52, 41, 33), 4)):
        ys, xs, H, W = sl(k); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); th = abs(np.sin(np.pi * (xx + yy * (.45 if k != 'arrowwrap' else .03)) / pitch)); f = fbm((H, W), 2.5, 100, 2); col[ys, xs] = mix(np.broadcast_to(b_, (H, W, 3)), a_, th + .25 * f); h[ys, xs] = th * .0006; rough[ys, xs] = .78; ao[ys, xs] = .6 + .4 * th
    ys, xs, H, W = sl('wood'); st = streaks(H, W, 4, 90, 110); col[ys, xs] = mix(np.broadcast_to(c8(128, 94, 62), (H, W, 3)), c8(78, 55, 38), .5 + st); h[ys, xs] = st * .0002; rough[ys, xs] = .58 + .1 * st
    # save
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * ppm; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * ppm; N = np.stack([-gx, gy, np.ones_like(h)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True)
    from scipy.ndimage import gaussian_filter
    cav = np.clip(1 + (h - gaussian_filter(h, 4)) * 700, .45, 1); save(f'{WORK}/gear_color.png', col); save(f'{WORK}/gear_normal.png', N * .5 + .5); save(f'{WORK}/gear_orm.png', np.stack([ao * cav, rough, metal], 2))

"""1k gear atlas: bow limb, arrow, quiver and strap leather, metal. Painted as height + material, then turned into colour / normal / ORM."""
from common import *
from raster import *
S = 1024
BOX = dict(limb=(0, 0, 1024, 168), shaft=(0, 172, 1024, 208), quiver=(0, 704, 1024, 1020), strap=(0, 616, 1024, 700), rim=(604, 212, 1024, 262), feather=(604, 268, 860, 356), feather2=(604, 360, 860, 448), head=(864, 268, 1020, 340), metal=(864, 344, 1020, 500),
           string=(604, 452, 860, 468), cord=(604, 472, 860, 504), arrowwrap=(604, 508, 1020, 540), wood=(604, 544, 1020, 610), band=(0, 216, 600, 300), tab=(0, 306, 600, 390), keeper=(0, 396, 600, 440))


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
    # ---------------------------------------------------------------- leather: colour and relief from a photographed hide
    def leather(k, base, dark, light, seed, wear=.5, pxx=1500, pxy=1500, size=.42):
        ys, xs, H, W = sl(k); q = hide(H, W, pxx, pxy, seed, size); f1 = fbm((H, W), 120, seed); f2 = fbm((H, W), 34, seed + 1); worn = np.clip(f2 * .9 + .15, 0, 1) * wear
        c = mix(np.broadcast_to(base, (H, W, 3)), dark, .42 + .42 * f1 - .16 * np.clip(q, -2, 0)); c = mix(c, light, np.clip(q * .20 - .06, 0, .6) * (.35 + worn) + worn * .16); c = c * (1 + .035 * np.clip(q, -2, 2))[..., None]
        col[ys, xs] = c; h[ys, xs] = -np.clip(q, 0, 3) * .000045 + np.clip(q, -2, 0) * .00002 + f2 * .00010; rough[ys, xs] = np.clip(.60 + .10 * f1 + .05 * q - .10 * worn, .40, .85); ppm[ys, xs] = (pxx + pxy) / 2; return ys, xs, H, W
    def stitch(ys, xs, line, axis, pitch, length, w, gain=1.22, dep=.00025, seed=5):
        """saddle stitch along a line (axis 0: row `line`, 1: column `line`): single short threads, each a little different in length, tilt and tone"""
        H, W = h[ys, xs].shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d, s_ = (yy - line, xx) if axis == 0 else (xx - line, yy); i = np.floor(s_ / pitch).astype(int); q = s_ - i * pitch; j = np.random.default_rng(seed).uniform(-1, 1, (i.max() + 1, 4))[i]
        le = length * (1 + .16 * j[..., 0]); m = pitch * .5 + pitch * .06 * j[..., 1]; dd = d - (q - m) * .10 * (1 + j[..., 2]) - .25 * j[..., 3]; on = smoothstep(le / 2 + .7, le / 2 - .7, abs(q - m)); b = np.clip(1 - (dd / w) ** 2, 0, 1) ** .5; a = on * np.clip(b * 1.6, 0, 1)
        gr = np.exp(-(d / (w * 1.8)) ** 2); hole = np.exp(-((abs(q - m) - le / 2 - .6) / 1.) ** 2) * np.exp(-(dd / (w * .9)) ** 2); c = col[ys, xs]; avg = c.mean((0, 1)); c = c * (1 - .16 * gr - .30 * hole)[..., None]; col[ys, xs] = mix(c, avg * (gain + .07 * j[..., 0:1]) + .01, a * .9)
        h[ys, xs] += -gr * dep * .7 - hole * dep + a * b * dep * 1.2; rough[ys, xs] = rough[ys, xs] * (1 - a) + .8 * a
    # quiver: x along (bottom -> mouth, 1575 px/m), y around (1300 px/m); seam where the ends meet, on the side that lies on the back
    ys, xs, H, W = leather('quiver', c8(66, 49, 38), c8(42, 32, 27), c8(112, 84, 60), 10, .55, 1575, 1300); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for y0 in (9, H - 9): stitch(ys, xs, y0, 0, 8.2, 5.6, 1.4)
    h[ys, xs] += .0007 * np.exp(-((yy - 2) / 4.) ** 2) + .0007 * np.exp(-((yy - H + 2) / 4.) ** 2); scu = np.clip(fbm((H, W), 70, 15) * 1.4 - .1, 0, 1) * smoothstep(230, 20, xx); col[ys, xs] = mix(col[ys, xs], c8(116, 92, 70), scu * .40); rough[ys, xs] += scu * .1
    for x0 in (322, 338): gr = np.exp(-((xx - x0) / 1.5) ** 2); h[ys, xs] -= gr * .0005; col[ys, xs] *= (1 - .30 * gr)[..., None]                    # tooled double line
    # bands and tabs in the tan leather of the sheet, edges burnished dark
    for k, sd, base in (('band', 21, c8(126, 96, 68)), ('tab', 24, c8(104, 74, 52)), ('keeper', 27, c8(92, 65, 47))):
        ys, xs, H, W = leather(k, base, base * .66, base * 1.32, sd, .6, 2300, 2300, .5); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); e = np.minimum(yy, H - 1 - yy); col[ys, xs] = mix(col[ys, xs], base * .52, np.exp(-(e / 5.) ** 2) * .8); h[ys, xs] -= .0007 * np.exp(-(e / 3.) ** 2); gr = np.exp(-((e - 11) / 1.8) ** 2); h[ys, xs] -= .0003 * gr; col[ys, xs] *= (1 - .18 * gr)[..., None]
    leather('rim', c8(60, 44, 35), c8(38, 30, 26), c8(104, 78, 58), 20, .7, 1400, 1400)
    # strap: 2000 px/m along, 2700 px/m across; burnished edges, a pressed line, fine saddle stitch inside it
    ys, xs, H, W = leather('strap', c8(96, 66, 46), c8(62, 43, 32), c8(142, 104, 72), 30, .65, 2000, 2700, .40); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); e = np.minimum(yy, H - 1 - yy); col[ys, xs] = mix(col[ys, xs], c8(54, 38, 30), np.exp(-(e / 5.) ** 2) * .85); h[ys, xs] -= .0008 * np.exp(-(e / 3.) ** 2); gr = np.exp(-((e - 7.5) / 1.6) ** 2); h[ys, xs] -= gr * .0003; col[ys, xs] *= (1 - .16 * gr)[..., None]
    for y0, sd in ((13, 5), (H - 14, 6)): stitch(ys, xs, y0, 0, 10.4, 6.8, 1.5, 1.20, seed=sd)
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
    for k, sd, base in (('metal', 90, c8(98, 72, 52)), ('head', 94, c8(142, 140, 138))):
        ys, xs, H, W = sl(k); n1 = fbm((H, W), 24, sd); n2 = streaks(H, W, 3, 40, sd + 1); sp = np.clip(fbm((H, W), 9, sd + 2) * 2 - .5, 0, 1); col[ys, xs] = mix(mix(np.broadcast_to(base, (H, W, 3)), base * .62, .3 + n1 * .7), (c8(58, 50, 40) if k == 'metal' else c8(92, 68, 50)), sp * .55); h[ys, xs] = n1 * .0001 + n2 * .00005 - sp * .0001; rough[ys, xs] = np.clip(.40 + .12 * n1 + .25 * sp + .05 * n2, .25, .8); metal[ys, xs] = 1 - sp * .5
        if k == 'metal':                                                          # cast bronze: dark in the pits, rubbed bright on the outer side of every bar (row = angle round the bar)
            yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); an = yy / H * 2 * np.pi; rub = np.clip(.55 * np.maximum(np.cos(an), np.sin(an)) ** 6 + .45 * n1 - .05, 0, 1); col[ys, xs] = mix(col[ys, xs], c8(162, 124, 84), rub * .62); rough[ys, xs] = np.clip(.52 + .10 * n1 + .12 * sp - .12 * rub, .40, .72)
    ys, xs, H, W = sl('head'); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); e = np.minimum(yy, H - 1 - yy) / H; col[ys, xs] = mix(col[ys, xs], c8(196, 194, 188), smoothstep(.09, .02, e) * .8); rough[ys, xs] -= .1 * smoothstep(.09, .02, e)
    # ---------------------------------------------------------------- twisted cords, string, spare wood, boot leather
    for k, a_, b_, pitch in (('string', c8(196, 180, 150), c8(140, 122, 96), 5), ('cord', c8(136, 52, 46), c8(74, 28, 28), 11), ('arrowwrap', c8(92, 74, 56), c8(52, 41, 33), 4)):
        ys, xs, H, W = sl(k); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); th = abs(np.sin(np.pi * (xx + yy * (.45 if k != 'arrowwrap' else .03)) / pitch)); f = fbm((H, W), 2.5, 100, 2); col[ys, xs] = mix(np.broadcast_to(b_, (H, W, 3)), a_, th + .25 * f); h[ys, xs] = th * .0006; rough[ys, xs] = .78; ao[ys, xs] = .6 + .4 * th
    ys, xs, H, W = sl('wood'); st = streaks(H, W, 4, 90, 110); col[ys, xs] = mix(np.broadcast_to(c8(128, 94, 62), (H, W, 3)), c8(78, 55, 38), .5 + st); h[ys, xs] = st * .0002; rough[ys, xs] = .58 + .1 * st
    # save
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * ppm; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * ppm; N = np.stack([-gx, gy, np.ones_like(h)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True)
    from scipy.ndimage import gaussian_filter
    cav = np.clip(1 + (h - gaussian_filter(h, 4)) * 700, .45, 1); save(f'{WORK}/gear_color.png', col); save(f'{WORK}/gear_normal.png', N * .5 + .5); save(f'{WORK}/gear_orm.png', np.stack([ao * cav, rough, metal], 2))

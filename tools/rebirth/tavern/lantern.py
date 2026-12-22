"""Hanging eave lantern: a knocked-together square frame, mulberry paper with a faint ink branch, straw cord. Exports lantern.glb.
python lantern.py [--rays n]"""
import argparse
import numpy as np
from scipy import ndimage as ndi
from PIL import Image, ImageDraw
from strand import *
import kit
from kit import *

OUT = WORK + '/tex'


def ink_branch(n, seed, kind):
    """Faint brush painting, supersampled: 0 plum twig, 1 orchid blades, 2 gourd vine, 3 bare worn paper."""
    r = np.random.default_rng(seed); S = 3; im = Image.new('L', (n * S, n * S), 0); d = ImageDraw.Draw(im)
    def stroke(p, w0, w1, a, m=140):
        q = spline(np.asarray(p, float), m); w = np.linspace(w0, w1, m) * (1 + .22 * noise(np.stack([np.arange(m) * .09 + seed, 0 * q[:, 0], 0 * q[:, 0]], 1), 1, seed))
        for (x, y), s in zip(q * n * S, w * n * S / 2): d.ellipse((x - s, y - s, x + s, y + s), fill=int(a))
        return q
    def dot(x, y, s, a): d.ellipse(((x - s) * n * S, (y - s) * n * S, (x + s) * n * S, (y + s) * n * S), fill=int(a))
    if kind == 0:
        q = stroke([(.98, .86), (.74, .70), (.60, .48), (.34, .36), (.16, .16)], .030, .007, 200)
        for t, dx, dy in ((40, -.20, .10), (70, .13, -.22), (95, -.15, .10), (112, .06, -.15)):
            e = stroke([q[t], q[t] + (dx * .5, dy * .62), q[t] + (dx, dy)], .012, .004, 180)
            for k in (60, 100, 139): p = e[k] + r.normal(0, .012, 2); [dot(p[0] + .019 * np.cos(a), p[1] + .019 * np.sin(a), .013, 120) for a in np.arange(5) * 1.2566 + r.random()]; dot(*p, .006, 230)
    elif kind == 1:
        for a, L, b in ((-1.9, .62, .5), (-1.55, .74, -.25), (-1.2, .60, -.7), (-2.2, .46, .7), (-.95, .44, -.6), (-1.7, .40, .15)):
            p = [np.array([.50 + r.normal(0, .02), .90])]; [p.append(p[-1] + L / 4 * np.array([np.cos(a - b * k * .45), np.sin(a - b * k * .45)])) for k in range(4)]; q = spline(p, 140); w = np.sin(np.linspace(.25, np.pi, 140)) * .026 + .002
            for (x, y), s in zip(q, w): dot(x, y, s / 2, 185)
        for x, y in ((.40, .36), (.63, .30)): [dot(x + .022 * np.cos(a), y + .017 * np.sin(a), .013, 130) for a in (0, 1.2, 2.5, 3.9, 5.2)]
    elif kind == 2:
        q = stroke([(.05, .10), (.30, .20), (.52, .14), (.80, .26), (.95, .20)], .012, .006, 185)
        for t, s in ((36, .09), (92, .105)): x, y = q[t]; stroke([(x, y), (x + .01, y + .09), (x - .01, y + .17)], .008, .006, 170); dot(x - .01, y + .22, s * .62, 105); dot(x - .01, y + .36, s, 105); dot(x - .03, y + .39, s * .7, 80)
        for t in (12, 60, 80, 118): x, y = q[t]; [dot(x + .05 * np.cos(a) * k, y + .06 + .05 * np.sin(a) * k, .036, 125) for a in (.4, 2., 3.6) for k in (.5, 1)]
    return np.asarray(im.resize((n, n), Image.LANCZOS), np.float32) / 255


def textures():
    n = 1024; h = n // 2; src = load(OUT + '/hanji_col.png', n); lum = src.mean(-1) / src.mean(); col, em = np.zeros((n, n, 3)), np.zeros((n, n, 3)); yy, xx = np.mgrid[0:h, 0:h] / h
    for k in range(4):
        r = np.random.default_rng(40 + k); a, b = (k // 2) * h, (k % 2) * h; pap = np.roll(lum, (r.integers(n), r.integers(n)), (0, 1))[:h, :h]; st = tile_noise(h, 4, 50 + k, 5); fine = tile_noise(h, 60, 60 + k, 3)
        ink = ndi.gaussian_filter(ink_branch(h, 7 + k, k), .8) * np.clip(.35 + 1.0 * st + .5 * (fine - .5), 0, 1); edge = np.minimum(np.minimum(xx, 1 - xx), np.minimum(yy, 1 - yy)); grime = np.exp(-edge / .045) * (.55 + .6 * st); drip = np.clip(tile_noise(h, (22, 1), 70 + k, 3) * 2 - 1.1, 0, 1) * np.exp(-yy / .5) * .35
        tr = pap ** .8 * (1.06 - .42 * grime) * (1 - drip) * (.86 + .28 * st)
        if k in (1, 3): x0, y0 = ((.24, .24), (.68, .60))[k == 3]; q = np.maximum(np.abs(xx - x0 + .2 * (yy - y0)) / .15, np.abs(yy - y0 - .15 * (xx - x0)) / .11); tr *= 1 - .24 * smooth(1.03, .97, q + .03 * fine) - .16 * np.exp(-((q - 1) / .035) ** 2)          # pasted repair
        c = np.array([.47, .31, .155]) * tr[..., None]; c = c * (1 - .74 * ink[..., None]) + np.array([.035, .028, .022]) * .74 * ink[..., None]; col[a:a + h, b:b + h] = c
        fl = np.exp(-(((xx - .5) / .34) ** 2 + ((yy - .64) / .36) ** 2)); hot = np.exp(-(((xx - .5) / .13) ** 2 + ((yy - .62) / .17) ** 2)); g = tr * (.20 + .66 * fl + .30 * hot) * (1 - .74 * ink); em[a:a + h, b:b + h] = np.stack([g, np.clip(g, 0, 2) ** 1.32 * .50, np.clip(g, 0, 2) ** 1.8 * .155], -1)
    save_rgb(OUT + '/lantern_col.png', np.clip(col, 0, 1)); save_rgb(OUT + '/lantern_emi.png', np.clip(em, 0, 1))
    # frame trim: smoke-dark wood | iron strip | straw cord, all running along v
    w = load(OUT + '/wood_col.png', 2048)[::1, :1536]; w = np.asarray(ndi.zoom(w[:1536], (n / 1536, .75 * n / 1536, 1), order=1)); nor = lambda p: load(p, 2048, False); wn = ndi.zoom(nor(OUT + '/wood_nor.png')[:1536, :1536], (n / 1536, .75 * n / 1536, 1), order=1); wo = ndi.zoom(nor(OUT + '/wood_orm.png')[:1536, :1536], (n / 1536, .75 * n / 1536, 1), order=1)
    C, N, O = np.zeros((n, n, 3)), np.zeros((n, n, 3)), np.zeros((n, n, 3)); m = w.shape[1]; C[:, :m] = w * (.62, .50, .40); N[:, :m] = wn; O[:, :m] = wo
    f = tile_noise(n, 30, 3, 4)[..., None]; C[:, m:820] = (np.array([.050, .042, .038]) * (.6 + .8 * f))[:, m:820]; N[:, m:820] = (.5, .5, 1); O[:, m:820] = (1, .62, 0)
    u0, v0, u1, v1 = CELL['weave']['rope']; W = 2048
    for A, p, l in ((C, '_col', True), (N, '_nor', False), (O, '_orm', False)):
        t = load(OUT + '/weave' + p + '.png', W, l); t = t[int((1 - v1) * W) + 1:int((1 - v0) * W) - 1]; t = ndi.zoom(t, ((n - 820) / t.shape[0], n / t.shape[1], 1), order=1)[:n - 820, :n]; q = np.rot90(t).copy()
        if p == '_nor': x, y = q[..., 0].copy(), q[..., 1].copy(); q[..., 0], q[..., 1] = 1 - y, x
        A[:, 820:] = q * ((.85, .80, .74) if l else 1)
    save_rgb(OUT + '/lanternwood_col.png', np.clip(C, 0, 1)); Image.fromarray((np.clip(N, 0, 1) * 255).astype(np.uint8)).save(OUT + '/lanternwood_nor.png'); Image.fromarray((np.clip(O, 0, 1) * 255).astype(np.uint8)).save(OUT + '/lanternwood_orm.png')


def build():
    o = Obj('eave_lantern'); r = np.random.default_rng(5); W = 'RB_wood_lantern'; kw = dict(uv=.34, bev=.0022, wob=.0009, end=.0015)
    def wd(g, c=1.): V, F, U = g; o.add(W, (V, F, np.stack([(U[:, 0] - U[:, 0].min()) + r.uniform(.01, .10), U[:, 1]], 1)), col=np.clip((1 + .10 * noise(V, 30, 3))[:, None] * np.asarray((.93, .90, .86)) * c, 0, 1))
    def cord(p, rad, c=.95, sides=5): V, F, U = tube(p, rad, sides, uv=.30, caps=False); u = U[:, 0] - U[:, 0].min(); o.add(W, (V, F, np.stack([.806 + .188 * u / max(u.max(), 1e-6), U[:, 1]], 1)), col=c)
    def iron(p, rad, sides=5): V, F, U = tube(p, rad, sides, uv=.3, caps=False); u = U[:, 0] - U[:, 0].min(); o.add(W, (V, F, np.stack([.765 + .025 * u / max(u.max(), 1e-6), U[:, 1]], 1)), col=.9)
    hw = lambda z: np.interp(z, (-.352, -.112), (.079, .094))                       # tapers a little towards the bottom
    zt, zb = -.112, -.352; cs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for i, (a, b) in enumerate(cs): j = r.normal(0, .0012, 2); wd(beam((a * hw(zb) + j[0], b * hw(zb) + j[1], -.361 - .001 * i), (a * hw(zt), b * hw(zt), zt + .008), .0165, .0165, seed=i, seg=3, **kw))
    for k in range(4):                                                              # rails and thin bars of the four sides
        (a, b), (c, d) = cs[k], cs[(k + 1) % 4]; q = lambda z, t: np.array([(a + (c - a) * t) * hw(z), (b + (d - b) * t) * hw(z), z]); g = dict(kw, bev=.0014, wob=.0007)
        for z, h in ((zt - .008, .016), (zb + .018, .018)): wd(beam(q(z, .06), q(z + r.normal(0, .0015), .94), .0115, h, seed=20 + k * 5 + int(h * 1000), seg=2, **g))
        lo, hi = zb + .024, zt - .014; bar = lambda p, e: wd(tube(np.stack([p, (p + e) / 2 + r.normal(0, .0005, 3), e]), .0040, 4, uv=.34, caps=False), .92)
        for t in (.20, .80): bar(q(lo, t), q(hi, t + r.normal(0, .005)))             # border lattice: open middle, so that the painting shows
        for t in (.17, .83): z = lo + (hi - lo) * t + r.normal(0, .0015); bar(q(z, .05), q(z, .95))
        for t in (.5,): bar(q(lo, t), q(lo + (hi - lo) * .17, t)); bar(q(lo + (hi - lo) * .83, t), q(hi, t))
        for z in (lo + (hi - lo) * .5,): bar(q(z, .05), q(z, .20)); bar(q(z, .80), q(z, .95))
        s = np.linspace(0, 1, 6); zz = np.linspace(zb + .014, zt - .006, 5); S, Z = np.meshgrid(s, zz, indexing='ij'); n = np.array([(d - b), -(c - a), 0]) / 2.; P = np.stack([(a + (c - a) * S) * hw(Z), (b + (d - b) * S) * hw(Z), Z], -1) - n * (.0055 + .0022 * (4 * S * (1 - S)) * (1 + .5 * np.sin(Z * 60 + k)))[..., None]
        u0, v0 = (k % 2) * .5, 1 - (k // 2 + 1) * .5; o.add('Warm hanji paper', sheet(P, np.stack([u0 + .006 + .488 * S, v0 + .006 + .488 * (Z - zz[0]) / (zz[-1] - zz[0])], -1), False))
    for (x, w), i in zip(((-.079, .078), (.0, .076), (.080, .079)), range(3)): wd(beam((x, -.118, -.1055 + .0015 * i), (x + .001 * i, .118 - .004 * i, -.1055 - .001 * i), w, .0125, seed=100 + i, seg=2, **dict(kw, wob=.0014)), (.90, .88, .86))   # three-board lid, boards along y
    for y in (-.062, .062): wd(beam((-.113, y, -.0955), (.113, y + .003, -.0955), .015, .010, seed=110 + int(y > 0), seg=2, **kw), .85)
    wd(beam((-.074, 0, -.344), (.074, 0, -.344), .148, .010, seed=120, seg=2, **kw), .7)
    a = np.linspace(0, 2 * np.pi, 13); iron(np.stack([.0165 * np.cos(a), 0 * a + .001, -.0165 + .0165 * np.sin(a)], 1), .0027)
    for i, (sx, sy) in enumerate(cs):                                               # four cords from the lid cleats to the iron ring
        p = np.array([sx * .100, sy * .062, -.090]); q = np.array([sx * .004, sy * .003, -.031]); m = (p + q) / 2 + (sx * .004, 0, -.005); cord(spline([p, m, q], 6), .0034, .92 + .02 * i)
        t = np.linspace(0, 2 * np.pi, 8); cord(np.stack([p[0] + 0 * t, p[1] + .0115 * np.cos(t), -.0965 + .0095 * np.sin(t)], 1), .0032, .88)
    t = np.linspace(0, 1, 8)[:, None]; cord(np.array([0, 0, -.036]) + np.stack([.0045 * np.cos(t[:, 0] * 12), .0045 * np.sin(t[:, 0] * 12), .010 * t[:, 0] - .002], 1), .0042, .9)
    cord(spline([(.002, 0, -.004), (0, .001, .03), (.0012, 0, .075), (0, 0, .120)], 8), .0062, 1., 6); cord(spline([(.002, 0, .010), (.008, .002, .000), (.006, .001, -.012), (-.003, .001, -.004), (-.007, 0, .010), (.0, .001, .022)], 10), .0046, .95)
    cord(spline([(.006, .002, .016), (.014, .003, .004), (.016, .002, -.016)], 5), .0036, .85)
    return o


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--rays', type=int, default=64); A = ap.parse_args(); textures(); import bpy
    o = build(); bake_ao([o], rays=A.rays, dist=.25, eps=.0008, lo=.42); rb.reset(); P = rb.pbr_material
    m = P('Warm hanji paper', color=OUT + '/lantern_col.png', rough=.92, double=True); emit(m, OUT + '/lantern_emi.png', .95); kit.MATS['Warm hanji paper'] = m
    kit.MATS['RB_wood_lantern'] = P('RB_wood_lantern', color=OUT + '/lanternwood_col.png', normal=OUT + '/lanternwood_nor.png', orm=OUT + '/lanternwood_orm.png')
    ob = o.build(); V = np.concatenate([p['V'] for p in o.parts]); print('tris', o.tris(), 'blender bbox', V.min(0).round(3), V.max(0).round(3)); rb.export_glb(rb.ASSETS + '/tavern/lantern.glb', [ob])

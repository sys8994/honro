"""Pine needle atlas: models real two-needle fascicles on twigs, renders them orthographically in Cycles (emission passes).

Output: needles_{color,normal,orm}.webp (2048). CELLS maps a name to its pixel rectangle; the twig root sits at the bottom centre.
  star_*   one shoot looked at from its tip: a ragged starburst (centre of the cell)
  brush_*  one shoot from the side, on a short stub
  spray_*  branchlet from above, four to six open tufts with sky between them
  fan_*    upright cluster from the side
  pad_side_*, pad_top   a whole cloud pad at half scale for the far lods
  dead     bare twig with cones and the last brown needles
Needles are bundled into spikes: a tuft keeps a bristly outline and open gaps after three or four mip levels.
orm: R = light transmission mask (needles 1, wood 0), G = roughness, B = 0.
"""
import json
from kit import *
from scipy import ndimage as ndi
from PIL import Image

SIZE = 2048
FIT = os.path.join(TEX, 'needles_fit.json')          # how much each plant was scaled to fill its cell
CELLS = {}      # name: (x, y, w, h) pixels from the top left
def cells(y, h, *items):
    x = 0
    for name, w in items: CELLS[name] = (x, y, w, h); x += w
    assert x <= SIZE, x
cells(0, 408, *((f'star_{k}', 409) for k in 'abcde'))
cells(408, 440, *((f'brush_{k}', 330) for k in 'abcde'), ('dead', 398))
cells(848, 572, *((f'spray_{k}', 512) for k in 'abcd'))
cells(1420, 314, ('pad_side_a', 720)); CELLS['pad_side_b'] = (0, 1734, 720, 314); CELLS['pad_top'] = (720, 1420, 628, 628); CELLS['fan_a'] = (1348, 1420, 350, 628); CELLS['fan_b'] = (1698, 1420, 350, 628)
PXM = {'star': 2140., 'brush': 2140., 'dead': 1130., 'spray': 1800., 'pad': 1309., 'fan': 1800.}     # pixels per modelled metre
def dims(name): x, y, w, h = CELLS[name]; k = PXM[name.split('_')[0]]; return w / k, h / k         # metres (W, H)
G0, G1, OLIVE, BROWN, TWIG, OLDTWIG, CONE = (np.array(c) / 255. for c in ((50, 74, 56), (82, 102, 68), (122, 120, 64), (152, 106, 58), (116, 88, 62), (92, 78, 66), (112, 84, 62)))
lin = lambda a: np.where(np.asarray(a) <= .04045, np.asarray(a) / 12.92, ((np.asarray(a) + .055) / 1.055) ** 2.4)


class Spray:
    """Accumulates prisms with colour, soft normal and mask per vertex. x right, y along the twig, z to the camera."""
    def __init__(s, rng): s.rng, s.v, s.c, s.n, s.o, s.f, s.k = rng, [], [], [], [], [], 0

    def strands(s, P, W, C, N, mask, rough, soft=.5):
        """P (m,k,3) centre lines, W (m,k) widths, C (m,k,3) colours, N (m,k,3) soft normals."""
        m, k = P.shape[:2]; T = unit(np.gradient(P, axis=1)); S = perp(T, V(0, 0, 1.)); B = np.cross(T, S)
        a0 = s.rng.uniform(0, 6.28, (m, 1, 1))
        vs, ns = [], []
        for j in range(3):
            d = np.cos(a0 + j * 2.0944) * S + np.sin(a0 + j * 2.0944) * B; vs.append(P + d * W[..., None] * .55); ns.append(unit(d * (1 - soft) + N * soft))
        v = np.stack(vs, 2); n = np.stack(ns, 2)       # m,k,3,3
        idx = np.arange(m * k * 3).reshape(m, k, 3) + s.k; q = []
        for j in range(3):
            a, b, c, d = idx[:, :-1, j], idx[:, :-1, (j + 1) % 3], idx[:, 1:, (j + 1) % 3], idx[:, 1:, j]
            q += [np.stack([a, b, c], -1), np.stack([a, c, d], -1)]
        s.v.append(v.reshape(-1, 3)); s.n.append(n.reshape(-1, 3)); s.f.append(np.stack(q).reshape(-1, 3))
        s.c.append(np.repeat(C[:, :, None], 3, 2).reshape(-1, 3)); o = np.zeros((m * k * 3, 3)); o[:, 0] = mask; o[:, 1] = rough; s.o.append(o); s.k += m * k * 3

    def twig(s, P, r0, r1, col=TWIG):
        """Scaly shoot: short overlapping prisms along the path."""
        P = spline(P, step=.006); n = len(P); R = np.linspace(r0, r1, n) * s.rng.uniform(.86, 1.14, n)
        c = lin(col)[None, None] * s.rng.uniform(.7, 1.2, (1, n, 1)); T = unit(np.gradient(P, axis=0)); S = perp(T, V(0, 0, 1.))
        for off, tone in ((0, 1.), (.55, .85), (-.55, .85)):
            s.strands((P + S * (off * R)[:, None])[None], R[None] * 1.7, c * tone, np.tile(unit(V(off, 0, .8)), (1, n, 1)), 0, .85, .7)

    def tuft(s, P, nf, nl, open0=62, open1=16, sag=.0, width=.00145, brown=0., tone=0., bare=0., bias=None):
        """Needle fascicles on the shoot path P (root to bud). nl needle length, opening angles in degrees root to bud."""
        rng = s.rng; P = spline(P, 40); T = tangents(P); t = bare + (1 - bare) * np.sort(rng.uniform(0, 1, nf)) ** .85
        p = np.stack([np.interp(t, np.linspace(0, 1, 40), P[:, k]) for k in range(3)], 1); d = unit(np.stack([np.interp(t, np.linspace(0, 1, 40), T[:, k]) for k in range(3)], 1))
        az = np.arange(nf) * 2.39996 + rng.uniform(-.4, .4, nf); S = perp(d, V(0, 0, 1.)); B = np.cross(d, S)
        rad = np.cos(az)[:, None] * S + np.sin(az)[:, None] * B
        op = np.radians(lerp(open0, open1, t ** 1.3) + rng.normal(0, 7, nf)); D = d * np.cos(op)[:, None] + rad * np.sin(op)[:, None]
        if bias is not None: D = unit(D + bias)
        root, tip = P[0], P[-1]; ctr = lerp(P[0], P[-1], .45)
        for w in (-1, 1):
            split = rot(D, rad + rng.normal(0, .3, rad.shape), w * rng.uniform(.03, .11, nf)); L = nl * rng.uniform(.78, 1.12, nf) * lerp(.9, 1., t)
            u = np.linspace(0, 1, 5)[None, :, None]; cur = rng.normal(0, .10, (nf, 1, 3)) + d[:, None] * .16 + V(0, -sag, 0)
            X = p[:, None] + (split[:, None] * u + cur * u * u) * L[:, None, None]
            g = rng.uniform(0, 1, (nf, 1, 1)); base = lerp(lin(G0), lin(G1), g); ol = (rng.uniform(0, 1, (nf, 1, 1)) < .16 + tone) * 1.
            base = lerp(base, lin(OLIVE), ol * .75); br = ((rng.uniform(0, 1, (nf, 1, 1)) < brown + .05 * (1 - t[:, None, None])) * 1.); base = lerp(base, lin(BROWN), br * .9)
            uu = u; c = base * rng.uniform(.82, 1.16, (nf, 1, 1)) * lerp(.40, 1.20, smooth(0, .75, uu)); c = lerp(c, c * V(1.3, 1.14, .8), smooth(.7, 1, uu))
            depth = smooth(-.055, .05, X[..., 2:3]); c = c * lerp(.44, 1.10, depth)
            wd = width * np.array([.75, 1., 1., .9, .35])[None] * rng.uniform(.85, 1.15, (nf, 1))
            N = unit(X - ctr + V(0, 0, .035))
            s.strands(X, np.repeat(wd, nf, 0) if len(wd) == 1 else wd, np.broadcast_to(c, X.shape), N, 1 - .5 * br[:, 0, 0].repeat(15), .68)

    def burst(s, c, axis, nl=.074, n=52, lo=8, hi=104, clumps=13, width=.0024, brown=0., tone=0., spread=6.5, stem=.022, loose=.22, dark=1.):
        """One bristly shoot tip: a dense core of short needles and `clumps` separate spikes, two to four nearly parallel needles each: thin enough to read as needles, wide enough to survive four mip levels; they radiate from the last `stem` metres before c around `axis`."""
        rng = s.rng; axis = unit(axis); S = perp(axis, V(0, 0, 1.)); B = np.cross(axis, S); sp = lambda az, op: axis * np.cos(op)[:, None] + (np.cos(az)[:, None] * S + np.sin(az)[:, None] * B) * np.sin(op)[:, None]
        u = (np.arange(clumps) + rng.uniform(.1, .9, clumps)) / clumps; cop = np.radians(lo + (hi - lo) * u ** .72); caz = np.arange(clumps) * 2.39996 + rng.uniform(-.45, .45, clumps) + rng.uniform(0, 6.28); cl = rng.choice([.72, .90, 1.02, 1.10], clumps) * rng.uniform(.94, 1.05, clumps)
        who = rng.permutation(np.arange(n) % clumps); free = rng.uniform(0, 1, n) < loose; op = cop[who] + np.radians(rng.normal(0, spread, n)); az = caz[who] + np.radians(rng.normal(0, spread, n)) / np.maximum(np.sin(cop[who]), .35); L = nl * cl[who] * rng.uniform(.84, 1.08, n)
        op = np.where(free, np.radians(rng.uniform(lo, hi, n)), op); az = np.where(free, rng.uniform(0, 6.28, n), az); L = np.where(free, nl * rng.uniform(.34, .62, n), L)
        D = sp(az, op); back = np.clip(op / np.radians(hi), 0, 1) * stem; p = c - axis * (back * np.where(free, rng.uniform(.3, 1., n), rng.uniform(.35, 1., clumps)[who] + rng.normal(0, .03, n)))[:, None]
        u = np.linspace(0, 1, 5)[None, :, None]; cur = rng.normal(0, .06, (clumps, 1, 3))[who] + rng.normal(0, .012, (n, 1, 3)) + axis * .12; X = p[:, None] + (D[:, None] * u + cur * u * u) * L[:, None, None]
        g = np.clip(rng.uniform(0, 1, clumps)[who] * .7 + rng.uniform(0, .3, n), 0, 1)[:, None, None]; base = lerp(lin(G0), lin(G1), g); ol = (rng.uniform(0, 1, (n, 1, 1)) < .14 + tone) * 1.; base = lerp(base, lin(OLIVE), ol * .8)
        br = np.where(free, rng.uniform(0, 1, n), rng.uniform(0, 1, clumps)[who]) < brown; br = (br | (rng.uniform(0, 1, n) < .03))[:, None, None] * 1.; base = lerp(base, lin(BROWN), br * .9)
        col = base * rng.uniform(.70, 1.26, clumps)[who][:, None, None] * rng.uniform(.86, 1.14, (n, 1, 1)) * lerp(.42, 1.18, smooth(0, .72, u)); col = lerp(col, col * V(1.24, 1.14, .84), smooth(.62, 1, u)); col = col * lerp(.50, 1.10, smooth(-.05, .05, X[..., 2:3] - c[2])) * dark
        wd = width * np.array([.85, 1.05, 1., .78, .22])[None] * rng.uniform(.85, 1.15, (n, 1)); s.strands(X, wd, np.broadcast_to(col, X.shape), unit(X - (c - axis * stem * .6) + V(0, 0, .03)), 1 - .5 * br[:, 0, 0].repeat(15), .84, .75)

    def cone(s, p, d, size=.036):
        rng = s.rng; d = unit(d); S = perp(d, V(0, 0, 1.)); B = np.cross(d, S); n = 46; t = (np.arange(n) + .5) / n
        az = np.arange(n) * 2.39996; r = size * .42 * np.sin(np.pi * (t * .86 + .12)) ** .8; rad = np.cos(az)[:, None] * S + np.sin(az)[:, None] * B
        c0 = p + d * (t * size)[:, None]; tipd = unit(rad + d * lerp(-.15, .9, t)[:, None]); X = c0[:, None] + tipd[:, None] * (np.linspace(.25, 1, 3)[None, :, None] * r[:, None, None])
        c = lin(CONE) * rng.uniform(.7, 1.25, (n, 1, 1)) * np.array([.35, .8, 1.25])[None, :, None] * lerp(.6, 1.05, smooth(-.01, .012, X[..., 2:3]))
        s.strands(X, np.tile(np.array([.5, .95, .75]) * size * .24, (n, 1)), c, unit(X - p - d * size * .4 + V(0, 0, .004)), 0, .75, .5)

    def data(s): return tuple(np.concatenate(a) for a in (s.v, s.c, s.n, s.o, s.f))


def bend_path(p, d, l, rng, lift=0., wob=.12, n=4):
    """Slightly kinked shoot path that curls towards +y (lift)."""
    pts, q, d = [np.array(p, float)], np.array(p, float), unit(d)
    for _ in range(n): d = unit(d + V(0, lift, 0) + rng.normal(0, wob, 3) * V(1, .5, .7)); q = q + d * l / n; pts.append(q)
    return np.array(pts)


def star(seed, brown=0., tone=0., n=92):
    """One tuft looked at from its tip, slightly tilted, on a hidden shoot; centred in the cell."""
    rng = np.random.default_rng(seed); s = Spray(rng); W, H = dims('star_a'); c = V(0, H / 2, 0); t = rng.uniform(0, 6.28); ax = unit(V(np.cos(t) * .34, np.sin(t) * .34, 1))
    s.twig([c - ax * .06, c - ax * .03, c - ax * .004], .0036, .0028, OLDTWIG); s.burst(c, ax, .084, n, 16, 98, 27, brown=brown, tone=tone, loose=.24, spread=1.3, width=.0024); s.burst(c, ax, .046, 20, 5, 50, 9, brown=brown, tone=tone + .1, width=.0021, spread=2.); return s


def brush(seed, brown=0., tone=0., n=78):
    """One tuft from the side: open shaving brush on a short shoot."""
    rng = np.random.default_rng(seed); s = Spray(rng); W, H = dims('brush_a'); c = V(rng.normal(0, .004), .098, 0); ax = unit(V(rng.normal(0, .10), 1, rng.uniform(.05, .3)))
    s.twig([(0, 0, 0), (c[0] * .3 + rng.normal(0, .003), .045, 0), c - ax * .004], .0034, .0024, OLDTWIG); s.burst(c, ax, .070, n, 4, 94, 23, brown=brown, tone=tone, stem=.040, loose=.24, spread=1.3, width=.0024)
    s.burst(c - V(0, .034, 0), ax, .056, 24, 45, 98, 10, spread=1.5, width=.0023, brown=brown + .06, tone=tone + .06, stem=.02, dark=.85); return s


def spray(seed, shoots=5, brown=0., tone=0., cones=0):
    """Branchlet from above: short side shoots, each ending in an open tuft that faces the viewer."""
    rng = np.random.default_rng(seed); s = Spray(rng); W, H = dims('spray_a'); R = .070; top = H - R - .006
    axis = spline([(0, 0, 0), (rng.normal(0, .010), top * .36, .004), (rng.normal(0, .014), top * .70, 0), (rng.normal(0, .010), top, .012)], 30); s.twig(axis, .0036, .0020, OLDTWIG); tips = [(axis[-1], V(rng.normal(0, .3), .75, .75))]; side = rng.choice([-1, 1])
    for i in range(shoots):
        t = lerp(.20, .80, (i + .35) / shoots); a = axis[int(t * 29)]; side = -side; x = side * (W / 2 - R - .004) * rng.uniform(.62, 1.); q = V(x, np.clip(a[1] + abs(x) * rng.uniform(.35, .9), R * .9, H - R - .004), rng.uniform(-.02, .03)); P = spline([a, lerp(a, q, .5) + V(0, -.006, .01), q], 12); s.twig(P, .0023, .0016); tips.append((q, V(side * .75, .35, rng.uniform(.6, 1.2))))
    for k, (q, d) in enumerate(tips): s.burst(q, d, R * rng.uniform(.92, 1.10), int(rng.integers(58, 70)), 8, 98, 19, spread=1.4, loose=.24, brown=brown * rng.uniform(.4, 1.8), tone=tone + rng.uniform(-.06, .12), dark=rng.uniform(.88, 1.10), width=.0024)
    for i in range(cones): a = axis[int((.36 + .2 * i) * 29)]; sd = 1 if i % 2 else -1; s.cone(a + V(sd * .008, 0, .02), V(sd * .8, -.25, .5))
    return s


def fan(seed, shoots=5, brown=0., tone=0.):
    """Upright cluster from the side: the shoots leave a low fork at once, tufts end at uneven heights."""
    rng = np.random.default_rng(seed); s = Spray(rng); W, H = dims('fan_a'); R = .066; hub = V(rng.normal(0, .005), .035, 0); s.twig([(0, 0, 0), hub * V(.6, .5, 1), hub], .0036, .0030, OLDTWIG); xs = np.linspace(-1, 1, shoots) + rng.uniform(-.1, .1, shoots); hi = rng.permutation(np.linspace(0, 1, shoots))
    for x, h in zip(xs, hi):
        q = V(np.clip(x, -1, 1) * (W / 2 - R - .004), lerp(R * 1.5, H - R - .004, .25 + .75 * h * (1 - .35 * abs(x))), rng.uniform(-.03, .03)); s.twig(spline([hub, lerp(hub, q, .5) + V(q[0] * .22, -.01, 0), q], 20), .0024, .0016)
        s.burst(q, V(x * .6, 1, rng.uniform(-.1, .5)), R * rng.uniform(.95, 1.1), 62, 6, 100, 19, brown=brown, tone=tone + rng.uniform(-.06, .12), stem=.034, spread=1.4, loose=.24, dark=rng.uniform(.86, 1.10), width=.0024)
        if h > .4: s.burst(lerp(hub, q, .56), V(rng.choice([-1, 1]) * .8, .7, .4), R * .9, 34, 10, 100, 12, tone=tone, dark=.82, width=.0024, spread=1.5)
    return s


def pad_side(seed):
    """Cloud pad in profile at half scale: flat broken underside, domed crest of upright tufts, frayed ends."""
    rng = np.random.default_rng(seed); s = Spray(rng); W, H = dims('pad_side_a'); r = .043; n = 52
    for i in range(6): x = (i - 2.5) / 2.5 * W * .36; s.twig(spline([(x * .45, .030, -.04), (x * .75, .045 + .01 * rng.uniform(), -.04), (x, .06, -.04)], 12), .0030, .0018, OLDTWIG)
    for i in range(n):
        u = (i + rng.uniform(.2, .8)) / n * 2 - 1; top = (1 - abs(u) ** 2.4) * (H - 2 * r - .03) * rng.uniform(.55, 1.) + .005; lay = (i * .618) % 1; q = V(u * (W / 2 - r - .003), r + .012 + top * lay ** .7, (.5 - lay) * .06 + rng.uniform(-.02, .02))
        s.burst(q, V(u * 1.1, .75 + lay * .5, rng.uniform(-.2, .5)), r * rng.uniform(.88, 1.14), 32, 8, 104, 12, spread=4., loose=.2, width=.0026, tone=rng.uniform(-.08, .14), brown=.04, stem=.018, dark=lerp(.62, 1.14, lay) * rng.uniform(.85, 1.12))
    return s


def pad_top(seed):
    """The same pad from above: loose tufts in an uneven outline with small holes."""
    rng = np.random.default_rng(seed); s = Spray(rng); W, H = dims('pad_top'); r = .043; n = 70; c = V(0, H / 2, 0); ph = rng.uniform(0, 6.28, 3)
    for i in range(9): a = i * 2.39996; q = c + V(np.cos(a), np.sin(a), 0) * W * .27; s.twig(spline([c - V(0, 0, .05), lerp(c, q, .5) + V(.01, 0, -.045), q - V(0, 0, .05)], 12), .0030, .0016, OLDTWIG)
    for i in range(n):
        a, k = i * 2.39996 + rng.uniform(-.2, .2), np.sqrt((i + .5) / n); edge = 1 - .16 * (.5 + .5 * np.sin(3 * a + ph[0])) - .10 * (.5 + .5 * np.sin(5 * a + ph[1])); q = c + V(np.cos(a), np.sin(a), 0) * k * edge * (W / 2 - r - .003) + V(0, 0, .02 * (1 - k * k) + rng.uniform(-.02, .02))
        s.burst(q, V(np.cos(a) * k * 1.1, np.sin(a) * k * 1.1, .8), r * rng.uniform(.9, 1.14), 32, 8, 100, 12, spread=4., loose=.2, width=.0026, tone=rng.uniform(-.08, .14), brown=.04, stem=.012, dark=rng.uniform(.74, 1.16))
    return s


def dead_twig(seed):
    rng = np.random.default_rng(seed); s = Spray(rng); grey = np.array([128, 112, 98]) / 255
    axis = bend_path((0, 0, 0), (0, 1, 0), .31, rng, 0, .16, 7); s.twig(axis, .0042, .0012, grey)
    for i in range(9):
        a = axis[1 + i % 6]; sd = 1 if i % 2 else -1; P = bend_path(a, V(sd * rng.uniform(.6, 1.1), rng.uniform(.3, .9), rng.uniform(-.3, .3)), rng.uniform(.04, .11), rng, .05, .3, 4)
        s.twig(P, .002, .0008, grey)
        if i in (2, 5): s.tuft(P[-3:], 12, .06, 50, 20, brown=1., sag=.35)
        if i in (1, 4): s.cone(P[-1], V(sd * .5, -.3, .4), .034)
    return s


BUILD = {'star_a': lambda: star(31), 'star_b': lambda: star(32, tone=.08), 'star_c': lambda: star(33, n=76), 'star_d': lambda: star(34, tone=.16, n=84), 'star_e': lambda: star(35, brown=.42, tone=.2, n=72),
         'brush_a': lambda: brush(41), 'brush_b': lambda: brush(42, tone=.08), 'brush_c': lambda: brush(43, n=64), 'brush_d': lambda: brush(44, tone=.16), 'brush_e': lambda: brush(45, brown=.40, tone=.2, n=62), 'dead': lambda: dead_twig(51),
         'spray_a': lambda: spray(11, 5), 'spray_b': lambda: spray(12, 6, tone=.06), 'spray_c': lambda: spray(23, 5, tone=.1, cones=2), 'spray_d': lambda: spray(14, 4, brown=.24, tone=.2),
         'pad_side_a': lambda: pad_side(61), 'pad_side_b': lambda: pad_side(62), 'pad_top': lambda: pad_top(63), 'fan_a': lambda: fan(21), 'fan_b': lambda: fan(22, 4, tone=.1, brown=.05)}


def cell_uv(name, pad=3):
    """(u0, v0, u1, v1), v0 = twig root."""
    x, y, w, h = CELLS[name]; e = pad
    return ((x + e) / SIZE, 1 - (y + h - e) / SIZE, (x + w - e) / SIZE, 1 - (y + e) / SIZE)


def render(objs_mesh, attr, path, samples, size=SIZE, extent=None, threads=2):
    sc = bpy.context.scene; ob = objs_mesh; mat = ob.data.materials[0]; nt = mat.node_tree; nt.nodes['attr'].attribute_name = attr
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False
    sc.cycles.max_bounces = 0; sc.cycles.pixel_filter_type = 'GAUSSIAN'; sc.cycles.filter_width = 1.1
    sc.render.threads_mode = 'FIXED'; sc.render.threads = threads; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = size; sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'Raw'; sc.display_settings.display_device = 'sRGB'
    im = sc.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_mode = 'RGBA'; im.color_depth = '32'; sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path); a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img)
    return a.reshape(size, size, 4)[::-1].astype(np.float64)


def emission_material():
    m = bpy.data.materials.new('emit'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o, e, a = nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeAttribute'); a.name = 'attr'
    nt.links.new(a.outputs['Color'], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); return m


def fill_transparent(rgb, a, thr=.02):
    """Extend colours under the transparent area so mip levels do not darken the rims."""
    out = rgb.copy(); have = a > thr
    w = have.astype(float); acc = rgb * w[..., None]
    for s in (2, 6, 20, 80):
        b, bw = ndi.gaussian_filter(acc, (s, s, 0)), ndi.gaussian_filter(w, s); m = (~have) & (bw > 1e-3); out[m] = (b / np.maximum(bw, 1e-9)[..., None])[m]; have |= m
    return out


def save_webp(arr, name, q=90, alpha_q=100, size=None, exact=True):
    im = Image.fromarray((np.clip(arr, 0, 1) * 255 + .5).astype(np.uint8))
    if size: im = im.resize((size, size), Image.LANCZOS)
    im.save(tex(name), quality=q, alpha_quality=alpha_q, method=6, exact=exact)


def layout(build, cells, scale_of, grade=None, rim=4, size=SIZE, fit=None, rough=None, centre=()):
    """All cells in one flat mesh, x and y in atlas units. Every plant is scaled about its root to fill its cell, so nothing opaque ever
    touches a cell border. centre: plants that lean are centred first; fit keeps where their root went."""
    parts, k = [[], [], [], [], []], 0
    for name, fn in build.items():
        v, c, n, o, f = fn().data(); x, y, w, h = cells[name]; dx = (v[:, 0].min() + v[:, 0].max()) / 2 if name in centre else 0.; v = v - V(dx, 0, 0); sc = scale_of(name) / size; W, H = w / size / sc, h / size / sc; e = (rim(name) if callable(rim) else rim) / size / sc
        q = min((W / 2 - e) / np.abs(v[:, 0]).max(), (H - e) / v[:, 1].max()) if not name.startswith('star') else min((W / 2 - e) / np.abs(v[:, 0]).max(), (H / 2 - e) / np.abs(v[:, 1] - H / 2).max())
        print(f'{name}: {len(f)} tris, x {v[:, 0].min():.3f} {v[:, 0].max():.3f} of {W / 2:.3f}, y {v[:, 1].min():.3f} {v[:, 1].max():.3f} of {H:.3f}, fit {q:.2f}'); assert q > .66, name
        q = min(q, 1.25); fit = {} if fit is None else fit; fit[name] = q; fit.update({name + '_dx': dx * q} if dx else {}); org = V(0, H / 2 if name.startswith('star') else 0, 0); v = (v - org) * q + org
        P = np.stack([v[:, 0] * sc + (x + w / 2) / size, np.maximum(v[:, 1], 0) * sc + 1 - (y + h) / size, v[:, 2] * sc], 1); c = c if grade is None else c * grade(name)
        if rough: o = o.copy(); o[:, 1] = np.clip(next((v for k_, v in rough.items() if name.startswith(k_)), .9) + (o[:, 1] - .7) * .08, .80, .97)
        for lst, a in zip(parts, (P, np.clip(c, 0, 1), n * .5 + .5, o, f + k)): lst.append(a)
        k += len(v)
    return tuple(np.concatenate(a) for a in parts)


def bake_atlas(stem, data, gain=1., preview=False, flat=1., nsize=1024, tag='n'):
    """Renders colour, normal and orm of a flat atlas mesh. flat < 1 softens the normal map; gain scales alpha."""
    v, c, n, o, f = data; print(len(f), 'tris'); me = fast_mesh('atlas', v, f, extra={'col': c, 'nrm': n, 'orm': o}); me.materials.append(emission_material())
    ob = bpy.data.objects.new('atlas', me); sc = bpy.context.scene; sc.collection.objects.link(ob); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1; co = bpy.data.objects.new('c', cam); co.location = (.5, .5, 2); sc.collection.objects.link(co); sc.camera = co
    size, sp = (1024, 10) if preview else (SIZE, 32); un = lambda A: A[..., :3] / np.maximum(A[..., 3], 1e-4)[..., None]
    A = render(ob, 'col', f'{WORK}/{tag}_col.exr', sp, size); a = A[..., 3]; col = fill_transparent(un(A), a); nr = fill_transparent(un(render(ob, 'nrm', f'{WORK}/{tag}_nrm.exr', sp // 3, size)), a); om = fill_transparent(un(render(ob, 'orm', f'{WORK}/{tag}_orm.exr', sp // 3, size)), a)
    nr = unit(nr * 2 - 1); nr[..., 2] = np.maximum(nr[..., 2], .3); nr = unit(unit(nr) * V(flat, flat, 1)); s = np.where(col <= .0031308, col * 12.92, 1.055 * np.clip(col, 0, 1) ** (1 / 2.4) - .055); al = np.clip(a * gain, 0, 1)
    save_webp(np.dstack([s, al]), stem + '_color', 90); save_webp(nr * .5 + .5, stem + '_normal', 88, size=min(size, nsize)); save_webp(om, stem + '_orm', 80, size=512)
    print('mean srgb', (s * al[..., None]).sum((0, 1)) / al.sum() * 255, 'opaque', (al > .45).mean().round(3)); return al


def main(preview=False):
    rb.reset(); fit = {}; bake_atlas('needles', layout(BUILD, CELLS, lambda n: PXM[n.split('_')[0]], fit=fit), 1.05, preview, .55); json.dump(fit, open(FIT, 'w'))


if __name__ == '__main__':
    main('--preview' in sys.argv)

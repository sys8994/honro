"""Undergrowth atlas: leaves, fronds, blades and plumes modelled as geometry and rendered with the needle_atlas pipeline.

Output: leaves_{color,normal,orm}.webp (2048 colour). CELLS maps a name to its pixel rectangle; the plant root sits at the bottom centre.
orm: R = light transmission mask, G = roughness, B = 0.
"""
from kit import *
import json
import needle_atlas as NA
from needle_atlas import Spray, bend_path, lin

SIZE = 2048
FIT = os.path.join(TEX, 'leaves_fit.json')
rgb = lambda *c: lin(np.array(c) / 255.)
OLIVE, MOSS, RUST, CRIMSON, OCHRE, BROWN, STRAW = rgb(104, 108, 60), rgb(74, 92, 54), rgb(146, 82, 50), rgb(134, 46, 38), rgb(174, 130, 68), rgb(110, 80, 56), rgb(182, 162, 118)
BARKC = np.array([104, 84, 70]) / 255.
# name: (x, y, w, h) pixels from the top left
CELLS = {}
def cells(y, h, *items):
    x = 0
    for name, w in items: CELLS[name] = (x, y, w, h); x += w
    assert x <= SIZE, x
cells(0, 600, ('azalea_olive', 375), ('azalea_rust', 375), ('lespedeza', 375), ('azalea_sparse', 375), ('twig', 400), ('fern_young', 148))
cells(600, 560, ('fern_a', 216), ('fern_b', 216), ('fern_c', 216), ('fern_dry', 216), ('maple_a', 340), ('maple_b', 340), ('maple_c', 340), ('blade', 82), ('blade_dry', 82))
cells(1160, 632, ('grass_a', 140), ('grass_b', 140), ('grass_dry', 140), ('grass_seed', 170), ('plume_a', 280), ('plume_b', 300), ('plume_c', 330), ('maple_d', 380))
cells(1792, 256, ('tuft_eulalia_v1', 290), ('tuft_eulalia_v2', 290), ('tuft_grassclump_v1', 240), ('tuft_grassclump_v2', 240), ('tuft_grassclump_v3', 240), ('tuft_shrub_v1', 249), ('tuft_shrub_v2', 249), ('tuft_shrub_v3', 249))      # baked from lod0 by tuft_cards.py


def cell_uv(name, pad=3):
    x, y, w, h = CELLS[name]; return ((x + pad) / SIZE, 1 - (y + h - 2) / SIZE, (x + w - pad) / SIZE, 1 - (y + pad) / SIZE)


def sheets(s, P, S, W, col, nu=5, cup=.0, mask=1., rough=.62, soft=.35, ctr=None):
    """Batch of leaf blades. P (m,k,3) midribs, S (m,k,3) sideways unit vectors, W (m,k) half widths, col(t (1,k,1), u (1,1,nu)) -> (m,k,nu,3)."""
    m, k = P.shape[:2]; u = np.linspace(-1, 1, nu); T = unit(np.gradient(P, axis=1)); N = unit(np.cross(S, T)); flip = np.where(N[..., 2:] < 0, -1., 1.)
    X = P[:, :, None] + S[:, :, None] * (u[None, None, :, None] * W[..., None, None]) + (N * flip)[:, :, None] * (cup * np.abs(u)[None, None, :, None] * W[..., None, None])
    n = unit((N * flip)[:, :, None] - S[:, :, None] * (u[None, None, :, None] * cup * 1.1)); n = np.broadcast_to(n, X.shape)
    if ctr is not None: n = unit(n * (1 - soft) + unit(X - ctr) * soft)
    c = np.broadcast_to(col(np.linspace(0, 1, k)[None, :, None], u[None, None, :]), X.shape)
    i = np.arange(m * k * nu).reshape(m, k, nu) + s.k; a, b, cc, d = i[:, :-1, :-1], i[:, :-1, 1:], i[:, 1:, 1:], i[:, 1:, :-1]
    s.v.append(X.reshape(-1, 3)); s.n.append(n.reshape(-1, 3)); s.c.append(c.reshape(-1, 3)); o = np.zeros((m * k * nu, 3)); o[:, 0] = mask; o[:, 1] = rough; s.o.append(o)
    s.f.append(np.concatenate([np.stack([a, b, cc], -1).reshape(-1, 3), np.stack([a, cc, d], -1).reshape(-1, 3)])); s.k += m * k * nu


def curve(p, d, l, n, k=9, droop=.3):
    """(m,k,3) midribs from p along d (length l), bending towards -n."""
    t = np.linspace(0, 1, k)[None, :, None]; return p[:, None] + (d[:, None] * t - n[:, None] * droop * t * t) * np.reshape(l, (-1, 1, 1))


def shade(z, a=-.05, b=.05, lo=.62): return lerp(lo, 1.08, smooth(a, b, z))


def leaf_batch(s, p, d, n, l, w, base, rng, prof=None, vein=.75, droop=.25, k=11, nu=7, cup=.25, edge=None, spots=.3, nv=6):
    """Simple veined leaves. base (m,3) linear colours; edge: colour the rim drifts to."""
    m = len(p); d = unit(d); n = unit(n - d * (n * d).sum(1, keepdims=True)); P = curve(p, d, l, n, k, droop); S = np.repeat(np.cross(d, n)[:, None], k, 1); t = np.linspace(0, 1, k)[None]
    W = (prof(t) if prof else np.sin(np.pi * np.clip(t * .94 + .03, 0, 1) ** .85) ** .8) * np.reshape(w, (-1, 1)); W[:, 0] = .0006; W[:, -1] = .0002
    ph = rng.uniform(0, 6.28, (m, 1, 1)); sp = rng.uniform(0, 1, (m, k, nu)); z = P[:, :, None, 2]
    def col(t, u):
        mid = np.exp(-(u / .10) ** 2); lat = np.maximum(0, np.cos((t * nv - np.abs(u) * 1.1) * 6.283)) ** 6 * (1 - np.abs(u)) * .55; v = np.clip(mid + lat, 0, 1)[..., None]
        c = np.broadcast_to(base[:, None, None], (m, k, nu, 3)) * (1 + .10 * np.sin(t * 9 + u * 3 + ph))[..., None]
        if edge is not None: c = lerp(c, edge, (smooth(.35, 1.05, np.abs(u) * .7 + t * .45) * .8)[..., None])
        c = lerp(c, c * V(.62, .5, .42), ((sp > 1 - .10 * spots) * .8)[..., None]); return lerp(c, np.minimum(c * 1.55 + .02, .8), v * vein * .6) * shade(z)[..., None]
    sheets(s, P, S, W, col, nu, cup)


def azalea(seed, cols, density=1., H=.40, W=.25, bare=.0, big=1.):
    """Zigzag twigs with leaf whorls at their tips; cols = list of (colour, weight)."""
    rng = np.random.default_rng(seed); s = Spray(rng); axis = spline(bend_path((0, 0, 0), (0, 1, 0), H * .84, rng, .02, .15, 6), 40); axis[:, 0] -= np.linspace(0, 1, 40) * axis[-1, 0]; s.twig(axis, .0026, .0010, BARKC); tips = [(axis[-1], unit(axis[-1] - axis[-5]))]; sd = 1
    for i in range(13):
        t = lerp(.08, .94, i / 12); a = axis[int(t * 39)]; sd = -sd; l = (W * .5 - .024) * lerp(1.18, .42, t) * rng.uniform(.78, 1.08); d = unit(V(sd * rng.uniform(.8, 1.2), rng.uniform(.55, 1.1), rng.uniform(-.4, .5)))
        P = spline(bend_path(a, d, l, rng, .16, .2, 4), 20); s.twig(P, .0016, .0009, BARKC); tips.append((P[-1], unit(P[-1] - P[-4])))
        if l > .05:
            b = P[9]; d2 = unit(d + V(-sd * 1.1, .4, rng.uniform(-.5, .5))); Q = spline(bend_path(b, d2, l * .55, rng, .1, .2, 3), 12); s.twig(Q, .0012, .0008, BARKC); tips.append((Q[-1], unit(Q[-1] - Q[-3])))
    C, wt = np.array([c for c, _ in cols]), np.array([w for _, w in cols], float); wt /= wt.sum(); p, d, n, l, base = [], [], [], [], []
    for (q, dr) in tips:
        if rng.uniform() < bare: continue
        k = int(round(rng.integers(5, 8) * density)); a0 = rng.uniform(0, 6.28); S = perp(dr, V(0, 0, 1.)); B = np.cross(dr, S); tone = C[rng.choice(len(C), p=wt)]
        for j in range(k):
            a = a0 + j * 6.283 / k + rng.uniform(-.3, .3); r = np.cos(a) * S + np.sin(a) * B; op = np.radians(rng.uniform(35, 75)); dd = dr * np.cos(op) + r * np.sin(op)
            p.append(q - dr * rng.uniform(0, .012)); d.append(dd); n.append(unit(dr * np.sin(op) - r * np.cos(op) + V(0, 0, .8))); l.append(rng.uniform(.028, .046) * big); base.append(lerp(tone, C[rng.choice(len(C), p=wt)], rng.uniform(0, .6)) * rng.uniform(.8, 1.2))
    l = np.array(l); leaf_batch(s, np.array(p), np.array(d), np.array(n), l, l * rng.uniform(.17, .22, len(l)), np.array(base), rng, edge=RUST * .9, droop=.22); return s


def lespedeza(seed, H=.40, W=.25):
    """Bush clover: slender twigs with trifoliate oval leaflets."""
    rng = np.random.default_rng(seed); s = Spray(rng); axis = spline(bend_path((0, 0, 0), (0, 1, 0), H * .94, rng, .0, .08, 6), 40); axis[:, 0] -= np.linspace(0, 1, 40) * axis[-1, 0]; s.twig(axis, .0022, .0008, BARKC); stems = [axis]
    for i in range(9): t = lerp(.06, .78, i / 8); sd = 1 if i % 2 else -1; P = spline(bend_path(axis[int(t * 39)], V(sd * .8, .9, rng.uniform(-.3, .4)), W * .52 * lerp(1.05, .7, t), rng, .12, .1, 4), 30); s.twig(P, .0013, .0007, BARKC); stems.append(P)
    p, d, n, l, base = [], [], [], [], []
    for P in stems:
        L = d_arc(P); T = tangents(P); k = int(L / .020)
        for j in range(k):
            i = int(lerp(.18, .99, j / k) * (len(P) - 1))
            if rng.uniform() < .30: continue
            sd = 1 if j % 2 else -1; side = perp(T[i], V(0, 0, 1.)) * sd; pet = unit(side + T[i] * .7 + V(0, 0, rng.uniform(-.5, .8))); q = P[i] + pet * rng.uniform(.006, .014); tone = [OLIVE * .82, OCHRE * .85, MOSS * .85, RUST * .9][rng.choice(4, p=[.42, .30, .13, .15])] * rng.uniform(.8, 1.2)
            nn = unit(V(rng.normal(0, .5), rng.normal(0, .4), 1)); s2 = np.cross(pet, nn)
            for da, ll in ((0, 1.), (1.25, .85), (-1.25, .85)): p.append(q); d.append(pet * np.cos(da) + s2 * np.sin(da)); n.append(nn); l.append(.0185 * ll * rng.uniform(.8, 1.2)); base.append(tone * rng.uniform(.85, 1.12))
    l = np.array(l); leaf_batch(s, np.array(p), np.array(d), np.array(n), l, l * .30, np.array(base), rng, prof=lambda t: np.sin(np.pi * np.clip(t * .97 + .02, 0, 1)) ** .55, droop=.12, nv=5); return s


def d_arc(P): return np.linalg.norm(np.diff(P, axis=0), axis=1).sum()


def twig(seed, H=.40, W=.28):
    rng = np.random.default_rng(seed); s = Spray(rng); axis = spline(bend_path((0, 0, 0), (0, 1, 0), H * .95, rng, 0, .16, 7), 40); s.twig(axis, .0028, .0007, BARKC); ends = []
    for i in range(11):
        t = lerp(.12, .9, i / 10); sd = 1 if i % 2 else -1; P = spline(bend_path(axis[int(t * 39)], V(sd * .9, rng.uniform(.6, 1.1), rng.uniform(-.4, .4)), W * .48 * lerp(1.1, .5, t) * rng.uniform(.7, 1.1), rng, .12, .22, 4), 20); s.twig(P, .0014, .0006, BARKC); ends.append(P)
        for w, e in ((8, -1), (14, 1)): Q = spline(bend_path(P[w], unit(P[w] - P[w - 2]) + V(sd * e * .5, .5, rng.uniform(-.5, .5)), .035 * rng.uniform(.6, 1.3), rng, .1, .2, 3), 8); s.twig(Q, .0009, .0005, BARKC); ends.append(Q)
    k = [e for e in ends if rng.uniform() < .22]; m = len(k); tone = np.array([[RUST, BROWN, OCHRE][i % 3] for i in range(m)]); l = rng.uniform(.026, .042, m)
    leaf_batch(s, np.array([e[-1] for e in k]), np.array([unit(e[-1] - e[-3]) + rng.normal(0, .5, 3) - V(0, .7, 0) for e in k]), rng.normal(0, .5, (m, 3)) + V(0, 0, 1), l, l * .2, tone, rng, droop=.4); return s


def frond(seed, L=.67, W=.25, dry=0., pairs=21, lost=.07, scale=1., root=(0, 0, 0), dirn=(0, 1, 0)):
    """Bipinnate wood fern frond late in the year: tapering, twice divided, unevenly set; pinnae missing, folded or browned from the tip down."""
    rng = np.random.default_rng(seed); s = Spray(rng); L, W = L * scale, W * scale; n0 = V(0, 0, 1.); d0 = unit(np.array(dirn, float)); bow = rng.choice([-1, 1]) * rng.uniform(.008, .020); axis = spline(np.array([root, np.array(root) + d0 * L * .5 + np.cross(d0, n0) * bow, np.array(root) + d0 * L * .86, np.array(root) + d0 * L * .975 - np.cross(d0, n0) * bow * 1.6 - n0 * .02]), 80)
    s.strands(axis[None], np.linspace(.0040, .0008, 80)[None] * scale, np.tile(lerp(rgb(112, 84, 54), rgb(118, 108, 62), np.linspace(0, 1, 80)[:, None]) * lerp(.55, 1, smooth(0, .3, np.linspace(0, 1, 80)))[:, None], (1, 1, 1)), np.tile(n0, (1, 80, 1)), .3, .9)
    T = tangents(axis); ps, ds, ns, ls, ws, cs = [], [], [], [], [], []; R, RW, RC = [], [], []; wave = rng.uniform(0, 6.28, 2)
    for sd in (-1, 1):
        ts = lerp(.13, .99, (np.arange(pairs) / (pairs - 1)) ** .86) + rng.normal(0, .008, pairs)
        for t in np.clip(ts, .12, .99):
            if rng.uniform() < lost * (1.6 if t < .5 else .7) + dry * .10: continue
            i = int(t * 79); a, tt = axis[i], T[i]; env = np.interp(t, [.12, .22, .40, .62, .82, .94, 1], [.42, .80, 1., .80, .44, .18, .05]) * (W * .5 - .003); fold = rng.uniform() < .10 + dry * .3
            ang = np.radians(lerp(86, 46, t) + rng.normal(0, 6)); side = np.cross(tt, n0) * sd; d = tt * np.cos(ang) + side * np.sin(ang); l = env * rng.uniform(.80, 1.05) / max(np.sin(ang), .7) * (.72 if fold else 1); roll = rng.normal(0, .30) + (1.0 * sd if fold else 0); n = unit(n0 + np.cross(d, n0) * roll)
            pr = np.clip(smooth(.30, 1.02, t) * .85 + .16 * np.sin(t * 9 + wave[0] + sd) + rng.normal(0, .13) + dry * .8 + (.35 if fold else 0), 0, 1.3); green = lerp(rgb(62, 78, 46), rgb(98, 102, 54), rng.uniform()); tone = lerp(green, rgb(142, 112, 54), smooth(.22, .58, pr)); tone = lerp(tone, rgb(138, 86, 46), smooth(.55, .90, pr)); tone = lerp(tone, rgb(98, 66, 44), smooth(.88, 1.25, pr))
            q = max(4, int(round(l / (.0060 * scale ** .5)))); u = (np.arange(q) + .8) / (q + .4); hang = .16 + .22 * smooth(.6, 1, pr); P = a + d * (u * l)[:, None] - n * (hang * l * u * u)[:, None] + tt * (.13 * l * u * u)[:, None]
            mid = curve(a[None], d[None], [l], n[None], 8, hang)[0] + tt * (.13 * l * np.linspace(0, 1, 8) ** 2)[:, None]; R.append(mid); RW.append(np.linspace(.0012, .0003, 8) * scale); RC.append(np.tile(tone * 1.15, (8, 1)))
            pl = np.minimum(l * .20, .0165 * scale) * (1 - u) ** .60 * np.interp(u, [0, .12, 1], [.75, 1, 1]) * rng.uniform(.80, 1.12, q) + .0013          # leaflets shorten all the way to the point
            for e in (-1, 1):
                live = rng.uniform(0, 1, q) > .035 + dry * .07; side2 = np.cross(d, n) * e; dd = unit(side2 + d * .50 + rng.normal(0, .11, (q, 3))); burnt = (smooth(.45, 1., u) * rng.uniform(.2, 1.) * smooth(.15, .6, pr))[:, None]
                ps.append(P[live]); ds.append(dd[live]); ns.append((np.tile(n, (q, 1)) + rng.normal(0, .22, (q, 3)))[live]); ls.append(pl[live]); ws.append((np.minimum(pl * .27, l / q * .56) + .0004)[live]); cs.append((lerp(tone, rgb(112, 74, 46), burnt) * rng.uniform(.74, 1.20, (q, 1)) * lerp(.66, 1.08, u)[:, None])[live])
    s.strands(np.array(R), np.array(RW), np.array(RC), np.tile(n0, (len(R), 8, 1)), .5, .9)
    leaf_batch(s, *(np.concatenate(a) for a in (ps, ds, ns, ls, ws, cs)), rng, k=5, nu=5, vein=.35, droop=.35, cup=.35, nv=2, spots=.9); return s


def crozier(seed, H=.34, W=.084):
    """Young frond still rolled in at the tip."""
    rng = np.random.default_rng(seed); s = Spray(rng); a = np.linspace(0, 1, 90); th = np.interp(a, [0, .55, 1], [0, .25, 10.5]); r = np.interp(a, [0, .55, 1], [1, .85, .10]); P = np.zeros((90, 3)); step = H * 1.45 / 90
    for i in range(1, 90): P[i] = P[i - 1] + V(np.sin(th[i]), np.cos(th[i]), 0) * step * (r[i] if a[i] > .55 else 1.)
    P[:, 0] -= (P[:, 0].min() + P[:, 0].max()) / 2; P[:, 2] = np.linspace(0, .01, 90); c = lerp(rgb(112, 86, 54), rgb(100, 104, 56), a[:, None]); s.strands(P[None], np.linspace(.0044, .0020, 90)[None], c[None], np.tile(V(0, 0, 1.), (1, 90, 1)), .4, .9); T = tangents(P); p, d, n, l, b = [], [], [], [], []
    for i in range(24, 88):
        for e in (-1, 1):
            if rng.uniform() < .15: continue
            side = np.cross(T[i], V(0, 0, 1.)) * e; p.append(P[i]); d.append(unit(side + T[i] * .5 + rng.normal(0, .2, 3))); n.append(V(0, 0, 1) + rng.normal(0, .3, 3)); l.append(np.interp(i, [24, 45, 88], [.004, .016, .006]) * rng.uniform(.7, 1.2)); b.append(lerp(rgb(88, 104, 50), rgb(132, 102, 52), rng.uniform()) * rng.uniform(.8, 1.15))
    l = np.array(l); leaf_batch(s, np.array(p), np.array(d), np.array(n), l, l * .24, np.array(b), rng, k=5, nu=5, nv=2, spots=.5); return s


MAPLE_LOBES = np.radians([0, 30, -30, 60, -60, 92, -92, 128, -128]); MAPLE_LEN = np.array([1., .95, .95, .80, .80, .58, .58, .34, .34])


def maple(seed, tones, H=.70, W=.41, n=15, size=.056):
    """Korean maple spray: fine opposite twigs with nine-lobed leaves on long petioles, seen from above."""
    rng = np.random.default_rng(seed); s = Spray(rng); axis = spline(bend_path((0, 0, 0), (rng.normal(0, .06), 1, 0), H * .84, rng, .0, .10, 6), 50); wood = np.array([112, 80, 70]) / 255; s.twig(axis, .0030, .0010, wood); spots = [(axis[-1], unit(axis[-1] - axis[-4]))]
    for i in range(5):
        t = lerp(.20, .86, i / 4)
        for sd in (-1, 1):
            if rng.uniform() < .10: continue
            l = (W * .5 - size * .55) * lerp(1., .55, t) * rng.uniform(.75, 1.08); P = spline(bend_path(axis[int(t * 49)], V(sd, rng.uniform(.55, .95), rng.uniform(-.2, .2)), l, rng, .10, .12, 4), 20); s.twig(P, .0017, .0008, wood); spots += [(P[-1], unit(P[-1] - P[-3])), (P[11], unit(P[11] - P[9]))]
    p, d, nn, L, C = [], [], [], [], []
    for (q, dr) in spots:
        for sd in ((-1, 1) if rng.uniform() < .75 else (rng.choice([-1, 1]),)):
            pet = unit(dr + perp(dr, V(0, 0, 1.)) * sd * rng.uniform(.6, 1.3) + V(0, -.15, rng.uniform(-.3, .5))); e = q + pet * rng.uniform(.018, .038); e[0] = np.clip(e[0], -W / 2 + size * .85, W / 2 - size * .85); e[1] = np.clip(e[1], size, H - size * 1.0)
            tone = tones[rng.integers(len(tones))] * rng.uniform(.78, 1.2); s.strands(spline([q, lerp(q, e, .5) + V(0, .002, .004), e], 6)[None], np.full((1, 6), .0010), np.tile(tone * .8, (1, 6, 1)), np.tile(V(0, 0, 1.), (1, 6, 1)), .5, .6)
            p.append(e); d.append(unit(pet + V(0, -.25, 0))); nn.append(unit(V(rng.normal(0, .42), rng.normal(-.1, .35), 1))); L.append(size * rng.uniform(.75, 1.12)); C.append(tone)
    p, d, nn, L, C = map(np.array, (p, d, nn, L, C)); m = len(p); sd = np.cross(d, nn); nn = unit(np.cross(sd, d) * -1); nn *= np.sign(nn[:, 2:]) ; sd = unit(np.cross(d, nn))
    A, LL = MAPLE_LOBES[None, :, None], MAPLE_LEN[None] * L[:, None] * rng.uniform(.93, 1.05, (m, 9)); D = d[:, None] * np.cos(A) + sd[:, None] * np.sin(A); k = 15; t = np.linspace(0, 1, k)
    f = lambda a: np.repeat(a[:, None], 9, 1).reshape(-1, 3); wprof = np.interp(t, [0, .12, .30, .52, .75, 1], [.0, .11, .165, .150, .080, .0]) * (1 + .16 * np.sign(np.sin(t * 44)) * smooth(.25, .4, t))
    z = f(p)[:, 2]; tip = lerp(C, tones[0], .35)[:, None] * V(.85, .7, .7); base = f(C); tipc = np.repeat(tip, 9, 1).reshape(-1, 3)
    def col(tt, u):
        v = np.exp(-(u / .13) ** 2) * (1 - tt * .6) + .35 * np.maximum(0, np.cos((tt * 7 - np.abs(u) * 1.2) * 6.283)) ** 6 * (1 - np.abs(u)); c = lerp(base[:, None, None], tipc[:, None, None], (smooth(.35, 1.1, tt + np.abs(u) * .35))[..., None]); return lerp(c, np.minimum(c * 1.6 + .03, .8), (v * .5)[..., None]) * shade(z, -.03, .05, .7)[:, None, None, None]
    P = curve(f(p), D.reshape(-1, 3), LL.reshape(-1), f(nn), k, .26); S = np.cross(D.reshape(-1, 3), f(nn)); sheets(s, P, np.repeat(S[:, None], k, 1), wprof[None] * LL.reshape(-1, 1) * 1.12, col, 5, .25, rough=.55); return s


def blades(seed, n, H=.70, W=.15, w=.0030, dry=.2, arch=.35, spread=1., s=None, h0=.55):
    """Bundle of long grass blades rising from the bottom centre."""
    rng = np.random.default_rng(seed); s = s or Spray(rng); k = 24; t = np.linspace(0, 1, k); X0 = rng.normal(0, .06, n) * W; end = np.linspace(-1, 1, n) * spread * (W * .5 - .006) + rng.normal(0, .06, n) * W; end = np.clip(end, -W / 2 + .004, W / 2 - .004); rng.shuffle(end)
    L = H * np.clip(rng.uniform(h0, .99, n), 0, .99); x = X0[:, None] + (end - X0)[:, None] * t ** rng.uniform(1.4, 2.6, (n, 1)); y = L[:, None] * (t - arch * rng.uniform(0, 1, (n, 1)) * (np.abs(end) / (W * .5))[:, None] * t ** 3 * .5); z = rng.uniform(-.02, .02, (n, 1)) + 0 * t
    P = np.stack([x, y, z], 2); T = unit(np.gradient(P, axis=1)); tw = rng.uniform(-.9, .9, (n, 1)) + rng.uniform(-1, 1, (n, 1)) * t; S = unit(np.cross(T, V(0, 0, 1.)) * np.cos(tw)[..., None] + V(0, 0, 1.) * np.sin(tw)[..., None])
    prof = np.interp(t, [0, .08, .5, .8, 1], [.6, .8, 1., .62, .06]); g = rng.uniform(0, 1, (n, 1, 1, 1)); d = (rng.uniform(0, 1, (n, 1, 1, 1)) < dry) * 1.; base = lerp(rgb(86, 100, 50), rgb(118, 120, 62), g); base = lerp(base, STRAW * rng.uniform(.75, 1.1, (n, 1, 1, 1)), d)
    def col(tt, u):
        tt, u = tt[..., None], u[..., None]; c = lerp(base, STRAW * .92, smooth(.45, 1.05, tt + rng.uniform(-.2, .2, (n, 1, 1, 1))) * .85); c = c * lerp(.50, 1.06, smooth(0, .30, tt)); return c * (1 + .30 * np.exp(-(u / .22) ** 2) - .10 * np.abs(u))
    sheets(s, P, S, w * prof[None] * rng.uniform(.7, 1.25, (n, 1)), col, 5, .35, rough=.6); return s


def seedheads(seed, H=.70, W=.17):
    """Mountain grass culms with nodding, open dry panicles."""
    rng = np.random.default_rng(seed); s = blades(seed, 3, H, W, .0026, .6, .5, h0=.4)
    for i in range(4):
        x = (i - 1.5) * W * .15; ex = x + (i - 1.5) * W * .20; h = H * rng.uniform(.80, .985); P = spline([(x * .3, 0, 0), (x, h * .5, 0), (ex * .9, h * .85, 0), (ex + np.sign(ex) * .01, h - .004, 0)], 60); c = np.tile(lerp(rgb(130, 122, 70), STRAW, np.linspace(0, 1, 60)[:, None]), (1, 1, 1)); s.strands(P[None], np.linspace(.0016, .0007, 60)[None], c, np.tile(V(0, 0, 1.), (1, 60, 1)), .6, .7)
        T = tangents(P)
        for j in range(30):
            q = int(lerp(.70, .995, j / 29) * 59); sd = rng.choice([-1, 1]); l = .028 * np.sin(np.pi * lerp(.25, .98, j / 29)) * rng.uniform(.6, 1.2) + .004; d = unit(T[q] * 1.0 + perp(T[q], V(0, 0, 1.)) * sd * rng.uniform(.2, .8) + V(0, -.1, rng.uniform(-.3, .3))); Q = P[q] + d * l * np.linspace(0, 1, 5)[:, None] - UP * (l * .3 * np.linspace(0, 1, 5) ** 2)[:, None]
            s.strands(Q[None], np.full((1, 5), .0005), np.tile(STRAW * .8, (1, 5, 1)), np.tile(V(0, 0, 1.), (1, 5, 1)), .8, .7)
            for e in range(rng.integers(2, 5)): r = Q[min(4, 1 + e)]; dd = unit(d + rng.normal(0, .35, 3)); g = np.linspace(0, 1, 5); s.strands((r + dd * .0085 * g[:, None])[None], (np.array([.3, 1, 1, .7, .1]) * .0022)[None], np.tile(lerp(rgb(150, 112, 70), STRAW, rng.uniform()) * rng.uniform(.8, 1.2), (1, 5, 1)), np.tile(V(0, 0, 1.), (1, 5, 1)), .9, .65)
    return s


def plume(seed, H=.44, W=.20, open_=1., wind=.35, n=22):
    """Silver grass plume: slender racemes leave the upper axis almost parallel, arch over to the lee side and end in thin tips; short silky hairs."""
    rng = np.random.default_rng(seed); s = Spray(rng); ax = spline([(0, 0, 0), (0, H * .26, 0), (W * wind * .10, H * .50, 0), (W * wind * .34, H * .70, 0)], 40); s.strands(ax[None], np.linspace(.0028, .0010, 40)[None], np.tile(rgb(158, 132, 92), (1, 40, 1)), np.tile(V(0, 0, 1.), (1, 40, 1)), .3, .9)
    A, AW, AC, AN = [], [], [], []; silver, warm, core = rgb(222, 214, 200), rgb(196, 174, 142), rgb(140, 104, 84); g = np.linspace(0, 1, 4)[None, :, None]
    for i in range(n):
        t = lerp(.40, 1., (i / (n - 1)) ** .9); b = ax[int(t * 39)]; T0 = tangents(ax)[int(t * 39)]; az = i * 2.39996 + rng.uniform(-.5, .5); op = np.radians(lerp(20, 6, t) * open_ * rng.uniform(.4, 1.5)); l = H * lerp(.46, .30, t) * rng.uniform(.72, 1.08); d = unit(T0 * np.cos(op) + V(np.cos(az), 0, np.sin(az)) * np.sin(op)); u = np.linspace(0, 1, 14)[:, None]; lee = (.22 + wind * .75) * rng.uniform(.6, 1.3)
        P = b + d * l * u + V(l * lee, -l * (.10 + lee * .42), 0) * u ** 2.3; s.strands(P[None], np.linspace(.0009, .0003, 14)[None], np.tile(lerp(core, warm, .35), (1, 14, 1)), np.tile(V(0, 0, 1.), (1, 14, 1)), .6, .9); T = tangents(P); m = int(l / .00036); q = rng.uniform(.05, 1, m)
        p = np.stack([np.interp(q, u[:, 0], P[:, k]) for k in range(3)], 1); tt = unit(np.stack([np.interp(q, u[:, 0], T[:, k]) for k in range(3)], 1)); a = rng.uniform(0, 6.28, m); S = perp(tt, V(0, 0, 1.)); r = np.cos(a)[:, None] * S + np.sin(a)[:, None] * np.cross(tt, S); o = np.radians(rng.uniform(14, 40, m))[:, None]; dd = tt * np.cos(o) + r * np.sin(o)
        L = rng.uniform(.0048, .0088, m)[:, None, None] * lerp(1.15, .62, q)[:, None, None]; A.append(p[:, None] + dd[:, None] * L * g - UP * (.15 * L * g * g)); AW.append(np.tile(np.array([.9, 1., .7, .2]) * .00086, (m, 1))); deep = smooth(-.03, .03, p[:, 2] + (rng.uniform(-.02, .02)))[:, None, None]
        tone = lerp(warm, silver, np.clip(rng.uniform(.0, 1, (m, 1, 1)) * .6 + .5 * q[:, None, None], 0, 1)); tone = lerp(core, tone, lerp(.45, 1., smooth(.0, .45, q))[:, None, None]) * lerp(.62, 1.05, deep) * rng.uniform(.82, 1.10); AC.append(tone * lerp(.66, 1.05, g)); AN.append(np.repeat(unit(r * .5 + V(0, .1, .7))[:, None], 4, 1))
    s.strands(*(np.concatenate(a) for a in (A, AW, AC, AN)), 1., .95); return s


def long_blade(seed, H=.70, W=.09, dry=0.):
    """One broad silver-grass leaf with its pale midrib."""
    rng = np.random.default_rng(seed); s = Spray(rng); k = 40; t = np.linspace(0, 1, k); x = .004 * np.sin(t * 5); P = np.stack([x, t * H * .995, 0 * t], 1)[None]; S = np.tile(V(1, 0, 0.), (1, k, 1)); W2 = np.interp(t, [0, .05, .4, .75, 1], [.45, .62, 1, .7, .02])[None] * W * .40; ph = rng.uniform(0, 6, 5)
    def col(tt, u):
        c = lerp(lerp(rgb(98, 108, 58), rgb(150, 122, 74), dry), lerp(rgb(156, 140, 84), rgb(184, 158, 106), dry), smooth(.35, 1.05, tt + np.abs(u) * .22)[..., None]); c = c * lerp(.55, 1.05, smooth(0, .25, tt))[..., None]; streak = sum(np.sin(u * 14 * (i + 1) + ph[i] + tt * 2) for i in range(3)) / 3; c = c * (1 + .09 * streak)[..., None]
        c = lerp(c, rgb(150, 104, 60), (smooth(.80, 1.0, np.abs(u)) * smooth(.3, .8, tt) * .7)[..., None]); return lerp(c, rgb(210, 200, 164), (np.exp(-(u / .085) ** 2) * .75)[..., None])
    sheets(s, P, S, W2, col, 21, .25, rough=.55); return s


TONES = [CRIMSON, CRIMSON * V(1.3, 1.1, 1), RUST], [RUST, OCHRE, CRIMSON * 1.2], [OCHRE, RUST, OLIVE * 1.1, OCHRE * .85]
BUILD = {
    'azalea_olive': lambda: azalea(3, [(OLIVE, 5), (MOSS, 2), (RUST, 2), (OCHRE, 1)], big=1.1), 'azalea_rust': lambda: azalea(4, [(RUST, 5), (CRIMSON, 3), (OCHRE, 1), (BROWN, 2)], .95, big=1.08), 'lespedeza': lambda: lespedeza(5),
    'azalea_sparse': lambda: azalea(9, [(RUST, 3), (BROWN, 3), (OLIVE, 3)], .75, bare=.42), 'twig': lambda: twig(7), 'fern_young': lambda: crozier(26),
    'fern_a': lambda: frond(21), 'fern_b': lambda: frond(22, dry=.22, pairs=19), 'fern_c': lambda: frond(24, dry=.10, pairs=20, lost=.16), 'fern_dry': lambda: frond(23, dry=1., pairs=17, lost=.14),
    'maple_a': lambda: maple(31, TONES[0]), 'maple_b': lambda: maple(32, TONES[1]), 'maple_c': lambda: maple(33, TONES[2]), 'maple_d': lambda: maple(35, TONES[1], H=.68, size=.054),
    'grass_a': lambda: blades(41, 6), 'grass_b': lambda: blades(42, 7, dry=.35), 'grass_dry': lambda: blades(43, 6, dry=1.), 'grass_seed': lambda: seedheads(44),
    'plume_a': lambda: plume(51, open_=.45, wind=.14, n=20), 'plume_b': lambda: plume(52, open_=1.35, wind=.36, n=27), 'plume_c': lambda: plume(53, open_=.9, wind=.58, n=23), 'blade': lambda: long_blade(61), 'blade_dry': lambda: long_blade(62, dry=1.)}
HEIGHT = {'fern_young': .36, 'fern': .67, 'maple': .70, 'azalea': .40, 'lespedeza': .40, 'twig': .40, 'plume': .40}                    # metres a cell is high

# final grade per family: late-autumn warmth, so shaded plants do not go teal under the violet sky; roughness of dead or matt surfaces
GRADE = {'fern': (1.10, .96, .74), 'grass': (.88, .77, .58), 'plume': (.86, .82, .75), 'blade': (.92, .82, .62), 'lespedeza': (1.0, .92, .72), 'azalea_olive': (1.04, .95, .76)}
ROUGH = {'plume': .95, 'grass': .93, 'blade': .90, 'fern': .93, 'maple': .88, 'azalea': .87, 'lespedeza': .90, 'twig': .92}
def family(table, name, default): return next((v for k, v in table.items() if name.startswith(k)), default)
def scale_of(name): return CELLS[name][3] / family(HEIGHT, name, .70)
def dims(name): return CELLS[name][2] / scale_of(name), CELLS[name][3] / scale_of(name)


def main(preview=False):
    rb.reset(); fit = {}; keep = [n for n in CELLS if n in BUILD]; data = NA.layout({n: BUILD[n] for n in keep}, CELLS, scale_of, lambda n: family(GRADE, n, (1, 1, 1)), lambda n: 12 if n.startswith('plume') else 5, SIZE, fit, ROUGH, ('plume_a', 'plume_b', 'plume_c'))
    a = NA.bake_atlas('leaves', data, 1.2, preview, .5, 1024, 'l'); json.dump(fit, open(FIT, 'w')); k = len(a) / SIZE
    for n in keep:          # nothing may be cut off by its cell
        x, y, w, h = (int(round(q * k)) for q in CELLS[n]); c = a[y:y + h, x:x + w]; edge = max(c[:, :2].max(), c[:, -2:].max(), c[:2].max()); assert edge < .3, f'{n} touches its cell border ({edge:.2f})'


if __name__ == '__main__': main('--preview' in sys.argv)

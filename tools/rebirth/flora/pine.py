"""Korean red pine (Pinus densiflora): five crowns on the shared collision trunk, a dead snag and two saplings.

pine.glb = pine_v1..v5__lod0..3, pine_snag__lod0..1, pine_sapling_v1..v2__lod0..1.
Skeleton: trunk hull spline -> heavy kinked limbs -> sub-limbs -> pads (branchlets with needle tufts at their shoot tips).
The skeleton and every tuft are the same in all lods; lod1 and lod2 merge neighbouring tufts into larger cards and are
scaled until they cover the same area on screen as lod0. lod3 comes from pine_cards.py.
Bark slots: RB_bark_pine (plates; U = angle, V = height in metres on the trunk), RB_bark_pine_upper (thin flaky bark).
"""
from kit import *
import json
import needle_atlas as NA

# collision hull of the runtime (x, y, z, radius), three.js axes
HULL = np.array([(-.02, -.04, -.04, .28), (-.20, .98, -.12, .19), (-.24, 2.20, -.20, .145), (.08, 3.40, -.21, .105)])
CELL = {k: NA.cell_uv(k) for k in NA.CELLS}
FIT = json.load(open(NA.FIT)); DIM = {k: tuple(q / FIT[k] for q in NA.dims(k)) for k in NA.CELLS}      # true size of every card in metres
STARS, BRUSHES, SPRAYS, FANS = ('star_a', 'star_b', 'star_c', 'star_d'), ('brush_a', 'brush_b', 'brush_c', 'brush_d'), ('spray_a', 'spray_b', 'spray_a', 'spray_c'), ('fan_a', 'fan_b')
GREY, RUSTY, FLAKY, TWIGC, SOIL = V(.45, .43, .40), V(.86, .56, .37), V(.68, .54, .41), V(.60, .53, .47), V(.50, .42, .33)       # vertex tints: old plates, plates near the seam, flaky bark, twigs, earth on the roots
SWITCH = (83., 32., 9.)      # pixels per metre when the runtime leaves lod0, lod1, lod2 (640, 250, 70 px for a 7.7 m tree)


# --- variants --------------------------------------------------------------------------------------------------------------
# top: trunk above the hull (x, y, z, r).
# L(y on the trunk, azimuth (0 = +x, 90 = +z), length, elevations (start, middle, end) in degrees, base radius, end pad radius,
#   subs = [(where on the limb, turn, length, elevations, pad radius)])
# burls [(y, azimuth, bulge)], flat [(y, azimuth, depth)], stubs [(y, azimuth, length)], seam: height where the plates give way to flaky bark
def L(y, az, l, el, r, rad, *subs): return dict(y=y, az=az, l=l, el=el, r=r, rad=rad, subs=subs)


SPECS = {
 # classic: long low limb to one side, flat umbrella top
 'v1': dict(seed=5, dens=1.10, u0=.0, reach=.92, seam=2.42, burls=[(.98, 60, .027), (1.62, 255, .021)], flat=[(1.30, 150, .017)], roots=5, top=[(.34, 4.05, -.08, .080), (.33, 4.52, .10, .057), (.50, 4.86, .15, .032)], crown=(.52, [(.55, 140, .42, (20, 15, 25), .46), (.75, -80, .38, (15, 10, 30), .42)]),
    limbs=[L(2.50, 197, 2.15, (24, -14, 26), .074, .60, (.44, -56, .72, (18, 5, 20), .48), (.62, 46, .66, (35, 14, 22), .52), (.80, -48, .45, (26, 18, 24), .42)),
           L(2.92, 22, 1.95, (30, -10, 22), .066, .58, (.42, 60, .62, (24, 10, 22), .46), (.60, -52, .70, (30, 10, 18), .50)),
           L(3.42, 284, 1.45, (40, 4, 20), .050, .54, (.5, 62, .55, (22, 10, 20), .44)),
           L(3.60, 116, 1.40, (36, 0, 24), .050, .54, (.55, -58, .52, (28, 12, 20), .42)),
           L(4.08, 208, 1.10, (44, 10, 16), .042, .52),
           L(4.36, 350, .90, (46, 16, 12), .036, .50)], stubs=[(1.98, 95, .20), (2.08, 310, .11), (2.30, 160, .20), (3.14, 250, .26), (3.86, 60, .16)], dead=4),
 # wind-swept: everything streams to +x, one stubborn counter limb, two dead limbs on the weather side
 'v2': dict(seed=17, dens=1.18, u0=.21, seam=2.62, burls=[(.74, 200, .024)], flat=[(1.05, 20, .019), (1.75, 230, .013)], roots=5, top=[(.42, 4.02, -.10, .078), (.86, 4.46, .02, .056), (1.34, 4.74, .10, .032)], crown=(.50, [(.40, 60, .46, (20, 8, 20), .44), (.70, -65, .42, (16, 8, 20), .44)]),
    limbs=[L(2.46, 338, 2.35, (18, -12, 18), .076, .62, (.40, 48, .70, (24, 8, 18), .50), (.60, -44, .72, (28, 8, 16), .50), (.80, 40, .44, (24, 14, 20), .42)),
           L(3.02, 58, 1.70, (32, -4, 18), .058, .56, (.52, -58, .62, (26, 6, 16), .48)),
           L(3.36, 296, 1.55, (30, 2, 18), .052, .54, (.52, 55, .60, (26, 8, 16), .46)),
           L(3.70, 184, 1.05, (52, 14, 8), .044, .50, (.6, 60, .40, (24, 10, 10), .38)),
           L(4.05, 30, 1.30, (30, 8, 14), .042, .54, (.55, -60, .45, (20, 8, 16), .40))], stubs=[(2.62, 170, .52), (3.18, 215, .36), (2.02, 120, .16), (1.92, 285, .10)], dead=5),
 # twin leaders above 3.3 m, compact domed umbrella
 'v3': dict(seed=29, dens=1.18, u0=.43, seam=2.30, burls=[(1.22, 320, .028), (.66, 110, .020)], flat=[(.95, 215, .015)], roots=4, top=[(.26, 3.92, -.36, .082), (.62, 4.46, -.50, .056), (.78, 4.92, -.42, .030)], crown=(.52, [(.5, 80, .44, (24, 10, 20), .44), (.72, -100, .40, (18, 8, 20), .42)]),
    limbs=[L(3.14, 128, 2.05, (62, 46, 34), .078, .54, (.40, -70, .66, (16, 0, 22), .46), (.56, 72, .62, (18, 6, 22), .48), (.74, -62, .44, (20, 10, 20), .42)),
           L(2.58, 210, 1.55, (28, -12, 26), .058, .56, (.55, 52, .58, (26, 6, 22), .46)),
           L(2.80, 345, 1.75, (22, -10, 26), .060, .58, (.48, -54, .62, (24, 6, 22), .48), (.68, 48, .50, (28, 12, 22), .42)),
           L(3.72, 40, 1.20, (38, 4, 18), .044, .52, (.55, 58, .42, (22, 10, 18), .40)),
           L(3.86, 268, 1.25, (40, 6, 18), .046, .54, (.55, -58, .46, (22, 10, 18), .42))], stubs=[(2.05, 40, .22), (1.95, 200, .09), (2.95, 90, .18)], dead=4),
 # grand old tree: five storeys, wide gaps, long drooping lower limb
 'v4': dict(seed=41, group=4.7, u0=.64, reach=.97, seam=2.58, burls=[(.86, 300, .027), (1.48, 95, .025)], flat=[(1.20, 190, .018)], dens=.86, rings=3, sides2=2, roots=5, top=[(.40, 4.10, -.10, .094), (.36, 4.72, .16, .076), (.66, 5.30, .20, .054), (.62, 5.72, .10, .032)], crown=(.60, [(.40, 100, .50, (22, 10, 18), .50), (.62, -90, .52, (18, 8, 18), .50), (.80, 170, .42, (20, 10, 20), .44)]),
    limbs=[L(2.55, 12, 2.80, (20, -20, 14), .088, .64, (.34, 58, .80, (22, 0, 18), .50), (.52, -50, .84, (26, 4, 18), .54), (.70, 48, .62, (26, 8, 18), .48)),
           L(3.02, 172, 2.35, (34, -6, 20), .078, .62, (.42, -55, .74, (24, 4, 18), .52), (.62, 50, .70, (28, 8, 18), .52)),
           L(3.50, 262, 1.75, (36, -2, 20), .060, .58, (.50, 56, .62, (24, 6, 18), .48)),
           L(3.82, 84, 1.80, (34, 0, 18), .060, .58, (.50, -56, .62, (24, 6, 18), .48)),
           L(4.42, 196, 1.45, (40, 6, 14), .050, .56, (.55, 58, .50, (22, 8, 16), .44)),
           L(4.80, 335, 1.35, (40, 6, 14), .046, .56, (.55, -58, .48, (22, 8, 16), .44))], stubs=[(2.10, 215, .24), (1.94, 60, .12), (3.30, 40, .34), (4.20, 300, .2)], dead=6),
 # broad flat-topped spreading pine, heavy ascending limbs, crown wider than high
 'v5': dict(seed=59, group=4.5, u0=.82, reach=.90, seam=2.36, burls=[(1.10, 140, .029)], flat=[(.80, 280, .017), (1.55, 60, .015)], dens=.92, roots=5, top=[(.42, 3.98, -.04, .088), (.86, 4.62, .06, .066), (1.02, 5.18, -.10, .036)], crown=(.58, [(.45, 75, .54, (20, 6, 16), .50), (.70, -85, .50, (16, 6, 18), .48)]),
    limbs=[L(3.00, 188, 2.95, (50, 20, 10), .092, .64, (.38, 62, .80, (14, -4, 22), .52), (.56, -56, .86, (20, 6, 16), .56), (.76, 50, .60, (18, 8, 16), .50)),
           L(2.60, 262, 2.05, (34, -10, 24), .070, .60, (.46, 54, .70, (22, 4, 20), .50), (.66, -50, .56, (24, 8, 20), .46)),
           L(3.30, 62, 2.35, (44, 16, 10), .074, .60, (.42, -60, .74, (16, 0, 18), .50), (.62, 54, .70, (18, 6, 16), .52)),
           L(2.76, 352, 1.95, (24, -14, 24), .064, .58, (.50, 54, .64, (24, 6, 20), .48)),
           L(3.92, 300, 1.70, (38, 10, 10), .054, .58, (.52, -58, .60, (18, 6, 14), .48))], stubs=[(2.04, 120, .22), (2.12, 335, .10), (3.55, 150, .30), (2.9, 20, .15)], dead=5),
}


def limb_path(rng, p0, az, l, el, wig=1., kinks=None):
    """Direction walk: elevation follows el, heading and pitch break at a few old kinks. Dense polyline, step ~.03 m."""
    n = max(8, int(round(l / .03))); t = np.linspace(0, 1, n); e = np.interp(t, [0, .42, 1], el); a = np.full(n, float(az))
    k = kinks if kinks is not None else max(2, int(round(l / .42))); at = (np.arange(1, k + 1) + rng.uniform(-.3, .3, k)) / (k + .6); sg = rng.choice([-1, 1])
    for i, q in enumerate(at):
        w = smooth(q - .035 / max(l, .4), q + .055 / max(l, .4), t); sg = -sg if rng.uniform() < .8 else sg
        a += sg * rng.uniform(16, 40) * wig * w * (1 if i else .55); e = e + rng.normal(0, 13) * wig * w
    a -= (a.mean() - az) * smooth(0, .4, t); e = np.radians(np.clip(e, -40, 85)); a = np.radians(a)
    d = np.stack([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)], 1); P = np.concatenate([[np.zeros(3)], np.cumsum(d, 0) * l / n]) + p0
    return P


def ring_stations(P, step, bend=.40):
    """Indices on a dense path: denser where it bends."""
    T = tangents(P); ds = np.linalg.norm(np.diff(P, axis=0), axis=1); da = np.arccos(np.clip((T[1:] * T[:-1]).sum(1), -1, 1))
    w = np.r_[0, np.cumsum(ds / step + da / bend)]; n = max(2, int(round(w[-1])) + 1); return np.unique(np.searchsorted(w, np.linspace(0, w[-1], n) - 1e-9).clip(0, len(P) - 1))


class Pine:
    FADE, TWIGS, CROWN = (4.2, 2.6), (2.25, 3.5), -1.      # heights: where bulges of the trunk die away, where dead twigs sit, from where the far cards show foliage

    def __init__(s, key, spec, lod):
        s.key, s.sp, s.lod = key, spec, lod; s.bark, s.upper, s.cards, s.tufts, s.hubs, s.twig_ends, s.bad, s.starts, s.shell_tree = Mesh(), Mesh(), [], [], [], [], [], [], None; rng = np.random.default_rng(spec['seed'] + 900)
        s.nx = Noise1(rng, 3, .55); s.nt = [Noise1(rng, 3, .9) for _ in range(4)]; s.ph = rng.uniform(0, 6.28, 8); s.trunk()

    # .. trunk ...................................................................................................................
    def ring_noise(s, th, y, k=(3, 5, 8)):
        """Smooth noise around the trunk, about +-1."""
        return sum(np.cos(th * q + s.ph[i] + 2.2 * s.nt[i](y * 1.1)) * w for i, (q, w) in enumerate(zip(k, (.5, .32, .24))))

    def seam(s, th): return s.sp.get('seam', 2.45) + .20 * s.ring_noise(th, 0 * th, (2, 5, 9)) + .07 * np.sin(th * 13 + s.ph[4])

    def tint(s, v, _=None):
        """Lower bark: grey-brown plates, tongues of orange climbing in towards the seam, damp dark foot."""
        th = np.arctan2(v[:, 2] - np.interp(v[:, 1], s.C[:, 1], s.C[:, 2]), v[:, 0] - np.interp(v[:, 1], s.C[:, 1], s.C[:, 0])); y = v[:, 1] - s.seam(th) + .34 * s.ring_noise(th, v[:, 1] * 1.6)
        k = (.42 * smooth(-1.15, -.45, y) + .58 * smooth(-.55, .0, y))[:, None]; g = 1 + .10 * s.nx(v[:, 1] * 1.7 + np.cos(th))[:, None] + .05 * s.ring_noise(th, v[:, 1] * 3)[:, None]; damp = smooth(.55, -.02, v[:, 1])[:, None]
        return lerp(GREY, RUSTY, k) * g * lerp(V(1, 1, 1), V(.80, .82, .74), damp)

    def tint_up(s, v, _=None):
        g = 1 + .16 * s.nx(v[:, 1] * 1.3 + v[:, 0] * 2 + v[:, 2] * 1.7)[:, None]; k = .5 + .5 * s.nt[1](v[:, 1] * 2.1 - v[:, 0] * 1.9 + v[:, 2] * 1.3)      # rusty and greyish stretches
        return FLAKY * g * lerp(V(1.05, .98, .90), V(.86, .94, 1.02), np.clip(k, 0, 1)[:, None])

    def relief(s, th, y):
        """Bulges and hollows in metres: every variant has its own old trunk inside the 3 cm tolerance of the hull."""
        th, y = np.broadcast_arrays(np.asarray(th, float), np.asarray(y, float)); fade = smooth(*s.FADE, y); wrap = lambda a: np.angle(np.exp(1j * a))
        d = .0085 * np.cos(2 * th + s.ph[0] + 1.6 * s.nt[0](y * .8)) + .0065 * np.cos(3 * th + s.ph[1] + 2.4 * s.nt[1](y)) + .0045 * np.cos(5 * th + s.ph[2] + 3 * s.nt[2](y)) + .008 * s.nt[3](y * 1.5)
        for (yy, a, h) in s.sp.get('burls', []): q = np.hypot(wrap(th - np.radians(a)) / .42, (y - yy) / .060); d = d + h * np.exp(-q ** 2 * .9) - h * .55 * np.exp(-((q - .0) / .34) ** 2) * (h > .024) + .010 * np.exp(-((q - 1.5) / .4) ** 2)
        for (yy, a, h) in s.sp.get('flat', []): d = d - h * np.exp(-(wrap(th - np.radians(a)) / .55) ** 2 - ((y - yy) / .34) ** 2)
        return d * fade

    def axis(s):
        """Centre line and radius of the trunk (x, y, z, r), from below the ground to the leader."""
        mid = [lerp(HULL[i], HULL[i + 1], .5) for i in (1, 2)]; return np.concatenate([[(.0, -.34, -.03, .30)], HULL[:2], mid[:1], HULL[2:3], mid[1:], HULL[3:], np.array(s.sp['top'], float)])

    def trunk(s):
        sp, lod, rng = s.sp, s.lod, np.random.default_rng(s.sp['seed'] + 1)
        fine = spline(s.axis(), 600); fine[:, 1] = np.maximum.accumulate(fine[:, 1] + np.arange(600) * 1e-7); s.C = fine; s.wood = Limb(fine[:, :3], fine[:, 3])
        n = sp.get('roots', 5); s.root_az = (np.arange(n) + rng.uniform(-.26, .26, n)) * 2 * np.pi / n + rng.uniform(0, 6); s.root_l = rng.permutation(np.linspace(.34, 1.06, n)) * rng.uniform(.9, 1.1, n); s.root_m = lerp(.72, 1.18, (s.root_l - .3) / .8); s.root_w = rng.uniform(-1, 1, (n, 3)); s.root_f = rng.uniform(.30, .52, (n, 2)); s.grain = rng.uniform(0, 1, 4096); s.shell()

    def shell(s): 
        if s.lod == 2: s.simple_trunk(); return
        s.stem(lambda th: s.seam(th), s.bark); s.upper_trunk(s.sp.get('seam', 2.45) - .42)

    def at(s, y): return np.array([np.interp(y, s.C[:, 1], s.C[:, k]) for k in range(4)])

    def stem(s, top, mesh, lip=.010, rows=None):
        """Plated trunk and its surface roots as one surface. Columns are bundled per root: valley, flanks, ridge, flanks, valley; the uv seams hide in
        the valleys. Above the flare the columns spread evenly. top(theta): ragged upper edge of the plates."""
        lod = s.lod; offs = np.array([-1, -.5, 0, .5, 1.]) if lod == 0 else np.array([-1, 0, 1.]); n = len(s.root_az); m = len(offs) + 2; az = np.sort(s.root_az); order = np.argsort(s.root_az); gap = np.diff(np.r_[az, az[0] + 2 * np.pi]); lo, hi = az - np.roll(gap, 1) / 2, az + gap / 2; q = np.linspace(-1, 1, m)
        even = np.concatenate([np.interp(np.linspace(0, 1, m), [0, 1], [a, b]) for a, b in zip(lo, hi)]); wide = np.minimum(.36, .40 * np.minimum(gap, np.roll(gap, 1))); tight = np.concatenate([np.r_[a, c + offs * w, b] for a, b, c, w in zip(lo, hi, az, wide)]); mid = np.repeat(az, m); o = np.tile(np.r_[-1.5, offs, 1.5], n)
        jit = lambda th, y: .0045 * (s.grain[(np.floor((th % 6.2832) / 6.2832 * 30 + .5).astype(int) % 30 * 131 + np.floor(np.asarray(y) * 40).astype(int) * 17) % 4096] - .5) * 2 if lod == 0 else 0.
        if rows is None:
            rows = np.r_[.50, .62, np.linspace(.76, 1.96, 12)] if lod == 0 else np.r_[.50, np.linspace(.86, 1.9, 4)]
            if lod == 0:
                for (yy, _, _) in s.sp.get('burls', []): rows = np.r_[rows[np.abs(rows - yy) > .036], yy + np.array([-.09, -.045, 0, .045, .09])]
                rows = np.unique(np.round(rows, 3))
        V_, U_, N_ = [], [], len(even); grid = []
        def ring(th, y, r, uy, blend):
            c = np.stack([np.interp(y, s.C[:, 1], s.C[:, k]) for k in (0, 2)], 1); V_.append(np.stack([c[:, 0] + np.cos(th) * r, y, c[:, 1] + np.sin(th) * r], 1)); d = th - mid
            U_.append(np.stack([s.sp.get('u0', 0.) - (mid / (2 * np.pi) + lerp(d / (2 * np.pi), d * r * 1.1, blend)), uy], 1)); grid.append(len(V_) - 1)
        rad = lambda y: np.interp(y, s.C[:, 1], s.C[:, 3]); T = top(even)                                                # ragged edge: raised rim, then tucked under
        for f_, e in ((1., -.012), (.997, lip)): y = rows[-1] + (T - rows[-1]) * f_; ring(even, y, rad(y) + s.relief(even, y) + e, y, 0.)
        for f_ in ((.80, .52, .26) if lod == 0 else (.5,)): y = rows[-1] + (T - rows[-1]) * f_; ring(even, y, rad(y) + s.relief(even, y) + jit(even, y) + lerp(.002, lip * .8, f_), y, 0.)
        for y0 in rows[::-1]: y = np.full(N_, y0); ring(even, y, rad(y) + s.relief(even, y) + jit(even, y), y, 0.)
        amp = np.repeat(s.root_m[order], m); prof = np.interp(np.abs(o), [0, .5, 1, 1.5], [1, .74, .30, 0.])
        for y0, k in (((.36, .38), (.24, .80)) if lod == 0 else ((.27, .70),)):
            y = np.full(N_, y0); th = lerp(even, tight, k); f = (.50 - y0) / .5; ring(th, y, rad(y) + s.relief(th, y) + f ** 1.7 * (.150 * prof * amp + .012), y, smooth(.5, .2, y0))
        # foot: the last closed ring follows the first cross-section of every root and sinks between them
        yb = np.interp(np.abs(o), [0, .5, 1, 1.5], [.135, .085, -.030, -.055]) * np.where(np.abs(o) < .9, amp, 1); r0 = .262 + .092 * prof * amp; ring(tight, yb, r0, .24 - (.24 - yb) * 1.05, 1.); foot = len(V_) - 1
        ring(tight, np.full(N_, -.25), np.where(np.abs(o) < .9, .24, .268), np.full(N_, -.28), 1.); skirt = len(V_) - 1
        v = np.concatenate(V_); uv = np.concatenate(U_); F = []
        for a in range(foot):
            i = np.arange(N_ - 1); i = i[(i + 1) % m != 0]; A, B = a * N_ + i, (a + 1) * N_ + i; F += [np.stack([A, A + 1, B], 1), np.stack([A + 1, B + 1, B], 1)]
        i = np.arange(N_ - 1); i = i[((i % m) == 0) | ((i % m) == m - 2)]; A, B = foot * N_ + i, skirt * N_ + i; F += [np.stack([A, A + 1, B], 1), np.stack([A + 1, B + 1, B], 1)]
        steps = np.array([.16, .32, .48, .64, .82, 1.]) if lod == 0 else np.array([.3, .62, 1.]); count = len(v); extra_v, extra_u = [], []; s.root_lines = []
        for j, a in enumerate(az):
            i = order[j]; l, w = s.root_l[i], s.root_w[i]; d, p = V(np.cos(a), 0, np.sin(a)), V(-np.sin(a), 0, np.cos(a)); base = V(np.interp(.1, s.C[:, 1], s.C[:, 0]), 0, np.interp(.1, s.C[:, 1], s.C[:, 2])); am = s.root_m[i]; cols = foot * N_ + j * m + 1 + np.arange(len(offs)); prev = cols
            line = [np.r_[base + d * (r0[j * m + 1 + len(offs) // 2]), .135 * am]]
            for t in steps:
                c = base + d * (r0[j * m + 1 + len(offs) // 2] + l * t) + p * (np.sin(t * 2.6 + w[0]) - np.sin(w[0])) * .13 * l * np.sign(w[1]) * smooth(0, .3, t); h = np.interp(t, [0, .16, .32, .48, .64, .82, 1.], [.135, .088, .054, .024, -.012, -.055, -.12]) * (am if t < .5 else 1) + .010 * w[2] * np.sin(t * 9 + w[1] * 3); hw = np.interp(t, [0, .16, .32, .55, .8, 1.], [.112, .082, .060, .042, .026, .010]) * am; dep = np.interp(t, [0, .3, .6, 1.], [.165, .125, .085, .04])
                extra_v.append(c + p * (offs * hw)[:, None] + UP * (h - np.abs(offs) ** 1.8 * dep)[:, None]); cu = uv[cols[len(offs) // 2]]; extra_u.append(np.stack([cu[0] - offs * hw * 1.3, np.full(len(offs), cu[1] - l * t)], 1)); cur = count + np.arange(len(offs)); count += len(offs)
                k = np.arange(len(offs) - 1); F += [np.stack([prev[k], prev[k + 1], cur[k]], 1), np.stack([prev[k + 1], cur[k + 1], cur[k]], 1)]; prev = cur; line.append(np.r_[c, h])
            s.root_lines.append((np.array(line), l, am, d, p))
        v = np.concatenate([v] + extra_v); uv = np.concatenate([uv] + extra_u); f = np.concatenate(F); nr = smooth_normals(v, f)
        c0 = s.wood.P[s.wood.sd(v)[1]]; out = (v - c0) * V(1, 0, 1)                                                      # triangles must face outward or up
        g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); bad = (g * (out[f].mean(1) + UP * .15)).sum(1) < 0; f[bad] = f[bad][:, ::-1]; nr = smooth_normals(v, f)
        col = s.tint(v); y = v[:, 1]; rr = np.hypot(out[:, 0], out[:, 2]); col = col * (1 - .26 * smooth(.30, .02, y) * smooth(.34, .27, rr))[:, None]; earth = smooth(.055, -.03, y + .02 * s.ring_noise(np.arctan2(out[:, 2], out[:, 0]), rr * 5))[:, None] * .75; col = lerp(col, SOIL, earth)
        mesh.add(v, nr, uv, col, f, 0)
        if lod == 0: s.root_forks(mesh)

    def root_forks(s, mesh):
        """Side roots: thinner tubes that part from the main root and dive at once."""
        for j, (line, l, am, d, p) in enumerate(s.root_lines):
            if l < .5: continue
            P = spline(line[:, :3] * V(1, 0, 1) + UP * line[:, 3:4], 40)
            for q, t in enumerate(s.root_f[j % len(s.root_f)][:2 if l > .8 else 1]):
                t = t * .8 + q * .22; hw = np.interp(t, [0, .16, .32, .55, .8, 1.], [.112, .082, .060, .042, .026, .010]) * am; sd = 1 if (q + j) % 2 else -1; k = int(t * 39); a = P[k] - UP * hw * .95; tg = unit((P[min(k + 4, 39)] - P[max(k - 4, 0)]) * V(1, 0, 1)); e = unit(tg + np.cross(UP, tg) * sd * .62); ln = l * (.48 - .14 * q); r = hw * .86
                pts = [a - tg * hw * 1.6 - UP * .012, a + tg * hw * .6 - UP * .002, a + e * ln * .34 - UP * .012, a + e * ln * .68 - UP * .032, a + e * ln - UP * .085 + tg * ln * .12]; R = np.interp(np.linspace(0, 1, 7), [0, .2, .6, 1], [r * .7, r, r * .66, r * .25])
                tube(spline(pts, 7), R, 6, vscale=1.6, u0=.3 * j, usize=.4, color=lambda v, i: lerp(s.tint(v) * .92, SOIL, .75 * smooth(.040, -.03, v[:, 1])[:, None]), mesh=mesh, cap=False, ref=UP)

    def upper_trunk(s, y0):
        """Flaky trunk above the seam; starts hidden inside the plates."""
        lod = s.lod; ytop = s.C[-1, 1]; ys = np.r_[np.linspace(y0, 3.4, (8, 4)[lod], endpoint=False), np.linspace(3.4, ytop, max(3, int((ytop - 3.4) / (.15, .27)[lod])))]; C = np.stack([np.interp(ys, s.C[:, 1], s.C[:, k]) for k in range(4)], 1); C[:, 1] = ys; sides = np.where(ys < 3.0, (14, 9)[lod], np.where(ys < 3.9, (11, 7)[lod], (8, 5)[lod]))
        tube(C[:, :3], C[:, 3] - .003 * smooth(3., 2.6, ys), sides, vcoord=ys * 2, usize=2., radial=lambda th, i: 1 + s.relief(th, ys[i]) / C[i, 3] + .035 * np.cos(2 * th + s.ph[5] + ys[i]) * smooth(2.6, 3.4, ys[i]), color=s.tint_up, mesh=s.upper, ref=V(1, 0, 0), horizontal=smooth(3.9, 3.2, ys))

    def simple_trunk(s):
        """lod2: one tube in the plated bark, tinted like the flaky one above the seam, with a few root wedges."""
        ytop = s.C[-1, 1]; ys = np.array([-.25, .03, .42, 1.27, 2.12, 2.75, 3.4, lerp(3.4, ytop, .5), ytop]); C = np.stack([np.interp(ys, s.C[:, 1], s.C[:, k]) for k in range(4)], 1); C[:, 1] = ys; C[:2, 3] *= 1.10
        def col(v, i): y = v[:, 1] - s.sp.get('seam', 2.45); return np.where((y > 0)[:, None], V(.82, .39, .265), s.tint(v))
        tube(C[:, :3], C[:, 3], np.where(ys < 3., 7, 5), vcoord=ys, color=col, mesh=s.bark, ref=V(1, 0, 0), horizontal=smooth(3.9, 3.2, ys)); s.wedges()

    def wedges(s):
        """Roots of lod2."""
        c = s.at(.05)[:3] * V(1, 0, 1)
        for a, l, m in zip(s.root_az, s.root_l, s.root_m):
            d, p = V(np.cos(a), 0, np.sin(a)), V(-np.sin(a), 0, np.cos(a)); v = np.array([c + d * .20 + UP * .30 * m, c + d * .27 + p * .13 * m - UP * .04, c + d * .27 - p * .13 * m - UP * .04, c + d * (.32 + l * .55) - UP * .02, c + d * (.33 + l * .16) + UP * .07 * m]); f = np.array([(0, 1, 4), (0, 4, 2), (4, 1, 3), (4, 3, 2)]); g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f[(g @ UP) < 0] = f[(g @ UP) < 0][:, ::-1]
            s.bark.add(v, smooth_normals(v, f), np.stack([[0, .2, -.2, 0, 0], v[:, 1] - np.hypot(v[:, 0], v[:, 2])], 1), s.tint(v), f, 0)

    # .. limbs ...................................................................................................................
    def branch(s, P, r0, r1, sides, parent=None, power=.85, step=.12, rng=None, knots=0., flare=.62, mesh=None, tint=None, kv=None, even=0):
        """Tapered limb along the dense path P. With a parent (Limb) the first ring hides inside it, the collar swells only where the bark leaves
        the parent's surface, and no vertex may come out on the far side."""
        arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; l = arc[-1]; i = np.linspace(0, len(P) - 1, even).astype(int) if even else ring_stations(P, step); lod = s.lod; ae = 0.
        if parent is not None:
            sd, _ = parent.sd(P); ae = arc[np.argmax(sd > 0)] if (sd > 0).any() else 0.; ie = int(np.searchsorted(arc, ae).clip(0, len(P) - 1)); base = P[ie]
            t0 = tangents(P)[ie]; pt = parent.T[parent.sd(base[None])[1][0]]; ca = abs(float(t0 @ pt)); lean = min(ca / np.sqrt(max(1 - ca * ca, .05)), 2.1); dip = max(ca / np.sqrt(max(1 - ca * ca, .02)) + (.85, 1.7, 1.7)[lod], (.045, .075, .075)[lod] / r0); a0 = max(0., ae - dip * r0)          # a leaning limb leaves the bark on its underside first; thin stubs start deep enough for the facets of the trunk
            add = ae + r0 * np.array([(-dip, -lean * .62 - .1, -lean * .25, .25, .7, 1.25, 2.0, 3.0), (-dip, -lean * .4, .5, 1.7), (-max(.6, dip * .8),)][lod]); add = np.unique(np.maximum(add, a0)); add = add[add < l * .8]; i = i[arc[i] > (add.max() if len(add) else 0) + step * .3]; first = max(int(np.searchsorted(arc, add[0], 'right')) - 1, 0) if len(add) else 0; i = np.unique(np.r_[first, np.searchsorted(arc, np.maximum(add, 0)).clip(0, len(P) - 1)[1:], i, len(P) - 1])
        n = len(i); Q, ar = P[i], arc[i]; R = lerp(r0, r1, (ar / l) ** power); R[0] *= .62 if parent is not None else 1
        if knots and n > 4: R = R * (1 + knots * rng.normal(0, 1, len(P))[i] * (ar > ae + r0 * 3))
        nu = max(1, int(round(2 * np.pi * r0 / .40))); vs = float(np.clip(nu / (2 * np.pi * r0) * .80, 1.8, 4.5)) if kv is None else kv; q0 = rng.uniform(0, 6.28, 3) if rng is not None else V(0, 0, 0); mesh = s.upper if mesh is None and lod < 2 else mesh or s.bark
        def post(ring, c, j):
            if parent is None: return ring
            # collar: pushed out along the parent's surface, so the limb opens like a trumpet instead of a cup
            d = unit(ring - c); sd, k = parent.sd(ring); o = ring - parent.P[k]; o = unit(o - parent.T[k] * (o * parent.T[k]).sum(1, keepdims=True)); e = np.maximum(sd, 0) / r0
            along = d - o * (d * o).sum(1, keepdims=True); ring = ring + along * (r0 * flare * (.62 * np.exp(-e / .30) + .38 * np.exp(-e / .95)))[:, None]
            sd, k = parent.sd(ring); ax = parent.P[k]; fwd = base - parent.P[parent.sd(base[None])[1][0]]; tk = parent.T[k]; rad = ring - ax; rad = rad - tk * (rad * tk).sum(1, keepdims=True); far = (rad @ unit(fwd - tk[0] * (fwd @ tk[0]))) < 0; lim = far & (sd > -.012) & (ar[j] < ae + 2.5 * r0)
            return np.where(lim[:, None], ax + unit(rad) * np.maximum(parent.R[k] - .012, .004)[:, None], ring)
        col = tint or (s.tint_up if lod < 2 else (lambda v, j: np.tile(V(.82, .39, .265), (len(v), 1)))); tw = lambda v, j: col(v, j) * lerp(1., TWIGC, smooth(.022, .008, R[np.minimum(j, n - 1)])[:, None])
        rad = (lambda th, j: 1 + .06 * np.cos(2 * th + q0[1] + j * .5) + .045 * np.cos(3 * th + q0[2] - j * .8)) if sides > 4 else None
        tube(Q, R, sides, v0=q0[0], vscale=vs, u0=q0[1], usize=nu, color=tw, radial=rad, mesh=mesh, cap=r1 > .006 and lod < 2, ref=UP, post=post)
        if parent is not None:
            v, nr = mesh.v[-1], mesh.n[-1]; sd, k = parent.sd(v); w = np.exp(-np.maximum(sd, 0) / (.42 * r0))[:, None]; o = v - parent.P[k]; o = unit(o - parent.T[k] * (o * parent.T[k]).sum(1, keepdims=True)); mesh.n[-1] = unit(lerp(nr, o, w * .82)); mesh.c[-1] = mesh.c[-1] * lerp(1, .74, np.exp(-np.maximum(sd, 0) / (.30 * r0)))[:, None]
            if parent is s.wood: s.starts.append(v[:(sides if np.ndim(sides) == 0 else sides[0])])
            far = ((v - parent.P[k]) * (base - parent.P[parent.sd(base[None])[1][0]])).sum(1) < 0; bad = far & (sd > .002) & (np.linalg.norm(v - base, axis=1) < 3 * r0 + parent.R[k])
            if bad.any(): s.bad.append((s.key, lod, round(float(ae), 2), round(float(sd[bad].max()), 3)))
        return Limb(P, lerp(r0, r1, (arc / l) ** power))

    SIDES = ((9, 6, 5, 3), (6, 4, 3, 3), (4, 3, 3, 3)); STEP = (.22, .40, .80)
    def sides(s, r): return s.SIDES[s.lod][0 if r > .062 else 1 if r > .034 else 2 if r > .017 else 3]

    def limb(s, d):
        rng = np.random.default_rng([s.sp['seed'], int(d['y'] * 100), int(d['az'])]); c = s.at(d['y']); r = d['r']; k = s.sp.get('reach', 1.)
        P = limb_path(rng, c[:3], d['az'], d['l'] * k + c[3], d['el']); r1 = max(.011, r * .26)
        w = s.branch(P, r, r1, s.sides(r), s.wood, step=s.STEP[s.lod], rng=rng, knots=.05); s.subs(rng, P, r, r1, d['subs'], w); s.pad(rng, P, d['rad'], r1)

    def subs(s, rng, P, r, r1, subs, parent):
        for (t, turn, l, el, rad) in subs:
            i = int(t * (len(P) - 1)); h = P[min(i + 4, len(P) - 1)] - P[max(i - 4, 0)]; a = np.degrees(np.arctan2(h[2], h[0])) if np.hypot(h[0], h[2]) > .02 else 0.
            rr = lerp(r, r1, t ** .85) * .74; Q = limb_path(rng, P[i], a + turn, l * s.sp.get('reach', 1.), el, .9, 2); re = max(.009, rr * .42); s.branch(Q, rr, re, s.sides(rr), parent, step=s.STEP[s.lod], rng=rng, knots=.05); s.pad(rng, Q, rad, re)

    # .. crown .......................................................................................................................
    def pad(s, rng, Q, rad, r0):
        """Cloud pad on the last stretch of a limb: alternate branchlets fanning out, tips turned up; each carries short shoots with one needle tuft."""
        lod = s.lod; arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; i0 = np.searchsorted(arc, max(arc[-1] * .30, arc[-1] - rad * 1.15)); hub = Q[int(lerp(i0, len(Q) - 1, .62))]
        n = int(round(rad * 13)) + 1; ctr = hub + V(0, -.32 * rad / .55, 0); h = len(s.hubs); s.hubs.append((ctr, rad, hub)); hue = rng.uniform(.28, .72); inner = []; q = s.sp.get('dens', 1.)
        for j in range(n):
            t = (j + .5) / n; k = int(lerp(i0, len(Q) - 1, t)); b = Q[k]; g = Q[min(k + 3, len(Q) - 1)] - Q[max(k - 3, 0)]; az = np.arctan2(g[2], g[0]); side = 1 if j % 2 else -1
            a = az + np.radians(side * lerp(104, 10, t ** 1.5) + rng.uniform(-18, 18)); l = rad * rng.uniform(.62, 1.10)
            B = limb_path(rng, b, np.degrees(a), l, (rng.uniform(-6, 24), rng.uniform(0, 24), rng.uniform(12, 44)), .75, 2); T = tangents(B); br = np.random.default_rng([s.sp['seed'], h, j])
            if lod == 0 or (lod == 1 and j % 2 == 0): s.branch(B, max(.0062, r0 * .55), .0032, 3, even=(s.sp.get('rings', 4), 3)[lod], rng=br)
            N = len(B) - 1; bh = hue + rng.uniform(-.24, .24); m = max(3, int(round(l / .076 * q)))
            for e in range(m):
                t = lerp(.16, .94, (e + .5) / m) + rng.uniform(-.03, .03); i = int(t * N); sg = 1 if (e + j) % 2 else -1; sd = unit(np.cross(UP, T[i])) * sg; up = rng.uniform(.30, 1.25) if rng.uniform() > .13 else rng.uniform(-.45, .05)
                s.tuft(rng, B[i], T[i] * lerp(.25, .75, t) + sd * rng.uniform(.35, 1.) + UP * up, rng.uniform(1.08, 1.46), h, bh); inner.append(B[i])
            s.tuft(rng, B[-1], T[-1] + UP * rng.uniform(.2, .6), rng.uniform(1.15, 1.45), h, bh)
        inner = np.array(inner); near = inner[np.argsort(np.hypot(inner[:, 0] - hub[0], inner[:, 2] - hub[2]))[:max(6, int(len(inner) * .7))]]
        for i in range(int(round(rad * rad * 52 * q))):                # crest: taller shoots over the middle of the pad
            b = near[rng.integers(len(near))]; o = (b - hub) * V(1, 0, 1) / rad; s.tuft(rng, b, UP + .7 * o + rng.normal(0, .26, 3), rng.uniform(1.36, 1.74) * lerp(1.08, .86, np.linalg.norm(o)), h, hue + rng.uniform(-.25, .25))

    def tuft(s, rng, p, d, size, hub, hue):
        r = rng.uniform(0, 1, 6); s.tufts.append(dict(p=np.array(p), d=unit(d), size=size * s.sp.get('needle', 1.), hub=hub, hue=hue + (r[0] - .5) * .3, r=r, turn=rng.uniform(0, 6.28), lum=rng.uniform(.76, 1.)))

    def card(s, p, along, side, w, l, cell, hub, hue, w0, w1, bend=0., fold=0., nv=2, nu=1, lum=1., front=None, d=None, flip=False, crop=0.):
        """crop: leave out this much of the bare stem at the card's foot."""
        p = np.array(p) + unit(along) * l * crop; l = l * (1 - crop)
        s.cards.append(dict(crop=crop, p=np.array(p), along=unit(along), side=np.array(side), w=w, l=l, cell=cell, hub=hub, hue=hue, w0=w0, w1=w1, bend=bend, fold=fold, nu=nu, nv=nv, lum=lum, front=front, d=d, flip=flip))

    def cards0(s):
        """One brush (side view, on its stub) and one star (end view) per shoot."""
        for t in s.tufts:
            p, d, r, z = t['p'], t['d'], t['r'], t['size']; brown = r[1] < .035; b = 'brush_e' if brown else BRUSHES[int(r[2] * 4)]; a = 'star_e' if brown else STARS[int(r[3] * 4)]; q = rot(perp(d), d, t['turn']); hc = s.hubs[t['hub']][0]; o = unit((p + d * .1 - hc) * V(1, 1, 1)); W, H = DIM[b]
            s.card(p - d * .004, d, q, W * z, H * z, b, t['hub'], t['hue'], .15, .9, (r[4] - .4) * .5, 0, 1, 1, t['lum'], o - UP * .35, d, r[5] < .5)
            W, H = DIM[a]; c = p + d * (.092 * z); up = d[1] * .8 + (p[1] - s.hubs[t['hub']][2][1]) * 3.; al = np.cross(d, q); s.card(c - al * H * z / 2, al, q, W * z, H * z, a, t['hub'], t['hue'], .75, .95, 0, .32 if r[4] < .45 else .0, 1, 2 if r[4] < .45 else 1, t['lum'] * .97, d if up > .25 else -d, d, r[5] < .5)

    def cards1(s):
        """Neighbouring tufts merge into sprays of `group` tufts at the same size."""
        from scipy.cluster.vq import kmeans2
        rng = np.random.default_rng(s.sp['seed'] + 6)
        for h, (ctr, rad, hub) in enumerate(s.hubs):
            own = [t for t in s.tufts if t['hub'] == h]
            if not own: continue
            X = np.array([t['p'] + t['d'] * .10 * t['size'] for t in own]); D = np.array([t['d'] for t in own]); k = max(3, int(round(len(own) / s.sp.get('group', 4.3)))); _, lab = kmeans2(X * V(1, 1.5, 1), X[np.linspace(0, len(X) - 1, k).astype(int)] * V(1, 1.5, 1), iter=12, minit='matrix')
            for g in range(k):
                m = lab == g
                if not m.any(): continue
                c = X[m].mean(0); d = unit(D[m].mean(0) + UP * .3); o = unit((c - hub) * V(1, .25, 1) + rng.normal(0, .25, 3) * V(1, .4, 1)); nr = unit(d + rng.normal(0, .22, 3)); al = unit(o - nr * (o @ nr)); al = rot(al, nr, rng.normal(0, .5)); T = [t for t, q in zip(own, m) if q]; hue = np.mean([t['hue'] for t in T]); lum = np.mean([t['lum'] for t in T]); z = np.mean([t['size'] for t in T]) * 1.02; b = 'spray_d' if rng.uniform() < .035 else SPRAYS[rng.integers(4)]; W, H = DIM[b]; low = c[1] < hub[1] + .03
                s.card(c - al * H * z * .56, al, np.cross(al, nr), W * z, H * z, b, h, hue, .3, .9, rng.uniform(-.1, .5), 0, 2, 1, lum, -nr if low else nr, d, rng.uniform() < .5, .20)
                if rng.uniform() < .80: b = FANS[rng.integers(2)] if m.sum() > 2 else BRUSHES[rng.integers(4)]; W, H = DIM[b]; f = unit(UP + o * V(.7, 0, .7) + rng.normal(0, .15, 3)); z2 = z * (.88 if m.sum() > 2 else 1.1); s.card(c - f * H * z2 * .62, f, perp(rng.normal(0, 1, 3), f), W * z2, H * z2, b, h, hue, .2, .9, 0, 0, 1, 1, lum, o - UP * .35, d, rng.uniform() < .5, .30 if b[0] == 'f' else .18)

    def cards2(s):
        """Every pad becomes one domed top view, crossed two-faced profiles and a few loose sprays on its rim, all fitted to the pad's own ellipse."""
        rng = np.random.default_rng(s.sp['seed'] + 7)
        for h, (ctr, rad, hub) in enumerate(s.hubs):
            own = [t for t in s.tufts if t['hub'] == h]
            if not own: continue
            X = np.array([t['p'] + t['d'] * .11 * t['size'] for t in own]); m = X.mean(0); Y = X - m; hue = np.mean([t['hue'] for t in own]); w, E = np.linalg.eigh(np.cov(Y[:, [0, 2]].T)); e1, e2 = V(E[0, 1], 0, E[1, 1]), V(E[0, 0], 0, E[1, 0]); a, b = (np.percentile(np.abs(Y @ e), 93) + .05 for e in (e1, e2)); y0, y1 = np.percentile(X[:, 1], [6, 96]); slope = [np.polyfit(Y @ e, Y[:, 1], 1)[0] for e in (e1, e2)]; t1, t2 = unit(e1 + UP * slope[0]), unit(e2 + UP * slope[1]); nr = np.cross(t2, t1); nr = nr * np.sign(nr[1] + 1e-9)
            q = rng.choice([-1, 1]); sd = t1 * q; al = np.cross(nr, sd); s.card(m + nr * .02 - al * b, al, sd, 2 * a, 2 * b, 'pad_top', h, hue, .5, .8, .55, .30, 2, 2, .96, UP, nr)
            z0 = y0 - .045
            for k in range(3 if s.sp.get('sides2', 3) == 3 else 2):
                g = k * np.pi / (3 if s.sp.get('sides2', 3) == 3 else 2) + rng.uniform(-.2, .2); d = e1 * np.cos(g) + e2 * np.sin(g); r = np.hypot(a * np.cos(g), b * np.sin(g)) * 1.02; cell = 'pad_side_a' if (k + h) % 2 else 'pad_side_b'; f = np.cross(d, UP); tilt = unit(d + UP * (slope[0] * np.cos(g) + slope[1] * np.sin(g)))
                for sg in (1, -1): s.card(V(m[0], z0, m[2]) + f * .008 * sg, UP, tilt, 2 * r, y1 - y0 + .15, cell, h, hue, .3, .8, 0, 0, 1, 1, .92, f * sg, None, k == 1)
            for k in range(3): g = rng.uniform(0, 6.28); d = e1 * np.cos(g) * a + e2 * np.sin(g) * b; o = unit(d); W, H = DIM['spray_b']; c = m + d * .72 + UP * (slope[0] * np.cos(g) * a + slope[1] * np.sin(g) * b) * .7; al = unit(o + UP * rng.uniform(.1, .5)); s.card(c - al * H * .5, al, rot(perp(al), al, rng.normal(0, .5)), W * 1.25, H * 1.25, SPRAYS[k], h, hue + rng.uniform(-.2, .2), .3, .9, .2, 0, 1, 1, .95, o - UP * .35, UP, False, .20)

    def twigs(s):
        """Bare dead twigs with old cones: every one grows out of the bark, never along it."""
        rng = np.random.default_rng(s.sp['seed'] + 5)
        for i in range(s.sp['dead'] if s.lod < 2 else 0):
            y = rng.uniform(*s.TWIGS); c = s.at(y); a = rng.uniform(0, 6.28); n = V(np.cos(a), 0, np.sin(a)); d = unit(n + UP * rng.uniform(-.45, .35) + np.cross(UP, n) * rng.uniform(-.35, .35)); p = c[:3] + n * (c[3] + s.relief(a, y) - .014); W, H = DIM['dead']; z = rng.uniform(.62, 1.05); s.twig_ends.append((p, d, n))
            turn, hue = rng.uniform(-.7, .7), rng.uniform(-.2, .5)
            for q in ((0, 1.35) if s.lod == 0 else (0,)): s.card(p, d, rot(perp(d), d, turn + q), W * z * (1 - .2 * q), H * z * (1 - .2 * q), 'dead', -1, .5, 0, .35, hue, 0, 2, 1)          # crossed near the camera: a single card is a hair line from the side

    # .. assembly ...........................................................................................................................
    def foliage(s, cards, grow, pivot=None):
        """Cards to mesh. grow scales every card about its own centre (or its pad)."""
        fol = Mesh(); ctr = np.array([c['p'] + c['along'] * c['l'] * .5 for c in cards]); wt = np.array([c['w'] * c['l'] for c in cards]) * grow ** 2 / .097 * s.AO[s.lod]; high = ctr[:, 1]
        def ao(v): d = ctr[None] - v[:, None]; hz = d[..., 0] ** 2 + d[..., 2] ** 2; return np.exp(-.058 * (np.exp(-hz / (2 * .20 ** 2)) * np.exp(-np.maximum(d[..., 1], 0) / .6) * smooth(-.02, .16, d[..., 1]) * wt).sum(1))
        s.ao = ao
        for c in cards:
            hc, rad, hub = s.hubs[c['hub']] if c['hub'] >= 0 else (c['p'] - c['along'], 1, c['p']); g = grow if c['hub'] >= 0 else 1.; p = c['p'] - c['along'] * c['l'] * (g - 1) * .5; dd = c['d']
            def nfn(q, gg, hc=hc, dd=dd):
                o = unit((q - hc) * V(1, 1.1, 1)); return unit(o * .85 + UP * .36 + (dd * .42 if dd is not None else 0))
            def cfn(q, t, c=c): return np.stack([np.clip((.22 + .78 * ao(q)) * c['lum'], 0, 1), lerp(c['w0'], c['w1'], t), np.full(len(q), np.clip(c['hue'], 0, 1))], 1)
            card(fol, p, c['along'], c['side'], c['w'] * g, c['l'] * g, cropped(c['cell'], c['crop']), c['bend'], c['fold'], c['nu'], c['nv'], c['flip'], nfn, cfn, 0, front=c['front'] if c['front'] is not None else s.front(p))
        return fol
    AO = (.30, .62, 1.)          # lod0 stacks many small cards: each counts less for the occlusion below it

    def front(s, p): o = unit(p * V(1, 0, 1) + V(1e-6, 0, 0)); return o - UP * .9

    def finish(s, name, mats):
        lod = s.lod; [s.cards0, s.cards1, s.cards2][lod](); grow = 1.; fol = Mesh()
        if s.cards:
            fol = s.foliage(s.cards, 1.)
            if lod and s.tufts:          # match the area lod0 covers at the size where the runtime swaps them
                ref = REF.get(s.key) or REF.setdefault(s.key, s.reference()); px = SWITCH[lod - 1]
                for _ in range(4): area = cover(fol, px); grow = float(np.clip(grow * (ref[lod - 1] / area) ** .55, .74, 1.45)); fol = s.foliage(s.cards, grow)
                print(f'  cover at {px:.0f} px/m: {cover(fol, px):.2f} m2, lod0 {ref[lod - 1]:.2f}, grow {grow:.2f}')
            for w in (s.bark, s.upper) if s.tufts else ():
                for i, v in enumerate(w.v):
                    if v[:, 1].max() > 2.: w.c[i] = w.c[i] * lerp(1, .46 + .54 * s.ao(v), smooth(2.0, 2.7, v[:, 1]))[:, None]
        woods = [(s.bark, 0), (s.upper, 1)] + ([(s.dead, 3)] if hasattr(s, 'dead') else [])
        for w, _ in woods: w.c = [np.maximum(np.broadcast_to(c, (len(v), 3)), .35) for c, v in zip(w.c, w.v)]      # contract: the multiplier never gets darker than .35
        m = Mesh()
        for w, k in woods[:2] + woods[2:]:
            if w.count: m.merge(w, k)
        if fol.count: m.merge(fol, 2)
        s.check(name); print(f'  bark {s.bark.tris} upper {s.upper.tris} foliage {fol.tris} cards {len(s.cards)} tufts {len(s.tufts)}'); return make_object(name, m, mats)

    def reference(s):
        t = type(s)(s.key, s.sp, 0); GROW[type(s)](t); t.cards0(); f = t.foliage(t.cards, 1.); return [cover(f, px) for px in SWITCH] + [cover(f, SWITCH[2], (p,)) for p in (6, 38)]          # the last two: seen level and from above, for the cards

    def remember_shell(s):
        """The bare trunk, for the joint check."""
        from mathutils.bvhtree import BVHTree
        m = Mesh(); [m.merge(q, 0) for q in (s.bark, s.upper) if q.count]; v, _, _, _, f, _ = m.arrays(); s.shell_tree = BVHTree.FromPolygons(v.tolist(), f.tolist())

    def check(s, name):
        """Build checks: joints closed, dead twigs rooted in the bark and standing off it."""
        assert not s.bad, f'{name}: limb leaves its parent on the far side {s.bad}'
        for ring in s.starts if s.shell_tree and s.lod < 2 else ():         # first ring of every limb and stub: no bark between it and the trunk's axis
            for q in ring: a = s.wood.P[np.argmin(np.linalg.norm(s.wood.P - q, axis=1))]; d = q - a; l = np.linalg.norm(d); d = d / max(l, 1e-6); hit = s.shell_tree.ray_cast(a + d * .6, -d, .6)[0]; r = np.linalg.norm(np.array(hit) - a) if hit else 0.; assert l < r + (.006 if s.lod == 0 else .015), f'{name}: limb starts {l - r:.3f} m outside the bark at {q.round(2)}'
        for p, d, n in s.twig_ends: sd = s.wood.sd(p[None])[0][0]; assert sd < .01 and d @ n > .42, f'{name}: loose twig {sd:.3f} {d @ n:.2f}'


REF = {}
def cropped(name, k): u0, v0, u1, v1 = CELL[name]; return u0, v0 + (v1 - v0) * k, u1, v1
def cover(fol, px, pitches=(6, 38)):
    v, _, uv, _, f, _ = fol.arrays(); return coverage(v, uv, f, alpha_map(), NA.SIZE, px, pitches=pitches)
def alpha_map(cache={}):
    from PIL import Image
    if 'a' not in cache: a = Image.open(tex('needles_color')).getchannel('A'); cache['a'] = np.asarray(a.resize((NA.SIZE, NA.SIZE)) if a.size[0] != NA.SIZE else a).astype(np.float32) / 255
    return cache['a']


def grow_pine(t):
    sp = t.sp; t.remember_shell()
    for l in sp['limbs']: t.limb(l)
    rng = np.random.default_rng(sp['seed'] + 3); T = t.C[t.C[:, 1] > sp['top'][0][1] - .1][:, :3]; T = spline(T, step=.03); r1 = sp['top'][-1][3]
    t.subs(rng, T, .055, r1, sp['crown'][1], t.wood); t.pad(rng, T, sp['crown'][0], r1); t.twigs()
    if t.lod < 2:
        for (y, az, l) in sp['stubs']:
            c = t.at(y); q = np.random.default_rng([sp['seed'], int(y * 100)]); P = limb_path(q, c[:3], az, l + c[3], (q.uniform(5, 35), q.uniform(-10, 20), q.uniform(-10, 40)), 1.2, 2); P = spline(P, step=.008); r = .020 + .02 * min(l, .4)
            t.branch(P, r, r * .5, (6, 4)[t.lod], t.wood, step=(.13, .3)[t.lod], rng=q, knots=.08, tint=lambda v, j: np.tile(V(.62, .60, .58), (len(v), 1)) if y < 2.3 else t.tint_up(v), mesh=t.bark if y < 2.3 else t.upper)
    return t


def materials():
    return [material('RB_bark_pine', 'pine_bark'), material('RB_bark_pine_upper', 'pine_upper', normal_scale=.8), material('RB_foliage_pine', 'needles', .84, alpha=.45, specular=.3), material('RB_wood_snag', 'snag_wood')]


class Snag(Pine):
    """Dead standing pine: bark sloughing off silver wood, splintered top, broken limbs."""
    BREAK = 4.15
    def shell(s):
        tmp = Mesh(); s.dead = Mesh(); s.stem(lambda th: 0 * th + s.BREAK, tmp, lip=.001, rows=np.r_[.50, np.linspace(.70, 3.98, (24, 9)[s.lod])]); v, n, uv, c, f, _ = tmp.arrays()
        ang = np.arctan2(v[:, 2] - np.interp(v[:, 1], s.C[:, 1], s.C[:, 2]), v[:, 0] - np.interp(v[:, 1], s.C[:, 1], s.C[:, 0])); q = Noise1(np.random.default_rng(3), 4, 1.)
        v = v + UP * (.075 * np.sin(ang * 7 + 3 * np.sin(v[:, 1] * 9)) * smooth(2.12, 2.4, v[:, 1]) * smooth(4.12, 3.95, v[:, 1]))[:, None]
        peel = 2.75 + .75 * np.cos(ang - 1.1) + .35 * q(ang / 6.283 * 2) - (np.cos(ang - 4.0) > .82) * 1.15; bare = v[:, 1] > peel; fb = bare[f].sum(1) >= 2
        grey = V(.86, .84, .82) * (1 + .12 * s.nx(ang * 1.3 + v[:, 1])[:, None]); inner = v - n * .012; tag = np.zeros(len(v), int); tag[f[~fb].ravel()] += 1
        s.bark.add(v, n, uv, c, f[~fb], 0); s.dead.add(inner, n, uv * V(2, 1), grey * lerp(1, .6, (tag > 0) * .8)[:, None], f[fb], 0)

    def splinter(s):
        """Broken crown of the trunk: jagged shards around a rotten hollow."""
        rng = np.random.default_rng(8); y = s.BREAK; c = s.at(y); k = (22, 9)[s.lod]; th = np.linspace(0, 2 * np.pi, k + 1); h = (.03 + .30 * rng.uniform(0, 1, k + 1) ** 2.2) * (1 + .75 * np.cos(th - .6)) + .05; h[-1] = h[0]
        o = np.stack([np.cos(th), 0 * th, np.sin(th)], 1); lo = c[:3] + o * c[3] * .95 - V(.03, .07, .015); hi = c[:3] + o * (c[3] * lerp(.96, .62, np.clip(h / .5, 0, 1)))[:, None] + UP * h[:, None] + V(.1, 0, .05) * h[:, None]; ins = c[:3] + o * c[3] * .55 + UP * (h * .55 - .06)[:, None]; bot = np.repeat((c[:3] - V(0, .16, 0))[None], k + 1, 0)
        for a, b, nn, tone in ((lo, hi, o, .95), (hi, ins, -o + UP * .4, .62), (ins, bot, -o * .4 + UP, .38)):
            P = np.concatenate([a, b]); uv = np.stack([np.tile(th / 6.283 * 2, 2), P[:, 1]], 1); i = np.arange(k); f = np.concatenate([np.stack([i, i + k + 1, i + 1], 1), np.stack([i + 1, i + k + 1, i + k + 2], 1)])
            col = np.repeat([[tone * .95, tone * .9, tone * .84]], len(P), 0); col[k + 1:] *= {.95: 1.05, .62: .7, .38: .7}[tone]; s.dead.add(P, np.tile(nn, (2, 1)), uv, col, f, 0)

    def deadlimb(s, rng, P, r0, r1, parent=None, even=0):
        tone = V(.80, .77, .74) * rng.uniform(.85, 1.1); return s.branch(P, r0, r1, s.sides(r0), parent, step=(.11, .34)[s.lod], rng=rng, knots=.09, even=even, mesh=s.dead, tint=lambda v, j: np.tile(tone, (len(v), 1)))

    def grow(s):
        rng = np.random.default_rng(77); W, H = DIM['dead']
        for (y, az, l, el, r) in ((2.62, 200, 1.35, (24, -16, 10), .058), (3.05, 28, 1.05, (34, 0, 26), .050), (3.42, 118, .62, (40, 18, 30), .042), (3.60, 300, 1.15, (30, -6, 22), .046), (3.86, 215, .50, (48, 30, 30), .036), (2.30, 92, .30, (20, 10, 0), .03)):
            c = s.at(y); P = limb_path(rng, c[:3], az, l + c[3], el, 1.35); w = s.deadlimb(np.random.default_rng(int(y * 100)), P, r, r * .34, s.wood)
            for t in ((.45, .7, .88) if l > .8 else (.7,)):
                i = int(t * (len(P) - 1)); a = az + rng.choice([-1, 1]) * rng.uniform(35, 75); q = limb_path(rng, P[i], a, l * rng.uniform(.25, .5), (rng.uniform(-10, 40), 10, rng.uniform(0, 40)), 1.4, 2)
                s.deadlimb(np.random.default_rng(int(y * 100 + t * 9)), q, r * .42, .006, w, (0, 3)[s.lod])
                for e in (.3, .65, .9):
                    b = q[int(e * (len(q) - 1))]; d = unit(q[-1] - q[0]); d = rot(d, UP, rng.uniform(-1, 1)); d = unit(d + UP * rng.uniform(-.3, .3)); z = rng.uniform(.7, 1.15); s.card(b, d, rot(perp(d), d, rng.uniform(-.6, .6)), W * z, H * z, 'dead', -1, .4, 0, .4, rng.uniform(-.3, .4), 0, 2, 1)
        s.splinter(); return s


SPECS['snag'] = dict(seed=71, roots=5, seam=9., top=[(.27, 3.90, -.10, .092), (.36, 4.15, -.05, .080)], limbs=[], stubs=[], dead=0, burls=[(1.05, 200, .026)], flat=[(1.5, 20, .016)])


class Sapling(Pine):
    """Young pine: whorls of ascending shoots on a crooked little stem."""
    AO = (.5, .8, 1.)
    def front(s, p): return None        # knee to head high: fronts follow the normals

    def trunk(s):
        sp = s.sp; rng = np.random.default_rng(sp['seed']); H = sp['H']; P = limb_path(rng, V(0, -.08, 0), rng.uniform(0, 360), H + .08, (80, 82, 86), .5, 3)
        s.C = np.concatenate([P, lerp(sp['r'], .005, np.linspace(0, 1, len(P)) ** .9)[:, None]], 1); i = ring_stations(P, (.09, .25)[s.lod]); R = s.C[i, 3] * (1 + .5 * np.exp(-np.maximum(P[i, 1] + .02, 0) / .04)); s.wood = Limb(P, s.C[:, 3])
        tube(P[i], R, (8, 5)[s.lod], vscale=3., color=lambda v, j: V(.84, .78, .72) * lerp(.7, 1, smooth(0, .15, v[:, 1]))[:, None], mesh=s.upper, ref=V(1, 0, 0)); s.P = P

    def tint_up(s, v, _=None): return np.repeat(V(.86, .80, .74)[None], len(v), 0)

    def grow(s):
        sp = s.sp; rng = np.random.default_rng(sp['seed'] + 1); n = sp['whorls']; P = s.P
        for w in range(n):
            t = lerp(.16, .93, w / (n - 1)); b = P[int(t * (len(P) - 1))]; k = rng.integers(3, 6) if w < n - 1 else 3; a0 = rng.uniform(0, 360); h = len(s.hubs); s.hubs.append((b - V(0, .16, 0), .3, b))
            for j in range(k):
                l = sp['spread'] * lerp(1., .28, t ** 1.1) * rng.uniform(.7, 1.15); el = lerp(12, 48, t); B = limb_path(rng, b, a0 + j * 360 / k + rng.uniform(-18, 18), l, (el, el + 6, el + 26), .7, 2); T = tangents(B)
                s.branch(B, .0085 * (1 - .5 * t) + .001, .003, (4, 3)[s.lod], step=(.12, .4)[s.lod], rng=np.random.default_rng([w, j])); hue = rng.uniform(.3, .75); N = len(B) - 1; m = max(2, int(round(l / .062)))
                for e in range(m):
                    q = lerp(.24, .92, (e + .5) / m); i = int(q * N); sg = 1 if e % 2 else -1; sd = unit(np.cross(UP, T[i])) * sg; s.tuft(rng, B[i], T[i] * .7 + sd * rng.uniform(.4, .9) + UP * rng.uniform(-.1, .9), rng.uniform(.86, 1.12), h, hue)
                s.tuft(rng, B[-1], T[-1] + UP * .25, rng.uniform(.95, 1.15), h, hue)
        for q in np.linspace(.5, 1, 6): i = int(q * (len(P) - 1)); a = q * 30; s.tuft(rng, P[i], UP + V(np.cos(a), 0, np.sin(a)) * (1.1 if q < 1 else 0), rng.uniform(.8, 1.) if q < 1 else 1.2, len(s.hubs) - 1, .5)
        return s


SPECS['sapling_v1'] = dict(seed=83, H=1.48, r=.024, whorls=6, spread=.60, stubs=[], limbs=[], dead=0)
SPECS['sapling_v2'] = dict(seed=97, H=.88, r=.016, whorls=4, spread=.42, stubs=[], limbs=[], dead=0)
VARIANTS = ('v1', 'v2', 'v3', 'v4', 'v5')
GROW = {Pine: grow_pine, Snag: Snag.grow, Sapling: Sapling.grow}; KIND = {'snag': Snag, 'sapling_v1': Sapling, 'sapling_v2': Sapling}


def build(key, lod, mats):
    t = KIND.get(key, Pine)(key, SPECS[key], lod); GROW[type(t)](t); return t.finish(f'pine_{key}__lod{lod}', mats)


def main(args):
    """No arguments: full pine.glb. Keys and lodN: a test GLB with these in the work folder."""
    rb.reset(); mats = materials(); keys = [a for a in args if a in SPECS]; lods = [int(a[3:]) for a in args if a.startswith('lod')] or [0, 1, 2]
    jobs = [(k, l) for k in keys or SPECS for l in lods if l < 2 or (l == 2 and k in VARIANTS)]
    obs = {f'{k}_{l}': build(k, l, mats) for k, l in jobs}
    if '--nocards' not in args and (not keys or 'lod3' in args):
        import pine_cards; obs.update(pine_cards.build(obs, mats, [k for k in keys if k in VARIANTS]))
    rb.export_glb(f'{WORK}/test_pine.glb' if keys or '--nocards' in args else f'{OUTDIR}/pine.glb', list(obs.values()))


if __name__ == '__main__': main(sys.argv[1:])

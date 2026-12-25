"""Tall Korean red pines, pine_tall_v1..v5: the trees of a wooded pass, drawn at their full height.

The maps raise a pine by `trunkExtension`, and the runtime does it by stretching the rest heights .42..2.12 alone
(topview/src/cte/vegetation.mjs). The five crowns of pine.py turn into bare poles there: bark pulled to three times
its length, no knot, no bough. These trees are grown as if already raised by RAISED units, the median of chapter 1.
`lowered` then takes every vertex back to the rest frame, so the runtime's own stretch gives back the tree drawn here.

Taken from life (Korean stands in the west and centre, and the branch-free heights measured in them): a trunk that
sways a little and thins evenly, grey plates giving way to thin red bark, stubs and thin dead boughs under a crown of
flat pads; the lowest living boughs high up inside a stand, low at its edge.
The trunk and the two low boughs keep to the collision shapes in topview/src/cte/solid-scenery.mjs.
"""
from pine import *
import pine

RAISED = 2.6
def up(y): return np.asarray(y, float) + RAISED * smooth(.42, 2.12, y)
def raised(*points): p = np.array(points, float); p[:, 1] = up(p[:, 1]); return p

STEM = raised(*[h[:3] for h in HULL])                                                          # centre line of the solid trunk
LOW = raised((-.24, 1.51, -.15), (.49, 1.94, -.77))                                            # the two solid boughs below the crown
WIDE = raised((-.30, 1.87, -.23), (-1.18, 1.99, -.85), (-1.85, 2.40, -1.14))
GIRTH = np.array([(.55, .214), (1.64, .180), (2.7, .160), (3.75, .144), (4.8, .130), (5.4, .116), (6.0, .100)])
DEADWOOD, NEAR, DULL = V(.60, .66, .70), V(.56, .47, .41), V(.44, .60, .70)      # tints: grey boughs, plates by the seam, thin bark just above it (both read as the same grey brown)


# bow: sideways sway of the trunk (dx, dz) at 1.64, 2.7, 3.75 and 4.8 m, at most .09 off the solid axis
# low, wide: the two solid boughs under the crown. live(radius, beyond = points past the solid end, pad, subs) or bare(radius, share of the length left)
# limbs: solid(...) draws the five solid boughs of the crown where shots meet them; the others fill the crown round
# stubs [(y, azimuth, length, elevation)], whorls [(y, how many, length, azimuth)]: thin dead boughs from old storeys
def live(r, beyond, rad, *subs): return dict(r=r, beyond=beyond, rad=rad, subs=subs)
def bare(r, left=1., forks=3): return dict(r=r, left=left, forks=forks)
def solid(*reach):
    rows = ((4.98, 37, 2.00, (6, -2, 36), .070, .60, (.44, -58, .74, (12, 2, 22), .52), (.68, 50, .58, (24, 10, 22), .48)), (5.24, 302, 1.50, (16, 6, 20), .054, .56, (.54, 56, .60, (22, 8, 20), .48)),
            (5.58, 136, 1.80, (22, 8, 24), .058, .58, (.46, -56, .66, (22, 8, 20), .50), (.70, 50, .48, (24, 10, 20), .44)), (6.06, 212, 1.45, (30, 18, 26), .050, .56, (.54, 60, .54, (22, 10, 20), .46)), (6.58, 24, 1.00, (38, 26, 30), .040, .54))
    return [L(y, az, l * k, el, r, rad, *subs[:len(subs) if k > .8 else 0]) for (y, az, l, el, r, rad, *subs), k in zip(rows, reach) if k]


TALL = {
 # inside the stand: a high crown, everything below it long dead
 'tall_v1': dict(seed=205, dens=.77, needle=1.13, girth=.94, u0=.12, seam=2.85, roots=5, bow=((.03, .02), (.085, -.02), (.02, -.06), (-.05, .01)), burls=[(1.12, 60, .026), (2.05, 255, .020), (4.02, 130, .016)], flat=[(1.7, 150, .017)],
    top=[(.30, 6.62, -.10, .078), (.24, 7.10, .06, .056), (.42, 7.50, .14, .032)], crown=(.58, [(.36, 200, .56, (24, 12, 22), .50), (.52, 100, .50, (20, 15, 25), .50), (.74, -80, .44, (15, 10, 30), .48)]),
    low=bare(.046, 1., 4), wide=live(.062, [(-2.12, 5.22, -1.10)], .54, (.54, 58, .66, (20, 6, 22), .48)),
    limbs=[*solid(1., 1.05, 1.05, 1., 1.05), L(5.36, 76, 1.35, (20, 4, 22), .046, .54), L(5.86, 332, 1.40, (30, 8, 20), .046, .54, (.54, -56, .52, (22, 10, 20), .44)), L(6.34, 108, 1.10, (40, 14, 18), .040, .52)],
    stubs=[(1.92, 330, .07, 10), (2.56, 95, .16, 20), (3.02, 200, .10, 0), (3.74, 70, .22, 15), (4.62, 285, .26, 25), (4.86, 160, .18, 10)], whorls=[(3.92, 2, .62, 165), (4.66, 1, .74, 100)], dead=6),
 # at the edge of the stand: living boughs down to half its height, the wide one drooping
 'tall_v2': dict(seed=217, dens=.77, needle=1.13, u0=.33, seam=2.55, roots=5, bow=((-.02, .03), (-.08, .045), (-.03, .07), (.05, .01)), burls=[(.92, 200, .025), (3.02, 40, .018)], flat=[(1.35, 20, .018), (2.2, 230, .014)],
    top=[(.44, 6.60, -.14, .076), (.52, 7.02, .04, .055), (.36, 7.42, .16, .032)], crown=(.58, [(.34, 160, .56, (24, 12, 20), .50), (.50, 30, .52, (20, 8, 20), .50), (.72, -85, .46, (16, 8, 20), .48)]),
    low=live(.070, [(.86, 4.62, -1.04), (1.26, 4.70, -1.22)], .58, (.50, 52, .66, (4, 2, 24), .50), (.74, -46, .54, (6, 6, 24), .46)),
    wide=live(.088, [(-2.22, 5.10, -1.42), (-2.50, 5.26, -1.50)], .62, (.36, 56, .78, (10, -4, 24), .54), (.56, -58, .82, (14, 0, 22), .56), (.80, 46, .52, (20, 10, 20), .48)),
    limbs=[*solid(1.05, .95, 1., .95, 1.1), L(4.84, 112, 1.55, (12, -8, 26), .052, .56, (.54, 54, .56, (20, 6, 20), .46)), L(5.80, 250, 1.35, (30, 8, 20), .046, .54), L(6.30, 330, 1.10, (40, 12, 18), .040, .52)],
    stubs=[(1.72, 120, .09, 5), (2.42, 285, .13, 15), (2.98, 40, .24, 20), (3.86, 150, .16, 10)], whorls=[(3.72, 1, .52, 95)], dead=5),
 # forked above the stand's roof: one leader over the pass, one straight on
 'tall_v3': dict(seed=229, dens=.79, needle=1.13, u0=.55, seam=2.70, roots=4, bow=((.02, -.03), (.055, -.075), (.08, -.03), (.02, .02)), burls=[(1.30, 320, .027), (2.10, 110, .022), (4.28, 205, .024)], flat=[(1.05, 215, .016)],
    top=[(.40, 6.52, -.02, .080), (.72, 7.02, .16, .056), (.78, 7.50, .10, .030)], crown=(.56, [(.40, 60, .54, (24, 10, 20), .50), (.64, -70, .48, (18, 8, 20), .48)]),
    low=bare(.054, .60, 2), wide=live(.078, [(-2.16, 5.24, -1.14)], .58, (.46, 56, .74, (14, 0, 22), .52), (.70, -54, .60, (18, 6, 22), .48)),
    limbs=[L(5.18, 196, 2.30, (66, 56, 40), .084, .56, (.46, 70, .66, (18, 4, 22), .50), (.62, -74, .66, (18, 4, 22), .50), (.80, 60, .52, (22, 10, 20), .46)), *solid(1., 1.05, .95, 0, 1.15), L(5.02, 100, 1.50, (14, -4, 24), .050, .56, (.54, -56, .54, (20, 8, 20), .46)), L(5.92, 326, 1.20, (32, 10, 20), .044, .54)],
    stubs=[(1.84, 40, .12, 12), (2.62, 190, .08, 0), (3.36, 95, .26, 10), (4.74, 160, .16, 25)], whorls=[(4.05, 1, .60, 60)], dead=5),
 # weather side: the wide bough died, the crown streams the other way
 'tall_v4': dict(seed=241, dens=.79, needle=1.13, u0=.74, seam=3.05, roots=5, bow=((.04, .0), (.05, .045), (-.02, .08), (-.04, .03)), burls=[(.86, 300, .027), (1.9, 95, .023), (3.4, 250, .018)], flat=[(1.45, 190, .018)],
    top=[(.50, 6.60, -.12, .078), (.98, 7.02, .02, .056), (1.42, 7.36, .14, .032)], crown=(.58, [(.30, 200, .52, (26, 14, 20), .48), (.46, 60, .56, (20, 8, 18), .50), (.68, -62, .52, (16, 8, 18), .50), (.86, 40, .38, (18, 10, 18), .44)]),
    low=live(.072, [(.92, 4.70, -1.02), (1.40, 4.80, -1.16), (1.72, 4.98, -1.18)], .60, (.48, 50, .70, (6, 0, 22), .52), (.70, -48, .62, (10, 6, 22), .50)), wide=bare(.074, .84, 5),
    limbs=[*solid(1.22, 1.15, .80, .62, 1.25), L(5.44, 352, 1.95, (22, -4, 20), .058, .58, (.46, 52, .64, (22, 8, 18), .50), (.68, -48, .50, (22, 10, 18), .46)), L(5.92, 74, 1.45, (32, 6, 18), .048, .54, (.55, -56, .50, (22, 8, 16), .44))],
    stubs=[(2.08, 170, .10, 0), (2.74, 260, .20, 10), (3.30, 120, .14, 20), (4.94, 205, .34, 20), (5.42, 175, .24, 25)], whorls=[(3.82, 2, .66, 200), (5.12, 1, .62, 170)], dead=7),
 # the old one: flat top, heavy boughs, wide gaps between the storeys
 'tall_v5': dict(seed=259, group=4.6, dens=.72, needle=1.15, girth=1.05, u0=.90, seam=2.45, roots=5, bow=((-.03, -.02), (.02, -.08), (.09, -.02), (.05, .03)), burls=[(1.20, 140, .029), (2.55, 330, .024), (3.95, 60, .020)], flat=[(.80, 280, .017), (1.75, 60, .017)],
    top=[(.30, 6.58, -.10, .086), (.58, 7.16, .04, .064), (.50, 7.66, .02, .038)], crown=(.64, [(.36, 170, .74, (18, 6, 16), .56), (.50, 60, .74, (16, 6, 16), .56), (.66, -70, .70, (14, 6, 18), .54)]),
    low=live(.076, [(.84, 4.70, -1.06), (1.10, 4.90, -1.40)], .60, (.60, 56, .70, (8, 2, 22), .54)),
    wide=live(.098, [(-2.30, 5.06, -1.44), (-2.66, 5.20, -1.64)], .64, (.32, -54, .86, (12, -2, 20), .56), (.52, 58, .88, (14, 0, 20), .58), (.76, -48, .62, (18, 6, 18), .50)),
    limbs=[*solid(1.12, 1.05, 1.18, 1.18, 1.35), L(5.40, 84, 1.60, (24, 2, 18), .054, .58, (.52, -56, .58, (20, 6, 18), .50)), L(6.30, 290, 1.55, (38, 12, 10), .052, .58, (.52, -58, .58, (18, 6, 14), .50))],
    stubs=[(1.98, 20, .14, 8), (2.90, 215, .18, 15), (3.62, 300, .12, 5), (4.76, 110, .28, 20)], whorls=[(4.10, 1, .58, 240)], dead=5),
}
SPECS.update({k: dict(rings=3, **t) for k, t in TALL.items()})


class Tall(Pine):
    FADE, TWIGS, CROWN = (6.9, 4.9), (2.3, 5.3), 3.7
    SIDES, STEP = ((8, 6, 4, 3), (6, 4, 3, 3), (4, 3, 3, 3)), (.30, .52, .80)          # more limbs than the short trees have, each a little plainer

    # On these trunks the change of bark is in plain sight: long tongues, no step, and the red comes out over a metre and a half.
    def seam(s, th): return s.sp['seam'] + .33 * s.ring_noise(th, 0 * th, (2, 5, 9)) + .06 * np.sin(th * 13 + s.ph[4])

    def tint(s, v, _=None):
        th = np.arctan2(v[:, 2] - np.interp(v[:, 1], s.C[:, 1], s.C[:, 2]), v[:, 0] - np.interp(v[:, 1], s.C[:, 1], s.C[:, 0])); k = smooth(-1.1, .1, v[:, 1] - s.seam(th) + .30 * s.ring_noise(th, v[:, 1] * 1.6))[:, None]
        g = 1 + .10 * s.nx(v[:, 1] * 1.7 + np.cos(th))[:, None] + .05 * s.ring_noise(th, v[:, 1] * 3)[:, None]; return lerp(GREY, NEAR, k) * g * lerp(V(1, 1, 1), V(.80, .82, .74), smooth(.55, -.02, v[:, 1])[:, None])

    def tint_up(s, v, _=None):
        red = Pine.tint_up(s, v); th = np.arctan2(v[:, 2] - np.interp(v[:, 1], s.C[:, 1], s.C[:, 2]), v[:, 0] - np.interp(v[:, 1], s.C[:, 1], s.C[:, 0]))
        return lerp(DULL, red, smooth(-.25, 1.45, v[:, 1] - s.sp['seam'] + .55 * s.ring_noise(th, v[:, 1] * .9) + .22 * s.nt[2](v[:, 1] * 1.4))[:, None])

    def axis(s):
        g = np.array(GIRTH); y = g[:, 0]; c = np.stack([np.interp(y, STEM[:, 1], STEM[:, k]) for k in (0, 2)], 1); c[1:5] += np.array(s.sp['bow'])
        assert np.hypot(*np.array(s.sp['bow']).T).max() <= .095, 'trunk leaves its solid shape'
        return np.concatenate([[(.0, -.34, -.03, .30), (*STEM[0], .28)], np.stack([c[:, 0], y, c[:, 1], g[:, 1] * s.sp.get('girth', 1.)], 1), np.array(s.sp['top'], float)])

    def shell(s):
        if s.lod == 2: s.simple_trunk(); return
        seam = s.sp['seam']; rows = np.r_[.50, .62, np.arange(.76, seam - .46, .125), seam - .46] if s.lod == 0 else np.r_[.50, np.linspace(.90, seam - .46, 5)]
        if s.lod == 0:
            for (yy, _, _) in s.sp['burls']:
                if yy < seam - .6: rows = np.r_[rows[np.abs(rows - yy) > .036], yy + np.array([-.09, -.045, 0, .045, .09])]
            rows = np.unique(np.round(rows, 3))
        s.stem(lambda th: s.seam(th), s.bark, lip=.003, rows=rows); s.upper_trunk(seam - .42)

    def upper_trunk(s, y0):
        """Thin red bark from the seam to the leader; starts hidden inside the plates."""
        lod = s.lod; ytop = s.C[-1, 1]; ys = np.r_[np.linspace(y0, 6.0, (20, 8)[lod], endpoint=False), np.linspace(6.0, ytop, max(3, int((ytop - 6.0) / (.15, .27)[lod])))]; C = np.stack([np.interp(ys, s.C[:, 1], s.C[:, k]) for k in range(4)], 1); C[:, 1] = ys; sides = np.where(ys < 4.9, (13, 8)[lod], np.where(ys < 6.4, (11, 7)[lod], (8, 5)[lod]))
        tube(C[:, :3], C[:, 3] - .003 * smooth(5.6, 5.2, ys), sides, vcoord=ys * 2, usize=2., radial=lambda th, i: 1 + s.relief(th, ys[i]) / C[i, 3] + .035 * np.cos(2 * th + s.ph[5] + ys[i]) * smooth(5.2, 6.0, ys[i]), color=s.tint_up, mesh=s.upper, ref=V(1, 0, 0), horizontal=smooth(6.5, 5.8, ys))

    def simple_trunk(s):
        ytop = s.C[-1, 1]; keep = s.sp['seam']; ys = np.r_[-.25, .03, .42, up(np.array([.80, 1.10, 1.36, 1.62, 1.90, 2.20])), 5.4, 6.0, lerp(6.0, ytop, .5), ytop]; C = np.stack([np.interp(ys, s.C[:, 1], s.C[:, k]) for k in range(4)], 1); C[:, 1] = ys; C[:2, 3] *= 1.10
        def col(v, i): y = v[:, 1] - keep; return lerp(s.tint(v), V(.82, .39, .265), smooth(0., 1.4, y)[:, None])
        tube(C[:, :3], C[:, 3], np.where(ys < 5., 6, 5), vcoord=ys, color=col, mesh=s.bark, ref=V(1, 0, 0), horizontal=smooth(6.5, 5.8, ys)); s.wedges()

    # .. boughs on the solid shapes, and what died below the crown ................................................................
    def bough(s, line, d, key):
        """Along the solid line, a little crooked, then on past its end."""
        rng = np.random.default_rng([s.sp['seed'], int(line[0][1] * 100)]); c = s.at(line[0][1])[:3]; pts = [c]
        for a, b in zip(line[:-1], line[1:]):
            for q in (.30, .68): o = rng.normal(0, 1, 3) * V(1, .8, 1); pts.append(lerp(a, b, q) + o / max(np.linalg.norm(o), 1e-6) * rng.uniform(.030, .062))
            pts.append(b)
        pts[1] = lerp(pts[1], c, .12); alive = 'beyond' in d; P = spline(np.array(pts + ([V(*q) for q in d['beyond']] if alive else [])), step=.03)
        if alive: r1 = max(.012, d['r'] * .24); w = s.branch(P, d['r'], r1, s.sides(d['r']), s.wood, step=s.STEP[s.lod], rng=rng, knots=.05); s.subs(rng, P, d['r'], r1, d['subs'], w); s.pad(rng, P, d['rad'], r1); return
        if s.lod == 2 and d['r'] < .05: s.branch(P[:int(len(P) * d['left'])], d['r'], d['r'] * .4, 3, s.wood, step=.8, rng=rng, tint=s.grey); return
        s.deadbough(rng, P[:max(6, int(len(P) * d['left']))], d['r'], d['forks'], broken=d['left'] < 1)

    def grey(s, v, _=None): return np.tile(DEADWOOD, (len(v), 1)) * (1 + .12 * s.nx(v[:, 1] * 2.3 + v[:, 0] * 3)[:, None])

    def deadbough(s, rng, P, r, forks, broken=False):
        """Bare bough: grey, forked, its thin ends snapped off, a few old cones."""
        w = s.branch(P, r, r * (.50 if broken else .30), s.sides(r), s.wood, step=(.18, .42, .9)[s.lod], rng=rng, knots=.09, tint=s.grey); W, H = DIM['dead']; l = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); sg = rng.choice([-1, 1])
        for t in np.linspace(.36, .90, forks) + rng.uniform(-.05, .05, forks) if forks and s.lod < 2 else ():
            i = int(np.clip(t, .2, .95) * (len(P) - 1)); h = P[min(i + 4, len(P) - 1)] - P[max(i - 4, 0)]; a = np.degrees(np.arctan2(h[2], h[0])); sg = -sg; q = limb_path(rng, P[i], a + sg * rng.uniform(46, 78), l * rng.uniform(.18, .36), (rng.uniform(-14, 30), rng.uniform(-10, 14), rng.uniform(-6, 34)), 1.3, 2); rr = lerp(r, r * (.50 if broken else .30), t ** .85) * .50
            s.branch(q, rr, rr * .42, s.sides(rr), w, rng=rng, even=(4, 3)[s.lod], tint=s.grey)
            for e in (.55, .95) if s.lod == 0 else (.9,): b = q[int(e * (len(q) - 1))]; d = unit(unit(q[-1] - q[0]) + UP * rng.uniform(-.35, .35) + rng.normal(0, .3, 3)); z = rng.uniform(.62, 1.0); s.card(b, d, rot(perp(d), d, rng.uniform(-.6, .6)), W * z, H * z, 'dead', -1, .4, 0, .4, rng.uniform(-.3, .4), 0, 2, 1)

    def stub(s, y, az, l, el, r=None):
        """What is left of a bough that broke off: short, grey, a little swollen at the bark."""
        q = np.random.default_rng([s.sp['seed'], int(y * 100)]); c = s.at(y); P = spline(limb_path(q, c[:3], az, l + c[3], (el + 10, el, el + q.uniform(-12, 22)), 1.1, 2), step=.008); r = r or .017 + .045 * min(l, .4)
        s.branch(P, r, r * .55, (6, 4)[s.lod], s.wood, rng=q, knots=.08, tint=s.grey, even=(4, 3)[s.lod])

    def whorl(s, y, n, l, az):
        """Thin dead boughs that still stand out level from the trunk, two or three from one old storey."""
        q = np.random.default_rng([s.sp['seed'], int(y * 100), 7])
        for k in range(n): h = y + q.uniform(-.10, .10); m = l * q.uniform(.75, 1.15); c = s.at(h); s.deadbough(q, limb_path(q, c[:3], az + k * q.uniform(95, 150), m + c[3], (q.uniform(8, 26), q.uniform(-14, 6), q.uniform(-6, 22)), 1.15, 2), .017 + .012 * l, 2 if s.lod == 0 else 1)


def grow_tall(t):
    sp = t.sp; t.remember_shell(); t.bough(LOW, sp['low'], 'low'); t.bough(WIDE, sp['wide'], 'wide')
    for l in sp['limbs']: t.limb(l)
    rng = np.random.default_rng(sp['seed'] + 3); T = t.C[t.C[:, 1] > sp['top'][0][1] - .1][:, :3]; T = spline(T, step=.03); r1 = sp['top'][-1][3]
    t.subs(rng, T, .055, r1, sp['crown'][1], t.wood); t.pad(rng, T, sp['crown'][0], r1); t.twigs()
    if t.lod < 2:
        for q in sp['stubs']: t.stub(*q)
        for q in sp['whorls']: t.whorl(*q)
    return t


GROW[Tall] = grow_tall; KIND.update({k: Tall for k in TALL})


def lowered(ob, mats):
    """The tree in the rest frame of the runtime: raising it by RAISED gives back the one that was drawn, light included."""
    import pine_cards
    v, n, uv, c, f, m = pine_cards.read(ob); y = np.linspace(-1, 2.2, 6401); h = np.interp(v[:, 1], up(y), y); h = np.where(v[:, 1] > up(2.2), v[:, 1] - RAISED, h)
    t = np.clip((h - .42) / 1.70, 0, 1); n = unit(n * np.stack([0 * h + 1, 1 + RAISED * 6 * t * (1 - t) / 1.70, 0 * h + 1], 1)); v = np.stack([v[:, 0], h, v[:, 2]], 1); name = ob.name; bpy.data.objects.remove(ob); me = Mesh(); me.add(v, n, uv, c, f); me.m = [m]
    return make_object(name, me, mats)


def plain(name, rough): return rb.pbr_material(name, rough=rough)          # each its own roughness, or packing would merge them


def grow_all(args):
    """pine_tall.glb: geometry only. It wears the bark and needles of pine.glb, which the runtime lends by name; only the far cards bring a picture.
    With keys or lodN: a test GLB in the work folder. --upright: as drawn, not lowered."""
    import pine_cards; rb.reset(); keys = [a for a in args if a in TALL] or list(TALL); lods = [int(a[3:]) for a in args if a.startswith('lod')] or [0, 1, 2, 3]; test = any(a in TALL or a.startswith('lod') for a in args)
    mats = [plain('RB_bark_pine', .90), plain('RB_bark_pine_upper', .88), plain('RB_foliage_pine', .84)]; obs = {f'{k}_{l}': build(k, l, mats) for k in keys for l in lods if l < 3}
    if 3 in lods: pine_cards.sheet(1024, 'pinecard_tall', (-.25, .42, *up(np.array([1.0, 1.55, 2.12]))), (-.25, 8.8), (2.4, 4.6), CARDFIT); obs.update(pine_cards.build(obs, mats, keys))
    if '--upright' not in args: obs = {k: lowered(o, list(o.data.materials)) for k, o in obs.items()}
    rb.export_glb(f'{WORK}/test_pine.glb' if test else f'{OUTDIR}/pine_tall.glb', list(obs.values()))


CARDFIT = {}
if __name__ == '__main__': grow_all(sys.argv[1:])

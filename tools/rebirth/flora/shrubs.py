"""Undergrowth of the pine forest -> shrubs.glb. All plants stand at the origin, bent cards from leaves_* plus modelled wood.

shrub_v1 azalea (진달래), v2 bush clover (싸리), v3 half-bare mixed; fern_v1..v3; grassclump_v1..v3; eulalia_v1..v2 (억새);
maple_v1..v2 (당단풍). Every key has lod0..lod2.
"""
from kit import *
import leaf_atlas as LA
from pine import limb_path, ring_stations

UV = {k: LA.cell_uv(k) for k in LA.CELLS}
WOOD = V(.62, .52, .46)


class Plant:
    def __init__(s, seed, lod, center, ao_r=.16, ao_k=.05, soft=.95, up=.35):
        s.rng = np.random.default_rng(seed); s.lod, s.c, s.ao_r, s.ao_k, s.soft, s.up = lod, np.array(center, float), ao_r, ao_k, soft, up; s.wood, s.cards = Mesh(), []; s.below = None      # below: fronts look outward and this much downward (trees over head height)

    def put(s, p, along, side, w, l, cell, hue, w0=.2, w1=1., bend=.2, fold=0., nv=2, nu=1, pr=None, base=.03, n=None, curl=0.):
        s.cards.append(dict(p=np.array(p, float), along=unit(along), side=np.array(side, float), w=w, l=l, cell=cell, hue=hue, w0=w0, w1=w1, bend=bend, fold=fold, nv=nv, nu=nu, pr=s.rng.uniform() if pr is None else pr, base=base, n=n, curl=curl))

    def stem(s, P, r0, r1, sides, step, tint=WOOD, collar=.3):
        i = ring_stations(P, step, .5); Q = P[i]; t = np.linspace(0, 1, len(i)); y = Q[:, 1]
        tube(Q, lerp(r0, r1, t) * (1 + collar * np.exp(-t * 12)), sides, vscale=2.2, v0=s.rng.uniform(), u0=s.rng.uniform(), color=lambda v, j: np.maximum(np.asarray(tint) * lerp(.55, 1, smooth(-.02, .22, v[:, 1]))[:, None], .36), mesh=s.wood, cap=r1 > .004, ref=UP if abs(tangents(P)[0][1]) < .9 else V(1, 0, 0))

    def finish(s, name, mats, keep=1., grow=1., sway=1., limit=None):
        cards = sorted(s.cards, key=lambda c: c['pr'])[:int(round(len(s.cards) * keep))]; fol = Mesh(); ctr = np.array([c['p'] + c['along'] * c['l'] * .55 for c in cards]); wt = np.array([c['w'] * c['l'] for c in cards]) * grow ** 2; wt = wt / .03
        def ao(v): d = ctr[None] - v[:, None]; return np.exp(-s.ao_k * (np.exp(-(d[..., 0] ** 2 + d[..., 2] ** 2) / (2 * s.ao_r ** 2)) * smooth(-.02, .12, d[..., 1]) * np.exp(-np.maximum(d[..., 1], 0) / .7) * wt).sum(1))
        for c in cards:
            def nfn(p, g):
                o = unit(p - s.c); g = g * (1 if np.dot(g, o.mean(0) + UP * .5) >= 0 else -1); return unit(o * s.soft + UP * s.up + g * .5)
            def cfn(p, t): return np.stack([np.clip(.25 + .75 * ao(p), 0, 1), np.clip(lerp(c['w0'], c['w1'], t ** 1.4) * sway, 0, 1), np.full(len(p), np.clip(c['hue'], 0, 1))], 1)
            card(fol, c['p'], c['along'], c['side'], c['w'] * grow, c['l'] * (1 + (grow - 1) * .5), UV[c['cell']], c['bend'], c['fold'], c['nu'], c['nv'], s.rng.uniform() < .5, nfn, cfn, 1, c['curl'], c['base'], None if s.below is None else unit((c['p'] - s.c) * V(1, 0, 1) + V(1e-6, 0, 0)) - UP * s.below)
        m = Mesh(); used = []
        if s.wood.count: m.merge(s.wood, 0); used.append(mats[0])
        m.merge(fol, len(used)); used.append(mats[1]); print(f'  wood {s.wood.tris} foliage {fol.tris}'); return make_object(name, m, used)


# --- shrubs ----------------------------------------------------------------------------------------------------------------
SHRUBS = {'v1': dict(seed=3, scale=.92, R=.52, H=.80, stems=11, cells=(('azalea_rust', 5), ('azalea_olive', 4), ('azalea_sparse', 3), ('twig', 1)), arch=0.),
          'v2': dict(seed=14, scale=.82, R=.50, H=1.05, stems=11, cells=(('lespedeza', 7), ('twig', 2)), arch=.7, sub=(.36, .92, 6)),
          'v3': dict(seed=25, R=.50, H=.72, stems=10, cells=(('azalea_olive', 4), ('azalea_sparse', 4), ('twig', 4), ('azalea_rust', 1)), arch=.1)}


def shrub(key, lod, mats):
    sp = SHRUBS[key]; s = Plant(sp['seed'], lod, (0, sp['H'] * .18, 0)); rng = s.rng; names = [c for c, _ in sp['cells']]; p = np.array([w for _, w in sp['cells']], float); p /= p.sum(); n = sp['stems']
    def spray(b, d, hue, size, pr=None):
        if b[1] + d[1] / np.linalg.norm(d) * .4 * size < .10: return
        c = names[rng.choice(len(names), p=p)]; d = unit(d); s.put(b, d, rot(perp(d), d, rng.uniform(-1.3, 1.3)), .25 * size, .40 * size, c, hue, .25, 1., rng.uniform(-.3, .6) + sp['arch'] * .5, 0, 2, 1, pr)
    for i in range(n):
        a = i * 2.39996 + rng.uniform(-.3, .3); r = np.sqrt((i + .6) / n); el = lerp(86, 34, r); L = np.hypot(sp['R'] * r, sp['H'] * lerp(1., .62, r)) * rng.uniform(.80, 1.0); hue = rng.uniform(.2, .8); b = V(np.cos(a), 0, np.sin(a)) * .05 * r - V(0, .04, 0)
        P = limb_path(rng, b, np.degrees(a), L * .86, (el + 6, el + 4, el - 40 * sp['arch'] + rng.uniform(-10, 14)), .8, 3); T = tangents(P); N = len(P) - 1
        if lod < 2: s.stem(P, .0085 * rng.uniform(.8, 1.2), .0025, (4, 3)[lod], (.11, .35)[lod])
        spray(P[int(N * .90)], T[-1], hue, rng.uniform(.62, .8))
        for q in np.linspace(*sp.get('sub', (.26, .92, 7))):
            k = int(q * N); az = np.degrees(a) + rng.uniform(-125, 125); l = rng.uniform(.10, .24) * lerp(1.1, .7, q); Q = limb_path(rng, P[k], az, l, (rng.uniform(15, 50), 45, 55 - 50 * sp['arch']), .8, 2); TQ = tangents(Q)
            if lod == 0: s.stem(Q, .0042, .0018, 3, .13, collar=0)
            h2 = hue + rng.uniform(-.15, .15); spray(Q[-1] - TQ[-1] * .03, TQ[-1], h2, rng.uniform(.55, .78)); spray(Q[int(len(Q) * .5)], rot(TQ[len(Q) // 2], UP, rng.choice([-1, 1]) * rng.uniform(.5, 1.1)) + UP * rng.uniform(0, .5), h2, rng.uniform(.5, .72))
            if q > .4: spray(P[k], T[k] + rng.normal(0, .55, 3) + UP * .2, h2, rng.uniform(.5, .7))
    if lod:             # few, larger cards: draw them inwards so none hangs detached beside the bush
        for c in s.cards: c['p'] = c['p'] * ((.90, 1, .90), (.70, .95, .70))[lod - 1]
    if lod == 2:        # bare twig cards stand in for the stems, so the far bush stays rooted without a second material
        for i in range(5): az = i * 2.39996; d = V(np.cos(az), 0, np.sin(az)); s.put(V(0, -.05, 0), UP + d * rng.uniform(.25, .75), np.cross(UP, d), .20, sp['H'] * .40, 'twig', .5, 0, .6, .15, 0, 2, 1, -1)
    k = sp.get('scale', 1.); s.wood.v = [v * k for v in s.wood.v]
    for c in s.cards: c['p'] = c['p'] * k; c['w'] *= k; c['l'] *= k
    k, g = ((1., 1.), (.45, 1.42), (.16, 2.15))[lod]; return s.finish(f'shrub_{key}__lod{lod}', mats, k, g)


# --- ferns -----------------------------------------------------------------------------------------------------------------
FERNS = {'v1': dict(seed=5, n=24, L=.61, dry=.10), 'v2': dict(seed=18, n=19, L=.54, dry=.35), 'v3': dict(seed=27, n=28, L=.61, dry=.22)}


def fern(key, lod, mats):
    sp = FERNS[key]; s = Plant(sp['seed'], lod, (0, -.12, 0), .12, .035, .55, .75); rng = s.rng; n = (sp['n'], int(sp['n'] * .8), int(sp['n'] * .55))[lod]
    for i in range(n):
        a = i * 2.39996 + rng.uniform(-.35, .35); r = np.sqrt((i + .5) / n); d = V(np.cos(a), 0, np.sin(a)); el = np.radians(lerp(84, 42, r) + rng.uniform(-7, 7)); f = d * np.cos(el) + UP * np.sin(el); L = sp['L'] * lerp(.80, 1.06, r) * rng.uniform(.82, 1.08); dead = r > .7 and rng.uniform() < sp['dry'] * 2.2
        c = 'fern_dry' if dead else ('fern_a', 'fern_b')[rng.uniform() < .35 + sp['dry']]; s.put(d * .025 * r - V(0, .02, 0), f if not dead else d + UP * .25, rot(perp(f), f, rng.normal(0, .30)), L * .40, L, c, rng.uniform(.2, .8), .0, 1., lerp(.95, 1.35, r) * rng.uniform(.8, 1.2) * (1 if not dead else .5), rng.uniform(.18, .42), (8, 4, 2)[lod], (2, 2, 1)[lod], base=0., curl=rng.uniform(-.25, .25)); s.aim(d)
    return s.finish(f'fern_{key}__lod{lod}', mats, 1., 1. if lod < 2 else 1.08)


# --- mountain grass --------------------------------------------------------------------------------------------------------------
GRASS = {'v1': dict(seed=2, n=54, L=.74, R=.10, seeds=7, dry=.25), 'v2': dict(seed=11, n=46, L=.58, R=.13, seeds=3, dry=.45), 'v3': dict(seed=23, n=60, L=.66, R=.15, seeds=11, dry=.70)}


def grass(key, lod, mats):
    sp = GRASS[key]; s = Plant(sp['seed'], lod, (0, -.10, 0), .10, .05, .45, .8); rng = s.rng
    if lod == 2:
        for i in range(5): a = i * np.pi / 5 + rng.uniform(-.2, .2); f = unit(UP + V(rng.normal(0, .12), 0, rng.normal(0, .12))); s.put(V(0, -.02, 0), f, V(np.cos(a), 0, np.sin(a)), .46, sp['L'] * .98, 'grass_tuft', rng.uniform(.2, .8), 0, 1., .10, 0, 2, 2, 0, 0.)
    n = (sp['n'], int(sp['n'] * .52), 5)[lod]
    for i in range(n):
        a = rng.uniform(0, 6.283); r = np.sqrt(rng.uniform()); d = V(np.cos(a), 0, np.sin(a)); lean = lerp(.05, .75, r) * rng.uniform(.7, 1.2); c = 'grass_dry' if rng.uniform() < sp['dry'] * .6 else ('grass_a', 'grass_b')[rng.integers(2)]
        f = unit(UP + d * lean); L = sp['L'] * rng.uniform(.66, 1.05) * lerp(1.05, .85, r); s.put(d * sp['R'] * r * .55 + rng.normal(0, .012, 3) * V(1, 0, 1) - V(0, .02, 0), f, rot(perp(rng.normal(0, 1, 3), f), f, 0), .17 * rng.uniform(.8, 1.2) * (1, 1.5, 2.2)[lod], L, c, rng.uniform(.15, .85), 0., 1., lerp(.35, 1.5, r) * rng.uniform(.6, 1.2), 0, (4, 2, 2)[lod], 1, base=0.); s.aim(d)
    for i in range((sp['seeds'], int(sp['seeds'] * .6) + 1, 2)[lod]):
        a = rng.uniform(0, 6.283); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * rng.uniform(.05, .35)); s.put(d * .03 - V(0, .02, 0), f, perp(rng.normal(0, 1, 3), f), .19, sp['L'] * rng.uniform(1.0, 1.16), 'grass_seed', rng.uniform(.3, .8), 0., 1., rng.uniform(.2, .7), 0, (3, 2, 1)[lod], 1, base=0.); s.aim(d)
    if lod == 0:                                        # single broad blades give the clump a crisp edge
        for i in range(46):
            a = rng.uniform(0, 6.283); r = rng.uniform(.2, 1); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * lerp(.15, .95, r)); s.put(d * sp['R'] * r * .5 - V(0, .02, 0), f, perp(f), .0105 * rng.uniform(.8, 1.3), sp['L'] * rng.uniform(.7, 1.12), 'blade', rng.uniform(.1, .9), 0., 1., lerp(.7, 1.9, r) * rng.uniform(.7, 1.2), 0, 5, 1, base=0., curl=rng.uniform(-2, 2))
    return s.finish(f'grassclump_{key}__lod{lod}', mats)


def aim(s, d):
    """Turn the last card so that its bend curls away from the clump."""
    c = s.cards[-1]; side = unit(np.cross(c['along'], d) if np.linalg.norm(np.cross(c['along'], d)) > .05 else perp(c['along'])); k = s.rng.normal(0, .28 if c['cell'].startswith('fern') else .55); c['side'] = rot(side, c['along'], k)
    if np.dot(np.cross(c['side'], c['along']), d) > 0: c['bend'] = -abs(c['bend'])
    else: c['bend'] = abs(c['bend'])
    if np.dot(rot(c['along'], c['side'], -c['bend']), d) < np.dot(rot(c['along'], c['side'], c['bend']), d): c['bend'] = -c['bend']
Plant.aim = aim


# --- silver grass ------------------------------------------------------------------------------------------------------------------
EULALIA = {'v1': dict(seed=6, plumes=15, H=1.42, blades=62), 'v2': dict(seed=19, plumes=10, H=1.22, blades=52)}


def eulalia(key, lod, mats):
    sp = EULALIA[key]; s = Plant(sp['seed'], lod, (0, -.1, 0), .16, .05, .4, .8); rng = s.rng; H = sp['H']; wind = unit(V(.8, 0, .35))
    if lod == 2:
        for i in range(4): a = i * np.pi / 4; s.put(V(0, -.02, 0), UP + rng.normal(0, .08, 3), V(np.cos(a), 0, np.sin(a)), .78, H * .74, 'grass_tuft', .5, 0, .8, .1, 0, 2, 2, 0, 0.)
    for i in range((sp['blades'], int(sp['blades'] * .55), 8)[lod]):
        a = rng.uniform(0, 6.283); r = np.sqrt(rng.uniform()); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * lerp(.08, .55, r)); s.put(d * .09 * r - V(0, .02, 0), f, perp(f), .026 * rng.uniform(.75, 1.2) * (1, 1.7, 2.4)[lod], H * rng.uniform(.62, .92), 'blade', rng.uniform(.2, .8), 0., 1., lerp(.9, 2.3, r) * rng.uniform(.75, 1.15), 0, (7, 4, 3)[lod], 1, base=0., curl=rng.uniform(-1.5, 1.5)); s.aim(d)
    for i in range((34, 14, 0)[lod]):
        a = rng.uniform(0, 6.283); r = np.sqrt(rng.uniform()); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * lerp(.05, .7, r)); s.put(d * .10 * r - V(0, .02, 0), f, perp(rng.normal(0, 1, 3), f), .24 * (1, 1.5)[lod], H * rng.uniform(.45, .72), ('grass_a', 'grass_b', 'grass_dry')[rng.integers(3)], rng.uniform(.2, .8), 0., .8, lerp(.3, 1.3, r), 0, (4, 2)[lod], 1, base=0.); s.aim(d)
    for i in range((sp['plumes'], sp['plumes'], int(sp['plumes'] * .7))[lod]):
        a = rng.uniform(0, 6.283); r = np.sqrt((i + .5) / sp['plumes']); d = V(np.cos(a), 0, np.sin(a)); h = H * rng.uniform(.66, .84) * lerp(1.06, .86, r); P = limb_path(rng, d * .06 * r - V(0, .02, 0), np.degrees(a), h, (lerp(89, 74, r), lerp(88, 74, r), lerp(84, 62, r)), .12, 2)
        if lod < 2: s.stem(P, .0036, .0020, 3, (.32, .8)[lod], V(.95, .82, .52), collar=0)
        T = tangents(P)[-1]; f = unit(T + wind * .22); hue = rng.uniform(.3, .7); sz = rng.uniform(.72, .95)
        for j in range((3, 2, 1)[lod]): sd = rot(perp(f), f, j * 1.05 + rng.uniform(-.2, .2)); s.put(P[-1] - T * .04, f, sd, .1437 * sz * 1.15, .44 * sz, ('plume_a', 'plume_b')[(i + j) % 2], hue, .75, 1., rng.uniform(.15, .55) * (1 if np.dot(rot(f, sd, -.5), wind) > np.dot(rot(f, sd, .5), wind) else -1), 0, (3, 2, 2)[lod], 1, 0., 0.)
        if lod == 2: s.put(d * .05 * r, unit(P[-1] - P[0]), perp(T), .014, h, 'blade', hue, 0, .8, 0, 0, 1, 1, 0., 0.)
    return s.finish(f'eulalia_{key}__lod{lod}', mats)


# --- maple --------------------------------------------------------------------------------------------------------------------------------
MAPLES = {'v1': dict(seed=8, H=4.6, stems=3, cells=(('maple_a', 6), ('maple_b', 4)), lean=30), 'v2': dict(seed=34, H=4.0, stems=2, cells=(('maple_b', 5), ('maple_c', 6)), lean=200)}


def maple(key, lod, mats):
    sp = MAPLES[key]; H = sp['H']; s = Plant(sp['seed'], lod, (0, H * .42, 0), .34, .030, .6, .75); s.below = .7; rng = s.rng; names = [c for c, _ in sp['cells']]; p = np.array([w for _, w in sp['cells']], float); p /= p.sum(); tint = V(.70, .64, .60)
    def leafy(P, T, hue, k0, size):
        N = len(P) - 1
        for q in k0:
            i = int(q * N); f = unit(V(T[i][0], T[i][1] * .45, T[i][2]) + V(0, rng.uniform(-.12, .16), 0)); f = rot(f, UP, rng.uniform(-.75, .75) if q < .97 else rng.uniform(-.2, .2)); z = rng.uniform(.8, 1.12) * size
            s.put(P[i], f, rot(perp(f), f, rng.normal(0, .30)), .4077 * z, .70 * z, names[rng.choice(len(names), p=p)], hue + rng.uniform(-.15, .15), .35, 1., rng.uniform(.0, .6), rng.uniform(.0, .3), 2, (2, 1, 1)[lod], base=.10)
    def grow(p0, az, el, L, r, depth, hue):
        lv = 3 - depth; P = limb_path(rng, p0, az, L, (el, lerp(el, 46, .35), lerp(el, 26, .65)) if depth < 3 else (el, el - 4, el - 8), (.55, .8, .9, 1.)[lv], None); T = tangents(P); N = len(P) - 1; r1 = r * (.42 if depth else .30)
        if (lod == 0) or (lod == 1 and depth > 0) or depth > 1: s.stem(P, r, r1, ((8, 6, 4, 3), (5, 4, 3, 3), (4, 3, 3, 3))[lod][lv], ((.18, .20, .24, .29), (.4, .4, .5, .6), (.9, .9, 1., 1.))[lod][lv], lerp(tint, V(.60, .44, .40), lv / 3), collar=.45)
        if depth == 0: leafy(P, T, hue, (.45, .72, .99), rng.uniform(.62, .82)); return
        ks = {3: (.40, .56, .72, .86, 1.), 2: (.34, .52, .70, .86, 1.), 1: (.36, .58, .80, 1.)}[depth]; sd = rng.choice([-1, 1])
        for j, q in enumerate(ks):
            i = int(q * N); a2 = np.degrees(np.arctan2(T[i][2], T[i][0])); sd = -sd; turn = 0 if q == 1. else sd * rng.uniform(38, 66); rr = lerp(r, r1, q) * (.62 if q < 1 else .9)
            grow(P[i], a2 + turn if depth < 3 or q == 1. else a2 + j * 137.5, rng.uniform(26, 46) if depth > 1 else rng.uniform(4, 30), L * lerp(.62, .42, q) * rng.uniform(.8, 1.15) * (1.12 if depth == 3 else 1), max(rr, .003), depth - 1, hue + rng.uniform(-.12, .12))
    n = sp['stems']
    for i in range(n):
        a = sp['lean'] + i * 360 / n + rng.uniform(-30, 30); d = V(np.cos(np.radians(a)), 0, np.sin(np.radians(a))); grow(d * .06 - V(0, .10, 0), a, rng.uniform(74, 83), H * (.62, .50, .44)[i] * rng.uniform(.95, 1.05), (.042, .034, .028)[i], 3 if i == 0 else 2, rng.uniform(.35, .65))
    k, g = ((1., 1.), (.62, 1.28), (.24, 1.9))[lod]; return s.finish(f'maple_{key}__lod{lod}', mats, k, g)


KINDS = {'shrub': (shrub, SHRUBS), 'fern': (fern, FERNS), 'grassclump': (grass, GRASS), 'eulalia': (eulalia, EULALIA), 'maple': (maple, MAPLES)}


def main(args):
    rb.reset(); bark = material('RB_bark_maple', 'maple_bark'); fol = {k: material('RB_foliage_' + k, 'leaves', .82, alpha=.45) for k in KINDS}; obs = []; test = [k for k in args if k in KINDS]; lods = [int(a[3:]) for a in args if a.startswith('lod')] or [0, 1, 2]
    for k in test or KINDS:
        fn, spec = KINDS[k]
        for v in spec:
            for l in lods:
                obs.append(fn(v, l, [bark, fol[k]]))
                if test: rb.export_glb(f'{WORK}/t_{k}_{v}_{l}.glb', [obs[-1]])
    if not test: rb.export_glb(f'{OUTDIR}/shrubs.glb', obs)


if __name__ == '__main__': main(sys.argv[1:])

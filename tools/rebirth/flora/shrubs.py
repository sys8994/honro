"""Undergrowth of the pine forest -> shrubs.glb. All plants stand at the origin, bent cards from leaves_* plus modelled wood.

shrub_v1 azalea (진달래), v2 bush clover (싸리), v3 half-bare mixed; fern_v1..v3; grassclump_v1..v3; eulalia_v1..v2 (억새);
maple_v1..v2 (당단풍). Every key has lod0..lod2.
A generator always grows the complete plant. finish() then derives the lower lods from it: cards are dropped in one fixed order, the
survivors grow around their own anchors until they cover the same area on screen, and the bounds are fitted to those of lod0.
"""
from kit import *
import json
import leaf_atlas as LA
from pine import limb_path, ring_stations

UV = {k: LA.cell_uv(k) for k in LA.CELLS}
FIT = json.load(open(LA.FIT)); D = {k: tuple(q / FIT[k] for q in LA.dims(k)) for k in LA.BUILD}        # true size of every cell in metres
TUFT = os.path.join(TEX, 'tufts_fit.json')           # frames of the baked clumps, written by tuft_cards.py
WOOD = V(.62, .52, .46)
# pixels per metre where the runtime swaps lod0 -> lod1 -> lod2
SWITCH = {'shrub': (230., 90.), 'fern': (260., 105.), 'grassclump': (330., 130.), 'eulalia': (175., 67.), 'maple': (62., 22.)}


class Plant:
    def __init__(s, key, seed, center, ao_r=.16, ao_k=.05, soft=.95, up=.35):
        s.key = key; s.rng, s.dice = np.random.default_rng(seed), np.random.default_rng(seed + 500); s.c, s.ao_r, s.ao_k, s.soft, s.up = np.array(center, float), ao_r, ao_k, soft, up; s.wood, s.cards, s.branches = Mesh(), [], []; s.below = None      # below: fronts look outward and this much downward (trees over head height)

    def put(s, p, along, side, w, l, cell, hue, w0=.2, w1=1., bend=.2, fold=0., base=.03, curl=0., group='leaf', br=None, flip=None, d=None):
        """group: cards that share their lod settings; br: index of the branch that carries the card; d: direction to curl away to."""
        s.cards.append(dict(p=np.array(p, float), along=unit(along), side=np.array(side, float), w=w, l=l, cell=cell, hue=hue, w0=w0, w1=w1, bend=bend, fold=fold, base=base, curl=curl, group=group, br=br, flip=s.dice.uniform() < .5 if flip is None else flip))
        if d is not None: s.aim(np.array(d, float))

    def aim(s, d):
        """Turn the last card so that its bend curls away from the clump."""
        c = s.cards[-1]; side = unit(np.cross(c['along'], d) if np.linalg.norm(np.cross(c['along'], d)) > .05 else perp(c['along'])); c['side'] = rot(side, c['along'], s.rng.normal(0, .28 if c['cell'].startswith('fern') else .55)); c['bend'] = abs(c['bend'])
        if np.dot(rot(c['along'], c['side'], -c['bend']), d) < np.dot(rot(c['along'], c['side'], c['bend']), d): c['bend'] = -c['bend']

    def stem(s, P, r0, r1, sides, step, tint=WOOD, collar=.3, parent=None, foot=0., cap=True, twig=False, roots=()):
        """Remember a branch; sides and step per lod (0 sides: not in this lod; step 9: three rings, 99: two). twig: lod2 replaces it by the stem drawn on its cards. foot: extra girth just above the ground; roots: angles where the foot swells into buttress roots."""
        s.branches.append(dict(P=np.asarray(P), r0=r0, r1=r1, sides=sides, step=step, tint=np.asarray(tint), collar=collar, parent=parent, foot=foot, cap=cap, twig=twig, roots=np.asarray(roots), uv=s.dice.uniform(0, 1, 2))); return len(s.branches) - 1

    def build_wood(s, lod, carried):
        for i, b in enumerate(s.branches):
            if not b['sides'][lod] or (carried is not None and i not in carried): continue
            P = b['P']; st = b['step'][lod]; e = len(P) - 1; k = np.array([0, e // 2, e]) if st == 9 else np.array([0, e]) if st == 99 else ring_stations(P, st, .5); Q = P[k].copy(); t = np.linspace(0, 1, len(k)); R = lerp(b['r0'], b['r1'], t) * (1 + b['collar'] * np.exp(-t * 12)) * (1 + b['foot'] * np.exp(-np.maximum(Q[:, 1], 0) / .055)); T = b['tint']
            if lod and b['parent'] is not None and 'Q' in s.branches[b['parent']]: A = s.branches[b['parent']]['Q']; e = A[1:] - A[:-1]; h = np.clip(((Q[0] - A[:-1]) * e).sum(1) / (e * e).sum(1), 0, 1)[:, None]; X = A[:-1] + e * h; Q[0] = X[np.argmin(np.linalg.norm(X - Q[0], axis=1))]          # stay on the straightened parent
            b['Q'] = Q; sides, post = b['sides'][lod], None
            if len(b['roots']) and lod < 2:          # the foot spreads into roots that sink into the ground within a hand's breadth
                y = np.array(((-.07, -.02, .015, .05, .10, .18), (-.05, .02, .14))[lod]); first = int(np.searchsorted(Q[:, 1], .30)); B = np.stack([np.interp(y, P[:, 1], P[:, a]) for a in range(3)], 1); R = np.r_[np.full(len(y), b['r0']), R[first:]]; Q = np.concatenate([B, Q[first:]]); sides = np.r_[[(12, 8)[lod]] * len(y), [sides] * (len(Q) - len(y))]
                def post(ring, c, i, r0=b['r0'], at=b['roots']):
                    o = (ring - c) * V(1, 0, 1); th = np.arctan2(o[:, 2], o[:, 0]); w = sum((1.1 + .5 * np.sin(5 * a)) * np.exp(-(np.angle(np.exp(1j * (th - a))) / .36) ** 2) for a in at); return ring + unit(o) * (r0 * (.30 + 1.5 * w) * np.exp(-np.maximum(ring[:, 1] + .02, -.06) / .052) * (c[1] < .29))[:, None]
            tube(Q, R, sides, post=post, vscale=2.2, v0=b['uv'][0], u0=b['uv'][1], color=lambda v, j: np.maximum(T * lerp(.60, 1, smooth(-.02, .22, v[:, 1]))[:, None], .36), mesh=s.wood, cap=b['cap'] and b['r1'] > .004 and lod == 0, ref=UP if abs(tangents(P)[0][1]) < .9 else V(1, 0, 0))

    # .. lods ....................................................................................................................
    def order(s, cards):
        """Farthest-point order of the cards: every prefix covers the whole plant."""
        X = np.array([c['p'] + unit(c['along']) * c['l'] * .6 for c in cards]); n = len(X); d = np.linalg.norm(X - X.mean(0), axis=1); out = [int(np.argmax(d))]; dist = np.linalg.norm(X - X[out[0]], axis=1)
        for _ in range(n - 1): i = int(np.argmax(dist)); out.append(i); dist = np.minimum(dist, np.linalg.norm(X - X[i], axis=1)); dist[out] = -1
        return out

    def mesh(s, cards, lod, grow, seg):
        fol = Mesh(); size = lambda c: (c['w'] * grow, c['l'] * (1 + (grow - 1) * .5)) if c['group'] == 'leaf' else (c['w'] * (1 if c['group'] in ('plume', 'tuft') else grow), c['l'])
        ctr = np.array([c['p'] + c['along'] * c['l'] * .55 for c in cards]); wt = np.array([np.prod(size(c)) for c in cards]) / .03 * np.array([.15 if c['group'] == 'tuft' else 1. for c in cards])
        def ao(v): d = ctr[None] - v[:, None]; return np.exp(-s.ao_k * (np.exp(-(d[..., 0] ** 2 + d[..., 2] ** 2) / (2 * s.ao_r ** 2)) * smooth(-.02, .12, d[..., 1]) * np.exp(-np.maximum(d[..., 1], 0) / .7) * wt).sum(1))
        for c in cards:
            tuft = c['group'] == 'tuft'
            def nfn(p, g):
                if tuft: return np.repeat(g[None] * np.sign(g @ c['front']), len(p), 0)
                o = unit(p - s.c); g = g * (1 if np.dot(g, o.mean(0) + UP * .5) >= 0 else -1); return unit(o * s.soft + UP * s.up + g * .5)
            def cfn(p, t): return np.stack([np.full(len(p), .92) if tuft else np.clip(.25 + .75 * ao(p), 0, 1), np.clip(lerp(c['w0'], c['w1'], t ** 1.4), 0, 1), np.full(len(p), np.clip(c['hue'], 0, 1))], 1)
            nv, nu = seg.get(c['group'], (2, 1)); w, l = size(c); q = c['p'] - (unit(c['along']) * (l - c['l']) * .45 if c['group'] == 'leaf' else 0)
            card(fol, q, c['along'], c['side'], w, l, UV[c['cell']], c['bend'], c['fold'], nu, nv, c['flip'], nfn, cfn, 1, c['curl'], c['base'], c['front'] if tuft else None if s.below is None else unit((c['p'] - s.c) * V(1, 0, 1) + V(1e-6, 0, 0)) - UP * s.below)
        return fol

    def finish(s, lod, mats, keep, seg, extra=(), shape=True, drop=()):
        """keep: share of the cards per group and lod; seg: (nv, nu) per group and lod; extra: cards only this lod has."""
        kind = s.key.split('_')[0]; full = s.mesh(s.cards, 0, 1., {g: v[0] for g, v in seg.items()}); s.anchored(); cards = s.cards; grow = 1.; g_ = {g: v[lod] for g, v in seg.items()}
        if lod:
            o = s.order(s.cards); cards = list(extra)
            for g in seg:
                own = [s.cards[i] for i in o if s.cards[i]['group'] == g]
                if g not in drop: cards += own[:int(round(len(own) * keep.get(g, (1, 1, 1))[lod]))]
            if lod == 2:         # cards of dropped twigs reach back to the branch that carried the twig; their tips stay where they were
                for i, c in enumerate(cards):
                    if c['br'] is not None and s.branches[c['br']]['twig']: b = s.branches[c['br']]; q = b['P'][0]; t = c['p'] + c['along'] * c['l'] - q; cards[i] = dict(c, p=q, along=unit(t), w=c['w'] * np.linalg.norm(t) / c['l'], l=float(np.linalg.norm(t)), base=0., br=b['parent'], group='long')
                g_['long'] = g_.get('leaf', (2, 1))
            px = SWITCH[kind][lod - 1]; ref = cover(full, px) * TRUE.get((s.key, lod), TRUE.get((kind, lod), 1.)); lo, hi = .5, 3.2
            for _ in range(7): grow = (lo + hi) / 2; a = cover(s.mesh(cards, lod, grow, g_), px); lo, hi = (lo, grow) if a > ref else (grow, hi)
            print(f'  cover at {px:.0f} px/m: {a:.3f} m2, lod0 {ref:.3f} ({a / ref * 100 - 100:+.0f} %), grow {grow:.2f}'); assert abs(a / ref - 1) < .10, s.key
        fol = s.mesh(cards, lod, grow, g_); carried = None
        if lod and any(c['br'] is not None for c in cards):         # wood: every branch that still carries something, with all its parents
            carried = set()
            for c in cards:
                b = c['br']
                while b is not None and b not in carried: carried.add(b); b = s.branches[b]['parent']
        s.build_wood(lod, carried)
        if lod and shape:          # bounds of lod0
            A = full.arrays()[0]; B = fol.arrays()[0]; k = [[(A[:, a].min() / min(B[:, a].min(), -1e-6)) if a != 1 else 1., A[:, a].max() / B[:, a].max()] for a in range(3)]
            for w in (fol, s.wood):
                for i, v in enumerate(w.v): w.v[i] = np.stack([np.where(v[:, a] < 0, v[:, a] * k[a][0], v[:, a] * k[a][1]) for a in range(3)], 1)
        m = Mesh(); used = []
        if s.wood.count: m.merge(s.wood, 0); used.append(mats[0])
        m.merge(fol, len(used)); used.append(mats[1]); print(f'  wood {s.wood.tris} foliage {fol.tris} cards {len(cards)}'); return make_object(f'{s.key}__lod{lod}', m, used)

    def anchored(s):
        """Build check: cards that hang on a branch really start on it."""
        from scipy.spatial import cKDTree
        if not s.branches or not any(c['br'] is not None for c in s.cards): return
        P = np.concatenate([b['P'] for b in s.branches]); d, _ = cKDTree(P).query(np.array([c['p'] for c in s.cards if c['br'] is not None])); assert d.max() < .035, f'{s.key}: card {d.max():.3f} m off its branch'


TRUE = {('shrub', 2): 1.15, ('shrub_v3', 1): 1.09, ('shrub_v3', 2): 1.24, ('grassclump', 2): .86, ('eulalia', 2): .88, ('eulalia_v2', 2): 1.02}      # measured in the real renderer at the lod2 switch: cover() counts every touched pixel, which flatters thin blades
def cover(fol, px, cache={}):
    from PIL import Image
    if 'a' not in cache: a = Image.open(tex('leaves_color')).getchannel('A'); cache['a'] = np.asarray(a if a.size[0] == LA.SIZE else a.resize((LA.SIZE, LA.SIZE))).astype(np.float32) / 255
    v, _, uv, _, f, _ = fol.arrays(); return coverage(v, uv, f, cache['a'], LA.SIZE, px)


def tufts(key):
    """Crossed pictures of the clump itself, baked from lod0. Every picture is two quads back to back: a shader that flips back faces then never shows one."""
    if not os.path.exists(TUFT): return []
    f = json.load(open(TUFT))[key]; out = []; n = 2 if key.startswith('shrub') else 3
    for i in range(n):
        a = i * np.pi / n; s = V(np.cos(a), 0, np.sin(a)); d = V(np.sin(a), 0, -np.cos(a))
        for q in (1, -1): out.append(dict(p=V(0, f['y0'], 0) + s * f['x'] * (1 if i % 2 == 0 else -1) + d * .004 * q, along=UP, side=s, w=f['w'], l=f['h'], cell='tuft_' + key, hue=.5, w0=0., w1=.9, bend=0., fold=0., base=0., curl=0., group='tuft', br=None, flip=i % 2 == 1, front=d * q))
    return out


# --- shrubs ----------------------------------------------------------------------------------------------------------------
SHRUBS = {'v1': dict(seed=3, scale=.92, R=.52, H=.80, stems=11, cells=(('azalea_rust', 5), ('azalea_olive', 4), ('azalea_sparse', 3), ('twig', 1)), arch=0.),
          'v2': dict(seed=14, scale=.82, R=.50, H=1.05, stems=11, cells=(('lespedeza', 7), ('twig', 2)), arch=.7, sub=(.36, .92, 6)),
          'v3': dict(seed=25, R=.50, H=.72, stems=10, cells=(('azalea_olive', 4), ('azalea_sparse', 4), ('twig', 4), ('azalea_rust', 1)), arch=.1)}


def shrub(key, lod, mats):
    sp = SHRUBS[key]; s = Plant('shrub_' + key, sp['seed'], (0, sp['H'] * .18, 0)); rng = s.rng; names = [c for c, _ in sp['cells']]; p = np.array([w for _, w in sp['cells']], float); p /= p.sum(); n = sp['stems']
    def spray(b, d, hue, size, br, turn=None):
        low = b[1] / sp['H']
        if b[1] + d[1] / np.linalg.norm(d) * .4 * size < .19 or (low < .34 and rng.uniform() < .55): return          # thin lower third
        c = names[rng.choice(len(names), p=p)]; d = unit(d); d = unit(d + UP * max(0, .24 - d[1])); w, l = D[c]; s.put(b, d, rot(perp(d), d, rng.uniform(-1.3, 1.3) if turn is None else turn), w * size, l * size, c, hue, .25, 1., rng.uniform(-.3, .6) + sp['arch'] * .5, br=br)
    for i in range(n):
        a = i * 2.39996 + rng.uniform(-.3, .3); r = np.sqrt((i + .6) / n); el = lerp(86, 34, r); L = np.hypot(sp['R'] * r, sp['H'] * lerp(1., .62, r)) * rng.uniform(.74, 1.02); hue = rng.uniform(.2, .8); b = V(np.cos(a), 0, np.sin(a)) * .05 * r - V(0, .04, 0)
        P = limb_path(rng, b, np.degrees(a), L * .86, (el + 6, el + 4, el - 40 * sp['arch'] + rng.uniform(-10, 14)), .8, 3); T = tangents(P); N = len(P) - 1; r0 = .0085 * rng.uniform(.8, 1.2); m = s.stem(P, r0, .0025, (4, 3, 0), (.11, .35, 9), collar=.3, foot=.5); k = int(N * .90); t0 = rng.uniform(-1.3, 1.3); z = rng.uniform(.62, .8)
        spray(P[k], T[-1], hue, z, m, t0); spray(P[k], T[-1] + rng.normal(0, .3, 3), hue, z * .74, m, t0 + 1.45)
        for q in np.linspace(*sp.get('sub', (.26, .92, 7))):
            k = int(q * N); az = np.degrees(a) + rng.uniform(-125, 125); l = rng.uniform(.10, .24) * lerp(1.1, .7, q) * rng.uniform(.6, 1.4); Q = limb_path(rng, P[k], az, l, (rng.uniform(15, 50), 45, 55 - 50 * sp['arch']), .8, 2); TQ = tangents(Q); j = s.stem(Q, .0042, .0018, (3, 0, 0), (.13, 9, 9), collar=0, parent=m)
            h2 = hue + rng.uniform(-.15, .15); e = max(0, len(Q) - 3); t0 = rng.uniform(-1.3, 1.3); z = rng.uniform(.55, .78); spray(Q[e], TQ[-1], h2, z, j, t0); spray(Q[e], TQ[-1] + rng.normal(0, .35, 3), h2, z * .72, j, t0 + 1.45)
            spray(Q[int(len(Q) * .5)], rot(TQ[len(Q) // 2], UP, rng.choice([-1, 1]) * rng.uniform(.5, 1.1)) + UP * rng.uniform(0, .5), h2, rng.uniform(.5, .72), j)
            if q > .4: spray(P[k], T[k] + rng.normal(0, .55, 3) + UP * .2, h2, rng.uniform(.5, .7), m)
    k = sp.get('scale', 1.)          # lod2: crossed pictures of the whole bush, stems included, and loose sprays around them; no second material
    for b in s.branches: b['P'] = b['P'] * k
    for c in s.cards: c['p'] = c['p'] * k; c['w'] *= k; c['l'] *= k
    return s.finish(lod, mats, dict(leaf=(1, .46, .17)), dict(leaf=((2, 1),) * 3, tuft=((2, 1),) * 3), tufts(s.key) if lod == 2 else [])


# --- ferns -----------------------------------------------------------------------------------------------------------------
FERNS = {'v1': dict(seed=5, n=34, L=.655, dry=.10, dead=1, young=2), 'v2': dict(seed=18, n=27, L=.62, dry=.32, dead=2, young=1), 'v3': dict(seed=27, n=37, L=.66, dry=.20, dead=2, young=1)}


def fern(key, lod, mats):
    sp = FERNS[key]; s = Plant('fern_' + key, sp['seed'], (0, -.12, 0), .12, .035, .55, .75); rng = s.rng; n = sp['n']
    for i in range(n):
        a = i * 2.39996 + rng.uniform(-.38, .38); r = np.sqrt((i + .5) / n); d = V(np.cos(a), 0, np.sin(a)); el = np.radians(lerp(86, 46, r) + rng.uniform(-9, 9)); f = d * np.cos(el) + UP * np.sin(el); L = sp['L'] * lerp(.82, 1.06, r) * rng.uniform(.74, 1.08); dead = r > .7 and rng.uniform() < sp['dry'] * 2.2
        c = 'fern_dry' if dead else ('fern_a', 'fern_c', 'fern_b')[int(np.searchsorted([.42 - sp['dry'] * .5, .72 - sp['dry'] * .5], rng.uniform()))]
        s.put(d * .025 * r - V(0, .02, 0), f if not dead else d + UP * .30, None or rot(perp(f), f, rng.normal(0, .30)), L * D[c][0] / D[c][1], L, c, rng.uniform(.2, .8), .0, 1., lerp(.70, 1.45, r) * rng.uniform(.75, 1.25) * (1 if not dead else .5), rng.uniform(.10, .34), base=0., curl=rng.uniform(-.7, .7), group='frond', d=d)
    for i in range(sp['dead']):          # last year's fronds, collapsed on the ground
        a = rng.uniform(0, 6.283); d = V(np.cos(a), 0, np.sin(a)); L = sp['L'] * rng.uniform(.8, .95); s.put(d * .02 + UP * .07, d + UP * .10, np.cross(UP, d), L * .36, L, 'fern_dry', rng.uniform(.6, 1), 0, .2, .42, rng.uniform(-.1, .1), base=0., curl=rng.uniform(-.3, .3), group='flat')
    for i in range(sp['young']):
        a = rng.uniform(0, 6.283); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * rng.uniform(.1, .3)); w, l = D['fern_young']; z = rng.uniform(.85, 1.15)
        for k in range(2): s.put(d * .03 - V(0, .02, 0), f, rot(np.cross(f, d), f, k * 1.57 + .5), w * z, l * z, 'fern_young', rng.uniform(.2, .6), 0, .7, .05, base=0., group='young')
    return s.finish(lod, mats, dict(frond=(1, .80, 25 / n), flat=(1, 1, 1), young=(1, 1, 0)), dict(frond=((10, 2), (5, 1), (2, 1)), flat=((5, 2), (3, 1), (2, 1)), young=((1, 1), (1, 1), (1, 1))))


# --- mountain grass --------------------------------------------------------------------------------------------------------------
GRASS = {'v1': dict(seed=2, n=54, L=.74, R=.10, seeds=7, dry=.25), 'v2': dict(seed=11, n=46, L=.58, R=.13, seeds=3, dry=.45), 'v3': dict(seed=23, n=58, L=.66, R=.15, seeds=11, dry=.70)}


def grass(key, lod, mats):
    sp = GRASS[key]; s = Plant('grassclump_' + key, sp['seed'], (0, -.10, 0), .10, .05, .45, .8); rng = s.rng
    for i in range(sp['n']):
        a = rng.uniform(0, 6.283); r = np.sqrt(rng.uniform()); d = V(np.cos(a), 0, np.sin(a)); lean = lerp(.05, .75, r) * rng.uniform(.7, 1.2); c = 'grass_dry' if rng.uniform() < sp['dry'] * .6 else ('grass_a', 'grass_b')[rng.integers(2)]
        f = unit(UP + d * lean); L = sp['L'] * rng.uniform(.66, 1.05) * lerp(1.05, .85, r); s.put(d * sp['R'] * r * .55 + rng.normal(0, .012, 3) * V(1, 0, 1) - V(0, .02, 0), f, perp(f), .16 * rng.uniform(.8, 1.2), L, c, rng.uniform(.15, .85), 0., 1., lerp(.35, 1.5, r) * rng.uniform(.6, 1.2), base=0., group='grass', d=d)
    for i in range(sp['seeds']):
        a = rng.uniform(0, 6.283); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * rng.uniform(.05, .35)); s.put(d * .03 - V(0, .02, 0), f, perp(f), .20, sp['L'] * rng.uniform(1.0, 1.16), 'grass_seed', rng.uniform(.3, .8), 0., 1., rng.uniform(.2, .7), base=0., group='seed', d=d)
    for i in range(46):                                        # single broad blades give the clump a crisp edge
        a = rng.uniform(0, 6.283); r = rng.uniform(.2, 1); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * lerp(.15, .95, r)); s.put(d * sp['R'] * r * .5 - V(0, .02, 0), f, perp(f), .0115 * rng.uniform(.8, 1.3), sp['L'] * rng.uniform(.7, 1.12), 'blade_dry' if rng.uniform() < sp['dry'] else 'blade', rng.uniform(.1, .9), 0., 1., lerp(.7, 1.9, r) * rng.uniform(.7, 1.2), base=0., curl=rng.uniform(-2, 2), group='blade', d=d)
    return s.finish(lod, mats, dict(grass=(1, .68, .24), seed=(1, .7, .34), blade=(1, .40, 0)), dict(grass=((4, 1), (2, 1), (2, 1)), seed=((3, 1), (2, 1), (1, 1)), blade=((5, 1), (3, 1), (2, 1)), tuft=((1, 1),) * 3), tufts(s.key) if lod == 2 else [])


# --- silver grass ------------------------------------------------------------------------------------------------------------------
EULALIA = {'v1': dict(seed=6, plumes=15, H=1.42, blades=62), 'v2': dict(seed=19, plumes=10, H=1.22, blades=52)}


def eulalia(key, lod, mats):
    sp = EULALIA[key]; s = Plant('eulalia_' + key, sp['seed'], (0, -.1, 0), .16, .05, .4, .8); rng = s.rng; H = sp['H']; wind = unit(V(.8, 0, .35)); rods = []
    for i in range(sp['blades']):
        a = rng.uniform(0, 6.283); r = np.sqrt(rng.uniform()); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * lerp(.08, .55, r)); s.put(d * .09 * r - V(0, .02, 0), f, perp(f), .026 * rng.uniform(.75, 1.2), H * rng.uniform(.62, .92), 'blade_dry' if rng.uniform() < .3 else 'blade', rng.uniform(.2, .8), 0., 1., lerp(.9, 2.3, r) * rng.uniform(.75, 1.15), base=0., curl=rng.uniform(-1.5, 1.5), group='blade', d=d)
    for i in range(34):
        a = rng.uniform(0, 6.283); r = np.sqrt(rng.uniform()); d = V(np.cos(a), 0, np.sin(a)); f = unit(UP + d * lerp(.05, .7, r)); s.put(d * .10 * r - V(0, .02, 0), f, perp(f), .22, H * rng.uniform(.45, .72), ('grass_a', 'grass_b', 'grass_dry')[rng.integers(3)], rng.uniform(.2, .8), 0., .8, lerp(.3, 1.3, r), base=0., group='grass', d=d)
    for i in range(sp['plumes']):
        a = rng.uniform(0, 6.283); r = np.sqrt((i + .5) / sp['plumes']); d = V(np.cos(a), 0, np.sin(a)); h = H * rng.uniform(.62, .84) * lerp(1.06, .86, r); P = limb_path(rng, d * .06 * r - V(0, .02, 0), np.degrees(a), h, (lerp(89, 74, r), lerp(88, 74, r), lerp(84, 62, r)), .12, 2); m = s.stem(P, .0036, .0016, (3, 3, 0), (.32, .8, 9), V(.95, .82, .52), collar=0, cap=False); rods.append(P)
        T = tangents(P)[-1]; f = unit(T + wind * .12); hue = rng.uniform(.3, .7); z = rng.uniform(.84, 1.12); c = ('plume_b', 'plume_a', 'plume_c', 'plume_b')[(i + i // 4) % 4]; w, l = D[c]; lee = unit(wind - f * (wind @ f)); t0 = rng.uniform(-.35, .35)
        for t in (t0 - .52, t0 + .55):       # two sheets, both nodding down the wind
            sd = rot(lee, f, t); s.put(P[-1] - T * .012 + sd * FIT.get(c + '_dx', 0.) / FIT[c] * z, f, sd, w * z, l * z, c, hue, .75, 1., .28 * (1 if rot(f, sd, -.3) @ wind > rot(f, sd, .3) @ wind else -1), base=0., group='plume', flip=False)
    extra = []
    if lod == 2:
        n0 = len(s.cards)
        for P in rods: q = P[-1] - P[0]; s.put(P[0], q, perp(q), .011, np.linalg.norm(q), 'blade_dry', .5, 0, .75, 0, base=0., group='rod')
        extra = s.cards[n0:] + tufts(s.key); del s.cards[n0:]
    return s.finish(lod, mats, dict(blade=(1, .82, 0), grass=(1, .74, 0), plume=(1, 1, 1)), dict(blade=((7, 1), (4, 1), (3, 1)), grass=((4, 1), (2, 1), (2, 1)), plume=((4, 1), (2, 1), (2, 1)), rod=((1, 1),) * 3, tuft=((2, 1),) * 3), extra)


# --- maple --------------------------------------------------------------------------------------------------------------------------------
MAPLES = {'v1': dict(seed=8, H=4.6, stems=3, cells=(('maple_a', 6), ('maple_b', 3), ('maple_d', 2)), lean=30), 'v2': dict(seed=34, H=4.0, stems=2, cells=(('maple_b', 4), ('maple_c', 6), ('maple_d', 2)), lean=200)}


def maple(key, lod, mats):
    sp = MAPLES[key]; H = sp['H']; s = Plant('maple_' + key, sp['seed'], (0, H * .42, 0), .34, .030, .6, .75); s.below = .7; rng = s.rng; names = [c for c, _ in sp['cells']]; p = np.array([w for _, w in sp['cells']], float); p /= p.sum(); tint = V(.70, .64, .60)
    def leafy(P, T, hue, k0, size, br):
        N = len(P) - 1
        for q in k0:
            i = int(q * N); f = unit(V(T[i][0], T[i][1] * .45, T[i][2]) + V(0, rng.uniform(-.30, .30), 0)); f = rot(f, UP, rng.uniform(-.75, .75) if q < .97 else rng.uniform(-.2, .2)); z = rng.uniform(.76, 1.12) * size; c = names[rng.choice(len(names), p=p)]; w, l = D[c]
            s.put(P[i], f, rot(perp(f), f, np.clip(rng.normal(0, .42), -.75, .75)), w * z, l * z, c, hue + rng.uniform(-.15, .15), .35, 1., rng.uniform(.15, 1.0), rng.uniform(.05, .35), base=.03, br=br)
        if rng.uniform() < .36:            # a tired twig hanging from the end
            h = unit(V(T[-1][0], 0, T[-1][2]) * np.cos(np.radians(70)) - UP * np.sin(np.radians(rng.uniform(58, 80)))); c = names[rng.choice(len(names), p=p)]; w, l = D[c]; z = size * rng.uniform(.55, .75); s.put(P[-1], h, rot(perp(h), h, rng.uniform(-1.5, 1.5)), w * z, l * z, c, hue, .45, 1., rng.uniform(-.3, .3), .1, base=0., br=br)
    def grow(p0, az, el, L, r, depth, hue, parent):
        lv = 3 - depth; P = limb_path(rng, p0, az, L, (el, lerp(el, 46, .35), lerp(el, 26, .65)) if depth < 3 else (el, el - 4, el - 8), (.55, .8, .9, 1.)[lv], None); T = tangents(P); N = len(P) - 1; r1 = r * (.42 if depth else .30); foot = 0.
        b = s.stem(P, r, r1, ((8, 5, 3), (6, 4, 3), (4, 3, 3), (3, 3, 3))[lv], ((.22, .45, 9), (.26, .5, 9), (.32, 9, 99), (.46, 9, 99))[lv], lerp(tint, V(.60, .44, .40), lv / 3), .45 if parent is not None else 0., parent, foot, twig=depth == 0, roots=np.radians(az + 60 + np.arange(3) * 120 + rng.uniform(-25, 25, 3)) if parent is None else ())
        if depth == 0: leafy(P, T, hue, (.45, .72, .99), rng.uniform(.62, .82), b); return
        ks = {3: (.40, .56, .72, .86, 1.), 2: (.34, .52, .70, .86, 1.), 1: (.36, .58, .80, 1.)}[depth]; sd = rng.choice([-1, 1])
        for j, q in enumerate(ks):
            i = int(q * N); a2 = np.degrees(np.arctan2(T[i][2], T[i][0])); sd = -sd; turn = 0 if q == 1. else sd * rng.uniform(38, 66); rr = lerp(r, r1, q) * (.62 if q < 1 else .9)
            grow(P[i], a2 + turn if depth < 3 or q == 1. else a2 + j * 137.5, rng.uniform(26, 46) if depth > 1 else rng.uniform(4, 30), L * lerp(.62, .42, q) * rng.uniform(.8, 1.15) * (1.12 if depth == 3 else 1), max(rr, .003), depth - 1, hue + rng.uniform(-.12, .12), b)
    n = sp['stems']
    for i in range(n):
        a = sp['lean'] + i * 360 / n + rng.uniform(-30, 30); d = V(np.cos(np.radians(a)), 0, np.sin(np.radians(a))); grow(d * .06 - V(0, .10, 0), a, rng.uniform(74, 83), H * (.62, .50, .44)[i] * rng.uniform(.95, 1.05), (.042, .034, .028)[i], 3 if i == 0 else 2, rng.uniform(.35, .65), None)
    return s.finish(lod, mats, dict(leaf=(1, .35, .18)), dict(leaf=((2, 2), (2, 1), (2, 1))))


KINDS = {'shrub': (shrub, SHRUBS), 'fern': (fern, FERNS), 'grassclump': (grass, GRASS), 'eulalia': (eulalia, EULALIA), 'maple': (maple, MAPLES)}


def materials(): return material('RB_bark_maple', 'maple_bark'), {k: material('RB_foliage_' + k, 'leaves', .9, alpha=.45, specular=.3) for k in KINDS}


def main(args):
    """No arguments: full shrubs.glb. Kinds, keys (fern_v2) and lodN: a test GLB with these in the work folder."""
    rb.reset(); bark, fol = materials(); obs = []; lods = [int(a[3:]) for a in args if a.startswith('lod')] or [0, 1, 2]; test = [a for a in args if a.split('_')[0] in KINDS]
    for k, (fn, spec) in KINDS.items():
        for v in spec:
            if test and k not in test and f'{k}_{v}' not in test: continue
            for l in lods: obs.append(fn(v, l, [bark, fol[k]]))
    rb.export_glb(f'{WORK}/test_shrubs.glb' if test else f'{OUTDIR}/shrubs.glb', obs)


if __name__ == '__main__': main(sys.argv[1:])

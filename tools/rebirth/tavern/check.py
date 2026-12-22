"""Clash check inside the set: does any loose thing (jar, basket, tool, washing …) stick into the houses, walls, terraces or another loose thing?
Things are told apart by Obj.tag; whatever is tagged with the name of its own object is fixed structure and only plays the part of the obstacle."""
from kit import *

# contacts that are meant: (thing, obstacle) → depth in metres that is still right
MEANT = {('sheaves', 'laundry'): .03, ('jige', 'house'): .02, ('basket', 'house'): .02, ('peppers', '*'): .02, ('kitchen broom', 'annex'): .02, ('broom', 'house'): .02, ('stack', 'house'): .03, ('drying food', 'annex'): .05, ('laundry', 'annex'): .03}                       # ropes slung round a beam or post


def clashes(objs, tol=.012, reach=.30):
    """[(depth, thing, obstacle, three.js point)], deepest first. A point counts as inside when the nearest face of the obstacle looks away from it."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    solid = {}; loose = {}
    for o in objs:
        for p in o.parts:
            if not p['occ']: continue
            solid.setdefault(p['tag'], []).append(p)
            if p['tag'] != o.name: loose.setdefault(p['tag'], []).append(p)
    trees = {}
    for t, ps in solid.items():
        V = np.concatenate([p['V'] for p in ps]); k = np.cumsum([0] + [len(p['V']) for p in ps]); F = np.concatenate([p['T'] + a for p, a in zip(ps, k)]); trees[t] = (BVHTree.FromPolygons(V.tolist(), F.tolist()), V.min(0) - .01, V.max(0) + .01)
    out = []
    for t, ps in loose.items():
        P = np.concatenate([np.concatenate([p['V'], p['V'][p['T']].mean(1)]) for p in ps]); P = np.unique(np.round(P, 4), axis=0)
        for u, (tree, lo, hi) in trees.items():
            if u == t: continue
            Q = P[((P > lo) & (P < hi)).all(1)]; worst = (0, None); lim = max(tol, MEANT.get((t, u), 0), MEANT.get((t, '*'), 0))
            for q in Q:
                c, n, i, d = tree.find_nearest(Vector(q), reach)
                if c is not None and d > max(lim, worst[0]) and (q - np.array(c)) @ np.array(n) < -.55 * d:
                    # a second opinion from two rays, so that a point merely behind an open sheet is not counted
                    hits = [tree.ray_cast(Vector(q), Vector(v), reach * 2) for v in ((.31, .22, .92), (-.55, .62, .56), (.48, -.71, .51))]; inside = sum(h[0] is not None and Vector(v).dot(h[1]) > 0 for h, v in zip(hits, ((.31, .22, .92), (-.55, .62, .56), (.48, -.71, .51))))
                    if inside >= 2: worst = (d, q)
            if worst[1] is not None: x, y, z = worst[1]; out.append((round(worst[0], 3), t, u, (round(x, 2), round(z, 2), round(-y, 2))))
    return sorted(out, reverse=True)

"""Quadric simplification of a draped cloth grid to a subset of its own points: triangle edges settle on the crests and hollows of the
folds, and every remaining point keeps its exact place on the cloth, so the texture does not slide. Grid points are (row, column);
closed grids wrap round in the columns."""
import heapq
import numpy as np


def simplify(G, target, closed, hem=6., slim=.004):
    """G (rows, columns, 3); target triangles. returns rows, columns (nc on the far side of the seam), triangles into them"""
    nr, nc = G.shape[:2]; P = [tuple(p) for p in G.reshape(-1, 3).tolist()]; n = nr * nc; m = nc if closed else nc - 1; r, c = np.mgrid[0:nr - 1, 0:m]; a = r * nc + c; b = r * nc + (c + 1) % nc; d1 = np.linalg.norm(G.reshape(-1, 3)[a] - G.reshape(-1, 3)[b + nc], axis=-1) <= np.linalg.norm(G.reshape(-1, 3)[b] - G.reshape(-1, 3)[a + nc], axis=-1); T = []
    for p, q, k in zip(a.ravel().tolist(), b.ravel().tolist(), d1.ravel().tolist()): T += [(p, q, q + nc), (p, q + nc, p + nc)] if k else [(p, q, p + nc), (q, q + nc, p + nc)]
    X = G.reshape(-1, 3); t = np.array(T); nn = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]); ar = np.linalg.norm(nn, axis=1); nn /= ar[:, None] + 1e-15; pl = np.c_[nn, -(nn * X[t[:, 0]]).sum(1)]; i, j = np.triu_indices(4); K = pl[:, i] * pl[:, j] * ar[:, None]; Q = np.zeros((n, 10))
    for k in range(3): np.add.at(Q, t[:, k], K)
    # open edges are held by planes standing on them
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); f = np.tile(np.arange(len(t)), 3); u, inv, cnt = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); o = cnt[inv.ravel()] == 1; e, f = e[o], f[o]; d = X[e[:, 1]] - X[e[:, 0]]; l = np.linalg.norm(d, axis=1); w = np.cross(d, nn[f]); w /= np.linalg.norm(w, axis=1, keepdims=True); pl = np.c_[w, -(w * X[e[:, 0]]).sum(1)]; Kb = pl[:, i] * pl[:, j] * (l * l * hem)[:, None]
    for k in range(2): np.add.at(Q, e[:, k], Kb)
    rim = np.zeros(n, bool); rim[e.ravel()] = True; rim = rim.tolist(); corner = set() if closed else {0, nc - 1, (nr - 1) * nc, nr * nc - 1}
    Q = [tuple(q) for q in Q.tolist()]; F = [list(x) for x in T]; alive = [True] * len(F); at = [set() for _ in range(n)]
    for k, x in enumerate(F):
        for v in x: at[v].add(k)
    mean = float((X[t].max(1) - X[t].min(1)).mean()) ** 2 or 1.
    RC = [(k // nc, k % nc) for k in range(n)]

    def cost(v, w):
        x, y, z = P[w]; a = Q[v]; b = Q[w]; q = [p + r for p, r in zip(a, b)]; g = q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]; p = P[v]; dd = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2; return max(g, 0.) + slim * dd * dd

    def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])

    def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

    def ok(v, w):
        """collapse v onto w: keeps the sheet a sheet, turns no triangle over in space or on the cloth"""
        nv = {x for k in at[v] for x in F[k]}; nw = {x for k in at[w] for x in F[k]}; both = nv & nw - {v, w}; sh = [k for k in at[v] if w in F[k]]
        if len(both) != len(sh) or v in corner: return False
        if closed and RC[v][1] == 0 and RC[w][1] != 0: return False                      # the seam of the texture stays a line of edges
        if rim[v] and not (rim[w] and len(sh) == 1): return False
        if not rim[v] and rim[w] and len(sh) != 2: return False
        cw = RC[w]
        for k in at[v]:
            if w in F[k]: continue
            x = F[k]; i = x.index(v); a, b = x[(i + 1) % 3], x[(i + 2) % 3]; n0 = cross(sub(P[a], P[v]), sub(P[b], P[v])); n1 = cross(sub(P[a], P[w]), sub(P[b], P[w])); l0 = (n0[0] ** 2 + n0[1] ** 2 + n0[2] ** 2) ** .5; l1 = (n1[0] ** 2 + n1[1] ** 2 + n1[2] ** 2) ** .5; E = max(sum(z * z for z in sub(P[a], P[w])), sum(z * z for z in sub(P[b], P[w])), sum(z * z for z in sub(P[a], P[b])))
            if l1 < .045 * E or (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]) < .25 * l0 * l1: return False
            q = [RC[a], RC[b]]; h = [z[1] - cw[1] for z in q]
            if closed: h = [(z + nc // 2) % nc - nc // 2 for z in h]
            s = (q[0][0] - cw[0]) * h[1] - (q[1][0] - cw[0]) * h[0]
            if s * sign <= 0: return False
        return True
    x = F[0]; p0, p1, p2 = (RC[z] for z in x); sign = -1 if (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]) < 0 else 1
    stamp = [0] * n; heap = []

    def push(v):
        for w in {x for k in at[v] for x in F[k]} - {v}: heapq.heappush(heap, (cost(v, w), stamp[v], stamp[w], v, w)); heapq.heappush(heap, (cost(w, v), stamp[w], stamp[v], w, v))
    for v in range(n):
        for w in {x for k in at[v] for x in F[k]} - {v}: heap.append((cost(v, w), 0, 0, v, w))
    heapq.heapify(heap); count = len(F)
    while count > target and heap:
        g, sv, sw, v, w = heapq.heappop(heap)
        if stamp[v] != sv or stamp[w] != sw or not at[v] or not at[w] or not ok(v, w): continue
        for k in list(at[v]):
            if w in F[k]:
                for z in F[k]: at[z].discard(k)
                alive[k] = False; count -= 1
            else: F[k][F[k].index(v)] = w; at[w].add(k)
        at[v] = set(); Q[w] = tuple(p + r for p, r in zip(Q[v], Q[w])); stamp[v] = -1; stamp[w] += 1; push(w)
    T = np.array([x for x, l in zip(F, alive) if l]); R, C = T // nc, T % nc
    if closed: C = np.where((np.ptp(C, axis=1) > nc / 2)[:, None] & (C < nc / 2), C + nc, C)
    key, inv = np.unique(R * 10000 + C, return_inverse=True); return key // 10000, key % 10000, inv.reshape(-1, 3)

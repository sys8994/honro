"""Smooth the folded U-shaped band on Seolo's nape (2026-12-16).

The donor head's lower boundary loop behind the ears ran as a strip of
narrow triangles folded 35-100 degrees against their neighbours, which read
as a cut line across the back of the neck at every light angle. This welds
the UV-split copies, relaxes only that band (Taubin, volume-preserving) and
re-derives its normals. Face, hair, rig, UVs, weights and every other
primitive are left byte-identical.

python3 -I tools/character-pipeline/seolo-nape-seam.py IN.glb OUT.glb
"""
import sys, json, struct, hashlib
from collections import defaultdict
import numpy as np
from scipy.spatial import cKDTree

S = 1.1570430994033813
T = np.array([.00001683831214904785, .6209568623911419, .23867818529878132])
REGION = dict(x=.062, y=(1.492, 1.612), z=-.006)   # metres, shipping bind space
SHARP = 18.0
HAIR_CLEAR = .006


def load(path):
    src = open(path, 'rb').read()
    n = struct.unpack_from('<I', src, 12)[0]
    g = json.loads(src[20:20 + n])
    b = bytearray(src[28 + n:])
    return g, b


def view(g, b, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]
    assert a['componentType'] in (5126, 5125, 5123) and not a.get('sparse')
    dt = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
    c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    item = np.dtype(dt).itemsize
    return np.ndarray((a['count'], c), dt, buffer=b, offset=v.get('byteOffset', 0) + a.get('byteOffset', 0),
                      strides=(v.get('byteStride', item * c), item))


def topology(P, I):
    key = np.round(P / 2e-6).astype(np.int64)
    _, weld = np.unique(key, axis=0, return_inverse=True)
    weld = weld.ravel()
    W = weld[I]
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    area = np.linalg.norm(fn, axis=1) / 2
    fn = fn / np.maximum(1e-14, 2 * area)[:, None]
    edges = defaultdict(list)
    for f, (a, b_, c) in enumerate(W):
        for u, v in ((a, b_), (b_, c), (c, a)):
            edges[(min(u, v), max(u, v))].append(f)
    return weld, W, fn, area, edges


def inside(p):
    return (abs(p[..., 0]) < REGION['x']) & (p[..., 1] > REGION['y'][0]) & (p[..., 1] < REGION['y'][1]) & (p[..., 2] < REGION['z'])


def sharp_edges(P, weld, fn, edges):
    pos = np.zeros((weld.max() + 1, 3)); pos[weld] = P
    out = []
    for (u, v), fs in edges.items():
        if len(fs) != 2:
            continue
        d = np.degrees(np.arccos(np.clip(fn[fs[0]] @ fn[fs[1]], -1, 1)))
        if d > SHARP and inside((pos[u] + pos[v]) / 2):
            out.append((u, v, d))
    return out, pos


def main(src, dst):
    g, b = load(src)
    prim = g['meshes'][2]['primitives'][3]
    assert g['materials'][prim['material']]['name'] == 'Seolo donor skin | R6'
    Pr = view(g, b, prim['attributes']['POSITION']); Nr = view(g, b, prim['attributes']['NORMAL'])
    I = view(g, b, prim['indices']).astype(np.int64).reshape(-1, 3)
    P = Pr.astype(float) * S + T
    P0 = P.copy()
    weld, W, fn, area, edges = topology(P, I)
    fn0, area0 = fn.copy(), area.copy()
    sharp, pos = sharp_edges(P, weld, fn, edges)
    before = [d for *_, d in sharp]
    # Behind the right ear the loop is split: two free edges lie side by
    # side. Zip each free vertex to the nearest free vertex across the slit.
    zipped = 0
    for _ in range(6):
        nb = defaultdict(set); free = set()
        for (u, v), fs in edges.items():
            nb[u].add(v); nb[v].add(u)
            if len(fs) == 1:
                free |= {u, v}
        free = np.array(sorted(k for k in free if inside(pos[k])))
        if len(free) < 2:
            break
        tree = cKDTree(pos[free]); moved_any = False; used = set(); start = pos.copy()
        for i, k in enumerate(free):
            if k in used:
                continue
            d, j = tree.query(pos[k], k=min(6, len(free)))
            for dd, jj in zip(np.atleast_1d(d)[1:], np.atleast_1d(j)[1:]):
                o = free[jj]
                if o in used or o in nb[k] or dd > .004:
                    continue
                mid = (pos[k] + pos[o]) / 2; pos[k] = mid; pos[o] = mid
                used |= {k, o}; zipped += 1; moved_any = True
                break
        if not moved_any:
            break
        P = P + (pos - start)[weld]
        weld, W, fn, area, edges = topology(P, I)
        pos = np.zeros((weld.max() + 1, 3)); pos[weld] = P
    sharp, pos = sharp_edges(P, weld, fn, edges)
    nbr = defaultdict(set); open_ = set()
    for (u, v), fs in edges.items():
        nbr[u].add(v); nbr[v].add(u)
        if len(fs) == 1:
            open_ |= {u, v}
    band = {u for u, v, _ in sharp} | {v for u, v, _ in sharp}
    # The ridge follows the head's UV seam loop (split copies of one point).
    split = np.bincount(weld) > 1
    band |= {k for k in np.where(split)[0] if inside(pos[k])}
    for _ in range(3):
        band |= {w for u in list(band) for w in nbr[u]}
    # Skin under the nape hair stays put, or the hair tips would float.
    hp = g['meshes'][2]['primitives'][1]
    hair = view(g, b, hp['attributes']['POSITION']).astype(float) * S + T
    near = cKDTree(hair).query(pos, distance_upper_bound=HAIR_CLEAR)[0] < HAIR_CLEAR
    band = np.array(sorted(k for k in band if inside(pos[k]) and not near[k]))
    ring = [np.array(sorted(nbr[k])) for k in band]
    x = pos.copy()
    # Membrane relaxation inside the band (its outer ring and the skin under
    # the hair are held), then Taubin passes so the band keeps its volume.
    for lam in [.6] * 80 + [.5, -.53] * 20:
        lap = np.array([x[r].mean(0) - x[k] for k, r in zip(band, ring)])
        x[band] += lam * lap
    moved = np.linalg.norm(x[weld] - P0, axis=1)
    P2 = P + (x - pos)[weld]
    _, _, fn2, area2, edges2 = topology(P2, I)
    sharp2, _ = sharp_edges(P2, weld, fn2, edges2)
    # area-weighted normals on welded vertices for the band and its ring
    touched = set(band.tolist()) | {w for k in band for w in nbr[k]}
    acc = np.zeros_like(x)
    for k in range(3):
        np.add.at(acc, W[:, k], fn2 * area2[:, None])
    acc /= np.maximum(1e-14, np.linalg.norm(acc, axis=1))[:, None]
    mask = np.isin(weld, list(touched))
    N2 = Nr.astype(float).copy(); N2[mask] = acc[weld[mask]]
    # Write back only what moved (a float round trip would touch every vertex).
    mv = np.linalg.norm(P2 - P0, axis=1) > 1e-9
    Pr[mv] = ((P2[mv] - T) / S).astype(np.float32)
    Nr[mask] = N2[mask].astype(np.float32)
    acc_ = g['accessors'][prim['attributes']['POSITION']]
    acc_['min'] = Pr.min(0).astype(float).tolist(); acc_['max'] = Pr.max(0).astype(float).tolist()
    # flipped triangles?
    flips = int(((np.einsum('ij,ij->i', fn0, fn2)) < 0)[(area0 > 1e-12) & (area2 > 1e-12)].sum())
    js = json.dumps(g, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + bytes(b)
    open(dst, 'wb').write(out)
    report = dict(source=hashlib.sha256(open(src, 'rb').read()).hexdigest(), sha256=hashlib.sha256(out).hexdigest(),
                  bandVertices=int(len(band)), normalsRewritten=int(mask.sum()),
                  sharpEdgesBefore=len(before), zippedPairs=int(zipped), maxFoldBeforeDeg=round(max(before), 1),
                  sharpEdgesAfter=len(sharp2), maxFoldAfterDeg=round(max([d for *_, d in sharp2], default=0), 1),
                  maxMoveMm=round(1000 * float(moved.max()), 2), meanMoveMm=round(1000 * float(moved.mean()), 2), flippedTriangles=flips)
    print(json.dumps(report))
    return report


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])

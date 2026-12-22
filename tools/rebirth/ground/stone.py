"""Distance grid -> game stone: photo relief, moss and soil in the grid, lod0, charts, exact texel bake for three.js, LOD chain."""
from grid import *
import photo, packer, time
import bpy, bmesh
import rb_common as rb
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def seal(f, h, width=1.6, depth=.05):
    """fill hollows without a real opening, and slits (up to 2 x width cells) below `depth` m: hidden inner walls would break through the decimated surface"""
    solid = np.pad(f < 0, 6, mode='edge'); D = ndi.distance_transform_edt(~solid) <= width; inn = ndi.distance_transform_edt(D); closed = (inn > width) | solid; L, n = ndi.label(~closed); out = set()
    for a in range(3):
        for k in (0, -1): out |= set(np.unique(np.take(L, k, a)).tolist())
    hollow = ~np.isin(L, list(out | {0})); closed |= hollow; deep = ndi.distance_transform_edt(closed) * h > depth; fill = (deep & ~solid)[6:-6, 6:-6, 6:-6]; f = f.copy(); f[fill] = -.6 * h; L, n = ndi.label(f > 0); k = np.bincount(L.ravel()); k[0] = 0; f[(L > 0) & (L != k.argmax())] = -.6 * h; return f


def redistance(f, h):
    """block borders and cuts leave jumps in the field; hold it within one cell of the true distance"""
    s = f < 0; d = (ndi.distance_transform_edt(~s) - ndi.distance_transform_edt(s) - np.where(s, -.5, .5)) * h; return np.clip(f, d - h, d + h).astype(np.float32)


def manifold(f, h):
    """cells that touch only along an edge get a bridge, otherwise the surface has edges with four faces and tears open when it is decimated"""
    f = f.copy()
    for _ in range(20):
        n = 0
        for x, y in ((0, 1), (0, 2), (1, 2)):
            s = f < 0; at = lambda i, j: tuple(slice(i, None if i else -1) if k == x else slice(j, None if j else -1) if k == y else slice(None) for k in range(3)); a, b, c, d = s[at(0, 0)], s[at(1, 0)], s[at(0, 1)], s[at(1, 1)]; p, q = a & d & ~b & ~c, b & c & ~a & ~d; n += int(p.sum() + q.sum()); f[at(1, 0)][p] = -.08 * h; f[at(0, 0)][q] = -.08 * h
        if not n: break
    return f


class Stone:
    """grid, surface and material fields of one finished mass"""
    def __init__(s, key, g, f, **o): s.key, s.g, s.f, s.o = key, g, f, o; s.soil = s.score = None

    def relief(s, layers, fade=(-.12, -.04)):
        """push the photo height maps into the surface. layers: (name, seed, scale, amplitude m)"""
        g = s.g; i, P = g.band(s.f, .075); N = g.normals(g.grad(s.f, .03 / g.h), P); W = photo.weights(N); d = np.zeros(len(P), np.float32); ax = s.o.get('axes', photo.AX)
        for name, seed, sc, amp in layers: h, _ = photo.project(photo.load(name, 1.2 / g.h), P, W, seed, sc, ax, photo.CH['height']); d += amp * (h[:, 0] - .5)
        v = s.f.ravel(); v[i] -= d * smooth(P[:, 2], *fade); s.f = v.reshape(s.f.shape); s.disp = layers; return s

    def fields(s):
        """macro normal, convexity at two scales"""
        g = s.g; k = s.o.get('fine', 1.) / g.h; s.Gm = g.grad(s.f, .035 * k); s.c2 = ndi.gaussian_filter(s.f, .020 * k) - s.f; s.c6 = ndi.gaussian_filter(s.f, .060 * k) - s.f; return s

    def moss(s, level, side, seed, thick=1., t=.0):
        """cushions where it is flat, hollow or on the damp side; never on overhangs. score 0 = edge of the cushions"""
        from scipy.spatial import cKDTree
        g = s.g; s.fields(); i, P = g.band(s.f, .05); N = g.normals(s.Gm, P); r = np.random.default_rng(seed); u = np.array([math.cos(math.radians(side)), math.sin(math.radians(side)), 0]); hol = np.clip(-g.sample(s.c6, P) / .012, -1, 1.4)
        nA, nB, nC = (g.sample(g.fbm(q, seed + k, 3, .55), P) for k, q in enumerate((.42, .13, .045)))
        sc = 1.05 * N[:, 2] + .42 * (N @ u) + .30 * hol + .34 * nA + .16 * nB + .07 * nC + .22 * np.exp(-np.clip(P[:, 2], 0, None) / .10) - (1.62 - level); sc = sc - 2.2 * (1 - smooth(N[:, 2], -.12, .20)); s.score = g.full(-3.); s.score.ravel()[i] = sc
        S = P[r.choice(len(P), max(40, int(len(P) * g.h ** 3 / .10 / .0022)))]; R = r.uniform(.022, .050, len(S)); d, k = cKDTree(S).query(P, 2, workers=2); lump = np.sqrt(np.clip(1 - (d / R[k]) ** 2, 0, 1)).max(1); core = smooth(sc, .0, .16)
        th = core * (.0055 + .0125 * smooth(sc, .1, .9) + .0085 * lump) * thick; s.f.ravel()[i] -= th.astype(np.float32); s.th = g.full(0.); s.th.ravel()[i] = th; return s

    def collar(s, seed, height=.052, cover=.62, width=.17, thin=0.):
        """low bank of soil and litter around part of the foot; its outer edge dives below y -.04"""
        g = s.g; k0 = int(round((-.01 - g.lo[2]) / g.h)); inside = s.f[:, :, k0] < 0; q = int(thin / g.h); inside = ndi.binary_opening(inside, np.hypot(*np.mgrid[-q:q + 1, -q:q + 1]) <= q) if q else inside; dist = ndi.distance_transform_edt(~inside).astype(np.float32) * g.h; az = np.arctan2(g.Y[..., 0], g.X[..., 0]); r = np.random.default_rng(seed); n = Noise(seed); c = np.stack([np.cos(az) * 1.15 + 5, np.sin(az) * 1.15 + 5, 0 * az], -1); v = n.fbm(c, 1.7, 3); t = np.quantile(v[::4, ::4], 1 - cover); m = smooth(v, t - .06, t + .16) * 1.0
        fine = g.noise(.09, seed + 3)[:, :, k0] * .006 + g.noise(.03, seed + 4)[:, :, k0] * .0035; w = width * (.75 + .5 * n.fbm(c, 3.1, 2)); h = height * (m * 1.25 - .32) + fine * m - (height + .05) * (dist / w) ** 1.25; h = np.where((h < -.36) | (dist > w * 1.3), -9, h)
        fs = (g.Z - h[..., None]) * .82; s.soil = np.clip((s.f - fs) / .02, -1, 1).astype(np.float32); s.f = smin(s.f, fs, .016); return s

    def finish(s, lo=.35):
        """close the bookkeeping: gradients for projection and shading, occlusion volumes"""
        g = s.g; s.f = redistance(seal(s.f, g.h, *s.o.get('slit', (1.6, .05))), g.h); s.fields(); s.G = g.grad(s.f, .55); s.Gw = g.grad(s.f, .016 * s.o.get('fine', 1.) / g.h); s.occ = []
        for sg in (.022, .07, .20):
            m = max(1, int(sg / 2.2 / g.h)); o = (s.f < 0) | ((g.Z < 0) & s.o.get('ground', True)); q = o[: o.shape[0] // m * m, : o.shape[1] // m * m, : o.shape[2] // m * m].astype(np.float32); q = q.reshape(q.shape[0] // m, m, q.shape[1] // m, m, q.shape[2] // m, m).mean((1, 3, 5)); v = Grid.__new__(Grid); v.lo = g.lo + g.h * (m - 1) / 2; v.h = g.h * m; s.occ.append((v, ndi.gaussian_filter(q, sg / v.h, mode='nearest'), sg))
        return s

    def ao(s, P, N):
        out = np.ones(len(P), np.float32)
        for (v, q, sg), k in zip(s.occ, (.55, .75, .85)): out *= 1 - k * smooth(v.sample(q, P + N * sg * 1.05), .17, .85)
        return out


# ------------------------------------------------------------------ meshes
def mesh(name, V, Q, mat=None):
    me = bpy.data.meshes.new(name); n = Q.shape[1]; me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); me.loops.add(Q.size); me.loops.foreach_set('vertex_index', Q.astype(np.int32).ravel()); me.polygons.add(len(Q)); me.polygons.foreach_set('loop_start', np.arange(0, Q.size, n, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', [True] * len(Q)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o


def arr(o):
    me = o.data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); F = np.empty(len(me.polygons) * 3, np.int32); me.polygons.foreach_get('vertices', F); uv = np.zeros(len(me.loops) * 2, np.float32)
    if me.uv_layers: me.uv_layers.active.data.foreach_get('uv', uv)
    return V.reshape(-1, 3), F.reshape(-1, 3), uv.reshape(-1, 3, 2)


def clean(o, cuts=(), floor=None, crumbs=.02):
    """weld, drop loose bits, cut edge loops at heights `cuts`, open the bottom at `floor`, triangulate"""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    for z in cuts: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), dist=.004)
    if floor is not None: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, floor), plane_no=(0, 0, 1), clear_inner=True, dist=.004)
    bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=2e-4); bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.ensure_lookup_table(); seen = set(); parts = []
    for v in bm.verts:
        if v in seen: continue
        st = [v]; seen.add(v); p = []
        while st:
            q = st.pop(); p.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in seen: seen.add(w); st.append(w)
        parts.append(p)
    knot = [e for e in bm.edges if len(e.link_faces) > 2]
    if knot: bmesh.ops.split_edges(bm, edges=knot)
    m = max(map(len, parts)); [bmesh.ops.delete(bm, geom=p, context='VERTS') for p in parts if len(p) < m * crumbs]; bm.to_mesh(o.data); bm.free(); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.update(); return o


def decimate(o, tris, name=None):
    n = len(o.data.polygons); q = o.copy(); q.data = o.data.copy(); bpy.context.scene.collection.objects.link(q)
    if n > tris:
        m = q.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_collapse_triangulate = True; me = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); q.modifiers.clear(); old = q.data; q.data = me; bpy.data.meshes.remove(old)
    q.name = q.data.name = name or o.name; q.data.polygons.foreach_set('use_smooth', [True] * len(q.data.polygons)); return q


def orient(o, g, f, h=.02, floor=None):
    """every face looks out of the stone; loose vertices go"""
    V, F, _ = arr(o); T = V[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); c = T.mean(1); a, b = g.sample(f, c + n * h), g.sample(f, c - n * h); turn = np.flatnonzero(a < b - .15 * h); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    for i in turn: bm.faces[i].normal_flip()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    if floor is not None:                        # pin holes left by removed slivers
        e = [e for e in bm.edges if e.is_boundary and min(q.co.z for q in e.verts) > floor + .01]; r = bmesh.ops.holes_fill(bm, edges=e, sides=8)['faces'] if e else []; bmesh.ops.triangulate(bm, faces=r)
    bm.to_mesh(o.data); bm.free(); o.data.validate(); o.data.update(); return len(turn)


def set_normals(o, N): o.data.normals_split_custom_set_from_vertices([tuple(map(float, n)) for n in N])


def lod0(st, tris, cut=-.06, floor=-.35):
    """decimate the surface; faces below the cut get little of the budget"""
    V, Q = surface_nets(st.g, manifold(ndi.gaussian_filter(st.f, .7), st.g.h)); hi = mesh(st.key + '_hi', V, Q); clean(hi, crumbs=st.o.get('crumbs', .05)); orient(hi, st.g, st.f); o = decimate(hi, int(tris * .97), st.key + '__lod0'); clean(o, (cut,) if cut is not None else (), floor, st.o.get('crumbs', .02))
    if len(o.data.polygons) > tris: q = decimate(o, tris - 40, o.name); bpy.data.objects.remove(o); o = q; o.name = o.data.name = st.key + '__lod0'
    orient(o, st.g, st.f); orient(o, st.g, st.f, floor=floor); bpy.data.objects.remove(hi); return o


# ------------------------------------------------------------------ charts
def charts(o, k, buried=-.055, seed=0, flat=.55, rounds=9):
    """cluster the faces into k compact charts of similar direction, so that seams run along the creases; label per face"""
    import heapq
    V, F, _ = arr(o); T = V[F]; cr = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); A = np.linalg.norm(cr, axis=1) + 1e-12; n = cr / A[:, None]; c = T.mean(1); under = T[:, :, 2].max(1) < buried + .004; ed = {}
    for i, f in enumerate(F):
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): ed.setdefault((min(a, b), max(a, b)), []).append(i)
    adj = [[] for _ in F]
    for fs in ed.values():
        if len(fs) == 2 and under[fs[0]] == under[fs[1]]: adj[fs[0]].append(fs[1]); adj[fs[1]].append(fs[0])
    lab = np.full(len(F), -1); size = math.sqrt(A.sum() / k)
    for part, kk in ((np.flatnonzero(~under), k), (np.flatnonzero(under), 3 if under.any() else 0)):
        if not kk or not len(part): continue
        seeds = [part[np.argmax(n[part] @ np.array([0, 0, 1.]))]]
        while len(seeds) < kk:                    # farthest point in position + direction
            d = np.min([np.linalg.norm(c[part] - c[s], axis=1) / size + 1.2 * (1 - n[part] @ n[s]) for s in seeds], 0); seeds.append(part[d.argmax()])
        base = lab.max() + 1
        for it in range(rounds):
            pn = [n[s] for s in seeds] if it == 0 else pn; pc = [c[s] for s in seeds] if it == 0 else pc; L = np.full(len(F), -1); h = []
            for j, s in enumerate(seeds): heapq.heappush(h, (0., int(s), j))
            while h:
                _, i, j = heapq.heappop(h)
                if L[i] >= 0: continue
                L[i] = j
                for q in adj[i]:
                    if L[q] < 0: heapq.heappush(h, ((1 - n[q] @ pn[j]) * 1.0 + flat * (np.linalg.norm(c[q] - pc[j]) / size) ** 2, q, j))
            for i in part:                        # crumbs without a neighbour
                if L[i] < 0: L[i] = int(np.argmin([np.linalg.norm(c[i] - q) for q in pc]))
            pn, pc, seeds = [], [], []
            for j in range(kk):
                m = np.flatnonzero(L == j)
                if not len(m): m = part[:1]
                q = (n[m] * A[m, None]).sum(0); q /= np.linalg.norm(q) + 1e-9; z = (c[m] * A[m, None]).sum(0) / A[m].sum(); pn.append(q); pc.append(z); seeds.append(m[np.argmin((1 - n[m] @ q) + (np.linalg.norm(c[m] - z, axis=1) / size) ** 2)])
        lab[part] = L[part] + base
    for _ in range(6):                            # smooth ragged borders
        new = lab.copy()
        for i, a in enumerate(adj):
            q = [lab[j] for j in a]
            if len(q) == 3 and q.count(lab[i]) <= 1:
                b = max(set(q), key=q.count)
                if q.count(b) >= 2: new[i] = b
        if (new == lab).all(): break
        lab = new
    seams(o, F, lab); return lab


def select(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]


def edit(obs, *ops):
    select(obs); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); [op() for op in ops]; bpy.ops.object.mode_set(mode='OBJECT')


def areas(V, F, uv):
    T = V[F]; a3 = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); e1, e2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; return a3, e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]


def islands(F, uv):
    """uv connected component per face"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    k = np.concatenate([F.reshape(-1, 1).astype(np.int64), np.round(uv.reshape(-1, 2) * 2e5).astype(np.int64)], 1); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1, 3); e = np.concatenate([inv[:, :2], inv[:, 1:]]); n, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (inv.max() + 1,) * 2), False); return l[inv[:, 0]]


def seams(o, F, lab):
    ed = {}
    for i, f in enumerate(F):
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): ed.setdefault((min(a, b), max(a, b)), []).append(i)
    s = {e for e, fs in ed.items() if len(fs) != 2 or lab[fs[0]] != lab[fs[1]]}; o.data.edges.foreach_set('use_seam', [tuple(sorted(e.vertices)) in s for e in o.data.edges])


def unfold(o, lab, tol=.66, rounds=6):
    """thin or forked shapes: faces that fold over or shrink in a trial unwrap are cut off as charts of their own until none is left"""
    F = arr(o)[1]; ed = {}
    for i, f in enumerate(F):
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): ed.setdefault((min(a, b), max(a, b)), []).append(i)
    pairs = np.array([fs for fs in ed.values() if len(fs) == 2])
    for _ in range(rounds):
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap'); edit([o], lambda: bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=.002), lambda: bpy.ops.uv.minimize_stretch(fill_holes=True, blend=0., iterations=25)); V, F, uv = arr(o); l = islands(F, uv); a3, a2 = areas(V, F, uv); bad = np.zeros(len(F), bool)
        for i in range(l.max() + 1): m = l == i; q = a2[m] * (np.sign(a2[m].sum()) or 1); r = np.sqrt(np.maximum(q, 0) / np.maximum(a3[m], 1e-12)); bad[m] = r < tol * math.sqrt(np.abs(q).sum() / a3[m].sum())
        if not (bad & (a3 > 2e-5)).any(): break
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        e = pairs[(l[pairs[:, 0]] == l[pairs[:, 1]]) & (bad[pairs[:, 0]] == bad[pairs[:, 1]])]; lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(F),) * 2), False)[1]; seams(o, F, lab)
    return lab


def relief_patches(V, F, uv, l, tol=.62):
    """faces that the unwrap squeezed (folds, cracks) get small flat charts of their own"""
    a3, a2 = areas(V, F, uv); T = V[F]; e = np.stack([T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]], 1); q = np.stack([uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]], 1); bad = np.zeros(len(F), bool)
    for i in range(l.max() + 1): m = l == i; r = np.sqrt(np.maximum(a2[m], 0) / np.maximum(a3[m], 1e-12)); bad[m] = r < tol * np.median(r)
    bad &= a3 > 2e-5; idx = np.flatnonzero(bad); n = np.cross(e[:, 0], e[:, 1]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); own = {}; todo = set(idx.tolist()); ed = {}
    for i in idx:
        for a, b in ((0, 1), (1, 2), (2, 0)): ed.setdefault(tuple(sorted((F[i][a], F[i][b]))), []).append(i)
    k = 0
    for i in idx:
        if i not in todo: continue
        st, grp = [i], []; todo.discard(i)
        while st:
            c = st.pop(); grp.append(c)
            for a, b in ((0, 1), (1, 2), (2, 0)):
                for j in ed[tuple(sorted((F[c][a], F[c][b])))]:
                    if j in todo and n[j] @ n[i] > .7: todo.discard(j); st.append(j)
        u = np.cross(n[i], [.31, .17, .94]); u /= np.linalg.norm(u); w = np.cross(n[i], u); uv[grp] = np.stack([V[F[grp]] @ u, V[F[grp]] @ w], -1) + 50 + 7 * k; k += 1
    return uv


def hull_share(T):
    from scipy.spatial import ConvexHull
    try: return np.abs((T[:, 1, 0] - T[:, 0, 0]) * (T[:, 2, 1] - T[:, 0, 1]) - (T[:, 1, 1] - T[:, 0, 1]) * (T[:, 2, 0] - T[:, 0, 0])).sum() / 2 / ConvexHull(T.reshape(-1, 2)).volume
    except Exception: return 1.


def layout(obs, size=2048, scale=None, bury=.5, buried=-.055, shade=None):
    """unwrap along the seams, give every island its true area (buried ones `bury` of the density, islands in dark joints .70) and pack to 0..1"""
    for o in obs:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap'); edit([o], lambda: bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=.002), lambda: bpy.ops.uv.minimize_stretch(fill_holes=True, blend=0., iterations=25))
        for _ in range(6):                      # a chart that cannot lie flat is cut in two
            V, F, uv = arr(o); l = islands(F, uv); a3, a2 = areas(V, F, uv); r = np.sqrt(np.abs(a2) / np.maximum(a3, 1e-12)); T = V[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); c = T.mean(1); lab = l.copy(); cut = 0
            for i in range(l.max() + 1):
                m = np.flatnonzero(l == i); q = r[m] / np.sqrt(np.abs(a2[m]).sum() / max(a3[m].sum(), 1e-12))
                if len(m) < 24 or (a3[m][q < .66].sum() < .012 * a3[m].sum() and hull_share(uv[m]) > .56): continue
                x = np.concatenate([c[m] / (np.sqrt(a3[m].sum())), n[m] * .8], 1); w = m[np.argmin(q)]; a, b = x[np.argmax(np.linalg.norm(x - x[np.argmin(q)], axis=1))], x[np.argmin(q)]
                for _ in range(8): s2 = np.linalg.norm(x - a, axis=1) > np.linalg.norm(x - b, axis=1); a, b = x[~s2].mean(0), x[s2].mean(0)
                lab[m[s2]] = l.max() + 1 + cut; cut += 1
            if not cut: break
            seams(o, F, lab); edit([o], lambda: bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=.002), lambda: bpy.ops.uv.minimize_stretch(fill_holes=True, blend=0., iterations=25))
        uv = relief_patches(V, F, uv, islands(F, uv)); l = islands(F, uv); a3, a2 = areas(V, F, uv); sc = (scale or {}).get(o.name, (scale or {}).get(o.name.split('_v')[0], 1.)); dark = (shade or {}).get(o.name)
        for i in range(l.max() + 1):
            m = l == i; k = math.sqrt(a3[m].sum() / max(np.abs(a2[m]).sum(), 1e-12)) * sc * (bury if V[F[m]][:, :, 2].max() < buried + .004 else .70 if dark is not None and (dark[m] * a3[m]).sum() < .36 * a3[m].sum() else 1); uv[m] = (uv[m] - uv[m].reshape(-1, 2).min(0)) * k
        o.data.uv_layers.active.data.foreach_set('uv', uv.ravel())
    A = [arr(o) for o in obs]; ids = [islands(F, uv) for _, F, uv in A]; parts = [(k, l == i) for k, l in enumerate(ids) for i in range(l.max() + 1)]; r, cov = packer.pack([A[k][2][m] for k, m in parts], size)
    for (k, m), q in zip(parts, r): A[k][2][m] = q
    for o, (_, _, uv) in zip(obs, A): o.data.uv_layers.active.data.foreach_set('uv', uv.astype(np.float32).ravel())
    print('   %d islands, uv coverage %.2f' % (len(parts), cov), flush=True)


def density_check(obs, size, floor=.60, limit=-.05):
    """texel density of every visible triangle; fails below `floor` of the median of the stone"""
    for o in obs:
        V, F, uv = arr(o); a3, a2 = areas(V, F, uv); m = (V[F][:, :, 2].max(1) > limit) & (a3 > 2e-5); d = np.sqrt(np.abs(a2[m]) / a3[m]) * size; md = np.median(d); bad = d < floor * md; flip = (a2[m] < 0).mean(); print('   %s density %.0f px/m, p1 %.0f, below %.0f%%: %.3f of area, mirrored %.3f' % (o.name, md, np.percentile(d, 1), floor * 100, a3[m][bad].sum() / a3[m].sum(), flip), flush=True); assert a3[m][bad].sum() < .002 * a3[m].sum(), o.name


# ------------------------------------------------------------------ texel table
class Texels:
    """for every covered texel of the atlas: object, triangle, barycentrics, position, three.js tangent frame"""
    def __init__(s, obs, size, normals):
        s.size = size; s.tri = np.full((size, size), -1, np.int32); s.w = np.zeros((size, size, 2), np.float32); s.obj = np.full((size, size), -1, np.int16); TV, TN, TT, TB = [], [], [], []; base = 0; s.base = []
        for oi, o in enumerate(obs):
            s.base.append(base); V, F, uv = arr(o); q = np.stack([uv[..., 0] * size - .5, (1 - uv[..., 1]) * size - .5], -1).astype(np.float64); lo = np.maximum(np.floor(q.min(1)).astype(int), 0); hi = np.minimum(np.ceil(q.max(1)).astype(int) + 1, size)
            for t in range(len(F)):
                x0, y0 = lo[t]; x1, y1 = hi[t]; a, b, c = q[t]; d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
                if abs(d) < 1e-9: continue
                X, Y = np.arange(x0, x1)[None], np.arange(y0, y1)[:, None]; u = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / d; v = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / d; e = 1.0 / max(2., math.sqrt(abs(d))); m = (u >= -e) & (v >= -e) & (u + v <= 1 + e); old = s.tri[y0:y1, x0:x1]; inside = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6); m &= inside | (old < 0)
                if m.any(): s.tri[y0:y1, x0:x1][m] = base + t; s.w[y0:y1, x0:x1][m] = np.stack([np.broadcast_to(u, m.shape)[m], np.broadcast_to(v, m.shape)[m]], -1); s.obj[y0:y1, x0:x1][m] = oi
            TV.append(V[F]); TN.append(normals[oi][F]); e1, e2 = V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]; d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; TT.append(np.stack([e1, e2], 1)); TB.append(np.stack([d1, d2], 1)); base += len(F)
        s.mask = s.tri >= 0; s.t = s.tri[s.mask]; s.i = s.obj[s.mask]; w = s.w[s.mask]; w = np.clip(np.stack([1 - w[:, 0] - w[:, 1], w[:, 0], w[:, 1]], 1), 0, 1); w /= w.sum(1, keepdims=True); TV, TN, E, D = map(np.concatenate, (TV, TN, TT, TB)); s.P = np.einsum('ij,ijk->ik', w, TV[s.t]).astype(np.float32); N = np.einsum('ij,ijk->ik', w, TN[s.t]); s.N = (N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)).astype(np.float32)
        a = np.cross(E[s.t, 1], s.N); b = np.cross(s.N, E[s.t, 0]); d = D[s.t]; T = a * d[:, 0, :1] + b * d[:, 1, :1]; B = a * d[:, 0, 1:] + b * d[:, 1, 1:]; k = 1 / np.sqrt(np.maximum(np.maximum((T * T).sum(1), (B * B).sum(1)), 1e-20))[:, None]; s.T, s.B = (T * k).astype(np.float32), (B * k).astype(np.float32)
        # world step of one texel right / up, for slopes of maps computed in the atlas
        inv = np.linalg.inv(np.where(np.abs(np.linalg.det(D))[:, None, None] > 1e-14, D, np.eye(2))); J = np.einsum('ijk,ikl->ijl', inv, E); s.J = J[s.t].astype(np.float32)

    def full(s, v, fill=0.):
        out = np.full((s.size, s.size) + v.shape[1:], fill, np.float32); out[s.mask] = v; return out

    def slope(s, h):
        """world space gradient of a height given per texel"""
        H = dilate_fill(s.full(h), s.mask); gy, gx = np.gradient(H); gu, gv = gx[s.mask] * s.size, -gy[s.mask] * s.size; U, V = s.J[:, 0], s.J[:, 1]; a, b, c = (U * U).sum(1), (U * V).sum(1), (V * V).sum(1); d = np.maximum(a * c - b * b, 1e-12); return U * ((gu * c - gv * b) / d)[:, None] + V * ((gv * a - gu * b) / d)[:, None]

    def encode(s, n):
        """world normal -> tangent space of three.js perturbNormal"""
        tt, tb, bb = (s.T * s.T).sum(1), (s.T * s.B).sum(1), (s.B * s.B).sum(1); d = np.maximum(tt * bb - tb * tb, 1e-9); a, b = (n * s.T).sum(1), (n * s.B).sum(1); x, y = (a * bb - b * tb) / d, (b * tt - a * tb) / d; z = np.maximum((n * s.N).sum(1), .12); q = np.stack([x, y, z], 1); return q / np.linalg.norm(q, axis=1, keepdims=True)


# ------------------------------------------------------------------ LODs
def smooth_normals(st, o, sigma=.022):
    V, F, _ = arr(o)
    if getattr(st, 'far', False): T = V[F]; fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); N = np.zeros_like(V); [np.add.at(N, F[:, k], fn) for k in range(3)]; return (N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)).astype(np.float32)
    if hasattr(st, 'blocks'): return st.vertex_normals(V)
    if not hasattr(st, 'g'): return np.tile(np.array([0, 0, 1.], np.float32), (len(V), 1))
    g = st.g; sigma *= st.o.get('fine', 1.); return g.normals(g.grad(st.f, sigma / g.h), st.g.project(st.f, st.G, V, 2))


def far_tier(st, o, tris, name):
    """clean closed shell from a coarse copy of the grid; it takes its uv from the nearest chart of lod0"""
    V, F, uv = arr(o); l = islands(F, uv); g = st.g; m = st.o.get('coarse', 3); c = Grid.__new__(Grid); c.lo, c.h = g.lo, g.h * m; f = ndi.gaussian_filter(st.f, m * .55)[::m, ::m, ::m] - .12 * g.h * m; q = mesh('tmp', *surface_nets(c, manifold(f, c.h))); clean(q, (), V[:, 2].min(), st.o.get('crumbs', .05)); p = decimate(q, tris, name); bpy.data.objects.remove(q); W, H, _ = arr(p); T = V[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); a3, _ = areas(V, F, uv); big = [k for k in range(l.max() + 1) if a3[l == k].sum() > .004 * a3.sum()]; trees = {k: (np.flatnonzero(l == k), BVHTree.FromPolygons(V.tolist(), F[l == k].tolist())) for k in big}; out = np.zeros((len(H), 3, 2), np.float32)
    for i, f in enumerate(H):
        X = W[f]; c = X.mean(0); m = np.cross(X[1] - X[0], X[2] - X[0]); m /= max(np.linalg.norm(m), 1e-9); probe = [c] + [c * .4 + x * .6 for x in X]; cost = {}
        for k in big:
            e = 0
            for x in probe: h = trees[k][1].find_nearest(Vector(x.tolist())); e += h[3] + .10 * (1 - float(np.dot(h[1], m)))
            cost[k] = e
        k = min(cost, key=cost.get); ids, t = trees[k]
        for j, x in enumerate(X):
            h = t.find_nearest(Vector(x.tolist())); g = ids[h[2]]; A = V[F[g]]; e1, e2 = A[1] - A[0], A[2] - A[0]; w = np.linalg.lstsq(np.stack([e1, e2], 1), np.array(h[0]) - A[0], rcond=None)[0]; w = np.clip([1 - w[0] - w[1], w[0], w[1]], 0, 1); out[i, j] = (w / w.sum()) @ uv[g]
    p.data.uv_layers.new(name='UVMap'); p.data.uv_layers.active.data.foreach_set('uv', out.ravel()); return p


def poke(st, o, d=.035):
    """share of the visible area that runs deeper than d inside the stone (a torn or folded surface)"""
    V, F, uv = arr(o); T = V[F]; a = areas(V, F, uv)[0]; m = T[:, :, 2].min(1) > -.03; return a[m & (st.g.sample(st.f, T.mean(1)) < -d)].sum() / a[m].sum()


def visible_box(V, F):
    """bounding box of the part above the ground, cut exactly at y 0"""
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); a, b = V[e[:, 0]], V[e[:, 1]]; m = a[:, 2] * b[:, 2] < 0; a, b = a[m], b[m]; P = np.concatenate([V[V[:, 2] >= 0], a + (b - a) * (a[:, 2] / (a[:, 2] - b[:, 2]))[:, None]]); return P.min(0), P.max(0)


def fit_box(q, c, d):
    """stretch a tier onto the visible box c..d of lod0; returns the factors and the remaining error"""
    V, F, _ = arr(q); V = V.copy(); a, b = visible_box(V, F); fit = (d - c) / (b - a)
    for k in range(2): V[:, k] = c[k] + (V[:, k] - a[k]) * fit[k]
    V[:, 2] = np.where(V[:, 2] > 0, V[:, 2] * d[2] / b[2], V[:, 2]); q.data.vertices.foreach_set('co', V.ravel()); q.data.update(); a, b = visible_box(V, F); return fit, max(np.abs(b - d).max(), np.abs(a - c)[:2].max())


class Far:
    """the same stone seen from far: a smooth closed shell with an own part of the atlas; colour and relief are looked up along the inward normal"""
    far = True
    def __init__(s, st, slot, close=.045, out=.03, deep=.13): s.st, s.slot, s.close, s.out, s.deep = st, slot, close, out, deep
    def __getattr__(s, k): return getattr(s.__dict__['st'], k)

    def shell(s, o, tris, name, m=2):
        g, close = s.g, s.close; pad = int(close / g.h) + 2; solid = np.pad(s.f < 0, pad, mode='edge'); dil = ndi.distance_transform_edt(~solid) * g.h < close; f = (close - ndi.distance_transform_edt(dil) * g.h)[(slice(pad, -pad),) * 3]; f = np.where(dil[(slice(pad, -pad),) * 3], f, close); f = np.maximum(f, -.3).astype(np.float32); c = Grid.__new__(Grid); c.lo, c.h = g.lo, g.h * m
        q = mesh('tmp', *surface_nets(c, manifold(ndi.gaussian_filter(f, 2.2)[::m, ::m, ::m], c.h))); clean(q, (), arr(o)[0][:, 2].min(), .05); p = decimate(q, tris, name); bpy.data.objects.remove(q); r = fit_box(p, *visible_box(*arr(o)[:2])); print('   %s %d tris, own texture, stretch %s, box error %.3f' % (name, len(p.data.polygons), r[0].round(3), r[1]), flush=True); return p

    def hit(s, P, N):
        """first surface point along the inward normal"""
        out, deep, step = s.out, s.deep, max(.005, s.g.h * .45); Q = P + N * out; t = np.full(len(P), np.nan, np.float32); live = np.arange(len(P)); prev = s.g.sample(s.f, Q)
        for k in range(1, int((out + deep) / step) + 1):
            v = s.g.sample(s.f, Q[live] - N[live] * (k * step)); h = v < 0; i = live[h]; t[i] = (k - 1 + np.clip(prev[h] / np.maximum(prev[h] - v[h], 1e-6), 0, 1)) * step; live = live[~h]; prev = v[~h]
            if not len(live): break
        t = np.where(np.isnan(t), out, t); return (Q - N * t[:, None]).astype(np.float32)


def far_shells(S_, O, tiers):
    """adds the shells of all stones to the lists S_, O; tiers = (lod, triangles, closing radius, grid step, density, charts); returns {name: object} and the density table for layout"""
    ready, dens = {}, {}
    for i, (st, o) in enumerate(list(zip(S_, O))):
        for lod, tris, close, m, d, k in tiers: n = f'{st.key}__lod{lod}'; s = Far(st, i, close, max(.03, close), .10 + close); q = ready[n] = s.shell(o, tris, n, m); charts(q, k); dens[n] = d; S_.append(s); O.append(q)
    return ready, dens


def lod_chain(st, o, targets, mat, ready={}):
    """tiers of one stone on the same atlas; every tier keeps the visible bounding box of lod0 within 6 cm; `ready` holds tiers that have their own texture"""
    out = [o]; c, d = visible_box(*arr(o)[:2])
    for i, t in enumerate(targets):
        name = f'{st.key}__lod{i + 1}'
        if name in ready: out.append(ready[name]); continue
        q = decimate(o, t, name) if i == 0 else far_tier(st, o, t, name)
        if len(q.data.polygons) > t * 1.02: bpy.data.objects.remove(q); q = far_tier(st, o, t, name)
        fit, e = fit_box(q, c, d); n = len(q.data.polygons); q.name = q.data.name = name; print('   %s %d tris, stretch %s, box error %.3f' % (name, n, fit.round(3), e), flush=True); assert n <= t * 1.02 and e < st.o.get('box', .06), name; out.append(q)
    for q in out:
        own = q is o or q.name in ready
        if not own: orient(q, st.g, st.f, st.o.get('probe', .02 if len(q.data.polygons) > 400 else .05))
        if q in out[:2] and hasattr(st, 'g'): k = poke(st, q, .035 if len(targets) < 3 or st.o.get('box', 0) < .08 else .07); print('   %s torn %.4f' % (q.name, k), flush=True); assert k < .006, q.name
        q.data.materials.clear(); q.data.materials.append(mat); V, F, _ = arr(q); g = st.g; P = st.g.project(st.f, st.G, V, 2); N = g.normals(g.grad(st.f, .022 * st.o.get('fine', 1.) / g.h), P) if not own else o_normals[q.name]
        if len(F) < 400 and not own: T = V[F]; fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); M = np.zeros_like(V); [np.add.at(M, F[:, k], fn) for k in range(3)]; M /= np.maximum(np.linalg.norm(M, axis=1, keepdims=True), 1e-9); N = N * .5 + M * .5; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        ao = .60 + .40 * st.ao(V, N) ** .8; C = np.ones((len(V), 4), np.float32); C[:, :3] = ao[:, None]; a = q.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.ravel()); q.data.color_attributes.active_color_index = 0; q.data.color_attributes.render_color_index = 0; set_normals(q, N)
    return out


o_normals = {}


def material(name, files, ao=True):
    """rb_common material plus the occlusion channel of the ORM map"""
    m = rb.pbr_material(name, *files); nt = m.node_tree
    if ao:
        grp = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        if not grp.interface.items_tree: grp.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); grp.nodes.new('NodeGroupInput')
        n = nt.nodes.new('ShaderNodeGroup'); n.node_tree = grp; sep = next(x for x in nt.nodes if x.type == 'SEPARATE_COLOR'); nt.links.new(sep.outputs[0], n.inputs['Occlusion'])
    return m

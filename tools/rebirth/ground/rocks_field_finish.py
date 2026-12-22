"""paint the 'field' atlas, add the litter patch, assemble drywall_v1..3, stepstone_v1..3, pebbles_v1..3 -> field_done.blend"""
from lods import *
import paint, rocks_field as rf, time
S = 1536; LU0, LU1 = .80, .895; CU0, CU1 = .902, .996      # litter column, wall far-view column


def paint_atlas():
    d = np.load(TMP + '/field_bake.npz'); res = {k: d[k] for k in ('color', 'normal', 'pos', 'wn', 'ao')}; dens = density(bpy.data.objects['stone0'])
    print('field density %.0f' % dens); col, nor, rou = paint.paint(res, d['ids'], dens, rf.opts('field'))
    x0, x1 = int(LU0 * S) - 6, S; a, dim = paint.tex('forest_leaves_04', px_m=dens); b, dim2 = paint.tex('mud_forest', px_m=dens); ha, _ = paint.tex('forest_leaves_04', 'displacement', dens); hb, _ = paint.tex('mud_forest', 'displacement', dens)
    yy, xx = np.mgrid[0:S, x0:x1]; u, v = (xx - x0).ravel() / dens, yy.ravel() / dens; A = paint.samp(a, u / dim, v / dim); B = paint.samp(b, u / dim2 + .3, v / dim2); hA = paint.samp(ha, u / dim, v / dim); hB = paint.samp(hb, u / dim2 + .3, v / dim2)
    n = Noise(4).fbm(np.stack([u, v, 0 * u], 1) + 3, 6., 4); w = smooth(n + .35 * (hA - .5), .42, .54)[:, None]; A = A / A.mean(0) * srgb8(98, 82, 62) * np.clip(A / A.mean(0), .5, 1.6) ** .0; B = B / B.mean(0) * srgb8(80, 69, 54)
    A = lum(A)[:, None] * .35 * np.array([1.1, 1., .85]) + A * .65; C = (A * w + B * (1 - w)).reshape(S, -1, 3); H = (.012 * hA * w[:, 0] + .006 * hB * (1 - w[:, 0])).reshape(S, -1); gy, gx = np.gradient(ndi.gaussian_filter(H, .5))
    N = np.dstack([-gx * dens, gy * dens, np.ones_like(gx)]); N /= np.linalg.norm(N, axis=-1, keepdims=True); col[:, x0:x1] = np.clip(C, .012, .5); nor[:, x0:x1] = N; rou[:, x0:x1] = .93; col[:12, x0:x0 + 60] = srgb8(41, 38, 34); nor[:12, x0:x0 + 60] = (0, 0, 1)
    return col, nor, rou


srgb8 = paint.srgb8


def density(o):
    V = arrays(o); F = np.array([tuple(p.vertices) for p in o.data.polygons]); T = V[F]; u = np.empty(len(F) * 6, np.float32); o.data.uv_layers.active.data.foreach_get('uv', u); U = u.reshape(-1, 3, 2); a3 = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); e1, e2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]
    return np.median(np.sqrt(np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / np.maximum(a3, 1e-12))) * S


class Lib:
    """decimated library stones as arrays (V, F, loop uv, vertex normals) per LOD"""
    def __init__(s, tris):
        s.lod = []; s.dim = []
        for k in range(18):
            o = bpy.data.objects[f'stone{k}']; row = []
            for t in tris[k]:
                q = decimated(o, 'tmp', t); transfer_normals(o, q) if t < 150 else None; V, F, uv = mesh_arrays(q.data); N = np.empty(len(V) * 3, np.float32); q.data.vertices.foreach_get('normal', N); row.append((V, F, uv, N.reshape(-1, 3).astype(float))); bpy.data.objects.remove(q)
            s.lod.append(row); s.dim.append((row[0][0].max(0) - row[0][0].min(0)) / 2)


class Pile:
    def __init__(s): s.V, s.F, s.uv, s.N = [], [], [], []; s.n = 0

    def add(s, V, F, uv, N): s.V.append(V); s.F.append(F + s.n); s.uv.append(uv); s.N.append(N); s.n += len(V)

    def stone(s, m, M, t):
        V, F, uv, N = m; Mi = np.linalg.inv(M).T; N = N @ Mi.T; N /= np.linalg.norm(N, axis=1, keepdims=True); F2, uv2 = (F[:, ::-1], uv[:, ::-1]) if np.linalg.det(M) < 0 else (F, uv); s.add(V @ M.T + t, F2, uv2, N)

    def obj(s, name, mat, cut=None):
        V, F, uv, N = np.concatenate(s.V), np.concatenate(s.F), np.concatenate(s.uv), np.concatenate(s.N)
        if cut is not None: keep = (V[F][:, :, 2].max(1) > cut); F, uv = F[keep], uv[keep]; u, inv = np.unique(F, return_inverse=True); V, N, F = V[u], N[u], inv.reshape(-1, 3)
        ob = rb.mesh_object(name, V, F, uv.reshape(-1, 2), None, mat); ob.data.normals_split_custom_set_from_vertices([tuple(n) for n in N]); return ob


def rot(ax, ay, az):
    ca, sa, cb, sb, cc, sc = math.cos(ax), math.sin(ax), math.cos(ay), math.sin(ay), math.cos(az), math.sin(az); return np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]) @ np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]) @ np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]])


def litter_strip(p, length, prof, seed, seg, u0=LU0, u1=LU1, flip=False, yaw=0., x0=0.):
    """mound of soil and leaves: prof = [(depth y, height z)], along x"""
    r = np.random.default_rng(seed); nz = Noise(seed); X = np.linspace(-length / 2, length / 2, seg + 1); n = len(prof); V, UV = [], []
    for i, x in enumerate(X):
        e = min(1, (length / 2 - abs(x)) / .28); f = .55 + .9 * nz(np.array([x * 2.3 + 7, seed, 0.]))
        for j, (y, z) in enumerate(prof): V.append((x + x0 + .03 * (r.random() - .5), y * (.75 + .35 * f) * (1 if j else 1), (z * f * max(.0, e) - (1 - e) * .10 if z > 0 else z))); UV.append((u0 + (u1 - u0) * j / (n - 1), .02 + .95 * i / seg))
    V = np.array(V); F, uv = [], []
    for i in range(seg):
        for j in range(n - 1): a = i * n + j; q = (a, a + n, a + n + 1, a + 1); q = q[::-1] if flip else q; F += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    F = np.array(F); uv = np.array(UV)[F]; T = V[F]; fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); N = np.zeros_like(V); [np.add.at(N, F[:, k], fn) for k in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    if N[:, 2].mean() < 0: F, uv, N = F[:, ::-1], uv[:, ::-1], -N
    N = N * .7 + [0, 0, .3]; p.add(V, F, uv, N / np.linalg.norm(N, axis=1, keepdims=True))


def wall_plan(seed, big=1., extra=True):
    """skyline packing of one 2.6 m run, two faces; returns [(stone, matrix, position)]"""
    r = np.random.default_rng(seed); out = []; lib = LIB.dim; bins = np.linspace(-1.3, 1.3, 261); top = .53
    for face in (-1, 1):
        sky = np.full(261, -.24) + .02 * r.random(261); last = -1
        for it in range(200):
            open_ = sky < top - .10
            if not open_.any(): break
            i = np.where(open_, sky, 9).argmin(); lvl = sky[i]; L = i
            while L > 0 and sky[L - 1] < lvl + .055: L -= 1
            R = i
            while R < 260 and sky[R + 1] < lvl + .055: R += 1
            a, b = bins[L], bins[R]; room = b - a
            if room < .19 * big: sky[L:R + 1] += .03; continue
            w = min(room * 1.06, r.uniform(.29, .52) * big * (1.15 if lvl < -.1 else 1.)); w = room * 1.05 if room - w < .21 * big and room < .62 * big else w; w = max(w, .19); cx = a + w * .47 if r.random() < .5 or room < w * 1.05 else b - w * .47
            h = np.clip(w * r.uniform(.46, .68), .14, .265 * big); h = min(h, top + .045 - lvl); dep = r.uniform(.21, .27) if face else 0; k = r.integers(10); k = (k + 1) % 10 if k == last else k; last = k; d = lib[k]; flip = r.random() < .5
            M = rot(r.normal(0, .07), r.normal(0, .07), r.normal(0, .14) + (math.pi if r.random() < .5 else 0)) @ np.diag([w / 2 / d[0] * (-1 if flip else 1), dep / 2 / d[1], h / 2 / d[2] * 1.06]); batter = .115 - .035 * np.clip((lvl + .2) / .75, 0, 1)
            out.append((k, M, np.array([np.clip(cx, -1.3 + w * .42, 1.3 - w * .42), face * batter + r.normal(0, .010), lvl + h / 2 - .008]), w)); x = (bins - cx) / (w / 2 * 1.02); q = np.abs(x) < 1; sky[q] = np.maximum(sky[q], lvl + h * (.42 + .52 * np.sqrt(1 - x[q] ** 2)) - .010)
    if not extra: return out
    # chinking stones pushed into the joints of both faces
    for i in range(16):
        k = 13 + r.integers(5); s = r.uniform(.8, 1.35); f = -1 if i % 2 else 1; out.append((k, rot(*r.uniform(0, 6.28, 3)) * s, np.array([r.uniform(-1.22, 1.22), f * (.185 + r.normal(0, .012)), r.uniform(.02, .44)]), .08))
    # fallen stones
    for i in range(4 + seed % 2):
        k = r.integers(10); s = r.uniform(.55, .85); f = -1 if i % 3 == 0 else 1; out.append((k, rot(r.normal(0, .3), r.normal(0, .3), r.uniform(0, 6.28)) * s, np.array([r.uniform(-1.15, 1.15), f * r.uniform(.33, .44), .035]), .3))
    return out


def buried(W, F, flip, eps):
    """per stone: vertices inside the soil core or inside a neighbour (never visible)"""
    trees = [BVHTree.FromPolygons(v.tolist(), (f[:, ::-1] if m else f).tolist()) for v, f, m in zip(W, F, flip)]; lo = [v.min(0) for v in W]; hi = [v.max(0) for v in W]; out = []
    for a, v in enumerate(W):
        h = (np.abs(v[:, 1]) < .070) & (np.abs(v[:, 0]) < 1.23) & (v[:, 2] < .435)
        for b in range(len(W)):
            if a == b or (lo[a] > hi[b]).any() or (hi[a] < lo[b]).any(): continue
            for j in np.nonzero(~h & (v > lo[b]).all(1) & (v < hi[b]).all(1))[0]: co, no, _, d = trees[b].find_nearest(Vector(v[j].tolist())); h[j] = (Vector(v[j].tolist()) - co).dot(no) < -eps
        out.append(h)
    return out


def drywall(i, mat):
    seed = [21, 34, 47][i]; out = []
    for lod in range(2):
        p = Pile(); plan = wall_plan(seed)
        plan = [q for q in plan if not (lod == 1 and q[3] < .10 and q[1][0, 0] > 0)]; W = [LIB.lod[k][lod][0] @ M.T + t for k, M, t, _ in plan]; hidden = buried(W, [LIB.lod[q[0]][lod][1] for q in plan], [np.linalg.det(q[1]) < 0 for q in plan], .004 if lod == 0 else .012)
        for (k, M, t, w), h in zip(plan, hidden):
            V, F, uv, N = LIB.lod[k][lod]; keep = ~h[F].all(1); u, inv = np.unique(F[keep], return_inverse=True); p.stone((V[u], inv.reshape(-1, 3), uv[keep], N[u]), M, t)
        # dark soil core closes the view through the joints
        c = np.array([[x, y, z] for x in (-1.24, 1.24) for y in (-.075, .075) for z in (-.25, .44)], float); f = np.array([(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (1, 5, 7), (1, 7, 3)]); n = c - c.mean(0); n /= np.linalg.norm(n, axis=1, keepdims=True); cu = np.stack([LU0 + .015 + c[:, 1] * .01, 1 - .003 + c[:, 2] * .002], 1); p.add(c, f, cu[f], n)
        seg = [20, 9][lod]; prof = [(.10, .115), (.20, .085), (.30, .035), (.42, -.03), (.50, -.12)]; prof = prof if lod == 0 else prof[::2]
        litter_strip(p, 2.62, prof, 60 + i, seg); litter_strip(p, 2.62, [(-y, z) for y, z in prof], 80 + i, seg, flip=True); out.append(p.obj(f'drywall_v{i + 1}__lod{lod}', mat, -.25))
    core_tint = lambda V, ao: 1; vertex_ao(out, rays=36, dist=.45, floor=.35)
    for o in out: a = o.data.color_attributes[0]; c = np.empty(len(o.data.vertices) * 4, np.float32); a.data.foreach_get('color', c); c = c.reshape(-1, 4); V = arrays(o); inside = (np.abs(np.abs(V[:, 1]) - .075) < 1e-3) & (np.abs(np.abs(V[:, 0]) - 1.24) < 1e-3); c[inside, :3] = .35; a.data.foreach_set('color', c.ravel())
    return out


def wall_far(i, near, atlas, mat):
    """lod2: closed shell that follows the depth and skyline of the near wall, with the wall baked into its own patch"""
    col, nor, rou = atlas; V = arrays(near); F = np.array([tuple(p.vertices) for p in near.data.polygons]); u = np.empty(len(F) * 6, np.float32); near.data.uv_layers.active.data.foreach_get('uv', u); U = u.reshape(-1, 3, 2); N = np.empty(len(V) * 3, np.float32); near.data.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); a = np.empty(len(V) * 4, np.float32); near.data.color_attributes[0].data.foreach_get('color', a); ao = a.reshape(-1, 4)[:, 0]
    litter = (U[:, :, 0].min(1) > LU0 - .001); core = litter & (U[:, :, 1].min(1) > .985); keep = ~litter; F, U = F[keep], U[keep]; T = BVHTree.FromPolygons(V.tolist(), F.tolist()); Z0, Z1 = -.25, .585
    px0, px1 = int(CU0 * S), int(CU1 * S); h = S // 3; W = px1 - px0; C = np.zeros((h, W, 3)); NN = np.zeros((h, W, 3)); ok = np.zeros((h, W), bool); D = np.full((h, W), .08); src = col[::-1]           # col rows run top-down, v bottom-up
    for r in range(h):
        x = -1.3 + 2.6 * (r + .5) / h
        for c in range(W):
            z = Z0 + (Z1 - Z0) * (c + .5) / W; co, no, f, d = T.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)), 1.0)
            if f is None: continue
            tri = V[F[f]]; b = np.linalg.solve(np.stack([tri[1] - tri[0], tri[2] - tri[0], np.cross(tri[1] - tri[0], tri[2] - tri[0])], 1) + 1e-12 * np.eye(3), np.array(co) - tri[0]); w = np.clip([1 - b[0] - b[1], b[0], b[1]], 0, 1); w /= w.sum(); uv = w @ U[f]; n = w @ N[F[f]]; n /= np.linalg.norm(n); C[r, c] = src[int(np.clip(uv[1], 0, .9999) * S), int(np.clip(uv[0], 0, .9999) * S)] * (w @ ao[F[f]]) ** .8; NN[r, c] = (n[2], -n[0], max(.15, -n[1])); D[r, c] = -co[1]; ok[r, c] = True
    # patch axes: u = height, v = length; tangent = +z, bitangent = -x seen from the front
    idx = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True); inside = ndi.binary_closing(ok, iterations=9); C[~ok] = np.where(inside[~ok][:, None], srgb8(41, 38, 34), C[tuple(idx)][~ok]); NN[~ok] = (0, 0, 1); NN /= np.linalg.norm(NN, axis=-1, keepdims=True)
    v0 = i * h; rows = slice(S - v0 - h, S - v0); col[rows, px0:px1] = C[::-1]; nor[rows, px0:px1] = NN[::-1]; rou[rows, px0:px1] = .9
    sky = np.array([Z0 + (Z1 - Z0) * (np.nonzero(q)[0].max() + 1) / W if q.any() else .4 for q in ok]); nx, nz = 14, 4; P = {}; p = Pile(); Dm = ndi.gaussian_filter(D, (6, 5)); vs, uvs, fs = [], [], []
    for face in (-1, 1):
        for a_ in range(nx + 1):
            x = -1.3 + 2.6 * a_ / nx; rr = min(h - 1, int(a_ / nx * h)); top = np.median(sky[max(0, rr - 14):rr + 14]) - .012
            for b_ in range(nz + 1): z = Z0 + (top - Z0) * b_ / nz; q = (z - Z0) / (Z1 - Z0); y = Dm[rr, min(W - 1, int(q * W))] * (.72 if b_ == nz else 1) + .008; P[face, a_, b_] = len(vs); vs.append((x * (.985 if a_ in (0, nx) else 1), face * y, z)); uvs.append((CU0 + (CU1 - CU0) * (.01 + .98 * q), (v0 + h * (.004 + .992 * a_ / nx)) / S))
    vs, uvs = np.array(vs), np.array(uvs)
    def quad(a_, b_, c_, d_, uv=None): q = np.array([a_, b_, c_, d_]); t = uvs[q] if uv is None else uv; fs.append(((q[0], q[1], q[2]), t[[0, 1, 2]])); fs.append(((q[0], q[2], q[3]), t[[0, 2, 3]]))
    for a_ in range(nx):
        for b_ in range(nz): quad(P[-1, a_, b_], P[-1, a_ + 1, b_], P[-1, a_ + 1, b_ + 1], P[-1, a_, b_ + 1]); quad(P[1, a_ + 1, b_], P[1, a_, b_], P[1, a_, b_ + 1], P[1, a_ + 1, b_ + 1])
        q = [P[-1, a_, nz], P[-1, a_ + 1, nz], P[1, a_ + 1, nz], P[1, a_, nz]]; t = uvs[q].copy(); t[2:, 0] -= .18 * (CU1 - CU0); quad(*q, uv=t)
    for a_, s_ in ((0, 1), (nx, -1)):
        for b_ in range(nz): q = [P[1, a_, b_], P[-1, a_, b_], P[-1, a_, b_ + 1], P[1, a_, b_ + 1]][::s_]; t = uvs[q].copy(); t[[0, 3] if s_ > 0 else [0, 3], 1] += (.3 / 2.6) * h / S * (1 if a_ == 0 else -1); quad(*q, uv=t)
    F2 = np.array([f[0] for f in fs]); UV2 = np.array([f[1] for f in fs]); fn = np.cross(vs[F2[:, 1]] - vs[F2[:, 0]], vs[F2[:, 2]] - vs[F2[:, 0]]); N2 = np.zeros_like(vs); [np.add.at(N2, F2[:, k], fn) for k in range(3)]; N2 /= np.linalg.norm(N2, axis=1, keepdims=True); p.add(vs, F2, UV2, N2); prof = [(.10, .115), (.30, .035), (.50, -.12)]; litter_strip(p, 2.62, prof, 60 + i, 5); litter_strip(p, 2.62, [(-y, z) for y, z in prof], 80 + i, 5, flip=True)
    o = p.obj(f'drywall_v{i + 1}__lod2', mat, -.25); vertex_ao([o], rays=24, dist=.3, floor=.6); return o


def singles(mat):
    out = []
    for i in range(3):
        src = bpy.data.objects[f'stone{10 + i}']; o = src.copy(); o.data = src.data.copy(); bpy.context.scene.collection.objects.link(o); V = arrays(o); V[:, 2] += .055 - V[:, 2].max(); o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); o.data.update(); c = chain(o, f'stepstone_v{i + 1}', [160, 44], mat); vertex_ao(c, dist=.3); out += c
        r = np.random.default_rng(700 + i); n = [11, 13, 15][i]; pts = []; plan = []
        for j in range(n):
            s = r.uniform(.45, 1.15) * (1.35 if j < 2 else 1); k = 13 + r.integers(5); R = .055 * s
            for _ in range(60):
                q = .27 * math.sqrt(r.random()); a = r.uniform(0, 6.28); c_ = np.array([q * math.cos(a), q * math.sin(a)])
                if all(np.hypot(*(c_ - o_[0])) > (R + o_[1]) * .95 for o_ in pts): break
            pts.append((c_, R)); plan.append((k, rot(r.normal(0, .25), r.normal(0, .25), r.uniform(0, 6.28)) * s, np.array([*c_, .012 * s])))
        L = []
        for lod in range(2):
            p = Pile(); [p.stone(LIB.lod[k][lod], M, t) for j, (k, M, t) in enumerate(plan) if lod == 0 or j < 9]; L.append(p.obj(f'pebbles_v{i + 1}__lod{lod}', mat))
        vertex_ao(L, rays=32, dist=.12); out += L
    return out


if __name__ == '__main__':
    rb.reset(); threads(); load_blend(TMP + '/field.blend'); t = time.time(); atlas = paint_atlas(); print('painted', round(time.time() - t), flush=True); tmp = bpy.data.materials.new('tmp')
    LIB = Lib([(118, 30, 14)] * 10 + [(500, 160, 40)] * 3 + [(32, 12, 8)] * 5); out = []
    for i in range(3): w = drywall(i, tmp); w.append(wall_far(i, w[0], atlas, tmp)); out += w; print('drywall', len(wall_plan([21, 34, 47][i])), [sum(len(p.vertices) - 2 for p in o.data.polygons) for o in w], flush=True)
    out += singles(tmp); print([(o.name, len(o.data.polygons)) for o in out[9:]]); mat = rb.pbr_material('RB_rock_field', *paint.write_set('field', *atlas, 768))
    for o in out: o.data.materials.clear(); o.data.materials.append(mat)
    bpy.data.libraries.write(TMP + '/field_done.blend', set(out)); rb.export_glb(TMP + '/field.glb', out, quality=88)

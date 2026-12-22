"""three large bedrock chunks (atlas 'cliffs') and the assembly of outcrop_v1..v5 from them"""
from lods import *
A, B = 'rock_moss_set_01', 'rock_moss_set_02'
# key, scan, object, target size (x, y, z) metres, tris
CHUNKS = [('chunk0', 'boulder_01', '', (2.9, 3.6, 2.5), 2300), ('chunk1', A, 'rock02', (2.5, 3.0, 1.9), 1700), ('chunk2', B, 'rock13', (2.7, 2.2, 1.7), 1700)]


def opts(name): return [dict(tone=(108, 112, 113), moss=0.80, lichen=.8, soil=-1., warm=.3, pocket=.9, wet=0., scan=.22), dict(tone=(118, 118, 116), moss=0.86, lichen=.7, soil=-1., warm=.7, pocket=.9, wet=0.), dict(tone=(107, 110, 112), moss=0.75, lichen=.9, soil=-1., warm=.5, pocket=.8, wet=0.)]


def build(name='cliffs'):
    rb.reset(); threads(); sets = {a: raw(a) for a in (A, B, 'boulder_01')}; pairs = []
    for i, (key, a, n, dim, tris) in enumerate(CHUNKS):
        V, F, uv = next(m for k, m in sets[a].items() if k.endswith(n)); lo, hi = V.min(0), V.max(0); V = (V - (lo + hi) / 2) / (hi - lo) * np.array(dim)
        h = to_object('hi_' + key, V, F, uv); drop_crumbs(h); l = drop_crumbs(decimated(h, key, tris)); unwrap(l, 5, top=.5, closed=True, phase=.07 + .1 * i, squash=-dim[2] * (.40 if i == 0 else .30)); pairs.append((h, a, l))
    lows = [p[2] for p in pairs]; pack(lows); return pairs, lows


# chunk, centre (x, y, z), yaw deg, tilt (x, y) deg, scale (x, y, z), negative x = mirrored; z up, blender axes; big pieces first
OUT = [
    # broad stepped ledge
    [(2, (-.95, .05, .30), 8, (3, -4), (1.32, 1.30, 1.25)), (2, (.95, .25, .62), 24, (0, 5), (-1.25, 1.25, 1.10)), (0, (1.85, -.45, -.15), 95, (0, 6), (.80, .72, .80)), (2, (-1.95, -.35, -.20), 196, (0, 6), (.88, .95, .85)), (1, (.15, -1.00, -.35), 100, (4, 0), (.85, .85, .80))],
    # crag: craggy head on a blocky foot
    [(0, (.10, .15, 1.95), 118, (0, 4), (1.0, .95, 1.08)), (2, (-.35, .10, .60), 12, (0, -3), (1.50, 1.45, 1.45)), (2, (1.45, -.25, .30), 30, (0, 5), (-1.10, 1.15, 1.15)), (0, (-1.60, -.60, .05), 200, (4, 0), (.70, .65, .75)), (2, (.55, -1.20, -.20), 205, (5, 0), (.90, .85, .85))],
    # tor: stacked blocks
    [(2, (-.75, .05, .40), 14, (0, -3), (1.35, 1.30, 1.30)), (2, (1.05, .20, .75), 34, (0, 4), (-1.15, 1.20, 1.25)), (2, (.35, .15, 1.72), 148, (5, -9), (1.12, 1.10, .92)), (0, (2.10, -.55, -.05), 60, (0, 6), (-.72, .62, .72)), (1, (-1.95, -.65, -.20), 20, (0, -6), (.90, .75, .85))],
    # long low back of bedrock
    [(2, (-1.20, .10, .30), 185, (0, -4), (1.30, 1.25, 1.10)), (0, (.60, .20, .44), 85, (0, 3), (1.0, .95, .92)), (2, (1.85, -.15, -.05), 28, (0, 8), (.95, 1.0, 1.0)), (1, (-2.20, -.45, -.25), 80, (0, -5), (.72, .80, .85)), (2, (-.25, -1.00, -.45), 20, (6, 0), (-1.0, .85, .85))],
    # cliff corner
    [(0, (-.45, .20, 1.70), 205, (0, -3), (1.25, 1.10, 1.32)), (2, (1.25, .10, 1.10), 20, (0, 4), (1.15, 1.20, 1.35)), (2, (-1.45, -.45, .45), 198, (3, -3), (-1.15, 1.10, 1.20)), (2, (.45, -1.05, .05), 12, (5, 0), (1.10, .95, 1.0)), (1, (2.15, -.70, -.25), 330, (0, 6), (.75, .75, .85))],
]


WIDTH = [.925, .995, .98, .88, .97]       # final squeeze in x: every outcrop stays within 6 m


def pieces():
    """chunk -> LOD arrays"""
    out = {}
    for i in range(3):
        obs = [bpy.data.objects[f'chunk{i}']] + [decimated(bpy.data.objects[f'chunk{i}'], f'c{i}_{t}', t) for t in (450, 100, 24)]; out[i] = []
        for j, o in enumerate(obs): transfer_normals(obs[0], o) if j else None; V, F, uv = mesh_arrays(o.data); N = np.empty(len(V) * 3, np.float32); o.data.vertices.foreach_get('normal', N); out[i].append((V, F, uv, N.reshape(-1, 3).astype(float)))
    return out


def inside(tree, q, eps):
    """ray parity, deeper than eps"""
    p = Vector(q.tolist()); votes = 0
    for d in (Vector((.13, .21, .97)), Vector((.92, .31, .22)), Vector((-.35, -.89, .29))):
        d = d.normalized(); o = p.copy(); n = 0
        while n < 40:
            h = tree.ray_cast(o, d)
            if h[0] is None: break
            n += 1; o = h[0] + d * 1e-4
        votes += n % 2
    return votes == 3 and tree.find_nearest(p)[3] > eps


def assemble(i, mat):
    from rocks_field_finish import rot
    out = []
    for lod in range(4):
        parts = []
        for n_, (k, t, yaw, tl, s) in enumerate(OUT[i]):
            if lod == 3 and n_ == 4: continue
            V, F, uv, N = LIB_[k][lod]; M = rot(math.radians(tl[0]), math.radians(tl[1]), 0) @ rot(0, 0, math.radians(yaw)) @ np.diag(s); n = N @ np.linalg.inv(M); F, uv = (F[:, ::-1], uv[:, ::-1]) if s[0] < 0 else (F, uv); parts.append([V @ M.T + np.array(t), F, uv, n / np.linalg.norm(n, axis=1, keepdims=True)])
        trees = [BVHTree.FromPolygons(p[0].tolist(), p[1].tolist()) for p in parts]; V, F, UV, N = [], [], [], []; b = 0
        for a, p in enumerate(parts):
            hid = np.array([q[2] < -.8 or any(inside(t, q, .03) for c, t in enumerate(trees) if c != a) for q in p[0]]); keep = ~hid[p[1]].all(1); f = p[1][keep]; u, inv = np.unique(f, return_inverse=True); V.append(p[0][u]); N.append(p[3][u]); F.append(inv.reshape(-1, 3) + b); UV.append(p[2][keep]); b += len(u)
        V, F, UV, N = map(np.concatenate, (V, F, UV, N)); V[:, 2] = np.maximum(V[:, 2], -.82); kx = WIDTH[i]; V[:, 0] *= kx; N[:, 0] /= kx; N /= np.linalg.norm(N, axis=1, keepdims=True); ob = rb.mesh_object(f'outcrop_v{i + 1}__lod{lod}', V, F, UV.reshape(-1, 2), None, mat); ob.data.normals_split_custom_set_from_vertices([tuple(x) for x in N]); out.append(ob)
    vertex_ao(out, rays=40, dist=1.6, floor=.38); return out


def finish():
    global LIB_
    import paint
    rb.reset(); threads(); load_blend(TMP + '/cliffs.blend'); d = np.load(TMP + '/cliffs_bake.npz'); res = {k: d[k] for k in ('color', 'normal', 'pos', 'wn', 'ao')}
    import rocks_field_finish as ff; dens = ff.density(bpy.data.objects['chunk0']) / ff.S * 2048; print('cliff density %.0f' % dens, flush=True); files = paint.write_set('cliffs', *paint.paint(res, d['ids'], dens, opts('')))
    mat = rb.pbr_material('RB_rock_cliff', *files); LIB_ = pieces(); out = []
    for i in range(5): o = assemble(i, mat); out += o; V = arrays(o[0]); print('outcrop', i + 1, [sum(len(p.vertices) - 2 for p in x.data.polygons) for x in o], V.min(0).round(2), V.max(0).round(2), flush=True)
    bpy.data.libraries.write(TMP + '/cliffs_done.blend', set(out)); rb.export_glb(TMP + '/cliffs.glb', out, quality=88)


if __name__ == '__main__':
    if 'finish' in sys.argv: finish()
    else: pairs, lows = build(); res, ids = bake(pairs, 2048, cage=.07, dist=.2); np.savez(TMP + '/cliffs_bake.npz', ids=ids, **res); bpy.data.libraries.write(TMP + '/cliffs.blend', set(lows)); print('saved')

"""Distance copies: solids are collapsed by Blender's decimator with their texture seams kept, alpha cards are thinned out and widened. Tint and normals come from the nearest point of the full mesh."""
from kit import *
CARDS = ('RB_thatch_fringe', 'RB_foliage')


def thin(p, keep, seed):
    """Keep a share of the cards of a part and widen the rest to cover for them."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    V, F = p['V'], p['T']; n = len(V); _, lab = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 0]], np.r_[F[:, 1], F[:, 2]])), (n, n)), False); used = np.unique(lab[F[:, 0]])
    if len(used) < 6: return p
    r = np.random.default_rng(seed); ok = np.zeros(lab.max() + 1, bool); ok[r.permutation(used)[:max(3, int(len(used) * keep))]] = True; k = ok[lab[F[:, 0]]]; m = np.zeros(n, bool); m[F[k]] = True; W = V.copy(); idx = np.where(m)[0]
    if (len(idx) % 2 == 0) and (idx[::2] + 1 == idx[1::2]).all(): c = (V[idx[::2]] + V[idx[1::2]]) / 2; W[idx[::2]] = c + (V[idx[::2]] - c) * min(1.7, keep ** -.62); W[idx[1::2]] = c + (V[idx[1::2]] - c) * min(1.7, keep ** -.62)      # left and right edge lie side by side in cards() and strips()
    new = np.zeros(n, int); new[idx] = np.arange(len(idx)); return {**p, 'V': W[idx], 'T': new[F[k]], 'U': p['U'][idx], 'N': p['N'][idx], 'C': p['C'][idx]}


def collapse(ps, ratio):
    """All parts of one material as one mesh, decimated."""
    import bpy
    from scipy.spatial import cKDTree
    V, U, N, C = (np.concatenate([p[k] for p in ps]) for k in 'VUNC'); o = np.cumsum([0] + [len(p['V']) for p in ps]); F = np.concatenate([p['T'] + a for p, a in zip(ps, o)]); tag = np.concatenate([np.full(len(p['V']), i) for i, p in enumerate(ps)])
    key = np.concatenate([np.round(V * 5e3).astype(np.int64), tag[:, None]], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); T = inv[F]; k = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T, F = T[k], F[k]
    me = bpy.data.meshes.new('lod'); me.vertices.add(len(first)); me.vertices.foreach_set('co', V[first].astype(np.float32).ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32)); me.update(calc_edges=True); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', U[F.ravel()].astype(np.float32).ravel())
    ob = bpy.data.objects.new('lod', me); bpy.context.scene.collection.objects.link(ob); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; d.use_collapse_triangulate = True; bpy.context.view_layer.update(); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = ev.to_mesh(); m.calc_loop_triangles(); L = np.zeros(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('loops', L); vi = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', vi); co = np.zeros(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', co); q = np.zeros(len(m.loops) * 2, np.float32); m.uv_layers[0].data.foreach_get('uv', q)
    P, Q = co.reshape(-1, 3)[vi[L]].astype(float), q.reshape(-1, 2)[L].astype(float); ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    A = P.reshape(-1, 3, 3); fn = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); g = np.linalg.norm(fn, axis=1) > 1e-10; P, Q = A[g].reshape(-1, 3), Q.reshape(-1, 3, 2)[g].reshape(-1, 2); fn = np.repeat(norm(fn[g]), 3, 0); _, i, near = cKDTree(np.concatenate([V, N * .04], 1)).query(np.concatenate([P, fn * .04], 1)), 0, 0; i = _[1]
    key = np.concatenate([np.round(P * 2e4), np.round(Q * 1e4), np.round(N[i] * 2.2)], 1).astype(np.int64); _, a, b = np.unique(key, axis=0, return_index=True, return_inverse=True); return dict(ps[0], V=P[a], U=Q[a], N=N[i][a], C=C[i][a], T=b.ravel().reshape(-1, 3))


def lod1(obs, ratio=.33):
    """Objects named like the originals; Obj.build(1) writes them as <key>__lod1."""
    out = []
    for o in obs:
        n = Obj(o.name); by = {}; [by.setdefault(p['mat'], []).append(p) for p in o.parts]
        for m, ps in by.items():
            if m.startswith(CARDS): n.parts += [thin(p, ratio, i) for i, p in enumerate(ps)]
            elif sum(len(p['T']) for p in ps) < 60: n.parts += ps
            else: n.parts.append(collapse(ps, ratio))
        out.append(n)
    return out

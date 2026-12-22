"""LOD chain, vertex AO and normals shared by all opaque ground assets."""
from scanlib import *


def arrays(ob):
    me = ob.data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); return V.reshape(-1, 3).astype(float)


def vertex_ao(obs, rays=48, dist=1.1, ground=True, floor=.42, tint=None, occl=None):
    """bake ambient occlusion (own mesh + optional occluders + ground plane z=0) to the point colour attribute"""
    D = fib(rays)
    for ob in obs:
        V = arrays(ob); F = [tuple(p.vertices) for p in ob.data.polygons]; T = [BVHTree.FromPolygons(V.tolist(), F)] + (occl or []); N = np.empty(len(V) * 3, np.float32); ob.data.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); ao = np.empty(len(V))
        for i, (p, n) in enumerate(zip(V, N)):
            d = D + n * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); hit = 0.; o = Vector((p + n * .015).tolist())
            for q in d:
                if ground and q[2] < 0 and p[2] > 0 and p[2] / -q[2] < dist: hit += (1 - p[2] / -q[2] / dist) * .8; continue
                best = min((h[3] for h in (t.ray_cast(o, Vector(q.tolist()), dist) for t in T) if h[0] is not None), default=None)
                if best is not None: hit += 1 - best / dist
            ao[i] = 1 - hit / len(d)
        ao = np.clip(floor + (1 - floor) * np.clip(ao * 1.12, 0, 1) ** 1.25, floor, 1); C = np.ones((len(V), 4), np.float32); C[:, :3] = ao[:, None] * (1 if tint is None else tint(V, ao))
        me = ob.data
        while me.color_attributes: me.color_attributes.remove(me.color_attributes[0])
        a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.ravel()); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0


def chain(lod0, key, targets, mat):
    """decimated LODs that keep lod0 uv; smooth shaded"""
    out = [lod0]; lod0.name = lod0.data.name = f'{key}__lod0'; lod0.data.materials.clear(); lod0.data.materials.append(mat)
    for i, t in enumerate(targets): o = decimated(lod0 if i == 0 else out[-1], f'{key}__lod{i + 1}', t); out.append(o)
    for o in out[1:]: transfer_normals(lod0, o)
    return out


def transfer_normals(src, dst):
    """LOD normals follow the detailed mesh, so that shading does not pop"""
    V = arrays(src); F = [tuple(p.vertices) for p in src.data.polygons]; N = np.empty(len(V) * 3, np.float32); src.data.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); t = BVHTree.FromPolygons(V.tolist(), F); W = arrays(dst); N2 = np.empty(len(W) * 3, np.float32); dst.data.vertices.foreach_get('normal', N2); N2 = N2.reshape(-1, 3); out = []
    for p, n0 in zip(W, N2):
        c, _, i, _ = t.find_nearest(Vector(p.tolist())); f = F[i]; w = np.array([1 / (np.linalg.norm(V[k] - np.array(c)) + 1e-4) for k in f]); n = (N[list(f)] * w[:, None]).sum(0) / w.sum(); n = n * .65 + n0 * .35; out.append(tuple(n / max(1e-6, np.linalg.norm(n))))
    dst.data.normals_split_custom_set_from_vertices(out)


def load_blend(path):
    with bpy.data.libraries.load(path) as (a, b): b.objects = list(a.objects)
    for o in b.objects: bpy.context.scene.collection.objects.link(o)
    return {o.name: o for o in b.objects}

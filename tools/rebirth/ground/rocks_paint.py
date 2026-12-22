"""paint + LODs for one baked stone set: rocks_paint.py boulders"""
from lods import *
import paint, importlib, time


def finish(name, matname, targets, size=2048):
    mod = importlib.import_module('rocks_' + name.split('_')[0]); rb.reset(); threads(); obs = load_blend(f'{TMP}/{name}.blend'); d = np.load(f'{TMP}/{name}_bake.npz'); ids = d['ids']; res = {k: d[k] for k in ('color', 'normal', 'pos', 'wn', 'ao')}; t = time.time()
    ar = 0.
    for o in obs.values(): V = arrays(o); F = np.array([tuple(p.vertices) for p in o.data.polygons]); T = V[F]; u = np.empty(len(F) * 6, np.float32); o.data.uv_layers.active.data.foreach_get('uv', u); U = u.reshape(-1, 3, 2); a3 = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); e1, e2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; a2 = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]); dens = np.median(np.sqrt(a2 / np.maximum(a3, 1e-12))) * size; break
    print(name, 'density %.0f px/m' % dens); maps = paint.paint(res, ids, dens, mod.opts(name)); files = paint.write_set(name, *maps); print('painted', round(time.time() - t, 1), flush=True)
    mat = rb.pbr_material(matname, *files); out = []
    for k in obs: c = chain(obs[k], k.replace('__lod0', ''), targets, mat); vertex_ao(c); out += c; print(k, [len(o.data.polygons) for o in c], flush=True)
    bpy.data.libraries.write(f'{TMP}/{name}_done.blend', set(out)); return out


if __name__ == '__main__':
    out = finish(sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(',')]); rb.export_glb(f'{TMP}/{sys.argv[1]}.glb', out, quality=88)

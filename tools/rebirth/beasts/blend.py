"""The three things Blender does better than a script: reduce, unwrap, pack."""
import bpy
import numpy as np


def _object(v, f, uv=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    me = bpy.data.meshes.new('m')
    me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, t)) for t in f])
    me.update()
    ob = bpy.data.objects.new('m', me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    if uv is not None:
        layer = me.uv_layers.new(name='uv')
        layer.data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    return ob


def _read(ob, uv=False):
    dep = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dep).to_mesh()
    v = np.empty(len(me.vertices)*3, np.float32)
    me.vertices.foreach_get('co', v)
    me.calc_loop_triangles()
    f = np.empty(len(me.loop_triangles)*3, np.int32)
    me.loop_triangles.foreach_get('vertices', f)
    if not uv:
        return v.reshape(-1, 3).astype(float), f.reshape(-1, 3)
    lo = np.empty(len(me.loop_triangles)*3, np.int32)
    me.loop_triangles.foreach_get('loops', lo)
    t = np.empty(len(me.loops)*2, np.float32)
    me.uv_layers[0].data.foreach_get('uv', t)
    return v.reshape(-1, 3).astype(float), f.reshape(-1, 3), t.reshape(-1, 2)[lo].reshape(-1, 3, 2).astype(float)


def lens(v, focus, back=False):
    """Radial magnification round each (centre, radius, gain): a region seen larger
    keeps more triangles when the whole is collapsed evenly."""
    for c, r, g in (reversed(focus) if back else focus):
        d = v-np.asarray(c)
        q = np.linalg.norm(d, axis=1)+1e-12
        t = np.linspace(0, max(q.max(), r*6)*1.05, 4000)
        s = t*(1+(g-1)*np.exp(-(t/r)**2))
        v = np.asarray(c)+d*((np.interp(q, s, t) if back else np.interp(q, t, s))/q)[:, None]
    return v


def reduce(v, f, target, focus=(), uv=None):
    """collapse to `target` triangles"""
    ob = _object(lens(v, focus)*10, f, uv)
    m = ob.modifiers.new('d', 'DECIMATE')
    m.ratio = min(1, target/len(f))
    got = _read(ob, uv is not None)
    return (lens(got[0]/10, focus, True), *got[1:])


def unwrap(v, f, scale, size, pad=5):
    """corner uvs (t,3,2). `scale` per vertex group is already in v: a region drawn
    larger gets more of the sheet."""
    import xatlas
    a = xatlas.Atlas()
    a.add_mesh(np.asarray(v, np.float32), np.asarray(f, np.uint32))
    c = xatlas.ChartOptions()
    c.max_cost, c.normal_seam_weight, c.normal_deviation_weight, c.max_iterations = 4., 2., 1.2, 4
    p = xatlas.PackOptions()
    p.padding, p.resolution, p.bilinear, p.bruteForce, p.rotate_charts = pad, size, True, True, True
    a.generate(chart_options=c, pack_options=p)
    _, idx, uv = a[0]
    assert len(idx) == len(f)
    k = max(a.width, a.height)/size
    return uv[idx].astype(float)*[a.width/size/k, a.height/size/k], a.chart_count

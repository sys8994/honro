"""collect the finished stone sets into rocks.glb and check them against the contract"""
from stone import *
from PIL import Image
SETS = {'boulders_a': 'RB_rock_boulder', 'boulders_b': 'RB_rock_boulder_b', 'slabs': 'RB_rock_slab', 'outcrops_a': 'RB_rock_outcrop', 'outcrops_b': 'RB_rock_outcrop_b', 'field': 'RB_rock_field'}
LIMIT = dict(boulder=(4000, 900, 260, 80), slab=(4000, 900, 260, 80), outcrop=(9000, 2000, 500, 120), drywall=(9000, 2500, 500), stepstone=(560, 160, 44), pebbles=(500, 120)); COUNT = dict(boulder=7, slab=3, outcrop=5, drywall=3, stepstone=3, pebbles=3)
OVER = .0795                                      # visible stone may stand this far outside the collision hull of the engine


def load_set(name):
    with bpy.data.libraries.load(f'{TMP}/{name}_done.blend') as (a, b): b.objects = list(a.objects)
    for o in b.objects: bpy.context.scene.collection.objects.link(o)
    return list(b.objects)


def clamp(o):
    """pull the last millimetres of moss and relief back to the hull limit (all vertices above ground, exact)"""
    V = arr(o)[0]; d = V @ HN.T - HD; k = d.argmax(1); e = np.where(V[:, 2] > -.03, np.maximum(d.max(1) - OVER, 0), 0); V = V - HN[k] * e[:, None]; n = len(o.data.loops) * 3; N = np.empty(n, np.float32); o.data.corner_normals.foreach_get('vector', N); o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); o.data.update(); o.data.normals_split_custom_set(N.reshape(-1, 3).tolist()); return float((V @ HN.T - HD).max(1)[V[:, 2] > -.03].max()), float(e.max())


def reduce(name, kind, size):
    """smaller copy of a finished map. Outcrops: the detail map of the engine brings the near relief, half the normal map is enough"""
    M = np.asarray(Image.open(f'{TMP}/{name}_{kind}.png').convert('RGB'), np.float32); k = M.shape[0] // size
    if k < 2: return
    M = M.reshape(size, k, size, k, 3).mean((1, 3))
    if kind == 'normal': M = M / 127.5 - 1; M = (M / np.linalg.norm(M, axis=-1, keepdims=True) + 1) * 127.5
    path = f'{TMP}/{name}_{kind}_{size}.png'; Image.fromarray(np.uint8(np.round(M))).save(path); image = bpy.data.images.load(path); image.colorspace_settings.name = 'Non-Color'
    for n in bpy.data.materials[SETS[name]].node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image.filepath.endswith(f'{name}_{kind}.png'): n.image = image


def agree(o):
    """a few faces of the decimated walls folded over: they follow the surface normal again, otherwise culling leaves dark holes"""
    me = o.data; V, F, _ = arr(o); C = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', C); C = C.reshape(-1, 3); N = np.zeros_like(V); N[F.ravel()] = C; assert np.abs(N[F.ravel()] - C).max() < .02, o.name
    T = V[F]; bad = np.flatnonzero((np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * N[F].mean(1)).sum(1) < 0); [me.polygons[int(i)].flip() for i in bad]; me.update(); set_normals(o, N); return len(bad)


def main():
    rb.reset(); obs = []
    for name in SETS: obs += load_set(name)
    for n in SETS: reduce(n, 'orm', 512)
    for n in ('outcrops_a', 'outcrops_b'): reduce(n, 'normal', 1024)
    for o in obs:
        if o.name.startswith('drywall') and o.name.endswith('lod1'): print(o.name, agree(o), 'faces turned')
    bpy.data.orphans_purge()
    for o in obs: o.data.name = 'm_' + o.name
    for o in obs: o.data.name = o.name
    obs.sort(key=lambda o: o.name); names = [o.name for o in obs]; assert len(set(names)) == len(names) and not any('.0' in n for n in names), names; box = {}
    for o in obs:
        key, lod = o.name.split('__lod'); fam = key.split('_v')[0]; lod = int(lod); assert len(o.data.polygons) <= LIMIT[fam][lod] and np.allclose(np.array(o.matrix_world), np.eye(4)), o.name; note = ''
        if fam in ('boulder', 'slab'): m, e = clamp(o); note = 'outside hull max %.3f (moved %.3f)' % (m, e); assert m < .081, o.name
        V, F, uv = arr(o); lo, hi = visible_box(V, F); b = np.concatenate([lo[:2], hi])
        if lod == 0: box[key] = b
        err = np.abs(b - box[key]).max(); assert err < .06, (o.name, err); c = np.empty(len(o.data.color_attributes[0].data) * 4, np.float32); o.data.color_attributes[0].data.foreach_get('color', c); assert c.min() >= .35 and c.max() <= 1.001, o.name; assert uv.min() >= -1e-4 and uv.max() <= 1.0001, o.name; o.data.validate(); print('%-20s %5d tris  x %.2f..%.2f  y %.2f..%.2f  z %.2f..%.2f  box error %.3f  %s  %s' % (o.name, len(F), V[:, 0].min(), V[:, 0].max(), V[:, 2].min(), V[:, 2].max(), -V[:, 1].max(), -V[:, 1].min(), err, o.data.materials[0].name, note))
    for f, n in COUNT.items(): assert sum(x.startswith(f + '_v') and x.endswith('lod0') for x in names) == n and sum(x.startswith(f + '_v') for x in names) == n * len(LIMIT[f]), f
    mats = {m.name for o in obs for m in o.data.materials}; assert mats == set(SETS.values()), mats
    out = next((a for a in sys.argv[1:] if a.endswith('.glb')), OUT + '/rocks.glb'); rb.export_glb(out, obs, quality=86); plain_floats(out); print(len(obs), 'objects', os.path.getsize(out) // 1024, 'KiB')


if __name__ == '__main__': main()

"""collect the finished stone sets into rocks.glb
option --game-hull: shift and squeeze boulder_* / slab_* from the round rings of the brief onto the elliptical, off-centre rings
that topview/src/cte/solid-scenery.mjs uses for collision (exact per height, a few seconds, no new bake)"""
from lods import *
# height, centre x, centre z, z radius / brief radius (glTF axes)
GAME = np.array([(-.04, -.08, -.08, .86 / 1.04), (.49, -.08, -.08, .90 / 1.12), (1.02, -.11, .02, .71 / .79), (1.48, -.26, .08, .22 / .19)])


def to_game_hull(o):
    V = arrays(o); N = np.empty(len(V) * 3, np.float32); o.data.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); cx, cz, k = (np.interp(V[:, 2], GAME[:, 0], GAME[:, i]) for i in (1, 2, 3))
    V[:, 0] += cx; V[:, 1] = V[:, 1] * k - cz; N[:, 1] /= k; N /= np.linalg.norm(N, axis=1, keepdims=True); o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); o.data.update(); o.data.normals_split_custom_set_from_vertices([tuple(n) for n in N])


rb.reset(); obs = []
for f in ('boulders_a', 'boulders_b', 'field', 'cliffs'): obs += list(load_blend(f'{TMP}/{f}_done.blend').values())
obs.sort(key=lambda o: o.name); names = [o.name for o in obs]; assert len(set(names)) == len(names) and not any('.0' in n for n in names), names
for o in obs:
    if '--game-hull' in sys.argv and o.name.startswith(('boulder', 'slab')): to_game_hull(o)
    o.data.validate()
mats = {m.name for o in obs for m in o.data.materials}; assert mats == {'RB_rock_boulder', 'RB_rock_slab', 'RB_rock_field', 'RB_rock_cliff'}, mats
out = next((a for a in sys.argv[1:] if a.endswith('.glb')), OUT + '/rocks.glb'); rb.export_glb(out, obs, quality=88); print(len(obs), 'objects')

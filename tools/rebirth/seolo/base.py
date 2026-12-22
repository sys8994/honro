"""Step 0: extract the CC0 male sculpt (levels 0-3) with a new seam-free face UV layout. Output work/hbm.npz (three.js axes, x centred)."""
from common import *
import bpy, bmesh
BLEND = f'{WORK}/hbm/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend'
if not os.path.exists(BLEND):
    import zipfile; zipfile.ZipFile(f'{SRC}/hbm.zip').extractall(f'{WORK}/hbm')
bpy.ops.wm.read_factory_settings(use_empty=True)
names = ['GEO-body_male_realistic', 'GEO-body_male_realistic.eye.L', 'GEO-body_male_realistic.eye.R']
with bpy.data.libraries.load(BLEND) as (a, b): b.objects = list(names)
b = bpy.data.objects[names[0]]; bpy.context.scene.collection.objects.link(b)
me = b.data; out = {}
CX = -2.264382690191269
fs = np.zeros(len(me.polygons), np.int32); me.attributes['.sculpt_face_set'].data.foreach_get('value', fs); out['fs'] = fs

# ---- choose the visible skin faces and unwrap them (source pose: x side, y back, z up)
co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
if abs(co[:, 0].mean()) > 1: co[:, 0] -= CX
cen = np.array([co[list(p.vertices)].mean(0) for p in me.polygons]); X, F, Z = abs(cen[:, 0]), -cen[:, 1], cen[:, 2]
uv0 = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv0); uv0 = uv0.reshape(-1, 2)
# old islands (union of faces sharing vertex+uv)
par = np.arange(len(me.polygons))
def find(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
seen = {}
for p in me.polygons:
    for l in p.loop_indices:
        k = (me.loops[l].vertex_index, *np.round(uv0[l] * 1e4).astype(int)); q = seen.setdefault(k, p.index)
        if q != p.index: par[find(p.index)] = find(q)
isl = np.array([find(i) for i in range(len(par))]); keep_small = {}
head = np.isin(fs, [2, 3, 4, 5, 7, 8, 17, 22]); inner = np.zeros(len(isl), bool)
for i in np.unique(isl[head]):
    m = isl == i; print('island', i, m.sum(), np.unique(fs[m]), cen[m].mean(0).round(3), cen[m].min(0).round(3), cen[m].max(0).round(3))
    if m.sum() < 260 and not np.isin(fs[m], [4, 5]).any(): inner |= m           # mouth bag
ear = np.isin(fs, [4, 5])
chest = (fs == 1) & (F > -.01) & (Z > 1.17) & (X < .135) | (fs == 1) & (Z > 1.36) & (X < .135)
skinH = head & ~inner | chest
hand = np.isin(fs, [9, 10, 11, 12, *range(64, 104)])
jaw = Z - (1.455 - .265 * (F - .14)); isface = (F > .030) & (jaw > -.010) & (Z < 1.662) & head & ~inner
scalp = head & ~inner & ~isface & (Z - 1.50 + .30 * (F + .03) > 0) & ((F < .06) | (Z > 1.6))
# region: 8 inner lips (flat dark patch), 1 face, 6 scalp, 7 neck + chest, 2/3 arm L/R, 4/5 ear L/R
region = np.where(skinH, 7, 0); region[isface] = 1; region[scalp] = 6; region[inner] = 8
region[hand & (cen[:, 0] > 0)] = 2; region[hand & (cen[:, 0] < 0)] = 3; region[ear] = np.where(cen[ear, 0] > 0, 4, 5)
# tiny leftover patches join their neighbours
nb = {}
for p in me.polygons:
    for v_ in p.vertices: nb.setdefault(v_, []).append(p.index)
for r in (7, 6, 1):
    todo = set(np.where(region == r)[0])
    while todo:
        c = {todo.pop()}; q = list(c)
        while q:
            for v_ in me.polygons[q.pop()].vertices:
                for f_ in nb[v_]:
                    if f_ in todo: todo.discard(f_); c.add(f_); q.append(f_)
        if len(c) < 40:
            o_ = [region[f_] for i in c for v_ in me.polygons[i].vertices for f_ in nb[v_] if region[f_] not in (r, 0, 8)]
            if o_ and r != 8: region[list(c)] = np.bincount(o_).argmax(); print('patch', r, len(c), '->', np.bincount(o_).argmax())
out['region'] = region
u0 = uv0.copy(); uvn = np.zeros_like(uv0)



bm2 = bmesh.new(); bm2.from_mesh(me); lay2 = bm2.faces.layers.int.new('orig')
for f in bm2.faces: f[lay2] = f.index
bmesh.ops.delete(bm2, geom=[f for f in bm2.faces if region[f.index] not in (1, 4, 5, 6, 7)], context='FACES'); bm2.normal_update()
for e in bm2.edges:
    m = (e.verts[0].co + e.verts[1].co) / 2; x = m.x - (CX if abs(m.x) > 1 else 0); r = {int(region[f[lay2]]) for f in e.link_faces}
    e.seam = len(r) > 1 or (abs(x) < 1e-3 and abs(e.verts[0].co.x - e.verts[1].co.x) < 2e-3 and r <= {7} and m.y > -.03 )
tmp = bpy.data.meshes.new('t'); bm2.to_mesh(tmp); to = bpy.data.objects.new('t', tmp); bpy.context.scene.collection.objects.link(to)
bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = to; to.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', iterations=60, margin=0.0)
bpy.ops.object.mode_set(mode='OBJECT')
tuv = np.zeros(len(tmp.loops) * 2); tmp.uv_layers[0].data.foreach_get('uv', tuv); tuv = tuv.reshape(-1, 2); orig = [d.value for d in tmp.attributes['orig'].data]
for p, o in zip(tmp.polygons, orig):
    ps = me.polygons[o]; vmap = {tmp.loops[l].vertex_index: l for l in p.loop_indices}
    # same corner order: bmesh keeps the loop start
    for a_, b_ in zip(ps.loop_indices, p.loop_indices): uvn[a_] = tuv[b_]
LS = np.array([p.loop_total for p in me.polygons]); LR = np.repeat(region, LS); hl = np.isin(LR, [2, 3]); uvn[hl] = uv0[hl]
# ---- pack: every island is scaled to a texel density (px/m at 2048) and placed by its top-left corner
LV = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', LV); st = np.r_[0, np.cumsum(LS)]
def area(P):
    P = np.c_[P, np.zeros((len(P), 3 - P.shape[1]))]; i = st[sel]; return np.linalg.norm(np.cross(P[i + 1] - P[i], P[i + 2] - P[i]), axis=1).sum()
PLACE = {1: (4100, 12, 12), 6: (1100, 1500, 12), 7: (1400, 12, 1294), 4: (3000, 1500, 640), 5: (3000, 1500, 940)}
P3 = co[LV]
for r, (dens, px, py) in PLACE.items():
    sel = np.where(region == r)[0]; m = LR == r
    k = dens / 2048 * np.sqrt(area(P3) / area(uvn)); u = uvn[m] * k; lo, hi = u.min(0), u.max(0)
    uvn[m] = u - [lo[0], hi[1]] + [px / 2048, 1 - py / 2048]; print('region', r, 'size px', ((hi - lo) * 2048).round())
uvn[LR == 8] = np.array([1488, 2048 - 700]) / 2048
# arms: old islands (palm, back, forearm, elbow part), left and right share the space
ARM = {}
for s_, r in ((1, 2), (-1, 3)):
    ids = [i for i in np.unique(isl[region == r])]; ids.sort(key=lambda i: (-(isl == i).sum(), cen[isl == i][:, 2].mean())); print('arm islands', [(int(((isl == i) & (region == r)).sum()), cen[isl == i].mean(0).round(3).tolist()) for i in ids])
    ARM[r] = ids
for r in (2, 3):
    for i, (dens, px, py) in zip(ARM[r], [(2300, 1000, 1250), (2300, 1420, 1250), (1300, 1000, 1790), (1500, 1420, 1720)] if (isl == ARM[r][0]).sum() == 368 else
                                 [(1300, 1000, 1790), (2300, 1000, 1250), (2300, 1520, 1250), (1500, 1520, 1760)]):
        sel = np.where((region == r) & (isl == i))[0]; m = np.repeat((region == r) & (isl == i), LS)
        k = dens / 2048 * np.sqrt(area(P3) / area(uvn)); u = uvn[m] * k; lo, hi = u.min(0), u.max(0); uvn[m] = u - [lo[0], hi[1]] + [px / 2048, 1 - py / 2048]
        print('arm', r, i, ((hi - lo) * 2048).round())
out['isl'] = isl
out['b0_newuv'] = uvn
me.uv_layers[0].data.foreach_set('uv', uvn.ravel().astype(np.float32))


def dump(o, key):
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh()
    v = np.zeros(len(m.vertices) * 3); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3); mw = np.array(o.matrix_world); v = v @ mw[:3, :3].T + mw[:3, 3]
    v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); v[:, 0] -= CX if v[:, 0].mean() < -1 else 0
    ls = np.array([p.loop_total for p in m.polygons]); li = np.zeros(len(m.loops), int); m.loops.foreach_get('vertex_index', li)
    uv = np.zeros(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', uv); out[key + '_v'] = v
    if (ls == 4).all(): out[key + '_q'] = li.reshape(-1, 4); out[key + '_uv'] = uv.reshape(-1, 4, 2)
    else: out[key + '_ls'] = ls; out[key + '_li'] = li; out[key + '_uvl'] = uv.reshape(-1, 2)
    e.to_mesh_clear(); print(key, len(v), v.min(0), v.max(0))


m = b.modifiers[0]; m.uv_smooth = 'NONE'
for k in range(4):
    m.levels = m.render_levels = k; b.update_tag(); bpy.context.view_layer.update(); dump(b, f'b{k}')
for s in 'LR':
    e = bpy.data.objects[f'{names[0]}.eye.{s}']; bpy.context.scene.collection.objects.link(e); dump(e, 'eye' + s)
np.savez(f'{WORK}/hbm.npz', **out)

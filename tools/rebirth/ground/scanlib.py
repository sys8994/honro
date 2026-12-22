"""Scan -> game stone helpers: load CC0 scans, warp them onto an envelope, decimate, unwrap, bake in Cycles."""
from common import *
import bpy, bmesh, math, time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import rb_common as rb
SCAN = WORK + '/scan'
_mats = {}


def threads():
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    s.cycles.use_denoising = False; s.render.image_settings.file_format = 'PNG'; s.cycles.transparent_max_bounces = 8; return s


def raw(asset):
    """dict name -> (V, F, loop uv) of every mesh of a scan, blender axes, world space; plus texture prefix"""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{SCAN}/{asset}/{asset}.gltf'); out = {}
    for o in [o for o in bpy.data.objects if o not in before]:
        if o.type == 'MESH':
            bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces)
            me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); out[o.name] = mesh_arrays(me)
        bpy.data.objects.remove(o)
    return out


def mesh_arrays(me):
    V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); F = np.empty(len(me.polygons) * 3, np.int32); me.polygons.foreach_get('vertices', F)
    uv = np.empty(len(me.loops) * 2, np.float32)
    if me.uv_layers: me.uv_layers.active.data.foreach_get('uv', uv)
    return V.reshape(-1, 3).astype(np.float64), F.reshape(-1, 3), uv.reshape(-1, 3, 2)


def components(V, F):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]]); n, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(V), len(V))), False); return n, l


def scan_material(asset, res='4k'):
    """emission material; which() switches the baked quantity"""
    if asset in _mats: return _mats[asset]
    m = bpy.data.materials.new('scan_' + asset); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, K = nt.nodes.new, nt.links.new
    c = N('ShaderNodeTexImage'); n = N('ShaderNodeTexImage')
    if asset:
        p = f'{SCAN}/{asset}/textures/{asset}_%s_{res}.jpg'; c.image = rb.load_image(p % 'diff'); n.image = rb.load_image(p % 'nor_gl', 'Non-Color')
    nm = N('ShaderNodeNormalMap'); K(n.outputs[0], nm.inputs['Color']); b = N('ShaderNodeBsdfDiffuse')
    if asset: K(nm.outputs[0], b.inputs['Normal'])
    geo = N('ShaderNodeNewGeometry'); pos = N('ShaderNodeVectorMath'); pos.operation = 'ADD'; pos.inputs[1].default_value = (10, 10, 10); K(geo.outputs['Position'], pos.inputs[0])
    wn = N('ShaderNodeVectorMath'); wn.operation = 'ADD'; wn.inputs[1].default_value = (2, 2, 2); K(nm.outputs[0] if asset else geo.outputs['Normal'], wn.inputs[0])
    ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 10; ao.inputs['Distance'].default_value = .25
    if asset: K(nm.outputs[0], ao.inputs['Normal'])
    gray = N('ShaderNodeRGB'); gray.outputs[0].default_value = (.2, .2, .2, 1)
    em = N('ShaderNodeEmission'); out = N('ShaderNodeOutputMaterial')
    def which(q):
        if q == 'normal': K(b.outputs[0], out.inputs[0]); return
        K({'color': c.outputs[0] if asset else gray.outputs[0], 'pos': pos.outputs[0], 'wn': wn.outputs[0], 'ao': ao.outputs['AO']}[q], em.inputs[0]); K(em.outputs[0], out.inputs[0])
    _mats[asset] = (m, which); return _mats[asset]


# ------------------------------------------------------------------ envelope warp
ENV = np.array([(0, 1.43), (.36, 1.37), (.79, 1.03), (1.12, .49), (1.04, -.04), (1.0, -.36), (0, -.42)])


def env_radius(D, c, prof=ENV):
    """distance from centre (0,0,c) along unit directions D to the surface of revolution"""
    h = np.hypot(D[:, 0], D[:, 1]); out = np.full(len(D), 1e9)
    for (r0, z0), (r1, z1) in zip(prof[:-1], prof[1:]):
        # solve t*h = r0 + s*dr, c + t*dz_ = z0 + s*dz
        dr, dz = r1 - r0, z1 - z0; det = h * -dz + dr * D[:, 2]; det = np.where(np.abs(det) < 1e-9, 1e-9, det)
        t = (r0 * -dz + dr * (z0 - c)) / det; s = (h * (z0 - c) - D[:, 2] * r0) / det; ok = (t > 0) & (s >= -1e-6) & (s <= 1 + 1e-6); out = np.where(ok & (t < out), t, out)
    return out


def faceted(D, c, prof, seed, n=13, cut=(.10, .21), sharp=26.):
    """envelope radius chiselled by random planes, stays within +.06/-.12 m of the envelope"""
    rng = np.random.default_rng(seed); S = fib(1500); Rs = env_radius(S, c, prof); R = env_radius(D, c, prof); acc = np.exp(-sharp * (R + .045)); i = np.arange(n) + .5
    z = 1 - 1.25 * i / n; a = i * 2.39996 + rng.uniform(0, 6); N = np.stack([np.sqrt(np.maximum(0, 1 - z * z)) * np.cos(a), np.sqrt(np.maximum(0, 1 - z * z)) * np.sin(a), z], 1) + rng.normal(0, .22, (n, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True)
    for k in N:
        h = (Rs * (S @ k)).max() - rng.uniform(*cut); q = D @ k; acc += np.exp(-sharp * np.where(q > .05, h / np.maximum(q, .05), 9))
    return np.clip(-np.log(acc) / sharp, R - .12, R + .06)


def fib(n):
    i = np.arange(n) + .5; z = 1 - 2 * i / n; r = np.sqrt(1 - z * z); a = i * math.pi * (3 - 5 ** .5); return np.stack([r * np.cos(a), r * np.sin(a), z], 1)


def star(V, F, D, c):
    t = BVHTree.FromPolygons(V.tolist(), F.tolist()); o = Vector((0, 0, c)); out = np.zeros(len(D))
    for i, d in enumerate(D):
        d = Vector(d.tolist()); h = t.ray_cast(o + d * 9, -d); out[i] = 9 - h[3] if h[0] is not None and h[3] < 9 else .3
    return out


def fit_envelope(V, F, seed, c=.42, kappa=7., relief=1., lim=(.10, .05), tilt=.22, prof=ENV, facet=True, **fk):
    """auto-place the scan so that it already matches the envelope, then remap its low-frequency radius onto it"""
    rng = np.random.default_rng(seed); D = fib(900); lo, hi = V.min(0), V.max(0); V = (V - (lo + hi) / 2) / (hi - lo) * 2; Re = env_radius(D, c, prof); best = None
    def xf(q):
        ax, ay, az = q[:3]; ca, sa, cb, sb, cc, sc = math.cos(ax), math.sin(ax), math.cos(ay), math.sin(ay), math.cos(az), math.sin(az)
        M = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]) @ np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]) @ np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]); return (V * q[3:6]) @ M.T + q[6:9]
    q = np.array([0, 0, rng.uniform(0, 6.28), 1.15, 1.15, 1.02, 0, 0, .48]); best = (9, q)
    Fd = F if len(F) < 9000 else F[::1]
    for it in range(60):
        s = .6 if it < 25 else .22; p = best[1] + rng.normal(0, 1, 9) * s * np.array([tilt, tilt, 0, .16, .16, .16, .10, .10, .12]); p[:2] = np.clip(p[:2], -tilt, tilt); p[3:6] = np.clip(p[3:6], .9, 1.6)
        e = np.std(np.log(star(xf(p), Fd, D[::3], c) / Re[::3])) + .3 * abs(np.mean(np.log(star(xf(p), Fd, D[::9], c) / Re[::9])))
        if e < best[0]: best = (e, p)
    P = xf(best[1]); D2 = fib(2200); Rs = star(P, F, D2, c); W = P - [0, 0, c]; r = np.linalg.norm(W, axis=1); d = W / r[:, None]; out = np.empty(len(r))
    for i in range(0, len(r), 2000): k = np.exp(kappa * (d[i:i + 2000] @ D2.T - 1)); out[i:i + 2000] = (k @ np.log(Rs)) / k.sum(1)
    R = faceted(d, c, prof, seed + 50, **fk) if facet else env_radius(d, c, prof); rel = r / np.exp(out); rel = (rel / np.median(rel)) ** relief; dev = R * (rel - 1); dev = np.where(dev > 0, lim[1] * np.tanh(dev / lim[1]), -lim[0] * np.tanh(-dev / lim[0]))
    # deep overhang vertices keep their order
    print('  fit err %.3f' % best[0], 'dev', np.round(np.percentile(dev, [2, 50, 98]), 3)); return d * (R + dev)[:, None] + [0, 0, c]


# collision hull of the stones: (height, radius) of the octagon rings, corners at multiples of 45 degrees, continued into the ground
RINGS = [(-.36, 1.0), (-.04, 1.04), (.49, 1.12), (1.02, .79), (1.48, .19)]


def hull_radius(D, c):
    from scipy.spatial import ConvexHull
    a = np.arange(8) * np.pi / 4; H = ConvexHull(np.concatenate([np.stack([r * np.cos(a), r * np.sin(a), 0 * a + z], 1) for z, r in RINGS])).equations; H = np.unique(H.round(9), axis=0); nd = D @ H[:, :3].T; num = -(H[:, 3] + H[:, 2] * c)
    return np.where(nd > 1e-6, num / np.maximum(nd, 1e-6), 1e9).min(1)


def limit(x, hi, lo):
    """identity near zero, never beyond +hi / -lo"""
    m = np.where(x > 0, hi, lo); return x / (1 + np.abs(x / m) ** 5) ** .2


def conform(V, F, c=.42, hi=.048, lo=.115, kappa=45., cap=(.080, .165)):
    """keep the broad shape within hi / lo of the collision hull; the small relief is carried along unchanged"""
    D = fib(5000); Rs = star(V, F, D, c); W = V - [0, 0, c]; r = np.linalg.norm(W, axis=1); d = W / r[:, None]; low = np.empty(len(r))
    for i in range(0, len(r), 2000): k = np.exp(kappa * (d[i:i + 2000] @ D.T - 1)); low[i:i + 2000] = (k @ np.log(Rs)) / k.sum(1)
    low = np.exp(low); Rh = hull_radius(d, c); q = r / low * (Rh + limit(low - Rh, hi, lo)) - Rh
    return d * (Rh + limit(q, *cap))[:, None] + [0, 0, c]


# ------------------------------------------------------------------ meshes
def to_object(name, V, F, uv=None, mat=None):
    ob = rb.mesh_object(name, V, F, None if uv is None else uv.reshape(-1, 2), None, mat); return ob


def cut_below(ob, z):
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_inner=True)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free(); ob.data.update()


def decimated(ob, name, tris, sym=False, depth=0):
    o = ob.copy(); o.data = ob.data.copy(); o.name = o.data.name = name; bpy.context.scene.collection.objects.link(o); n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old); me.name = name
        if len(me.polygons) > tris * 1.15 and depth < 3:      # stuck on tiny or folded faces: weld and go on
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=max(ob.dimensions) * .02 * (depth + 1)); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); q = decimated(o, name + '_', tris, sym, depth + 1); bpy.data.objects.remove(o); o = q; o.name = o.data.name = name
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o


def select(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]


def unwrap(ob, sectors=5, squash=None, top=.56, phase=0., closed=False):
    """few compact charts for a star-shaped stone: a cap (plus a floor if closed) and azimuth sectors; buried parts get little texture"""
    me = ob.data
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='UVMap'); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); W = V.reshape(-1, 3).copy()
    F = np.array([tuple(p.vertices) for p in me.polygons]); T = W[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); cen = T.mean(1); mid = (W.min(0) + W.max(0)) / 2
    ed = {}; adj = [[] for _ in F]
    for i, f in enumerate(F):
        for k in range(3): e = tuple(sorted((f[k], f[(k + 1) % 3]))); ed.setdefault(e, []).append(i)
    for fs in ed.values():
        if len(fs) == 2: adj[fs[0]].append(fs[1]); adj[fs[1]].append(fs[0])
    ns = n.copy()
    for _ in range(10): ns = ns + np.array([ns[a].sum(0) if a else 0 * ns[0] for a in adj]); ns /= np.maximum(np.linalg.norm(ns, axis=1, keepdims=True), 1e-9)
    az = (np.arctan2(cen[:, 1] - mid[1], cen[:, 0] - mid[0]) / math.tau + phase) % 1; lab = 2 + np.floor(az * sectors).astype(int); dz = cen - [mid[0], mid[1], W[:, 2].min() * .35 + W[:, 2].max() * .65 if not closed else mid[2]]; el = dz[:, 2] / np.maximum(np.linalg.norm(dz / ((W.max(0) - W.min(0)) / (W.max(0) - W.min(0)).max()), axis=1), 1e-6) / ((W[:, 2].max() - W[:, 2].min()) / (W.max(0) - W.min(0)).max()); lab[(el > top) | (ns[:, 2] > .93)] = 0
    if closed: lab[(el < -top) | (ns[:, 2] < -.93)] = 1
    for _ in range(14):
        new = lab.copy()
        for i, a in enumerate(adj):
            c = np.bincount(lab[a + [i]], minlength=2 + sectors); new[i] = c.argmax() if c.max() >= 2 else lab[i]
        if (new == lab).all(): break
        lab = new
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    for _ in range(4):                          # swallow small islands
        e = np.array([(i, j) for i, a in enumerate(adj) for j in a if lab[i] == lab[j]]); nc, cl = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(F),) * 2), False); sz = np.bincount(cl); ch = False
        for c in np.where(sz < len(F) * .035)[0]:
            fs = np.where(cl == c)[0]; nb = [lab[j] for i in fs for j in adj[i] if cl[j] != c]
            if nb: lab[fs] = np.bincount(nb).argmax(); ch = True
        if not ch: break
    if squash is not None: W[:, 2] = np.where(W[:, 2] < squash, squash + (W[:, 2] - squash) * .3, W[:, 2]); me.vertices.foreach_set('co', W.ravel())
    seam = {e for e, fs in ed.items() if len(fs) != 2 or lab[fs[0]] != lab[fs[1]]}; me.edges.foreach_set('use_seam', [tuple(sorted(e.vertices)) in seam for e in me.edges])
    select([ob]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004); bpy.ops.object.mode_set(mode='OBJECT'); me.vertices.foreach_set('co', V); me.update()


def pack(obs, scales=None, margin=.0012):
    """common texel density (times scales) and one packed 0..1 square"""
    select(obs); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for o, s in zip(obs, scales or [1] * len(obs)):
        L = o.data.uv_layers.active.data; a = np.empty(len(L) * 2, np.float32); L.foreach_get('uv', a); a = a.reshape(-1, 2); F = np.empty(len(o.data.polygons) * 3, np.int32); o.data.polygons.foreach_get('vertices', F); V = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', V)
        T = V.reshape(-1, 3)[F.reshape(-1, 3)]; ar3 = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); U = a.reshape(-1, 3, 2); e1, e2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; ar2 = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]); k = np.median(np.sqrt(ar3 / np.maximum(ar2, 1e-12)))
        a *= k * s; L.foreach_set('uv', a.ravel())
    select(obs); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=margin, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    cov = 0
    for o in obs:
        L = o.data.uv_layers.active.data; a = np.empty(len(L) * 2, np.float32); L.foreach_get('uv', a); U = a.reshape(-1, 3, 2); e1, e2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; cov += np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2
    print('uv coverage %.2f' % cov)


def bake(pairs, size, passes=('color', 'normal', 'pos', 'wn', 'ao'), samples=4, cage=.05, dist=.14):
    """pairs: (hi object, scan asset, low object). Returns dict of (size,size,3) arrays (row 0 = top) and an id map (-1 = empty)"""
    s = threads(); s.cycles.samples = samples; tm = bpy.data.materials.new('target'); tm.use_nodes = True; t = tm.node_tree.nodes.new('ShaderNodeTexImage'); tm.node_tree.nodes.active = t; res = {p: np.zeros((size, size, 3), np.float32) for p in passes}; ids = np.full((size, size), -1, np.int16)
    s.render.bake.use_selected_to_active = True; s.render.bake.cage_extrusion = cage; s.render.bake.max_ray_distance = dist; s.render.bake.margin = 0; s.render.bake.use_clear = True; s.render.bake.normal_space = 'TANGENT'
    img = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'; t.image = img; buf = np.empty(size * size * 4, np.float32); order = ['pos'] + [p for p in passes if p != 'pos']
    allo = list(bpy.context.scene.objects)
    for o in allo: o.hide_render = True
    for i, (hi, asset, lo) in enumerate(pairs):
        m, which = scan_material(asset); hi.data.materials.clear(); hi.data.materials.append(m); keep = list(lo.data.materials); lo.data.materials.clear(); lo.data.materials.append(tm); hi.hide_render = lo.hide_render = False
        tm_ = []
        for p in order:
            which(p); s.cycles.samples = {'ao': 3, 'pos': 1, 'wn': 2}.get(p, samples); t0 = time.time(); select([hi, lo]); bpy.ops.object.bake(type='NORMAL' if p == 'normal' else 'EMIT'); img.pixels.foreach_get(buf); a = buf.reshape(size, size, 4)[::-1]
            tm_.append(round(time.time() - t0, 1))
            if p == 'pos': mk = a[..., 0] > 1; q = a[..., :3] - 10 * (a[..., :3] > 0); ids[mk] = i
            else: q = a[..., :3] - (2 if p == 'wn' else 0)
            res[p][mk] = q[mk]
        hi.hide_render = lo.hide_render = True; lo.data.materials.clear(); [lo.data.materials.append(k) for k in keep]
        print('  baked', lo.name, int(mk.sum()), order, tm_, flush=True)
    bpy.data.images.remove(img); return res, ids


# ------------------------------------------------------------------ bedded schist: scan stone cut into tilted beds
SLAB_ENV = np.array([(0, 1.27), (.55, 1.23), (.86, 1.02), (1.13, .49), (1.04, -.04), (1.0, -.36), (0, -.42)])


def bed(ob, seed, dip=(.20, -.12), thick=(.10, .30), amp=.055):
    """subdivide the warped scan and break it into beds: recessed joints, stepped courses, a few vertical fractures"""
    r = np.random.default_rng(seed); bm = bmesh.new(); bm.from_mesh(ob.data)
    for _ in range(2): bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free(); me = ob.data; P = arrays_(me); N = np.empty(len(P) * 3, np.float32); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); n1, n2 = Noise(seed), Noise(seed + 5)
    s = P[:, 2] + P[:, 0] * dip[0] + P[:, 1] * dip[1] + .10 * (n1.fbm(P + 4, 1.3, 3) - .5) + .012 * (n2.fbm(P + 4, 9., 3) - .5); edges = [-1.]
    while edges[-1] < 2: edges.append(edges[-1] + r.uniform(*thick) ** 1.0 * (1 if r.random() < .7 else 1.6))
    edges = np.array(edges); k = np.searchsorted(edges, s) - 1; lo, hi = edges[k], edges[np.minimum(k + 1, len(edges) - 1)]; d = np.minimum(s - lo, hi - s); az = np.arctan2(P[:, 1], P[:, 0])
    # every bed is broken back differently around the stone
    br = n1.fbm(np.stack([np.cos(az) * 2.2 + 9, np.sin(az) * 2.2 + 9, k * 1.7], 1), 1., 3); off = r.uniform(-1, 1, len(edges))[k] * .5 + smooth(br, .42, .62) * -1.3 + .45; open_ = smooth(n2.fbm(P + 2, 2.4, 3), .36, .56)
    side = np.clip(1 - np.abs(N[:, 2]) * .9, .0, 1); x = off * amp * side - (.055 * np.exp(-(d / .014) ** 2) + .02 * np.exp(-(d / .05) ** 2)) * open_ * (.25 + .75 * side)
    f = np.abs(n1.fbm(np.stack([P[:, 0] * 1.4, P[:, 1] * 1.4, P[:, 2] * .35], 1) + 11, 1.2, 3) - .5); x -= .05 * np.exp(-(f / .012) ** 2) * side * smooth(n2.fbm(P + 8, 1.5, 2), .45, .6)
    out = np.stack([P[:, 0], P[:, 1], 0 * P[:, 0]], 1); out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), .25); out = out + .25 * N; out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6); P = P + out * x[:, None]; me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update(); return ob


def arrays_(me): V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); return V.reshape(-1, 3).astype(float)


def drop_crumbs(ob, frac=.02):
    """delete tiny loose parts left by cutting"""
    V, F, uv = mesh_arrays(ob.data); n, l = components(V, F)
    if n == 1: return ob
    c = np.bincount(l[F[:, 0]], minlength=n); keep = c >= c.max() * frac
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep[l[v.index]]], context='VERTS'); bm.to_mesh(ob.data); bm.free(); return ob


def warp_stone(V, F, seed, dims, p=2.8, kappa=6., lim=.10, cuts=7, flat_top=None):
    """put scan relief on a chiselled super-ellipsoid with half sizes dims; lim = relief limit as fraction of the smallest half size"""
    rng = np.random.default_rng(seed); lo, hi = V.min(0), V.max(0); q = rng.normal(0, 1, (3, 3)); q, _ = np.linalg.qr(q); q *= np.sign(np.linalg.det(q)); V = ((V - (lo + hi) / 2) / (hi - lo) * 2) @ q.T; D = fib(1600)
    Rs = star(V, F, D, 0.); r = np.linalg.norm(V, axis=1); d = V / r[:, None]; out = np.empty(len(r))
    for i in range(0, len(r), 2000): k = np.exp(kappa * (d[i:i + 2000] @ D.T - 1)); out[i:i + 2000] = (k @ np.log(Rs)) / k.sum(1)
    e = np.array(dims); sup = lambda u: ((np.abs(u) / e) ** p).sum(1) ** (-1 / p); m = e.min(); S = sup(D); acc = np.exp(-(3.2 / m) * sup(d))
    for k in range(cuts):
        n = rng.normal(0, 1, 3) / e; n /= np.linalg.norm(n); h = (S * (D @ n)).max() * rng.uniform(.78, .92); a = d @ n; acc += np.exp(-(3.2 / m) * np.where(a > .05, h / np.maximum(a, .05), 9))
    R = -np.log(acc) / (3.2 / m); rel = r / np.exp(out); dev = R * (rel / np.median(rel) - 1); L = lim * m; dev = L * np.tanh(dev / L); P = d * (R + dev)[:, None]
    if flat_top is not None: z = P[:, 2]; P[:, 2] = np.where(z > flat_top, flat_top + (z - flat_top) * .22, z)
    return P

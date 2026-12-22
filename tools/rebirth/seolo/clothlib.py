"""Pattern-based cloth: 2-D panels (metres) are triangulated, placed round the body, simulated and resampled at any density."""
from common import *
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt


def resample2(p, h, closed=False):
    """polyline resampled at spacing ~h, keeping both ends"""
    p = np.asarray(p, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; n = max(1, int(round(s[-1] / h)))
    t = np.linspace(0, s[-1], n + 1); return np.stack([np.interp(t, s, p[:, k]) for k in range(p.shape[1])], 1)


def spline(p, n=40):
    from scipy.interpolate import PchipInterpolator
    p = np.asarray(p, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return PchipInterpolator(s, p)(np.linspace(0, s[-1], n))


def inside(poly, p):
    a, b = poly, np.roll(poly, -1, 0); x, y = p[:, None, 0], p[:, None, 1]
    c = ((a[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / (b[:, 1] - a[:, 1] + 1e-30) + a[:, 0]); return c.sum(1) % 2 == 1


def triangulate(outline_segs, h, seed=0, fine=(), band=None):
    """outline_segs: list of (name, polyline) forming a closed counter-clockwise loop. Returns pts, tris, {name: vertex ids in order}.
    fine: edges with half the spacing; band = (v0, v1, spacing): denser points between two pattern heights"""
    B, ids = [], {}
    for name, seg in outline_segs:
        q = resample2(seg, h * .5 if name in fine else h); k = len(B); B += q[:-1].tolist(); ids[name] = list(range(k, k + len(q)))
    nb = len(B); ids = {k: [i % nb for i in v] for k, v in ids.items()}
    B = np.array(B); lo, hi = B.min(0), B.max(0)
    ys = np.arange(lo[1], hi[1], h * .866); P = [(x + (h / 2 if j % 2 else 0), y) for j, y in enumerate(ys) for x in np.arange(lo[0], hi[0] + h, h)]
    P = np.array(P); rng = np.random.default_rng(seed); P += rng.uniform(-.06, .06, P.shape) * h
    if band: v0, v1, g = band; ys = np.arange(v0, v1, g * 1.25); Q = np.array([(x + (g / 2 if j % 2 else 0), y) for j, y in enumerate(ys) for x in np.arange(lo[0], hi[0] + g, g)]); P = np.r_[P[(P[:, 1] < v0 - h * .3) | (P[:, 1] > v1 + h * .2)], Q]
    P = P[inside(B, P)]
    from scipy.spatial import cKDTree
    d = cKDTree(resample2(np.r_[B, B[:1]], h * .3)).query(P)[0]; P = P[d > np.where((P[:, 1] >= band[0]) & (P[:, 1] <= band[1]), band[2], h) * .55 if band else d > h * .55]
    A = np.r_[B, P]; e = [(i, (i + 1) % nb) for i in range(nb)]
    r = delaunay_2d_cdt([Vector(p) for p in A], e, [], 1, 1e-7); assert len(r[0]) == len(A), (len(r[0]), len(A))
    return A, np.array([t for t in r[2]]), ids


class Panel:
    """2-D sheet with a simulated 3-D position"""
    def __init__(self, name, segs, h, hlow=None):
        self.name, self.segs, self.h, self.hlow = name, segs, h, hlow or h * 2.4; self.uv, self.f, self.ids = triangulate(segs, h)
        self.pos = None

    def tree(self):
        return BVHTree.FromPolygons([(u, v, 0) for u, v in self.uv], self.f.tolist())

    def sample(self, q, vals):
        """barycentric interpolation of per-vertex vals at 2-D points q"""
        t = self.tree(); out = np.zeros((len(q), vals.shape[1])); uv = self.uv
        for i, p in enumerate(q):
            loc, _, k, _ = t.find_nearest(Vector((p[0], p[1], 0))); a, b, c = self.f[k]; A, B, C = uv[a], uv[b], uv[c]; L = np.array([loc.x, loc.y])
            d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); w1 = ((L[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (L[1] - A[1])) / d; w2 = ((B[0] - A[0]) * (L[1] - A[1]) - (L[0] - A[0]) * (B[1] - A[1])) / d
            out[i] = (1 - w1 - w2) * vals[a] + w1 * vals[b] + w2 * vals[c]
        return out

    def low(self, h=None):
        uv, f, ids = triangulate(self.segs, h or self.hlow, 3); return uv, f, ids, self.sample(uv, self.pos)


bl = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
unbl = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)


def simulate(pos, tris, rest=None, pin=None, colliders=(), frames=40, mass=.25, tension=20, shear=8, bend=1.2, damping=5, gap=.0035, self_gap=.003, quality=8, friction=8, sew=None, air=1., scale=5., pressure=0., gravity=1., shrink=0., selfcol=True, moves=None, log=''):
    """run the solver; everything is scaled up `scale` times for stable small distances. Returns final positions."""
    import time; t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; S = scale
    for i, (cv, cf, th) in enumerate(colliders):
        m = bpy.data.meshes.new(f'c{i}'); m.from_pydata((bl(cv) * S).tolist(), [], np.asarray(cf).tolist()); o = bpy.data.objects.new(f'c{i}', m); sc.collection.objects.link(o)
        o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = th * S; o.collision.thickness_inner = .02 * S; o.collision.cloth_friction = friction; o.collision.use_culling = True; o.collision.damping = .2
    m = bpy.data.meshes.new('cloth'); m.from_pydata((bl(pos) * S).tolist(), sew or [], np.asarray(tris).tolist()); o = bpy.data.objects.new('cloth', m); sc.collection.objects.link(o)
    o.shape_key_add(name='Basis')
    if rest is not None:
        k = o.shape_key_add(name='rest'); k.data.foreach_set('co', (bl(rest) * S).ravel()); k.value = 0
    mod = o.modifiers.new('cloth', 'CLOTH'); s = mod.settings
    if rest is not None: s.rest_shape_key = o.data.shape_keys.key_blocks['rest']
    if pin is not None:
        g = o.vertex_groups.new(name='pin')
        for w in np.unique(np.round(pin, 2)):
            if w > 0: g.add(np.where(np.round(pin, 2) == w)[0].tolist(), float(w), 'REPLACE')
        s.vertex_group_mass = 'pin'; s.pin_stiffness = 1.
    s.quality = quality; s.mass = mass; s.tension_stiffness = s.compression_stiffness = tension; s.shear_stiffness = shear; s.bending_stiffness = bend
    s.tension_damping = s.compression_damping = s.shear_damping = damping; s.bending_damping = .5; s.air_damping = air; s.effector_weights.gravity = gravity
    if shrink: s.shrink_min = shrink
    if pressure: s.use_pressure = True; s.uniform_pressure_force = pressure
    if sew: s.use_sewing_springs = True; s.sewing_force_max = 0
    c = mod.collision_settings; c.distance_min = gap * S; c.collision_quality = 4; c.use_self_collision = selfcol; c.self_distance_min = self_gap * S; c.self_friction = 5
    mod.point_cache.frame_start = 1; mod.point_cache.frame_end = frames + 1; sc.gravity = (0, 0, -9.81)
    out = np.zeros(len(pos) * 3)
    for f in range(1, frames + 2): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; e.vertices.foreach_get('co', out); r = unbl(out.reshape(-1, 3) / S)
    print(f'sim {log} {len(pos)} verts {frames} frames {time.time() - t0:.1f}s  move max {np.linalg.norm(r - pos, axis=1).max():.3f}', flush=True)
    return r


def smooth(v, f, n=5, a=.5, fix=None):
    from scipy.sparse import coo_matrix, diags
    e = np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]; A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v),) * 2).tocsr(); A = ((A + A.T) > 0).astype(float); L = diags(1 / np.maximum(A.sum(1).A1, 1)) @ A
    for _ in range(n):
        w = v + a * (L @ v - v)
        if fix is not None: w[fix] = v[fix]
        v = w
    return v


def decimate(v, f, n, keep=None):
    """fewer triangles for colliders (Blender collapse decimation); keep: vertex mask of the wanted region"""
    if keep is not None: f = f[keep[f].any(1)]
    u, i = np.unique(f, return_inverse=True); v = v[u]; f = i.reshape(-1, 3)
    bpy.ops.wm.read_factory_settings(use_empty=True); m = bpy.data.meshes.new('d'); m.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('d', m); bpy.context.scene.collection.objects.link(o)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, n / len(f)); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; e.calc_loop_triangles()
    return np.array([x.co[:] for x in e.vertices]), np.array([t.vertices[:] for t in e.loop_triangles])


def body():
    """posed body: original surface and a softened, slightly inflated one that carries the clothes"""
    b = np.load(f'{WORK}/body.npz'); v = b['v1'].copy(); f = quads_to_tris(b['q1']); s = smooth(v, f, 25, .6); return v, f, s + normals(s, f) * .005


def weld(panels, seams):
    """seams: [((panel, edge), (panel, edge), reverse)] -> alias table and offsets"""
    off = np.r_[0, np.cumsum([len(p.uv) for p in panels])]; par = np.arange(off[-1])
    def root(i):
        while par[i] != i: i = par[i]
        return i
    for (a, ea), (b, eb), rev in seams:
        A = np.array(panels[a].ids[ea]) + off[a]; B = np.array(panels[b].ids[eb]) + off[b]; B = B[::-1] if rev else B; assert len(A) == len(B), (ea, eb, len(A), len(B))
        for i, j in zip(A, B): i, j = root(i), root(j); par[max(i, j)] = min(i, j)
    return np.array([root(i) for i in range(off[-1])]), off


class Garment:
    """panels welded into one simulated mesh"""
    def __init__(self, panels, seams=()):
        self.P = panels; al, self.off = weld(panels, seams); F = al[np.concatenate([p.f + o for p, o in zip(panels, self.off)])]
        used = np.unique(F); idx = np.full(len(al), -1); idx[used] = np.arange(len(used)); self.F, self.full, self.used = idx[F], idx[al], used
        self.R = np.concatenate([np.c_[p.uv, np.zeros(len(p.uv))] for p in panels])[used]

    def pack(self, per_panel):
        """per-panel vertex data -> welded (mean over seam partners)"""
        a = np.concatenate(per_panel).astype(float); a = a[:, None] if a.ndim == 1 else a; s = np.zeros((len(self.used), a.shape[1])); c = np.zeros(len(self.used)); np.add.at(s, self.full, a); np.add.at(c, self.full, 1); s /= c[:, None]; return s if per_panel[0].ndim > 1 else s[:, 0]

    def unpack(self, X):
        Y = X[self.full]; return [Y[a:b] for a, b in zip(self.off[:-1], self.off[1:])]


def save_sim(name, G, Y): np.savez(f'{WORK}/sim_{name}.npz', Y=Y, F=G.F, full=G.full, off=G.off)
def shape(v, name): return cinch(_shape(v, name)) if name in ('robe', 'skirt', 'trousers') else _shape(v, name)
def _shape(v, name):
    """silhouette pass shared by every layer after the drape: narrow waist, flared sides and back, slim hidden thighs, and a front skirt
    that lies a finger's breadth in front of the trousers (so it rests on the thighs when he sits and never catches a knee)"""
    from scipy.interpolate import PchipInterpolator as Pc
    x, y, z = v.T; Y_ = [.50, .58, .70, .85, .93, 1.0, 1.09, 1.17, 1.24, 1.31, 1.40]; sx = Pc(Y_, [1.27, 1.22, 1.10, .985, .905, .865, .865, .895, .955, 1., 1.])(np.clip(y, .5, 1.4)); sz = Pc(Y_, [1.38, 1.32, 1.17, 1.04, .985, .94, .925, .945, .98, 1., 1.])(np.clip(y, .5, 1.4)); o = v.copy()
    if name == 'skirt':
        a = np.arctan2(x, z + .004); amp = .062 * smoothstep(1.02, .66, y); w = np.sin(10 * a + .8 * np.sin(2 * a + .4) + .5) * .62 + np.sin(17 * a + 1.1 * np.sin(3 * a)) * .26 + np.sin(5 * a + 1.9) * .30; w = np.sign(w) * abs(w) ** .8; r = 1 + amp * w; sf = np.minimum(sz, 1.); fr = smoothstep(-.02, .10, z); sz = np.where(sz > 1, 1 + (sz - 1) * .60, sz) * (1 - fr) + sf * fr; o[:, 0] = x * (1 + (sx - 1) * np.where(sx > 1, 1 - .45 * fr, 1)) * r; o[:, 2] = (z + .004) * sz * r - .004; return under_quiver(bunch(rest_front(o), 1.018, .014, .0050, 1.028))
    sx, sz = np.minimum(sx, 1), np.where(sz > 1, 1, sz); fade = 1 - smoothstep(.185, .285, abs(x)); k = np.sign(x) * np.minimum(abs(x), .17); o[:, 0] += k * (sx - 1) * fade; o[:, 2] += (z + .004) * (sz - 1) * fade
    if name == 'trousers':        # slimmer where the skirt hides them, a centimetre less over the front of the knee
        x, y, z = o.T; s = np.sign(x); ax, az = np.interp(y, [.50, .85, 1.0], [.142, .100, .085]) * s, np.interp(y, [.50, .90], [.012, .005]); q = 1 - .27 * smoothstep(.555, .69, y); o = np.stack([ax + (x - ax) * (q * .5 + .5), y, az + (z - az) * q], 1); o[:, 2] -= .011 * np.exp(-((y - .545) / .085) ** 2) * smoothstep(.02, .10, z)
    return under_quiver(bunch(o, SASH[1] + .027, .015, .0060, SASH[1] + .017)) if name == 'robe' else o


QB, QT, QZ = np.array([.124, .938]), np.array([-.172, 1.455]), (-.146, .054)          # quiver on the back: bottom and mouth (x, y); depth of its back face z = QZ[0] + QZ[1] * t
def under_quiver(v):
    """the quiver presses the cloth flat below it"""
    d = QT - QB; L2 = d @ d; q = v[:, :2] - QB; t = q @ d / L2; l = abs(q @ np.array([d[1], -d[0]])) / L2 ** .5; k = smoothstep(.090, .048, l) * smoothstep(-.10, .02, t) * smoothstep(1.10, .98, t) * (v[:, 2] < -.02); lim = QZ[0] + QZ[1] * t + .0025; o = v.copy(); o[:, 2] += np.maximum(lim - v[:, 2], 0) * k; return o


_waist = {}
SASH = (1.038, 1.160)                                                                       # lower and upper edge of the sash
sash_dy = lambda a: .006 * np.sin(a) + .004 * np.sin(2 * a + 1)
def waist_ref():
    """smooth radius of the cinched waist (heights, angles, radius): the cloth is pressed onto it, the sash lies on it"""
    if not _waist:
        from scipy.ndimage import gaussian_filter
        L = [(_shape(np.load(f'{WORK}/sim_{n}.npz')['Y'], n), np.load(f'{WORK}/sim_{n}.npz')['F']) for n in ('robe', 'skirt')]; k = [abs(v[:, 0]) < .215 for v, f in L]; T = [bvh(v, f[m[f].all(1)]) for (v, f), m in zip(L, k)]; ys = np.linspace(1.02, 1.21, 12); an = np.linspace(-np.pi, np.pi, 73)[:-1]; R = np.zeros((len(ys), len(an)))
        for i, y in enumerate(ys):
            for j, a in enumerate(an):
                d = np.array([np.sin(a), 0, np.cos(a)]); c = np.array([0, y, -.004]); h = [t.ray_cast(Vector(c + d * .5), Vector(-d), .5) for t in T]; R[i, j] = max([.5 - x[3] for x in h if x[0] is not None] + [.05])
        R = np.percentile(np.stack([np.roll(R, k, 1) for k in range(-3, 4)]), 45, axis=0); _, bf, B = body(); B = _shape(B, 'body'); m = (abs(B[:, 0]) < .21) & (B[:, 1] > .9) & (B[:, 1] < 1.35); tb = bvh(B, bf[m[bf].all(1)]); Rb = np.array([[(lambda h: 0. if h[0] is None else .5 - h[3])(tb.ray_cast(Vector(np.array([np.sin(a), 0, np.cos(a)]) * .5 + [0, y, -.004]), Vector([-np.sin(a), 0, -np.cos(a)]), .5)) for a in an] for y in ys])
        R = np.maximum(gaussian_filter(R, (1.2, 1.8), mode=('nearest', 'wrap')), gaussian_filter(Rb, (.8, 1.2), mode=('nearest', 'wrap')) + .0065); R = gaussian_filter(R, (.8, 1.2), mode=('nearest', 'wrap')); _waist['r'] = (ys, np.r_[an, np.pi], np.c_[R, R[:, :1]])
    return _waist['r']


def cinch(v):
    from scipy.interpolate import RegularGridInterpolator as RG
    ys, an, R = waist_ref(); x, y, z = v[:, 0], v[:, 1], v[:, 2] + .004; a, r = np.arctan2(x, z), np.hypot(x, z); yy = y - sash_dy(a); k = smoothstep(SASH[0] - .014, SASH[0] + .003, yy) * smoothstep(SASH[1] + .014, SASH[1] - .003, yy) * (abs(x) < .215)
    if not k.any(): return v
    lim = RG((ys, an), R)(np.stack([np.clip(y, ys[0], ys[-1]), a], 1)); r2 = r + np.minimum(lim - r, 0) * k; o = v.copy(); o[:, 0], o[:, 2] = r2 * np.sin(a), r2 * np.cos(a) - .004; return o


def bunch(v, y0, w, h, edge):
    """small gathered folds where the sash bites into the cloth: a soft roll beside the sash, pulled in below it"""
    x, y, z = v.T; a, r = np.arctan2(x, z + .004), np.hypot(x, z + .004); f = 1 - smoothstep(.17, .21, abs(x)); n = .55 + .30 * np.sin(23 * a + 2.0 * np.sin(3 * a + 1)) + .25 * np.sin(41 * a + 1.7 * np.sin(5 * a)) + .15 * np.sin(7 * a + 2)
    inside = smoothstep(edge, edge + .02 * np.sign(edge - y0), y); d = h * np.exp(-((y - y0) / w) ** 2) * n * f - .004 * inside * f; o = v.copy(); o[:, 0] += np.sin(a) * d; o[:, 2] += np.cos(a) * d; return o


_hull = {}
def front_hull():
    """radius of a sheet stretched over the front of both trouser legs, per (height, angle)"""
    if not _hull:
        from scipy.spatial import ConvexHull
        from scipy.ndimage import gaussian_filter
        t = _shape(np.load(f'{WORK}/sim_trousers.npz')['Y'], 'trousers'); ys = np.linspace(.48, 1.04, 57); an = np.radians(np.arange(-100, 101, 4)); R = np.zeros((len(ys), len(an))); d = np.stack([np.sin(an), np.cos(an)], 1)
        for i, y in enumerate(ys):
            p = t[abs(t[:, 1] - y) < .012][:, [0, 2]] + [0, .004]; h = p[ConvexHull(p).vertices]; e = np.roll(h, -1, 0) - h; n = np.stack([e[:, 1], -e[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); c = (n * h).sum(1); q = d @ n.T; R[i] = np.where(q > 1e-6, c / np.maximum(q, 1e-6), 9).min(1)
        _hull['t'] = (ys, an, gaussian_filter(R, (2, 1), mode='nearest'))
    return _hull['t']


def rest_front(v):
    from scipy.interpolate import RegularGridInterpolator as RG
    from scipy.spatial import cKDTree
    ys, an, R = front_hull(); x, y, z = v[:, 0], v[:, 1], v[:, 2] + .004; a, r = np.arctan2(x, z), np.hypot(x, z); h = RG((ys, an), R)(np.stack([np.clip(y, ys[0], ys[-1]), np.clip(a, an[0], an[-1])], 1))
    q = np.c_[a * .17, y]; t = cKDTree(q); rest = np.array([r[i].min() for i in t.query_ball_point(q, .030)]); mean = np.array([r[i].mean() for i in t.query_ball_point(q, .055)])        # lowest layer and mean surface nearby
    stack = np.clip(r - rest, 0, .020); fold = np.clip(r - mean, -.014, .014); new = h + .0150 + .62 * stack + .45 * fold; sag = .034 * np.exp(-(x / .045) ** 2) * smoothstep(.90, .70, y); new = new - sag; k = smoothstep(np.radians(82), np.radians(46), abs(a)) * smoothstep(1.03, .95, y); r2 = r * (1 - k) + new * k; o = v.copy(); o[:, 0], o[:, 2] = r2 * np.sin(a), r2 * np.cos(a) - .004; return o


def gathers(p):
    """13 gathers of each trouser leg above the boot rim: relief -.62 (valley) .. .38 (ridge), fading out upwards; direction away from the leg"""
    s = np.where(p[..., 0] > 0, 1., -1.); d = np.stack([p[..., 0] * s - .170, p[..., 2] + .012], -1); y = p[..., 1]; a, r = np.arctan2(d[..., 0], d[..., 1]), np.hypot(d[..., 0], d[..., 1]); w = 13 * a + .9 * np.sin(2 * a + 1) + .7 * np.sin(5 * a) + 1.2 * np.sin(3 * a) * smoothstep(.36, .43, y)
    d = d / np.maximum(r, 1e-6)[..., None]; k = .55 + .45 * np.sin(3 * a + 2) ** 2; return (abs(np.sin(w / 2)) ** .75 - .62) * smoothstep(.328, .346, y) * smoothstep(.40 + .07 * k, .365, y), np.stack([d[..., 0] * s, 0 * y, d[..., 1]], -1)


def load_sim(name, raw=False):
    d = np.load(f'{WORK}/sim_{name}.npz'); return (d['Y'] if raw or name == 'sleeves' else shape(d['Y'], name)), d['F']
def slim_side(v, pat):
    """the torso half of the robe stays close to the ribs below the armpit, as if a gusset took the slack: no wing sticks out when the arm lifts.
    pat = pattern coordinates (u across, v up) of the same vertices"""
    import robe
    y = v[:, 1]; k = smoothstep(.022, -.012, robe.armhole(pat)) * smoothstep(1.345, 1.285, y) * smoothstep(1.10, 1.15, y); x0 = .120; X = np.interp(y, [1.15, 1.17, 1.20, 1.24, 1.28, 1.34], [.158, .165, .180, .190, .201, .225]); ax = abs(v[:, 0]); e = np.maximum(ax - x0, 0); w = X - x0
    nx = np.where(ax > x0, x0 + w * (1 - np.exp(-e / w)), ax); u = np.clip((nx - x0) / w, 0, 1); Z = .124 * np.sqrt(np.clip(1 - u ** 2.4, .02, 1)) + .002; z = v[:, 2] + .004; nz = np.where(ax > x0, np.clip(z, -Z, Z), z)
    o = v.copy(); o[:, 0] += (np.sign(v[:, 0]) * nx - v[:, 0]) * k; o[:, 2] += (nz - z) * k; return o
def outward(v, tree, gap):
    """move points that are inside or too close to a surface"""
    o = v.copy()
    for i, p in enumerate(v):
        h = tree.find_nearest(Vector(p)); q, n = np.array(h[0]), np.array(h[1]); s = (p - q) @ n
        if s < gap: o[i] = p + n * (gap - s)
    return o
def bvh(v, f): return BVHTree.FromPolygons([tuple(p) for p in np.asarray(v).tolist()], np.asarray(f).tolist())
def fix_winding(P, X, centre):
    """make panel triangles face away from a centre function"""
    for p, x in zip(P, X):
        c = x[p.f].mean(1); n = np.cross(x[p.f[:, 1]] - x[p.f[:, 0]], x[p.f[:, 2]] - x[p.f[:, 0]])
        if ((c - centre(c)) * n).sum() < 0: p.f = p.f[:, ::-1]

"""Geometry kit for the flora set: splines, tubes with stitched rings, bent leaf cards, fast mesh creation.

Everything is authored in the game's axes (three.js: x right, y up, z towards the viewer) and converted to Blender
axes only in `make_object`.
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib'))
import numpy as np
import bpy
import rb_common as rb

WORK = os.path.join(rb.SRC, 'work/flora')
TEX = os.path.join(WORK, 'tex')
OUTDIR = os.path.join(rb.ASSETS, 'flora')
os.makedirs(TEX, exist_ok=True)
UP = np.array([0., 1., 0.])


# --- small maths -----------------------------------------------------------------------------------------------------
def V(*a): return np.array(a, float)
def unit(v, axis=-1):
    v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=axis, keepdims=True), 1e-9)
def lerp(a, b, t): return a + (b - a) * t
def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rot(v, axis, ang):
    """Rodrigues rotation, broadcasting over leading axes."""
    v, k = np.asarray(v, float), unit(axis); c, s = np.cos(ang), np.sin(ang)
    c, s = (np.asarray(q)[..., None] if np.ndim(q) else q for q in (c, s))
    return v * c + np.cross(k, v) * s + k * (k * v).sum(-1, keepdims=True) * (1 - c)
def perp(d, ref=UP):
    """A unit vector perpendicular to d, as horizontal as possible."""
    s = np.cross(np.broadcast_to(ref, np.shape(d)), d)
    bad = np.linalg.norm(s, axis=-1) < 1e-4
    if np.any(bad): s = np.where(bad[..., None], np.cross(np.broadcast_to([1., 0, 0], np.shape(d)), d), s)
    return unit(s)


class Noise1:
    """Smooth random function of one variable (sum of sines), about ±1."""
    def __init__(s, rng, octaves=4, base=1.):
        k = np.arange(octaves); s.f = base * 1.83 ** k * rng.uniform(.8, 1.2, octaves); s.p = rng.uniform(0, 6.283, octaves); s.a = .62 ** k; s.a /= s.a.sum()
    def __call__(s, x): return (np.sin(np.asarray(x, float)[..., None] * s.f * 6.283 + s.p) * s.a).sum(-1)


def spline(points, n=None, step=None):
    """Centripetal-ish Catmull-Rom through points, resampled to equal arc length. Returns (n,k)."""
    P = np.asarray(points, float)
    if len(P) == 2: Q = lerp(P[0], P[1], np.linspace(0, 1, 32)[:, None])
    else:
        d = np.maximum(np.linalg.norm(np.diff(P[:, :3], axis=0), axis=1) ** .5, 1e-6); t = np.r_[0, np.cumsum(d)]
        from scipy.interpolate import CubicHermiteSpline
        m = np.empty_like(P); m[1:-1] = (P[2:] - P[:-2]) / (t[2:] - t[:-2])[:, None]
        m[0] = (P[1] - P[0]) / d[0] * 1.5 - m[1] * .5; m[-1] = (P[-1] - P[-2]) / d[-1] * 1.5 - m[-2] * .5
        Q = CubicHermiteSpline(t, P, m)(np.linspace(0, t[-1], 24 * len(P)))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q[:, :3], axis=0), axis=1))]
    if n is None: n = max(2, int(round(s[-1] / step)) + 1)
    u = np.linspace(0, s[-1], n)
    return np.stack([np.interp(u, s, Q[:, k]) for k in range(Q.shape[1])], 1)


def tangents(P):
    t = np.gradient(P, axis=0) if len(P) > 2 else np.repeat((P[-1] - P[0])[None], len(P), 0); return unit(t)


def frames(P, ref=None):
    """Rotation-minimising frames along a polyline: tangent, side, bi."""
    T = tangents(P); s = perp(T[0]) if ref is None else unit(ref - T[0] * np.dot(ref, T[0])); S = [s]
    for i in range(1, len(P)):
        s = s - T[i] * np.dot(s, T[i]); s = unit(s); S.append(s)
    S = np.array(S); return T, S, np.cross(T, S)


# --- mesh accumulation -------------------------------------------------------------------------------------------------
class Mesh:
    """Triangle soup with per-vertex position, normal, uv, colour and per-face material slot."""
    def __init__(s): s.v, s.n, s.uv, s.c, s.f, s.m, s.count = [], [], [], [], [], [], 0
    def add(s, v, n, uv, c, f, mat=0):
        v = np.asarray(v, float); k = len(v); f = np.asarray(f, int).reshape(-1, 3)
        c = np.broadcast_to(np.asarray(c, float), (k, 3))
        s.v.append(v); s.n.append(unit(n)); s.uv.append(np.asarray(uv, float)); s.c.append(c); s.f.append(f + s.count); s.m.append(np.full(len(f), mat)); s.count += k
        return slice(s.count - k, s.count)
    def merge(s, o, mat=None):
        if o.count:
            V, N, U, C, F, M = o.arrays(); s.add(V, N, U, C, F, 0); s.m[-1] = M if mat is None else np.full(len(F), mat)
    def arrays(s):
        return tuple(np.concatenate(a) for a in (s.v, s.n, s.uv, s.c, s.f, s.m))
    @property
    def tris(s): return sum(len(f) for f in s.f)


def fast_mesh(name, v, f, uv=None, normals=None, colors=None, extra=None):
    """Triangles → bpy mesh in blender axes via foreach_set (v, normals already in blender axes)."""
    me = bpy.data.meshes.new(name); f = np.asarray(f, np.int32); nf = len(f)
    me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel())
    me.loops.add(nf * 3); me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(nf); me.polygons.foreach_set('loop_start', np.arange(nf, dtype=np.int32) * 3)
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uv, np.float32)[f.ravel()].ravel())
    for k, a in {**({'Color': colors} if colors is not None else {}), **(extra or {})}.items():
        at = me.color_attributes.new(k, 'FLOAT_COLOR', 'POINT'); a = np.asarray(a, np.float32)
        at.data.foreach_set('color', np.concatenate([a, np.ones((len(a), 4 - a.shape[1]), np.float32)], 1).ravel())
    if colors is not None: me.color_attributes.render_color_index = 0; me.color_attributes.active_color_index = 0
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(nf, bool))
    if normals is not None: me.normals_split_custom_set_from_vertices(np.asarray(normals, np.float32))
    return me


def make_object(name, mesh, materials):
    v, n, uv, c, f, m = mesh.arrays()
    a, b, d = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    keep = np.linalg.norm(np.cross(b - a, d - a), axis=1) > 1e-10
    f, m = f[keep], m[keep]
    bl = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
    me = fast_mesh(name, bl(v), f, uv, bl(n), np.clip(c, 0, 1))
    for k in materials: me.materials.append(k)
    me.polygons.foreach_set('material_index', m.astype(np.int32)); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    print(f'{name}: {len(f)} tris, min {v.min(0).round(2)}, max {v.max(0).round(2)}')
    return ob


# --- tubes ---------------------------------------------------------------------------------------------------------------
def stitch(a0, na, b0, nb):
    """Triangles between ring a (na segments, na+1 vertices) and ring b (nb segments)."""
    out, i, j = [], 0, 0
    while i < na or j < nb:
        if j >= nb or (i < na and (i + 1) / na <= (j + 1) / nb + 1e-9 and not (na < nb and (j + 1) / nb <= (i + 1) / na - 1e-9)):
            out.append((a0 + i, a0 + i + 1, b0 + j)); i += 1
        else: out.append((a0 + i, b0 + j + 1, b0 + j)); j += 1
    return out


def tube(P, R, sides, v0=0., vscale=1., vcoord=None, u0=0., twist=0., color=(1, 1, 1), radial=None, mesh=None, mat=0, ref=None, cap=True, usize=1., horizontal=0., post=None):
    """Loft along P (n,3) with radii R (n). `sides`: int or per-ring array. radial(theta, i) -> radius multiplier.
    color: rgb or fn(points (k,3), ring index) -> (k,3). `horizontal` 0..1 flattens rings to the ground plane.
    post(ring points, centre, i) -> points: last word on every ring (branch collars)."""
    P = np.asarray(P, float); n = len(P); R = np.broadcast_to(np.asarray(R, float), (n,)); sides = np.broadcast_to(np.asarray(sides, int), (n,))
    T, S, B = frames(P, ref)
    if np.any(horizontal):
        h = np.broadcast_to(np.asarray(horizontal, float), (n,))[:, None]
        T = unit(lerp(T, UP, h)); s0 = ref if ref is not None else V(1, 0, 0); S = unit(s0 - T * (T * s0).sum(1, keepdims=True)); B = np.cross(T, S)
    arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    vv = v0 + arc * vscale if vcoord is None else np.asarray(vcoord, float)
    rings, starts, k = [], [], 0; uv, col = [], []
    for i in range(n):
        th = np.linspace(0, 2 * np.pi, sides[i] + 1); r = R[i] * (radial(th, i) if radial else 1.)
        d = np.cos(th)[:, None] * S[i] + np.sin(th)[:, None] * B[i]
        ring = P[i] + d * np.reshape(r, (-1, 1)); rings.append(ring if post is None else post(ring, P[i], i)); starts.append(k); k += len(th)
        uv.append(np.stack([u0 - th / (2 * np.pi) * usize + twist * vv[i], np.full(len(th), vv[i])], 1))
    v = np.concatenate(rings); uv = np.concatenate(uv)
    # normals from the surface itself so displacement and taper shade correctly
    f = []
    for i in range(n - 1): f += stitch(starts[i], sides[i], starts[i + 1], sides[i + 1])
    f = np.array(f)
    if cap:
        v = np.concatenate([v, (P[-1] + T[-1] * R[-1] * .6)[None]]); uv = np.concatenate([uv, [[u0 - .5 * usize, vv[-1] + R[-1]]]])
        f = np.concatenate([f, [(starts[-1] + j, starts[-1] + j + 1, len(v) - 1) for j in range(sides[-1])]])
    nr = np.zeros_like(v); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for q in range(3): np.add.at(nr, f[:, q], fn)
    for i in range(n):      # weld the uv seam
        a, b = starts[i], starts[i] + sides[i]; nr[a] = nr[b] = nr[a] + nr[b]
    nr = unit(nr)
    ring_of = np.concatenate([np.full(sides[i] + 1, i) for i in range(n)] + ([[n - 1]] if cap else []))
    c = color(v, ring_of) if callable(color) else color
    m = mesh if mesh is not None else Mesh()
    sl = m.add(v, nr, uv, c, f, mat)
    return m, sl


# --- leaf cards ------------------------------------------------------------------------------------------------------------
def card(mesh, p, along, side, w, l, cell, bend=0., fold=0., nu=1, nv=2, flip=False, normal_fn=None, color_fn=None, mat=1, curl=0., base=0., front=None):
    """Curved card. Starts at p (minus base*l), runs `along` for l with width w. `cell` = (u0, v0, u1, v1) with v0 at the twig root.
    bend: total downward turn (radians) along the length, fold: half-angle of a V fold / cross curvature.
    front: direction the front faces look to (default: along the normals). Shaders that flip back faces then light the usual view correctly."""
    along = unit(along); side = unit(side - along * np.dot(side, along)); nrm = np.cross(side, along)
    ts, us = np.linspace(0, 1, nv + 1), np.linspace(-1, 1, nu + 1)
    pts, uv, q = [], [], np.array(p, float) - along * base * l
    ang = 0.; pos = q.copy(); seg = l / nv
    for i, t in enumerate(ts):
        a = -bend * (t - .15); d = rot(along, side, a); nn = rot(nrm, side, a)
        if i: pos = pos + rot(along, side, -bend * (t - .5 / nv - .15)) * seg
        for u in us:
            cu = abs(u) * np.sin(fold); pts.append(pos + side * u * w * .5 * np.cos(fold * abs(u)) - nn * cu * w * .5 + nn * curl * w * u * (t - .5))
            uu = (1 - u) * .5 if flip else (u + 1) * .5
            uv.append((lerp(cell[0], cell[2], uu), lerp(cell[1], cell[3], t)))
    pts = np.array(pts); f = []
    for i in range(nv):
        for j in range(nu):
            a = i * (nu + 1) + j; b, c, d = a + 1, a + nu + 2, a + nu + 1
            f += [(a, b, c), (a, c, d)] if (i + j) % 2 == 0 else [(a, b, d), (b, c, d)]
    f = np.array(f); g = np.cross(pts[f[:, 1]] - pts[f[:, 0]], pts[f[:, 2]] - pts[f[:, 0]]).sum(0)
    n = normal_fn(pts, unit(g)) if normal_fn else np.repeat(unit(g)[None], len(pts), 0)
    if np.dot(n.mean(0) if front is None else front, g) < 0: f = f[:, ::-1]
    T = np.repeat(ts, nu + 1)
    mesh.add(pts, n, uv, color_fn(pts, T) if color_fn else (1, 1, 1), f, mat)


def tex(name): return os.path.join(TEX, name + '.webp')


def material(name, stem, rough=.9, normal_scale=1., alpha=None, orm=True, normal=True, specular=None):
    """alpha = cutoff: exported as alphaMode MASK (the exporter recognises 1 - (alpha < cutoff)).
    specular: factor on the dielectric highlight, exported as KHR_materials_specular."""
    m = rb.pbr_material(name, tex(stem + '_color'), tex(stem + '_normal') if normal else None, tex(stem + '_orm') if orm else None, rough=rough,
                        normal_scale=normal_scale, alpha_clip=alpha, double=alpha is not None)
    if specular is not None: m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .5 * specular
    if alpha is not None:
        nt = m.node_tree; sock = nt.nodes['Principled BSDF'].inputs['Alpha']; src = sock.links[0].from_socket
        lt, sub = nt.nodes.new('ShaderNodeMath'), nt.nodes.new('ShaderNodeMath'); lt.operation, sub.operation = 'LESS_THAN', 'SUBTRACT'
        lt.inputs[1].default_value = alpha; sub.inputs[0].default_value = 1.
        nt.links.new(src, lt.inputs[0]); nt.links.new(lt.outputs[0], sub.inputs[1]); nt.links.new(sub.outputs[0], sock)
    return m


# --- shared by the plants ------------------------------------------------------------------------------------------------------
def smooth_normals(v, f):
    """Area-weighted vertex normals, welded across uv seams (vertices at the same place)."""
    n = np.zeros_like(v); g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for q in range(3): np.add.at(n, f[:, q], g)
    _, i = np.unique(np.round(v, 5), axis=0, return_inverse=True); i = i.ravel(); m = np.zeros((i.max() + 1, 3)); np.add.at(m, i, n); return unit(m[i])


class Limb:
    """A piece of wood as a chain of discs: signed distance to its surface, for joints and checks."""
    def __init__(s, P, R):
        from scipy.spatial import cKDTree
        s.P, s.R = np.asarray(P, float), np.broadcast_to(np.asarray(R, float), (len(P),)); s.T = tangents(s.P); s.tree = cKDTree(s.P)
    def sd(s, p):
        d, i = s.tree.query(np.asarray(p, float)); return d - s.R[i], i


def coverage(v, uv, f, alpha, texel, px, views=8, pitches=(6, 38), rng_seed=1):
    """Mean area (m2) a masked mesh covers on screen at `px` pixels per metre. alpha: (n,n) atlas alpha of `texel` texels per uv unit.
    Imitates the runtime: box-filtered mip level, then the cut at .40 after the shader's 1 + .22 * level gain."""
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; e1, e2 = uv[f[:, 1]] - uv[f[:, 0]], uv[f[:, 2]] - uv[f[:, 0]]; ta = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2 * texel ** 2
    lev = np.clip(np.log2(np.sqrt(ta / np.maximum(ar, 1e-9)) / px), 0, 7); rng = np.random.default_rng(rng_seed); n = np.maximum(3, np.ceil(ar * px * px * 3.2)).astype(int); t = np.repeat(np.arange(len(f)), n); r1, r2 = np.sqrt(rng.uniform(size=len(t))), rng.uniform(size=len(t)); w = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[..., None]
    P = a[t] * w[:, 0] + b[t] * w[:, 1] + c[t] * w[:, 2]; U = uv[f[:, 0]][t] * w[:, 0] + uv[f[:, 1]][t] * w[:, 1] + uv[f[:, 2]][t] * w[:, 2]; L = np.round(lev).astype(int)[t]; keep = np.zeros(len(t), bool); mip = alpha
    for k in range(8):
        if k: mip = (mip[::2, ::2] + mip[1::2, ::2] + mip[::2, 1::2] + mip[1::2, 1::2]) / 4
        m = L == k; q = U[m] % 1; s_ = len(mip); keep[m] = mip[np.clip(((1 - q[:, 1]) * s_).astype(int), 0, s_ - 1), np.clip((q[:, 0] * s_).astype(int), 0, s_ - 1)] * (1 + min(k, 5) * .22) > .40
    P = P[keep]; out = []
    for e in np.radians(pitches):
        for i in range(views):
            y = 2 * np.pi * (i + .3) / views; r = V(np.cos(y), 0, -np.sin(y)); d = V(np.sin(y) * np.cos(e), np.sin(e), np.cos(y) * np.cos(e)); u = np.cross(d, r); X = np.stack([P @ r, P @ u], 1) * px; X = np.floor(X - X.min(0)).astype(int) if len(X) else X.astype(int)
            out.append(len(np.unique(X[:, 0] * 100003 + X[:, 1])) / px ** 2 if len(X) else 0.)
    return float(np.mean(out))

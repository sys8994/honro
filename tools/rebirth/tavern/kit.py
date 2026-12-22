"""Geometry kit: numpy generators for hand-made things. Blender axes (x right, y back, z up; the front of a frame is -y).
Every generator returns (V, F, UV) with F an (m,3|4) array or a list of such arrays; UVs are per vertex."""
import ctypes, json, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE + '/../lib')
from strand import WORK
import rb_common as rb

TX = WORK + '/tex/'
CELL = {}
for _n in ('foliage', 'weave', 'onggi'):
    if os.path.exists(TX + _n + '.json'): CELL[_n] = json.load(open(TX + _n + '.json'))


# ---------- maths ----------
def frame(x, simy, z, r):
    """Local → Blender world. Rotation r is three.js rotation.y; local front is -y."""
    c, s = np.cos(r), np.sin(r); M = np.eye(4)
    M[:3, :3] = [[c, -s, 0], [s, c, 0], [0, 0, 1]]; M[:3, 3] = (x, -simy, z)
    return M


def T(x=0, y=0, z=0): M = np.eye(4); M[:3, 3] = (x, y, z); return M


def rot(axis, a):
    c, s = np.cos(a), np.sin(a); M = np.eye(4); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[axis]
    M[i, i] = M[j, j] = c; M[i, j] = -s; M[j, i] = s; return M


def scl(x, y=None, z=None): return np.diag([x, x if y is None else y, x if z is None else z, 1.])


def xform(M, V): V = np.asarray(V, float); return V @ M[:3, :3].T + M[:3, 3]


def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def _h(ix, iy, iz, s):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + iz.astype(np.int64) * 2147483647 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; n = ((n ^ (n >> 16)) * 2246822519) & 0xffffffff
    return ((n ^ (n >> 13)) & 0xffffff) / 0xffffff


def noise(P, f=1., seed=0, oct=1):
    """Value noise in -1..1 at points (n,3)."""
    P = np.atleast_2d(np.asarray(P, float)); out = 0; amp = 1; tot = 0
    if P.shape[1] < 3: P = np.concatenate([P, np.zeros((len(P), 3 - P.shape[1]))], 1)
    for o in range(oct):
        Q = P * f * 2 ** o + 17.3 * o + 1000; i = np.floor(Q); t = Q - i; t = t * t * t * (t * (t * 6 - 15) + 10); v = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    w = (t[:, 0] if dx else 1 - t[:, 0]) * (t[:, 1] if dy else 1 - t[:, 1]) * (t[:, 2] if dz else 1 - t[:, 2])
                    v = v + w * _h(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz, seed + o * 31)
        out = out + amp * (v * 2 - 1); tot += amp; amp *= .5
    return out / tot


def spline(pts, n):
    """Catmull-Rom through pts, n samples."""
    p = np.asarray(pts, float)
    if len(p) == 2: return p[0] + (p[1] - p[0]) * np.linspace(0, 1, n)[:, None]
    p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 3 - 1e-9, n); i = t.astype(int); u = (t - i)[:, None]
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)


# ---------- generators ----------
def grid_faces(nu, nv, flip=False):
    """Quads of an nu×nv vertex lattice (index = i*nv + j)."""
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = (i * nv + j).ravel()
    q = np.stack([a, a + nv, a + nv + 1, a + 1], 1); return q[:, ::-1] if flip else q


def tube(path, rad, sides=8, uv=1.5, off=(0, 0), caps=True, ell=None, lump=0., seed=0, mode='wood', twist=0., up=None):
    """Swept tube. mode 'wood': v along (grain); 'rope': u along in rope lengths, v in the rope trim row."""
    p = np.asarray(path, float); n = len(p); rad = np.broadcast_to(np.asarray(rad, float), (n,))
    d = norm(np.gradient(p, axis=0)); ref = np.array(up if up is not None else ((0, 0, 1.) if abs(d[0, 2]) < .9 else (1., 0, 0)))
    a = norm(np.cross(d[0], ref)[None])[0]; A = [a]
    for k in range(1, n): a = a - d[k] * a.dot(d[k]); a = a / max(np.linalg.norm(a), 1e-9); A.append(a)
    A = np.array(A); B = np.cross(d, A); th = np.linspace(0, 2 * np.pi, sides + 1); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    ca, sa = np.cos(th + twist * 0), np.sin(th); e = (1, 1) if ell is None else ell
    V = p[:, None] + rad[:, None, None] * (A[:, None] * (ca * e[0])[None, :, None] + B[:, None] * (sa * e[1])[None, :, None])
    if lump:
        f = 1 + lump * noise(V[:, :-1].reshape(-1, 3), .35 / max(rad.mean(), 1e-3), seed, 2).reshape(n, sides); f = np.concatenate([f, f[:, :1]], 1)
        V = p[:, None] + (V - p[:, None]) * f[..., None]
    if mode == 'wood':
        U = np.stack([np.broadcast_to(th / (2 * np.pi) * 2 * np.pi * rad.mean() / uv + off[0], (n, sides + 1)), np.broadcast_to((L / uv + off[1])[:, None], (n, sides + 1))], -1)
    else:
        u0, v0, u1, v1 = CELL['weave']['rope']; U = np.stack([np.broadcast_to((L / uv + off[0])[:, None], (n, sides + 1)), np.broadcast_to(v0 + (v1 - v0) * th / (2 * np.pi), (n, sides + 1))], -1)
    V = V.reshape(-1, 3); U = U.reshape(-1, 2); F = [grid_faces(n, sides + 1, True)]
    if caps:
        for k, flip in ((0, True), (n - 1, False)):
            r = np.arange(sides) + k * (sides + 1); c = len(V); q = V[r]; V = np.concatenate([V, q, [p[k]]])
            w = np.concatenate([(q - p[k]) @ np.stack([A[k], B[k]], 1), [[0, 0]]]) / uv + off if mode == 'wood' else np.repeat(U[k * (sides + 1)][None], sides + 1, 0)
            U = np.concatenate([U, w]); m = c + sides; i = np.arange(sides); t = np.stack([c + i, c + (i + 1) % sides, np.full(sides, m)], 1); F.append(t[:, ::-1] if flip else t)
    return V, F, U


def plank(L, W, H, seg=3, bev=.006, wob=.004, seed=0, uv=1.5, off=None, end=.004, taper=0., cup=0.):
    """Hand-hewn beam/board along local x, centred at the origin; bevelled, slightly uneven. Grain runs along x."""
    r = np.random.default_rng(seed); off = r.random(2) if off is None else off
    b = min(bev, W * .45, H * .45); w, h = W / 2, H / 2
    ring = np.array([(-w + b, -h), (w - b, -h), (w, -h + b), (w, h - b), (w - b, h), (-w + b, h), (-w, h - b), (-w, -h + b), (-w + b, -h)])
    per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))])
    xs = np.concatenate([[-L / 2, -L / 2 + end], np.linspace(-L / 2, L / 2, seg + 1)[1:-1], [L / 2 - end, L / 2]]); n = len(xs)
    V = np.zeros((n, 9, 3)); V[..., 0] = xs[:, None]; V[..., 1:] = ring
    s = np.ones(n); s[0] = s[-1] = 1 - 2 * end / max(min(W, H), 1e-3) * .8; V[..., 1:] *= s[:, None, None]
    if taper: V[..., 1:] *= (1 - taper * (xs / L + .5))[:, None, None]
    if wob:
        q = V[:, :-1].reshape(-1, 3); nn = np.stack([noise(q * (1, 3, 3) + seed * 3.1, 2.2, seed + k, 2) for k in (1, 2)], 1) * wob
        nn[:, 0] += noise(q * (1, 0, 0) + seed, 1.2, seed + 5) * wob * 1.5; nn = nn.reshape(n, 8, 2); V[..., 1:] += np.concatenate([nn, nn[:, :1]], 1)
    if cup: V[..., 2] -= cup * (1 - (V[..., 1] / w) ** 2)
    U = np.stack([np.broadcast_to(per / uv + off[0], (n, 9)), np.broadcast_to((xs / uv + off[1])[:, None], (n, 9))], -1)
    F = [grid_faces(n, 9)[:, ::-1]]; V = V.reshape(-1, 3); U = U.reshape(-1, 2)
    for k, flip in ((0, False), (n - 1, True)):
        c = len(V); q = V[k * 9:k * 9 + 8]; V = np.concatenate([V, q]); U = np.concatenate([U, q[:, 1:] / uv + off]); f = c + np.array([[0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5]]); F.append(f if flip else f[:, ::-1])
    return V, F, U


def beam(p0, p1, W, H, roll=0., **k):
    """Plank from p0 to p1; W is horizontal, H vertical (before roll)."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); d = p1 - p0; L = np.linalg.norm(d); d /= L
    z = np.array((0, 0, 1.)) if abs(d[2]) < .95 else np.array((0, 1., 0)); y = norm(np.cross(z, d)[None])[0]; z = np.cross(d, y)
    if roll: y, z = y * np.cos(roll) + z * np.sin(roll), z * np.cos(roll) - y * np.sin(roll)
    V, F, U = plank(L, W, H, **k); return V @ np.stack([d, y, z]) + (p0 + p1) / 2, F, U


_ico = {}
def icosphere(f):
    """Geodesic sphere of frequency f: 20·f² triangles."""
    if f in _ico: return _ico[f]
    t = (1 + 5 ** .5) / 2; B = norm(np.array([(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]))
    FF = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; V, F = [], []
    for a, b, c in FF:
        k = {}
        for i in range(f + 1):
            for j in range(f + 1 - i): k[i, j] = len(V); V.append((B[a] * (f - i - j) + B[b] * i + B[c] * j) / f)
        for i in range(f):
            for j in range(f - i):
                F.append((k[i, j], k[i + 1, j], k[i, j + 1]))
                if i + j < f - 1: F.append((k[i + 1, j], k[i + 1, j + 1], k[i, j + 1]))
    V = norm(np.array(V)); u, inv = np.unique(np.round(V, 6), axis=0, return_inverse=True); _ico[f] = (norm(u), inv.ravel()[np.array(F)]); return _ico[f]


def boxuv(V, F, uv, off=(0, 0)):
    """Dominant-axis projection; splits vertices where the axis changes."""
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vn = np.zeros_like(V)
    for k in range(F.shape[1]): np.add.at(vn, F[:, k], fn)
    ax = np.argmax(np.abs(norm(vn[F].sum(1))) * (1, 1, .92), 1); key = F * 3 + ax[:, None]; u, inv = np.unique(key, return_inverse=True); inv = inv.reshape(F.shape)
    v, a = u // 3, u % 3; P = V[v]; U = np.where((a == 0)[:, None], P[:, [1, 2]], np.where((a == 1)[:, None], P[:, [0, 2]], P[:, [0, 1]])) / uv + np.asarray(off) + a[:, None] * .37
    return P, inv, U


def stone(size, seed, sub=3, cuts=10, rough=.055, square=.62, uv=.8):
    """Field stone: rounded block, a few split faces, fine lumps. size = full extents, 20·sub² triangles."""
    r = np.random.default_rng(seed); V, F = icosphere(sub); P = V.copy()
    m = np.abs(P).max(1, keepdims=True); P = P * (1 - square) + P / m * square * .86
    for k in range(cuts):
        n = r.normal(size=3); n /= np.linalg.norm(n); d = r.uniform(.56, .88); ex = np.maximum(0, P @ n - d); P -= np.outer(ex * .95, n)
    P = P * (1 + rough * 1.6 * noise(P + seed * 7.7, 1.3, seed, 1) + rough * noise(P + seed, 3.4, seed + 3, 2))[:, None]
    P = (P - (P.max(0) + P.min(0)) / 2) / (P.max(0) - P.min(0)) * np.asarray(size, float)
    return boxuv(P, F, uv, r.random(2))


def lathe(prof, sides=24, wob=.0, seed=0, u=(0, 1), v=None, close=True):
    """Revolve (r, z) profile. UV: u around, v by height (or v range list per point)."""
    p = np.asarray(prof, float); n = len(p); th = np.linspace(0, 2 * np.pi, sides + 1); R = np.broadcast_to(p[:, :1], (n, sides + 1)).copy()
    if wob: w = noise(np.stack([np.cos(th[:-1]) * 1.1 + seed, np.sin(th[:-1]) * 1.1, th[:-1] * 0], 1), 1., seed); w = np.append(w, w[0]); R = R * (1 + wob * w)
    V = np.stack([R * np.cos(th), R * np.sin(th), np.broadcast_to(p[:, 1:2], (n, sides + 1))], -1).reshape(-1, 3)
    if v is None: v = (p[:, 1] - p[:, 1].min()) / max(1e-6, np.ptp(p[:, 1]))
    U = np.stack([np.broadcast_to(u[0] + (u[1] - u[0]) * th / (2 * np.pi), (n, sides + 1)), np.broadcast_to(np.asarray(v, float)[:, None], (n, sides + 1))], -1).reshape(-1, 2)
    return V, grid_faces(n, sides + 1, True), U


def sheet(P, U, flip=False): nu, nv = P.shape[:2]; return P.reshape(-1, 3), grid_faces(nu, nv, flip), U.reshape(-1, 2)


def cells(V, F, U, name, su=1., sv=None):
    """Remap metric UVs into a u-tiling weave row that repeats every sv in v: split quads must not cross a row, so v is mirrored."""
    u0, v0, u1, v1 = CELL['weave'][name]; w = U[:, 1] / (sv or {'mat': .125}.get(name, .25)); w = np.abs((w + 1) % 2 - 1); e = .004
    return V, F, np.stack([U[:, 0] / su, v0 + e + (v1 - v0 - 2 * e) * w], 1)


def crock(geo, row, nu=1., du=0.):
    """Put a surface with v in 0..1 on one row of the crockery atlas; u repeats."""
    u0, v0, u1, v1 = CELL['onggi'][row]; return geo[0], geo[1], np.stack([geo[2][:, 0] * nu + du, v0 + (v1 - v0) * np.clip(geo[2][:, 1], 0, 1)], 1)


def crock_flat(geo, row, tile=.10):
    """The same for metric UVs of small boxes and tubes: v is folded back and forth inside the row."""
    v = np.abs((geo[2][:, 1] / tile + 1) % 2 - 1); return crock((geo[0], geo[1], np.stack([geo[2][:, 0], v], 1)), row)


# ---------- assembly ----------
MATS = {}
# material → texture set, tone (glTF base-colour factor), normal strength, roughness factor. The tone carries how dark a thing IS;
# vertex colours are divided by it, so that they only hold unevenness and occlusion and stay near 1 on open surfaces.
LOOK = {
    'RB_thatch_straw': ('thatch', (1., 1., 1.), 1., 1.), 'RB_thatch_fringe': ('foliage', (1., 1., 1.), 1., 1.), 'RB_thatch_weave': ('weave', (.94, .86, .76), 1., 1.),
    'RB_wood_old': ('wood', (.97, .86, .75), 1., 1.), 'RB_wood_smoked': ('wood', (.60, .50, .42), 1., .95), 'RB_wood_lacquer': ('wood', (.40, .205, .135), .55, .62),
    'RB_plaster_mud': ('plaster', (.97, .92, .86), 1.1, 1.), 'RB_plaster_earth': ('plaster', (.66, .57, .49), 1.1, 1.), 'RB_plaster_soot': ('plaster', (.27, .22, .19), 1.1, 1.),
    'RB_plaster_char': ('plaster', (.14, .118, .106), 1.1, 1.),
    'RB_rock_field': ('rock', (.90, .87, .82), 1.1, 1.), 'RB_ceramic_onggi': ('onggi', (1., 1., 1.), 1., 1.), 'RB_cloth_hemp': ('cloth', (1., .98, .94), 1., 1.), 'RB_cloth_indigo': ('cloth', (.15, .20, .32), 1., 1.)}
# a part whose mean tint is this dark belongs to the darker sibling material
DARKER = {'RB_plaster_mud': ((.34, 'RB_plaster_soot'), (.70, 'RB_plaster_earth')), 'RB_wood_old': ((.64, 'RB_wood_smoked'),)}
def material(name):
    if name in MATS: return MATS[name]
    P = rb.pbr_material; t = lambda s: dict(color=f'{TX}{s}_col.png', normal=f'{TX}{s}_nor.png', orm=f'{TX}{s}_orm.png')
    if name == 'RB_foliage_straw': m = P(name, **t('foliage'), alpha_clip=.45, double=True); masked(m, .45)
    elif name == 'Warm hanji paper': m = P(name, color=TX + 'paper_col.png', rough=.92, double=True); emit(m, TX + 'paper_emi.png', 1.)
    elif name == 'RB_plaster_glow': m = P(name, color=TX + 'paper_col.png', rough=.95); tinted(m, (.20, .155, .115)); emit(m, TX + 'paper_emi.png', 2.4)   # the room is lit by its own lamp only
    elif name == 'RB_plaster_ember': m = P(name, base=(.035, .030, .028), rough=.95); emit(m, TX + 'paper_emi.png', 2.6)
    else:
        img, tone, ns, rf = LOOK[name]; fringe = name == 'RB_thatch_fringe'; m = P(name, **t(img), normal_scale=ns, double=name.startswith('RB_cloth') or fringe, **(dict(alpha_clip=.45) if fringe else {})); tinted(m, tone, rf)
        if fringe: masked(m, .45)
    MATS[name] = m; return m


def tinted(m, col, rough=1.):
    """Constant multipliers in front of the maps; exported as baseColorFactor and roughnessFactor."""
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    if tuple(col) != (1., 1., 1.):
        i = b.inputs['Base Color']; src = i.links[0].from_socket; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(src, mx.inputs[6]); mx.inputs[7].default_value = (*col, 1); nt.links.new(mx.outputs[2], i)
    if rough != 1: i = b.inputs['Roughness']; src = i.links[0].from_socket; g = nt.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = rough; nt.links.new(src, g.inputs[0]); nt.links.new(g.outputs[0], i)


def masked(m, cut):
    """Alpha through a threshold node, so that the exporter writes alphaMode MASK."""
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); l = b.inputs['Alpha'].links[0]; src = l.from_socket; nt.links.remove(l)
    g = nt.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = cut; nt.links.new(src, g.inputs[0]); nt.links.new(g.outputs[0], b.inputs['Alpha'])


def rrect(w, d, n, power=6.):
    """Closed rounded rectangle, n+1 points evenly spaced, counter-clockwise from the back."""
    a = np.linspace(0, 2 * np.pi, 4001) + np.pi / 2; e = 2 / power; x, y = w / 2 * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e, d / 2 * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e
    L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))]); q = np.linspace(0, L[-1], n + 1); return np.stack([np.interp(q, L, x), np.interp(q, L, y)], 1)


def emit(m, img, strength, col=(1, 1, 1)):
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Emission Strength'].default_value = strength; b.inputs['Emission Color'].default_value = (*col, 1)
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = rb.load_image(img); src = t.outputs[0]
        if tuple(col) != (1, 1, 1):
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(src, mx.inputs[6]); mx.inputs[7].default_value = (*col, 1); src = mx.outputs[2]
        nt.links.new(src, b.inputs['Emission Color'])


class Obj:
    """One deliverable mesh: accumulates parts in world space."""
    def __init__(self, name, remap=None):
        """remap: material → material, so that small objects do not carry a draw call for a handful of triangles.
        tag names the prop being built (for check.py); solid marks a group that must be watertight; keep = True exempts it from hidden-face removal."""
        self.name, self.parts, self.M, self.solid, self.remap, self.tag, self.keep = name, [], np.eye(4), None, remap or {}, name, False

    def add(self, mat, geo, M=None, col=1., data=None, N=None, occ=True, lum=1., lift=0.):
        """col: scalar | (3,) | (n,3) vertex tint. data: (sway, hue) arrays/scalars for foliage. N: explicit normals (local).
        lift: distance above the surface at which occlusion is sampled (for cards that lie on something)."""
        for lim, alt in DARKER.get(mat, ()):
            if np.mean(col) < lim: mat = alt; break
        mat = self.remap.get(mat, mat)
        V, F, U = geo; X = self.M if M is None else self.M @ M; V = xform(X, V); F = F if isinstance(F, list) else [F]
        tri = [f if f.shape[1] == 3 else np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) for f in map(np.asarray, F)]; tri = np.concatenate(tri).astype(np.int64)
        if np.linalg.det(X[:3, :3]) < 0: tri = tri[:, ::-1]
        a, b, c = V[tri[:, 0]], V[tri[:, 1]], V[tri[:, 2]]; fn = np.cross(b - a, c - a); keep = (fn ** 2).sum(1) > 1e-16; tri, fn = tri[keep], fn[keep]
        if N is None:
            _, inv = np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); acc = np.zeros((inv.max() + 1, 3))
            for k in range(3): np.add.at(acc, inv[tri[:, k]], fn)
            nr = norm(acc)[inv]
        else: nr = norm(np.asarray(N) @ np.linalg.inv(X[:3, :3]))
        n = len(V); C = np.ones((n, 3)) * np.asarray(col, float).reshape((-1, 1) if np.ndim(col) == 1 and np.size(col) == n and n != 3 else (np.shape(col) if np.ndim(col) else ()))
        if data is not None: C = np.stack([np.ones(n), np.broadcast_to(data[0], n), np.broadcast_to(data[1], n)], 1)
        self.parts.append(dict(mat=mat, V=V, T=tri, U=np.asarray(U, float), N=nr, C=C, fol=mat.startswith('RB_foliage'), occ=occ and not mat.startswith(('RB_foliage', 'RB_thatch_fringe')), lum=lum, lift=lift, solid=self.solid, tag=self.tag, keep=self.keep))
        return V

    def tris(self): return sum(len(p['T']) for p in self.parts)

    def build(self, lod=0):
        import bpy
        me = bpy.data.meshes.new(f'{self.name}__lod{lod}'); mats = list(dict.fromkeys(p['mat'] for p in self.parts)); o = 0; Ts, Ms = [], []
        for p in self.parts: Ts.append(p['T'] + o); Ms.append(np.full(len(p['T']), mats.index(p['mat']))); o += len(p['V'])
        cat = lambda k: np.concatenate([p[k] for p in self.parts]); V, Tt, U, N, C, Mi = cat('V'), np.concatenate(Ts), cat('U'), cat('N'), cat('C'), np.concatenate(Ms)
        me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(Tt.size); me.loops.foreach_set('vertex_index', Tt.astype(np.int32).ravel())
        me.polygons.add(len(Tt)); me.polygons.foreach_set('loop_start', np.arange(0, Tt.size, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', Mi.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(Tt), bool))
        me.update(calc_edges=True); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', U[Tt.ravel()].astype(np.float32).ravel())
        at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel()); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
        for m in mats: me.materials.append(material(m))
        me.normals_split_custom_set_from_vertices(N.astype(np.float32))
        ob = bpy.data.objects.new(f'{self.name}__lod{lod}', me); bpy.context.scene.collection.objects.link(ob); return ob


def tracer():
    so = WORK + '/c/ao.so'
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(HERE + '/ao.c'): subprocess.check_call(['gcc', '-O3', '-ffast-math', '-fopenmp', '-shared', '-fPIC', '-o', so, HERE + '/ao.c', '-lm'])
    return ctypes.CDLL(so)


def samples(A, step):
    """Points spread over triangles, one every step metres, at least four: a long board must not vanish because its corners sit under a rafter. Returns points and triangle index."""
    size = np.sqrt(((A - np.roll(A, 1, 1)) ** 2).sum(2)).max(1); steps = np.clip(np.ceil(size / step), 1, 24).astype(int); P, own = [], []
    for k in np.unique(steps):
        i, j = (g.ravel() for g in np.meshgrid(np.arange(k), np.arange(k))); up, dn = i + j < k, i + j < k - 1; B = np.concatenate([np.stack([i[up] + 1 / 3, j[up] + 1 / 3], 1), np.stack([i[dn] + 2 / 3, j[dn] + 2 / 3], 1)]) / k
        B = np.concatenate([B, [(.07, .07), (.86, .07), (.07, .86)]]); B = np.column_stack([1 - B.sum(1), B]); w = np.where(steps == k)[0]; P.append(np.einsum('sc,tcx->tsx', B, A[w]).reshape(-1, 3)); own.append(np.repeat(w, len(B)))
    return np.concatenate(P), np.concatenate(own)


def cull_hidden(objs, extra, reach=6., rays=48, fire=(-22.12, -60.7, -2.4)):
    """Drop triangles from which no ray gets out into the open: backs of wall stones, faces sunk in clay or ground. The engine casts shadows with the faces turned
    away from the light, so hidden faces that alone keep the sun or the fire off something visible stay (the inner side of a roof, for one)."""
    lib = tracer(); fp = ctypes.POINTER(ctypes.c_float); f = lambda a: a.ctypes.data_as(fp); f32 = lambda a: np.ascontiguousarray(a, np.float32); c = ctypes.c_float
    ps = [p for o in objs for p in o.parts if p['occ']]; land = extra[0][extra[1]]; mid = land.mean(1); near = np.concatenate([p['V'] for p in ps]); land = land[((mid > near.min(0) - 1.5) & (mid < near.max(0) + 1.5)).all(1)]
    A = np.concatenate([p['V'][p['T']] for p in ps] + [land]); tri = f32(A.reshape(-1, 9)); n = norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0])); P, own = samples(A, .045); P, N = f32(P), f32(n[own]); out = np.zeros(len(P), np.float32)
    lib.outlook(len(tri), f(tri), len(P), f(P), f(N), rays, c(reach), c(.003), f(out), 2); keep = np.zeros(len(A), np.float32); keep[own[out > 0]] = 1; o = 0
    for m, always in [(len(p['T']), p['keep'] or p['mat'].startswith('RB_cloth')) for p in ps] + [(len(land), True)]:                   # cloth is seen from both sides
        if always: keep[o:o + m] = 1
        o += m
    i = np.arange(96) + .5; z = .34 + .62 * i / 96; w = i * 2.3999632; sun = f32(np.stack([np.sqrt(1 - z * z) * np.cos(w), np.sqrt(1 - z * z) * np.sin(w), z], 1)); see = out > 0; was = keep.sum()
    lib.casters(len(tri), f(tri), f(keep), int(see.sum()), f(f32(P[see])), f(f32(N[see])), len(sun), f(sun), 8, f(f32(fire)), c(.02), c(.003), 2); print('hidden faces kept as shadow casters:', int(keep.sum() - was)); o = 0; cut = {}
    for p in ps:
        m = len(p['T']); k = keep[o:o + m] > 0; o += m
        if k.all(): continue
        cut[p['mat']] = cut.get(p['mat'], 0) + int((~k).sum()); used = np.unique(p['T'][k]); new = np.zeros(len(p['V']), int); new[used] = np.arange(len(used)); p['T'] = new[p['T'][k]]
        for q in ('V', 'U', 'N', 'C'): p[q] = p[q][used]
    for ob in objs: ob.parts = [p for p in ob.parts if len(p['T'])]
    return cut


CLAYS = (('RB_plaster_mud', .36), ('RB_plaster_earth', .215), ('RB_plaster_soot', .115), ('RB_plaster_char', 0.))      # brightest first, with the luminance down to which each one is used


def regrade(objs, a, grey):
    """Hand every clay face to the material that can still show its colour once shadow is in it. Without this a dark corner stops at the vertex floor on one
    side of a material border and goes on on the other. An object keeps the clays it has; only
    a sooty kitchen gets one more, for the blackest part. Yields (part, occlusion)."""
    names = [m for m, _ in CLAYS]; o = 0
    for ob in objs:
        have = [i for i, m in enumerate(names) if any(p['mat'] == m for p in ob.parts)]; have += [3] if 2 in have and any(p['mat'] == names[2] and len(p['V']) > 500 for p in ob.parts) else []; new = []
        for p in ob.parts:
            n = len(p['V']); v = a[o:o + n]; o += n
            if p['mat'] not in names or len(have) < 2: new.append((p, v)); continue
            L = (p['C'] @ grey * v)[p['T']].mean(1); k = np.select([L >= CLAYS[i][1] for i in have[:-1]], have[:-1], have[-1])
            for i in np.unique(k):
                T_ = p['T'][k == i]; used = np.unique(T_); at = np.zeros(n, int); at[used] = np.arange(len(used)); new.append(({**p, 'mat': names[i], 'T': at[T_], **{q: p[q][used] for q in ('V', 'U', 'N', 'C')}}, v[used]))
        ob.parts = [p for p, _ in new]; yield from new


def bake_ao(objs, extra=None, rays=40, dist=.85, eps=.006, strength=1.0, lo=.47, floor=.40):
    """Occlusion × tint into the vertex colours. Open surfaces stay near 1, deep corners reach about lo, nothing falls under floor (luminance)."""
    lib = tracer(); fp = ctypes.POINTER(ctypes.c_float); ps = [p for o in objs for p in o.parts]
    tri = [p['V'][p['T']].reshape(-1, 9) for p in ps if p['occ']] + ([extra[0][extra[1]].reshape(-1, 9)] if extra else []); tri = np.ascontiguousarray(np.concatenate(tri), np.float32)
    P = np.ascontiguousarray(np.concatenate([p['V'] + p['N'] * p['lift'] for p in ps]), np.float32); N = np.ascontiguousarray(np.concatenate([p['N'] for p in ps]), np.float32); out = np.zeros(len(P), np.float32); f = lambda a: a.ctypes.data_as(fp)
    lib.ao(len(tri), f(tri), len(P), f(P), f(N), rays, ctypes.c_float(dist), ctypes.c_float(eps), f(out), 2)
    a = lo + (1 - lo) * np.clip(out * 1.14, 0, 1) ** (1.1 * strength); grey = np.array([.2126, .7152, .0722]); by = {}
    for p, v in regrade(objs, a, grey):
        if p['fol']: p['C'][:, 0] = np.clip(v * p['lum'], .12, 1); continue
        p['C'] = p['C'] / np.asarray(LOOK.get(p['mat'], (0, (1., 1., 1.)))[1]); by.setdefault(p['mat'], []).append((p, v))
    for m, q in by.items():                                              # what a whole material shares goes into its tone, not into the vertices
        g = 1.
        if m in LOOK: L = np.concatenate([p['C'] @ grey for p, v in q]); g = float(np.clip(np.percentile(np.concatenate([p['C'] @ grey * v for p, v in q]), 99.5) if m in (CLAYS[2][0], CLAYS[3][0]) else np.percentile(L, 94 if m.startswith(('RB_thatch', 'RB_ceramic')) else 78), .5 if m != CLAYS[3][0] else .3, 1 / max(LOOK[m][1]))); LOOK[m] = (LOOK[m][0], tuple(g * x for x in LOOK[m][1]), *LOOK[m][2:])
        for p, v in q: C = p['C'] / g * v[:, None]; L = np.maximum(C @ grey, 1e-4); w = .045; low = .355 if m in dict(CLAYS[1:]) else floor; k = low + w * np.log1p(np.exp(np.clip((L - low) / w, -30, 30))); p['C'] = np.clip(C * (k / L)[:, None], .03, 1)


def float_colors(path):
    """The exporter writes COLOR_0 as normalised 16-bit VEC4; rewrite it as plain float VEC3."""
    import struct
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; new = {}
    for m in j['meshes']:
        for p in m['primitives']:
            i = p['attributes'].get('COLOR_0'); a = j['accessors'][i] if i is not None else None
            if a is None or a['componentType'] != 5123: continue
            v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = 4 if a['type'] == 'VEC4' else 3; c = np.frombuffer(B, np.uint16, a['count'] * k, o).reshape(-1, k)[:, :3] / 65535.; new[a['bufferView']] = c.astype(np.float32).tobytes(); a.update(componentType=5126, type='VEC3'); a.pop('normalized', None); a.pop('byteOffset', None); [a.pop(q, None) for q in ('min', 'max')]
    out = bytearray()
    for i, v in enumerate(j['bufferViews']):
        d = new.get(i, B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]); out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
        if i in new: v.pop('byteStride', None)
    out += b'\0' * (-len(out) % 4); j['buffers'][0]['byteLength'] = len(out); t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(out)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out))


def check_solids(objs):
    """Every group marked solid must be watertight."""
    bad = {}
    for o in objs:
        for k in {p['solid'] for p in o.parts if p['solid']}:
            e = open_edges([p for p in o.parts if p['solid'] == k])
            if e: bad[f'{o.name}:{k}'] = e
    return bad


def open_edges(parts, tol=2e4):
    """Edges used by one triangle only, after welding positions: 0 for a closed solid."""
    V = np.concatenate([p['V'] for p in parts]); o = 0; T = []
    for p in parts: T.append(p['T'] + o); o += len(p['V'])
    _, inv = np.unique(np.round(V * tol).astype(np.int64), axis=0, return_inverse=True); T = inv.ravel()[np.concatenate(T)]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); _, c = np.unique(E, axis=0, return_counts=True); return int((c == 1).sum())

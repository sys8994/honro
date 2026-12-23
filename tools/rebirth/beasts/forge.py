"""Beast forge: anatomy as smooth-blended solids, meshed, unwrapped and baked.

A beast is a list of solids in the rest pose of the shipped skeleton (metres,
x to the animal's left, y up, +z forward). Every solid names the bone that
carries it, the way its hair lies and the tissue it is made of, so skin
weights, hair direction and materials all come from the same description.
"""
import numpy as np
import numba as nb
from scipy.spatial import cKDTree

CONE, ELL = 0, 1
TISSUE = ['coat', 'bare', 'horn', 'mouth', 'nose']


def V(*a):
    return np.array(a[0] if len(a) == 1 else a, float)


def unit(a):
    a = np.asarray(a, float)
    return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-20)


def euler(rx=0, ry=0, rz=0):
    """degrees; applied x, then y, then z"""
    a, b, c = np.radians([rx, ry, rz])
    X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]])
    Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])
    return Z @ Y @ X


class Sculpt:
    def __init__(self, bones):
        self.bones = list(bones)
        self.rows = []

    def _add(self, typ, M, t, par, k, op, bone, tissue, flow, wide):
        self.rows.append((typ, M, t, par, k, op, self.bones.index(bone) if bone in self.bones else -1,
                          TISSUE.index(tissue), unit(flow), wide))

    def cone(self, bone, a, b, ra, rb, k=.03, sx=1., sy=1., up=(1, 0, 0), op=0, tissue='coat', flow=None, side=False, wide=1.):
        """Round cone from a to b. sx widens it along `up` (the animal's side by
        default), sy across. side=True adds the mirrored limb."""
        a, b = V(a), V(b)
        z = b - a
        h = np.linalg.norm(z)
        z = z / h
        x = V(up) - z * np.dot(up, z)
        if np.linalg.norm(x) < 1e-3:
            x = np.cross(z, [0, 1, 0])
        x = unit(x)
        y = np.cross(z, x)
        M = np.stack([x / sx, y / sy, z])
        self._add(CONE, M, a, (ra, rb, h, min(sx, sy, 1.)), k, op, bone, tissue, flow if flow is not None else z, wide)
        if side:
            m = V(-1, 1, 1)
            f = None if flow is None else V(flow) * m
            self.cone(mirrored(bone), a * m, b * m, ra, rb, k, sx, sy, V(up) * m, op, tissue, f, wide=wide)

    def chain(self, bone, pts, k=.03, **o):
        for p, q in zip(pts, pts[1:]):
            self.cone(bone, p[:3], q[:3], p[3], q[3], k, **o)

    def ell(self, bone, c, r, rot=(0, 0, 0), k=.03, op=0, tissue='coat', flow=(0, -.25, -1), side=False, wide=1.):
        R = euler(*rot)
        self._add(ELL, R.T, V(c), (*r, 1.), k, op, bone, tissue, flow, wide)
        if side:
            m = V(-1, 1, 1)
            self.ell(mirrored(bone), V(c) * m, r, (rot[0], -rot[1], -rot[2]), k, op, tissue, V(flow) * m, wide=wide)

    def pack(self):
        r = self.rows
        self.p = (np.array([x[0] for x in r], np.int64), np.array([x[1] for x in r]), np.array([x[2] for x in r]),
                  np.array([x[3] for x in r], float), np.array([x[4] for x in r], float), np.array([x[5] for x in r], np.int64),
                  np.array([x[6] for x in r], np.int64), np.array([x[7] for x in r], np.int64), np.array([x[8] for x in r]),
                  np.array([x[9] for x in r], float))
        return self

    def d(self, P):
        P = np.ascontiguousarray(P, float).reshape(-1, 3)
        out = np.empty(len(P))
        _dist(P, *self.p[:6], out)
        return out

    def grad(self, P, e=2e-3):
        P = np.asarray(P, float).reshape(-1, 3)
        k = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], float)
        return unit(sum(o * self.d(P + o * e)[:, None] for o in k))

    def fields(self, P, tau=.02):
        """distance per bone, hair direction, tissue shares"""
        P = np.ascontiguousarray(P, float).reshape(-1, 3)
        b = np.full((len(P), len(self.bones)), 9.)
        f = np.zeros((len(P), 3))
        t = np.zeros((len(P), len(TISSUE)))
        _fields(P, *self.p, tau, b, f, t)
        return b, f, t

    def settle(self, P, steps=3, limit=.03):
        """nearest points on the surface"""
        P = np.array(P, float)
        start = P.copy()
        for _ in range(steps):
            P -= self.grad(P) * self.d(P)[:, None]
        move = P - start
        far = np.linalg.norm(move, axis=1, keepdims=True)
        return start + move * np.minimum(1, limit / (far + 1e-12))


def mirrored(bone):
    return bone.replace('L', 'R') if 'L' in bone else bone


@nb.njit(cache=True, fastmath=True)
def _solid(typ, M, t, par, px, py, pz):
    dx, dy, dz = px - t[0], py - t[1], pz - t[2]
    x = M[0, 0]*dx + M[0, 1]*dy + M[0, 2]*dz
    y = M[1, 0]*dx + M[1, 1]*dy + M[1, 2]*dz
    z = M[2, 0]*dx + M[2, 1]*dy + M[2, 2]*dz
    if typ == 0:
        r1, r2, h, s = par[0], par[1], par[2], par[3]
        q = np.sqrt(x*x + y*y)
        b = (r1 - r2) / h
        if b > .999:
            b = .999
        if b < -.999:
            b = -.999
        a = np.sqrt(1 - b*b)
        k = -q*b + z*a
        if k < 0:
            d = np.sqrt(q*q + z*z) - r1
        elif k > a*h:
            d = np.sqrt(q*q + (z-h)*(z-h)) - r2
        else:
            d = q*a + z*b - r1
        return d * s
    rx, ry, rz = par[0], par[1], par[2]
    k0 = np.sqrt((x/rx)**2 + (y/ry)**2 + (z/rz)**2)
    k1 = np.sqrt((x/(rx*rx))**2 + (y/(ry*ry))**2 + (z/(rz*rz))**2)
    if k1 < 1e-9:
        return -min(rx, ry, rz)
    return k0 * (k0 - 1) / k1


@nb.njit(parallel=True, cache=True, fastmath=True)
def _dist(P, typ, M, t, par, kk, op, out):
    for i in nb.prange(len(P)):
        d = 9.
        for j in range(len(typ)):
            e = _solid(typ[j], M[j], t[j], par[j], P[i, 0], P[i, 1], P[i, 2])
            k = kk[j]
            if op[j] == 0:
                h = max(k - abs(d - e), 0.) / k
                d = min(d, e) - h*h*k*.25
            else:
                h = max(k - abs(d + e), 0.) / k
                d = max(d, -e) + h*h*k*.25
        out[i] = d


@nb.njit(parallel=True, cache=True, fastmath=True)
def _fields(P, typ, M, t, par, kk, op, bone, tissue, flow, wide, tau, B, F, T):
    for i in nb.prange(len(P)):
        near = 9.
        for j in range(len(typ)):
            if op[j]:
                continue
            e = _solid(typ[j], M[j], t[j], par[j], P[i, 0], P[i, 1], P[i, 2])
            if bone[j] >= 0 and e < B[i, bone[j]]:
                B[i, bone[j]] = e
            if e < near:
                near = e
        s = 0.
        for j in range(len(typ)):
            e = _solid(typ[j], M[j], t[j], par[j], P[i, 0], P[i, 1], P[i, 2])
            if op[j]:
                continue
            w = np.exp(-max(0., e - near) / (tau * wide[j]))
            s += w
            for c in range(3):
                F[i, c] += w * flow[j, c]
            T[i, tissue[j]] += np.exp(-max(0., e - near) / (tau * .16))
        q = 0.
        for c in range(T.shape[1]):
            q += T[i, c]
        for c in range(T.shape[1]):
            T[i, c] /= q


# ---------------------------------------------------------------- noise

@nb.njit(cache=True, fastmath=True)
def _hash(i, j, k, s):
    h = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 16)) * 2246822519) & 0xffffffff
    return ((h ^ (h >> 13)) & 0xffffff) / 16777215.


@nb.njit(parallel=True, cache=True, fastmath=True)
def _noise(P, seed, out):
    for n in nb.prange(len(P)):
        x, y, z = P[n, 0], P[n, 1], P[n, 2]
        i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z))
        u, v, w = x-i, y-j, z-k
        u, v, w = u*u*(3-2*u), v*v*(3-2*v), w*w*(3-2*w)
        s = 0.
        for a in range(2):
            for b in range(2):
                for c in range(2):
                    s += (u if a else 1-u) * (v if b else 1-v) * (w if c else 1-w) * _hash(i+a, j+b, k+c, seed)
        out[n] = s


def noise(P, freq, seed=0, octaves=1):
    """value noise 0..1"""
    P = np.ascontiguousarray(P, float).reshape(-1, 3)
    out, tot, amp, acc = np.empty(len(P)), 0., 1., 0.
    for o in range(octaves):
        _noise(P * freq * 2**o + 19.7*o, seed + 31*o, out)
        acc = acc + out * amp
        tot += amp
        amp *= .5
    return acc / tot


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- hair

@nb.njit(parallel=True, cache=True, fastmath=True)
def _tufts(P, near, root, flow, side, length, width, rnd, strands, out):
    """Overlapping locks. strands: width of one drawn strand (m).
    out: height 0..1, place along the lock, lock id, strand shade."""
    for i in nb.prange(len(P)):
        best, sec = -9., -9.
        for a in range(near.shape[1]):
            j = near[i, a]
            dx, dy, dz = P[i, 0]-root[j, 0], P[i, 1]-root[j, 1], P[i, 2]-root[j, 2]
            u = (dx*flow[j, 0] + dy*flow[j, 1] + dz*flow[j, 2]) / length[j]
            if u < 0. or u > 1.:
                continue
            s = (dx*side[j, 0] + dy*side[j, 1] + dz*side[j, 2]) / width[j]
            # locks curl a little to one side and close to a point
            s -= (rnd[j, 1]-.5) * .9 * u*u
            w = (1 - u**2.4) * (.55 + .45*min(1., u*4))
            if w < 1e-3:
                continue
            q = s / w
            line = q * max(1.5, width[j] / strands) + rnd[j, 2] * 91.
            m = np.floor(line)
            f = line - m
            f = f*f*(3-2*f)
            h0 = _hash(int(m), j, 7, 3) * (1-f) + _hash(int(m)+1, j, 7, 3) * f
            ragged = 1 - .5*h0*u
            if abs(q) > ragged:
                continue
            dome = np.sqrt(max(0., 1 - q*q))
            h = u*.62 + dome*.20 + rnd[j, 0]*.35 + h0*.16
            if h > best:
                sec = best
                best = h
                out[i, 0] = h
                out[i, 1] = u
                out[i, 2] = rnd[j, 0]
                out[i, 3] = h0
            elif h > sec:
                sec = h
        if best < 0:
            out[i, 0] = 0.
            out[i, 1] = 0.
            out[i, 2] = .5
            out[i, 3] = .5
        out[i, 4] = min(1., max(0., (best - sec) * 3)) if sec > -1 else 1.


def locks(P, roots, flow, normal, length, width, seed=1, strands=.0013, k=14):
    rng = np.random.default_rng(seed)
    rnd = rng.random((len(roots), 4))
    side = unit(np.cross(normal, flow))
    turn = (rnd[:, 3]-.5) * .5
    flow = unit(flow * np.cos(turn)[:, None] + side * np.sin(turn)[:, None])
    side = unit(np.cross(normal, flow))
    tree = cKDTree(roots + flow * length[:, None] * .5)
    _, near = tree.query(P, k=k, workers=-1)
    out = np.zeros((len(P), 5))
    _tufts(np.ascontiguousarray(P, float), near.astype(np.int64), roots, flow, side, length, width, rnd, float(strands), out)
    return out


def scatter(v, f, n, seed=1, density=None):
    """points on a triangle mesh; density per vertex"""
    rng = np.random.default_rng(seed)
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    area = np.linalg.norm(np.cross(b-a, c-a), axis=1)
    if density is not None:
        area = area * density[f].mean(1)
    pick = rng.choice(len(f), n, p=area/area.sum())
    r = rng.random((n, 2))
    s = np.sqrt(r[:, :1])
    w = np.c_[1-s, s*(1-r[:, 1:]), s*r[:, 1:]]
    return (a[pick]*w[:, :1] + b[pick]*w[:, 1:2] + c[pick]*w[:, 2:])


def thin(p, radius, keep=None):
    """drop points closer than radius to an earlier one"""
    tree = cKDTree(p)
    alive = np.ones(len(p), bool)
    for i, j in tree.query_pairs(radius):
        if alive[i] and alive[j]:
            alive[j if i < j else i] = False
    return alive


# ---------------------------------------------------------------- mesh

def surface(sculpt, lo, hi, voxel):
    from skimage.measure import marching_cubes
    lo, hi = V(lo), V(hi)
    n = np.ceil((hi-lo)/voxel).astype(int)+1
    g = np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*voxel for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    d = sculpt.d(g).reshape(n)
    v, f, _, _ = marching_cubes(d, 0., spacing=(voxel,)*3)
    v = v + lo
    v = sculpt.settle(v, 2, voxel)
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    flip = (np.cross(b-a, c-a) * sculpt.grad((a+b+c)/3)).sum(1).mean() < 0
    return v, f[:, ::-1] if flip else f


def biggest(v, f, least=60):
    """drop floating crumbs"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    m = coo_matrix((np.ones(len(f)*2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(len(v),)*2)
    _, lab = connected_components(m, directed=False)
    size = np.bincount(lab)
    keep = size[lab] >= least
    new = np.cumsum(keep)-1
    return v[keep], new[f[keep[f].all(1)]]


def vnormals(v, f):
    n = np.zeros_like(v)
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    fn = np.cross(b-a, c-a)
    for i in range(3):
        np.add.at(n, f[:, i], fn)
    return unit(n)


def tube(path, seg=7, cap=True):
    """path rows x,y,z,r (and optional flat ratio). Returns v,f and place along the tube."""
    path = np.asarray(path, float)
    p, r = path[:, :3], path[:, 3]
    t = unit(np.gradient(p, axis=0))
    ref = V(0, 0, 1) if abs(t[0, 2]) < .8 else V(1, 0, 0)
    x = unit(np.cross(ref, t[0]))
    v, s = [], []
    run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    for i in range(len(p)):
        x = unit(x - t[i]*np.dot(x, t[i]))
        y = np.cross(t[i], x)
        a = np.arange(seg)/seg*2*np.pi
        v.append(p[i] + r[i]*(np.cos(a)[:, None]*x + np.sin(a)[:, None]*y))
        s.append(np.full(seg, run[i]))
    v = np.concatenate(v)
    s = np.concatenate(s)
    f = []
    for i in range(len(p)-1):
        for j in range(seg):
            a, b = i*seg+j, i*seg+(j+1) % seg
            f += [[a, b, a+seg], [b, b+seg, a+seg]]
    if cap:
        v = np.r_[v, p[-1:] + t[-1:]*r[-1]*.9]
        s = np.r_[s, run[-1]]
        top = len(v)-1
        e = (len(p)-1)*seg
        f += [[e+j, e+(j+1) % seg, top] for j in range(seg)]
    return v, np.array(f), s


def bend(points, n):
    """Catmull-Rom through rows, n samples"""
    p = np.asarray(points, float)
    q = np.r_[p[:1]*2-p[1:2], p, p[-1:]*2-p[-2:-1]]
    t = np.linspace(0, len(p)-1-1e-9, n)
    i = t.astype(int)
    u = (t-i)[:, None]
    a, b, c, d = q[i], q[i+1], q[i+2], q[i+3]
    return .5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-3*c+d-a)*u**3)

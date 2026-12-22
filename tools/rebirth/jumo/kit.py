"""ctypes front end of kit.c (compiled into WORK on first use)."""
import ctypes as C, os, subprocess, sys
import numpy as np
from rig import HERE, WORK

_src, _so = os.path.join(HERE, 'kit.c'), os.path.join(WORK, 'kit.so')
if not os.path.exists(_so) or os.path.getmtime(_so) < os.path.getmtime(_src):
    os.makedirs(WORK, exist_ok=True)
    subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', _src, '-o', _so, '-lm'])
os.environ.setdefault('OMP_NUM_THREADS', '2')
L = C.CDLL(_so)
_p = lambda a: a.ctypes.data_as(C.c_void_p)
D = lambda a: np.ascontiguousarray(a, np.float64)
L.bvh_new.restype = C.c_void_p


class Cloth:
    """XPBD cloth. edges/bends are vertex pairs with rest lengths taken from `rest` unless given."""
    def __init__(self, x, rest=None):
        self.x = D(x).copy(); self.v = np.zeros_like(self.x); self.rest = D(self.x if rest is None else rest)
        self.w = np.ones(len(x)); self.pin = self.x.copy(); self.c, self.L, self.a, self.t = [], [], [], []

    def add(self, i, j, comp, kind=0, length=None, scale=1.):
        i, j = np.asarray(i), np.asarray(j)
        l = np.linalg.norm(self.rest[i] - self.rest[j], axis=1) * scale if length is None else np.broadcast_to(length, len(i))
        self.c.append(np.stack([i, j], 1)); self.L.append(np.asarray(l, float)); self.a.append(np.broadcast_to(comp, len(i)).astype(float)); self.t.append(np.full(len(i), kind))

    def done(self, order=None):
        """solver order: by `order` (per vertex, e.g. distance from the pins), swept forwards and backwards alternately"""
        k = np.concatenate(self.c); o = np.arange(len(k)) if order is None else np.argsort(np.minimum(order[k[:, 0]], order[k[:, 1]]), kind='stable')
        self.c = np.ascontiguousarray(np.concatenate(self.c)[o], np.int32); self.L = D(np.concatenate(self.L)[o]); self.a = D(np.concatenate(self.a)[o]); self.t = np.ascontiguousarray(np.concatenate(self.t)[o], np.int32)

    def step(self, cp, cn, cv=None, dt=1 / 30, sub=14, th=.004, reach=.035, mu=.35, self_r=.0, g=(0, -9.81, 0), damp=1.5, vmax=3., iters=1):
        cp, cn = D(cp), D(cn); cv = np.zeros_like(cp) if cv is None else D(cv); g = D(np.array(g, float))
        d = C.c_double
        L.cloth_step(len(self.x), _p(self.x), _p(self.v), _p(self.w), len(self.L), _p(self.c), _p(self.L), _p(self.a), _p(self.t), len(cp), _p(cp), _p(cn), _p(cv),
                     d(th), d(reach), d(mu), d(self_r), _p(self.rest), d(dt), sub, _p(self.pin), _p(g), d(damp), d(vmax), iters)


def raster(uvpx, W, H):
    """uvpx (nt,3,2) pixel coordinates -> tri id (-1 empty), barycentrics"""
    i = np.full(W * H, -1, np.int32); b = np.zeros((W * H, 3), np.float32); q = D(uvpx)
    L.raster_uv(len(q), _p(q), W, H, _p(i), _p(b)); return i.reshape(H, W), b.reshape(H, W, 3)


class Rays:
    def __init__(self, v, tri):
        self.q = np.ascontiguousarray(np.asarray(v)[np.asarray(tri)], np.float32); self.h = C.c_void_p(L.bvh_new(len(self.q), _p(self.q)))

    def cast(self, o, d, tmin=0., tmax=10.):
        o = np.ascontiguousarray(o, np.float32); d = np.ascontiguousarray(d, np.float32); t = np.zeros(len(o), np.float32); k = np.zeros(len(o), np.int32)
        L.bvh_cast(self.h, len(o), _p(o), _p(d), C.c_float(tmin), C.c_float(tmax), _p(t), _p(k)); return t, k

    def ao(self, p, n, rays=48, bias=.0015, dist=.4):
        p = np.ascontiguousarray(p, np.float32); n = np.ascontiguousarray(n, np.float32); o = np.zeros(len(p), np.float32)
        L.bvh_ao(self.h, len(p), _p(p), _p(n), rays, C.c_float(bias), C.c_float(dist), _p(o)); return o

    def __del__(self): L.bvh_free(self.h)


def grid_faces(nr, nc, closed):
    r, c = np.mgrid[0:nr - 1, 0:nc if closed else nc - 1]; a = r * nc + c; b = r * nc + (c + 1) % nc
    return np.stack([a, b, b + nc, a + nc], -1).reshape(-1, 4)


def quads(f): return np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])


def grid_cloth(x, nr, nc, closed, rest=None, soft=None, sx=None, sy=None, stretch=0., shear=3e-6, bend=((2, 1e-5),), bend_y=((2, 1e-5),)):
    """cloth for an nr x nc grid. sx/sy: rest spacing along columns/rows (metres); otherwise lengths of `rest`."""
    c = Cloth(x, rest); I = np.arange(nr * nc).reshape(nr, nc)
    def pair(dr, dc):
        a = I[max(0, -dr):nr - max(0, dr)]; b = I[max(0, dr):nr - max(0, -dr)] if dr >= 0 else I[:nr + dr]
        if closed: b = np.roll(b, -dc, 1)
        else:
            if dc > 0: a, b = a[:, :-dc], b[:, dc:]
            elif dc < 0: a, b = a[:, -dc:], b[:, :dc]
        return a.ravel(), b.ravel()
    diag = None if sx is None else np.hypot(sx, sy)
    c.add(*pair(0, 1), stretch, 0, sx); c.add(*pair(1, 0), stretch, 0, sy)
    c.add(*pair(1, 1), shear, 0, diag); c.add(*pair(1, -1), shear, 0, diag)
    soft = np.ones(nr) if soft is None else soft                                       # per row compliance factor
    for k, a in bend: c.add(*pair(0, k), a * np.repeat(soft, nc if closed else nc - k), 1, None if sx is None else k * sx)          # resists curling across the folds, at several scales
    for k, a in bend_y: c.add(*pair(k, 0), a, 1, None if sy is None else k * sy)
    return c

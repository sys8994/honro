"""Small geometry kit for hard-surface and trim parts: sweeps, boxes, tori. Every part is a dict v,n,uv,f (uv v-up, atlas space)."""
from common import *
UP = np.array([0, 1., 0])


def merge(ps):
    keys = set.intersection(*[set(p) for p in ps]) - {'f'}; o = np.cumsum([0] + [len(p['v']) for p in ps])
    d = {k: np.concatenate([p[k] for p in ps]) for k in keys}; d['f'] = np.concatenate([np.asarray(p['f']) + k for p, k in zip(ps, o)]); return d


def frames(path, up=None):
    """rotation-minimising frames along a polyline -> T, A, B; A starts along `up`"""
    P = np.asarray(path, float); T = unit(np.gradient(P, axis=0)); a = np.asarray(UP if up is None else up, float); A = []
    if a.ndim == 2:
        A = unit(a - T * (a * T).sum(1, keepdims=True)); return T, A, np.cross(T, A)
    for t in T:
        a = a - t * (a @ t); a = a / (np.linalg.norm(a) + 1e-12); A.append(a)
    A = np.array(A); return T, A, np.cross(T, A)


def sweep(path, rx, ry=None, seg=10, up=None, rect=(0, 0, 1, 1), power=2., cap=(False, False), s=None, turn=0., closed=False, tile=1., along='x'):
    """superelliptic tube: rx along A x T (side), ry along A. rect = uv box (u0,v0,u1,v1); along: which atlas axis follows the path"""
    P = np.asarray(path, float); n = len(P); T, A, B = frames(P, up); rx = np.broadcast_to(np.asarray(rx, float), n); ry = rx if ry is None else np.broadcast_to(np.asarray(ry, float), n); pw = np.broadcast_to(np.asarray(power, float), n)
    a = np.linspace(0, 2 * np.pi, seg + 1) + turn; c, k = np.cos(a), np.sin(a); e = (2 / pw)[:, None]; X = np.sign(c) * abs(c)[None] ** e; Y = np.sign(k) * abs(k)[None] ** e
    V = P[:, None] + B[:, None] * (X * rx[:, None])[..., None] + A[:, None] * (Y * ry[:, None])[..., None]
    if s is None: s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = s / s[-1]
    ts = np.linspace(0, 1, seg + 1); S = s * tile
    if tile != 1: S = 1 - abs((S % 2) - 1)
    U = np.stack(np.broadcast_arrays(S[:, None], ts[None]), 2)
    if along == 'y': U = U[..., ::-1]
    uv = np.array(rect[:2]) + U * (np.array(rect[2:]) - rect[:2])
    F = np.array([(i * (seg + 1) + j, i * (seg + 1) + j + 1, (i + 1) * (seg + 1) + j + 1, (i + 1) * (seg + 1) + j) for i in range(n - 1) for j in range(seg)])
    f = quads_to_tris(F); v = V.reshape(-1, 3); N = grid_normals(V, True); d = [dict(v=v, n=N.reshape(-1, 3), uv=uv.reshape(-1, 2), f=f)]
    # orientation check: normals must point away from the axis
    if ((V[n // 2] - P[n // 2]) * N[n // 2]).sum() < 0: d[0]['n'] = -d[0]['n']; d[0]['f'] = f[:, ::-1]
    for flag, i in zip(cap, (0, n - 1)):
        if flag:
            nn = T[i] * (-1 if i == 0 else 1); ring = V[i, :-1]; m = len(ring); vv = np.r_[ring, P[i][None]]; q = np.stack([.5 + .5 * np.cos(a[:-1]), .5 + .5 * np.sin(a[:-1])], 1); q = np.r_[q, [[.5, .5]]]
            w = abs(rect[3] - rect[1]); u0 = rect[0] if i == 0 else rect[2] - w * .5; uvc = np.array([u0, rect[1]]) + q * [w * .5, w]
            ff = np.array([(j, (j + 1) % m, m) for j in range(m)]); fn = np.cross(vv[ff[0, 1]] - vv[ff[0, 0]], vv[m] - vv[ff[0, 0]])
            if fn @ nn < 0: ff = ff[:, ::-1]
            d.append(dict(v=vv, n=np.repeat(nn[None], m + 1, 0), uv=uvc, f=ff))
    return merge(d)


def grid_normals(V, wrap=False):
    """smooth normals of a (n,m,3) grid; wrap: first and last column coincide"""
    du = np.gradient(V, axis=0); dv = np.gradient(V, axis=1)
    if wrap: d = (V[:, 1] - V[:, -2]) * .5; dv[:, 0] = dv[:, -1] = d
    N = np.cross(dv, du); return unit(N)


def torus(c, nrm, R, r, seg=20, ring=8, rect=(0, 0, 1, 1), sx=1., sy=1., up=None):
    """ring (buckle) around axis nrm; sx, sy stretch it into an oval"""
    nrm = unit(np.asarray(nrm, float)); a = np.asarray(up if up is not None else UP, float); a = unit(a - nrm * (a @ nrm)); b = np.cross(nrm, a); t = np.linspace(0, 2 * np.pi, seg + 1)
    P = np.asarray(c) + np.outer(np.cos(t) * R * sx, b) + np.outer(np.sin(t) * R * sy, a); Tn = unit(np.outer(-np.sin(t) * sx, b) + np.outer(np.cos(t) * sy, a)); N = np.cross(Tn, nrm)
    q = np.linspace(0, 2 * np.pi, ring + 1); Nn = np.cos(q)[None, :, None] * N[:, None] + np.sin(q)[None, :, None] * nrm; V = P[:, None] + Nn * r
    U = np.stack(np.broadcast_arrays(np.linspace(0, 1, seg + 1)[:, None], q[None] / 6.2832), 2); uv = np.array(rect[:2]) + U * (np.array(rect[2:]) - rect[:2])
    f = quads_to_tris(np.array([(i * (ring + 1) + j, i * (ring + 1) + j + 1, (i + 1) * (ring + 1) + j + 1, (i + 1) * (ring + 1) + j) for i in range(seg) for j in range(ring)]))
    d = dict(v=V.reshape(-1, 3), n=Nn.reshape(-1, 3), uv=uv.reshape(-1, 2), f=f); return orient(d)


def rim(path, nrm, rx, ry=None, seg=8, rect=(0, 0, 1, 1), power=2., rep=1):
    """closed bar bent along a loop (buckle frames, rings): rx in the plane of the loop, ry along `nrm`"""
    P = np.asarray(path, float); n = len(P); T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); A = np.broadcast_to(unit(np.asarray(nrm, float)), P.shape); A = unit(A - T * (A * T).sum(1, keepdims=True)); B = np.cross(T, A); ry = rx if ry is None else ry
    a = np.linspace(0, 2 * np.pi, seg + 1); e = 2 / power; X, Y = np.sign(np.cos(a)) * abs(np.cos(a)) ** e * rx, np.sign(np.sin(a)) * abs(np.sin(a)) ** e * ry; V = P[:, None] + B[:, None] * X[:, None] + A[:, None] * Y[:, None]; nn = B[:, None] * (np.sign(X) * abs(X / rx) ** (power - 1) / rx)[:, None] + A[:, None] * (np.sign(Y) * abs(Y / ry) ** (power - 1) / ry)[:, None]
    V, nn = np.r_[V, V[:1]], np.r_[nn, nn[:1]]; q = np.linspace(0, rep, n + 1); q = 1 - abs((q % 2) - 1) if rep > 1 else q; U = np.stack(np.broadcast_arrays(q[:, None], (a / 6.2832)[None]), 2); uv = np.array(rect[:2]) + U * (np.array(rect[2:]) - rect[:2]); m = seg + 1
    return orient(dict(v=V.reshape(-1, 3), n=unit(nn).reshape(-1, 3), uv=uv.reshape(-1, 2), f=quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n) for j in range(seg)]))))


def orient(d):
    """flip triangles whose winding disagrees with their normals"""
    v, f = d['v'], d['f'].copy(); g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); m = (g * d['n'][f].sum(1)).sum(1) < 0; f[m] = f[m][:, ::-1]; d['f'] = f; return d


def xform(d, R=np.eye(3), t=(0, 0, 0), s=1.):
    return {**d, 'v': d['v'] * s @ np.asarray(R).T + t, 'n': d['n'] @ np.asarray(R).T}


def strip(center, side, nrm, width, thick, rect=(0, 0, 1, 1), nx=3, camber=0., tile=1., s=None, along='x', back=True, thin=False):
    """flat strap with a rounded edge (thin: plain half-round lace): center (n,3), side/nrm unit vectors per point. Closed profile: front, edges and (optional) back"""
    C, S, N = np.asarray(center, float), unit(np.asarray(side, float)), unit(np.asarray(nrm, float)); n = len(C); w = np.broadcast_to(np.asarray(width, float), n)[:, None] / 2; x = np.linspace(-1, 1, nx)
    w0 = [] if thin else [1]
    prof = [(-1., 0., -.0)] + [(-1., .75, -.0)] * len(w0) + [(k * (.80 if thin else .94), 1., 0.) for k in x] + [(1., .75, 0.)] * len(w0) + [(1., 0., 0.)] + ([(.9, 0., 0.), (-.9, 0., 0.)] if back else [])
    tv = np.array([0] + [.03] * len(w0) + [.05 + .90 * (k + 1) / 2 for k in x] + [.97] * len(w0) + [1.] + ([.9, .1] if back else []))
    X = np.array([p[0] for p in prof]); Y = np.array([p[1] for p in prof]); V = C[:, None] + S[:, None] * (X[None] * w)[..., None] + N[:, None] * (Y[None] * thick - camber * X[None] ** 2)[..., None]
    if s is None: s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s = s / s[-1]
    q = s * tile; q = 1 - abs((q % 2) - 1) if tile != 1 else q; U = np.stack(np.broadcast_arrays(q[:, None], tv[None]), 2); U = U[..., ::-1] if along == 'y' else U
    uv = np.array(rect[:2]) + U * (np.array(rect[2:]) - rect[:2]); m = len(prof); F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)] + ([(i * m + m - 1, i * m, (i + 1) * m, (i + 1) * m + m - 1) for i in range(n - 1)] if back else [])
    v = V.reshape(-1, 3); f = quads_to_tris(np.array(F)); nn = normals(v, f)
    if (nn.reshape(n, m, 3)[:, 1 + len(w0):1 + len(w0) + nx] * N[:, None]).sum() < 0: f = f[:, ::-1]; nn = -nn
    return dict(v=v, n=nn, uv=uv.reshape(-1, 2), f=f)


def bead(c, r, rect, seg=12, rings=8, axis=UP, squash=1.):
    axis = unit(np.asarray(axis, float)); t = np.linspace(-np.pi / 2, np.pi / 2, rings + 1); P = np.asarray(c) + np.outer(np.sin(t) * r * squash, axis)
    a = np.asarray([1., 0, 0]) if abs(axis[0]) < .9 else np.array([0, 0, 1.]); A = unit(a - axis * (a @ axis)); B = np.cross(axis, A); q = np.linspace(0, 2 * np.pi, seg + 1)
    N = (np.cos(q)[None, :, None] * A + np.sin(q)[None, :, None] * B) * np.cos(t)[:, None, None] + np.sin(t)[:, None, None] * axis / squash; V = np.asarray(c) + ((np.cos(q)[None, :, None] * A + np.sin(q)[None, :, None] * B) * np.cos(t)[:, None, None] + np.sin(t)[:, None, None] * axis * squash) * r
    U = np.stack(np.broadcast_arrays(np.linspace(0, 1, rings + 1)[:, None], np.linspace(0, 1, seg + 1)[None]), 2); uv = np.array(rect[:2]) + U * (np.array(rect[2:]) - rect[:2])
    f = quads_to_tris(np.array([(i * (seg + 1) + j, i * (seg + 1) + j + 1, (i + 1) * (seg + 1) + j + 1, (i + 1) * (seg + 1) + j) for i in range(rings) for j in range(seg)])); d = orient(dict(v=V.reshape(-1, 3), n=unit(N).reshape(-1, 3), uv=uv.reshape(-1, 2), f=f))
    a = np.linalg.norm(np.cross(d['v'][d['f'][:, 1]] - d['v'][d['f'][:, 0]], d['v'][d['f'][:, 2]] - d['v'][d['f'][:, 0]]), axis=1); d['f'] = d['f'][a > 1e-12]; return d

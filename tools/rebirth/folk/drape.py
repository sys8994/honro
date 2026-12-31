"""Patterns cut flat, as 한복 is, sewn by welding and draped with Blender's cloth solver while the person lowers the arms into the Idle pose.
A pattern is a front and a back panel in one plane; that plane is also the garment's texture space."""
import os, struct, sys, tempfile, time
import numpy as np
from scipy.spatial import Delaunay
from base import *


def bez(p, n=24):
    p = np.array(p, float); t = np.linspace(0, 1, n)[:, None]; return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]


def resample(p, h, n=None):
    p = np.asarray(p, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; n = n or max(2, int(round(d[-1] / h)) + 1); s = np.linspace(0, d[-1], n); return np.stack([np.interp(s, d, p[:, k]) for k in range(p.shape[1])], 1)


def inside(poly, q):
    x, y = q[:, 0], q[:, 1]; r = np.zeros(len(q), bool)
    for (x0, y0), (x1, y1) in zip(poly, np.roll(poly, -1, 0)):
        k = (y0 > y) != (y1 > y)
        if k.any(): r[k] ^= x[k] < (x1 - x0) * (y[k] - y0) / (y1 - y0) + x0
    return r


def panel(segs, H):
    P, lab = [], []
    for l, q in segs: q = resample(q, H); P.append(q[:-1]); lab += [l] * (len(q) - 1)
    b = np.concatenate(P); lo, hi = b.min(0), b.max(0); rows = np.arange(lo[1], hi[1], H * .866); q = np.concatenate([np.stack([np.arange(lo[0] + (i % 2) * H / 2, hi[0], H), np.full(len(np.arange(lo[0] + (i % 2) * H / 2, hi[0], H)), y)], 1) for i, y in enumerate(rows)])
    q = q[inside(b, q)]; q = q[cKDTree(resample(np.r_[b, b[:1]], H / 3)).query(q)[0] > H * .6]; p = np.r_[b, q]; t = Delaunay(p).simplices; t = t[inside(b, p[t].mean(1))]
    a, c = p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]; s = a[:, 0] * c[:, 1] - a[:, 1] * c[:, 0]; k = np.abs(s) > 1e-9; t, s = t[k], s[k]; t[s < 0] = t[s < 0][:, ::-1]; return p, t, np.array(lab)


class Pattern:
    """front and back panel, welded where both have an 'f' (fold) or 's' (seam) edge.  P: pattern plane per vertex, side: +1 front, -1 back, 0 seam"""
    def __init__(self, front, back, H):
        self.H = H; pf, tf, lf = panel(front, H); pb, tb, lb = panel(back, H); n = len(pf); seam = lambda p, l: np.r_[np.isin(l, ['f', 's']), np.zeros(len(p) - len(l), bool)]
        ends = lambda l: np.isin(np.roll(l, 1), ['f', 's']); sf = seam(pf, lf); sb = seam(pb, lb); sf[:len(lf)] |= ends(lf); sb[:len(lb)] |= ends(lb)
        I = np.nonzero(sf)[0]; d, i = cKDTree(pf[I]).query(pb); ok = sb & (d < H * .45); m = np.arange(len(pb)) + n; m[ok] = I[i[ok]]; keep = np.unique(m[m >= n]); new = np.full(n + len(pb), -1); new[:n] = np.arange(n); new[keep] = n + np.arange(len(keep)); m = new[m]
        self.P = np.r_[pf, pb[keep - n]]; self.side = np.ones(len(self.P)); self.side[n:] = -1; self.side[np.unique(m[ok])] = 0
        fl = np.r_[lf, np.full(n - len(lf), '-')]; bl = np.r_[lb, np.full(len(pb) - len(lb), '-')]; self.lab = np.r_[fl, bl[keep - n]]
        self.T = np.r_[tf, m[tb][:, ::-1]]; self.front = np.r_[np.ones(len(tf), bool), np.zeros(len(tb), bool)]; self.C = np.r_[pf[tf], pb[tb][:, ::-1]]
        e = np.sort(np.concatenate([self.T[:, [0, 1]], self.T[:, [1, 2]], self.T[:, [2, 0]]]), 1); self.E, c = np.unique(e, axis=0, return_counts=True); self.border = np.unique(self.E[c == 1])

    def rest(self): return np.c_[self.P, np.zeros(len(self.P))]


# ---------------------------------------------------------------- cuts
def tee(neck, line, cuff, width, pit, half, hem, hemhalf=None, vee=None, vee2=None, belly=.03, H=.010, dip=.010, split=0., low=.012, flare=None):
    """저고리, 배자, 두루마기: one T.  neck (x, y): where shoulder and collar meet; line: how far the fold falls per metre; cuff: half span; width: sleeve end;
    pit (x, y): under the arm; half: half width at the chest, hemhalf: at the hem; vee: where the collar crosses; belly: how full the sleeve hangs"""
    nx, ny = neck; hemhalf = hemhalf or half + .02; top = np.array([[x, ny - line * (x - nx)] for x in np.linspace(nx, cuff, 40)]); end = top[-1]; a = end + [-.004, -(flare or width)]; px, py = pit
    if flare: under = np.concatenate([bez([a, a - [.05, .012], [a[0] - (a[0] - px) * .55, a[1] - .006], [px + (a[0] - px) * .22, a[1] + (py - a[1]) * .45]], 40), bez([[px + (a[0] - px) * .22, a[1] + (py - a[1]) * .45], [px + .035, py - .02], [px + .004, py - .012], [half, py - .06]], 16)[1:]])     # 도포, 장삼: the sleeve hangs open to a deep square end
    elif cuff - px > .12: d = np.array([(a[0] - px), 0]); under = np.concatenate([bez([a, a - d * .35 - [0, belly], pit + d * .30 - [0, belly * .2], pit + np.array([.028, .006])], 40), bez([pit + np.array([.028, .006]), pit + np.array([.008, .002]), pit + np.array([.002, -.010]), [half, py - .05]], 10)[1:]])
    else: under = bez([a, a + [-.004, -.02], [half + .002, py - .02], [half, py - .05]], 10)
    side_ = np.concatenate([under, bez([[half, py - .05], [half, py - .05 - (py - hem) * .3], [hemhalf - (hemhalf - half) * .3, hem + (py - hem) * .3], [hemhalf, hem + dip]], 24)[1:]]); mir = lambda q: (q * [-1, 1])[::-1]
    def segs(front):
        x = np.linspace(hemhalf, -hemhalf, 60); h = np.stack([x, hem + dip * (np.abs(x) / hemhalf) ** 2.], 1)
        if front: v = np.array(vee, float); nk = np.concatenate([bez([[-nx, ny], [-nx + .004, ny - (ny - v[1]) * .35], [v[0] - .028, v[1] + (ny - v[1]) * .28], v], 24), bez([v, [v[0] + .034, v[1] + (ny - v[1]) * .26], [nx - .006, ny - (ny - v[1]) * .38], [nx, ny]], 24)[1:]])
        else: nk = bez([[-nx, ny], [-nx + .008, ny - low], [nx - .008, ny - low], [nx, ny]], 20)
        return [('f', top), ('c', np.array([end, a])), ('s', side_), ('h', h), ('s', mir(side_)), ('c', mir(np.array([end, a]))), ('f', mir(top)), ('n', nk)]
    return Pattern(segs(True), segs(False), H)


def breeches(waist, wy, crotch, knee, ky, ankle, ay, lean=.0, H=.011, seat=.04):
    """바지: wide legs, gathered at the ankle by the 대님.  waist: half width, crotch y, knee and ankle: (inner x, outer x)"""
    ki, ko = knee; ai, ao = ankle
    out = np.concatenate([bez([[waist, wy], [waist + .015, wy - .12], [ko + .015, crotch + .02], [ko, ky]], 40), bez([[ko, ky], [ko - .004, ky - .12], [ao + .012, ay + .14], [ao, ay]], 30)[1:]]); inn = np.concatenate([bez([[ai, ay], [ai - .008, ay + .14], [ki - .002, ky - .12], [ki, ky]], 30), bez([[ki, ky], [ki, ky + .14], [.030, crotch - .06], [0, crotch]], 30)[1:]]); mir = lambda q: (q * [-1, 1])[::-1]
    segs = lambda up: [('w', bez([[-waist, wy], [-waist * .4, wy + up], [waist * .4, wy + up], [waist, wy]], 30)), ('s', out), ('a', np.array([[ao, ay], [ai, ay]])), ('s', np.concatenate([inn, mir(inn)[1:]])), ('a', np.array([[-ai, ay], [-ao, ay]])), ('s', mir(out))]
    return Pattern(segs(0), segs(.02), H)


# ---------------------------------------------------------------- solver
CLOTH = dict(quality=6, mass=.35, tension_stiffness=30., compression_stiffness=15., shear_stiffness=8., bending_stiffness=6., tension_damping=3., compression_damping=3., shear_damping=3., bending_damping=.4, air_damping=1., pin_stiffness=1.)
to_b = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
to_g = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)


def simulate(X, T, rest, colliders, frames, pin=(), pins=None, hem=None, self_=True, keep=True, label='', force=None, thick=.0035, rest_at=None, **over):
    """X: start, rest: positions that give the lengths; colliders: (vertices or a list of them per frame, triangles); pins(frame) -> positions of `pin`.
    Returns every frame."""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('FOLK_THREADS', 2)); sc.frame_start = 1; sc.frame_end = frames + 1; sc.render.fps = 30
    def add(name, v, t): m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(v, float).tolist(), [], np.asarray(t).tolist()); m.update(); o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); return o
    def follow(o, path, fr):
        with open(path, 'wb') as fh: fh.write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, len(fr[0]), 1., 1., len(fr))); [fh.write(np.asarray(q, '<f4').tobytes()) for q in fr]
        m = o.modifiers.new('path', 'MESH_CACHE'); m.cache_format = 'PC2'; m.filepath = path; m.frame_start = 1; m.interpolation = 'LINEAR'
    out = []
    with tempfile.TemporaryDirectory() as td:
        for i, (v, t, *th) in enumerate(colliders):
            path = isinstance(v, (list, tuple)); o = add(f'c{i}', to_b(np.asarray(v[0] if path else v)), t)
            if path: follow(o, f'{td}/c{i}.pc2', [to_b(np.asarray(v[min(f, len(v) - 1)])) for f in range(frames + 1)])
            o.modifiers.new('collision', 'COLLISION'); o.collision.thickness_outer = th[0] if th else .002; o.collision.thickness_inner = .02; o.collision.cloth_friction = 2.5; o.collision.damping = .3
        c = add('cloth', to_b(X), T); c.shape_key_add(name='Basis'); r = c.shape_key_add(name='rest'); r.data.foreach_set('co', to_b(np.asarray(rest, float)).ravel()); r.value = 0; pin = np.asarray(pin, int)
        if len(pin):
            x = to_b(X).copy(); path = []
            for f in range(frames + 1): x[pin] = to_b(pins(f)); path.append(x.copy())
            follow(c, td + '/cloth.pc2', path); g = c.vertex_groups.new(name='pin'); g.add([int(i) for i in pin], 1., 'REPLACE')
        m = c.modifiers.new('cloth', 'CLOTH'); s = m.settings
        for k, v in {**CLOTH, **over}.items(): setattr(s, k, v)
        if len(pin): s.vertex_group_mass = 'pin'
        if hem is not None:
            h = c.vertex_groups.new(name='hem'); [h.add([int(i)], float(a), 'REPLACE') for i, a in enumerate(hem) if a > .01]; s.vertex_group_bending = 'hem'; s.bending_stiffness_max = max(s.bending_stiffness * 4, 24)
        s.rest_shape_key = c.data.shape_keys.key_blocks['rest']; k = m.collision_settings; k.collision_quality = 3; k.distance_min = thick; k.use_self_collision = self_; k.self_distance_min = thick; k.self_friction = 3.; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames + 1
        t0 = time.time(); sc.frame_set(1); out.append(np.asarray(X, np.float32))
        for f in range(1, frames + 1):
            sc.frame_set(f + 1); e = c.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; o = np.zeros(len(X) * 3, np.float32); e.vertices.foreach_get('co', o); out.append(to_g(o.reshape(-1, 3)))
            if f % 20 == 0 or f == frames: print(f'{label} {f}/{frames} {time.time() - t0:.0f}s moved {np.linalg.norm(out[-1] - out[-2], axis=1).mean() * 1000:.2f} mm', flush=True)
    return out


# ---------------------------------------------------------------- the person who puts it on
class Wearer:
    """the body from open arms (frame 0) to the pose the garments are made for"""
    def __init__(self, body, clip='Idle', phase=.25, open_=82, lower=36, settle=8, rest=34, legs=7, ease=None):
        rig = self.rig = body.rig; self.body = body; a = rig.local(); q = euler_quat([0, 0, np.deg2rad(open_)]); a = rig.turn(a, 'armL', q); a = rig.turn(a, 'armR', euler_quat([0, 0, -np.deg2rad(open_)]))
        for s, sg in (('L', 1), ('R', -1)): a = rig.turn(a, 'thigh' + s, euler_quat([0, 0, sg * np.deg2rad(legs)]))
        b = rig.local(clip, phase)
        if ease: b = ease(rig, b)
        i = rig.joints[0]; b[i] = b[i]; self.a, self.b = a, b; self.settle, self.lower, self.frames = settle, lower, settle + lower + rest; self.M = [rig.skin(self.loc(f)) for f in range(self.frames + 1)]; self.V = [body.at(M) for M in self.M]

    def loc(self, f):
        t = float(smooth(f, self.settle, self.settle + self.lower)); return {i: (self.a[i][0] + (self.b[i][0] - self.a[i][0]) * t, slerp(self.a[i][1], self.b[i][1], t)) for i in self.a}

    def flesh(self, lo=-9., hi=9., arms=True):
        """the body's surface between two heights as an animated collider"""
        t = self.body.tri; y = self.body.v[t][:, :, 1]; t = t[(y.max(1) > lo) & (y.min(1) < hi)]; t = t if arms else t[self.body.W[:, [self.rig.idx[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']].sum(1)[t].max(1) < .5]; u = np.unique(t); m = np.full(len(self.body.v), -1); m[u] = np.arange(len(u)); return [v[u] for v in self.V], m[t]

    def top(self, x, f=0, near=.012):
        v = self.V[f][:BODY_N]; v = v[self.body.W[:BODY_N, self.rig.idx['head']] < .25]; return np.array([v[np.abs(v[:, 0] - q) < near][:, 1].max() for q in np.atleast_1d(x)])

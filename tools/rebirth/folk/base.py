"""Shared ground of the folk builder: the game's own armatures and clips, MakeHuman bodies set on them, skinning.
Everything is in three.js axes and metres: +Y up, +Z ahead, the person's left = +X."""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '../jumo')]
from rig import Glb, accessor, blend, euler_quat, limit4, qmul, quat_mat, read_glb, skin_points, top4, unskin, vertex_normals, MH, SYS, REPO, SRC
import rig as _rig; _rig._CT.update({5120: np.int8, 5122: np.int16})
from body import apply, axis_rot, corners, frame, mh_rig, move, pose_mesh, read_obj, stretch, target
from scipy.spatial import cKDTree

WORK = os.path.join(SRC, 'work/folk'); os.makedirs(WORK, exist_ok=True)
RIGS = os.environ.get('FOLK_RIGS') or os.path.join(HERE, 'rigs')           # the armatures and clips as they were authored (act1_npc.py, act2_npc.py)
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def slerp(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float); d = a @ b
    if d < 0: b, d = -b, -d
    if d > .9995: q = a + (b - a) * t; return q / np.linalg.norm(q)
    o = np.arccos(d); return (np.sin((1 - t) * o) * a + np.sin(t * o) * b) / np.sin(o)


class Rig:
    """armature, inverse binds and every clip of one actor"""
    def __init__(self, path):
        self.j, self.d = read_glb(path); j = self.j; self.nodes = j['nodes']; self.joints = j['skins'][0]['joints']
        self.names = [self.nodes[i]['name'] for i in self.joints]; self.idx = {n: i for i, n in enumerate(self.names)}
        self.parent = {c: i for i, n in enumerate(self.nodes) for c in n.get('children', [])}
        self.ibm = np.array([m.reshape(4, 4).T for m in accessor(j, self.d, j['skins'][0]['inverseBindMatrices'])], float); self.bind = np.linalg.inv(self.ibm); self.rest = self.bind[:, :3, 3]
        self.clips = {}
        for a in j['animations']:
            c = self.clips[a['name']] = {}
            for ch in a['channels']:
                s = a['samplers'][ch['sampler']]; v = accessor(j, self.d, s['output']).astype(float); t = accessor(j, self.d, s['input'])[:, 0]
                c[ch['target']['node'], ch['target']['path']] = t, v

    def local(self, clip=None, phase=0.):
        """per joint (translation, quaternion)"""
        out = {}
        for i in self.joints:
            n = self.nodes[i]; T = np.array(n.get('translation', [0, 0, 0]), float); q = np.array(n.get('rotation', [0, 0, 0, 1]), float)
            for path in ('translation', 'rotation') if clip else ():
                if (i, path) in self.clips[clip]:
                    t, v = self.clips[clip][i, path]; end = max(x[0][-1] for x in self.clips[clip].values()); x = phase * end; k = int(np.clip(np.searchsorted(t, x) - 1, 0, max(len(t) - 2, 0))); f = np.clip((x - t[k]) / max(t[min(k + 1, len(t) - 1)] - t[k], 1e-9), 0, 1); b = v[min(k + 1, len(t) - 1)]
                    if path == 'rotation': q = slerp(v[k] / np.linalg.norm(v[k]), b / np.linalg.norm(b), f)
                    else: T = v[k] + (b - v[k]) * f
            out[i] = T, q
        return out

    def world(self, loc=None):
        out = {}; loc = loc or self.local()
        for i in self.joints:
            m = np.eye(4); m[:3, :3] = quat_mat(loc[i][1]); m[:3, 3] = loc[i][0]; out[i] = out[self.parent[i]] @ m if self.parent.get(i) in out else m
        return np.array([out[i] for i in self.joints])

    def skin(self, loc=None): return self.world(loc) @ self.ibm

    def turn(self, loc, name, quat=None, euler=None, t=1.):
        """a copy of loc with one joint turned towards a rotation given in the parent's space"""
        i = self.joints[self.idx[name]]; loc = dict(loc); loc[i] = loc[i][0], slerp(loc[i][1], quat if quat is not None else euler_quat(euler), t); return loc


# ---------------------------------------------------------------- MakeHuman bodies
_obj = read_obj(os.path.join(MH, '3dobjs/base.obj'))
BODY_N = 13380
AGES = ('baby', 'child', 'young', 'old')        # 1, 12, 25 and 90 years in MakeHuman's scale


def shape(sex='male', age=.3, weight=.5, muscle=.5, height=.5, child=None, detail=()):
    """age 0 = 25, 1 = 90 years; child: 0 = 1 year, 1 = 12 years (instead of age); weight, muscle, height 0..1, .5 = average"""
    v = _obj[0].copy(); ages = (('young', 1 - age), ('old', age)) if child is None else (('baby', 1 - child), ('child', child))
    tri = lambda x: [(n, w) for n, w in (('min', max(0, 1 - 2 * x)), ('average', 1 - abs(2 * x - 1)), ('max', max(0, 2 * x - 1))) if w > 1e-6]
    for a, wa in ages:
        if wa < 1e-6: continue
        apply(v, f'macrodetails/asian-{sex}-{a}', wa)
        for m, wm in tri(muscle):
            for b, wb in tri(weight):
                apply(v, f'macrodetails/universal-{sex}-{a}-{m}muscle-{b}weight', wa * wm * wb)
                for h, wh in tri(height):
                    if h != 'average': apply(v, f'macrodetails/height/{sex}-{a}-{m}muscle-{b}weight-{h}height', wa * wm * wb * wh)
                if sex == 'female' and child is None: apply(v, f'breast/female-{a}-{m}muscle-{b}weight-averagecup-minfirmness', wa * wm * wb * .4)
    for k, w in dict(detail).items(): apply(v, k, w)
    return v * .1


def groups(): return _obj[2]
def uvs(): return _obj[1]


SPLIT = [('clavicle', 'chest'), ('shoulder01', 'chest'), ('upperarm', 'arm'), ('lowerarm', 'fore'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('finger1', 'hand'), ('finger', 'curl'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'boot'), ('toe', 'boot'),
         ('pelvis', 'hips'), ('root', 'hips'), ('spine05', 'hips'), ('spine04', 'core'), ('spine03', 'core'), ('spine', 'chest'), ('breast', 'chest'), ('neck01', 'chest'), ('neck', 'neck')]


def weights(rig, w, n):
    """MakeHuman weights gathered onto the joints this armature has"""
    W = np.zeros((n, len(rig.names))); chest = 'chest' if 'chest' in rig.idx else 'core'
    for bone, rows in w.items():
        base, side = (bone[:-2], bone[-1]) if bone[-2:] in ('.L', '.R') else (bone, ''); g = next((g for p, g in SPLIT if base.startswith(p)), 'head')
        i = np.array([r[0] for r in rows]); x = np.array([r[1] for r in rows]); k = i < n; i, x = i[k], x[k]
        if g == 'neck': t = {'neck02': .35, 'neck03': .75}[base]; W[i, rig.idx['head']] += x * t; W[i, rig.idx[chest]] += x * (1 - t); continue
        if g == 'chest': g = chest
        if g == 'curl' and 'curlL' not in rig.idx: g = 'hand'
        W[i, rig.idx[g + (side if g in ('arm', 'fore', 'hand', 'curl', 'thigh', 'shin', 'boot') else '')]] += x
    s = W.sum(1); W[s < 1e-6, rig.idx['head']] = 1; return W / W.sum(1, keepdims=True)


class Body:
    """a MakeHuman figure standing in the bind pose of a rig: arms and legs drawn along the rig's own bones"""
    def __init__(self, rig, spec, tall, curl=(20, 30, 20), toe=8, head=1., shoulders=1.):
        v = shape(**spec); h = v[:BODY_N, 1].max() - v[:BODY_N, 1].min(); v *= tall / h; v[:, 1] -= v[:BODY_N, 1].min(); B, w = mh_rig(v); self.w = w; J = {n: rig.rest[i] for n, i in rig.idx.items()}
        c = B['spine03']['head']; v[:, 2] -= c[2] + .012; B, _ = mh_rig(v); X = {'root': np.eye(4)}
        # the trunk keeps its shape; the hips joint of the rig decides how high the legs reach
        hip = (B['upperleg01.L']['head'] + B['upperleg01.R']['head']) / 2; self.lift = lift = J['thighL'][1] - hip[1]
        up = np.eye(4); up[1, 3] = lift * .5; p = B['neck03']['head']; X['neck03'] = X['head'] = up @ move(np.eye(3) * head, p, p)         # a child's head, or a small old one
        for b in ('spine05', 'pelvis.L', 'pelvis.R'): X[b] = up
        for s, sg in (('L', 1), ('R', -1)):
            a, e, h_ = (B[f'{b}.{s}']['head'] for b in ('upperarm01', 'lowerarm01', 'wrist')); A, E, H = J['arm' + s], J['fore' + s], J['hand' + s]; A = A * [shoulders, 1, 1]; E = E * [shoulders, 1, 1]; H = H * [shoulders, 1, 1]
            n0 = np.cross(e - a, h_ - e); n1 = np.array([-1., 0, 0]); clav = move(np.eye(3), a, A); X['clavicle.' + s] = np.eye(4) * .5 + clav * .5; X['shoulder01.' + s] = clav
            up_ = stretch(frame(e - a, n0), frame(E - A, n1), np.linalg.norm(E - A) / np.linalg.norm(e - a), a, A); X['upperarm01.' + s] = X['upperarm02.' + s] = up_
            G0, G1 = frame(h_ - e, n0), frame(H - E, n1); k = np.linalg.norm(H - E) / np.linalg.norm(h_ - e)
            P = {i: B[f'finger{i}-1.{s}']['head'] for i in range(1, 6)}; d0 = P[3] - h_; back = np.cross(P[2] - P[5], d0); tip = B[f'finger3-3.{s}']['tail'] - B[f'finger3-1.{s}']['head']; back = back if back @ tip < 0 else -back
            Rh = frame(np.array([-sg * .03, -1., .03]), np.array([sg * 1., 0, .16])) @ frame(d0, back).T
            rel = (G1 @ G0.T).T @ Rh; ax = unit(h_ - e)
            from scipy.spatial.transform import Rotation; q = Rotation.from_matrix(rel).as_quat(); tw = 2 * np.arctan2(q[:3] @ ax, q[3]); tw = (tw + np.pi) % (2 * np.pi) - np.pi
            X['lowerarm01.' + s] = move(G1 @ np.diag([k, 1, 1]) @ G0.T @ axis_rot(ax, tw * .15), e, E); X['lowerarm02.' + s] = move(G1 @ np.diag([k, 1, 1]) @ G0.T @ axis_rot(ax, tw * .6), h_, H); X['wrist.' + s] = move(Rh, h_, H)
            for i in range(1, 5): X[f'metacarpal{i}.{s}'] = X['wrist.' + s]
            for i in range(1, 6):
                par = X['wrist.' + s]
                for n in (1, 2, 3):
                    b = B[f'finger{i}-{n}.{s}']; f = unit(b['tail'] - b['head'])
                    if i == 1: ref = B[f'finger1-3.{s}']['tail'] - B[f'finger1-1.{s}']['head']; bk = np.cross(np.cross(ref, back), ref); ax_ = unit(np.cross(f, bk)); t = np.deg2rad((4, 14, 16)[n - 1])
                    else: ax_ = unit(np.cross(f, back)); t = np.deg2rad(curl[n - 1] * (.75 + .125 * (i - 2)))
                    m = move(axis_rot(-ax_, t), b['head'], b['head'])
                    if i > 1 and n == 1: m = move(axis_rot(unit(back) * sg, np.deg2rad((0, 0, -7, 0, 6, 13)[i])), b['head'], b['head']) @ m
                    par = par @ m; X[f'finger{i}-{n}.{s}'] = par
            a, k_, f = (B[f'{b}.{s}']['head'] for b in ('upperleg01', 'lowerleg01', 'foot')); A, K, F = J['thigh' + s], J['shin' + s], J['boot' + s]; x = np.array([1., 0, 0])
            X['upperleg01.' + s] = X['upperleg02.' + s] = stretch(frame(k_ - a, x), frame(K - A, x), np.linalg.norm(K - A) / np.linalg.norm(k_ - a), a, A)
            X['lowerleg01.' + s] = X['lowerleg02.' + s] = stretch(frame(f - k_, x), frame(F - K, x), np.linalg.norm(F - K) / np.linalg.norm(f - k_), k_, K); fd = B['foot.' + s]['tail'] - f; X['foot.' + s] = X['toe1-1.' + s] = move(axis_rot([0, 1, 0], -np.arctan2(fd[0], fd[2]) + sg * np.deg2rad(toe)), f, F)
        out = pose_mesh(v, B, w, X); out[:, 1] -= min(0, out[:BODY_N, 1].min()); self.v = out; self.B, self.X, self.v0 = B, X, v; self.unit = .1 * tall / h; self.W = weights(rig, w, len(out)); self.rig = rig
        q = [f for g, F in _obj[2].items() if g == 'body' for f in F]; self.quads = q; self.tri = np.array([[f[0][0], f[i][0], f[i + 1][0]] for f in q for i in range(1, len(f) - 1)])

    def at(self, M): return skin_points(M, self.W, self.v)

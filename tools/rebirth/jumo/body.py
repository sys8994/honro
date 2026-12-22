"""MakeHuman (CC0) base + targets -> 주모 body in Idle pose space. Writes WORK/body.npz."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import *

T = os.path.join(MH, 'targets')

AGE = .47          # 0 = 25 years, 1 = 90 years (MakeHuman scale); finer wrinkles are added in the maps
WEIGHT = .33       # 0 average, 1 maximum
HEIGHT_MIN = 0     # share of the "short" target
ASIAN = 1.

FACE = {
    # a woman of about 48: broad cheekbones under full cheeks, a soft jaw, open but heavy-lidded eyes, a closed mouth that could smile
    'head/head-oval': 0.46, 'head/head-round': 0.0, 'head/head-age-incr': 0.3, 'head/head-fat-incr': 0.0, 'head/head-back-scale-depth-incr': .45, 'head/head-scale-horiz-decr': .06,
    'cheek/*-cheek-volume-incr': 0.24, 'cheek/*-cheek-bones-incr': 0.66, 'cheek/*-cheek-trans-down': 0.16,
    'chin/chin-prominent-decr': .06, 'chin/chin-width-decr': 0.06, 'chin/chin-height-decr': 0.06, 'chin/chin-jaw-drop-incr': 0.16,
    'neck/neck-double-incr': .20, 'neck/neck-scale-horiz-decr': .10,
    'eyes/*-eye-epicanthus-in': .50, 'eyes/*-eye-eyefold-down': .30, 'eyes/*-eye-eyefold-angle-down': .25, 'eyes/*-eye-corner2-down': .10, 'eyes/*-eye-height2-incr': .22, 'eyes/*-eye-height1-incr': .10,
    'eyes/*-eye-bag-incr': 0.45, 'eyes/*-eye-bag-out': .18, 'eyes/*-eye-scale-incr': 0.4,
    'nose/nose-scale-horiz-incr': .06, 'nose/nose-width1-incr': .08, 'nose/nose-width3-incr': .14, 'nose/nose-flaring-incr': .10, 'nose/nose-scale-depth-decr': .08, 'nose/nose-point-width-incr': .24, 'nose/nose-volume-incr': .02, 'nose/nose-scale-vert-decr': .22, 'nose/nose-hump-decr': .35,
    'mouth/mouth-laugh-lines-in': 0.46, 'mouth/mouth-dimples-in': .06, 'mouth/mouth-scale-horiz-incr': 0.02, 'mouth/mouth-lowerlip-volume-incr': .02, 'mouth/mouth-trans-up': .12,
    'mouth/mouth-angles-up': 0.1,
    'eyebrows/eyebrows-angle-down': .10, 'eyebrows/eyebrows-trans-down': .30, 'forehead/forehead-trans-backward': .25, 'forehead/forehead-temple-decr': .10, 'forehead/forehead-scale-vert-decr': 0.55,
    'ears/*-ear-lobe-incr': .30, 'ears/*-ear-wing-decr': .20,
    # small natural asymmetry
    'asym/asym-eye-1-l': .12, 'asym/asym-mouth-1-r': .18, 'asym/asym-nose-1-l': .14, 'asym/asym-brown-1-r': .25, 'asym/asym-cheek-1-l': .15, 'asym/asym-jaw-1-r': .15,
    'expression/units/asian/eye-left-slit': .03, 'expression/units/asian/eye-right-slit': .09, 'expression/units/asian/mouth-compression': .24,
    'expression/units/asian/mouth-corner-puller': 0.12, 'expression/units/asian/eyebrows-left-inner-up': .20, 'expression/units/asian/eyebrows-right-inner-up': .16,
}
BODY = {
    'armslegs/*-hand-fingers-diameter-incr': .45, 'armslegs/*-hand-scale-incr': .10, 'armslegs/*-lowerarm-fat-incr': .25,
    'torso/torso-scale-horiz-incr': .1, 'stomach/stomach-tone-decr': .3,
}


def read_obj(path):
    v, vt, groups, cur = [], [], {}, None
    for line in open(path):
        s = line.split()
        if not s: continue
        if s[0] == 'v': v.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': vt.append([float(x) for x in s[1:3]])
        elif s[0] == 'g': cur = groups.setdefault(s[1] if len(s) > 1 else '', [])
        elif s[0] == 'f':
            if cur is None: cur = groups.setdefault('', [])
            cur.append([tuple(int(y) - 1 if y else -1 for y in (x.split('/') + [''])[:2]) for x in s[1:]])
    return np.array(v), np.array(vt), groups


_cache = {}


def target(name):
    if name not in _cache:
        rows = [l.split() for l in open(os.path.join(T, name + '.target')) if l.strip() and not l.startswith('#')]
        _cache[name] = (np.array([int(r[0]) for r in rows], int).reshape(-1), np.array([[float(x) for x in r[1:4]] for r in rows]).reshape(-1, 3))
    return _cache[name]


def apply(v, name, w):
    for side in (['l', 'r'] if '*' in name else ['']):
        i, d = target(name.replace('*', side)); v[i] += d * w


def shape(face=FACE, body=BODY, age=AGE, weight=WEIGHT):
    v, vt, groups = read_obj(os.path.join(MH, '3dobjs/base.obj'))
    for a, wa in (('young', 1 - age), ('old', age)):
        for e, we in (('asian', ASIAN), ('caucasian', 1 - ASIAN)):
            if we: apply(v, f'macrodetails/{e}-female-{a}', wa * we)
        for b, wb in (('averageweight', 1 - weight), ('maxweight', weight)):
            apply(v, f'macrodetails/universal-female-{a}-averagemuscle-{b}', wa * wb)
            apply(v, f'macrodetails/height/female-{a}-averagemuscle-{b}-minheight', wa * wb * HEIGHT_MIN)
            apply(v, f'breast/female-{a}-averagemuscle-{b}-averagecup-minfirmness', wa * wb * .5)
    for k, w in {**body, **face}.items(): apply(v, k, w)
    return v * .1, vt, groups      # metres


# ---- MakeHuman skeleton ---------------------------------------------------------------------------------------------

def mh_rig(v):
    s = json.load(open(os.path.join(MH, 'rigs/default.mhskel')))
    J = {k: v[i].mean(0) for k, i in s['joints'].items()}
    w = json.load(open(os.path.join(MH, 'rigs/default_weights.mhw')))['weights']
    B = {k: dict(head=J[b['head']], tail=J[b['tail']], parent=b['parent']) for k, b in s['bones'].items()}
    return B, w


GROUP = [('clavicle', 'core'), ('shoulder01', 'core'), ('upperarm', 'arm'), ('lowerarm', 'fore'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('finger', 'hand'),
         ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'boot'), ('toe', 'boot'), ('pelvis', 'hips'), ('root', 'hips'), ('spine05', 'hips'), ('spine', 'core'), ('breast', 'core'),
         ('neck01', 'core'), ('neck', 'neck')]


def weights15(rig, w, n):
    """MakeHuman weights grouped onto the 15 game joints."""
    W = np.zeros((n, len(rig.names)))
    for bone, rows in w.items():
        base, side = (bone[:-2], bone[-1]) if bone[-2:] in ('.L', '.R') else (bone, '')
        joint = next((g for p, g in GROUP if base.startswith(p)), 'head')
        i = np.array([r[0] for r in rows]); x = np.array([r[1] for r in rows]); k = i < n; i, x = i[k], x[k]
        if joint == 'neck':                     # the neck has no joint of its own: shared by torso and head
            t = {'neck02': .45, 'neck03': .75}[base]
            W[i, rig.idx['head']] += x * t; W[i, rig.idx['core']] += x * (1 - t)
        else:
            W[i, rig.idx[joint + (side if joint in ('arm', 'fore', 'hand', 'thigh', 'shin', 'boot') else '')]] += x
    s = W.sum(1); W[s < 1e-6, rig.idx['head']] = 1
    return W / W.sum(1, keepdims=True)


def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = a @ b; x = np.cross(a, b); s = np.linalg.norm(x)
    if s < 1e-9: return np.eye(3)
    return axis_rot(x / s, np.arctan2(s, c))


def axis_rot(u, t):
    u = np.asarray(u, float) / np.linalg.norm(u); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


def pose_mesh(v, B, w, X):
    """linear blend with per-bone 4x4 X (missing bones inherit the parent)."""
    order = []

    def mat(b):
        while b is not None and b not in X: b = B[b]['parent']
        return X[b] if b else np.eye(4)
    out = np.zeros_like(v); tot = np.zeros(len(v))
    for bone, rows in w.items():
        i = np.array([r[0] for r in rows]); x = np.array([r[1] for r in rows]); M = mat(bone)
        np.add.at(out, i, (v[i] @ M[:3, :3].T + M[:3, 3]) * x[:, None]); np.add.at(tot, i, x)
    k = tot > 1e-6; out[k] /= tot[k, None]; out[~k] = v[~k]
    return out


def move(R, at, to):
    m = np.eye(4); m[:3, :3] = R; m[:3, 3] = to - R @ at; return m


# ---- MakeHuman proxies (eyes, lashes, brows) bound to the base mesh ---------------------------------------------------

def proxy(v, path):
    """returns fitted verts, uv, quads [(vert, uv) ...] of a .mhclo asset on the morphed base mesh v (metres)."""
    rows, scale, obj, on = [], {}, None, False
    for l in open(path):
        s = l.split()
        if not s or s[0] == '#': continue
        if s[0] in ('x_scale', 'y_scale', 'z_scale'): scale[s[0][0]] = (int(s[1]), int(s[2]), float(s[3]))
        elif s[0] == 'obj_file': obj = s[1]
        elif s[0] == 'verts': on = True
        elif on:
            if s[0].lstrip('-').isdigit(): rows.append([float(x) for x in s])
            else: on = False
    S = [abs(v[scale[c][0], k] - v[scale[c][1], k]) / scale[c][2] if c in scale else .1 for k, c in enumerate('xyz')]
    out = []
    for r in rows:
        if len(r) == 1: out.append(v[int(r[0])])
        else: out.append(sum(v[int(r[k])] * r[3 + k] for k in range(3)) + np.array(r[6:9]) * S)
    _, vt, g = read_obj(os.path.join(os.path.dirname(path), obj))
    return np.array(out), vt, [f for q in g.values() for f in q]


def corners(faces, vt=None):
    """split (vert, uv) corners into unique render vertices: vert index, uv, triangles"""
    key, vi, uv, tri = {}, [], [], []
    for f in faces:
        c = []
        for k in f:
            if k not in key:
                key[k] = len(vi); vi.append(k[0]); uv.append(vt[k[1]] if vt is not None and k[1] >= 0 else (0, 0))
            c.append(key[k])
        tri += [[c[0], c[i], c[i + 1]] for i in range(1, len(c) - 1)]
    uv = np.array(uv, float); uv[:, 1] = 1 - uv[:, 1]
    return np.array(vi), uv, np.array(tri)


# ---- pose ------------------------------------------------------------------------------------------------------------
SCALE = 1.085
FOOT = {'L': (.12, 6), 'R': (.12, 6)}


def frame(d, n):
    d = d / np.linalg.norm(d); n = n - d * (n @ d); n = n / np.linalg.norm(n)
    return np.stack([d, n, np.cross(d, n)], 1)


def stretch(F0, F1, s, at, to):
    """maps frame F0 at point `at` onto F1 at `to` with stretch s along the first axis."""
    return move(F1 @ np.diag([s, 1, 1]) @ F0.T, at, to)


# hand = direction of the metacarpals, direction the BACK of the hand faces; curls per finger (deg): thumb .. little
HAND = {            # both hands wring a rag: it runs through her closed left hand, the right one closes loosely over its loose end, thumb on top
    'L': dict(dir=(-0.441, -0.857, 0.266), back=(0.235, 0.296, 0.926), curl=[(5.3, 39.7, 38.8), (60.9, 74.6, 44.3), (66.1, 80.6, 47.3), (70.2, 83.6, 49.3), (74.5, 85.6, 50.3)], spread=(-6, -1, 0, 1, 2), thumb=(-9.8, 0)),
    'R': dict(dir=(0.722, -0.548, 0.422), back=(-0.134, 0.677, 0.724), curl=[(16.0, 28.1, 41.9), (27.7, 69.8, 37.4), (39.2, 79.8, 45.4), (47.7, 84.8, 49.4), (56.2, 87.8, 51.4)], spread=(-5, -2, 0, 1, 3), thumb=(65.1, 0)),
}


def pose(v, B, w, rig, M=None, arms=1.):
    """returns pose-space vertices. arms 0 = MakeHuman A-pose, 1 = Idle arms (used to animate the cloth collider)."""
    M = rig.world(POSE) if M is None else M
    J = {n: M[i][:3, 3] for n, i in rig.idx.items()}
    X = {}
    # torso: put the hips and the shoulders of the rig under the MakeHuman ones (translation in z only, tiny)
    root = np.eye(4); X['root'] = root
    core = M[rig.idx['core']] @ rig.ibm[rig.idx['core']]; hips = M[rig.idx['hips']] @ rig.ibm[rig.idx['hips']]
    for b in ('spine05', 'pelvis.L', 'pelvis.R'): X[b] = hips
    for b in ('spine04', 'spine03', 'spine02', 'spine01', 'neck01'): X[b] = core
    head = M[rig.idx['head']] @ rig.ibm[rig.idx['head']]
    X['neck02'] = core * .55 + head * .45; X['neck03'] = core * .25 + head * .75; X['head'] = head
    for s in 'LR':
        sg = 1 if s == 'L' else -1
        a, e, h = (B[f'{b}.{s}']['head'] for b in ('upperarm01', 'lowerarm01', 'wrist'))
        A, E, H = J['arm' + s], J['fore' + s], J['hand' + s]
        n0 = np.cross(e - a, h - e); n1 = np.cross(E - A, H - E)
        if arms < 1:            # interpolate joint positions on the sphere for the collider animation
            t = arms * arms * (3 - 2 * arms)
            a0 = (core @ np.r_[a, 1])[:3]; A = a0 + (A - a0) * t
            L1 = np.linalg.norm(e - a); L2 = np.linalg.norm(h - e); T1 = np.linalg.norm(E - J['arm' + s]); T2 = np.linalg.norm(H - E)
            d1 = slerp((e - a) / L1, (E - J['arm' + s]) / T1, t); d2 = slerp((h - e) / L2, (H - E) / T2, t)
            E = A + d1 * (L1 + (T1 - L1) * t); H = E + d2 * (L2 + (T2 - L2) * t); n1 = np.cross(d1, d2)
        clav = move(np.eye(3), a, A); X['clavicle.' + s] = core * .5 + clav * .5; X['shoulder01.' + s] = clav
        F0, F1 = frame(e - a, n0), frame(E - A, n1)
        up = stretch(F0, F1, np.linalg.norm(E - A) / np.linalg.norm(e - a), a, A)
        X['upperarm01.' + s] = X['upperarm02.' + s] = up
        G0, G1 = frame(h - e, n0), frame(H - E, n1)
        k = np.linalg.norm(H - E) / np.linalg.norm(h - e)
        lo = stretch(G0, G1, k, e, E); X['lowerarm01.' + s] = lo
        # hand frame: metacarpal direction and back of the hand from the MakeHuman joints
        P = {i: B[f'finger{i}-1.{s}']['head'] for i in range(1, 6)}
        d0 = P[3] - h; back0 = np.cross(P[2] - P[5], d0) * sg
        # back of the hand: away from the finger curl direction
        tip = B[f'finger3-3.{s}']['tail'] - B[f'finger3-1.{s}']['head']; back0 = back0 if back0 @ tip < 0 else -back0
        spec = HAND[s]; D1 = np.array(spec['dir'], float); N1 = np.array(spec['back'], float)
        if arms < 1: Rm = lo[:3, :3] @ np.linalg.inv(np.diag([1, 1, 1])); D1 = Rm @ d0; N1 = Rm @ back0
        Rh = frame(D1, N1) @ frame(d0, back0).T
        # share the forearm twist
        Rl = G1 @ G0.T; rel = Rl.T @ Rh; q = mat_quat(rel); ax = (h - e) / np.linalg.norm(h - e)
        tw = 2 * np.arctan2(q[:3] @ ax, q[3]); tw = (tw + np.pi) % (2 * np.pi) - np.pi
        half = G1 @ np.diag([k, 1, 1]) @ G0.T @ axis_rot(ax, tw * .55); X['lowerarm02.' + s] = move(half, h, H)
        X['wrist.' + s] = move(Rh, h, H); X['lowerarm01.' + s] = move(G1 @ np.diag([k, 1, 1]) @ G0.T @ axis_rot(ax, tw * .12), e, E)
        for i in range(1, 5): X[f'metacarpal{i}.{s}'] = X['wrist.' + s]
        for i in range(1, 6):
            par = X['wrist.' + s]; side = np.cross(d0, back0); side /= np.linalg.norm(side)
            for j in (1, 2, 3):
                b = B[f'finger{i}-{j}.{s}']; f = b['tail'] - b['head']; f = f / np.linalg.norm(f)
                if i == 1:
                    ref = B[f'finger1-3.{s}']['tail'] - B[f'finger1-1.{s}']['head']; bk = np.cross(np.cross(ref, back0), ref)
                    c = np.cross(f, bk + side * .001); c /= np.linalg.norm(c)
                else:
                    c = np.cross(f, back0); c /= np.linalg.norm(c)
                t = np.deg2rad(spec['curl'][i - 1][j - 1]) * (arms if arms < 1 else 1)
                R = axis_rot(-c, t)
                if j == 1 and i > 1: R = axis_rot(back0 * sg, np.deg2rad(spec['spread'][i - 1])) @ R
                if j == 1 and i == 1: R = axis_rot(back0 * sg, np.deg2rad(spec['thumb'][0])) @ R
                m = np.eye(4); m[:3, :3] = R; m[:3, 3] = b['head'] - R @ b['head']
                par = par @ m; X[f'finger{i}-{j}.{s}'] = par
        # legs follow the Idle stance, feet flat
        a, k_, f = (B[f'{b}.{s}']['head'] for b in ('upperleg01', 'lowerleg01', 'foot'))
        A, K, F = J['thigh' + s], J['shin' + s], J['boot' + s]
        n0 = np.array([1., 0, 0]); th = stretch(frame(k_ - a, n0), frame(K - A, n0), np.linalg.norm(K - A) / np.linalg.norm(k_ - a), a, A)
        X['upperleg01.' + s] = X['upperleg02.' + s] = th
        sh = stretch(frame(f - k_, n0), frame(F - K, n0), np.linalg.norm(F - K) / np.linalg.norm(f - k_), k_, K)
        X['lowerleg01.' + s] = X['lowerleg02.' + s] = sh
        fd = B['foot.' + s]['tail'] - f; yaw = np.arctan2(fd[0], fd[2])
        X['foot.' + s] = move(axis_rot([0, 1, 0], -yaw + sg * np.deg2rad(FOOT[s][1])), f, F)
        X['toe1-1.' + s] = X['foot.' + s]
    return pose_mesh(v, B, w, X), X


def slerp(a, b, t):
    o = np.arccos(np.clip(a @ b, -1, 1))
    return a if o < 1e-6 else (np.sin((1 - t) * o) * a + np.sin(t * o) * b) / np.sin(o)


def mat_quat(R):
    from scipy.spatial.transform import Rotation
    return Rotation.from_matrix(R).as_quat()


# hand sculpting on top of the targets: centre and radii of a soft brush, displacement (all mm, her left side), factor on her right side
BRUSH = [((40, 1431, 92), (15, 11, 20), (1.0, -1.0, .8), 1.15),         # soft jowl
         ((25, 1423, 110), (8, 9, 14), (-.3, .2, -.8), 1.),             # notch between jowl and chin
         ((52, 1466, 92), (15, 15, 22), (1.6, 0, 1.4), 1.05),           # full cheek
         ((54, 1490, 102), (13, 10, 18), (1.8, .4, 1.6), 1.05),         # cheekbone
         ((31, 1464, 118), (8, 9, 14), (.5, -.2, 1.0), 1.15),           # fold beside the nose
         ((24, 1458, 122), (3.4, 9, 9), (0, 0, -.6), 1.),               # nose to mouth crease
         ((33, 1523, 124), (15, 4.5, 12), (0, -.35, .6), 1.6),          # the upper lid hangs a little, more on her right
         ((31, 1500, 121), (11, 3.6, 10), (0, -.2, .7), .9),            # bag below the eye
         ((30, 1493.5, 121), (13, 3.2, 10), (0, 0, -.6), .9),           # and the hollow under it
         ((0, 1612, -10), (48, 40, 62), (0, 4.5, 0.), 1.), ((0, 1570, -75), (70, 45, 40), (0, 0, -5), 1.)]      # round, high back of the skull


def sculpt(v):
    p = v * 1000; o = p.copy()
    for c, r, d, k in BRUSH:
        for sg, f in (((1, .5), (-1, .5 * k)) if c[0] == 0 else ((1, 1.), (-1, k))):
            q = (p - np.array([c[0] * sg, c[1], c[2]])) / r; o += np.exp(-(q ** 2).sum(1))[:, None] * np.array([d[0] * sg, d[1], d[2]]) * f
    m = (np.abs(p[:, 0]) < 27) & (p[:, 2] > 116) & (np.abs(p[:, 1] - 1445.4) < 2.6); y = p[m, 1] - 1445.4; o[m, 1] -= np.where(y > 0, .75, -.45) * np.exp(-(y / 1.8) ** 2)          # lips meet
    return o / 1000


def close_lips(v, g):
    """the lips touch along their whole length: finds the open slit seen from the front and shuts it"""
    from kit import Rays
    t = np.array([[q[0][0], q[i][0], q[i + 1][0]] for q in g['body'] for i in (1, 2)]); t = t[(v[t][:, :, 1].min(1) > 1.40) & (v[t][:, :, 1].max(1) < 1.50)]; p = v.copy()
    for _ in range(2):
        ry = Rays(p, t); xs = np.linspace(-.030, .030, 41); ys = np.arange(1.432, 1.460, .00012); X, Y = np.meshgrid(xs, ys, indexing='ij'); d, k = ry.cast(np.stack([X, Y, 0 * X + .3], -1).reshape(-1, 3), np.tile([0, 0, -1.], (X.size, 1)), 0, .3); z = np.where(k >= 0, .3 - d, 0).reshape(X.shape); lip = z.max(1); lo, hi = np.full(41, np.nan), np.full(41, np.nan)
        for i in range(41):
            o = z[i] < np.array([z[i][max(j - 28, 0):j + 29].max() for j in range(len(ys))]) - .0030; o &= np.abs(ys - 1.4445) < .007
            if o.any(): lo[i], hi[i] = ys[o].min(), ys[o].max()
        ok = ~np.isnan(lo)
        if not ok.any(): break
        c = np.interp(xs, xs[ok], ((lo + hi) / 2)[ok]); h = np.where(ok, (hi - lo) / 2, 0); x, y = p[:, 0], p[:, 1]; m = np.nonzero((np.abs(x) < .034) & (np.abs(y - 1.4445) < .016) & (p[:, 2] > np.interp(x, xs, lip) - .013))[0]; cy = np.interp(x[m], xs, c); hy = np.interp(x[m], xs, np.convolve(np.pad(h, 1, 'edge'), [.25, .5, .25], 'valid')); e = y[m] - cy
        p[m, 1] -= np.where(np.abs(e) < hy, e * .92, np.sign(e) * hy * .92 * np.exp(-np.maximum(np.abs(e) - hy, 0) / .0060)); print('lips: opening up to %.1f mm closed' % (2000 * np.nanmax(h)))
    return p


def clear_eyes(v, g, gap=.00045):
    """the lids lie on the eyeball and on the bulge of the cornea, never inside them"""
    from head import balls_of, profile
    v = v.copy(); low = v[:13380]
    for o, R, u, w_, f in balls_of(v, g):
        d = low - o; r = np.linalg.norm(d, axis=1); th = np.arccos(np.clip(d @ f / r, -1, 1)); want = R * profile(th) + gap; k = (r < want) & (r > R * .80) & (th < 1.2); low[k] = o + d[k] * (want / r)[k, None]
    v[:13380] = low; return v


def long_fingers(v, B, w, k=1.09, taper=.13):
    """the last two segments of the fingers are drawn out and the tips taper"""
    X = {}; ends = []
    for s in 'LR':
        for i in range(2, 6):
            a, b, c = (B[f'finger{i}-{j}.{s}'][e].copy() for j, e in ((2, 'head'), (3, 'head'), (3, 'tail'))); u, t = b - a, c - b; L = np.linalg.norm(t); u /= np.linalg.norm(u); t /= L; b1 = a + (b - a) * k; c1 = b1 + (c - b) * k
            X[f'finger{i}-2.{s}'] = move(np.eye(3) + (k - 1) * np.outer(u, u), a, a); X[f'finger{i}-3.{s}'] = move(np.eye(3) + (k - 1) * np.outer(t, t), b, b1); B[f'finger{i}-2.{s}']['tail'] = b1; B[f'finger{i}-3.{s}'].update(head=b1, tail=c1); ends.append((f'finger{i}-3.{s}', b1, t, L * k))
    o = pose_mesh(v, B, w, X)
    for name, b, t, L in ends:
        i = np.array([r[0] for r in w[name]]); x = np.array([r[1] for r in w[name]]); d = o[i] - b; q = d @ t; o[i] -= (d - q[:, None] * t) * (taper * x * np.clip(q / L, 0, 1.1) ** 1.3)[:, None]
    return o


def prepared():
    """scaled A-pose base mesh, standing on y=0, neck/head joint centred under the rig; MakeHuman bones and weights"""
    v, vt, g = shape()
    v = v * SCALE; v[:, 1] -= v[:13380, 1].min()
    v[:, 2] -= .028         # spine over the hips joint like the original
    v = clear_eyes(close_lips(sculpt(v), g), g)
    B, w = mh_rig(v); v = long_fingers(v, B, w)
    return v, vt, g, B, w

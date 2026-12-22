"""Base body: CC0 sculpt (Blender Studio human base meshes) posed onto Seolo's rest skeleton.
Output work/body.npz: levels 1 and 3 in the rest pose, dense weights of level 1."""
from common import *
import bpy

d = np.load(f'{WORK}/hbm.npz')
v0, li, ls, fs = d['b0_v'], d['b0_li'], d['b0_ls'], d['fs']
face = np.split(li, np.cumsum(ls)[:-1])
g, JN, JW = skeleton()
T = {k: m[:3, 3] for k, m in JW.items()}


def loop(a, b):
    """centre of the vertices shared by face sets a and b"""
    A = set(np.concatenate([face[i] for i in np.where(np.isin(fs, a))[0]])); B = set(np.concatenate([face[i] for i in np.where(np.isin(fs, b))[0]]))
    return v0[list(A & B)].mean(0)


def slice_c(y, x0, x1):
    s = v0[(abs(v0[:, 1] - y) < .02) & (v0[:, 0] > x0) & (v0[:, 0] < x1)]
    return np.r_[(s[:, 0].min() + s[:, 0].max()) / 2, y, (s[:, 2].min() + s[:, 2].max()) / 2]


S = {'pelvis': np.r_[0, .93, .005], 'spine_01': np.r_[0, 1.01, .0], 'spine_02': np.r_[0, 1.09, .0], 'spine_03': np.r_[0, 1.15, -.01],
     'neck_01': np.r_[0, 1.425, .015], 'head': np.r_[0, 1.516, .057], 'head_end': np.r_[0, 1.684, .05],
     'clavicle_l': np.r_[.022, 1.385, .02], 'upperarm_l': np.r_[.178, 1.355, -.012], 'lowerarm_l': loop([21], [12]), 'hand_l': loop([12], [9]),
     'thigh_l': np.r_[.092, .895, .0], 'calf_l': slice_c(.475, .02, .25), 'foot_l': slice_c(.085, .1, .3), 'ball_l': np.r_[.23, .012, .075],
     'ball_l_end': np.r_[.245, .012, .125],
     'thumb_01_l': None}
fing = {'pinky': (64, 65, 66), 'ring': (68, 69, 70), 'middle': (72, 73, 74), 'index': (76, 77, 78), 'thumb': (None, 81, 82)}
for n, (a, b, c) in fing.items():
    tip = v0[np.unique(np.concatenate([face[i] for i in np.where(np.isin(fs, [c, c + 1]))[0]]))]
    if n == 'thumb':
        S['thumb_02_l'] = loop([80], [81]); S['thumb_03_l'] = loop([81], [82])
        S['thumb_01_l'] = S['hand_l'] * .45 + S['thumb_02_l'] * .55 + np.r_[0, 0, .004]
    else:
        S[n + '_01_l'] = loop([9], [a]); S[n + '_02_l'] = loop([a], [b]); S[n + '_03_l'] = loop([b], [c])
    ax = unit(S[n + '_03_l'] - S[n + '_02_l']); S[n + '_03_l_end'] = S[n + '_03_l'] + ax * ((tip - S[n + '_03_l']) @ ax).max()
# original finger tips (measured on the old mesh)
o = np.load(f'{WORK}/orig.npz'); ov, oj, ow = o['Boots_0_v'], o['Boots_0_j'], o['Boots_0_w']
dom = oj[np.arange(len(oj)), ow.argmax(1)]
for n in fing:
    p = T[n + '_03_l']; q = ov[dom == JN.index(n + '_03_l')]; ax = unit(p - T[n + '_02_l'])
    t = q[((q - p) @ ax).argmax()]; T[n + '_03_l_end'] = p + ax * ((t - p) @ ax)
    print(n, 'tip len src %.4f dst %.4f' % (np.linalg.norm(S[n + '_03_l_end'] - S[n + '_03_l']), np.linalg.norm(T[n + '_03_l_end'] - p)),
          'seg src', [round(float(np.linalg.norm(S[f'{n}_0{i+1}_l'] - S[f'{n}_0{i}_l'])), 4) for i in (1, 2)], 'dst', [round(float(np.linalg.norm(T[f'{n}_0{i+1}_l'] - T[f'{n}_0{i}_l'])), 4) for i in (1, 2)])
T['head_end'] = np.r_[0, 1.72, .0]; T['ball_l_end'] = T['ball_l'] + np.r_[.01, 0, .055]
for k in list(S):
    if '_l' in k: S[k.replace('_l', '_r')] = S[k] * [-1, 1, 1]
for k in list(T):
    if k.endswith('_l_end'): T[k.replace('_l', '_r')] = T[k] * [-1, 1, 1]

BONES = {'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01', 'neck_01': 'head', 'head': 'head_end'}
for s in 'lr':
    BONES |= {f'clavicle_{s}': f'upperarm_{s}', f'upperarm_{s}': f'lowerarm_{s}', f'lowerarm_{s}': f'hand_{s}', f'hand_{s}': f'middle_01_{s}',
              f'thigh_{s}': f'calf_{s}', f'calf_{s}': f'foot_{s}', f'foot_{s}': f'ball_{s}', f'ball_{s}': f'ball_{s}_end'}
    for n in fing:
        BONES |= {f'{n}_01_{s}': f'{n}_02_{s}', f'{n}_02_{s}': f'{n}_03_{s}', f'{n}_03_{s}': f'{n}_03_{s}_end'}
names = list(BONES)

# --- automatic (bone heat) weights on level 1 in the source pose
bpy.ops.wm.read_factory_settings(use_empty=True)
v1, q1 = d['b1_v'], d['b1_q']
bl = lambda p: (p[0], -p[2], p[1])
me = bpy.data.meshes.new('b'); me.from_pydata([bl(p) for p in v1 * 10], [], q1.tolist()); ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob)
arm = bpy.data.armatures.new('a'); ao = bpy.data.objects.new('a', arm); bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
for n, e in BONES.items():
    b = arm.edit_bones.new(n); b.head = bl(S[n] * 10); b.tail = bl(S[e] * 10)
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ao.select_set(True)
bpy.context.view_layer.objects.active = ao; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
W = np.zeros((len(v1), len(names)), np.float32); gi = {g_.index: names.index(g_.name) for g_ in ob.vertex_groups}
for i, vt in enumerate(me.vertices):
    for e in vt.groups: W[i, gi[e.group]] = e.weight
bad = W.sum(1) < 1e-4; print('unweighted', bad.sum(), v1[bad].mean(0) if bad.any() else '')
if bad.any():
    from scipy.spatial import cKDTree
    k = cKDTree(v1[~bad]).query(v1[bad])[1]; W[bad] = W[~bad][k]
W /= W.sum(1, keepdims=True)
# Laplacian smoothing of the weights
from scipy.sparse import coo_matrix, diags
E_ = np.r_[q1[:, [0, 1]], q1[:, [1, 2]], q1[:, [2, 3]], q1[:, [3, 0]]]; A = coo_matrix((np.ones(len(E_)), (E_[:, 0], E_[:, 1])), shape=(len(v1),) * 2).tocsr(); A = ((A + A.T) > 0).astype(float)
L = diags(1 / np.maximum(A.sum(1).A1, 1)) @ A
for _ in range(4): W = .5 * W + .5 * (L @ W)

# the skull and face move rigidly with the head bone; the neck blends below the jaw plane
h = v1[:, 1] - (1.455 - .265 * (v1[:, 2] - .14)); t = smoothstep(-.050, .0, h) * (abs(v1[:, 0]) < .12)
W *= (1 - t)[:, None]; W[:, names.index('head')] += t

# --- pose
SCALE = .97
M = {}
handf = lambda P, s: np.stack([unit(P[f'middle_01_{s}'] - P[f'hand_{s}']), *(lambda x, y: (unit(np.cross(x, y)), unit(np.cross(x, np.cross(x, y)))))(unit(P[f'middle_01_{s}'] - P[f'hand_{s}']), P[f'index_01_{s}'] - P[f'pinky_01_{s}'])], 1)
tw = {}
for n, e in BONES.items():
    a, b = S[e] - S[n], T[e] - T[n]; R = rot_between(a, b); sc = SCALE; r = np.linalg.norm(b) / np.linalg.norm(a)
    s = n[-1]
    if n.startswith(('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')):
        H = handf(T, s) @ handf(S, s).T; R = rot_between(H @ a, b) @ H; sc = .93
    if n.startswith('foot') or n.startswith('ball'): R = np.eye(3); r = sc
    if n in ('head',): R = np.eye(3); r = sc = .92
    if n in ('neck_01',): sc = .93
    ax = unit(a); M[n] = (R @ (np.eye(3) * sc + np.outer(ax, ax) * (r - sc)), S[n], T[n])
    if n.startswith('lowerarm'):
        H = handf(T, s) @ handf(S, s).T; Q = H @ R.T; bx = unit(b)
        # twist of the hand about the forearm axis
        u = unit(np.cross(bx, [0, 1, 0])); w_ = Q @ u; w_ -= bx * (w_ @ bx); tw[s] = (np.arctan2(np.cross(u, w_) @ bx, u @ w_), bx, S[n], unit(a), np.linalg.norm(a))
        print('forearm twist', s, np.degrees(tw[s][0]))


def pose(v, W):
    out = np.zeros_like(v)
    for i, n in enumerate(names):
        w = W[:, i:i + 1]; m = w[:, 0] > 0
        if not m.any(): continue
        A, s, t = M[n]; p = (v[m] - s) @ A.T
        if n.startswith('lowerarm'):
            ang, bx, so, ax, ln = tw[n[-1]]; f = np.clip((v[m] - so) @ ax / ln, 0, 1); p = np.einsum('nij,nj->ni', axis_rot(bx, ang * f), p)
        out[m] += w[m] * (p + t)
    return out


from scipy.spatial import cKDTree
v3 = d['b3_v']; dd, kk = cKDTree(v1).query(v3, k=4); ww = 1 / (dd + 1e-6); ww /= ww.sum(1, keepdims=True)
W3 = np.einsum('nk,nkj->nj', ww, W[kk]).astype(np.float32); q3 = d['b3_q']
E_ = np.r_[q3[:, [0, 1]], q3[:, [1, 2]], q3[:, [2, 3]], q3[:, [3, 0]]]; A3 = coo_matrix((np.ones(len(E_), np.float32), (E_[:, 0], E_[:, 1])), shape=(len(v3),) * 2).tocsr(); A3 = A3 + A3.T
L3 = (diags((1 / A3.sum(1).A1).astype(np.float32)) @ A3).astype(np.float32)
for _ in range(14): W3 = .3 * W3 + .7 * (L3 @ W3)
p1, p3 = pose(v1, W), pose(v3, W3)
eyes = {}
for s in 'LR':
    e = d['eye%s_v' % s]; A, so, t = M['head']; eyes[s] = (e - so) @ A.T + t
np.savez(f'{WORK}/body.npz', v1=p1, q1=q1, uv1=d['b1_uv'], v3=p3, q3=d['b3_q'], uv3=d['b3_uv'], W=W, names=np.array(names), eyeL=eyes['L'], eyeR=eyes['R'], eyeq=d['eyeL_q'], eyeuv=d['eyeL_uv'], fs=np.repeat(fs, 1))
ob_ = [('body', dict(v=p1, f=quads_to_tris(q1)), (.75, .6, .5))]
for k in ('Boots_0', 'Boots_3', 'Boots_2'): ob_.append(('orig' + k, dict(v=o[k + '_v'], f=o[k + '_f']), (.2, .35, .6)))
quick(f'{WORK}/v_body.glb', ob_)

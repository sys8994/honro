"""Automatic pose checks on the assembled cloth (run after build.py):
  1. 16 walking and 16 running phases: no trouser vertex may lie in front of the skirt that covers it
  2. seated pose: distance between the front skirt and the trousers below it, for several pitches of the hem bones; how far the rear skirt hangs below the thighs"""
import sys
from settle import *
D = np.load(f'{WORK}/posed.npz'); v, f, W, kind = D['v'], D['f'], D['W'], D['kind']; fk = kind[f[:, 0]]; SK, TR_ = np.where(kind == 3)[0], np.where(kind == 1)[0]
def local(idx, k): r = np.full(len(v), -1); r[idx] = np.arange(len(idx)); return r[f[fk == k]]
fs, ft = local(SK, 3), local(TR_, 1)


def poking(M):
    """trouser vertices that a skirt sheet hides in the bind pose but not in this pose"""
    q, _ = skin(v[TR_], W[TR_], M); s, _ = skin(v[SK], W[SK], M); return q, s
def covered_by(q, n, s, reach=.12):
    T = bvh(s, fs); return np.array([T.ray_cast(Vector(p + m * .0005), Vector(m), reach)[0] is not None for p, m in zip(q, n)]), T


def cloth_check(names=('Walk', 'Run')):
    n0 = normals(v[TR_], ft); out0, _ = covered_by(v[TR_], n0, v[SK]); inner = out0 & (v[TR_][:, 1] > .50); bad_all = {}
    for name, M in matrices(('sit',)):
        if not name.startswith(tuple(names)) or name.startswith('RunStop'): continue
        q, s = poking(M); n = normals(q, ft); T = bvh(s, fs); bad = []
        for i in np.where(inner)[0]:
            a = T.ray_cast(Vector(q[i] + n[i] * .0005), Vector(n[i]), .12)
            if a[0] is not None: continue
            b = T.ray_cast(Vector(q[i] - n[i] * .0005), Vector(-n[i]), .05)
            if b[0] is not None and b[3] > .001: bad.append((i, b[3]))
        bad_all[name] = bad
    return bad_all


def seated(pitches=(0, 20, 25, 30)):
    d = np.load(PF); i = [str(n) for n in d['names']].index('sit@0'); m = d['m'][i].astype(float); res = {}
    front = (v[SK][:, 2] > .02) & (v[SK][:, 1] < .92)
    for deg in pitches:
        m2 = m.copy(); a = np.radians(deg); Rx = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
        for k in 'lr': j = JI[f'follow_hem_{k}']; m2[j, :3, :3] = Rx @ m2[j, :3, :3]
        M = m2 @ np.stack([np.linalg.inv(JW[k]) for k in JN]); q, s = poking(M); T = bvh(q, ft); g = []
        ax = {k: (M[JN.index(f'thigh_{k}')] @ JW[f'thigh_{k}'])[:3, 3] for k in 'lr'}; kn = {k: (M[JN.index(f'calf_{k}')] @ JW[f'calf_{k}'])[:3, 3] for k in 'lr'}; over = np.zeros(front.sum(), bool)
        for i, p in enumerate(s[front]):
            h = T.find_nearest(Vector(p)); d_ = p - np.array(h[0]); g.append(np.linalg.norm(d_) * (1 if d_ @ np.array(h[1]) >= 0 else -1))
            for k in 'lr': a_ = kn[k] - ax[k]; t = np.clip((p - ax[k]) @ a_ / (a_ @ a_), 0, 1.1); q_ = ax[k] + a_ * t; over[i] |= np.hypot(*(p - q_)[[0, 2]]) < .055 and p[1] > q_[1]
        res[deg] = np.array(g), over
    return res, v[SK][front]



def bench():
    """seated with the hem bones 25 deg down: how far the rear skirt hangs below the trousers, per 5 cm along the thigh"""
    M = dict(matrices())['seat@0']; q, _ = skin(v[TR_], W[TR_], M); s, _ = skin(v[SK], W[SK], M); rear = v[SK][:, 2] < .02; out = []
    for z in np.arange(-.07, .23, .05):
        a, b = (q[:, 2] >= z) & (q[:, 2] < z + .05), (s[:, 2] >= z) & (s[:, 2] < z + .05) & rear
        if a.any() and b.any(): out.append((round(float(z), 2), q[a, 1].min(), s[b, 1].min()))
    return out

if __name__ == '__main__':
    B = cloth_check(); tot = 0
    for n, b in B.items():
        tot += len(b)
        if b: i = np.array([x[0] for x in b]); print(f'{n:14s} {len(b):3d} trouser vertices in front, deepest {max(x[1] for x in b) * 1000:.0f} mm; bind y {v[TR_][i, 1].min():.2f}..{v[TR_][i, 1].max():.2f} x {v[TR_][i, 0].min():.2f}..{v[TR_][i, 0].max():.2f} z {v[TR_][i, 2].min():.2f}..{v[TR_][i, 2].max():.2f}')
    print('phases', len(B), 'trouser vertices in front of the skirt:', tot)
    R, p = seated()
    for deg, (g, over) in R.items():
        lay = p; i = np.where(g < -.002)[0]; print(f'sit, hem bones {deg:2d} deg down: skirt over the thighs lies {np.median(g[over]) * 1000:.0f} mm off the trousers (median, all layers; 90% {np.percentile(g[over], 90) * 1000:.0f}, max {g[over].max() * 1000:.0f}), between and beside them {np.median(g[~over]) * 1000:.0f} mm; {len(i)} of {len(g)} vertices cut in' + (f', deepest {-g.min() * 1000:.0f} mm, bind x {lay[i, 0].min():.2f}..{lay[i, 0].max():.2f} y {lay[i, 1].min():.2f}..{lay[i, 1].max():.2f}' if len(i) else ''))
    print('rear skirt on the bench (z, lowest trousers y, lowest skirt y):', ' '.join(f'{z:.2f}:{a:.3f}/{b:.3f}' for z, a, b in bench()))

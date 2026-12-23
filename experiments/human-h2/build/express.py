"""Facial expressions as small GNM solves on the H04 head.

  solve(head, targets) finds the smallest expression (in standard deviations of the scan
  population) that moves the given 68-landmarks by the asked millimetres and holds the rest.
  delta(e) turns it into offsets for the 17821 GNM vertices and the once-subdivided skin.
Rig space: metres, Z up, face -Y, his left +X, origin between the pupils."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gnmlib as G
ax = lambda x: np.stack([x[..., 0], -x[..., 2], x[..., 1]], -1)            # gnm (Y up, Z out) -> rig


class Face:
    def __init__(s, head):
        s.M = M = G.load(); s.D = D = dict(np.load(head)); s.z, s.e0 = D['identity'], D['expression']; s.V0 = M.verts(s.z, s.e0)
        s.L0 = M.landmarks68(s.V0); n = 383; B = np.asarray(M.Bex, np.float64); s.n = n
        V00 = M.verts(s.z); s.B = B; s.JL = np.stack([M.landmarks68(V00 + b) - M.landmarks68(V00) for b in B]); s.Q = M.quads[M.faces_of('skin')]
        s.sub = G.catmull_clark(s.V0, s.Q)[0]

    def solve(s, T, hold=6., lam=.9, only=None, weight=14., sigma=None):
        """T {landmark: (left, up, out) mm}; only = coefficient slice list; hold = weight of the landmarks that should stay (dict for exceptions)"""
        t = np.zeros((68, 3)); w = np.full(68, 6. if not isinstance(hold, dict) else hold.get(None, 6.)); w[:17] = 2.
        if isinstance(hold, dict):
            for k, v in hold.items():
                if k is not None: w[k] = v
        W = np.repeat(w[:, None], 3, 1)
        for k, v in T.items():
            for c in range(3):
                if v[c] is None: W[k, c] = .5
                else: t[k, c] = v[c]; W[k, c] = weight
        use = np.zeros(s.n, bool)
        for sl in only or [slice(0, 350)]: use[sl] = True
        J = s.JL[use] * 1000; A = np.concatenate([(J * W[None]).reshape(use.sum(), -1).T, np.eye(use.sum()) * lam]); b = np.concatenate([(t * W).ravel(), np.zeros(use.sum())])
        e = np.zeros(s.n); e[use] = np.linalg.lstsq(A, b, rcond=None)[0]; return e

    def delta(s, e):
        d = np.tensordot(e, s.B, 1); return ax(d), ax(G.catmull_clark(s.V0 + d, s.Q)[0] - s.sub)

    def report(s, name, e):
        r = np.tensordot(e, s.JL, 1) * 1000; print(f'{name:8s} rms {np.sqrt((e ** 2).mean()):.2f} max {abs(e).max():.1f} | lid up {r[[37, 38, 43, 44], 1].round(1)} low {r[[40, 41, 46, 47], 1].round(1)} brow in {r[[21, 22], 1].round(1)} x {r[[21, 22], 0].round(1)} out {r[[17, 26], 1].round(1)} mouth {r[[51, 57], 1].round(1)} corner {r[[48, 54]].round(1).tolist()} chin {r[8].round(1)}')


def brows(inner, mid, outer, pinch):
    """vertical mm for inner end, middle, tail; pinch = mm toward the midline at the inner ends"""
    T = {}
    for a, sg in (((21, 20, 19, 18, 17), 1), ((22, 23, 24, 25, 26), -1)):      # landmark 21 is on his right (-x): inward is +x
        for i, y, p in zip(a, np.interp([0, 1, 2, 3, 4], [0, 2, 4], [inner, mid, outer]), (1, .8, .4, .1, 0)): T[i] = (sg * pinch * p, y, 0)
    return T


def lids(up, low, canthus=(0, 0)):
    T = {i: (0, up, None) for i in (37, 38, 43, 44)}; T.update({i: (0, low, None) for i in (40, 41, 46, 47)}); T.update({i: (0, canthus[0], None) for i in (36, 45)}); T.update({i: (0, canthus[1], None) for i in (39, 42)}); return T

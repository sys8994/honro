"""Skin mesh, eyes, lashes and brows."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *
import hair as HAIR


def eyes(w):
    """own eyeball (sclera + dished iris) and cornea with a bulge, fitted into MakeHuman's sockets. uv: planar from the front"""
    out = []; X = w.X['head']
    for s in 'LR':
        c = w.v0[np.unique([k[0] for f in w.g[f'helper-{s.lower()}-eye'] for k in f])]; A = np.c_[2 * c, np.ones(len(c))]; q = np.linalg.lstsq(A, (c * c).sum(1), rcond=None)[0]; o = q[:3]; R = np.sqrt(q[3] + o @ o)
        yaw = np.radians(1.5 if s == 'L' else -1.5); f = np.array([np.sin(yaw), -.035, np.cos(yaw)]); f /= np.linalg.norm(f); u = np.cross([0, 1, 0], f); u /= np.linalg.norm(u); v = np.cross(f, u)
        th = np.radians(np.r_[0, 6, 11, 15, 19, 23, 26, 28.5, 31, 38, 47, 58, 71, 86, 100]); n = 20; ph = np.linspace(0, 2 * np.pi, n + 1); ir = np.radians(27.5)

        def ball(prof, lay):
            G = o + (np.sin(th)[:, None, None] * (np.cos(ph)[None, :, None] * u + np.sin(ph)[None, :, None] * v) + np.cos(th)[:, None, None] * f) * (R * prof)[:, None, None]
            ru = np.where(th < ir, th / ir * .25, .25 + (th - ir) / (th[-1] - ir) * .24); uv = np.stack([.5 + ru[:, None] * np.cos(ph), .5 - ru[:, None] * np.sin(ph)], -1); P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(*G.shape[:2]))
            a = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1); tri = tri[a > 1e-10]; N = welded_normals(P, tri)
            if (N * (P - o)).sum() < 0: tri = tri[:, ::-1]; N = -N
            return dict(name=lay, P=P @ X[:3, :3].T + X[:3, 3], N=N @ X[:3, :3].T, uv=uv.reshape(-1, 2), tri=tri, R=R, o=o)
        dish = np.where(th < ir, 1 - .045 * (1 - (th / ir) ** 2) - .012 * (th < ir - .01), 1.); bulge = 1.004 + .052 * np.clip(1 - (th / (ir * 1.12)) ** 2, 0, 1) ** 1.2
        e, k = ball(dish, 'eye'), ball(bulge, 'cornea'); m = th.searchsorted(np.radians(72)) * (n + 1); k['tri'] = k['tri'][(k['tri'] < m).all(1)]; out += [e, k]
    return out


def eye_texture(n=512, seed=3):
    """brown iris (radius .25 of the map), limbal ring, warm sclera with faint veins"""
    from scipy.ndimage import gaussian_filter, map_coordinates
    rng = np.random.default_rng(seed); yy, xx = (np.mgrid[0:n, 0:n] + .5) / n - .5; r = np.hypot(xx, yy); a = np.arctan2(yy, xx); f = np.zeros((n, n))
    ring = gaussian_filter(rng.standard_normal((64, 900)), (5, 1.6), mode='wrap'); ring /= ring.std(); k = r / .25; f = map_coordinates(ring, [np.clip(k, 0, 1) * 63, (a / (2 * np.pi) % 1) * 899], order=1, mode='wrap'); lo = gaussian_filter(rng.standard_normal((n, n)), 30); lo /= lo.std()
    iris = np.array([62, 38, 23.]) + f[..., None] * np.array([13, 9, 6.]); iris = iris + (np.array([92, 58, 33.]) - iris) * (np.exp(-((k - .46) / .13) ** 2) * .55)[..., None]; iris *= (1 - .62 * smooth(k, .74, 1.0))[..., None]; pupil = 1 - smooth(k, .30, .36); iris = iris * (1 - pupil)[..., None] + np.array([16, 12, 11.]) * pupil[..., None]
    vein = gaussian_filter(rng.standard_normal((n, n)), 5); vein = np.exp(-(vein / vein.std() / .07) ** 2) * smooth(r, .29, .46); vein = gaussian_filter(vein, .6); scl = np.array([194, 180, 165.]) + lo[..., None] * 3; scl = scl + (np.array([188, 122, 104.]) - scl) * np.clip(vein * .20 + .22 * smooth(r, .30, .5), 0, .5)[..., None]
    e = smooth(r, .238, .262)[..., None]; c = iris * (1 - e) + scl * e; return Image.fromarray(np.clip(c, 0, 255).round().astype(np.uint8))


def lashes(w):
    """every lash is a tapered ribbon; roots follow the lid lines of MakeHuman's helper strips"""
    rng = np.random.default_rng(4); skin = cKDTree(w.v0[np.unique(w.tri)]); X = w.X['head']; out = []
    for s in 'lr':
        for k, n, ln in ((2, 40, .0056), (1, 24, .0030)):
            p = w.v0[np.unique([c[0] for f in w.g[f'helper-{s}-eyelashes-{k}'] for c in f])]; d = skin.query(p)[0]; sg = 1 if s == 'l' else -1; o = np.argsort(p[:, 0] * sg); p, d = p[o], d[o]; c = len(p) // 5; root, tip = [], []
            for j in range(c): q, e = p[j * 5:j * 5 + 5], d[j * 5:j * 5 + 5]; root.append(q[e.argmin()]); tip.append(q[np.linalg.norm(q - q[e.argmin()], axis=1).argmax()])
            root, tip = np.array(root), np.array(tip); t = np.linspace(0, 1, c); f = lambda A, u: np.array([np.interp(u, t, A[:, i]) for i in range(3)]); root[1:-1] = .5 * root[1:-1] + .25 * (root[2:] + root[:-2])
            for i in range(n):
                u = np.clip((i + rng.uniform(.1, .9)) / n, .03, .985); r = f(root, u); v = f(tip, u) - r; v /= np.linalg.norm(v); up = np.array([0, 1. if k == 2 else -.6, 0]); v = v * [1, .5, 1] + np.array([sg * (.55 * (u - .38) + rng.uniform(-.12, .12)), 0, .45]); v /= np.linalg.norm(v); l = ln * rng.uniform(.75, 1.1) * (.62 + .5 * np.sin(np.pi * min(u * .85 + .12, 1)))
                L_ = np.array([r - v * .0005, r + v * l * .5 + up * l * .10, r + v * l * .9 + up * l * .42]); a = np.cross(v, [0, 1, .2]); a /= np.linalg.norm(a); wd = np.array([.00017, .00013, .00003])[:, None] * (1 if k == 2 else .75); G = np.stack([L_ - a * wd, L_ + a * wd], 1); P = G.reshape(-1, 3)
                N = np.tile(np.array([0, .25, .97]), (6, 1)); uv = np.tile([HAIR.SHEET[0] + 300., HAIR.SHEET[1] + 300], (6, 1)) + G.reshape(-1, 3)[:, :2] * 0; out.append(dict(P=P, N=N, uv=uv, tri=np.array([[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4]])))
    o = 0; T = []
    for q in out: T.append(q['tri'] + o); o += len(q['P'])
    P, N, uv = (np.concatenate([q[k] for q in out]) for k in ('P', 'N', 'uv')); return dict(name='lash', P=P @ X[:3, :3].T + X[:3, 3], N=N @ X[:3, :3].T, uv=uv, tri=np.concatenate(T))


def neck_line(ps):
    """height of the collar round the neck as a function of the angle about the neck axis"""
    c = [q for q in ps if q.kind == 'dongjeong']; P = np.concatenate([q.P for q in c]); a = np.arctan2(P[:, 0], P[:, 2] - .02); o = np.argsort(a); g = np.linspace(-np.pi, np.pi, 73); y = np.array([P[np.abs((a - k + np.pi) % (2 * np.pi) - np.pi) < .16][:, 1].min(initial=1.36) for k in g]); return lambda p: np.interp(np.arctan2(p[:, 0], p[:, 2] - .02), g, y)


def body_skin(w, occl, ps, jk):
    """faces that can be seen (plus a margin that hides under collar and sleeves)"""
    f = [q for q in w.g['body']]; ft = np.array([[q[0][0], q[i][0], q[i + 1][0]] for q in f for i in (1, 2)]); k = w.p[ft].mean(1); top = (k[:, 1] > .80)
    vis = np.zeros(len(ft), bool); vis[top] = ~unseen(w.p, ft[top], (np.concatenate([occl[0], w.p]), np.concatenate([occl[1], w.tri + len(occl[0])])), 72, sides=(1,), bias=.0008)
    vis = vis.reshape(-1, 2).any(1); vv = np.zeros(len(w.p), bool); q4 = np.array([[c[0] for c in q] for q in f])
    c4 = w.v0[q4].mean(1); lipin = (np.abs(c4[:, 0]) < .034) & (c4[:, 1] > 1.425) & (c4[:, 1] < 1.470) & (c4[:, 2] > .100)            # keep the inside of the lips
    for _ in range(2): vv[:] = False; vv[q4[vis].ravel()] = True; vis = vv[q4].any(1)
    vis |= lipin
    c4 = w.p[q4].mean(1); torso = (c4[:, 1] > 1.0) & (w.W[q4][:, :, [w.rig.idx[k] for k in ('foreL', 'foreR', 'handL', 'handR')]].sum(2).mean(1) < .5); vis &= ~torso | (c4[:, 1] > neck_line(ps)(c4) - .055)            # nothing below the collar that could come through a moving sleeve
    for r in 'LR':                                              # nor behind the turned-up cuff
        q = next(q for q in ps if q.name == 'cuff' + r).P; W = w.rig.world(POSE); e, h = (W[w.rig.idx[k + r]][:3, 3] for k in ('fore', 'hand')); d = (h - e) / np.linalg.norm(h - e); side = (w.v0[q4].mean(1)[:, 0] > 0) == (r == 'L'); t = (c4 - e) @ d; vis &= ~((np.abs(w.v0[q4].mean(1)[:, 0]) > .16) & side & (t < np.percentile((q - e) @ d, 20)))
    return [q for q, v in zip(f, vis) if v]

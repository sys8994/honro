"""Skin mesh, eyes, lashes and brows."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *
from scipy.interpolate import CubicSpline
import hair as HAIR


IRIS = np.radians(22.4)                 # 11.7 mm across on the finished head
BULGE = .086                            # the cornea stands out by a millimetre


def profile(th):
    """radius of the eyeball (1 = sclera) with the bulge of the cornea"""
    return 1 + BULGE * np.clip(1 - (th / (IRIS * 1.10)) ** 2, 0, 1) ** 1.15


def balls_of(v, g):
    """centre, radius and axes (across, up, forward) of both eyes, fitted into MakeHuman's sockets"""
    out = []
    for s in 'LR':
        c = v[np.unique([k[0] for f in g[f'helper-{s.lower()}-eye'] for k in f])]; A = np.c_[2 * c, np.ones(len(c))]; q = np.linalg.lstsq(A, (c * c).sum(1), rcond=None)[0]; o = q[:3]; R = np.sqrt(q[3] + o @ o)
        yaw = np.radians(1.5 if s == 'L' else -1.5); f = np.array([np.sin(yaw), -.030, np.cos(yaw)]); f /= np.linalg.norm(f); u = np.cross([0, 1, 0], f); u /= np.linalg.norm(u); out.append((o, R, u, np.cross(f, u), f))
    return out


def eyes(w):
    """eyeballs with the wet bulge of the cornea in their own surface (it carries the catchlight), and the tear line on the lower lid. uv: planar from the front"""
    out, balls = [], []; X = w.X['head']
    for o, R, u, v, f in balls_of(w.v0, w.g):
        def ball(deg, n, lift, lay):
            th = np.radians(deg); ph = np.linspace(0, 2 * np.pi, n + 1); G = o + (np.sin(th)[:, None, None] * (np.cos(ph)[None, :, None] * u + np.sin(ph)[None, :, None] * v) + np.cos(th)[:, None, None] * f) * (R * (profile(th) + lift))[:, None, None]
            ru = np.where(th < IRIS, th / IRIS * .25, .25 + (th - IRIS) / (np.radians(80) - IRIS) * .24); uv = np.stack([.5 + ru[:, None] * np.cos(ph), .5 - ru[:, None] * np.sin(ph)], -1); P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(*G.shape[:2]))
            a = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1); tri = tri[a > 1e-10]; N = welded_normals(P, tri)
            if (N * (P - o)).sum() < 0: tri = tri[:, ::-1]; N = -N
            return dict(name=lay, P=P @ X[:3, :3].T + X[:3, 3], N=N @ X[:3, :3].T, uv=uv.reshape(-1, 2), tri=tri, R=R, o=o)
        e = ball(np.r_[0, 7, 13, 18, 22.4, 26, 33, 44, 60, 80], 18, 0, 'eye'); balls.append(e); out.append(e)
    return out + lid_parts(w, balls)


def lid_parts(w, balls):
    """the pink corner of the eye and the wet edge of the lower lid, which close the gap between eyeball and skin"""
    out, tear = [], []; X = w.X['head']; skin = cKDTree(w.v0[np.unique(w.tri)]); pink = lambda n: np.tile([.045, .045], (n, 1))
    for s, b in zip('lr', balls):
        o, R = b['o'], b['R']; p = w.v0[np.unique([c[0] for f in w.g[f'helper-{s}-eyelashes-1'] for c in f])]; d = skin.query(p)[0]; sg = 1 if s == 'l' else -1; k = np.argsort(p[:, 0] * sg); p, d = p[k], d[k]; c = len(p) // 5; root = np.array([p[j * 5:j * 5 + 5][d[j * 5:j * 5 + 5].argmin()] for j in range(c)]); up = w.v0[np.unique([c[0] for f in w.g[f'helper-{s}-eyelashes-2'] for c in f])]
        t = np.linspace(0, 1, c); u = np.linspace(.07, .90, 13); root = np.stack([np.interp(u, t, root[:, i]) for i in range(3)], 1)
        for _ in range(2): root[1:-1] = .5 * root[1:-1] + .25 * (root[2:] + root[:-2])
        e = root - o; e /= np.linalg.norm(e, axis=1, keepdims=True); q = e + [0, .035, 0]; q /= np.linalg.norm(q, axis=1, keepdims=True); lid = np.maximum(np.linalg.norm(root - o, axis=1), R * 1.02)
        G = np.stack([o + e * (lid - .0002)[:, None] + [0, -.0006, 0], o + e * (.5 * lid + .5 * R * 1.012)[:, None] + [0, .0002, .0001], o + q * R * 1.006, o + (q + [0, .03, 0]) * R * .985], 1); P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(*G.shape[:2])); N = welded_normals(P, tri)
        if (N * (P - o)).sum() < 0: tri = tri[:, ::-1]; N = -N
        out.append((P, N, tri))
        m0 = o + q * (R * 1.006); s0 = np.gradient(m0, axis=0); s0 /= np.linalg.norm(s0, axis=1, keepdims=True); a_ = np.radians([-70, 0, 70, 130]); b_ = np.cross(s0, q); b_ /= np.linalg.norm(b_, axis=1, keepdims=True); rw = .00042 * np.sin(np.pi * np.linspace(.06, .94, len(q)))[:, None, None] ** .4; G = m0[:, None] + (np.cos(a_)[None, :, None] * q[:, None] - np.sin(a_)[None, :, None] * b_[:, None] * np.sign(b_[len(q) // 2, 1])) * rw; Pt = G.reshape(-1, 3); tt = split_quads(Pt, grid_tri(*G.shape[:2])); Nt = welded_normals(Pt, tt)
        if (Nt * (Pt - o)).sum() < 0: tt = tt[:, ::-1]; Nt = -Nt
        tear.append((Pt, Nt, tt))
        inn = np.concatenate([root[:1], up[np.argsort(up[:, 0] * sg)[:4]]]).mean(0); m = inn + np.array([sg * .0012, -.0004, -.0021]); th, ph = np.meshgrid(np.linspace(0, np.pi, 7), np.linspace(0, 2 * np.pi, 9), indexing='ij'); G = m + np.stack([np.cos(th) * .0019 * sg, np.sin(th) * np.sin(ph) * .0008, np.sin(th) * np.cos(ph) * .0009], -1); P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(7, 9)); N = P - m; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); keep = np.linalg.norm(fn, axis=1) > 1e-11; tri = tri[keep]; fl = (fn[keep] * N[tri[:, 0]]).sum(1) < 0; tri[fl] = tri[fl][:, ::-1]; out.append((P, N, tri))
    return [dict(name='eye', P=P @ X[:3, :3].T + X[:3, 3], N=N @ X[:3, :3].T, uv=pink(len(P)), tri=t, wet=True) for P, N, t in out] + [dict(name='cornea', P=P @ X[:3, :3].T + X[:3, 3], N=N @ X[:3, :3].T, uv=np.zeros((len(P), 2)), tri=t) for P, N, t in tear]


def eye_texture(n=512, seed=3):
    """dark brown iris (radius .25 of the map) with fibres and a pupil a third as wide, soft limbal ring, warm sclera with faint veins; the corners of the map hold the wet pink of the lids. returns colour, orm"""
    from scipy.ndimage import gaussian_filter, map_coordinates
    rng = np.random.default_rng(seed); yy, xx = (np.mgrid[0:n, 0:n] + .5) / n - .5; r = np.hypot(xx, yy); a = np.arctan2(yy, xx); ring = gaussian_filter(rng.standard_normal((64, 900)), (5, 1.6), mode='wrap'); ring /= ring.std(); k = r / .25; f = map_coordinates(ring, [np.clip(k, 0, 1) * 63, (a / (2 * np.pi) % 1) * 899], order=1, mode='wrap'); lo = gaussian_filter(rng.standard_normal((n, n)), 30); lo /= lo.std()
    iris = np.array([46, 28, 18.]) + f[..., None] * np.array([9, 6, 4.]); iris = iris + (np.array([74, 46, 28.]) - iris) * (np.exp(-((k - .50) / .13) ** 2) * .50 + .16 * np.clip(yy / .25, 0, 1) * (k < 1))[..., None]; iris *= (1 - .58 * smooth(k, .74, 1.02))[..., None]; pupil = 1 - smooth(k, .30, .36); iris = iris * (1 - pupil)[..., None] + np.array([9, 7, 7.]) * pupil[..., None]
    vein = gaussian_filter(rng.standard_normal((n, n)), 5); vein = np.exp(-(vein / vein.std() / .07) ** 2) * smooth(r, .29, .46); vein = gaussian_filter(vein, .6); scl = np.array([198, 183, 166.]) + lo[..., None] * 3; scl = scl + (np.array([176, 108, 92.]) - scl) * np.clip(vein * .24 + .26 * smooth(r, .29, .47), 0, .6)[..., None]
    e = smooth(r, .228, .268)[..., None]; c = iris * (1 - e) + scl * e; wet = (np.maximum(np.abs(xx), np.abs(yy)) > .40) & (r > .50); c = np.where(wet[..., None], np.array([160, 100, 84.]) + lo[..., None] * 4, c)
    ao = np.where(wet, .9, .42 + .36 * e[..., 0]); rg = np.where(wet, .85, .58 + .14 * e[..., 0]); u8 = lambda x: Image.fromarray(np.clip(x, 0, 255).round().astype(np.uint8)); return u8(c), u8(np.stack([ao, rg, 0 * ao], -1) * 255)          # roughness is multiplied by EYE_GLOSS


EYE_GLOSS = .28                         # roughness factor of the eye material: the game clamps it to this value as well


def lash_root(w, s, k):
    """line where the lashes grow (k 2 upper lid, 1 lower lid) of the eye s, from the nose outwards"""
    skin = cKDTree(w.v0[np.unique(w.tri)]); p = w.v0[np.unique([c[0] for f in w.g[f'helper-{s}-eyelashes-{k}'] for c in f])]; d = skin.query(p)[0]; o = np.argsort(p[:, 0] * (1 if s == 'l' else -1)); p, d = p[o], d[o]; c = len(p) // 5; root = np.array([p[j * 5:j * 5 + 5][d[j * 5:j * 5 + 5].argmin()] for j in range(c)]); root[1:-1] = .5 * root[1:-1] + .25 * (root[2:] + root[:-2]); return root


def lashes(w):
    """short, slightly drooping lashes: one curved strip on every lid, the hairs are in the strand atlas"""
    X = w.X['head']; out = []
    for s in 'lr':
        for z, (k, m, ln) in enumerate(((2, 11, .0062), (1, 9, .0030))):
            sg = 1 if s == 'l' else -1; root = lash_root(w, s, k); c = len(root); u = np.linspace(.02 if z == 0 else .10, .985 if z == 0 else .92, m); r = CubicSpline(np.linspace(0, 1, c), root)(u); v = np.stack([sg * (.62 * (u - .30)), np.full(m, -.46 if z == 0 else -.42), np.full(m, .84)], 1); v /= np.linalg.norm(v, axis=1, keepdims=True); l = ln * (.60 + .50 * np.sin(np.pi * np.clip(u * .85 + .10, 0, 1)))[:, None]; up = np.array([0, .42 if z == 0 else -.10, 0])
            G = np.stack([r + v * .0002, r + v * l * .5 + up * l * .15, r + v * l + up * l * .55], 0); x0, y0, x1, y1 = HAIR.LASH[z]; uv = np.stack(np.broadcast_arrays((x0 + (x1 - x0) * u)[None], (y0 + (y1 - y0) * np.array([0, .5, 1]))[:, None]), -1); P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(*G.shape[:2])); N = np.tile([0, .25, .97], (len(P), 1))
            fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); tri = tri if (fn * [0, 1, .3]).sum() > 0 else tri[:, ::-1]; out.append(dict(name='lash', P=P @ X[:3, :3].T + X[:3, 3], N=N @ X[:3, :3].T, uv=uv.reshape(-1, 2), tri=tri))
    return out


def brow_line(L, sg, t):
    """centre of a brow in canvas millimetres (arc, height above 1.5 m); t 0 at the nose .. 1 at the temple. The inner ends are raised a little: tired and kind"""
    return np.stack([sg * (9.5 + 36.5 * t), L['brow'] + .5 * sg + 1.4 - .4 * t + 1.7 * np.sin(np.pi * np.clip(t * .92 + .10, 0, 1)) - 5.2 * np.maximum(t, 0) ** 2.6], -1)


BROW_WIDTH = 14.                         # millimetres covered by the strip


def brows(w, L):
    """hairs of the brows on a strip that follows the skin"""
    out = []; X = w.X['head']; T = w.tri[(w.tri < 13380).all(1)]; T = T[(w.v0[T][:, :, 1] > 1.48).all(1)]; ry = Rays(w.v0, T)
    for z, sg in enumerate((1, -1)):
        t = np.linspace(-.03, 1.04, 13); c = brow_line(L, sg, t); h = np.linspace(.52, -.48, 5) * BROW_WIDTH; S = np.repeat(c[:, :1], 5, 1) / 1000; Y = 1.5 + (c[:, 1:] + h[None]) / 1000; a = S / .085; d = np.stack([np.sin(a), 0 * a, np.cos(a)], -1); o = np.stack([0 * a, Y, 0 * a + .02], -1); r, k = ry.cast((o + d * .25).reshape(-1, 3), -d.reshape(-1, 3), 0, .25); G = o + d * (.25 - r.reshape(a.shape) + .0006)[..., None]
        x0, y0, x1, y1 = HAIR.BROWS[z]; uv = np.stack(np.broadcast_arrays((x0 + (x1 - x0) * np.linspace(0, 1, 5))[None], (y0 + (y1 - y0) * np.linspace(0, 1, 13))[:, None]), -1); P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(13, 5)); N = welded_normals(P, tri)
        if (N * d.reshape(-1, 3)).sum() < 0: tri = tri[:, ::-1]; N = -N
        out.append(dict(name='brow', P=P @ X[:3, :3].T + X[:3, 3], N=N @ X[:3, :3].T, uv=uv.reshape(-1, 2), tri=tri))
    return out


def neck_line(ps):
    """height of the collar round the neck as a function of the angle about the neck axis"""
    c = [q for q in ps if q.kind == 'dongjeong']; P = np.concatenate([q.P for q in c]); a = np.arctan2(P[:, 0], P[:, 2] - .02); g = np.linspace(-np.pi, np.pi, 73); y = np.array([P[np.abs((a - k + np.pi) % (2 * np.pi) - np.pi) < .16][:, 1].min(initial=1.36) for k in g]); r = np.array([np.hypot(P[k, 0], P[k, 2] - .02).max() if k.any() else .08 for k in (np.abs((a - k_ + np.pi) % (2 * np.pi) - np.pi) < .16 for k_ in g)]); at = lambda p: np.arctan2(p[:, 0], p[:, 2] - .02); return lambda p: np.where(np.hypot(p[:, 0], p[:, 2] - .02) < np.interp(at(p), g, r) + .070, np.interp(at(p), g, y), 9.)


def body_skin(w, ps):
    """head and neck down to a little below the collar; both hands complete, with the forearm up to 3 cm inside the cuff. Nothing is
    removed because it happens to be hidden in the resting pose: she opens her hands and turns her head"""
    f = w.g['body']; q4 = np.array([[c[0] for c in q] for q in f]); c4 = w.p[q4].mean(1); own = w.v0[q4].mean(1); ix = w.rig.idx; vis = ((c4[:, 1] > neck_line(ps)(c4) - .085) | (c4[:, 1] > 1.36)) & (np.abs(own[:, 0]) < .16); M = w.rig.world(POSE)
    for r in 'LR':
        ring, d = next(q for q in ps if q.name == 'cuff' + r).ring; side = (own[:, 0] > .30) if r == 'L' else (own[:, 0] < -.30); vis |= side & ((c4 - ring) @ d > -.027); vis |= side & (w.W[q4][:, :, ix['hand' + r]] > 1e-4).any(1)
    # skin below the collar that only the jacket covers is not needed: it could come through when she turns
    cl = Rays(*stack(*[(q.P, q.tri) for q in ps if q.kind in ('jacket', 'git')])); cn = w.n[q4].mean(1); t, hit = cl.cast(c4 - cn * .012, cn, 0, .09); hit = (hit >= 0) & (np.abs(own[:, 0]) < .3); far = cKDTree(np.concatenate([q.P for q in ps if q.kind in ('dongjeong', 'inner')])).query(c4)[0]; vis &= ~(hit & ((far > .055) | (far > .014) & (t < .012 + .005)))
    import skin; hd = np.where(c4[:, 1] > 1.42, skin.hair_depth(own), -99); part = (np.abs(own[:, 0]) < .012) & (own[:, 2] > -.06); vis &= ~((hd > 20) & ~part); return [q for q, v in zip(f, vis) if v]          # scalp deep under the cap is never seen

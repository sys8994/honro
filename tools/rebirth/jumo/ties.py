"""Ribbons, strings and the rag: 고름 tied in a half bow, waistband and strings of the 행주치마 with their bow at the back,
the gathered top of the 치마 above the string, and the cotton rag in her left hand."""
import os, sys
import numpy as np
from scipy.ndimage import gaussian_filter1d as g1
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *

RUFFLE = TUCK + np.radians(15)                  # where the hem of the skirt is pushed through the string
SECTION = np.array([(-1, 0), (-.94, 1), (-.33, 1), (.33, 1), (.94, 1), (1, 0), (.94, -1), (.33, -1), (-.33, -1), (-.94, -1), (-1, 0)], float)       # doubled cloth: flat with soft edges


def solid_ribbon(name, kind, line, across, width, thick, box, curl=0., cap=True, W=None, section=SECTION):
    """closed ribbon along `line`; width, thick and curl per row; across: rough direction of the width"""
    line = np.asarray(line, float); n = len(line); d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); a = np.broadcast_to(across, line.shape).astype(float); a = a - d * (a * d).sum(1, keepdims=True); a /= np.linalg.norm(a, axis=1, keepdims=True); u = np.cross(a, d)
    width, thick, curl = (np.broadcast_to(k, n).astype(float)[:, None] for k in (width, thick, curl)); s, t = section.T; G = line[:, None] + a[:, None] * (s[None] * width / 2)[..., None] + u[:, None] * (t[None] * thick / 2 + curl * (s[None] ** 2 - .4))[..., None]
    if cap: flat = lambda i, e: (line[i] + d[i] * e + a[i] * (s * width[i] / 2 * .985)[:, None] + u[i] * (curl[i] * (s ** 2 - .4))[:, None])[None]; G = np.concatenate([flat(0, -.0005), G, flat(-1, .0005)]); ctr = np.concatenate([G[1:2, :-1].mean(1) - d[:1] * .001, line, line[-1:] + d[-1:] * .001])
    else: ctr = line
    return strip_piece(name, kind, None, G, box, orient=np.repeat(ctr[:, None], G.shape[1], 1), W=W)


def hanger(solids, axis=(0, 0, 1.), span=.7):
    """drop curve: distance along `axis` of the outermost surface at given points, bridged like cloth"""
    ry = Rays(*solids); ax = np.array(axis, float)

    def f(p, side, half, lift, slope=.55):
        o = p - ax * (p @ ax)[:, None] + ax * span; z = np.full(len(p), -9.)
        for k in (-1, -.5, 0, .5, 1): t, i = ry.cast(o + side * half * k, np.tile(-ax, (len(p), 1)), 0, span + .3); z = np.maximum(z, np.where(i >= 0, span - t, -9))
        ok = z > -5; z = np.interp(np.arange(len(z)), np.nonzero(ok)[0], z[ok]); m = z.copy(); st = np.r_[0, np.linalg.norm(np.diff(o, axis=0), axis=1)]
        for i in range(1, len(z)): m[i] = max(z[i], m[i - 1] - slope * st[i])
        return np.maximum(g1(m, 1.3, mode='nearest'), m - .0008) + lift
    return f


def goreum(w, jk, solids, clear=1.016):
    """half bow: a knot with crossing folds, one flattened loop to her left, two doubled tails of unequal length"""
    e, d = np.array(CUT[1]), np.array(CUT[1], float) - CUT[0]; d /= np.linalg.norm(d); k = e - d * .012 + np.array([.020, -.026]); K, N = jk.at(k[None], 1); N = N[0] if N[0, 2] > 0 else -N[0]; K = K[0] + N * .0165; out = []; hang = hanger(solids); X = np.array([1., 0, 0]); core = np.zeros(15); core[w.rig.idx['core']] = 1
    for i, (dx, sw, lift, wd, low) in enumerate(((-.030, .007, .0068, .034, clear + .004), (.020, -.006, .0078, .033, clear + .050))):
        t = np.linspace(0, 1, 16); L = K[1] - .006 - low; p = np.stack([K[0] + (-.004 if i == 0 else .005) + dx * (1 - np.exp(-2.6 * t)) + sw * np.sin(t * 4.0 + i), K[1] - .006 - L * t, 0 * t], 1); z = hang(p, X, .015, lift); z = np.maximum(z, K[2] - .010 - .05 * t); z[:2] = [K[2] - .003, max(z[1], K[2] - .003)]; p[:, 2] = z
        a = np.stack([np.ones(16), -.10 * np.cos(t * 3 + i), (.42 * np.sin(t * 4.6 + 1.9 * i)) * smooth(t, .05, .3)], 1); q = solid_ribbon(f'tail{i}', 'goreum', p, a, wd * (.46 + .54 * smooth(t, 0, .22)), .0030 + .0040 * (1 - smooth(t, 0, .2)), UV[f'tail{i}'], .0020 * np.sin(np.linspace(0, 5, 16) + i)); G = q.P.reshape(*q.grid, 3); c = G[-2]; s = (c - c.mean(0)) @ X / .017; G[-2:, :, 1] += (.0045 * s * (1 if i else -1)); q.P = G.reshape(-1, 3); q.HP = q.P; q.HN = welded_normals(q.P, q.tri); out.append(q)
    # the loop: folded flat, a little open at the bend, sagging towards her left
    t = np.linspace(0, 1, 25); r = np.sin(np.pi * t) ** .85; ax = np.array([.985, -.17, 0]); p = K + ax * (.004 + .074 * r)[:, None] + np.array([0, -.012, 0]) * (r ** 2)[:, None]; base = hang(p, np.array([0, 1., 0]), .013, .0040); f = smooth(r, .05, .5); z = K[2] * (1 - f) + (np.minimum(base, K[2] + .004) + .0040) * f; p[:, 2] = z + (.0052 * np.sin(2 * np.pi * t) * -1) * smooth(r, 0, .35)
    q = solid_ribbon('loop', 'goreum', p, np.array([.17, .98, .10]), .034 * (.40 + .60 * smooth(r, .05, .62)), .0026 + .0030 * (1 - smooth(r, 0, .3)), UV['loop'], .0024 * np.sin(np.linspace(-1, 7, 25)), cap=False); out.append(q)
    # knot: the ribbon wrapped once round everything, creased where it is pulled in
    R, C = 11, 17; u = np.linspace(-1, 1, R); a = np.linspace(0, 2 * np.pi, C); ax = np.array([.97, -.22, .02]); ay = np.array([.22, .97, 0]); az = np.array([0, 0, 1.]); G = np.zeros((R, C, 3))
    for i in range(R): prof = (1 - np.abs(u[i]) ** 3.4) ** .42; crease = .10 * np.sin(2 * a + 2.6 * u[i]) + .10 * np.cos(3 * a - 3.8 * u[i] + 1) + .07 * np.sin(6 * u[i] + a); G[i] = K + ax * (u[i] * .0135 + .0012 * np.sin(a)[:, None]) + (ay * (np.cos(a) * .0150)[:, None] + az * (np.sin(a) * .0095)[:, None]) * (prof * (1 + crease))[:, None]
    out.append(strip_piece('knot', 'goreum', w, G, UV['knot'], orient=np.repeat((K + ax * u[:, None] * .0135)[:, None], C, 1)))
    t = np.linspace(0, 1, 9); an = np.linspace(-1.35, 1.35, 9); p = K + ax * (-.0045 + .0085 * t)[:, None] + ay * (np.sin(an) * .0172)[:, None] + az * (np.cos(an) * .0118)[:, None]; out.append(solid_ribbon('wrap', 'goreum', p, ax, .0125 + .003 * np.sin(np.pi * t), .0028, UV['knot'], .0012))
    for q in out: q.W = np.tile(core, (len(q.P), 1))
    return out


def ring_of(P, th, y, half=.012):
    """outer radius of a layer at height y, by angle"""
    k = np.abs(P[:, 1] - y) < half; a = np.arctan2(P[k, 0], P[k, 2]); r = np.hypot(P[k, 0], P[k, 2]); o = np.array([np.max(r[np.abs(wrap(a - t)) < .07], initial=0) for t in th]); return np.where(o > 0, o, np.interp(th, th[o > 0], o[o > 0], period=2 * np.pi))


def cord(G, n=240):
    """course of the string over the gathered skirt: angles and radii of its middle"""
    th = np.linspace(-np.pi, np.pi, n + 1)[:-1]; ro = ring_of(G.reshape(-1, 3), th, CORD - .004, .010); return th, g1(np.maximum(g1(ro, 3, mode='wrap'), g1(ro, 7, mode='wrap')), 4, mode='wrap') + .0004


def swag(w, base, limit):
    """the hem she has drawn up through the string: pinched by it into gathers, a short ruffle above it and a loose corner falling below"""
    R, C = 13, 47; b = np.linspace(-1, 1, C); t = np.array([0, .04, .12, .215, .28, .37, .48, .60, .72, .83, .92, .97, 1.]); mid = RUFFLE; rng = np.random.default_rng(4); ph = np.cumsum(np.r_[0, rng.uniform(.62, 1.42, C - 1)]); ph = ph / ph[-1] * 2 * np.pi * 6.5; amp = np.interp(b, np.linspace(-1, 1, 9), rng.uniform(.70, 1.30, 9)); G = np.zeros((R, C, 3))
    L = .104 + .030 * np.exp(-((b - .42) / .36) ** 2) - .018 * np.exp(-((b + .72) / .30) ** 2) - .050 * np.abs(b) ** 4.5; pin = np.exp(-((t - .215) / .055) ** 2)
    for i in range(R):
        up = t[i] <= .215; y = CORD - .004 + (.026 * (1 - t[i] / .215) * (1 + .16 * np.sin(ph * .5 + 1)) if up else -(t[i] - .215) / .785 * L); f = (1 - t[i] / .215) if up else (t[i] - .215) / .785; half = np.radians(17.5 + (3.5 * f if up else 9.5 * f ** .75)); a = mid + half * b + np.radians(1.6) * f * np.sin(ph + 1.2) * (1 - np.abs(b) ** 4)
        edge = 1 - np.abs(b) ** 5; o = np.interp(t[i], [0, .10, .215, .32, .55, .85, 1.], [.0115, .0100, .0034, .0092, .0130, .0125, .0108]); d = np.interp(t[i], [0, .215, .32, .60, 1.], [.0050, .0016, .0040, .0062, .0072]); r = base(a, y) + (o + d * np.sin(ph) * amp) * (.22 + .78 * edge); r = np.minimum(r, limit(a, y)); G[i] = np.stack([np.sin(a) * r, np.broadcast_to(y, C), np.cos(a) * r], 1)
    # closed shell: a rounded edge and a second layer behind the visible rim
    c = np.stack([np.sin(mid) * .10, 1.0, np.cos(mid) * .10]) * [1, 0, 1]; X = G.reshape(-1, 3); q = split_quads(X, grid_tri(R, C)); n = vertex_normals(X, q); n = (n if (n * (X * [1, 0, 1])).sum() > 0 else -n).reshape(G.shape); 
    rows = np.concatenate([(G[2] - n[2] * .0040)[None], (G[0] - n[0] * .0024 + [0, .0004, 0])[None], G, (G[-1] - n[-1] * .0024 - [0, .0004, 0])[None], (G[-4] - n[-4] * .0050)[None]])
    k = np.r_[2, 0, np.arange(R), R - 1, R - 4]; s0, s1 = rows[:, :1] - n[k][:, :1] * .0026, rows[:, -1:] - n[k][:, -1:] * .0026; rows = np.concatenate([s0, rows, s1], 1); ref = np.concatenate([G[k][:, :1], G[k], G[k][:, -1:]], 1); q = strip_piece('puff', 'chima2', w, rows, UV['puff']); m = np.concatenate([n[k][:, :1], n[k], n[k][:, -1:]], 1).reshape(-1, 3); vis = np.repeat((np.arange(len(k)) > 2) & (np.arange(len(k)) < len(k) - 3), C + 2)
    if (q.HN * m)[vis].sum() < 0: q.tri = q.tri[:, ::-1]; q.Ht = q.tri; q.HN = -q.HN
    return q


def waist(w, chima, apron, jk, course):
    """everything at the string: gathered top of the skirt, the cloth pulled up and blousing over the string, band, strings, bow"""
    out = []; core = np.zeros(15); core[w.rig.idx['core']] = 1; cg, ag = chima, apron; th, rs_ = course; at = lambda r, a, y: np.stack([np.sin(a) * r, np.broadcast_to(y, np.shape(a)), np.cos(a) * r], -1)
    # gathered top, continuing the pleats of the skirt under the jacket
    ring = cg[0]; c = ring[np.r_[np.arange(0, len(ring), 4), 0]]; a = np.unwrap(np.arctan2(c[:, 0], c[:, 2])); r = np.hypot(c[:, 0], c[:, 2]); rows = []
    for y, k, g in ((CORD - .012, 1., .000), (CORD + .003, 1.0, -.002), (CORD + .014, 1.05, .003), (CORD + .032, .85, .002), (CORD + .062, .45, -.002)): x, z = support(np.full(len(a), y), a, .003 + g); q = np.hypot(x, z); m = g1(r, 6, mode='wrap'); rows.append(at(q + (r - m) * k + (.004 if y < 1.03 else 0), a, y + .0025 * np.sin(a * 9) * (y > CORD)))
    G = np.stack(rows); q = G[2:].reshape(-1, 3); body = jk.f[np.abs(jk.C[..., 0]).max(1) < .25]; G[2:] = tuck(q, (jk.v, body), .0045, .05)[0].reshape(G[2:].shape); out.append(strip_piece('top', 'chima2', w, G.transpose(1, 0, 2), UV['top'], orient=np.array([0, 1.04, .02])))
    # the hem side she pulled up; it stays inside the sleeve that rests beside it
    f = split_quads(cg.reshape(-1, 3), grid_tri(*cg.shape[:2])); hull = Rays(cg.reshape(-1, 3), f); sleeve = jk.f[np.abs(jk.C[..., 0]).min(1) > .25]; wall = Rays(jk.v, sleeve)

    def base(a, y): y = np.broadcast_to(y, a.shape); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); t, k = hull.cast(d * .5 + np.stack([0 * a, np.minimum(y, CORD - .010), 0 * a], 1), -d, 0, .45); r = np.where(k >= 0, .5 - t, .15); return np.maximum(g1(np.maximum(r, g1(r, 3)), 2.), np.interp(a, *course, period=2 * np.pi) - .0030 - .4 * np.maximum(CORD - .01 - y, 0))

    def limit(a, y): return innermost(np.stack([np.sin(a), np.broadcast_to(y, a.shape), np.cos(a)], 1), (jk.v, sleeve), (-.06, 0, .06), (-.012, 0, .012))[0] - .006
    puff = swag(w, base, limit); out.append(puff)
    # band of the apron: flat doubled cloth, 3.8 cm high
    ends = np.array([np.arctan2(ag[0, j, 0], ag[0, j, 2]) for j in (0, -1)]); ends = np.sort(ends) + [-.035, .035]; a = np.linspace(ends[0], ends[1], 27); top = np.interp(a, *(lambda q: (np.sort(q[0]), q[1][np.argsort(q[0])]))((np.arctan2(ag[0, :, 0], ag[0, :, 2]), np.hypot(ag[0, :, 0], ag[0, :, 2])))); r = g1(np.maximum(np.maximum(top, np.interp(a, th, rs_)), g1(top, 3)), 2.) + .0042; mid = at(r, a, CORD - .0040 + .0010 * np.sin(a * 5)); s = np.array([(-1, 0), (-.95, 1), (0, 1.15), (.95, 1), (1, 0), (.95, -1), (0, -1), (-.95, -1), (-1, 0)], float); out.append(solid_ribbon('band', 'band', mid, np.array([0, 1., 0]), .035, .0034, UV['band'], section=s)); out[-1].ring = (a, r)
    # strings: from the band round the back, crossing in the bow
    back = np.radians(-163); rr = course[1]; over = .0052 * np.exp(-np.abs(wrap(th - RUFFLE) / np.radians(19)) ** 6)
    for i, (a0, sg) in enumerate(((ends[1] - .02, 1), (ends[0] + .02, -1))):
        m = 34 if sg > 0 else 24; a = np.linspace(a0, back + (2 * np.pi if sg > 0 else 0), m); p = at(np.interp(wrap(a), th, g1(rr + over, 2, mode='wrap'), period=2 * np.pi) + .0004 + .0026 * smooth(np.linspace(0, 1, m), .90, 1) * i, a, CORD - .004 - .005 * smooth(np.linspace(0, 1, m), .7, 1.) * (1 if i else .4) + .002 * np.sin(a * 4 + i)); out.append(solid_ribbon(f'string{i}', 'band', p, np.array([0, 1., 0]), .0175 - .003 * smooth(np.linspace(0, 1, m), .85, 1), .0026, UV['string'], cap=False, section=s))
    # bow at the back, a little to her right
    o = np.array([np.sin(back), 0, np.cos(back)]); side = np.array([o[2], 0, -o[0]]); hang = hanger((cg.reshape(-1, 3), f), o, .45); K = o * (np.interp(back, th, rr) + .0095) + [0, CORD - .008, 0]
    for i, (dx, L, lift, tw) in enumerate(((.050, .245, .0050, .5), (-.034, .185, .0056, -.4))):
        t = np.linspace(0, 1, 13); p = K + side * (dx * (1 - np.exp(-2.4 * t)) + .006 * np.sin(5 * t + i))[:, None] + np.array([0, -1., 0]) * (L * t)[:, None]; z = hang(p, side, .008, lift, .8); z = np.maximum(z, 0); z[0] = K @ o - .002; p = p - o * (p @ o)[:, None] + o * z[:, None]; q = solid_ribbon(f'btail{i}', 'band', p, side + o * tw * .5 + 0 * p, .0225 * (.5 + .5 * smooth(t, 0, .2)), .0026, UV['bow'], .0020, section=s); out.append(q)
    for i, sg in enumerate((1, -1)):
        t = np.linspace(0, 1, 17); r = np.sin(np.pi * t) ** .85; p = K + side * (sg * (.003 + (.056 - .007 * i) * r))[:, None] + np.array([0, -1., 0]) * ((.040 + .010 * i) * r ** 1.5)[:, None]; b_ = hang(p, np.array([0, 1., 0]), .006, .004, 2.); z = np.where(r < .15, K @ o, np.maximum(b_, K @ o - .012)); z = g1(z, 1.) + .0085 * np.sin(2 * np.pi * t) * smooth(r, 0, .3) * -1 + .0065; p = p - o * (p @ o)[:, None] + o * z[:, None]; out.append(solid_ribbon(f'bloop{i}', 'band', p, np.array([0, 1., 0]) + side * sg * .45, .0225 * (.45 + .55 * smooth(r, .05, .5)), .0024, UV['bow'], .0022, cap=False, section=s))
    R, C = 7, 11; u = np.linspace(-1, 1, R); a = np.linspace(0, 2 * np.pi, C); G = np.stack([K + side * (u_ * .0110) + (np.array([0, 1., 0]) * (np.cos(a) * .0125)[:, None] + o * (np.sin(a) * .0092)[:, None]) * ((1 - abs(u_) ** 3) ** .45 * (1 + .10 * np.sin(2 * a + 3 * u_)))[:, None] for u_ in u]); out.append(strip_piece('bknot', 'band', w, G, UV['bow'], orient=np.repeat((K + side * u[:, None] * .0110)[:, None], C, 1)))
    for q in out: q.W = np.tile(core, (len(q.P), 1)) if q.name[:5] != 'btail' and q.name[:4] != 'puff' else skirt_weights(w.rig, q.P)
    return out


def rag(w):
    """the cloth in her closed left hand (rag.py): both sides of it, joined round the edge"""
    from simplify import simplify
    d = load('rag'); hw = np.zeros(15); hw[w.rig.idx['handL']] = 1; out = []; x0, y0, x1, y1 = UV['rag']; mid = x0 + 104
    for name, n, (u0, u1) in (('upper', 420, (x0, mid - 4)), ('lower', 520, (mid + 4, x1))):
        G = d[name]; nr, nc = G.shape[:2]; X = G.reshape(-1, 3); t = split_quads(X, grid_tri(nr, nc)); N = welded_normals(X, t); uv = np.stack(np.meshgrid(np.linspace(y0, y1, nc), np.linspace(u0, u1, nr)), -1)[..., ::-1].reshape(-1, 2); r, c, tr = simplify(G, n, False); i = r * nc + c; P = X[i]; flip = (np.cross(P[tr[:, 1]] - P[tr[:, 0]], P[tr[:, 2]] - P[tr[:, 0]]) * N[i][tr[:, 0]]).sum() < 0; tr = tr[:, ::-1] if flip else tr; h = .0009
        e = np.concatenate([tr[:, [0, 1]], tr[:, [1, 2]], tr[:, [2, 0]]]); key = np.sort(e, 1) @ [1, 10 ** 6]; _, k, cnt = np.unique(key, return_index=True, return_counts=True); e = e[k[cnt == 1]]; e = e[(r[e] > 0).any(1)]; m = len(P); rim = np.concatenate([np.stack([e[:, 1], e[:, 0], e[:, 0] + m], 1), np.stack([e[:, 1], e[:, 0] + m, e[:, 1] + m], 1)]); side = [(P + N[i] * h, N[i]), (P - N[i] * h, -N[i])]
        out.append(Piece('rag ' + name, 'rag', P=np.concatenate([a for a, b in side]), tri=np.concatenate([tr, tr[:, ::-1] + m, rim]), uv=np.tile(uv[i], (2, 1)), W=np.tile(hw, (2 * m, 1)), HP=X + N * h, HN=N, Huv=uv, Ht=t, N=np.concatenate([b for a, b in side]), front=len(tr), sc=600, grid=None))
    return out

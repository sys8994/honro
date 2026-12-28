"""Skin atlas of the hands (2k): repacked islands, CC0 MakeHuman skins as colour base, tan, folds, spots, pores, AO. Her head is face.py."""
import os, sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maps import *

SK = 2048


def area2(q): a, b = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; return np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0])


def islands(w, faces):
    """new uv layout for the visible faces. returns render vertices (index, old uv, new uv px), tris"""
    vi, uv, tri = corners(faces, w.vt); n = len(vi); e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)
    P = w.v0[vi]; a3 = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1); q = uv[tri]; a2 = area2(q); out = np.zeros((n, 2)); boxes = []
    for l in range(lab.max() + 1):
        k = lab == l; t = lab[tri[:, 0]] == l; c = P[k].mean(0); size = a3[t].sum() / 2
        if size < 2e-5: continue
        head = c[1] > 1.40; dens = 3300 if head else 2500 if abs(c[0]) > .30 else 900
        s = np.sqrt(a3[t].sum() / a2[t].sum()) * dens; u = uv[k] * s; u = np.stack([-u[:, 1], u[:, 0]], 1) if head else u; u = u - u.min(0); u = u[:, ::-1] * [1, 1] if not head and np.ptp(u[:, 1]) > np.ptp(u[:, 0]) * 1.15 else u; boxes.append([l, u, np.ptp(u, axis=0), size, head])
    boxes.sort(key=lambda b: -b[2][1]); f = 1.
    while True:                                      # shelf packing, shrink until it fits
        x = y = 6; row = 0; pos = []
        for b in boxes:
            W, H = b[2] * f + 12
            if x + W > SK: x, y, row = 6, y + row, 0
            pos.append((x, y)); x += W; row = max(row, H)
        if y + row <= SK and max(b[2][0] * f + 12 for b in boxes) <= SK: break
        f *= .985
    for b, p in zip(boxes, pos): out[lab == b[0]] = b[1] * f + p
    print('skin islands', len(boxes), 'scale', round(f, 3)); keep = np.isin(lab[tri[:, 0]], [b[0] for b in boxes]); return vi, uv, out, tri[keep]


def freckles(p, cand, rng, n, size, strength):
    """round spots on the skin itself: centres picked among the texels cand (weights), radius in metres. returns their sum at p"""
    o = np.zeros(len(p)); w = cand / cand.sum(); T = cKDTree(p)
    for c in rng.choice(len(p), n, p=w): r = size[0] * (size[1] / size[0]) ** rng.random(); i = np.array(T.query_ball_point(p[c], 2.4 * r)); d = np.linalg.norm(p[i] - p[c], axis=1) / r; o[i] = np.maximum(o[i], strength * rng.uniform(.35, 1.) * np.exp(-d ** 2.6))
    return o


def hands(w, p, n, rng, f3):
    """relief (mm) and tints of the hands: folds on the knuckles, tendons, veins, red joints, sooty cuticles"""
    H = np.zeros(len(p)); red, soot, blue, nail, back = np.zeros((5, len(p)))
    for s in 'LR':
        k = np.nonzero(p[:, 0] * (1 if s == 'L' else -1) > .36)[0]; q = p[k] * 1000; B = lambda i, j, e='head': w.B[f'finger{i}-{j}.{s}'][e] * 1000; wr = w.B['wrist.' + s]['head'] * 1000; mid = B(3, 1) - wr; bk = np.cross(B(2, 1) - B(5, 1), mid); bk /= np.linalg.norm(bk); bk = -bk if bk @ (B(3, 3, 'tail') - B(3, 1)) > 0 else bk; up = n[k] @ bk; dors = smooth(up, .05, .45); h, r, so, bl, nl = H[k], red[k], soot[k], blue[k], nail[k]
        for i in range(1, 6):
            a = [B(i, 1), B(i, 2), B(i, 3), B(i, 3, 'tail')]
            for j in (1, 2):                               # middle and end joints
                u = a[j + 1] - a[j - 1]; u /= np.linalg.norm(u); d = q - a[j]; t = d @ u; rad = np.linalg.norm(d - t[:, None] * u, axis=1); m = np.exp(-(np.maximum(rad - 9, 0) / 2.5) ** 2) * dors; wd = 1.25 if j == 1 else .9; side = np.cross(u, bk); x = d @ side
                for o, dp in ((-2.6, .20), (-1.2, .30), (.2, .34), (1.7, .28), (3.2, .16)): h += -dp * m * np.exp(-((t - o * wd - .055 * x ** 2 * np.sign(o) * .3 - .35 * np.sin(x * .9 + o)) / .42) ** 2)
                r += .75 * m * np.exp(-(t / 6.5) ** 2); h += .30 * m * np.exp(-(t / 5.) ** 2)
            if i > 1:                                      # knuckle and tendon
                d = q - a[0]; dd = np.linalg.norm(d - (d @ bk)[:, None] * bk, axis=1); r += .95 * dors * np.exp(-(dd / 8.5) ** 2); ax = a[0] - wr; L = np.linalg.norm(ax); ax /= L; t = (q - wr) @ ax; d = q - wr - t[:, None] * ax; x = d @ np.cross(ax, bk); h += (0, 0, .40, .30, .44, .22)[i] * dors * np.exp(-(x / 1.9) ** 2) * smooth(t / L, .15, .4) * (1 - smooth(t / L, .88, 1.05))
            t = (q - a[2]) @ (a[3] - a[2]) / ((a[3] - a[2]) @ (a[3] - a[2])); dd = np.linalg.norm(q - a[2] - np.clip(t, 0, 1.2)[:, None] * (a[3] - a[2]), axis=1); u = a[3] - a[2]; L = np.linalg.norm(u); x = (q - a[2]) @ np.cross(u / L, bk); e = np.hypot((t - .66) / .30, x / (5.6 if i == 1 else 4.4)); on = (dd < 12) * (smooth(up, .25, .6) if i > 1 else smooth(np.abs(up) * 0 + n[k] @ np.cross(u / L, np.cross(bk, u / L)), .0, .5)); nl += (1 - smooth(e, .80, 1.05)) * on; so += on * np.exp(-((e - 1.08) / .16) ** 2) + .18 * smooth(t, .3, .9) * (dd < 12)
        e1 = mid / np.linalg.norm(mid); e2 = np.cross(e1, bk); X = np.stack([(q - wr) @ e1, (q - wr) @ e2], 1); L = np.linalg.norm(mid)
        for line in (((-35, 6), (0, 9), (.35 * L, 4), (.62 * L, 11), (.9 * L, 13)), ((.35 * L, 4), (.60 * L, -3), (.92 * L, -5)), ((-30, -9), (.1 * L, -11), (.45 * L, -14), (.85 * L, -17)), ((.45 * L, -14), (.62 * L, -8), (.80 * L, -6)), ((-20, 16), (.2 * L, 20), (.5 * L, 22), (.82 * L, 23))):
            l = np.array(line, float) + rng.uniform(-1.5, 1.5, (len(line), 2)); from scipy.interpolate import CubicSpline; l = CubicSpline(np.linspace(0, 1, len(l)), l)(np.linspace(0, 1, 500)); d = cKDTree(l).query(X)[0]; m = dors * np.exp(-(d / 1.35) ** 2); h = h + rng.uniform(.14, .26) * m; bl += m * .7
        H[k], red[k], soot[k], blue[k], nail[k], back[k] = h, r, so, bl, nl, smooth(up, -.25, .35)
    return H, *(np.clip(a, 0, 1) for a in (red, soot, blue, nail, back))


def bake_skin(w, vi, old, new, tri, own, rng=None):
    """the hands: CC0 skins as colour base, brown from the sun, work in every fold"""
    rng = np.random.default_rng(8) if rng is None else rng; box = (0, 0, SK, SK); P0 = w.v0[vi]; N0 = vertex_normals(w.v0, w.tri)[vi]; F, ok, ti = interp(None, new, tri, np.concatenate([P0, N0, old, w.p[vi], w.n[vi], w.W[vi]], 1), box); p = F[ok][:, :3]; n = F[ok][:, 3:6]; ou = F[ok][:, 6:8]
    src = [np.asarray(Image.open(SYS + f).convert('RGB'), float) for f in ('/skins/middleage_asian_female/middleage_lightskinned_female_diffuse2.png', '/skins/old_asian_female/old_lightskinned_female_diffuse2.png')]
    def tex(a): return np.stack([map_coordinates(a[..., k], [ou[:, 1] * 2048 - .5, ou[:, 0] * 2048 - .5], order=1, mode='nearest') for k in range(3)], 1)
    c = .45 * tex(src[0]) + .55 * tex(src[1]); f3 = lambda x, sc: solid_noise(x, sc, rng); hand = 1.
    sky = np.clip(.5 + .5 * n[:, 1] + .35 * np.maximum(n[:, 2], 0), 0, 1); c = c * [.830, .745, .655] * (1.035 - .055 * sky)[:, None]; c = c * (1 + .014 * (f3(p, .016) + f3(p, .006)))[:, None]
    H1, r1, so, bl, nl, back = hands(w, p, n, rng, f3)
    fk = freckles(p, back + 1e-12, rng, 70, (.0006, .0014), .22) + freckles(p, back + 1e-12, rng, 12, (.0018, .0030), .20); c = mix(c, (108, 64, 42), np.clip(fk * (1 + .25 * f3(p, .0009)), 0, .40))
    c = mix(c, (138, 88, 60), np.clip(.30 + .10 * f3(p, .010), 0, .5)); c = mix(c, (166, 78, 60), r1 * .36 * hand); c = mix(c, (112, 96, 88), bl * .09 * hand); c = mix(c, (188, 128, 106), (1 - back) * .22 * hand); c = mix(c, (200, 152, 130), nl * .42 * hand); c = mix(c, (74, 52, 41), np.clip(so * (.24 + .10 * f3(p, .0016) + .08 * f3(p, .005)), 0, .34) * hand)
    # relief: folds are geometry, wrinkles and pores are normals
    H = np.zeros((SK, SK)); yy, xx = np.nonzero(ok); dens = density(new, P0, tri); a = tex(np.stack([gaussian_filter(src[1].mean(2), 1) - gaussian_filter(src[1].mean(2), 7)] * 3, -1))[:, 0]
    q = rng.standard_normal((SK, SK)); pore = gaussian_filter(q, 1.2) - .9 * gaussian_filter(q, 2.8); pore /= pore.std(); net = np.minimum(np.abs(f3(p, .0016)), 1.) * .5 + np.minimum(np.abs(f3(p, .0030)), 1.) * .5
    H[ok] = H1 + .013 * a + .060 * net + .030 * np.minimum(pore[ok], .8); fill = distance_transform_edt(~ok, return_distances=False, return_indices=True); H = H[fill[0], fill[1]]
    fine = np.clip(pore[ok], -2.2, 1.6); mott = f3(p, .0026) * .55 + f3(p, .0055) * .45; c = c * (1 + .026 * fine + .030 * mott)[:, None]; c = mix(c, (168, 92, 68), np.clip(.05 * mott, 0, .10)); c = np.clip(c, 36, 232); at = Atlas(SK); at.mask[ok] = True; at.col[ok] = c
    N = F[ok][:, 11:14]; N /= np.linalg.norm(N, axis=1, keepdims=True); at.nrm[ok] = [0, 0, 1]; at.detail(box, H, dens, ok, 1.)
    sel = ((xx % 3 == 0) & (yy % 3 == 0)); o = np.maximum(.35 + .65 * np.minimum(Rays(*own).ao(p[sel] + n[sel] * .0006, n[sel], 96, .0012, .05), 1), .45)            # hands move away from each other: only their own hollows
    num = np.zeros((SK, SK)); wg = num.copy(); num[yy[sel], xx[sel]] = np.minimum(o, 1); wg[yy[sel], xx[sel]] = 1; num, wg = gaussian_filter(num, 2.6), gaussian_filter(wg, 2.6); at.ao = np.where(wg > 1e-5, num / np.maximum(wg, 1e-5), 1)
    at.rgh[ok] = np.clip(.72 + .045 * f3(p, .003) + .035 * mott + .085 * np.clip(-pore[ok], -1, 1.5) + .05 * net, .40, .90); at.finish(); return at


def solid_noise(p, scale, rng):
    """smooth 3D noise sampled at points"""
    q = p / scale; lo = q.min(0) - 2; q = q - lo; m = np.ceil(q.max(0)).astype(int) + 3
    if m.prod() > 6e7: return solid_noise(p, scale * 1.6, rng)
    g = rng.standard_normal(m).astype(np.float32); o = map_coordinates(g, q.T, order=1); return o / o.std()


def density(uv, P, tri):
    a3 = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1); q = uv[tri]; a2 = area2(q); return float(np.sqrt(np.median(a2 / np.maximum(a3, 1e-12))))


def neck_line(ps):
    """height of the collar round the neck as a function of the angle about the neck axis"""
    c = [q for q in ps if q.kind == 'dongjeong']; P = np.concatenate([q.P for q in c]); a = np.arctan2(P[:, 0], P[:, 2] - .02); g = np.linspace(-np.pi, np.pi, 73); y = np.array([P[np.abs((a - k + np.pi) % (2 * np.pi) - np.pi) < .16][:, 1].min(initial=1.36) for k in g]); r = np.array([np.hypot(P[k, 0], P[k, 2] - .02).max() if k.any() else .08 for k in (np.abs((a - k_ + np.pi) % (2 * np.pi) - np.pi) < .16 for k_ in g)]); at = lambda p: np.arctan2(p[:, 0], p[:, 2] - .02); return lambda p: np.where(np.hypot(p[:, 0], p[:, 2] - .02) < np.interp(at(p), g, r) + .070, np.interp(at(p), g, y), 9.)


def hands_skin(w, ps):
    """both hands complete, with the forearm up to 3 cm inside the cuff. Nothing is
    removed because it happens to be hidden in the resting pose: she opens her hands and turns her head"""
    f = w.g['body']; q4 = np.array([[c[0] for c in q] for q in f]); c4 = w.p[q4].mean(1); own = w.v0[q4].mean(1); ix = w.rig.idx; vis = np.zeros(len(q4), bool); M = w.rig.world(POSE)
    for r in 'LR':
        ring, d = next(q for q in ps if q.name == 'cuff' + r).ring; side = (own[:, 0] > .30) if r == 'L' else (own[:, 0] < -.30); vis |= side & ((c4 - ring) @ d > -.027); vis |= side & (w.W[q4][:, :, ix['hand' + r]] > 1e-4).any(1)
    # skin below the collar that only the jacket covers is not needed: it could come through when she turns
    cl = Rays(*stack(*[(q.P, q.tri) for q in ps if q.kind in ('jacket', 'git')])); cn = w.n[q4].mean(1); t, hit = cl.cast(c4 - cn * .012, cn, 0, .09); hit = (hit >= 0) & (np.abs(own[:, 0]) < .3); far = cKDTree(np.concatenate([q.P for q in ps if q.kind in ('dongjeong', 'inner')])).query(c4)[0]; vis &= ~(hit & ((far > .055) | (far > .014) & (t < .012 + .005)))
    return [q for q, v in zip(f, vis) if v]

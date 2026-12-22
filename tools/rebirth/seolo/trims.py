"""Structured costume parts: sash, cords, tie, tag, collar, strap, forearm wraps, boots, thumb ring. Output work/trims.npz (dicts; `tag` says how a part is weighted)."""
from scipy.spatial import cKDTree
from parts import *
from clothlib import body, load_sim, shape, bvh, spline, smooth, slim_side
from trimtex import box, sash_relief
from geartex import box as gbox
from mathutils import Vector
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
T = skeleton()[2]; J = lambda n: T[n][:3, 3]
bv, bf, BODY = body(); BODY = shape(BODY, 'body'); B3 = np.load(f'{WORK}/body.npz'); PARTS = {}
rv, rf = load_sim('robe'); sv, sf = load_sim('skirt'); tv, tf = load_sim('trousers')
import robe
_G = robe.garment()[0]; rv = slim_side(rv, _G.R[:, :2]); _k = (abs(_G.R[:, 0]) < robe.SW + .002)[rf].all(1); RT = rf[_k]; _k = ((abs(BODY[:, 0]) < .21) & (BODY[:, 1] > .7) & (BODY[:, 1] < 1.42))[bf].all(1); BT_ = bf[_k]      # torso only: no sleeves, no hands
SURF = bvh(np.concatenate([rv, sv, tv]), np.concatenate([RT, sf + len(rv), tf + len(rv) + len(sv)])); ROBE = bvh(rv, rf); SKIN = bvh(BODY, bf); TSKIN = bvh(BODY, BT_)
def add(name, d, tag, **k): d = dict(d); d['tag'] = tag; d.update(k); PARTS[name] = d; print(f'{name:14s} {len(d["f"]):5d}', d['v'].min(0).round(3), d['v'].max(0).round(3))
def near(tree, p): h = tree.find_nearest(Vector(p)); return np.array(h[0]), np.array(h[1])
def cyl(tree, c, a, far=.5):
    """outermost radius seen from the axis point c in the horizontal direction a (0 = front)"""
    d = np.array([np.sin(a), 0, np.cos(a)]); h = tree.ray_cast(Vector(c + d * far), Vector(-d), far); return far - h[3] if h[0] is not None else 0.

# ================================================================ sash
from clothlib import waist_ref, SASH, sash_dy, cinch
from scipy.interpolate import RegularGridInterpolator as RG_
NA, NR_ = 72, 15; Y0s, Y1s = SASH; ax_c = np.array([0, 0, -.004]); an = np.linspace(-np.pi, np.pi, NA + 1); ys = np.linspace(Y0s, Y1s, NR_); _y, _a, _r = waist_ref(); R = RG_((_y, _a), _r)(np.stack(np.broadcast_arrays((ys[:, None] + sash_dy(an)[None]), an[None]), 2))      # lies on the cinched waist
_, _, _, rel, _, _ = sash_relief(); rel = gaussian_filter(rel, 3, mode=('nearest', 'wrap')); t = np.linspace(0, 1, NR_); d = map_coordinates(rel, [np.repeat((1 - t)[:, None], NA + 1, 1) * (rel.shape[0] - 1), np.repeat((an / (2 * np.pi) + .5)[None], NR_, 0) * (rel.shape[1] - 1)], order=1)
RS = R + .0016 + d - .0010 * np.sin(np.pi * t)[:, None]; P = np.stack([RS * np.sin(an), np.repeat(ys[:, None], NA + 1, 1), ax_c[2] + RS * np.cos(an)], 2); P[..., 1] += sash_dy(an)[None]
P = np.concatenate([P[:1] * [.93, 1, .93] + [0, .004, 0], P, P[-1:] * [.93, 1, .93] - [0, .004, 0]]); b = box('sash'); tt = np.r_[0, t, 1]; U = np.stack(np.broadcast_arrays(b[0] + (b[2] - b[0]) * np.linspace(0, 1, NA + 1)[None], (b[1] + (b[3] - b[1]) * tt)[:, None]), 2); N = grid_normals(P, True); N *= np.sign((N * (P - [0, 0, 0]) * [1, 0, 1]).sum(2, keepdims=True)); m = NA + 1
add('sash', orient(dict(v=P.reshape(-1, 3), n=N.reshape(-1, 3), uv=U.reshape(-1, 2), f=quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(NR_ + 1) for j in range(NA)])))), 'sash')
def sash_pt(a, y, off=0.):
    j = (a / (2 * np.pi) + .5) % 1 * NA; i = np.clip((y - Y0s) / (Y1s - Y0s), 0, 1) * (NR_ - 1); r = map_coordinates(RS, [np.atleast_1d(i), np.atleast_1d(j)], order=1, mode='nearest') + off; a = np.atleast_1d(a); return np.stack([r * np.sin(a), np.atleast_1d(y) + sash_dy(a), ax_c[2] + r * np.cos(a)], 1)
# two twisted cords wound round the sash
AK = np.arctan2(-.112, .118); a = np.linspace(-np.pi, np.pi, 57); cords = []
for y0, ph in ((1.098, 0.), (1.131, 2.2)): y = y0 + .0045 * np.sin(2 * a + ph) + .003 * np.sin(3 * a + 1.3 * ph) + (1.112 - y0) * np.exp(-((a - AK) / .30) ** 2); cords.append(sweep(sash_pt(a, y, .0024), .0032, seg=5, rect=box('cord'), tile=3., up=UP))
add('cords', merge(cords), 'sash')
# ================================================================ red tie: overhand knot at his right front, two hanging tails
K = sash_pt(AK, 1.112, .011)[0]; nk = unit(np.array([K[0], 0, K[2] * 1.15])); sk = np.cross(UP, nk); tr = box('tie'); tie = []


def pleated(C, up, w, h, ridges, depth, rect, seg=16, ph=0., curl=0.):
    """bunched cloth band: a flat tube along C whose outer side (`up`) carries pleats running along it"""
    C = np.asarray(C, float); n = len(C); T_, A_, B_ = frames(C, up); a = np.linspace(0, 2 * np.pi, seg + 1); w, h = np.broadcast_to(w, n), np.broadcast_to(h, n); s = np.linspace(0, 1, n); X = np.sign(np.cos(a)) * abs(np.cos(a)) ** .8; Y = np.sin(a)
    f = 1 + depth * np.cos(ridges * np.pi * X[None] + ph + curl * s[:, None]) * np.clip(Y, 0, 1)[None]; V = C[:, None] + B_[:, None] * (X[None] * w[:, None])[..., None] + A_[:, None] * (Y[None] * h[:, None] * f)[..., None]
    N = grid_normals(V, True); N *= np.sign((N * (V - C[:, None])).sum(2, keepdims=True)); U = np.stack(np.broadcast_arrays(rect[0] + (rect[2] - rect[0]) * s[:, None], (rect[1] + (rect[3] - rect[1]) * (a / 6.2832))[None]), 2); m = seg + 1
    return orient(dict(v=V.reshape(-1, 3), n=N.reshape(-1, 3), uv=U.reshape(-1, 2), f=quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(seg)]))))


def cloth_strip(C, side, nrm, w, cup=.0, wave=.0, ph=0., seg=7, sr=(0, 1)):
    """ribbon with thickness: cupped across, with one lengthwise fold"""
    n = len(C); x = np.linspace(-1, 1, seg); w = np.broadcast_to(w, n); cup = np.broadcast_to(cup, n); s0 = np.linspace(0, 1, n); V = C[:, None] + side[:, None] * (x[None] * w[:, None] / 2)[..., None] + nrm[:, None] * (cup[:, None] * (1 - x[None] ** 2) + wave * np.sin(x[None] * 3.4 + ph + 2.4 * s0[:, None]) * np.linspace(.4, 1, n)[:, None])[..., None]
    N = grid_normals(V); N *= np.sign((N * nrm[:, None]).sum(2, keepdims=True)); s = np.linspace(*sr, n); U = np.stack(np.broadcast_arrays(tr[0] + (tr[2] - tr[0]) * s[:, None], (tr[1] + (tr[3] - tr[1]) * (x * .5 + .5))[None]), 2); f = quads_to_tris(np.array([(i * seg + j, i * seg + j + 1, (i + 1) * seg + j + 1, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg - 1)]))
    A = orient(dict(v=V.reshape(-1, 3), n=N.reshape(-1, 3), uv=U.reshape(-1, 2), f=f)); k = np.r_[0:seg, np.arange(1, n) * seg + seg - 1, (n - 1) * seg + np.arange(seg - 2, -1, -1), np.arange(n - 2, 0, -1) * seg]; bk = dict(v=A['v'] - A['n'] * .0018, n=-A['n'], uv=A['uv'], f=A['f'][:, ::-1]); o = len(A['v']); k2 = np.roll(k, -1)
    ed = np.concatenate([np.stack([k, k2, k2 + o], 1), np.stack([k, k2 + o, k + o], 1)]); M = merge([A, bk]); M['f'] = np.r_[M['f'], ed]; return M


R4 = lambda x0, x1: (tr[0] + (tr[2] - tr[0]) * x0, tr[1], tr[0] + (tr[2] - tr[0]) * x1, tr[3])
ax1 = unit(sk * .93 + UP * .36)                                                                     # the wrapping turn lies a little askew
q = np.linspace(-.6, 2 * np.pi - .6, 17); u1 = np.cross(ax1, nk); tie.append(pleated(K + np.outer(np.cos(q) * .0085, nk) + np.outer(np.sin(q) * .0160, u1) + np.outer(np.sin(q * .5) * .004, ax1), np.outer(np.cos(q), nk) + np.outer(np.sin(q) * .8, u1), .0155 - .0025 * np.sin(q) ** 2, .0066, 1.6, .34, R4(0, .16), curl=2.2))
q = np.linspace(-1.9, 1.9, 13); d2 = unit(UP * .80 - sk * .60); tie.append(pleated(K + nk * .0048 + np.outer(np.cos(q) * .0115, nk) + np.outer(np.sin(q) * .0215, d2), np.outer(np.cos(q), nk) + np.outer(np.sin(q) * .7, d2), .0092 - .0030 * abs(q / 1.9) ** 2, .0052, 1.2, .30, R4(.16, .26), ph=.6))      # the end that crosses over it
for sg, dy, tl, w_ in ((1, .004, .10, .0170), (-1, -.002, -.05, .0150)):                             # the band runs into the knot in pleats and fans out onto the sash
    C = [K + sk * sg * x + UP * (dy + tl * x) - nk * (.0045 + 8.5 * x * x) for x in (.004, .016, .028, .040, .053, .066)]; tie.append(pleated(C, nk, w_ * np.array([.55, .66, .82, .95, 1., .92]), [.0080, .0074, .0062, .0050, .0040, .0030], 2.4, .34, R4(.02, .20), ph=sg * .9))
tie_w = [np.zeros(sum(len(x['v']) for x in tie))]


def hang(x0, x1, L, w0, w1, lift, ph, turn, n=23):
    """tail falling from the knot over the skirt: gathered at the knot, turned once over its long axis, frayed at the end"""
    s = np.linspace(0, 1, n) ** 1.05; y = K[1] - .012 - L * s; C = []
    for si, yi in zip(s, y): a_ = AK + (x0 + (x1 - x0) * si) / .19; r = max(cyl(SURF, np.array([0, yi, -.004]), a_ + d_) for d_ in (-.12, 0, .12)); C.append([r, a_, yi])
    w = np.interp(s, [0, .06, .22, .55, 1], [w0 * .42, w0 * .62, w0, w0 * .5 + w1 * .5, w1]); th = turn * np.pi * smoothstep(.14, .50, s) + (1 - abs(turn)) * .5 * np.sin(s * 5.); C = np.array(C); C[:, 0] = np.maximum.accumulate(gaussian_filter1d(C[:, 0], 1.2, mode='nearest')) + lift + abs(np.sin(th)) * w * .46; r0 = np.hypot(K[0], K[2] + .004) + .003; C[:, 0] = np.where(s < .12, r0 + (C[:, 0] - r0) * s / .12, C[:, 0]); C[:, 0] = np.maximum(C[:, 0], r0 - .010)
    Q = np.stack([C[:, 0] * np.sin(C[:, 1]), C[:, 2], -.004 + C[:, 0] * np.cos(C[:, 1])], 1); nn = unit(np.stack([np.sin(C[:, 1]), 0 * s, np.cos(C[:, 1])], 1)); tt = unit(np.gradient(Q, axis=0)); nn = unit(nn - tt * (nn * tt).sum(1, keepdims=True)); sd = np.cross(tt, nn); sd, nn = sd * np.cos(th)[:, None] + nn * np.sin(th)[:, None], nn * np.cos(th)[:, None] - sd * np.sin(th)[:, None]
    cup = np.interp(s, [0, .1, .4, 1], [.010, .008, .005, .0035]) * np.cos(th); M = cloth_strip(Q, sd, nn, w, cup, .0022, ph, sr=(.26, 1)); wv = np.clip((s - .02) / .16, 0, 1); tie.append(M); tie_w.append(np.tile(np.repeat(wv, 7), 2))
    rg = np.random.default_rng(int(ph * 10) + 1); e = tt[-1]; V, Fr = [], []                          # loose threads
    for x in np.linspace(-.97, .97, 19): b_ = Q[-1] + sd[-1] * (x * w[-1] / 2) + nn[-1] * (cup[-1] * (1 - x * x) - .0009); l = rg.uniform(.005, .013); g = e * l + sd[-1] * rg.normal(0, .0022) + nn[-1] * rg.normal(0, .0015); k = len(V); V += [b_ - sd[-1] * .0011, b_ + sd[-1] * .0011, b_ + g]; Fr.append([k, k + 1, k + 2])
    V = np.array(V); n_ = np.repeat(nn[-1:], len(V), 0); uv = np.stack([tr[0] + (tr[2] - tr[0]) * (.97 + .0 * V[:, 0]), tr[1] + (tr[3] - tr[1]) * np.repeat(np.linspace(.08, .92, len(Fr)), 3)], 1); tie.append(orient(dict(v=V, n=n_, uv=uv, f=np.array(Fr)))); tie_w.append(np.full(len(V), wv[-1]))


hang(-.004, -.030, .335, .034, .052, .0075, .4, 1); hang(.012, .026, .262, .030, .044, .0035, 2., 0)
add('tie', merge(tie), 'tie', tie=np.concatenate(tie_w))
# ================================================================ wooden tag on a cord: bead, plate with the mountain mark, tassel
S0 = J('SeoloCharmSocket'); aT = np.arctan2(S0[0], S0[2] + .004); z = lambda y: max(cyl(SURF, np.array([0, y, -.004]), aT + d_) for d_ in (-.10, 0, .10)); pt = lambda y, o: np.array([(z(y) + o) * np.sin(aT), y, -.004 + (z(y) + o) * np.cos(aT)]); nT = np.array([np.sin(aT), 0, np.cos(aT)]); sT = np.cross(UP, nT); out = max(z(1.02), z(.985), z(.93), z(.90)); p = lambda y, o=0.: np.array([(out + .0085 + o) * np.sin(aT), y, -.004 + (out + .0085 + o) * np.cos(aT)]); top = sash_pt(aT, 1.075, .004)[0]
tg = [sweep(spline([sash_pt(aT, 1.112, .004)[0], top, p(1.040) * .5 + top * .5 + [0, -.0175 * 0, 0], p(1.022), p(1.004), p(.986)], 16), .0014, seg=5, rect=box('cord'), up=nT), bead(p(1.020), .0085, box('bead'), 14, 9)]
W, H_, D = .034, .054, .0062; c = p(.956); tb = box('tag'); sb = box('tagside'); e = .0012
fr = []
for sg in (1, -1):
    xs = np.array([-W / 2, -W / 2 + e, W / 2 - e, W / 2]); yy = np.array([-H_ / 2, -H_ / 2 + e, H_ / 2 - e, H_ / 2]); dz = np.array([[D / 2 - e * (i in (0, 3) or j in (0, 3)) for i in range(4)] for j in range(4)]); V = c + xs[None, :, None] * sT + yy[:, None, None] * UP + (dz * sg)[..., None] * nT; n_ = np.array([[unit(nT * sg + sT * (.8 * (i == 3) - .8 * (i == 0)) + UP * (.8 * (j == 3) - .8 * (j == 0))) for i in range(4)] for j in range(4)]); u = np.linspace(0, 1, 2); uu = (xs / W + .5) * sg + (sg < 0); vv = yy / H_ + .5; U = np.stack(np.broadcast_arrays((tb[0] + (tb[2] - tb[0]) * uu)[None], (tb[1] + (tb[3] - tb[1]) * vv)[:, None]), 2); fr.append(orient(dict(v=V.reshape(-1, 3), n=n_.reshape(-1, 3), uv=U.reshape(-1, 2), f=quads_to_tris(np.array([(j * 4 + i, j * 4 + i + 1, j * 4 + i + 5, j * 4 + i + 4) for j in range(3) for i in range(3)])))))
loop = np.array([[-W / 2, -H_ / 2], [W / 2, -H_ / 2], [W / 2, H_ / 2], [-W / 2, H_ / 2]])
for i in range(4):
    a_, b_ = loop[i], loop[(i + 1) % 4]; no = unit(np.array([(a_ + b_)[0] / W, (a_ + b_)[1] / H_])); V = np.array([c + sT * q_[0] + UP * q_[1] + nT * k for q_ in (a_, b_) for k in (-(D / 2 - e), D / 2 - e)]); fr.append(orient(dict(v=V, n=np.repeat((sT * no[0] + UP * no[1])[None], 4, 0), uv=np.array([[sb[0], sb[1]], [sb[2], sb[1]], [sb[0], sb[3]], [sb[2], sb[3]]]), f=np.array([[0, 1, 3], [0, 3, 2]]))))
tg += fr; y0 = .956 - H_ / 2; tg += [sweep(np.array([p(y0 + .004), p(y0 - .005)]), .0014, seg=6, rect=box('cord'), up=nT), bead(p(y0 - .007), .0052, box('cord'), 10, 6), sweep(np.array([p(y0 - .010), p(y0 - .016), p(y0 - .030), p(y0 - .052), p(y0 - .060)]), [.0036, .0050, .0062, .0074, .0070], seg=10, rect=box('tassel'), up=nT, cap=(False, True), along='y')]
add('charm', merge(tg), 'charm')
# ================================================================ ivory collar: lies under the robe edge, folds round the neck
NK3 = robe.NECK3; cb = box('collar')
def collar(sg, lay, wid=.034):
    c = spline(np.r_[NK3 * [sg, 1, 1]], 40); bk = spline([[-.006 * sg, 1.480, -.070], [.040 * sg, 1.477, -.056], [.060 * sg, 1.473, -.038], [.072 * sg, 1.468, -.020]], 14)[:-1]; C = np.r_[bk, c]; C = spline(C, 36); t_ = unit(np.gradient(C, axis=0)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; rows = []; xs = np.array([-.016, .002, .010, .020, .030, wid - .001, wid, wid - .0025]); off = np.array([.0, .0022, .0030, .0034, .0036, .0032, .0010, -.0012]); 
    for P_, tn in zip(C, t_):
        b_, nb = near(SKIN, P_); inn = np.cross(nb, tn) ; tow = np.array([0 - P_[0] * .3, 1.50 - P_[1], -.01 - P_[2]]) if P_[1] > 1.36 else np.array([-sg, .35, 0.]) ; inn = inn * np.sign(inn @ tow); r = []
        for x, o in zip(xs - np.array([.018, .004] + [0.] * 6) * smoothstep(1.455, 1.472, P_[1]), off):
            q_ = P_ + inn * x; bq, n_ = near(SKIN, q_); h = (q_ - bq) @ n_; k = smoothstep(1.40, 1.46, P_[1]); base = max(h, .0) * k + (0 if k > 0 else 0); r.append(bq + n_ * (max(base * .75, .0045 + lay) + o))
        rows.append(r)
    V = np.array(rows); V = np.stack([gaussian_filter1d(V[..., k], .8, axis=0, mode='nearest') for k in range(3)], 2); m_ = len(xs); vv = np.r_[1, .62, .50, .36, .20, .03, .0, .03]; U = np.stack(np.broadcast_arrays((cb[0] + (cb[2] - cb[0]) * s / .60)[:, None], (cb[3] + (cb[1] - cb[3]) * vv)[None]), 2); v = V.reshape(-1, 3); f = quads_to_tris(np.array([(i * m_ + j, i * m_ + j + 1, (i + 1) * m_ + j + 1, (i + 1) * m_ + j) for i in range(len(C) - 1) for j in range(m_ - 1)])); n_ = normals(v, f); ref = np.array([near(SKIN, q_)[1] for q_ in V[:, 3]]); fl = np.sign((n_.reshape(-1, m_, 3)[:, 3] * ref).sum()); f = f if fl > 0 else f[:, ::-1]; return dict(v=v, n=n_ * fl, uv=U.reshape(-1, 2), f=f)
_c = merge([collar(1, .0070), collar(-1, .0)]); _c['v'] = cinch(_c['v']); add('collar', _c, 'robe')
# ================================================================ quiver strap: from the upper quiver ring over his right shoulder, across the chest, round the left waist to the lower ring
RG = np.load(f'{WORK}/gear.npz')['rings']; S_, Wp = np.array([-.108, 1.452, -.008]), np.array([.152, 1.165, -.006]); cen = (S_ + Wp) / 2 + [-.004, -.004, 0]; e1 = unit((S_ - Wp) * [1, 1, 0]); e2 = np.array([0, 0, 1.]); pn = np.cross(e1, e2)
COAT = bvh(np.concatenate([rv, PARTS['sash']['v'], sv]), np.concatenate([RT, PARTS['sash']['f'] + len(rv), sf + len(rv) + len(PARTS['sash']['v'])])); ph = np.linspace(-.75, np.pi + .55, 120); rr = []
for a_ in ph:                                                                                            # radius of the clothed torso in the strap plane
    d_ = np.cos(a_) * e1 + np.sin(a_) * e2; b_ = 0
    for o_ in (-.014, 0, .014):
        h = COAT.ray_cast(Vector(cen + pn * o_ + d_ * .45), Vector(-d_), .45)
        if h[0] is not None: b_ = max(b_, .45 - h[3])
    rr.append(b_)
from scipy.spatial import ConvexHull
rr = np.array(rr); pts = np.stack([np.cos(ph) * rr, np.sin(ph) * rr], 1); hu = pts[ConvexHull(pts).vertices]; e_ = np.roll(hu, -1, 0) - hu; n_ = np.stack([e_[:, 1], -e_[:, 0]], 1); n_ /= np.linalg.norm(n_, axis=1, keepdims=True); c_ = (n_ * hu).sum(1); q_ = np.stack([np.cos(ph), np.sin(ph)], 1) @ n_.T; hr = np.where(q_ > 1e-6, c_ / np.maximum(q_, 1e-6), 9).min(1)
mix_ = gaussian_filter1d(np.maximum(gaussian_filter1d(rr, 1.5, mode='nearest') + .001, .55 * hr + .45 * rr), 1.2, mode='nearest'); mid = cen + np.outer(np.cos(ph) * mix_, e1) + np.outer(np.sin(ph) * mix_, e2)       # taut: bridges the hollows of the chest


def ring_end(i, to):
    """anchor points of a strap end: over the far bar of the ring and doubled back underneath"""
    c, sd_, nr_, ax_, (R_, tb, _) = RG[i]; u_ = to - c; sd_ = unit(sd_ * (u_ @ sd_) + ax_ * (u_ @ ax_)); ax_ = np.cross(nr_, sd_); bar = c + sd_ * R_; rho = tb + .0004; th = np.linspace(np.pi / 2, -np.pi / 2, 6); arc = [bar + rho * (np.sin(x) * nr_ - np.cos(x) * sd_) for x in th]; an_ = [np.sin(x) * nr_ - np.cos(x) * sd_ for x in th]; bk = [bar + sd_ * x - nr_ * (rho + .0006 * k) for k, x in enumerate((.010, .020, .030))]
    return bar, np.array((arc + bk)[::-1]), np.array((an_ + [-nr_] * 3)[::-1]), ax_, nr_, sd_, rho


bA, eA, nA, axA, nrA, sdA, rh = ring_end(1, mid[ph > -.42][0]); bB, eB, nB, axB, nrB, sdB, _ = ring_end(0, mid[ph < np.pi + .25][-1])
body_ = np.r_[[bA + nrA * rh, bA + nrA * (rh + .0004) + sdA * .018], mid[(ph > -.34) & (ph < np.pi + .20)][::4], [bB + nrB * (rh + .0004) + sdB * .020, bB + nrB * rh]]; body_ = spline(body_, 260); free = np.minimum(np.linalg.norm(body_ - bA, axis=1), np.linalg.norm(body_ - bB, axis=1))
for _ in range(4):                                                                                      # never inside the coat, smooth, ends fixed
    g_ = np.array([(lambda h: ((p_ - np.array(h[0])) @ np.array(h[1]) if (p_ - np.array(h[0])) @ (np.array(h[0]) - cen) >= -1e9 else 0, *np.array(h[1])))(COAT.find_nearest(Vector(p_))) for p_ in body_]); push_ = np.clip(.0016 - g_[:, 0], 0, .02) * (g_[:, 0] > -.03); push_ = np.maximum(push_, gaussian_filter1d(push_, 4)) * smoothstep(.004, .03, free); body_ = body_ + g_[:, 1:] * push_[:, None]; sm_ = gaussian_filter1d(body_, 3, axis=0, mode='nearest'); body_ = body_ + (sm_ - body_) * smoothstep(.004, .03, free)[:, None]
s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(body_, axis=0), axis=1))]; sn = np.array([near(COAT, q_)[1] for q_ in body_]); sn *= np.sign((sn * (body_ - cen)).sum(1, keepdims=True)); tn = unit(np.gradient(body_, axis=0)); sn = unit(gaussian_filter1d(sn, 9, axis=0, mode='nearest')); inpl = np.cross(np.broadcast_to(pn, tn.shape), tn); inpl *= np.sign((inpl * (body_ - cen)).sum(1, keepdims=True)); sn = unit(sn * .5 + unit(inpl) * .5)
for b_, nr_ in ((bA, nrA), (bB, nrB)): k_ = smoothstep(.085, .015, np.linalg.norm(body_ - b_, axis=1))[:, None]; sn = unit(sn * (1 - k_) + nr_ * k_)
sn = unit(sn - tn * (sn * tn).sum(1, keepdims=True)); ang = lambda y0: s_[np.argmin(abs(body_[:, 1] - y0) + 9 * (body_[:, 2] < .02))]
BK = [ang(1.372), ang(1.236)]; q_ = np.arange(0, s_[-1], .0135); q_ = q_[np.min([abs(q_ - b_) for b_ in BK], axis=0) > .036]; q_ = np.sort(np.r_[q_, s_[-1], np.concatenate([b_ + np.array([-.036, -.029, -.022, -.015, -.009, -.004, 0, .004, .009, .015, .022, .029, .036]) for b_ in BK])]); at = lambda X, x: np.stack([np.interp(x, s_, X[:, k]) for k in range(3)], -1)
over_ = sum(np.interp(abs(q_ - b_), [0, .005, .010, .018, .026], [.0066, .0060, .0040, .0008, 0]) for b_ in BK); C = at(body_, q_) + unit(at(sn, q_)) * over_[:, None]; N_ = unit(at(sn, q_)); t_ = unit(np.gradient(C, axis=0)); N_ = unit(N_ - t_ * (N_ * t_).sum(1, keepdims=True))
CC, NN = np.r_[eA[:-1], C, eB[::-1][1:]], np.r_[nA[:-1], N_, nB[::-1][1:]]; tt = unit(np.gradient(CC, axis=0)); si = np.cross(tt, NN)
for b_, ax_ in ((bA, axA), (bB, axB)): k_ = smoothstep(.055, .008, np.linalg.norm(CC - b_, axis=1))[:, None]; ax2 = np.where((si * ax_).sum(1, keepdims=True) < 0, -ax_, ax_); si = unit(si * (1 - k_) + ax2 * k_)
WS, L_ = .0330, np.r_[0, np.cumsum(np.linalg.norm(np.diff(CC, axis=0), axis=1))]; print('strap length', L_[-1].round(3)); endw = np.maximum(smoothstep(.17, .05, np.linalg.norm(CC - bA, axis=1)), smoothstep(.13, .04, np.linalg.norm(CC - bB, axis=1)))
st = strip(CC, si, NN, WS, .0034, gbox('strap'), nx=3, s=L_, tile=1 / .512, back=True); leather, met, l_w, m_w, m_g = [st], [], [np.repeat(endw, len(st['v']) // len(CC))], [], []; mb = gbox('metal')
def lea(d, w): leather.append(d); l_w.append(np.full(len(d['v']), w))
def metal(d, w, g): met.append(d); m_w.append(np.full(len(d['v']), w)); m_g.append(np.full(len(d['v']), g))
for b_, sd_, nr_, ax_ in ((bA, sdA, nrA, axA), (bB, sdB, nrB, axB)):                                     # strap ends: keeper and two rivets hold the doubled strap
    p_ = b_ + sd_ * .017
    for y_ in (-.0075, .0075): metal(bead(p_ + ax_ * y_ + nr_ * (rh + .0038), .0030, mb, 8, 4, axis=nr_, squash=.45), 1, -1)
def buckle(x):
    """double-bar buckle: rounded frame 50 x 62 mm, the strap runs under both ends and over the middle bar"""
    P_, n_ = at(body_, x), unit(at(sn, x)); t_ = unit(at(body_, x + .02) - at(body_, x - .02)); n_ = unit(n_ - t_ * (n_ @ t_)); s_v = np.cross(t_, n_); g = len(BUCK); BUCK.append((P_, t_, n_, s_v)); a = np.linspace(0, 2 * np.pi, 33)[:-1]; ex = 2 / 5.
    fr = P_ + n_ * .0080 + np.outer(np.sign(np.cos(a)) * abs(np.cos(a)) ** ex * .0278, t_) + np.outer(np.sign(np.sin(a)) * abs(np.sin(a)) ** ex * .0216, s_v) - np.outer((np.cos(a) * .0278) ** 2 * 2.4, n_); metal(rim(fr, n_, .0034, .0028, seg=7, rect=mb, power=2.4, rep=2), 0, g)
    metal(sweep([P_ + s_v * y_ + n_ * z_ for y_, z_ in ((-.0216, .0076), (-.0175, .0052), (-.010, .0042), (.010, .0042), (.0175, .0052), (.0216, .0076))], .0030, .0025, seg=8, rect=mb, up=n_, power=2.6), 0, g)
BUCK = []; [buckle(b_) for b_ in BK]
def flap(P0, d0, n0, s0, L, n=11, fall=.34):
    """loose strap end: starts between the bars and hangs over the robe"""
    E, d_ = [P0], unit(d0)
    for i in range(n - 1): E.append(E[-1] + d_ * L / (n - 1)); h = COAT.find_nearest(Vector(E[-1])); b_, m_ = np.array(h[0]), np.array(h[1]); m_ = m_ * np.sign(m_ @ n0); E[-1] = E[-1] + m_ * max(0, .0066 - (E[-1] - b_) @ m_); d_ = unit(d_ * (1 - fall) + np.array([.04, -1, 0]) * fall)
    E = gaussian_filter1d(np.array(E), 1., axis=0, mode='nearest'); te = unit(np.gradient(E, axis=0)); ne = np.array([near(COAT, x)[1] for x in E]); ne *= np.sign(ne @ n0)[:, None]; ne = np.r_[[n0, n0], ne[2:]]; ne = unit(gaussian_filter1d(ne, 1.6, axis=0, mode='nearest')); ne = unit(ne - te * (ne * te).sum(1, keepdims=True)); E, ne = np.r_[[E[0] - n0 * .0034 + te[0] * .002, E[0] - n0 * .0030 - te[0] * .0022, E[0] - n0 * .0012 - te[0] * .0036], E], np.r_[[-n0, unit(-te[0] - n0 * .5), unit(n0 * .6 - te[0])], ne]; sd_ = np.r_[np.repeat(np.cross(te, ne[3:])[:1], 3, 0), np.cross(te, ne[3:])]; w = np.r_[np.full(n, WS * .94), WS * .90, WS * .62, .004]; return strip(E, sd_, ne, w, .0028, gbox('strap'), s=np.r_[0, .003, .006, np.linspace(.01, L, n)], tile=1 / .512)      # begins as a fold over the middle bar
P_, t_, n_, s_v = BUCK[0]; dn = t_ * np.sign(-t_[1]); lea(flap(P_ + dn * .008 + n_ * .0104, dn * .8 - UP * .25 + n_ * .20, n_, s_v, .118), 0)
for P_, t_, n_, s_v in BUCK:                                                                             # keeper loop above each buckle
    for k_ in (.050,): c_ = at(body_, s_[np.argmin(np.linalg.norm(body_ - P_, axis=1))] - k_); nk_ = unit(at(sn, s_[np.argmin(np.linalg.norm(body_ - c_, axis=1))])); lea(strip(np.array([c_ + s_v * x for x in (-.0190, -.0178, 0, .0178, .0190)]) + nk_ * np.array([.0, .0050, .0058, .0050, .0])[:, None], np.repeat(t_[None], 5, 0), np.repeat(nk_[None], 5, 0), .012, .0016, gbox('keeper'), s=np.linspace(0, .16, 5), back=False), 0)
add('strap', merge(leather), 'robe', end=np.concatenate(l_w)); add('strap_metal', merge(met), 'robe', end=np.concatenate(m_w), grp=np.concatenate(m_g))
# ================================================================ forearm wraps: an offset copy of the skin from below the elbow to the knuckles, with a hole for the thumb
v3, q3 = B3['v3'], B3['q3']; E1_, W1 = J('lowerarm_l'), J('hand_l'); kn = np.mean([J(f'{k}_01_l') for k in ('index', 'middle', 'ring', 'pinky')], 0)
path = spline([E1_ + (W1 - E1_) * .475, E1_ + (W1 - E1_) * .75, E1_ + (W1 - E1_) * .95, W1 + (kn - W1) * .30, W1 + (kn - W1) * .56, W1 + (kn - W1) * .76], 27); TH = 24; q = np.linspace(0, 2 * np.pi, TH + 1); palm = unit(np.cross(J('index_01_l') - J('pinky_01_l'), kn - W1)); Tn, A, Bn = frames(path, palm); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
def lighter(v, f, n):
    """collapses edges down to about n triangles"""
    import bpy
    me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = n / len(f); md.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = np.array([p.co[:] for p in e.vertices]); F = np.array([p.vertices[:] for p in e.polygons]); bpy.data.objects.remove(ob); return V, F
v1_, q1_ = B3['v1'], B3['q1']; c_ = v1_[q1_].mean(1); ax_ = unit(W1 - E1_); t_ = (c_ - E1_) @ ax_ / np.linalg.norm(W1 - E1_); fa = quads_to_tris(q1_[(c_[:, 0] > .33) & (t_ > .38) & (t_ < 1.5)]); us = np.unique(fa); mp = np.full(len(v1_), -1); mp[us] = np.arange(len(us)); wn = B3['names'].tolist(); th_ = B3['W'][us][:, [wn.index(f'thumb_0{k}_l') for k in (1, 2, 3)]].sum(1); src_ = v1_[us]
pv, pf = lighter(src_, mp[fa], 1250); pn_ = normals(pv, pf); pn_ *= np.sign((pn_ * normals(src_, mp[fa])[cKDTree(src_).query(pv)[1]]).sum()); wth = th_[cKDTree(src_).query(pv)[1]]
def along(p):
    """position along the wrap in rings (0..26, linear beyond the ends) and angle round it"""
    d = np.linalg.norm(p[:, None] - path[None], axis=2).argmin(1); st_ = s[1:] - s[:-1]; e = ((p - path[d]) * Tn[d]).sum(1); x = d + e / st_[np.clip(d, 0, 25)]; f_ = lambda X: np.stack([np.interp(x, np.arange(27), X[:, k]) for k in range(3)], 1); r_ = p - f_(path); return x, np.arctan2((r_ * f_(Bn)).sum(1), (r_ * f_(A)).sum(1)) % (2 * np.pi)
def clip(v, f, at, h):
    """keeps the part of a mesh where h > 0; at: (n, k) attributes interpolated along"""
    v, at, f = list(v), list(at), np.asarray(f); cut = {}; out = []
    def mid_(a, b):
        k = (min(a, b), max(a, b))
        if k not in cut: t = h[a] / (h[a] - h[b]); cut[k] = len(v); v.append(v[a] * (1 - t) + v[b] * t); at.append(at[a] * (1 - t) + at[b] * t)
        return cut[k]
    for tri in f:
        c_ = [];
        for a, b in zip(tri, np.roll(tri, -1)):
            if h[a] > 0: c_.append(a)
            if (h[a] > 0) != (h[b] > 0): c_.append(mid_(a, b))
        out += [(c_[0], c_[i], c_[i + 1]) for i in range(1, len(c_) - 1)]
    out = np.array(out, int); v, at = np.array(v), np.array(at); a = np.linalg.norm(np.cross(v[out[:, 1]] - v[out[:, 0]], v[out[:, 2]] - v[out[:, 0]]), axis=1); out = out[a > 1e-10]; u = np.unique(out); r_ = np.full(len(v), -1); r_[u] = np.arange(len(u)); return v[u], r_[out], at[u]
J2, J3 = J('thumb_02_l'), J('thumb_03_l'); dt_ = unit(J3 - J2); at_ = np.c_[pn_, wth]
for field in (lambda p, a: along(p)[0] - .0, lambda p, a: 26. - along(p)[0] + .35 * np.sin(along(p)[1] * 2 + 1), lambda p, a: np.maximum(-((p - J2) @ dt_) - .002, (.30 - a[:, 3]) * .05)): pv, pf, at_ = clip(pv, pf, at_, field(pv, at_))
from collections import Counter
def largest(v, f, at):
    par = np.arange(len(v))
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for t_ in f: a = find(t_[0]); par[find(t_[1])] = a; par[find(t_[2])] = a
    c_ = np.array([find(i) for i in range(len(v))]); m_ = c_ == Counter(c_[f[:, 0]].tolist()).most_common(1)[0][0]; r_ = np.full(len(v), -1); r_[m_] = np.arange(m_.sum()); return v[m_], r_[f[m_[f[:, 0]]]], at[m_]
pv, pf, at_ = largest(pv, pf, at_); nn = unit(at_[:, :3]); ed = Counter(tuple(sorted(e)) for t_ in pf for e in zip(t_, np.roll(t_, -1))); bd_ = [(a, b) for t_ in pf for a, b in zip(t_, np.roll(t_, -1)) if ed[tuple(sorted((a, b)))] == 1]; nx_ = dict(bd_); pr_ = {b: a for a, b in bd_}; border = np.array(sorted(nx_)); assert set(nx_) == set(pr_), 'open border'
for _ in range(6): nv = np.array([(pv[pr_[i]] + pv[nx_[i]]) / 2 for i in border]); dl = nv - pv[border]; pv[border] += .5 * (dl - nn[border] * (dl * nn[border]).sum(1, keepdims=True))                        # even borders
tb_ = unit(np.array([pv[nx_[i]] - pv[pr_[i]] for i in border])); bo = np.cross(tb_, nn[border]); x_, a_ = along(pv); ph_ = np.interp(x_, np.arange(27), s) / .0235; step = lambda x, a: .0011 * (1 - ((np.interp(x, np.arange(27), s) / .0235 + a / 6.283) % 1)); VV, NN_, XA = [pv + nn * (.0026 + step(x_, a_))[:, None]], [nn], [np.c_[x_, a_]]; FF = [pf]; k_ = len(pv); ring_ = border; h0 = .0026 + step(x_, a_)[border]; pos_ = {i: j for j, i in enumerate(border)}
for o_, h_, no_ in ((.0011, 1.12, .75), (.0018, -.12, -.7)):                             # rolled edge, 2 mm, closing on the skin
    VV.append(pv[border] + bo * o_ + nn[border] * (h0 * h_)[:, None]); NN_.append(unit(bo * (1 - abs(no_) * .5) + nn[border] * no_)); XA.append(np.c_[x_[border], a_[border]]); new_ = np.arange(len(border)) + k_; FF.append(np.array([t_ for i in border for t_ in ((ring_[pos_[i]], new_[pos_[nx_[i]]], ring_[pos_[nx_[i]]]), (ring_[pos_[i]], new_[pos_[i]], new_[pos_[nx_[i]]]))])); ring_ = new_; k_ += len(border)
V, N, XA, F = np.concatenate(VV), np.concatenate(NN_), np.concatenate(XA), np.concatenate(FF)
# cut open along the seam line (angle 0) for the texture
halves = []; hs = np.sin(XA[:, 1]); near0 = np.cos(XA[:, 1]) > 0; cr = (near0[F].all(1)) & (hs[F] > 0).any(1) & (hs[F] <= 0).any(1); AT = np.c_[N, XA[:, 0], np.where(near0 & (hs <= 0), XA[:, 1] - 2 * np.pi, XA[:, 1])]
halves.append((V, F[~cr], np.c_[N, XA])); 
for sg in (1, -1): v_, f_, t_ = clip(V, F[cr], AT, hs * sg); t_[:, 4] = np.clip(t_[:, 4], 0, 1) if sg > 0 else 2 * np.pi + np.clip(t_[:, 4], -1, 0); halves.append((v_, f_, t_))
b = box('wraps'); L_u = 700 / 2400; parts_ = []
for v_, f_, t_ in halves: ln_ = np.interp(t_[:, 3], np.arange(27), s); parts_.append(orient(dict(v=v_, n=unit(t_[:, :3]), uv=np.stack([b[0] + (b[2] - b[0]) * np.clip(ln_ / L_u, 0, 1), b[3] + (b[1] - b[3]) * t_[:, 4] / 6.2832], 1), f=f_)))
wr = merge(parts_); print('wrap', len(wr['f']), 'tris, border', len(border))
# radius table of the finished wrap for the thong on top
WT = bvh(V, F); Rw = np.zeros((27, TH))
for i in range(27):
    for j in range(TH): d_ = np.cos(q[j]) * A[i] + np.sin(q[j]) * Bn[i]; h = WT.ray_cast(Vector(path[i] + d_ * .09), Vector(-d_), .09); Rw[i, j] = .09 - h[3] if h[0] is not None else np.nan
md_ = np.array([np.median(x[~np.isnan(x)]) if (~np.isnan(x)).sum() > 6 else np.nan for x in Rw]); g_ = ~np.isnan(md_); md_ = np.interp(np.arange(27), np.arange(27)[g_], md_[g_]); Rw = np.where(np.isnan(Rw), md_[:, None], Rw); Rs = np.maximum(gaussian_filter(Rw, (.6, .5), mode=('nearest', 'wrap')), Rw - .0004) - .0028
wp = lambda i, a_, o_: (lambda ii, r: np.stack([np.interp(ii, np.arange(27), path[:, k]) for k in range(3)], 1) + (np.cos(a_) * (r + o_))[:, None] * np.stack([np.interp(ii, np.arange(27), A[:, k]) for k in range(3)], 1) + (np.sin(a_) * (r + o_))[:, None] * np.stack([np.interp(ii, np.arange(27), Bn[:, k]) for k in range(3)], 1))(np.asarray(i, float), map_coordinates(np.c_[Rs, Rs[:, :1]], [np.asarray(i, float), (np.asarray(a_) / (2 * np.pi) % 1) * TH], order=1, mode='nearest'))
lac = []       # crossed thong over the forearm part
def thong(x, a_, o_=.0024): c_ = wp(x, a_, o_); te = unit(np.gradient(c_, axis=0)); no_ = unit(wp(x, a_, .012) - wp(x, a_, .002)); no_ = unit(no_ - te * (no_ * te).sum(1, keepdims=True)); lac.append(strip(c_, np.cross(te, no_), no_, .0056, .0019, box('thong'), nx=2, tile=2.6, back=False, thin=True))
for sg, p0 in ((1, .3), (-1, 1.2)): x = np.linspace(1.6, 17.5, 60); thong(x, p0 + sg * x / 17 * 2 * np.pi * 3.1, .0024 + .0008 * (sg > 0))
for x0 in (1.6, 17.6): a_ = np.linspace(np.pi, 3 * np.pi, 25); thong(x0 + .3 * np.sin(a_ * 2), a_, .0036)
wr = merge([wr] + lac); mirror = lambda d: {**d, 'v': d['v'] * [-1, 1, 1], 'n': d['n'] * [-1, 1, 1], 'f': d['f'][:, ::-1]}
add('wrap_l', wr, 'arm_l'); add('wrap_r', mirror(wr), 'arm_r')
# ================================================================ thumb ring (his right thumb)
M = T['thumb_02_r']; ax = unit(M[:3, 1]); c = M[:3, 3] + ax * .0105; arm_r = v3[:, 0] < -.3; TR = bvh(v3, quads_to_tris(q3[arm_r[q3].all(1)])); u1 = unit(M[:3, 0]); u2 = np.cross(ax, u1); a_ = np.linspace(0, 2 * np.pi, 25); r = []
for x in a_[:-1]: h = TR.ray_cast(Vector(c), Vector(np.cos(x) * u1 + np.sin(x) * u2), .03); r.append(h[3] if h[0] is not None else .0105)
r = gaussian_filter1d(np.minimum(r, .0135), 1.5, mode='wrap'); r = np.r_[r, r[:1]]; prof = np.array([[-.0046, -.0004], [-.0048, .0012], [-.0036, .0024], [0, .0029], [.0036, .0024], [.0048, .0012], [.0046, -.0004]]); V = np.array([[c + ax * p_[0] + (np.cos(x) * u1 + np.sin(x) * u2) * (ri + p_[1]) for p_ in prof] for x, ri in zip(a_, r)]); b = box('ring'); U = np.stack(np.broadcast_arrays((b[0] + (b[2] - b[0]) * np.linspace(0, 1, 25))[:, None], (b[1] + (b[3] - b[1]) * np.linspace(0, 1, 7))[None]), 2); f = quads_to_tris(np.array([(i * 7 + j, i * 7 + j + 1, (i + 1) * 7 + j + 1, (i + 1) * 7 + j) for i in range(24) for j in range(6)])); n_ = normals(V.reshape(-1, 3), f); n_ *= np.sign((n_ * (V.reshape(-1, 3) - c)).sum()); add('ring', orient(dict(v=V.reshape(-1, 3), n=n_, uv=U.reshape(-1, 2), f=f)), 'thumb')
# ================================================================ boots
SP = spline([[.166, .338, -.012], [.173, .24, -.015], [.177, .16, -.013], [.180, .100, -.002], [.181, .066, .030], [.180, .050, .075], [.179, .042, .120], [.178, .036, .160], [.178, .030, .190]], 44); zt = np.array([-.024, -.016, 0, .03, .07, .11, .14, .165, .185, .200]); xm = np.array([.176, .160, .150, .1475, .147, .1445, .1465, .1495, .156, .168]); xl = np.array([.186, .204, .215, .219, .222, .223, .2215, .2165, .2085, .195]); zh = np.array([-.024, 0, .03, .06, .09, .12, .15, .175, .200]); hh = np.array([.055, .100, .102, .088, .074, .063, .054, .047, .037])
def solid(p):
    x, y, z_ = p[..., 0], p[..., 1], p[..., 2]; cx, cz = np.interp(y, [.07, .1, .16, .24, .338], [.181, .180, .177, .173, .166]), np.interp(y, [.05, .1, .16, .24, .338], [.012, .000, -.013, -.015, -.012]); rx = np.interp(y, [.05, .1, .16, .24, .30, .338], [.034, .0365, .0415, .0490, .0565, .0590]); rz = np.interp(y, [.05, .1, .16, .24, .30, .338], [.034, .0395, .0435, .0500, .0570, .0595]); sh = (((x - cx) / rx) ** 2 + ((z_ - cz) / rz) ** 2 < 1) & (y > .05)
    a_, b_ = np.interp(z_, zt, xm), np.interp(z_, zt, xl); xc, w = (a_ + b_) / 2, (b_ - a_) / 2; h = np.interp(z_, zh, hh); up = np.clip((y - .024) / (h - .024 + 1e-9), 0, 9); ft = (abs((x - xc) / w) ** 2.5 + up ** 2.2 < 1) & (y > .012) & (z_ > -.024) & (z_ < .200); return sh | ft
from trimtex import LACE, lace_angle, band_toe, band_foot
NT = 26; si_ = np.unique(np.r_[0, 1.2, np.linspace(3, 11, 5), np.linspace(12, 24, 14), np.linspace(25.5, 43, 12)]); NB = len(si_); C = np.stack([np.interp(si_, np.arange(44), SP[:, k]) for k in range(3)], 1); X_ = np.array([1., 0, 0]); Fd = lambda i: (lambda t: (lambda f: f * np.sign(f @ np.array([0, 1., 1.]))[:, None])(unit(np.cross(X_, t))))(np.stack([np.interp(i, np.arange(44), np.gradient(SP, axis=0)[:, k]) for k in range(3)], 1)); F_ = Fd(si_); q = np.linspace(0, 2 * np.pi, NT + 1); rad = np.linspace(.0, .125, 420); Rb = np.zeros((44, NT)); C44, F44 = SP, Fd(np.arange(44.))
for i in range(44):
    for j in range(NT): d_ = np.cos(q[j]) * F44[i] + np.sin(q[j]) * X_; ins = solid(C44[i] + rad[:, None] * d_); Rb[i, j] = rad[np.argmin(ins)] if not ins.all() and ins[0] else .02
Rb = gaussian_filter(Rb, (1.3, .9), mode=('nearest', 'wrap')); print('boot radii', Rb.min(1).round(3)[::6], Rb.max(1).round(3)[::6]); Rb = np.c_[Rb, Rb[:, :1]]
def fold(i, a_):
    """compression folds round the ankle: deepest at the front of the bend, a softer set at the back"""
    i, a_ = np.asarray(i, float), np.asarray(a_, float); w = np.sin(i * 1.55 + .9 * np.sin(a_ + .6) + .6 * np.sin(2 * a_)); return .0042 * np.sign(w) * abs(w) ** 1.4 * np.exp(-((i - 17.2) / 4.2) ** 2) * (.45 + .55 * np.cos(a_) ** 2) + .0014 * np.sin(i * .9 + 2 * np.sin(a_ * 2 + .5)) * np.exp(-((i - 7) / 4.) ** 2)
def bp(i, a_, o_, dy=0.):
    """point on the boot upper: i along the leg and foot (0 rim .. 43 toe), a_ round it (0 = front / top)"""
    i, a_ = np.broadcast_arrays(np.asarray(i, float), np.asarray(a_, float)); r = map_coordinates(Rb, [i, (a_ / (2 * np.pi) % 1) * NT], order=1, mode='nearest') + fold(i, a_); c = np.stack([np.interp(i, np.arange(44), SP[:, k]) for k in range(3)], -1); return c + (np.cos(a_) * (r + o_))[..., None] * np.stack([np.interp(i, np.arange(44), F44[:, k]) for k in range(3)], -1) + (np.sin(a_) * (r + o_))[..., None] * X_
def resample(p, n): s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, s_[-1], n), s_, p[:, k]) for k in range(p.shape[1])], 1)
# outline of the original contact plane, and the line 4.5 mm inside it where the upper is sewn on
zo = np.r_[np.linspace(-.026, .206, 21)]; med = np.interp(zo, [-.026, -.018, -.004, .018, .038, .108, .150, .179, .194, .206], [.178, .162, .149, .143, .1375, .1380, .1435, .1510, .1590, .1770]); lat = np.interp(zo, [-.026, -.018, -.004, .014, .038, .105, .148, .180, .199, .206], [.186, .202, .213, .2215, .230, .2295, .2225, .2130, .2020, .1880]); ol = np.r_[np.c_[med, zo], np.c_[lat, zo][::-1]]; ol = np.r_[ol, ol[:1]]; s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ol, axis=0), axis=1))]; k_ = 48; ol = np.stack([np.interp(np.linspace(0, s_[-1], k_ + 1), s_, ol[:, c_]) for c_ in range(2)], 1); ol = np.stack([gaussian_filter1d(ol[:-1, c_], .8, mode='wrap') for c_ in range(2)], 1); ol = np.r_[ol, ol[:1]]; cn = ol[:-1].mean(0); on_ = unit(np.stack([np.gradient(ol[:, 1]), -np.gradient(ol[:, 0])], 1)); on_ *= np.sign(((ol - cn) * on_).sum()); inn = resample(ol - on_ * .0045, 400); front_z = lambda x: np.array([inn[abs(inn[:, 0] - np.clip(p_, inn[:, 0].min() + .004, inn[:, 0].max() - .004)) < .0015, 1].max() for p_ in x])
sole_top = lambda z_: .0160 + .004 * smoothstep(.15, .206, z_)                                                    # height of the welt
slouch = lambda V: V + np.array([0, 1., 0]) * (.0045 * np.sin(q + .8) + .0032 * np.sin(2 * q + 2.1) + .0020 * np.sin(3 * q))[:, None]     # the rim has sunk unevenly
rows = [bp(np.full(NT + 1, 1.8), q, -.0055), slouch(bp(np.full(NT + 1, .1), q, -.0040)), slouch(bp(np.full(NT + 1, -.0), q, -.0005) + [0, .0016, 0]), slouch(bp(np.full(NT + 1, .25), q, .0016))] + [bp(np.full(NT + 1, i), q, .0004 * (i < 2)) for i in si_[1:]]; ro = np.r_[1.8, .1, 0, .25, si_[1:]]; V = np.array(rows); e_ = V[-1]; zt_ = front_z(e_[:, 0]); V = np.concatenate([V] + [np.stack([e_[:, 0], .0160 + (e_[:, 1] - .0160) * np.sqrt(1 - t ** 2.4), e_[:, 2] + (zt_ - e_[:, 2]) * t], 1)[None] for t in (.55, .86, 1.)]); ro = np.r_[ro, 43.4, 43.8, 44.]      # rounded toe, down to the welt
foot = ro > 15; low = (V[..., 1] < sole_top(V[..., 2]) + .0005) & foot[:, None]; nr_ = cKDTree(inn).query(V[..., [0, 2]])[1]; V[..., [0, 2]] = np.where(low[..., None], inn[nr_], V[..., [0, 2]]); V[..., 1] = np.where(low, sole_top(V[..., 2]) - .0030, V[..., 1])                                     # ends inside the welt, nothing hangs over the sole
for _ in range(4):                                                                                              # even skin over the toe
    m_ = V.copy(); m_[1:-1] = (V[:-2] + V[2:]) / 4 + (np.roll(V[:, :-1], 1, 1)[:, np.r_[0:NT, 0]] + np.roll(V[:, :-1], -1, 1)[:, np.r_[0:NT, 0]])[1:-1] / 4; g_ = (smoothstep(36, 41, ro)[:, None] * ~low * .6)[..., None]; g_[-1] = 0; V = V * (1 - g_) + m_ * g_
b = box('boot'); U = np.stack(np.broadcast_arrays((b[0] + (b[2] - b[0]) * (.004 + .992 * ro / 44.))[:, None], (b[3] + (b[1] - b[3]) * q / 6.2832)[None]), 2); m = NT + 1; f = quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(len(V) - 1) for j in range(NT)])); vv = V.reshape(-1, 3); f = f[np.linalg.norm(np.cross(vv[f[:, 1]] - vv[f[:, 0]], vv[f[:, 2]] - vv[f[:, 0]]), axis=1) > 1e-10]
key = np.unique(np.round(vv, 6), axis=0, return_inverse=True)[1].ravel(); nn = normals(vv, f); ac = np.zeros((key.max() + 1, 3)); np.add.at(ac, key, nn); nn = unit(ac[key]); Cc = np.stack([np.interp(np.clip(ro, 0, 43), np.arange(44), SP[:, k]) for k in range(3)], 1); o_ = vv - np.repeat(Cc, m, 0); outw = np.median((nn * o_).sum(1)[4 * m:-2 * m]); nn = nn if outw > 0 else -nn; f = f if outw > 0 else f[:, ::-1]; f = f[~low.reshape(-1)[f].all(1)]                       # what lies in the sole is dropped
boot = [dict(v=vv, n=nn, uv=U.reshape(-1, 2), f=f)]
# sole: outline of the original contact plane (y .002), stitched welt
b = box('sole')
pr = [(-.012, .0170, .02), (-.0015, .0160, .22), (.0, .0138, .34), (-.0004, .0040, .86), (-.004, .0020, 1.)]; V = np.array([np.c_[ol[:, 0] + on_[:, 0] * p_[0], np.full(k_ + 1, p_[1]), ol[:, 1] + on_[:, 1] * p_[0]] for p_ in pr]); V[..., 1] += np.where(np.arange(5)[:, None] < 3, .004 * smoothstep(.15, .206, V[..., 2]), 0); U = np.stack(np.broadcast_arrays((b[0] + (b[2] - b[0]) * np.linspace(0, 1, k_ + 1))[None], (b[3] + (b[1] - b[3]) * np.array([p_[2] for p_ in pr]))[:, None]), 2); vv = V.reshape(-1, 3); m = k_ + 1; f = quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(4) for j in range(k_)])); N = grid_normals(V, True); N *= np.sign((N[2] * np.c_[on_[:, 0], 0 * on_[:, 0], on_[:, 1]]).sum()); boot.append(orient(dict(v=vv, n=N.reshape(-1, 3), uv=U.reshape(-1, 2), f=f)))
b = box('tread'); n2 = k_ // 2; L1, L2 = V[-1][:n2 + 1], V[-1][n2:][::-1]; VV = np.concatenate([L1, L2]); uvb = np.c_[b[0] + (b[2] - b[0]) * (VV[:, 0] - .13) / .105, b[1] + (b[3] - b[1]) * (VV[:, 2] + .03) / .24]; f = quads_to_tris(np.array([(i, i + 1, n2 + 1 + i + 1, n2 + 1 + i) for i in range(n2)])); boot.append(orient(dict(v=VV, n=np.repeat([[0, -1., 0]], len(VV), 0), uv=uvb, f=f)))
# rolled seam where the upper meets the welt
sm = resample(np.c_[inn[:, 0], sole_top(inn[:, 1]) + .0008, inn[:, 1]], 47)[:-1]; boot.append(rim(sm, UP, .0021, .0019, seg=4, rect=box('thong'), rep=3))
# crossed tan lacing, pressed a millimetre into the leather
def lace(x, a_, lift=.0, w=.0076, taper=None):
    c_ = bp(x, a_, .0003 + lift); no_ = unit(bp(x, a_, .02) - bp(x, a_, .0)); te = unit(np.gradient(c_, axis=0)); no_ = unit(no_ - te * (no_ * te).sum(1, keepdims=True)); boot.append(strip(c_, np.cross(te, no_), no_, w if taper is None else w * taper, .0021, box('lace'), nx=2, tile=2.2, back=False, thin=True))
for sg in (1, -1): x = np.linspace(*LACE[:2], 45); lace(x, lace_angle(x, sg), .0012 * (.5 + .5 * np.cos(lace_angle(x, sg) * 1.)) * (sg > 0))
for x0 in (1.5, 3.1, 14.4): a_ = np.linspace(np.pi, 3 * np.pi, 22); lace(x0 + .30 * np.sin(a_ * 2 + x0) * np.cos(a_ / 2) ** 2, a_, .0014)
a_ = np.linspace(-2.35, 2.35, 18); lace(*band_toe(a_)[::-1])                                                                 # strap over the toes, welt to welt
for sg in (1, -1): a_ = np.linspace(-np.pi, 2.40, 20); lace(*band_foot(a_, sg)[::-1], .0010 * (sg > 0))                          # two straps crossing over the instep
KN = bp([LACE[1]], 0., .0030)[0]; k1 = unit(bp([LACE[1]], 0., .02) - bp([LACE[1]], 0., 0.))[0]; k2 = X_; k3 = np.cross(k1, k2)   # knot on the instep with two ends
qq = np.linspace(0, 2 * np.pi, 9)
for ax_, r1, r2_ in ((k2, .0046, .0052), (unit(k3 + k2 * .5), .0050, .0040)): u_ = np.cross(ax_, k1); boot.append(sweep(KN + np.outer(np.cos(qq) * .0032, k1) + np.outer(np.sin(qq) * r2_, u_), .0042, .0019, seg=6, up=np.outer(np.cos(qq), k1) + np.outer(np.sin(qq), u_), rect=box('lace')))
for sg, L_ in ((1, 1.0), (-1, .78)): t_ = np.linspace(0, 1, 9); lace(LACE[1] + .3 + 5.2 * L_ * t_, sg * (.10 + .95 * L_ * t_ ** .8), .0022 + .0010 * np.sin(np.pi * t_), w=.0070, taper=np.interp(t_, [0, .1, .75, 1], [.8, 1, .85, .25]))
bt = merge(boot); add('boot_l', bt, 'leg_l'); add('boot_r', mirror(bt), 'leg_r')
np.savez(f'{WORK}/trims.npz', **{f'{k}|{q_}': x for k, d_ in PARTS.items() for q_, x in d_.items()}); print('trim tris', sum(len(d_['f']) for d_ in PARTS.values()))
if __name__ == '__main__':
    m = dict(color=f'{WORK}/trim_color.png', normal=f'{WORK}/trim_normal.png', orm=f'{WORK}/trim_orm.png', ao=True, double=True); g_ = dict(color=f'{WORK}/gear_color.png', normal=f'{WORK}/gear_normal.png', orm=f'{WORK}/gear_orm.png', metal=1.)
    quick(f'{WORK}/v_trims.glb', [(k, {q_: d_[q_] for q_ in ('v', 'n', 'uv', 'f')}, g_ if k.startswith('strap') else m) for k, d_ in PARTS.items()] + [('robe', dict(v=rv, f=rf), dict(base=(.05, .065, .05, 1), rough=.9, double=True)), ('skirt', dict(v=sv, f=sf), dict(base=(.05, .065, .05, 1), rough=.9, double=True)), ('tr', dict(v=tv, f=tf), dict(base=(.04, .036, .032, 1), rough=.9, double=True)), ('b', dict(v=bv, f=bf), (.55, .38, .28))])

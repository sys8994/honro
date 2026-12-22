"""Structured costume parts: sash, cords, tie, tag, collar, strap, forearm wraps, boots, thumb ring. Output work/trims.npz (dicts; `tag` says how a part is weighted)."""
from parts import *
from clothlib import body, load_sim, shape, bvh, spline, smooth
from trimtex import box, sash_relief
from geartex import box as gbox
from mathutils import Vector
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
T = skeleton()[2]; J = lambda n: T[n][:3, 3]
bv, bf, BODY = body(); BODY = shape(BODY, 'body'); B3 = np.load(f'{WORK}/body.npz'); PARTS = {}
rv, rf = load_sim('robe'); sv, sf = load_sim('skirt'); tv, tf = load_sim('trousers')
import robe
_G = robe.garment()[0]; _k = (abs(_G.R[:, 0]) < robe.SW + .002)[rf].all(1); RT = rf[_k]; _k = ((abs(BODY[:, 0]) < .21) & (BODY[:, 1] > .7) & (BODY[:, 1] < 1.42))[bf].all(1); BT_ = bf[_k]      # torso only: no sleeves, no hands
SURF = bvh(np.concatenate([rv, sv, tv]), np.concatenate([RT, sf + len(rv), tf + len(rv) + len(sv)])); ROBE = bvh(rv, rf); SKIN = bvh(BODY, bf); TSKIN = bvh(BODY, BT_)
def add(name, d, tag, **k): d = dict(d); d['tag'] = tag; d.update(k); PARTS[name] = d; print(f'{name:14s} {len(d["f"]):5d}', d['v'].min(0).round(3), d['v'].max(0).round(3))
def near(tree, p): h = tree.find_nearest(Vector(p)); return np.array(h[0]), np.array(h[1])
def cyl(tree, c, a, far=.5):
    """outermost radius seen from the axis point c in the horizontal direction a (0 = front)"""
    d = np.array([np.sin(a), 0, np.cos(a)]); h = tree.ray_cast(Vector(c + d * far), Vector(-d), far); return far - h[3] if h[0] is not None else 0.

# ================================================================ sash
NA, NR_ = 72, 15; Y0s, Y1s = 1.042, 1.188; ax_c = np.array([0, 0, -.004]); an = np.linspace(-np.pi, np.pi, NA + 1); ys = np.linspace(Y0s, Y1s, NR_)
R = np.array([[max(cyl(SURF, ax_c + [0, y, 0], a), cyl(TSKIN, ax_c + [0, y, 0], a)) for a in an[:-1]] for y in np.linspace(Y0s, Y1s, 9)]); R = np.array([np.percentile(np.stack([np.roll(r, k) for k in range(-3, 4)]), 72, axis=0) for r in R]); R = gaussian_filter(R, (1.2, 1.6), mode=('nearest', 'wrap')); R = np.array([np.interp(ys, np.linspace(Y0s, Y1s, 9), R[:, j]) for j in range(NA)]).T; R = np.c_[R, R[:, :1]]
_, _, _, rel, _, _ = sash_relief(); rel = gaussian_filter(rel, 3, mode=('nearest', 'wrap')); t = np.linspace(0, 1, NR_); d = map_coordinates(rel, [np.repeat((1 - t)[:, None], NA + 1, 1) * (rel.shape[0] - 1), np.repeat((an / (2 * np.pi) + .5)[None], NR_, 0) * (rel.shape[1] - 1)], order=1)
RS = R + .0035 + d * 1.0 - .0028 * np.sin(np.pi * t)[:, None]; RS[0] -= .003; RS[-1] -= .009; RS[-2] -= .003; P = np.stack([RS * np.sin(an), np.repeat(ys[:, None], NA + 1, 1), ax_c[2] + RS * np.cos(an)], 2); P[..., 1] += (.006 * np.sin(an) + .004 * np.sin(2 * an + 1))[None]
P = np.concatenate([P[:1] * [.93, 1, .93] + [0, .004, 0], P, P[-1:] * [.93, 1, .93] - [0, .004, 0]]); b = box('sash'); tt = np.r_[0, t, 1]; U = np.stack(np.broadcast_arrays(b[0] + (b[2] - b[0]) * np.linspace(0, 1, NA + 1)[None], (b[1] + (b[3] - b[1]) * tt)[:, None]), 2); N = grid_normals(P, True); N *= np.sign((N * (P - [0, 0, 0]) * [1, 0, 1]).sum(2, keepdims=True)); m = NA + 1
add('sash', orient(dict(v=P.reshape(-1, 3), n=N.reshape(-1, 3), uv=U.reshape(-1, 2), f=quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(NR_ + 1) for j in range(NA)])))), 'sash')
def sash_pt(a, y, off=0.):
    j = (a / (2 * np.pi) + .5) % 1 * NA; i = np.clip((y - Y0s) / (Y1s - Y0s), 0, 1) * (NR_ - 1); r = map_coordinates(RS, [np.atleast_1d(i), np.atleast_1d(j)], order=1, mode='nearest') + off; a = np.atleast_1d(a); return np.stack([r * np.sin(a), np.atleast_1d(y) + .006 * np.sin(a) + .004 * np.sin(2 * a + 1), ax_c[2] + r * np.cos(a)], 1)
# two twisted cords wound round the sash
AK = np.arctan2(-.112, .118); a = np.linspace(-np.pi, np.pi, 65); cords = []
for y0, ph in ((1.098, 0.), (1.131, 2.2)): y = y0 + .0045 * np.sin(2 * a + ph) + .003 * np.sin(3 * a + 1.3 * ph) + (1.112 - y0) * np.exp(-((a - AK) / .30) ** 2); cords.append(sweep(sash_pt(a, y, .0024), .0032, seg=5, rect=box('cord'), tile=3., up=UP))
add('cords', merge(cords), 'sash')
# ================================================================ red tie: knot at his right front, two hanging tails
K = sash_pt(AK, 1.112, .012)[0]; nk = unit(np.array([K[0], 0, K[2] * 1.15])); sk = np.cross(UP, nk); tr = box('tie'); tie = []
def cloth_strip(C, side, nrm, w, wave=.0, ph=0., seg=5, sr=(0, 1)):
    n = len(C); x = np.linspace(-1, 1, seg); w = np.broadcast_to(w, n); V = C[:, None] + side[:, None] * (x[None] * w[:, None] / 2)[..., None] + nrm[:, None] * (wave * np.sin(x[None] * 2.6 + ph + np.linspace(0, 3, n)[:, None]) * np.linspace(.3, 1, n)[:, None])[..., None]
    N = grid_normals(V); N *= np.sign((N * nrm[:, None]).sum(2, keepdims=True)); s = np.linspace(*sr, n); U = np.stack(np.broadcast_arrays(tr[0] + (tr[2] - tr[0]) * s[:, None], (tr[1] + (tr[3] - tr[1]) * (x * .5 + .5))[None]), 2); f = quads_to_tris(np.array([(i * seg + j, i * seg + j + 1, (i + 1) * seg + j + 1, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg - 1)]))
    A = orient(dict(v=V.reshape(-1, 3), n=N.reshape(-1, 3), uv=U.reshape(-1, 2), f=f)); k = np.r_[0:seg, np.arange(1, n) * seg + seg - 1, (n - 1) * seg + np.arange(seg - 2, -1, -1), np.arange(n - 2, 0, -1) * seg]; bk = dict(v=A['v'] - A['n'] * .0022, n=-A['n'], uv=A['uv'], f=A['f'][:, ::-1]); o = len(A['v']); k2 = np.roll(k, -1)
    ed = np.concatenate([np.stack([k, k2, k2 + o], 1), np.stack([k, k2 + o, k + o], 1)]); M = merge([A, bk]); M['f'] = np.r_[M['f'], ed]; return M
q = np.linspace(0, 2 * np.pi, 15)      # wrapped loop of the knot
tie.append(sweep(K + np.outer(np.cos(q) * .0125, nk) + np.outer(np.sin(q) * .021, UP) - nk * .002, .0150, .0048, seg=8, up=(np.outer(np.cos(q), nk) + np.outer(np.sin(q), UP)), rect=(tr[0], tr[1], tr[0] + .16, tr[3]), power=2.6))
for sg, dy, tl in ((1, .004, .3), (-1, -.002, -.2)): C = np.array([K + sk * sg * x + UP * (dy + tl * x * .2) - nk * (.004 + 9 * x * x) for x in (.004, .016, .028, .042, .058)]); tie.append(sweep(C, [.010, .015, .017, .015, .009], [.008, .008, .0065, .0050, .0035], seg=8, up=nk, rect=(tr[0] + .16, tr[1], tr[0] + .30, tr[3]), power=2.4))
tie_w = [np.zeros(sum(len(x['v']) for x in tie))]
def hang(x0, x1, L, w0, w1, lift, ph, n=17):
    """tail falling from the knot over the skirt"""
    s = np.linspace(0, 1, n); y = K[1] - .012 - L * s; C = []
    for si, yi in zip(s, y): a_ = AK + (x0 + (x1 - x0) * si) / .19; r = max(cyl(SURF, np.array([0, yi, -.004]), a_ + d_) for d_ in (-.12, 0, .12)); C.append([r, a_, yi])
    C = np.array(C); C[:, 0] = np.maximum.accumulate(gaussian_filter1d(C[:, 0], 1.2, mode='nearest')) + lift; r0 = np.hypot(K[0], K[2] + .004) + .003; C[:, 0] = np.where(s < .12, r0 + (C[:, 0] - r0) * s / .12, C[:, 0]); C[:, 0] = np.maximum(C[:, 0], r0 - .010); Q = np.stack([C[:, 0] * np.sin(C[:, 1]), C[:, 2], -.004 + C[:, 0] * np.cos(C[:, 1])], 1); nn = unit(np.stack([np.sin(C[:, 1]), 0 * s, np.cos(C[:, 1])], 1)); tt = unit(np.gradient(Q, axis=0)); nn = unit(nn - tt * (nn * tt).sum(1, keepdims=True)); sd = np.cross(tt, nn)
    w = np.interp(s, [0, .08, .25, 1], [w0 * .45, w0 * .8, w0, w1]); M = cloth_strip(Q, sd, nn, w, .006, ph, sr=(.05, 1)); tie.append(M); tie_w.append(np.tile(np.repeat(np.clip((s - .02) / .16, 0, 1), 5), 2))
hang(-.004, -.034, .335, .040, .062, .010, .4); hang(.010, .022, .265, .034, .050, .0055, 2.)
add('tie', merge(tie), 'tie', tie=np.concatenate(tie_w))
# ================================================================ wooden tag on a cord: bead, plate with the mountain mark, tassel
S0 = J('SeoloCharmSocket'); aT = np.arctan2(S0[0], S0[2] + .004); z = lambda y: max(cyl(SURF, np.array([0, y, -.004]), aT + d_) for d_ in (-.10, 0, .10)); pt = lambda y, o: np.array([(z(y) + o) * np.sin(aT), y, -.004 + (z(y) + o) * np.cos(aT)]); nT = np.array([np.sin(aT), 0, np.cos(aT)]); sT = np.cross(UP, nT); out = max(z(1.02), z(.985), z(.93), z(.90)); p = lambda y, o=0.: np.array([(out + .0085 + o) * np.sin(aT), y, -.004 + (out + .0085 + o) * np.cos(aT)]); top = sash_pt(aT, 1.075, .004)[0]
tg = [sweep(np.array([sash_pt(aT, 1.112, .004)[0], top, p(1.040), p(1.012), p(.986)]), .0014, seg=6, rect=box('cord'), up=nT), bead(p(1.020), .0085, box('bead'), 14, 9)]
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
add('collar', merge([collar(1, .0070), collar(-1, .0)]), 'robe')
# ================================================================ quiver strap: closed loop over his right shoulder to the left waist
S_, Wp = np.array([-.108, 1.452, -.008]), np.array([.152, 1.165, -.006]); cen = (S_ + Wp) / 2 + [-.004, -.004, 0]; e1 = unit((S_ - Wp) * [1, 1, 0]); e2 = np.array([0, 0, 1.]); pn = np.cross(e1, e2); ph = np.linspace(0, 2 * np.pi, 181)[:-1]; TORSO = bvh(np.concatenate([rv, PARTS['sash']['v']]), np.concatenate([RT, PARTS['sash']['f'] + len(rv)])); rr = []
for a_ in ph:
    d_ = np.cos(a_) * e1 + np.sin(a_) * e2; b_ = 0
    for o_ in (-.014, 0, .014):
        h = TORSO.ray_cast(Vector(cen + pn * o_ + d_ * .45), Vector(-d_), .45)
        if h[0] is not None: b_ = max(b_, .45 - h[3])
    rr.append(b_)
rr = np.array(rr); pts = np.stack([np.cos(ph) * rr, np.sin(ph) * rr], 1)
from scipy.spatial import ConvexHull
hull = pts[ConvexHull(pts).vertices]; ha = np.arctan2(hull[:, 1], hull[:, 0]); o_ = np.argsort(ha); hx = np.r_[hull[o_], hull[o_][:1]]
def hr(a_):
    d_ = np.array([np.cos(a_), np.sin(a_)]); best = 0
    for A_, B_ in zip(hx[:-1], hx[1:]):
        M_ = np.array([d_, A_ - B_]).T; dt = np.linalg.det(M_)
        if abs(dt) < 1e-12: continue
        x_ = np.linalg.solve(M_, A_)
        if x_[0] > 0 and -1e-6 <= x_[1] <= 1 + 1e-6: best = max(best, x_[0])
    return best
a2 = np.linspace(0, 2 * np.pi, 73); r2 = np.array([hr(x) for x in a2]); r2[-1] = r2[0]; mixr = np.maximum(gaussian_filter1d(np.interp(a2, ph, rr, period=2 * np.pi), 1.5, mode='wrap') + .001, .55 * r2 + .45 * np.interp(a2, ph, rr, period=2 * np.pi)); mixr = gaussian_filter1d(mixr, 1., mode='wrap'); mixr[-1] = mixr[0]
CS = cen + np.outer(np.cos(a2) * (mixr + .0012), e1) + np.outer(np.sin(a2) * (mixr + .0012), e2); tn = unit(np.roll(CS[:-1], -1, 0) - np.roll(CS[:-1], 1, 0)); tn = np.r_[tn, tn[:1]]; no = np.cross(np.broadcast_to(pn, tn.shape), tn); no *= np.sign((no * (CS - cen)).sum(1, keepdims=True)); sn = np.array([near(ROBE, q_)[1] for q_ in CS]); sn = unit(gaussian_filter1d(sn[:-1], 2.5, axis=0, mode='wrap')); sn = np.r_[sn, sn[:1]]; no2 = unit(no * .65 + sn * .35); no2 = unit(no2 - tn * (no2 * tn).sum(1, keepdims=True)); si = np.cross(tn, no2); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(CS, axis=0), axis=1))]; print('strap length', L_[-1].round(3))
st = strip(CS, si, no2, .031, .0042, gbox('strap'), nx=3, s=L_ / 1.024, tile=1.0001, back=False)
leather, met = [st], []; mb = gbox('metal')
def on(a_): i = np.interp(a_ % (2 * np.pi), a2, np.arange(73)); f_ = lambda X: np.array([np.interp(i, np.arange(73), X[:, k]) for k in range(3)]); return f_(CS), unit(f_(tn)), unit(f_(no2)), unit(f_(si))
def buckle(a_, w=.050, h=.046, double=False):
    P_, t_, n_, s_ = on(a_); q_ = P_ + n_ * .0062
    met.append(torus(q_, n_, 1., .0030, 26, 6, mb, sx=h / 2, sy=w / 2, up=s_)); 
    if double: met.append(torus(q_ + t_ * .020 + n_ * .0022, n_, 1., .0027, 22, 6, mb, sx=h / 2.4, sy=w / 2.1, up=s_))
    met.append(sweep([q_ - s_ * w / 2 + n_ * .0008, q_ + s_ * w / 2 + n_ * .0008], .0026, seg=8, rect=mb, up=n_)); met.append(sweep([q_ + n_ * .0022, q_ + t_ * h * .28 + n_ * .0044, q_ + t_ * h * .53 + n_ * .0030], [.0021, .0020, .0012], seg=6, rect=mb, up=n_, cap=(False, True)))
    # keeper loop and doubled strap end
    for k_ in (-.040,): c_ = P_ + t_ * k_; leather.append(strip(np.array([c_ + s_ * x for x in (-.0185, -.0165, 0, .0165, .0185)]) + n_ * np.array([.001, .0058, .0072, .0058, .001])[:, None], np.repeat(t_[None], 5, 0), np.repeat(n_[None], 5, 0), .012, .0018, gbox('strap'), s=np.linspace(0, .04, 5), back=False))
cf = np.pi / 2; buckle(cf + .10, double=True); buckle(.42 * np.pi * .52 + .10, .046, .038)
# loose strap end hanging from the upper buckle
P_, t_, n_, s_ = on(.42 * np.pi * .52 + .10); E = [P_ + n_ * .007]; d_ = unit(-s_ * .15 - UP * 1. + n_ * .25)
for i in range(9):
    E.append(E[-1] + d_ * .0125); h = ROBE.find_nearest(Vector(E[-1])); b_, m_ = np.array(h[0]), np.array(h[1]); m_ = m_ * np.sign(m_ @ n_); g_ = (E[-1] - b_) @ m_; E[-1] = E[-1] + m_ * max(0, .0065 - g_); d_ = unit(d_ * .7 + np.array([.05, -1, 0]) * .3)
E = gaussian_filter1d(np.array(E), 1.2, axis=0, mode='nearest'); te = unit(np.gradient(E, axis=0)); ne = np.array([near(ROBE, q_)[1] for q_ in E]); ne *= np.sign((ne @ n_))[:, None]; ne = unit(gaussian_filter1d(ne, 2.5, axis=0, mode='nearest')); ne = unit(ne - te * (ne * te).sum(1, keepdims=True)); leather.append(strip(E, np.cross(te, ne), ne, np.r_[np.full(8, .024), .019, .006], .0032, gbox('strap'), s=np.linspace(.5, .62, 10)))
add('strap', merge(leather), 'robe'); add('strap_metal', merge(met), 'robe')
# ================================================================ forearm wraps, covering the back of the hand up to the knuckles
v3, q3 = B3['v3'], B3['q3']; arm_v = v3[:, 0] > .30; f3 = quads_to_tris(q3[arm_v[q3].all(1)]); ARM = bvh(v3, f3); E1_, W1 = J('lowerarm_l'), J('hand_l'); kn = np.mean([J(f'{k}_01_l') for k in ('index', 'middle', 'ring', 'pinky')], 0)
path = spline([E1_ + (W1 - E1_) * .475, E1_ + (W1 - E1_) * .75, E1_ + (W1 - E1_) * .95, W1 + (kn - W1) * .30, W1 + (kn - W1) * .56, W1 + (kn - W1) * .74], 27); Tn = unit(np.gradient(path, axis=0)); TH = 24; q = np.linspace(0, 2 * np.pi, TH + 1); palm = unit(np.cross(J('index_01_l') - J('pinky_01_l'), kn - W1)); _, A, Bn = frames(path, palm); Rw = np.zeros((27, TH))
for i in range(27):
    for j in range(TH):
        d_ = np.cos(q[j]) * A[i] + np.sin(q[j]) * Bn[i]; o_ = path[i].copy(); last = 0
        for _ in range(4):
            h = ARM.ray_cast(Vector(o_), Vector(d_), .075 - last)
            if h[0] is None: break
            last += h[3] + 1e-4; o_ = path[i] + d_ * last
            if np.array(h[1]) @ d_ > 0: break
        Rw[i, j] = last
for i in range(27): lim = np.median(Rw[i]) * (1.30 if i < 17 else 1.75); Rw[i] = np.where(Rw[i] <= 0, np.median(Rw[i]), np.minimum(Rw[i], lim))
hand = np.linspace(0, 1, 27) > .70; Rs = gaussian_filter(Rw, (1., .7), mode=('nearest', 'wrap')); Rs = np.maximum(Rs, Rw * .985); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; print('wrap length', s[-1].round(3), 'radius', Rs.mean(1).round(3)[::4])
wp = lambda i, a_, o_: (lambda ii, r: np.stack([np.interp(ii, np.arange(27), path[:, k]) for k in range(3)], 1) + (np.cos(a_) * (r + o_))[:, None] * np.stack([np.interp(ii, np.arange(27), A[:, k]) for k in range(3)], 1) + (np.sin(a_) * (r + o_))[:, None] * np.stack([np.interp(ii, np.arange(27), Bn[:, k]) for k in range(3)], 1))(np.asarray(i, float), map_coordinates(np.c_[Rs, Rs[:, :1]], [np.asarray(i, float), (np.asarray(a_) / (2 * np.pi) % 1) * TH], order=1, mode='nearest'))
ii = np.r_[0, 0, np.linspace(0, 26, 27), 26, 26]; off = np.r_[-.0010, .0020, np.full(27, .0028), .0026, .0004]; phs = np.interp(ii, np.arange(27), s) / .0235; V = np.array([wp(np.full(TH + 1, i), q, o_ + (0 if abs(o_ - .0028) > 1e-9 else 1) * .0011 * (1 - ((p_ + q / 6.283) % 1))) for i, o_, p_ in zip(ii, off, phs)]); b = box('wraps'); U = np.stack(np.broadcast_arrays((b[0] + (b[2] - b[0]) * np.clip(np.interp(ii, np.arange(27), s) / (700 / 2400), 0, 1))[:, None], (b[3] + (b[1] - b[3]) * q / 6.2832)[None]), 2); N = grid_normals(V, True); cc = np.stack([np.interp(ii, np.arange(27), path[:, k]) for k in range(3)], 1); N *= np.sign((N * (V - cc[:, None])).sum(2, keepdims=True)); m = TH + 1
wf = quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(len(ii) - 1) for j in range(TH)])); vv = V.reshape(-1, 3); axs = np.repeat(cc, m, 0)
# keep clear of the skin everywhere except where the thumb comes out
for _ in range(5):
    push_ = np.zeros(len(vv)); 
    for f_ in wf:
        if f_.min() < m * 2 or f_.max() >= m * (len(ii) - 1): continue
        c_ = vv[f_].mean(0); h = ARM.find_nearest(Vector(c_)); nn_ = np.array(h[1]); s_ = (c_ - np.array(h[0])) @ nn_; o_ = unit(c_ - axs[f_].mean(0))
        if s_ < .0020 and nn_ @ o_ > .55: push_[f_] = np.maximum(push_[f_], min(.0020 - s_, .0030))
    push_ = push_.reshape(-1, m); push_[:, 0] = push_[:, -1] = np.maximum(push_[:, 0], push_[:, -1]); push_ = np.maximum(push_, gaussian_filter(push_, (.6, .6), mode=('nearest', 'wrap'))); vv = vv + unit(vv - axs) * push_.reshape(-1, 1)
# last rows: a flat hem that closes on the skin
V = vv.reshape(-1, m, 3); V[-1] = V[-2] - unit(V[-2] - cc[-1]) * .0024; N = grid_normals(V, True); N *= np.sign((N * (V - cc[:, None])).sum(2, keepdims=True))
wr = orient(dict(v=V.reshape(-1, 3), n=N.reshape(-1, 3), uv=U.reshape(-1, 2), f=wf))
lac = []       # crossed thong over the forearm part
for sg, p0 in ((1, .3), (-1, 1.2)): x = np.linspace(.6, 17.5, 47); a_ = p0 + sg * x / 17 * 2 * np.pi * 3.1; lac.append(sweep(wp(x, a_, .0052), .0024, .0015, seg=5, rect=box('thong'), tile=2.6, up=wp(x, a_, .012) - wp(x, a_, .002)))
for x0 in (.9, 17.6): a_ = np.linspace(0, 2 * np.pi, 21); lac.append(sweep(wp(np.full(21, x0) + .3 * np.sin(a_ * 2), a_, .0050), .0026, .0016, seg=6, rect=box('thong'), up=wp(np.full(21, x0), a_, .012) - wp(np.full(21, x0), a_, .002)))
wr = merge([wr] + lac); wr['f'] = wr['f']; mirror = lambda d: {**d, 'v': d['v'] * [-1, 1, 1], 'n': d['n'] * [-1, 1, 1], 'f': d['f'][:, ::-1]}
add('wrap_l', wr, 'arm_l'); add('wrap_r', mirror(wr), 'arm_r')
# ================================================================ thumb ring (his right thumb)
M = T['thumb_02_r']; ax = unit(M[:3, 1]); c = M[:3, 3] + ax * .0105; arm_r = v3[:, 0] < -.3; TR = bvh(v3, quads_to_tris(q3[arm_r[q3].all(1)])); u1 = unit(M[:3, 0]); u2 = np.cross(ax, u1); a_ = np.linspace(0, 2 * np.pi, 25); r = []
for x in a_[:-1]: h = TR.ray_cast(Vector(c), Vector(np.cos(x) * u1 + np.sin(x) * u2), .03); r.append(h[3] if h[0] is not None else .0105)
r = gaussian_filter1d(np.minimum(r, .0135), 1.5, mode='wrap'); r = np.r_[r, r[:1]]; prof = np.array([[-.0046, -.0004], [-.0048, .0012], [-.0036, .0024], [0, .0029], [.0036, .0024], [.0048, .0012], [.0046, -.0004]]); V = np.array([[c + ax * p_[0] + (np.cos(x) * u1 + np.sin(x) * u2) * (ri + p_[1]) for p_ in prof] for x, ri in zip(a_, r)]); b = box('ring'); U = np.stack(np.broadcast_arrays((b[0] + (b[2] - b[0]) * np.linspace(0, 1, 25))[:, None], (b[1] + (b[3] - b[1]) * np.linspace(0, 1, 7))[None]), 2); f = quads_to_tris(np.array([(i * 7 + j, i * 7 + j + 1, (i + 1) * 7 + j + 1, (i + 1) * 7 + j) for i in range(24) for j in range(6)])); n_ = normals(V.reshape(-1, 3), f); n_ *= np.sign((n_ * (V.reshape(-1, 3) - c)).sum()); add('ring', orient(dict(v=V.reshape(-1, 3), n=n_, uv=U.reshape(-1, 2), f=f)), 'thumb')
# ================================================================ boots
SP = spline([[.166, .338, -.012], [.173, .24, -.015], [.177, .16, -.013], [.180, .100, -.002], [.181, .066, .030], [.180, .050, .075], [.179, .042, .120], [.178, .036, .160], [.178, .030, .190]], 44); zt = np.array([-.024, -.016, 0, .03, .07, .11, .14, .165, .185, .200]); xm = np.array([.176, .160, .150, .1475, .147, .145, .148, .153, .163, .177]); xl = np.array([.186, .204, .215, .219, .222, .223, .220, .212, .202, .187]); zh = np.array([-.024, 0, .03, .06, .09, .12, .15, .175, .200]); hh = np.array([.055, .100, .102, .088, .074, .062, .052, .043, .030])
def solid(p):
    x, y, z_ = p[..., 0], p[..., 1], p[..., 2]; cx, cz = np.interp(y, [.07, .1, .16, .24, .338], [.181, .180, .177, .173, .166]), np.interp(y, [.05, .1, .16, .24, .338], [.012, .000, -.013, -.015, -.012]); rx = np.interp(y, [.05, .1, .16, .24, .30, .338], [.034, .0365, .0415, .0490, .0565, .0590]); rz = np.interp(y, [.05, .1, .16, .24, .30, .338], [.034, .0395, .0435, .0500, .0570, .0595]); sh = (((x - cx) / rx) ** 2 + ((z_ - cz) / rz) ** 2 < 1) & (y > .05)
    a_, b_ = np.interp(z_, zt, xm), np.interp(z_, zt, xl); xc, w = (a_ + b_) / 2, (b_ - a_) / 2; h = np.interp(z_, zh, hh); up = np.clip((y - .024) / (h - .024 + 1e-9), 0, 9); ft = (abs((x - xc) / w) ** 2.5 + up ** 2.2 < 1) & (y > .012) & (z_ > -.024) & (z_ < .200); return sh | ft
NB, NT = 30, 28; si_ = np.linspace(0, 43, NB); C = np.stack([np.interp(si_, np.arange(44), SP[:, k]) for k in range(3)], 1); t_ = unit(np.gradient(C, axis=0)); X_ = np.array([1., 0, 0]); F_ = unit(np.cross(X_, t_)); F_ *= np.sign(F_ @ np.array([0, 1., 1.]))[:, None]; q = np.linspace(0, 2 * np.pi, NT + 1); rad = np.linspace(.0, .125, 420); Rb = np.zeros((NB, NT))
for i in range(NB):
    for j in range(NT): d_ = np.cos(q[j]) * F_[i] + np.sin(q[j]) * X_; ins = solid(C[i] + rad[:, None] * d_); Rb[i, j] = rad[np.argmin(ins)] if not ins.all() and ins[0] else .02
Rb = gaussian_filter(Rb, (.9, .9), mode=('nearest', 'wrap')); print('boot radii', Rb.min(1).round(3)[::4], Rb.max(1).round(3)[::4]); Rb = np.c_[Rb, Rb[:, :1]]
bp = lambda i, a_, o_: (lambda r: np.stack([np.interp(i, np.arange(NB), C[:, k]) for k in range(3)], 1) + (np.cos(a_) * (r + o_))[:, None] * np.stack([np.interp(i, np.arange(NB), F_[:, k]) for k in range(3)], 1) + (np.sin(a_) * (r + o_))[:, None] * X_)(map_coordinates(Rb, [np.asarray(i, float), (np.asarray(a_) / (2 * np.pi) % 1) * NT], order=1, mode='nearest'))
fold = lambda i, a_: .0016 * np.sin(np.asarray(i) * 1.9 + 1.5 * np.sin(a_) + 1) * np.exp(-((np.asarray(i) - 12.5) / 5.) ** 2)
rows = [bp(np.full(NT + 1, 1.5), q, -.006), bp(np.full(NT + 1, .0), q, -.005), bp(np.full(NT + 1, .0), q, .0)] + [bp(np.full(NT + 1, i), q, fold(i, q)) for i in range(1, NB)]; V = np.array(rows); V[..., 1] = np.maximum(V[..., 1], .013); tip = V[-1].mean(0) + [0, 0, .004]; V = np.concatenate([V, (V[-1] * .45 + tip * .55 + [0, 0, .0025])[None], np.repeat(tip[None, None], NT + 1, 1)]); V[..., 1] = np.maximum(V[..., 1], .013); uu = np.r_[.02, .004, .004, np.arange(1, NB) / (NB + 1), NB / (NB + 1), 1]; b = box('boot'); U = np.stack(np.broadcast_arrays((b[0] + (b[2] - b[0]) * uu)[:, None], (b[3] + (b[1] - b[3]) * q / 6.2832)[None]), 2); m = NT + 1; f = quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(len(V) - 1) for j in range(NT)])); vv = V.reshape(-1, 3); f = f[np.linalg.norm(np.cross(vv[f[:, 1]] - vv[f[:, 0]], vv[f[:, 2]] - vv[f[:, 0]]), axis=1) > 1e-10]
key = np.unique(np.round(vv, 6), axis=0, return_inverse=True)[1].ravel(); nn = normals(vv, f); ac = np.zeros((key.max() + 1, 3)); np.add.at(ac, key, nn); nn = unit(ac[key]); g = np.cross(vv[f[:, 1]] - vv[f[:, 0]], vv[f[:, 2]] - vv[f[:, 0]]); Cc = np.r_[C[:1], C[:1], C[:1], C[1:], C[-1:], C[-1:]]; o_ = vv - np.repeat(Cc, m, 0); outw = np.median((nn * o_).sum(1)[3 * m:-2 * m]); nn = nn if outw > 0 else -nn; f = f if outw > 0 else f[:, ::-1]
boot = [dict(v=vv, n=nn, uv=U.reshape(-1, 2), f=f)]
# sole: outline of the original contact plane (y .002), stitched welt
zo = np.r_[np.linspace(-.026, .206, 21)]; med = np.interp(zo, [-.026, -.018, -.004, .018, .038, .108, .150, .179, .194, .206], [.178, .162, .149, .143, .1375, .1385, .146, .157, .166, .181]); lat = np.interp(zo, [-.026, -.018, -.004, .014, .038, .105, .148, .180, .199, .206], [.186, .202, .213, .2215, .230, .229, .219, .206, .194, .184]); ol = np.r_[np.c_[med, zo], np.c_[lat, zo][::-1]]; ol = np.r_[ol, ol[:1]]; s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ol, axis=0), axis=1))]; k_ = 48; ol = np.stack([np.interp(np.linspace(0, s_[-1], k_ + 1), s_, ol[:, c_]) for c_ in range(2)], 1); ol = np.stack([gaussian_filter1d(ol[:-1, c_], .8, mode='wrap') for c_ in range(2)], 1); ol = np.r_[ol, ol[:1]]; cn = ol[:-1].mean(0); on_ = unit(np.stack([np.gradient(ol[:, 1]), -np.gradient(ol[:, 0])], 1)); on_ *= np.sign(((ol - cn) * on_).sum()); b = box('sole')
pr = [(-.012, .0225, .02), (-.0015, .0215, .22), (.0, .0190, .34), (.0, .0060, .80), (-.0015, .0028, .92), (-.004, .0020, 1.)]; V = np.array([np.c_[ol[:, 0] + on_[:, 0] * p_[0], np.full(k_ + 1, p_[1]), ol[:, 1] + on_[:, 1] * p_[0]] for p_ in pr]); V[..., 1] += np.where(np.arange(6)[:, None] < 3, .004 * smoothstep(.15, .206, V[..., 2]), 0); U = np.stack(np.broadcast_arrays((b[0] + (b[2] - b[0]) * np.linspace(0, 1, k_ + 1))[None], (b[3] + (b[1] - b[3]) * np.array([p_[2] for p_ in pr]))[:, None]), 2); vv = V.reshape(-1, 3); m = k_ + 1; f = quads_to_tris(np.array([(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(5) for j in range(k_)])); N = grid_normals(V, True); N *= np.sign((N[2] * np.c_[on_[:, 0], 0 * on_[:, 0], on_[:, 1]]).sum()); boot.append(orient(dict(v=vv, n=N.reshape(-1, 3), uv=U.reshape(-1, 2), f=f)))
b = box('tread'); lo = V[-1][:-1]; ctr = np.stack([np.full(9, 0), np.full(9, .002), np.linspace(0, 1, 9)], 1); n2 = len(lo) // 2; L1, L2 = V[-1][:n2 + 1], V[-1][n2:][::-1]; VV = np.concatenate([L1, L2]); uvb = np.c_[b[0] + (b[2] - b[0]) * (VV[:, 0] - .13) / .105, b[1] + (b[3] - b[1]) * (VV[:, 2] + .03) / .24]; f = quads_to_tris(np.array([(i, i + 1, n2 + 1 + i + 1, n2 + 1 + i) for i in range(n2)])); boot.append(orient(dict(v=VV, n=np.repeat([[0, -1., 0]], len(VV), 0), uv=uvb, f=f)))
# crossed tan lacing
for sg, p0 in ((1, .0), (-1, .0)): x = np.linspace(1.5, 21.5, 56); a_ = p0 + sg * (np.pi * .10 + (x - 1.5) / 20 * 2 * np.pi * 3.1); c_ = bp(x, a_, .0016 + (.0012 if sg > 0 else 0)); no_ = unit(bp(x, a_, .02) - bp(x, a_, .0)); te = unit(np.gradient(c_, axis=0)); no_ = unit(no_ - te * (no_ * te).sum(1, keepdims=True)); boot.append(strip(c_, np.cross(te, no_), no_, .0092, .0022, box('lace'), nx=2, tile=2.2, back=False))
for x0 in (1.4, 2.9, 14.2): a_ = np.linspace(0, 2 * np.pi, 25); x = x0 + .35 * np.sin(a_ * 2 + x0); c_ = bp(x, a_, .0024); no_ = unit(bp(x, a_, .02) - bp(x, a_, 0)); te = unit(np.gradient(c_, axis=0)); no_ = unit(no_ - te * (no_ * te).sum(1, keepdims=True)); boot.append(strip(c_, np.cross(te, no_), no_, .0100, .0024, box('lace'), nx=2, back=False))
bt = merge(boot); add('boot_l', bt, 'leg_l'); add('boot_r', mirror(bt), 'leg_r')
np.savez(f'{WORK}/trims.npz', **{f'{k}|{q_}': x for k, d_ in PARTS.items() for q_, x in d_.items()}); print('trim tris', sum(len(d_['f']) for d_ in PARTS.values()))
if __name__ == '__main__':
    m = dict(color=f'{WORK}/trim_color.png', normal=f'{WORK}/trim_normal.png', orm=f'{WORK}/trim_orm.png', ao=True, double=True); g_ = dict(color=f'{WORK}/gear_color.png', normal=f'{WORK}/gear_normal.png', orm=f'{WORK}/gear_orm.png', metal=1.)
    quick(f'{WORK}/v_trims.glb', [(k, {q_: d_[q_] for q_ in ('v', 'n', 'uv', 'f')}, g_ if k.startswith('strap') else m) for k, d_ in PARTS.items()] + [('robe', dict(v=rv, f=rf), dict(base=(.05, .065, .05, 1), rough=.9, double=True)), ('skirt', dict(v=sv, f=sf), dict(base=(.05, .065, .05, 1), rough=.9, double=True)), ('tr', dict(v=tv, f=tf), dict(base=(.04, .036, .032, 1), rough=.9, double=True)), ('b', dict(v=bv, f=bf), (.55, .38, .28))])

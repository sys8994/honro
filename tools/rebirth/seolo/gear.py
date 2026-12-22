"""Bow, string, arrow and quiver. Output work/gear.npz (one dict per part)."""
from parts import *
from geartex import box
rng = np.random.default_rng(11)
from scipy.interpolate import PchipInterpolator, CubicSpline

# ---------------------------------------------------------------- bow (grip centre at the origin, +Z towards the target)
YC = np.array([0, .05, .10, .16, .225, .28, .335, .385, .435, .475, .505, .5352, .556]); ZC = np.array([0, .000, .0075, .0205, .0275, .0205, -.004, -.0375, -.0690, -.0830, -.0862, -.0800, -.0705])
zc = CubicSpline(YC, ZC, bc_type=((1, 0.), 'not-a-knot'))
y = np.unique(np.round(np.r_[np.linspace(0, .100, 13), np.linspace(.100, .52, 34), np.linspace(.52, .556, 7)], 5)); s = np.r_[0, np.cumsum(np.hypot(np.diff(y), np.diff(zc(y))))]
wx = PchipInterpolator([0, .02, .05, .085, .10, .14, .22, .33, .43, .48, .52, .545, .556], [.0135, .0140, .0135, .0125, .0130, .0190, .0235, .0205, .0135, .0095, .0080, .0070, .0040])(y)
wz = PchipInterpolator([0, .02, .05, .085, .10, .14, .22, .33, .43, .48, .52, .545, .556], [.0145, .0150, .0142, .0130, .0125, .0088, .0068, .0062, .0068, .0074, .0070, .0062, .0040])(y)
for y0, w, d in ((.112, .030, .0010), (.440, .020, .0008), (.262, .018, .0007), (.522, .014, .0007), (.092, .004, .0008)): q = np.exp(-((y - y0) / (w * .55)) ** 6); wx = wx + d * q; wz = wz + d * q
pw = PchipInterpolator([0, .1, .16, .4, .5, .56], [2.3, 2.3, 3.0, 2.8, 2.4, 2.1])(y)
nk = np.exp(-((y - .5352) / .0028) ** 2); wx = wx - .0022 * nk; wz = wz - .0012 * nk                                                                     # string groove
parts = []
for sg in (1, -1):
    P = np.stack([0 * y, sg * y, zc(y)], 1); parts.append(sweep(P, wx, wz, seg=16, up=[0, 0, 1.], rect=box('limb'), power=pw, cap=(False, True), s=s / .610))
bow = merge(parts)
# string loops wound under the tips
for sg in (1, -1):
    t = np.linspace(0, 6.2832, 15); L = np.stack([np.cos(t) * .0082, np.full(15, sg * .5352), zc(.5352) + np.sin(t) * .0078], 1); bow = merge([bow, sweep(L, .0011, seg=6, up=UP, rect=box('string'))])
# ---------------------------------------------------------------- string: half to Bow, half to Nock (three twisted strands read as one cord)
def half(sg):
    t = np.array([0, .012, .990, 1.])  # rings only at the ends (each end rigid), so the drawn string is straight from tip to nock
    P = np.outer(1 - t, [0, sg * .5352, -.0869]) + 0; r = np.array([.0017, .0010, .0011, .0017]); d = sweep(P, r, seg=8, up=[0, 0, 1.], rect=box('string')); d['nock'] = np.repeat(np.round(t), 9) ; return d
sd = merge([half(1), half(-1)]); string = {k: sd[k] for k in ('v', 'n', 'uv', 'f')}; string['nock'] = sd['nock']
# ---------------------------------------------------------------- arrow (nock at the origin, +Z, .6957 m)
def vane(z0, z1, H, ang, r0, rect, seg=9, bend=.10):
    t = np.linspace(0, 1, seg); z = z0 + (z1 - z0) * t; hh = H * np.interp(t, [0, .05, .16, .75, 1], [.45, .85, 1, .72, .05]); d = np.array([np.cos(ang), np.sin(ang), 0]); q = np.array([-np.sin(ang), np.cos(ang), 0]); out = []
    for sd_ in (1, -1):
        V = np.stack([np.outer(np.ones(seg), d * r0) + np.outer(z, [0, 0, 1.]) + q * .00025 * sd_, np.outer(r0 + hh * .55, d) + np.outer(z - hh * .25, [0, 0, 1.]) + np.outer(hh * bend * .4, q) + q * .00022 * sd_, np.outer(r0 + hh, d) + np.outer(z - hh * .55, [0, 0, 1.]) + np.outer(hh * bend, q) + q * .0001 * sd_], 1)
        tt = np.stack([np.zeros(seg), .55 * hh / H, hh / H], 1); U = np.stack([np.repeat(t[:, None], 3, 1), tt], 2); uv = np.array(rect[:2]) + U * (np.array(rect[2:]) - rect[:2])
        f = quads_to_tris(np.array([(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(seg - 1) for j in range(2)])); out.append(orient(dict(v=V.reshape(-1, 3), n=np.repeat((q * sd_)[None], seg * 3, 0), uv=uv.reshape(-1, 2), f=f)))
    return merge(out)
def arrow(quick_=False, seg=8, length=.660, cut=None):
    zz = np.r_[0, .004, .0045, .012, .014, .034, .036, .10, .168, .170, .188, .190, .205, .30, .36, .45, .52, .612, .616, .652, .660]; rr = np.r_[.0037, .0039, .0039, .0038, .0044, .0044, .0036, .0036, .0036, .0041, .0041, .0036, .0039, .0036, .0039, .0036, .0039, .0037, .0043, .0043, .0036]
    if cut: m = zz <= cut; zz, rr = zz[m], rr[m]
    P = np.stack([0 * zz, 0 * zz, zz], 1); d = [sweep(P, rr, seg=seg, up=UP, rect=box('shaft'), s=zz / .67, cap=(True, False))]
    for k in range(3): d.append(vane(.036, .166, .0145, np.pi / 2 + k * 2.0944, .0034, box(('feather', 'feather2')[k % 2]), seg=6 if quick_ else 9, bend=.18 * (-1) ** k))
    # self nock: two horn cheeks
    if not quick_:
        for sg in (1, -1): d.append(sweep([[sg * .0026, 0, .006], [sg * .0028, 0, .001], [sg * .0027, 0, -.0052], [sg * .0025, 0, -.0068]], [.0012, .0013, .0011, .0004], [.0032, .0033, .0029, .0010], seg=6, up=UP, rect=box('wood'), cap=(False, True)))
        # leaf-shaped forged head, diamond section, with a socket collar
        z = np.array([.648, .654, .657, .662, .670, .680, .6885, .6957]); w = np.array([.0040, .0046, .0036, .0060, .0098, .0078, .0040, .0002]); t = np.array([.0040, .0046, .0034, .0030, .0028, .0024, .0015, .0002]); V, U = [], []
        a = np.linspace(0, 2 * np.pi, 9); pr = np.stack([np.cos(a), np.sin(a)], 1); k = np.interp(z, [.657, .664], [2., 1.05]); R = []
        for zi, wi, ti, ki in zip(z, w, t, k): e = 2 / ki; R.append(np.stack([np.sign(pr[:, 0]) * abs(pr[:, 0]) ** e * wi, np.sign(pr[:, 1]) * abs(pr[:, 1]) ** e * ti, np.full(9, zi)], 1))
        R = np.array(R); rc = box('head'); U = np.stack(np.broadcast_arrays(((z - z[0]) / (z[-1] - z[0]))[:, None], (abs(((a / np.pi) % 2) - 1))[None]), 2); uv = np.array(rc[:2]) + U * (np.array(rc[2:]) - rc[:2])
        f = quads_to_tris(np.array([(i * 9 + j, i * 9 + j + 1, (i + 1) * 9 + j + 1, (i + 1) * 9 + j) for i in range(len(z) - 1) for j in range(8)])); v = R.reshape(-1, 3); v2 = v[f].reshape(-1, 3); fn = unit(np.cross(v2[1::3] - v2[0::3], v2[2::3] - v2[0::3])); flat = np.repeat(fn, 3, 0); g = np.arange(len(v2)).reshape(-1, 3)
        sm = grid_normals(R, True).reshape(-1, 3); sm = sm * np.sign((sm * (v * [1, 1, 0])).sum(1, keepdims=True) + 1e-12); fl = flat * np.sign((flat * (v2 * [1, 1, 0])).sum(1, keepdims=True) + 1e-12); hd = orient(dict(v=v2, n=unit(fl * .75 + sm[f].reshape(-1, 3) * .25), uv=uv.reshape(-1, 2)[f].reshape(-1, 2), f=g)); ar = np.linalg.norm(np.cross(v2[1::3] - v2[0::3], v2[2::3] - v2[0::3]), axis=1); hd['f'] = hd['f'][ar > 1e-10]; d.append(hd)
    return merge(d)
arr = arrow()
# ---------------------------------------------------------------- quiver
QB, QT = np.array([.150, .892, -.158]), np.array([-.176, 1.455, -.190])                       # bottom, mouth
def quiver():
    t = np.r_[0, .012, .03, .05, .12, .25, .40, .50, .60, .75, .88, .94, .965, .985, 1.]; P = QB + np.outer(t, QT - QB); ax = unit(QT - QB); bow_ = np.sin(np.pi * t) * -.006; nrm = np.array([0, 0, 1.]); nrm = unit(nrm - ax * (nrm @ ax)); P = P + np.outer(bow_, nrm)
    r = np.interp(t, [0, .012, .03, .06, .3, .6, .9, 1], [.030, .036, .0385, .0390, .0410, .0435, .0480, .0500]); r = r * (1 + .018 * np.sin(t * 9 + 1)); d = [sweep(P, r, r * .74, seg=24, up=nrm, rect=box('quiver'), power=2.25, cap=(True, False))]
    # rolled rim: thickness and dark inside
    Pi = QB + np.outer([1., 1.004, 1., .90, .80], QT - QB); d.append(sweep(Pi, r[-1] * np.array([1.035, .99, .93, .90, .86]), r[-1] * .74 * np.array([1.045, .99, .92, .88, .84]), seg=24, up=nrm, rect=box('rim'), power=2.25)); inner = d[-1]
    d[-1] = orient(d[-1]); m = d[-1]['v'].reshape(5, 25, 3); q = grid_normals(m, True); cen = Pi[:, None]; sign = np.array([1, 1, -1, -1, -1.])[:, None, None]; q = unit(q * np.sign((q * (m - cen)).sum(2, keepdims=True)) * sign + np.array([0, 1., 0])[..., None, :] * 0 + ax * np.array([.3, 1.5, .8, 0, 0])[:, None, None]); d[-1]['n'] = q.reshape(-1, 3); d[-1] = orient(d[-1])
    disc = QB + (QT - QB) * .84; a = np.linspace(0, 6.2832, 25)[:-1]; side = np.cross(ax, nrm); ring = disc + np.outer(np.cos(a) * .044, side) + np.outer(np.sin(a) * .032, nrm); rc = box('rim'); d.append(orient(dict(v=np.r_[ring, disc[None]], n=np.repeat(ax[None], 25, 0), uv=np.repeat([[(rc[0] + rc[2]) / 2, (rc[1] + rc[3]) / 2]], 25, 0) + np.r_[np.c_[np.cos(a), np.sin(a)] * .01, [[0, 0]]], f=np.array([(i, (i + 1) % 24, 24) for i in range(24)]))))
    leather = merge(d); metal = []
    # hanger rings and stitched tabs towards the body (front side)
    for k in (.18, .80):
        c = QB + (QT - QB) * k; rr = np.interp(k, t, r); fr = c + nrm * (rr * .74 + .004); lea = strip(np.array([c + side * x + nrm * (rr * .74 * np.sqrt(max(0, 1 - (x / rr) ** 2)) + .0012) for x in np.linspace(-.030, .030, 7)]), np.repeat(ax[None], 7, 0), np.array([unit(nrm + side * x * 14) for x in np.linspace(-.03, .03, 7)]), .030, .003, box('strap'), s=np.linspace(0, .06, 7)); leather = merge([leather, lea]); metal.append(torus(fr + nrm * .004, ax, .014, .0022, 18, 7, box('metal'), sx=1.1, sy=.8, up=nrm))
    # arrows: nocks up, spread a little, different heights
    ar = []; base = arrow(True, seg=6, cut=.36); slots = [(0, 0), (.022, .008), (-.022, .006), (.010, -.014), (-.012, -.013), (.030, -.008), (-.031, -.007), (.004, .016)]
    for i, (u, w) in enumerate(slots):
        top = QT + ax * rng.uniform(.130, .200) + side * (u * 1.25 + rng.normal(0, .003)) + nrm * (w * 1.1 + rng.normal(0, .002)) + side * rng.normal(0, .010); low = QT - ax * .12 + side * u + nrm * w; dirv = unit(low - top); a = rng.uniform(0, 6.28); e1 = unit(np.cross(dirv, [0, 0, 1.])); e2 = np.cross(dirv, e1); X = np.cos(a) * e1 + np.sin(a) * e2; Y = np.cross(dirv, X); ar.append(xform(base, np.stack([X, Y, dirv], 1), top))
    return leather, merge(metal), merge(ar)
ql, qm, qa = quiver()
for k, d in dict(bow=bow, string=string, arrow=arr, quiver_leather=ql, quiver_metal=qm, quiver_arrows=qa).items(): print(k, len(d['f']), d['v'].min(0).round(3), d['v'].max(0).round(3))
np.savez(f'{WORK}/gear.npz', **{f'{k}.{q}': x for k, d in dict(bow=bow, string=string, arrow=arr, quiver_leather=ql, quiver_metal=qm, quiver_arrows=qa).items() for q, x in d.items()})
if __name__ == '__main__':
    m = dict(color=f'{WORK}/gear_color.png', normal=f'{WORK}/gear_normal.png', orm=f'{WORK}/gear_orm.png', metal=1.); off = lambda d, t: xform(d, t=np.array(t))
    quick(f'{WORK}/v_gear.glb', [('bow', off(bow, (.35, 1.2, 0)), m), ('string', off(string, (.35, 1.2, 0)), m), ('arrow', xform(arr, axis_rot(np.array([1., 0, 0]), np.pi / 2)[0], (.45, 1.5, 0)), m), ('ql', ql, m), ('qm', qm, m), ('qa', qa, m)])

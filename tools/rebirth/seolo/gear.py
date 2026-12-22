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
from clothlib import QB as QB2, QT as QT2, QZ
R_T, R_R = [0, .012, .03, .06, .3, .6, .9, 1], [.030, .036, .0385, .0390, .0410, .0435, .0470, .0480]; r_of = lambda t: np.interp(t, R_T, R_R)
# straight and leaning on the clothed back: the back face follows the line the cloth is pressed to (clothlib.under_quiver)
QB, QT = np.r_[QB2, QZ[0] - .74 * r_of(.5) - .0015], np.r_[QT2, QZ[0] + QZ[1] - .74 * r_of(.5) - .0015]
AX = unit(QT - QB); NR = unit(np.array([0, 0, -1.]) + AX * AX[2]); SD = np.cross(AX, NR); SD = SD * np.sign(SD[1]); RINGS = []                 # NR: away from the back, SD: upper long edge, where the strap hangs
def quiver():
    side = SD; nrm = NR; ell = lambda t, a, o=0.: QB + (QT - QB) * t + side * (np.cos(a) * (r_of(t) + o)) + nrm * (np.sin(a) * (r_of(t) * .74 + o)); en = lambda t, a: unit(side * np.cos(a) * .74 + nrm * np.sin(a))
    t = np.r_[0, .012, .03, .05, .12, .22, .32, .42, .52, .62, .72, .82, .90, .95, .985, 1.]; P = QB + np.outer(t, QT - QB); r = r_of(t) * (1 + .012 * np.sin(t * 9 + 1)); d = [sweep(P, r, r * .74, seg=24, up=nrm, rect=box('quiver'), power=2.2, cap=(True, False), turn=-np.pi / 2)]
    # rolled rim, dark inside
    Pi = QB + np.outer([.978, .990, 1.002, 1.003, .996, .92, .84], QT - QB); rr = r[-1]; q = sweep(Pi, rr * np.array([1.02, 1.055, 1.045, .97, .925, .89, .86]), rr * .74 * np.array([1.03, 1.075, 1.06, .96, .91, .87, .84]), seg=24, up=nrm, rect=box('rim'), power=2.2); V = q['v'].reshape(7, 25, 3); N = grid_normals(V, True); N *= np.sign((N[0] * (V[0] - Pi[0])).sum()); q['n'] = N.reshape(-1, 3); d.append(orient(q))
    disc = QB + (QT - QB) * .86; a = np.linspace(0, 6.2832, 25)[:-1]; ring = disc + np.outer(np.cos(a) * .042, side) + np.outer(np.sin(a) * .031, nrm); rc = box('rim'); d.append(orient(dict(v=np.r_[ring, disc[None]], n=np.repeat(AX[None], 25, 0), uv=np.repeat([[(rc[0] + rc[2]) / 2, (rc[1] + rc[3]) / 2]], 25, 0) + np.r_[np.c_[np.cos(a), np.sin(a)] * .01, [[0, 0]]], f=np.array([(i, (i + 1) % 24, 24) for i in range(24)]))))
    # end cap: a sewn-on disc with a raised edge
    a = np.linspace(0, 2 * np.pi, 25); d.append(strip(np.array([ell(.028, x, .0004) for x in a]), np.repeat(AX[None], 25, 0), np.array([en(.028, x) for x in a]), .020, .0022, box('keeper'), s=np.linspace(0, 1, 25), nx=2, back=False)); metal = []
    # two bands; each holds a tab with a ring on the upper edge, the strap ends hang in these rings
    for tb in (.30, .84):
        d.append(strip(np.array([ell(tb, x, .0003) for x in a]), np.repeat(AX[None], 25, 0), np.array([en(tb, x) for x in a]), .027, .0024, box('band'), s=np.linspace(0, .95, 25), nx=3, back=False))
        z0 = -.48; e0 = ell(tb, z0); sd = unit(side * .93 - nrm * .36); nr = np.cross(sd, AX); nr = nr * np.sign(nr @ nrm); R, tube = .0165, .0024; bar = e0 + sd * .0105; rho = tube + .0004; c = bar + sd * R; RINGS.append(np.stack([c, sd, nr, AX, [R, tube, 0]]))       # the ring sits on the side of the edge that faces the back
        aa = np.linspace(1.10, z0 + .10, 8); top = [ell(tb, x, .0027) for x in aa]; tn = [en(tb, x) for x in aa]; th = np.linspace(np.pi / 2, -np.pi / 2, 7); lo = [bar + rho * (np.cos(x) * sd + np.sin(x) * nr) for x in th]; ln = [np.cos(x) * sd + np.sin(x) * nr for x in th]; bot = [ell(tb, z0 - x, .0027) for x in (.10, .28, .48)]; bn = [en(tb, z0 - x) for x in (.10, .28, .48)]
        C = np.array(top + lo + bot); N = unit(np.array(tn + ln + bn)); w = np.r_[.012, .017, np.full(len(C) - 2, .019)]; d.append(strip(C, np.repeat(AX[None], len(C), 0), N, w, .0024, box('tab'), s=np.linspace(0, .42, len(C)), nx=3, back=True))
        q = np.linspace(0, 2 * np.pi, 25)[:-1]; metal.append(rim(c + np.outer(np.cos(q) * R, sd) + np.outer(np.sin(q) * R, AX), nr, tube, seg=8, rect=box('metal')))
        for x in (.88, .30):
            for y in (-.0050, .0050) if x < .5 else (0,): p = ell(tb, x, .0049) + AX * y; metal.append(bead(p, .0026, box('metal'), 8, 4, axis=en(tb, x), squash=.5))
        for x in np.linspace(0, 2 * np.pi, 9)[2:-1]: metal.append(bead(ell(tb, x, .0025), .0021, box('metal'), 7, 4, axis=en(tb, x), squash=.45)) if abs(((x + np.pi) % (2 * np.pi)) - np.pi) > .9 else None
    # arrows: nocks up, spread a little, different heights
    ar = []; base = arrow(True, seg=6, cut=.36); slots = [(0, 0), (.022, .008), (-.022, .006), (.010, -.014), (-.012, -.013), (.030, -.008), (-.031, -.007), (.004, .016)]
    for i, (u, w) in enumerate(slots):
        top = QT + AX * rng.uniform(.130, .200) + side * (u * 1.25 + rng.normal(0, .003)) + nrm * (w * 1.1 + rng.normal(0, .002)) + side * rng.normal(0, .010); low = QT - AX * .10 + side * u * .95 + nrm * w * .95; dirv = unit(low - top); a = rng.uniform(0, 6.28); e1 = unit(np.cross(dirv, [0, 0, 1.])); e2 = np.cross(dirv, e1); X = np.cos(a) * e1 + np.sin(a) * e2; Y = np.cross(dirv, X); ar.append(xform(base, np.stack([X, Y, dirv], 1), top))
    return merge(d), merge(metal), merge(ar)
ql, qm, qa = quiver()
for k, d in dict(bow=bow, string=string, arrow=arr, quiver_leather=ql, quiver_metal=qm, quiver_arrows=qa).items(): print(k, len(d['f']), d['v'].min(0).round(3), d['v'].max(0).round(3))
np.savez(f'{WORK}/gear.npz', **{f'{k}.{q}': x for k, d in dict(bow=bow, string=string, arrow=arr, quiver_leather=ql, quiver_metal=qm, quiver_arrows=qa).items() for q, x in d.items()}, rings=np.array(RINGS))
if __name__ == '__main__':
    m = dict(color=f'{WORK}/gear_color.png', normal=f'{WORK}/gear_normal.png', orm=f'{WORK}/gear_orm.png', metal=1.); off = lambda d, t: xform(d, t=np.array(t))
    quick(f'{WORK}/v_gear.glb', [('bow', off(bow, (.35, 1.2, 0)), m), ('string', off(string, (.35, 1.2, 0)), m), ('arrow', xform(arr, axis_rot(np.array([1., 0, 0]), np.pi / 2)[0], (.45, 1.5, 0)), m), ('ql', ql, m), ('qm', qm, m), ('qa', qa, m)])

"""Upper robe: crossed fronts, back and wide sleeves cut as flat panels, placed round the body and draped. The armhole ends high under the
arm; from there the sleeve widens to a hanging lower edge."""
from clothlib import *
T = skeleton()[2]; J = lambda n: T[n][:3, 3]
H = float(os.environ.get('ROBE_H', .0105)); A0, A1 = J('upperarm_l'), J('lowerarm_l'); arm = unit(A1 - A0)
# ------------------------------------------------- pattern (u across, v down, metres; +u is his left)
NK, SW, UE, VW, SB = .072, .238, .436, .376, .268                                                    # neck half width, side seam, sleeve end, waist, sleeve depth
slope = lambda u: .070 * np.clip((u - NK) / .12, 0, 1) + .36 * np.clip(u - .19, 0, 1)                 # shoulder + sleeve pitch (shallower than the arm: slack under the arm)
AH = slope(SW) + .152                                                                                # armpit
top = np.array([[u, slope(u)] for u in np.linspace(NK, UE, 24)]); E_ = [UE + .004, slope(UE) + SB - .016]; end = np.array([[UE, slope(UE)], E_])
under = spline([E_, [UE - .016, slope(UE - .016) + SB - .002], [SW + .125, slope(SW + .125) + .250], [SW + .066, slope(SW + .066) + .200], [SW + .030, AH + .010], [SW + .009, AH + .012], [SW, AH + .034]], 26); VB = VW + .045
side = np.array([[SW, under[-1][1]], [SW - .012, VB]]); f2 = lambda p: np.asarray(p) * [1, -1]; mir = lambda p: np.asarray(p)[::-1] * [-1, 1]
neck_b = spline([[NK, 0], [.045, .016], [0, .022], [-.045, .016], [-NK, 0]], 14); X0 = -.125                # where the overlap meets the sash
neck_f = spline([[X0, VB], [-.080, .315], [-.008, .175], [.046, .060], [NK, 0]], 40); NR = f2(neck_f) * [-1, 1]; wb = SW - .012
def panels():
    back = Panel('back', [('topL', f2(top)[::-1]), ('neck', f2(neck_b)), ('topR', f2(mir(top))[::-1]), ('endR', f2(mir(end))[::-1]), ('underR', f2(mir(under))[::-1]), ('sideR', f2(mir(side))[::-1]), ('waist', f2(np.array([[-wb, VB], [wb, VB]]))), ('sideL', f2(side)[::-1]), ('underL', f2(under)[::-1]), ('endL', f2(end)[::-1])], H, .024)
    fl = Panel('frontL', [('topL', f2(top)[::-1]), ('neck', f2(neck_f)[::-1]), ('waist', f2(np.array([[X0, VB], [wb, VB]]))), ('sideL', f2(side)[::-1]), ('underL', f2(under)[::-1]), ('endL', f2(end)[::-1])], H, .024)
    fr = Panel('frontR', [('topR', f2(mir(top))[::-1]), ('endR', f2(mir(end))[::-1]), ('underR', f2(mir(under))[::-1]), ('sideR', f2(mir(side))[::-1]), ('waist', f2(np.array([[-wb, VB], [-X0, VB]]))), ('neck', NR)], H, .024)
    return [back, fl, fr]
SEAMS = [((i, e + s), (0, e + s), False) for i, s in ((1, 'L'), (2, 'R')) for e in ('top', 'under', 'side')]
def armhole(pat):
    """signed distance (m) from the armhole line in the pattern, + = sleeve. Below the underarm point everything belongs to the torso"""
    au = abs(pat[:, 0]); d = -pat[:, 1] - slope(au); du = AH - slope(SW); return au - np.interp(d, [0, du * .7, du, du + .035, du + .3], [.206, .236, .252, .300, .420])


# ------------------------------------------------- 3-D placement
fold = spline([[NK, 1.468, -.020], [.120, 1.440, -.012], [.178, 1.408, .004], [.233, 1.368, .005], [.280, 1.342, .009], [.325, 1.314, .018], [.365, 1.284, .032], [.400, 1.257, .046]], 60)
fs = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fold, axis=0), axis=1))]; ul = np.linspace(0, UE, 200); arc = np.r_[0, np.cumsum(np.hypot(np.diff(ul), np.diff(slope(ul))))]
NECK3 = np.array([[NK, 1.468, -.020], [.069, 1.447, .014], [.050, 1.402, .066], [.010, 1.318, .100], [-.042, 1.215, .112], [-.090, 1.115, .104], [-.110, 1.060, .096]])
def place(uv, sd, layer):
    """sd +1 front, -1 back; layer: extra offset for overlapping sheets"""
    u, v = uv[:, 0], -uv[:, 1]; s = np.sign(u) + (u == 0); au = abs(u); d = np.maximum(v - np.interp(au, ul, slope(ul)), 0)
    t = np.interp(au, ul, arc) - np.interp(NK, ul, arc); P = np.stack([np.interp(np.maximum(t, 0), fs, fold[:, k]) for k in range(3)], 1); P[:, 0] = np.where(au < NK, au, P[:, 0])
    wt = smoothstep(.175, .270, au); bt = .128 * np.clip(1 - (au / .27) ** 2.6, 0, 1) ** .5 * np.clip(d / .12, 0, 1) ** .5 + .004; q = np.clip(d / .230, 0, 1); bs = .082 * np.sqrt(np.clip(1 - (2 * q ** .8 - 1) ** 2, 0, 1)) + .003
    bz = bt * (1 - wt) + bs * wt; P[:, 1] -= d * (1 - .06 * wt); P[:, 2] += sd * bz; P[:, 0] *= s
    k = smoothstep(VW - .13, VW, v) * (au <= SW + .01); a = np.where(sd > 0, u / SW * (np.pi / 2), np.pi - u / SW * (np.pi / 2)); rnd = .004 * np.sin(u * 95) + .003 * np.sin(u * 163 + 1)
    W = np.stack([(.149 + rnd) * np.sin(a), 1.108 - (v - (VW - .010)) * .9, (.104 + rnd) * np.cos(a) + .008], 1); P = P * (1 - k[:, None]) + W * k[:, None]; P[:, 2] += sd * layer; return P
def axis_near(c):
    a = c.copy(); s = np.sign(c[:, 0]); far = abs(c[:, 0]) > .21; o = np.c_[c[:, 0] * .4, c[:, 1], np.zeros(len(c))]
    t = np.clip(((np.c_[abs(c[:, 0]), c[:, 1:]] - A0) @ arm), 0, .24); q = A0 + np.outer(t, arm) - [0, .06, 0]; q[:, 0] *= s; o[far] = q[far]; return o
def garment(place3d=True):
    P = panels(); xs = [place(P[0].uv, -1, .0), place(P[1].uv, 1, .010), place(P[2].uv, 1, -.002)]; fix_winding(P, xs, axis_near); return Garment(P, SEAMS), xs
def neckline(G, xs, BT):
    """exact neckline on the chest and round the neck; returns pins"""
    pin = [np.zeros(len(p.uv)) for p in G.P]
    for i, sg in ((1, 1), (2, -1)):
        P = G.P[i]; ids = P.ids['neck'] if sg > 0 else P.ids['neck'][::-1]; ids = sorted(ids, key=lambda k: P.uv[k][1])[::-1]; c = spline(NECK3 * [sg, 1, 1], 200); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P.uv[ids], axis=0), axis=1))]; c = np.stack([np.interp(L / L[-1], np.linspace(0, 1, 200), c[:, k]) for k in range(3)], 1)
        for q, k in zip(c, ids):
            h = BT.find_nearest(Vector(q)); n = np.array(h[1]); g = .014 if sg > 0 else .007; xs[i][k] = np.array(h[0]) + n * max(g, (q - np.array(h[0])) @ n if q[1] > 1.43 else g); pin[i][k] = 1
    P = G.P[0]; ids = P.ids['neck']; c = spline([[NK, 1.468, -.020], [.052, 1.476, -.050], [0, 1.480, -.070], [-.052, 1.476, -.050], [-NK, 1.468, -.020]], len(ids)); xs[0][ids] = c if P.uv[ids[0]][0] > 0 else c[::-1]; pin[0][ids] = 1
    for i, P in enumerate(G.P): pin[i][-P.uv[:, 1] > VW - .004] = 1
    return pin
if __name__ == '__main__':
    bv, bf, BODY = body(); up = BODY[:, 1] > .98; cv, cf = decimate(BODY, bf, 6500, up & (BODY[:, 1] < 1.56) & (abs(BODY[:, 0]) < .42)); sv, sf = load_sim('sleeves'); sf = sf[(abs(sv[:, 0]) > .325)[sf].all(1)]
    G, xs = garment(); pin = G.pack(neckline(G, xs, bvh(cv, cf))) > .3; X = G.pack(xs)
    near = np.where((abs(X[:, 0]) > .2))[0]; X = outward(X, bvh(cv, cf), .006)
    quick(f'{WORK}/v_robe0.glb', [('r', dict(v=X, f=G.F), dict(base=(.1, .14, .11, 1), double=True)), ('s', dict(v=sv, f=sf), (.6, .5, .4)), ('b', dict(v=cv, f=cf), (.6, .45, .36))])
    Y = simulate(X, G.F, rest=G.R, pin=pin * 1., colliders=[(cv, cf, .003), (sv, sf, .004)], frames=int(os.environ.get('FR', 50)), mass=.24, tension=22, shear=6, bend=2.2, gap=.004, self_gap=.004, friction=6, quality=6, log='robe'); save_sim('robe', G, Y)
    quick(f'{WORK}/v_robe.glb', [('r', dict(v=Y, f=G.F), dict(base=(.1, .14, .11, 1), double=True)), ('s', dict(v=sv, f=sf), dict(base=(.6, .5, .4, 1), double=True)), ('b', dict(v=bv, f=bf), (.6, .45, .36))])

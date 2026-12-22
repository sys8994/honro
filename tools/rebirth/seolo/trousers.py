"""Baggy trousers: one panel per leg (outer side in the middle), inseam and rise welded, bloused over the boot shaft."""
from clothlib import *
T = skeleton()[2]; J = lambda n: T[n][:3, 3]
H = .0125; YT, YC, YB = 1.075, .800, .300                          # waist, crotch, gather at the calf
leg_c = lambda y: np.stack([np.interp(y, [.0, .07, .30, .50, .80, .943], [.186, .183, .168, .146, .118, .105]), np.interp(y, [0, .07, .30, .50, .80, .943], [.004, .000, -.012, -.002, -.006, -.012])], -1)
WL = lambda v: np.interp(v, [0, .10, .20, .42, .58, .72, .82, .925], [.215, .240, .320, .345, .385, .390, .370, .260])  # half width at distance v below the waist
VT, VC, VB = 0., .29, .925                                        # pattern lengths: longer than the leg so that the cloth blouses
def panel(side):
    v = np.linspace(VC, VB, 30); vr = np.linspace(VT, VC, 14); rise = np.interp(vr, [0, .12, .20, .25, VC], [.215, .236, .256, .286, WL(VC)])
    R = np.r_[np.c_[rise, -vr], np.c_[WL(v), -v][1:]]
    s = [('inB', np.c_[-WL(v), -v]), ('hem', np.array([[-WL(VB), -VB], [WL(VB), -VB]])), ('inF', np.c_[WL(v), -v][::-1]), ('riseF', np.c_[rise, -vr][::-1]), ('waist', np.array([[rise[0], 0], [-rise[0], 0]])), ('riseB', np.c_[-rise, -vr])]
    return Panel('legL' if side > 0 else 'legR', s, H, .030), rise, vr
def place(p, side, rise, vr):
    u, v = p.uv[:, 0], -p.uv[:, 1]; y = np.where(v < VC, YT - (YT - YC) * v / VC, YC - (YC - YB) * (v - VC) / (VB - VC)); half = np.where(v < VC, np.interp(v, vr, rise), WL(v)); q = u / half
    c = leg_c(y); r = np.interp(y, [.28, .32, .40, .50, .62, .80], [.060, .074, .110, .118, .116, .110]); a = q * np.pi; A = np.stack([c[:, 0] + r * np.cos(a), y, c[:, 1] + r * np.sin(a)], 1); A[:, 0] = np.maximum(A[:, 0], .002)
    b = q * np.pi / 2; rx = np.interp(y, [.80, .90, 1.0, 1.08], [.220, .200, .170, .150]); rz = np.interp(y, [.80, .90, 1.0, 1.08], [.145, .146, .122, .104]); B = np.stack([rx * np.cos(b), y, np.interp(y, [.85, 1.0], [-.010, .006]) + rz * np.sin(b)], 1)
    w = smoothstep(YC, YC + .10, y)[:, None]; X = A * (1 - w) + B * w
    rng = np.random.default_rng(5 if side > 0 else 9); X += unit(X - np.c_[c[:, 0] * 1., y, c[:, 1]]) * (.006 * np.sin(u * 46 + v * 6 + rng.uniform(0, 6)) * smoothstep(.02, .2, v))[:, None] ; X[:, 0] *= side; return X
def garment():
    L, rise, vr = panel(1); R, _, _ = panel(-1); return Garment([L, R], [((0, 'inB'), (0, 'inF'), True), ((1, 'inB'), (1, 'inF'), True), ((0, 'riseF'), (1, 'riseF'), False), ((0, 'riseB'), (1, 'riseB'), False)]), rise, vr
if __name__ == '__main__':
    bv, bf, BODY = body(); cv, cf = decimate(BODY, bf, 5000, (BODY[:, 1] > .0) & (BODY[:, 1] < 1.15) & (abs(BODY[:, 0]) < .27)); cv = cv + normals(cv, cf) * np.interp(cv[:, 1], [.0, .30, .36], [.012, .012, 0])[:, None]
    G, rise, vr = garment(); xs = [place(p, s, rise, vr) for p, s in zip(G.P, (1, -1))]; fix_winding(G.P, xs, lambda c: np.c_[np.sign(c[:, 0]) * .13, c[:, 1], c[:, 2] * 0]); G = Garment(G.P, [((0, 'inB'), (0, 'inF'), True), ((1, 'inB'), (1, 'inF'), True), ((0, 'riseF'), (1, 'riseF'), False), ((0, 'riseB'), (1, 'riseB'), False)])
    X = outward(G.pack(xs), bvh(cv, cf), .006); X = X; pin = G.pack([((-p.uv[:, 1] < .012) | (-p.uv[:, 1] > VB - .012)).astype(float) for p in G.P]) > .5
    Y = simulate(X, G.F, rest=G.R, pin=pin * 1., colliders=[(cv, cf, .003)], frames=int(os.environ.get('FR', 40)), mass=.30, tension=20, shear=6, bend=1.6, gap=.004, self_gap=.004, quality=6, log='trousers'); save_sim('trousers', G, Y)
    quick(f'{WORK}/v_tr.glb', [('r', dict(v=Y, f=G.F), dict(base=(.05, .045, .04, 1), double=True)), ('b', dict(v=bv, f=bf), (.6, .45, .36))])

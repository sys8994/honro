"""Ivory under-sleeves: wide tubes pushed up over the elbow, bunched and gathered on the forearm."""
from clothlib import *
T = skeleton()[2]; J = lambda n: T[n][:3, 3]; A0, A1, A2 = J('upperarm_l'), J('lowerarm_l'), J('hand_l')
H = .0095; HW, LEN = .185, .375                                    # half circumference, cloth length (path is only ~.24)
PATH = np.array([A0 + (A1 - A0) * .42, A0 + (A1 - A0) * .75, A1 + [0, .000, 0], A1 + (A2 - A1) * .22, A1 + (A2 - A1) * .385])
def panel(side):
    t = np.linspace(0, 1, 34); w = np.interp(t, [0, .5, .8, 1], [HW, HW * 1.08, HW, HW * .84]); v = -t * LEN
    return Panel('usL' if side > 0 else 'usR', [('a', np.c_[-w, v]), ('cuff', np.array([[-w[-1], v[-1]], [w[-1], v[-1]]])), ('b', np.c_[w, v][::-1]), ('top', np.array([[w[0], 0], [-w[0], 0]]))], H, .021)
def place(p, side):
    q = spline(PATH, 60); s = np.linspace(0, 1, 60); t = np.clip(-p.uv[:, 1] / LEN, 0, 1); C = np.stack([np.interp(t, s, q[:, k]) for k in range(3)], 1); Tn = np.gradient(q, axis=0); Tn = unit(np.stack([np.interp(t, s, Tn[:, k]) for k in range(3)], 1))
    w = np.interp(t, [0, .5, .8, 1], [HW, HW * 1.08, HW, HW * .84]); a = p.uv[:, 0] / w * np.pi; up = np.array([0, 1., 0]); A = unit(up - Tn * (Tn @ up)[:, None]); B = np.cross(Tn, A); r = np.interp(t, [0, .10, .5, .86, .97, 1], [.060, .066, .078, .066, .044, .042]); drop = np.interp(t, [0, .5, 1], [.012, .026, 0])
    ph = 1.3 * side; X = C + A * (np.cos(a) * r)[:, None] + B * (np.sin(a) * r * .92)[:, None] + Tn * (.006 * np.sin(a * 3 + t * 9 + ph))[:, None]; X[:, 1] -= drop; X += A * (.004 * np.sin(t * 40 + ph + 2 * np.sin(a)))[:, None]; X[:, 0] *= side; return X
SEAMS = [((0, 'a'), (0, 'b'), True), ((1, 'a'), (1, 'b'), True)]
def axis_near(c):
    q = spline(PATH, 60); m = np.abs(c) * [1, 0, 0] + c * [0, 1, 1]; k = np.linalg.norm(m[:, None] - q[None], axis=2).argmin(1); o = q[k].copy(); o[:, 0] *= np.sign(c[:, 0]); return o
def garment():
    P = [panel(1), panel(-1)]; xs = [place(p, s) for p, s in zip(P, (1, -1))]; fix_winding(P, xs, axis_near); return Garment(P, SEAMS), xs
if __name__ == '__main__':
    bv, bf, BODY = body(); arm = (BODY[:, 1] > .95) & (BODY[:, 1] < 1.45) & (abs(BODY[:, 0]) > .12); cv, cf = decimate(BODY, bf, 4000, arm)
    G, xs = garment(); X = outward(G.pack(xs), bvh(cv, cf), .005); pin = G.pack([((-p.uv[:, 1] < .012) | (-p.uv[:, 1] > LEN - .012)).astype(float) for p in G.P]) > .5
    Y = simulate(X, G.F, rest=G.R, pin=pin * 1., colliders=[(cv, cf, .003)], frames=int(os.environ.get('FR', 45)), mass=.16, tension=18, shear=5, bend=.7, gap=.004, self_gap=.0035, quality=6, log='sleeves'); save_sim('sleeves', G, Y)
    quick(f'{WORK}/v_us.glb', [('r', dict(v=Y, f=G.F), dict(base=(.6, .52, .43, 1), double=True)), ('b', dict(v=bv, f=bf), (.6, .45, .36))])

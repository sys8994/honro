"""Ivory under-sleeves: closed tubes pushed up round the elbow and rolled into three soft uneven folds. The rim turns inwards and ends
inside the forearm, so there is never an opening between cloth and arm. Modelled directly (no simulation) on the measured arm surface."""
from clothlib import *
from scipy.ndimage import gaussian_filter
T = skeleton()[2]; J = lambda n: T[n][:3, 3]; A0, A1, A2 = J('upperarm_l'), J('lowerarm_l'), J('hand_l')
HW, T0, FORE = .185, .50, .092                                                     # half circumference in the pattern, start on the upper arm (share), length on the forearm
PATH = np.array([A0 + (A1 - A0) * T0, A0 + (A1 - A0) * .80, A1 + [0, .000, 0], A1 + (A2 - A1) * .16, A1 + (A2 - A1) * (FORE / .2532)])
Q = spline(PATH, 120); QS = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; CL = QS[-1]; ELBOW = QS[np.linalg.norm(Q - A1, axis=1).argmin()]
Qs = np.stack([gaussian_filter(Q[:, k], 9, mode='nearest') for k in range(3)], 1); TN = unit(np.gradient(Qs, axis=0)); UPV = np.array([0, 1., 0]); AX = unit(UPV - TN * (TN @ UPV)[:, None]); BX = np.cross(TN, AX)
ROLL = [(ELBOW + .004, .021, .015, .3), (ELBOW + .036, .019, .018, 2.1), (ELBOW + .066, .0165, .015, 4.0)]                      # centre along the arm, half width, height, phase
RIM = ELBOW + .078


def arm_radius(na=48):
    """distance from the centre line to the skin (his left arm), smoothed"""
    v, f, _ = body(); m = v[:, 0] > .20; tb = bvh(v, f[m[f].all(1)]); a = np.linspace(-np.pi, np.pi, na + 1)[:-1]; R = np.full((len(Q), na), np.nan)
    for i in range(0, len(Q), 2):
        for j, t in enumerate(a):
            h = tb.ray_cast(Vector(Q[i]), Vector(np.cos(t) * AX[i] + np.sin(t) * BX[i]), .075)
            if h[0] is not None: R[i, j] = h[3]
        R[i] = np.where(np.isnan(R[i]), np.nanmedian(R[i]), R[i])
    R[1::2] = (R[0:-1:2] + R[np.minimum(np.arange(2, len(Q) + 1, 2), len(Q) - 2)]) / 2 if len(Q) % 2 == 0 else R[0:-1:2]; return np.minimum(gaussian_filter(R, (5, 2), mode=('nearest', 'wrap')), .060)


_R = None
def surface(c, a, side):
    """point of the outer cloth at distance c along the centre line and angle a"""
    global _R
    if _R is None: _R = arm_radius()
    from scipy.ndimage import map_coordinates
    i = np.interp(c, QS, np.arange(len(Q))); arm = map_coordinates(_R, [i, ((a + np.pi) / (2 * np.pi) * _R.shape[1]) % _R.shape[1]], order=1, mode='grid-wrap')
    return i, arm


def cloth_height(c, a, ph):
    """how far the cloth stands off the arm; the upper end starts inside the arm, so it never shows through the robe"""
    sag = .5 - .5 * np.cos(a); base = np.interp(c, [0, .022, .040, ELBOW - .020, ELBOW + .03, RIM], [-.018, -.002, .009, .015, .015, .012]) + .006 * sag * smoothstep(.02, .08, c); h = base + 0
    for k, (c0, w, amp, p) in enumerate(ROLL):
        cc = c0 + .0045 * np.sin(a + p + ph) + .0028 * np.sin(2 * a + 1.7 * p + ph) + .0016 * np.sin(5 * a + 3 * p); w_ = w * (1 + .16 * np.sin(2 * a + p + 2 * ph)); A = amp * (1 + .22 * np.sin(a + 2 * p + ph) + .13 * np.sin(3 * a + p)); q = np.clip(1 - ((c - cc) / w_) ** 2, 0, 1); h = np.maximum(h, base - .003 + A * q ** .55)
    # soft drag folds that run obliquely over the rolls, and gathers above them
    fold = np.sin(7 * a + 60 * c + 1.4 * np.sin(2 * a + ph) + ph) * .5 + np.sin(11 * a - 85 * c + 1.1 * np.sin(3 * a + 2 * ph)) * .35 + .3 * np.sin(17 * a + 130 * c + ph); return h + .0017 * fold * smoothstep(.01, .06, c)


def profile(n=400):
    """distance along the arm and share of the height, by arc length: over the rolls, round the rim, back inside into the arm"""
    c1 = np.linspace(0, RIM, n); h1 = cloth_height(c1, np.full(n, 1.2), 0.); d = np.linspace(0, np.pi / 2, 40)[1:]; rim = .010; c = np.r_[c1, RIM + rim * np.sin(d), np.linspace(RIM + rim, RIM + rim * .4, 12)[1:]]; k = np.r_[np.ones(n), .42 + .58 * np.cos(d), np.linspace(.42, -.30, 12)[1:]]
    h = np.r_[h1, h1[-1] * k[n:]]; s = np.r_[0, np.cumsum(np.hypot(np.diff(c), np.diff(h)))]; return s, c, k
PS, PC, PK = profile(); LEN = PS[-1]


def grid_panel(name, nu, nv, rows=None):
    """regular strip: u across (-HW .. HW), v = - arc length"""
    u, v = np.linspace(-HW, HW, nu + 1), -(np.linspace(0, LEN, nv + 1) if rows is None else rows); nv = len(v) - 1; p = Panel.__new__(Panel); p.name, p.h, p.hlow, p.pos = name, LEN / nv, LEN / nv, None; m = nu + 1; p.uv = np.stack(np.broadcast_arrays(u[None], v[:, None]), 2).reshape(-1, 2)
    p.f = quads_to_tris(np.array([(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(nv) for j in range(nu)])); r = list(range(nv + 1)); p.ids = dict(a=[i * m for i in r], cuff=[nv * m + j for j in range(m)], b=[i * m + nu for i in r][::-1], top=list(range(nu, -1, -1))); p.segs = [(k, p.uv[p.ids[k]]) for k in ('a', 'cuff', 'b', 'top')]; return p


def low_panel(name): return grid_panel(name, 24, 0, np.r_[np.linspace(0, .068, 5)[:-1], np.linspace(.068, LEN - .012, 22), LEN])


def place(uv, side):
    s = np.clip(-uv[:, 1], 0, LEN); c, k = np.interp(s, PS, PC), np.interp(s, PS, PK); a = uv[:, 0] / HW * np.pi; i, arm = surface(np.minimum(c, CL), a, side); ph = 0. if side > 0 else 1.9; h = cloth_height(np.minimum(c, RIM), a, ph); r = arm + h * k
    L = lambda A_: np.stack([np.interp(i, np.arange(len(Q)), A_[:, q]) for q in range(3)], 1); X = L(Q) + L(TN) * np.maximum(c - CL, 0)[:, None] + (L(AX) * np.cos(a)[:, None] + L(BX) * np.sin(a)[:, None]) * r[:, None]; X[:, 0] *= side; return X


def along(p):
    """distance of any point along the centre line of its arm (elbow at ELBOW)"""
    q = np.c_[abs(p[:, 0]), p[:, 1:]]; from scipy.spatial import cKDTree; k = cKDTree(Q).query(q)[1]; return QS[k] + ((q - Q[k]) * TN[k]).sum(1)


SEAMS = [((0, 'a'), (0, 'b'), True), ((1, 'a'), (1, 'b'), True)]
def garment(nu=96, nv=110):
    P = [grid_panel('usL', nu, nv), grid_panel('usR', nu, nv)]; xs = [place(p.uv, s) for p, s in zip(P, (1, -1))]; fix_winding(P, xs, axis_near); return Garment(P, SEAMS), xs
def axis_near(c):
    m = np.c_[abs(c[:, 0]), c[:, 1:]]; k = np.linalg.norm(m[:, None] - Q[None], axis=2).argmin(1); o = Q[k].copy(); o[:, 0] *= np.sign(c[:, 0]); return o


if __name__ == '__main__':
    G, xs = garment(); Y = G.pack(xs); save_sim('sleeves', G, Y); print('path', round(CL, 3), 'elbow', round(ELBOW, 3), 'cloth length', round(LEN, 3), len(Y))
    bv, bf, BODY = body(); quick(f'{WORK}/v_us.glb', [('r', dict(v=Y, f=G.F), dict(base=(.6, .52, .43, 1), rough=.9, double=True)), ('b', dict(v=bv, f=bf), (.55, .38, .28))])

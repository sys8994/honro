"""Hair: a combed scalp shell, long curved locks that rise from an off-centre parting, side hair drawn back over the ears, a knot of
wound coils, nape strands, flyaways and lashes. Everything is laid on the final head surface; V runs root to tip. Output work/hair.npz"""
from common import *
import face, bpy
from hairtex import box
from mathutils.bvhtree import BVHTree
from mathutils import Vector
rng = np.random.default_rng(7)
b = np.load(f'{WORK}/body.npz'); hv = face.shape(b['v1']); q1 = b['q1']
sel = (hv[:, 1] > 1.36) & (abs(hv[:, 0]) < .2); Q = q1[sel[q1].all(1)]
TREE = BVHTree.FromPolygons([tuple(x) for x in hv.tolist()], Q.tolist())
C = np.array([0, 1.634, .004]); KN = np.array([.002, 1.7085, -.0660])       # skull centre, foot of the knot
UPV = np.array([0, 1., 0])


def near(p):
    h = TREE.find_nearest(Vector(p)); return np.array(h[0]), np.array(h[1])


def scalp(d):
    """point and normal of the skull in direction d from its centre (outermost hit)"""
    d = d / np.linalg.norm(d); h = TREE.ray_cast(Vector(C + d * .3), Vector(-d)); return (np.array(h[0]), np.array(h[1])) if h[0] else (C + d * .08, d)


def push(p, gap):
    c, n = near(p); s = (p - c) @ n
    return p + n * (gap - s) if s < gap else p


parts = []
TONE = [1.]                                                                  # value of the cards laid next (vertex shade): under layers dark, loose locks light


def card(pts, nrm, width, strip, nw=3, camber=.12, twist=0., tilt=0., flip=None, w_hair=None, u=(0, 1), v=(0, 1), soft=.55, end=.55):
    """ribbon along pts; nrm = outward hint per point"""
    pts = np.asarray(pts, float); n = len(pts); t = np.linspace(0, 1, n); T = unit(np.gradient(pts, axis=0)); N = np.asarray(nrm, float); N = unit(N - T * (N * T).sum(1, keepdims=True)); S = np.cross(T, N)
    a = tilt + twist * t; ca, sa = np.cos(a)[:, None], np.sin(a)[:, None]; S, N = S * ca + N * sa, N * ca - S * sa
    w = np.asarray(width(t) if callable(width) else np.full(n, width)) / 2; x = np.linspace(-1, 1, nw)
    P = pts[:, None] + S[:, None] * (x[None, :, None] * w[:, None, None]) - N[:, None] * ((x ** 2)[None, :, None] * w[:, None, None] * camber * 2)
    # shading normal: rounded across the lock, softened towards the skull volume
    Vn = unit(P - (C + np.array([0, -.01, 0]))); Nn = unit(N[:, None] + S[:, None] * (x[None, :, None] * .55)); Nn = unit(Nn * (1 - soft) + Vn * soft)
    bx = box(strip); uu = bx[0] + (bx[2] - bx[0]) * (u[0] + (u[1] - u[0]) * (x * .5 + .5)); vv = bx[3] + (bx[1] - bx[3]) * (v[0] + (v[1] - v[0]) * t)
    if flip if flip is not None else rng.random() < .5: uu = uu[::-1]
    UV = np.stack(np.broadcast_arrays(uu[None], vv[:, None]), 2)
    F = [(i * nw + j, (i + 1) * nw + j, (i + 1) * nw + j + 1, i * nw + j + 1) for i in range(n - 1) for j in range(nw - 1)]
    wh = np.zeros(n) if w_hair is None else np.clip(np.asarray(w_hair(t) if callable(w_hair) else np.full(n, w_hair)), 0, 1)
    parts.append(dict(v=P.reshape(-1, 3), n=Nn.reshape(-1, 3), uv=UV.reshape(-1, 2), f=quads_to_tris(np.array(F)), hair=np.repeat(wh, nw), t=np.repeat(t, nw), tone=np.repeat(TONE[0] * rng.uniform(.86, 1.) * (.62 + .38 * smoothstep(.0, .24, t)), nw)))            # roots lie in shade


def resample(p, n):
    p = np.real(np.asarray(p)).astype(float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; from scipy.interpolate import CubicSpline
    q = CubicSpline(s, p)(np.linspace(0, s[-1], 80)) if len(p) > 2 else p; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; t = np.linspace(0, s[-1], n); return np.stack([np.interp(t, s, q[:, k]) for k in range(3)], 1)


def hint(P, k=.5): return np.array([unit(near(x)[1] * k + unit(x - C) * (1 - k)) for x in P])


def lock(ctrl, w, strip, n=15, tip=.10, fat=.35, gap=.003, jit=0., twist=0., soft=.45, nw=3, camber=.28, v=(.05, 1), hair=None, sway=0., rw=.30):
    """tapered lock along a smooth curve through the control points; full at `fat` of its length, closing to `tip` of its width"""
    P = np.asarray(ctrl, float); P = P + np.cumsum(rng.normal(0, jit, P.shape), 0) * np.linspace(0, 1, len(P))[:, None]; P = resample(P, n); t = np.linspace(0, 1, n)
    if sway: d = unit(np.cross(np.gradient(P, axis=0), hint(P))); P = P + d * (sway * np.sin(rng.uniform(0, 6.3) + t * rng.uniform(3, 7)) * t)[:, None]
    P = np.array([push(p, gap) for p in P]); W = w * rng.uniform(.88, 1.12); prof = lambda t: W * np.where(t < fat, rw + (1 - rw) * smoothstep(0, fat, t), 1 - (1 - tip) * smoothstep(fat, 1., t) ** 1.25)
    card(P, hint(P), prof, strip, nw=nw, camber=camber, twist=twist, soft=soft, v=v, w_hair=hair)


# ---------------------------------------------------------------- hairline: from the front middle to the nape (his left side; mirrored)
HL = np.array([[.0, 1.6745, .080], [.018, 1.6755, .077], [.036, 1.6715, .069], [.050, 1.6625, .057], [.060, 1.6500, .044], [.0665, 1.6350, .034], [.0710, 1.6400, .018], [.0745, 1.6420, .002], [.0760, 1.6250, -.020], [.0730, 1.5950, -.032], [.0610, 1.5640, -.046], [.036, 1.5440, -.062], [.0, 1.5380, -.066]])
sH = np.r_[0, np.cumsum(np.linalg.norm(np.diff(HL, axis=0), axis=1))]; sH /= sH[-1]; hairline = lambda s: np.array([np.interp(abs(s), sH, HL[:, k]) for k in range(3)]) * [np.sign(s) if s else 1, 1, 1]
PART = .020                                                                   # the parting sits left of his nose


def comb(s, t, sag):
    """direction on the skull while combing from the hairline point s to the knot; the sides hang through a little before they rise"""
    d0 = unit(hairline(s) - C); d1 = unit(KN - C); a = np.arccos(np.clip(d0 @ d1, -1, 1)); t = np.atleast_1d(t)[:, None]; d = (np.sin((1 - t) * a) * d0 + np.sin(t * a) * d1) / np.sin(a); return unit(d + np.array([0, -1., -.25]) * sag * np.sin(np.pi * np.clip(t, 0, 1)) ** 1.2)


SAG = lambda s: .30 * np.interp(abs(s), [0, .12, .30, .48, .62, .85, 1], [0, .10, .55, .85, .55, .10, 0])
# 1. shell: an opaque combed layer that carries the volume and keeps the scalp hidden
ns, nt = 72, 9; vol = lambda t: .0022 + .0070 * np.sin(np.pi * np.clip(t, 0, 1) ** .62)
S_ = np.linspace(-1, 1, ns + 1); T_ = np.linspace(0, .97, nt); T0 = lambda s: .075 * np.exp(-((s - .03) / .075) ** 2); P = np.zeros((nt, ns + 1, 3)); bx = box('cap')
for j, s in enumerate(S_):
    top = np.interp(abs(s), [0, .25, .5, 1], [1.25, 1.1, .8, .75])
    for i, (t, d) in enumerate(zip(T_, comb(s, T0(s) + T_ * (1 - T0(s)), SAG(s)))): c, n = scalp(d); P[i, j] = c + unit(n + d) * vol(t) * top * (1 + .22 * np.sin(s * 57 + 1.5 * np.sin(s * 21)) * np.sin(np.pi * t))
g_ = (T_[:, None, None] - .80).clip(0) / .17; P = P * (1 - g_ ** 1.5) + (KN + unit(P - KN) * .014) * g_ ** 1.5
F = quads_to_tris(np.array([(i * (ns + 1) + j, (i + 1) * (ns + 1) + j, (i + 1) * (ns + 1) + j + 1, i * (ns + 1) + j + 1) for i in range(nt - 1) for j in range(ns)])); X = X_SHELL = P.reshape(-1, 3); Nm = normals(X, F); Nm *= np.sign((Nm * (X - C)).sum(1, keepdims=True)); uu = (np.linspace(0, 6, ns + 1) + 1) % 2; uu = abs(uu - 1); UV = np.stack(np.broadcast_arrays((bx[0] + (bx[2] - bx[0]) * uu)[None], (bx[3] + (bx[1] - bx[3]) * np.linspace(.02, .98, nt))[:, None]), 2)
parts.append(dict(v=X, n=unit(Nm + unit(X - C) * .6), uv=UV.reshape(-1, 2), f=F, hair=np.zeros(len(X)), t=np.repeat(T_, ns + 1), tone=np.full(len(X), .62)))


# 2. combed locks: long arcs over the shell with uneven lift
def layer(n, l0, l1, w0, w1, strips, smin=.52, at=None, start=0., stop=(.86, .99), wig=.035, seg=12):
    for k in range(n):
        s = smin + 2 * (1 - smin) * (k + rng.uniform(.1, .9)) / n; s = s if s < 1 else s - 2; s = s if at is None else rng.uniform(*at); a, b_ = start * rng.random(), rng.uniform(*stop); t = np.linspace(a, b_, seg); D = comb(s, t, SAG(s) * rng.uniform(.8, 1.25)); side = unit(np.cross(D[0], D[-1])); ph = rng.uniform(0, 6.28); h = rng.uniform(l0, l1); e = rng.uniform(.45, .75); q = np.linspace(0, 1, seg); Pt = []
        for i in range(seg): d = unit(D[i] + side * wig * np.sin(ph + q[i] * 3.6) * np.sin(np.pi * q[i])); c, nn = scalp(d); Pt.append(c + unit(nn + d) * (vol(t[i]) * np.interp(abs(s), [0, .25, .5, 1], [1.25, 1.1, .8, .75]) + .0008 + h * np.sin(np.pi * q[i] ** e)))
        Pt = np.array(Pt); g = np.clip((t - .84) / .16, 0, 1)[:, None] ** 1.4; Pt = Pt * (1 - g) + (KN + unit(Pt - KN) * .016) * g; W = rng.uniform(w0, w1)
        card(Pt, hint(Pt, .4), lambda x: W * np.clip(.40 + x * 3, 0, 1) * (1 - .60 * x ** 1.6), strips[rng.integers(len(strips))], camber=.30, twist=rng.normal(0, .12), soft=.35, v=(0, rng.uniform(.62, .80)))
TONE[0] = .74; layer(26, .0010, .0035, .022, .032, ['s0', 's1', 's3']); TONE[0] = .90; layer(18, .0025, .0070, .014, .022, ['s1', 's2', 's3', 's4'], start=.35, wig=.06); TONE[0] = 1.; layer(9, .0050, .0100, .007, .012, ['s5', 's2', 's6'], start=.4, wig=.09, seg=11)


# 3. the parted front: locks leave the parting, rise, arch over the brow and sweep to temple and cheekbone
def front(side, root, over, mid, end, w, strip, back=None, m=1, jit=.0016, **k):
    """root/over/mid/end in metres on his left side (mirrored by side); back: extra point past the ear"""
    ctrl = [root, over, mid, end] + ([back] if back is not None else [])
    for i in range(m): lock(np.array(ctrl, float) * [side, 1, 1], w * (1 if i == 0 else .62), strip if i == 0 else ['s5', 's4', 's6'][rng.integers(3)], jit=jit * (1 + i), sway=.0012 * (1 + i), twist=rng.normal(0, .22), hair=lambda t: .55 * t ** 2, **k)
R, L_ = -1, 1; p_ = -PART                                                       # on the right the root lies across the middle: negative "side" x
LOW = np.array([[.052, 1.6830, .0660], [.0790, 1.6500, .0300], [.0850, 1.6400, -.0080], [.0790, 1.6480, -.0480], [.0480, 1.6860, -.0800]]); HIGH = np.array([[.026, 1.7280, .0360], [.036, 1.7360, .0080], [.036, 1.7360, -.0150], [.028, 1.7300, -.0380], [.015, 1.7200, -.0560]])


def drape(side, q, w, strip, lift=0., jit=.0015):
    """one lock of the parted hair: up from the parting, down over the temple, past the ear and up again into the tie. q 0 lowest .. 1 over the crown"""
    x0 = PART if side > 0 else p_; r0 = np.array([x0, 1.690 + .020 * q, .0700 - .036 * q]); r1 = np.array([x0 + (.013 if side > 0 else .022), 1.7080 + .020 * q, .0740 - .036 * q]); M = LOW + (HIGH - LOW) * q ** .9; b_ = smoothstep(.35, .85, q); r1 = r1 * (1 - b_) + (r0 * .62 + M[1] * .38 + [0, .003, 0]) * b_; M[0] = M[0] * (1 - b_) + (r0 * .28 + M[1] * .72 + [0, .003, 0]) * b_; P = np.r_[[r0, r1], M, [KN * [side, 1, 1] + unit(np.array([.5 - .4 * q, .1, -.9 + 1.5 * q])) * .017]] * [side, 1, 1]
    P[1:-1] += unit(P[1:-1] - C) * lift + rng.normal(0, jit, (len(P) - 2, 3)); P[2:6, 0] += np.array([.013, .010, .006, .003]) * q * (side > 0); P = resample(P, 22); g = np.interp(np.linspace(0, 1, 22), [0, .12 + .16 * q, .5, .88, 1], [.0015, .0115 - .0025 * q, .0125, .0110, .0100]); P = np.array([push(p, k + lift * .6) for p, k in zip(P, g)]); W = w * rng.uniform(.9, 1.1); card(P, hint(P, .4), lambda t: W * np.clip(.12 + (5 - 2.2 * q) * t, 0, 1) * (1 - .62 * smoothstep(.62, 1, t)), strip, nw=2, camber=0, twist=rng.normal(0, .05), tilt=.14 * side, soft=.80, v=(.05, .70))
TONE[0] = .80
for side in (R, L_):
    for k in range(8): drape(side, .52 * (k + rng.uniform(-.2, .2)) / 7.5, .027, ['s0', 's1', 's3'][k % 3])
    TONE[0] = .95
    for k in range(7): drape(side, .50 * (k + rng.uniform(0, 1)) / 7., rng.uniform(.012, .018), ['s1', 's2', 's3', 's4'][rng.integers(4)], lift=rng.uniform(.002, .006), jit=.003)
    TONE[0] = .80


def crown(s, w, strip, h, wig, stop=1., seg=23, root=0.):
    """lock that leaves the hairline or the parting at s, rises at once and runs back over the crown in one long arc into the tie; it covers the roots of the parted hair"""
    t = np.linspace(root, stop, seg); D = comb(s, t, 0.); side = unit(np.cross(D[0], D[-1])); ph = rng.uniform(0, 6.28); Pt = []; q = np.linspace(0, 1, seg)
    for i in range(seg): d = unit(D[i] + side * wig * np.sin(ph + q[i] * 3.) * np.sin(np.pi * q[i])); c, nn = scalp(d); Pt.append(c + unit(nn + d) * (.0015 + (.0165 + h) * smoothstep(-.02, .22, q[i]) * (1 - .45 * smoothstep(.45, 1., q[i]))))
    Pt = np.array(Pt); g = np.clip((q - .80) / .20, 0, 1)[:, None] ** 1.4; Pt = Pt * (1 - g) + (KN + unit(Pt - KN) * .0165) * g; W = w * rng.uniform(.9, 1.1)
    card(Pt, hint(Pt, .35), lambda x: W * np.clip(.14 + x * 3.6, 0, 1) * (1 - .58 * smoothstep(.55, 1., x)), strip, nw=2, camber=0, twist=rng.normal(0, .03), tilt=.16, soft=.88, v=(.02, rng.uniform(.62, .78)))
TONE[0] = .84
for k, s in enumerate(np.linspace(-.30, .34, 17)): crown(s + rng.normal(0, .006), .026, ['s0', 's1', 's3'][k % 3], rng.uniform(0, .0004), .012)
TONE[0] = 1.
for k, s in enumerate(np.linspace(-.27, .31, 13)): crown(s + rng.normal(0, .012), rng.uniform(.012, .019), ['s1', 's2', 's3', 's4'][rng.integers(4)], rng.uniform(.0034, .0052), .040, root=rng.uniform(0, .12))
for k in range(3): crown(rng.uniform(-.24, .28), rng.uniform(.006, .009), ['s5', 's2', 's7'][k % 3], rng.uniform(.0058, .0080), .07, root=rng.uniform(.05, .25))
# broken forelocks: chunky pointed locks that part from the mass, uneven in length and width
R_ = dict(n=20, gap=.0045, tip=.04, fat=.30, rw=.22, nw=4)
front(R, [p_ + .001, 1.687, .074], [-.004, 1.7065, .0860], [.0100, 1.6720, .0950], [.0215, 1.6400, .0965], .0135, 's2', [.0205, 1.6120, .0975], **R_)       # over the inner brow
front(R, [p_ + .001, 1.688, .073], [.001, 1.7090, .0850], [.0260, 1.6740, .0900], [.0420, 1.6440, .0850], .0165, 's1', [.0475, 1.6190, .0760], **R_)       # temple side of the brow
front(R, [p_ + .003, 1.689, .072], [.004, 1.7120, .0820], [.0400, 1.6800, .0815], [.0600, 1.6420, .0665], .0190, 's2', [.0635, 1.5880, .0585], **R_)       # the long one, down to the cheekbone
front(R, [p_ + .003, 1.690, .071], [.008, 1.7150, .0780], [.0500, 1.6860, .0700], [.0730, 1.6420, .0480], .0190, 's1', [.0745, 1.6040, .0400], m=2, gap=.004)
front(R, [p_ + .002, 1.690, .071], [.010, 1.7170, .0760], [.0580, 1.6860, .0600], [.0800, 1.6350, .0310], .0170, 's3', [.0820, 1.5780, .0210], m=2, gap=.004)
front(L_, [PART - .001, 1.688, .074], [.0300, 1.7080, .0865], [.0400, 1.6800, .0905], [.0480, 1.6480, .0835], .0130, 's2', [.0500, 1.6260, .0755], **R_)
front(L_, [PART - .001, 1.689, .072], [.0340, 1.7130, .0830], [.0560, 1.6880, .0775], [.0690, 1.6430, .0590], .0190, 's1', [.0660, 1.5800, .0560], **R_)      # the long one beside his left eye
front(L_, [PART - .002, 1.690, .070], [.0360, 1.7160, .0790], [.0640, 1.6900, .0690], [.0790, 1.6400, .0420], .0190, 's2', [.0770, 1.5920, .0370], m=2, gap=.004)
front(L_, [PART - .001, 1.687, .075], [.0220, 1.7030, .0885], [.0190, 1.6800, .0955], [.0130, 1.6610, .0975], .0080, 's2', [.0090, 1.6480, .0980], **R_)      # short broken end over the forehead
# a few soft loose strands
THIN = [(R, [p_, 1.690, .072], [.008, 1.7140, .0840], [.050, 1.6810, .0790], [.0740, 1.6200, .0530], [.0790, 1.5600, .0420]), (R, [p_, 1.688, .074], [-.006, 1.7030, .0900], [.004, 1.6660, .0985], [.0080, 1.6420, .0985], [.0140, 1.6260, .0965]),
        (L_, [PART, 1.692, .070], [.038, 1.7190, .0820], [.072, 1.6920, .0710], [.0880, 1.6300, .0470], [.0840, 1.5560, .0420]), (L_, [PART, 1.688, .074], [.026, 1.7070, .0890], [.044, 1.6780, .0900], [.0590, 1.6350, .0760], [.0640, 1.5960, .0660])]
for sd, *pt in THIN: lock(np.array(pt) * [sd, 1, 1], rng.uniform(.0060, .0085), ['wisp0', 's7'][rng.integers(2)], n=20, tip=.5, gap=.0055, jit=.0020, twist=rng.normal(0, .3), sway=.0035, nw=2, camber=0, hair=lambda t: .75 * t ** 1.5)
# short soft hairs along forehead and temple break the edge of the shell
for s in np.r_[np.linspace(-.50, .50, 48), np.linspace(-.13, .17, 22)]:
    h = hairline(s + rng.normal(0, .006)); c, nn = scalp(h - C); up_ = unit(comb(s, .18, 0)[0] - comb(s, 0, 0)[0]); sd = np.sign(s) or 1.; f_ = rng.uniform(.010, .024); Pt = np.array([c - up_ * .003 + nn * .0008, c + up_ * f_ * .45 + nn * .0032, c + up_ * f_ + nn * .0052 + np.array([sd * .002, 0, 0])]); card(resample(Pt, 4)[::-1], hint(resample(Pt, 4)[::-1]), lambda t: .0080 * (1 - .75 * t), ['s2', 's6', 's5', 'wisp0'][rng.integers(4)], nw=2, camber=0, twist=rng.normal(0, .2), soft=.6, v=(.45, 1))
# 4. sideburns, strands over and behind the ears, nape
for sd in (1, -1):
    for i in range(7): z = .038 - .0030 * i; L = rng.uniform(.022, .042); lock(np.array([[.0665, 1.656, z], [.0735, 1.640, z + .001], [.0748, 1.640 - L * .5, z + .003], [.0738, 1.640 - L, z + .006]]) * [sd, 1, 1], rng.uniform(.006, .010), ['s5', 's2', 's6'][rng.integers(3)], n=8, gap=.0014, jit=.0008, twist=rng.normal(0, .2))
    TONE[0] = .95
    for i in range(3): y1 = 1.6440 - .0060 * i; lock(np.array([[.062, 1.676, .044 - .004 * i], [.0815, 1.656 - .002 * i, .022], [.0880, y1, .001], [.0865, y1 - .013, -.022], [.0745, y1 - .034 - .010 * i, -.037 - .003 * i]]) * [sd, 1, 1], [.0150, .0135, .0105][i], ['s1', 's2', 's2'][i], n=15, gap=.0030, jit=.0008, twist=rng.normal(0, .12), tip=.12)      # tucked over and behind the ear
    for i in range(26):                                                      # short flat hair along the hairline above and behind the ear
        q = rng.uniform(.27, .70); h = hairline(q); c, nn = scalp(h - C); e_ = unit(hairline(q + .02) - hairline(q - .02)); in_ = unit(comb(q, .15, 0)[0] - comb(q, 0, 0)[0]); L = rng.uniform(.012, .022); a_ = c + in_ * .007; b_ = a_ + (e_ * .55 * (1 if q > .34 else .3) - in_ * .75) * L; lock(np.array([a_ + nn * .003, a_ * .5 + b_ * .5 + nn * .0025, b_ + nn * .0008]) * [sd, 1, 1], rng.uniform(.006, .010), ['s6', 's5', 's2'][rng.integers(3)], n=5, gap=.0009, jit=.0004, nw=2, camber=0, tip=.3, soft=.6)
# nape: the hair is swept up into the knot; what is too short or has slipped out hangs in three uneven layers
def nape(x, y0, L, w, strip, curl, out=0., n=11, gap=.0022, tone=.9, sweep_=0., root=.0095):
    """tapered lock from the back hairline: x across (+ his left), y0 root height, L length, curl = sideways bend of the tip, out = distance from the neck at the tip"""
    TONE[0] = tone; t = np.linspace(0, 1, 6); X = x * (1 - .10 * t) + sweep_ * t + curl * t ** 2.2; Y = y0 - L * t; c0 = near(np.array([x, y0, -.16]))[0]; P = []
    for k in range(6):
        xr = np.clip(X[k], -.047, .047); h = TREE.ray_cast(Vector((xr, Y[k], -.25)), Vector((0, 0, 1))); z = h[0][2] if h[0] is not None and h[0][2] < .0 else -.03; g = gap + (root - gap) * (1 - smoothstep(0, .55, t[k])) + out * t[k] ** 1.5 + .023 * smoothstep(1.535, 1.508, Y[k]); P.append([X[k], Y[k], z - g])
    P = np.array(P); lock(P, w, strip, n=max(n - 1, 6), gap=min(gap, .003), jit=.0006, twist=rng.normal(0, .22), fat=.34, rw=.10, tip=.05, hair=lambda t: .35 * t, sway=.0008)
for i in range(26): x = rng.uniform(-.050, .050); nape(x, 1.553 + .20 * x * x / .05 + rng.uniform(-.004, .012), rng.uniform(.010, .040), rng.uniform(.006, .012), ['s6', 's5', 's2'][rng.integers(3)], rng.normal(-x * .10, .004), n=6, gap=.0010, tone=.72, root=.0030)
for x, y0, L, w, st, cu in ((-.049, 1.590, .058, .0150, 's1', .010), (-.036, 1.576, .068, .0135, 's2', -.007), (-.025, 1.584, .052, .0170, 's3', .008), (-.012, 1.572, .062, .0120, 's2', .009), (.001, 1.582, .050, .0160, 's1', -.007), (.013, 1.574, .076, .0135, 's2', .010), (.026, 1.586, .060, .0170, 's3', -.009), (.038, 1.576, .062, .0130, 's2', -.010), (.049, 1.592, .052, .0155, 's1', .006)): nape(x, y0, L, w, st, cu, .0030, tone=.86)
for x, y0, L, w, st, cu, ou in ((-.043, 1.580, .098, .0105, 's2', .016, .008), (-.019, 1.568, .080, .0085, 's5', -.012, .006), (.020, 1.572, .104, .0110, 's2', -.014, .010), (.034, 1.574, .076, .0075, 's5', .013, .005), (.047, 1.590, .116, .0100, 's2', .012, .009), (-.053, 1.592, .072, .0080, 's2', -.010, .006), (.004, 1.566, .070, .0060, 's7', .013, .008)): nape(x, y0, L, w, st, cu, ou, n=15, gap=.0040, tone=1.)
for sd, ls in ((1, ((.0740, 1.634, .066, .0130, 's2'), (.0735, 1.618, .098, .0120, 's1'), (.0720, 1.600, .052, .0140, 's3'), (.0690, 1.590, .082, .0100, 's2'), (.0650, 1.580, .040, .0120, 's5'))), (-1, ((.0740, 1.630, .088, .0120, 's2'), (.0730, 1.612, .058, .0140, 's1'), (.0710, 1.600, .104, .0110, 's2'), (.0670, 1.586, .046, .0130, 's3'), (.0640, 1.578, .070, .0085, 's5')))):
    for i, (x0, y0, L, w, st) in enumerate(ls):                                  # behind the ears
        z0 = -.030 - .0052 * i; TONE[0] = .98; b_ = rng.normal(0, .004); lock(np.array([[x0, y0, z0 - .004], [x0 + .004, y0 - L * .30, z0 - .004], [x0 - .002 - .0015 * i, y0 - L * .66, z0 - .003 + b_], [x0 - .008 - .0030 * i + b_, y0 - L, z0 + .004 + 2 * b_]]) * [sd, 1, 1], w, st, n=13, gap=.0030, jit=.0010, twist=rng.normal(0, .2), sway=.002, fat=.32, rw=.10, tip=.05, hair=lambda t: .5 * t)
TONE[0] = 1.

# 5. knot: thick coils wound over each other round a low, slightly tilted axis
AX = unit(np.array([.04, 1., -.52])); E1 = unit(np.cross(AX, [0, 0, 1.])); E2 = np.cross(AX, E1); BC = KN + AX * .0300; hw = lambda t: np.full_like(t, .75)
def coil(P, r, strip='cap', seg=10, u0=0., turn=1.2, flat=.80, vr=(0, 1)):
    """closed strand bundle along P with a spiral lay; r radius profile"""
    n = len(P); T = unit(np.gradient(P, axis=0)); O = unit(P - BC); O = unit(O - T * (O * T).sum(1, keepdims=True)); B = np.cross(T, O); t = np.linspace(0, 1, n); a = np.linspace(0, 2 * np.pi, seg + 1); rr = r(t)[:, None] * (1 + .07 * np.sin(3 * a[None] + 9 * t[:, None])); Nn = np.cos(a)[None, :, None] * O[:, None] + np.sin(a)[None, :, None] * B[:, None]
    X = P[:, None] + np.cos(a)[None, :, None] * O[:, None] * (rr * flat)[..., None] + np.sin(a)[None, :, None] * B[:, None] * rr[..., None]; bx = box(strip); uu = (u0 + a[None] / 6.283 * .62 + turn * .25 * t[:, None]); uu = abs((uu + 1) % 2 - 1); UV = np.stack([bx[0] + (bx[2] - bx[0]) * uu, np.broadcast_to((bx[3] + (bx[1] - bx[3]) * (vr[0] + (vr[1] - vr[0]) * t))[:, None], uu.shape)], 2)
    F = np.array([(i * (seg + 1) + j, i * (seg + 1) + j + 1, (i + 1) * (seg + 1) + j + 1, (i + 1) * (seg + 1) + j) for i in range(n - 1) for j in range(seg)]); parts.append(dict(v=X.reshape(-1, 3), n=unit(Nn * .8 + unit(X - BC) * .35).reshape(-1, 3), uv=UV.reshape(-1, 2), f=quads_to_tris(F), hair=np.full(n * (seg + 1), .6), t=np.repeat(t, seg + 1)))
def ring_path(a0, turns, R, h0, h1, tx, tz, n=26, sq=1.):
    t = np.linspace(0, 1, n); a = a0 + turns * 6.283 * t; M = axis_rot(E1, tx)[0] @ axis_rot(E2, tz)[0]; r = R * (1 - .10 * np.cos(2 * a)); return BC + (np.outer(np.cos(a) * r * 1.10, E1) + np.outer(np.sin(a) * r, E2) + np.outer(h0 + (h1 - h0) * t, AX) * sq) @ M.T, t
COILS = [(.4, 1.02, .0280, -.0130, -.0090, .05, .10, .0165), (2.7, .98, .0265, .0010, .0060, -.20, .22, .0165), (4.6, .92, .0215, .0130, .0160, .34, -.18, .0150), (1.4, .80, .0140, .0195, .0205, -.30, -.35, .0140)]
for k, (a0, tn, R0, h0, h1, tx, tz, r0) in enumerate(COILS): P, t = ring_path(a0, tn, R0, h0, h1, tx, tz, 30 if k < 3 else 20); coil(P, lambda t, r0=r0: r0 * (.55 + .45 * np.sin(np.pi * np.clip(t, 0, 1)) ** .5), u0=k * .37, turn=1.4)
a = np.linspace(-.3, 1.05, 24) * np.pi; P = BC + np.outer(np.cos(a) * .0320, E2 * .9 + E1 * .35) + np.outer(np.sin(a) * .0285, AX) + np.outer(np.linspace(-.006, .010, 24), E1); coil(P, lambda t: .0130 * (.45 + .55 * np.sin(np.pi * t) ** .6), u0=.8, turn=1.)      # the last turn crosses over the top
for k in range(16):                                                             # strand cards that soften the coils
    a0, tn, R0, h0, h1, tx, tz, r0 = COILS[k % 4]; P, t = ring_path(a0 + rng.uniform(0, 6.3), rng.uniform(.28, .48), R0 + r0 * .84, h0 + rng.normal(0, .005), h1 + rng.normal(0, .005), tx + rng.normal(0, .08), tz + rng.normal(0, .08), 16); W = rng.uniform(.010, .017); card(P, unit(P - BC), lambda t: W * (.35 + .65 * np.sin(np.pi * np.clip(t * .9 + .05, 0, 1)) ** .7), ['s1', 's2', 's3'][rng.integers(3)], camber=.35, w_hair=hw, soft=.30)
for k in range(15):                                                             # ends that slip out of the knot and fall back
    a = rng.uniform(0, 6.283); el = rng.uniform(-.2, .75); d = unit(np.cos(a) * E1 + np.sin(a) * E2 + AX * el); q = BC + d * .036; tng = unit(np.cross(AX, d)) * (1 if k % 3 else -1); L = rng.uniform(.026, .062); dn = np.array([0, -1., -.35]); P = np.array([q, q + (d * .30 + tng * .62) * L * .4, q + (d * .50 + tng * .85) * L * .72 + dn * L * .16, q + (d * .55 + tng * .90) * L + dn * L * .52]); lock(P, rng.uniform(.0045, .0075), ['s2', 's5', 's7', 'wisp0'][rng.integers(4)], n=12, tip=.10, gap=.002, jit=.002, twist=rng.normal(0, .5), hair=lambda t: .75 + .25 * t)
for k in range(16):                                                             # hair gathered at the tie
    a = k / 16 * 6.283; o = np.cos(a) * E1 + np.sin(a) * E2; P = resample(np.array([KN + o * r + AX * h for r, h in ((.034, -.012), (.0235, -.004), (.0165, .001), (.0185, .008), (.027, .014))]), 7); card(P, np.array([unit(o + AX * .2)] * 7), .0145, ['s0', 's1'][k % 2], camber=.25, w_hair=lambda t: .2 + .4 * t, soft=.2, v=(.12, .62))
# 6. flyaways over the crown
for i in range(12):
    s = rng.uniform(-.8, .8); t = np.linspace(rng.uniform(.10, .45), rng.uniform(.75, 1.02), 8); D = comb(s, t, SAG(s)); a = rng.uniform(.004, .011); q = np.linspace(0, 1, 8); side = unit(np.cross(D[0], D[-1])); ph = rng.uniform(0, 6.3); Pt = np.array([(lambda c, n: c + n * (vol(tt) * 1.1 + .001 + a * np.sin(np.pi * min(1, x * .75 + .02)) ** .8))(*scalp(unit(d + side * .12 * np.sin(ph + 3 * x)))) for d, tt, x in zip(D, t, q)]); card(Pt, hint(Pt), .0050, ['s7', 'wisp1'][rng.integers(2)], nw=2, camber=0, twist=rng.normal(0, .6), soft=.4)

# 7. tie cord (three turns) ----------------------------------------------------------------
def tube(path, r, strip, seg=6, vs=1., w=0.):
    path = np.asarray(path); T = unit(np.gradient(path, axis=0)); ref = unit(np.cross(T, UPV) + 1e-5); B = np.cross(T, ref); a = np.linspace(0, 6.283, seg + 1); n = len(path)
    N = np.cos(a)[None, :, None] * ref[:, None] + np.sin(a)[None, :, None] * B[:, None]; P = path[:, None] + N * r; bx = box(strip)
    uu = bx[0] + (bx[2] - bx[0]) * np.linspace(.05, .95, seg + 1) * .3; vv = bx[3] + (bx[1] - bx[3]) * (np.abs(((np.linspace(0, vs, n) + 1) % 2) - 1)); UV = np.stack(np.broadcast_arrays(uu[None], vv[:, None]), 2)
    F = [(i * (seg + 1) + j, (i + 1) * (seg + 1) + j, (i + 1) * (seg + 1) + j + 1, i * (seg + 1) + j + 1) for i in range(n - 1) for j in range(seg)]
    parts.append(dict(v=P.reshape(-1, 3), n=N.reshape(-1, 3), uv=UV.reshape(-1, 2), f=quads_to_tris(np.array(F))[:, ::-1], hair=np.full(n * (seg + 1), w), t=np.zeros(n * (seg + 1))))
a = np.linspace(0, 6.283 * 2.6, 40); tube(KN + np.outer(np.cos(a), E1) * .0172 + np.outer(np.sin(a), E2) * .0172 + np.outer(np.linspace(-.0040, .0050, 40) + .0008 * np.sin(a * 1.3), AX), .0023, 'cord', seg=5, vs=3, w=.3)
for sg in (1, -1):    # two short tails
    p = KN - E2 * .018 + E1 * sg * .004; d = unit(-E2 + E1 * sg * .7 - AX * .3); Pt = [p]
    for i in range(8): d = unit(d * .75 + np.array([sg * .12, -1, -.1]) * .25); p = push(p + d * .0062, .012); Pt.append(p)
    tube(Pt, .0017, 'cord', seg=5, vs=.6, w=.5)

# 8. lashes: single tapered tufts rooted on the upper lid edge, longer and more swept towards the outer corner
e = np.load(f'{WORK}/eyes.npz'); bx = box('solid')
for sd, k in ((1, 'L'), (-1, 'R')):
    up, c = e['up' + k], face.EYE * [sd, 1, 1]; A = resample(up[2:-1], 60); v_, n_, f_ = [], [], []; r_ = np.random.default_rng(8)
    for t in np.linspace(.13, .97, 25):
        a0 = np.array([np.interp(t + r_.normal(0, .006), np.linspace(0, 1, 60), A[:, i]) for i in range(3)]); al = np.array([sd, 0, 0]); o = unit(unit(a0 - c) * [.5, 0, 1] + al * (-.10 + .75 * t + r_.normal(0, .10))); L = (.0023 + .0025 * np.sin(np.pi * (.12 + .70 * t)) ** 1.2) * r_.uniform(.85, 1.1); w = .00036 * r_.uniform(.8, 1.15); si = unit(np.cross([0, 1., 0], o)); q = np.array([0, .4, .75, 1.]); P = a0 - o * .0003 + np.outer(q * L * .92, o) + np.outer(-.0008 * np.sin(np.pi * q * .8) + .0016 * q ** 2.2, [0, 1., 0]); b = len(v_)
        for x, ww in zip(P[:3], (1., .8, .5)): v_ += [x - si * w * ww, x + si * w * ww]
        v_.append(P[3]); n_ += [unit(o * .5 + [0, .6, .4])] * 7; f_ += [(b, b + 1, b + 3), (b, b + 3, b + 2), (b + 2, b + 3, b + 5), (b + 2, b + 5, b + 4), (b + 4, b + 5, b + 6)]
    m_ = len(v_); parts.append(dict(v=np.array(v_), n=np.array(n_), uv=np.full((m_, 2), [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2]) + r_.uniform(-.004, .004, (m_, 2)), f=np.array(f_), hair=np.zeros(m_), t=np.zeros(m_), tone=np.full(m_, .55)))

V = {k: [] for k in ('v', 'n', 'uv', 'f', 'hair', 't', 'tone')}; o = 0
for p in parts:
    for k in V: V[k].append(p[k] + o if k == 'f' else p.get(k, np.full(len(p['v']), .92)) if k == 'tone' else p[k])
    o += len(p['v'])
V = {k: np.concatenate(x) for k, x in V.items()}; f = V['f']; x = V['v']; fl = (np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]) * V['n'][f].sum(1)).sum(1) < 0; f[fl] = f[fl][:, ::-1]; print('hair tris', len(V['f']), 'verts', o, 'cards', len(parts), V['v'].min(0).round(3), V['v'].max(0).round(3))
np.savez(f'{WORK}/hair.npz', shell=np.array([len(X_SHELL)]), **V)

"""Hair cards: swept-back scalp layers, messy topknot, split fringe, side locks, nape strands, flyaways, brows and lashes.
Every card is grown on the final head surface; V runs root to tip. Output work/hair.npz"""
from common import *
import face, bpy
from hairtex import box
from mathutils.bvhtree import BVHTree
from mathutils import Vector
rng = np.random.default_rng(7)
b = np.load(f'{WORK}/body.npz'); hv = face.shape(b['v1']); q1 = b['q1']
sel = (hv[:, 1] > 1.36) & (abs(hv[:, 0]) < .2); Q = q1[sel[q1].all(1)]
TREE = BVHTree.FromPolygons([tuple(x) for x in hv.tolist()], Q.tolist())
C = np.array([0, 1.634, .004]); KN = np.array([.003, 1.7265, -.050])       # skull centre, knot base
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


def card(pts, nrm, width, strip, nw=3, camber=.12, twist=0., flip=None, w_hair=None, u=(0, 1), v=(0, 1), soft=.55, end=.55):
    """ribbon along pts; nrm = outward hint per point"""
    pts = np.asarray(pts, float); n = len(pts); t = np.linspace(0, 1, n); T = unit(np.gradient(pts, axis=0)); N = np.asarray(nrm, float); N = unit(N - T * (N * T).sum(1, keepdims=True)); S = np.cross(T, N)
    a = twist * t; ca, sa = np.cos(a)[:, None], np.sin(a)[:, None]; S, N = S * ca + N * sa, N * ca - S * sa
    w = np.asarray(width(t) if callable(width) else np.full(n, width)) / 2; x = np.linspace(-1, 1, nw)
    P = pts[:, None] + S[:, None] * (x[None, :, None] * w[:, None, None]) - N[:, None] * ((x ** 2)[None, :, None] * w[:, None, None] * camber * 2)
    # shading normal: rounded across the lock, softened towards the skull volume
    Vn = unit(P - (C + np.array([0, -.01, 0]))); Nn = unit(N[:, None] + S[:, None] * (x[None, :, None] * .55)); Nn = unit(Nn * (1 - soft) + Vn * soft)
    bx = box(strip); uu = bx[0] + (bx[2] - bx[0]) * (u[0] + (u[1] - u[0]) * (x * .5 + .5)); vv = bx[3] + (bx[1] - bx[3]) * (v[0] + (v[1] - v[0]) * t)
    if flip if flip is not None else rng.random() < .5: uu = uu[::-1]
    UV = np.stack(np.broadcast_arrays(uu[None], vv[:, None]), 2)
    F = [(i * nw + j, (i + 1) * nw + j, (i + 1) * nw + j + 1, i * nw + j + 1) for i in range(n - 1) for j in range(nw - 1)]
    wh = np.zeros(n) if w_hair is None else np.clip(np.asarray(w_hair(t) if callable(w_hair) else np.full(n, w_hair)), 0, 1)
    parts.append(dict(v=P.reshape(-1, 3), n=Nn.reshape(-1, 3), uv=UV.reshape(-1, 2), f=quads_to_tris(np.array(F)), hair=np.repeat(wh, nw), t=np.repeat(t, nw)))


def resample(p, n):
    p = np.asarray(p); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(s, p)(np.linspace(0, s[-1], n))


def swept(d0, lift, seg=9, wig=0., end=KN, stop=1.):
    """path over the skull from direction d0 to the knot"""
    d0 = unit(np.asarray(d0, float)); d1 = unit(end - C); a = np.arccos(np.clip(d0 @ d1, -1, 1)); P, N = [], []; ph = rng.uniform(0, 6.28)
    side = unit(np.cross(d0, d1))
    for t in np.linspace(0, stop, seg):
        d = (np.sin((1 - t) * a) * d0 + np.sin(t * a) * d1) / np.sin(a); d = unit(d + side * wig * np.sin(ph + t * 4) * np.sin(np.pi * t))
        p, n = scalp(d); l = lift(t); P.append(p + unit(n + d) * l); N.append(unit(n + d))
    P = np.array(P); k = np.clip((np.linspace(0, stop, seg) - .82) / .18, 0, 1)[:, None] ** 1.5; P = P * (1 - k) + end * k       # gather into the tie
    return P, np.array(N)


def grow(p0, d0, length, steps=16, grav=1.0, sweep=(0, 0, 0), stiff=.80, gap=.004, curl=0., keep=None, seg=9):
    """small strand simulation: heading relaxes towards gravity + sweep, collides with the head"""
    p = np.array(p0, float); d = unit(np.array(d0, float)); h = length / steps; P = [p.copy()]; ph = rng.uniform(0, 6.28); sw = np.array(sweep, float); ax = unit(np.cross(d, UPV) + 1e-6)
    for i in range(steps):
        t = i / steps; g = np.array([0, -grav, 0]) + sw * (1 - .6 * t) + ax * curl * np.sin(ph + t * 7)
        d = unit(d * stiff + unit(g) * (1 - stiff)); q = p + d * h; q2 = push(q, gap + .010 * t); d = unit(q2 - p); p = p + d * h; P.append(p.copy())
    P = resample(P, seg); N = np.array([unit((lambda c, n: n * .6 + unit(x - C) * .4)(*near(x))) for x in P]); return P, N


# ---------------------------------------------------------------- hairline: directions around the head (from the front middle to the nape)
HL = np.array([[.0, 1.678, .080], [.022, 1.679, .077], [.042, 1.672, .066], [.056, 1.660, .054], [.066, 1.645, .038], [.071, 1.624, .020], [.073, 1.626, .000], [.075, 1.606, -.022], [.070, 1.582, -.040], [.052, 1.558, -.058], [.030, 1.542, -.066], [.0, 1.537, -.068]])
sH = np.r_[0, np.cumsum(np.linalg.norm(np.diff(HL, axis=0), axis=1))]; sH /= sH[-1]
hairline = lambda s: np.array([np.interp(abs(s), sH, HL[:, k]) for k in range(3)]) * [np.sign(s) if s else 1, 1, 1]

# 1. under layer: dense opaque streaks hugging the skull
for s in np.linspace(-1, 1, 41)[:-1]:
    d = hairline(s + rng.normal(0, .006)) - C; f = rng.uniform(0, .72); lo = .0012 + .0016 * rng.random()
    d = unit(unit(d) * .90 + unit(KN - C) * .10); P, N = swept(d, lambda t: lo + .0050 * np.sin(np.pi * min(1, t * 1.1)) , 8); card(P, N, lambda t: .036 * (1 - .52 * t), 'cap', u=(f, f + .26), camber=.22, soft=.7, v=(.02, .9))
# 2. dense swept layers with strand edges, uneven lift: visible combed-back locks
def layer(n, l0, l1, w, strips, smin=-1, smax=1, inner=.0, wig=.05):
    for k in range(n):
        s = smin + (smax - smin) * (k + rng.uniform(.1, .9)) / n; h = hairline(s); d = h - C
        if inner: d = unit(d) * (1 - (i_ := rng.uniform(0, inner))) + unit(KN - C) * i_
        a, m = rng.uniform(l0, l1), rng.uniform(.6, 1.4); ph = rng.uniform(.25, .6)
        P, N = swept(d, lambda t: .0014 + min(a * m, .0165) * (np.sin(np.pi * np.clip(t, 0, 1) ** max(ph, .38)) * .8 + .2), 12 if inner == .55 else 10, wig=wig); W = w * rng.uniform(.75, 1.3)
        card(P, N, lambda t: W * (1 - .55 * t ** 1.5) * np.clip(.55 + t * 4, 0, 1), strips[rng.integers(len(strips))], camber=.3, twist=rng.normal(0, .10), v=(.0, rng.uniform(.72, .95)))
layer(46, .004, .008, .034, ['s0', 's1', 's2']); layer(40, .006, .013, .027, ['s0', 's2', 's3', 's1'], inner=.45); layer(26, .009, .018, .020, ['s3', 's4', 's5'], inner=.55, wig=.10)

# 3. fringe: rises from the parting, falls over the forehead and temples
def lock(root, d0, L, sweep, w, strip, **k):
    c, n = scalp(np.array(root) - C); P, N = grow(c + n * .003, unit(np.array(d0, float)), L, sweep=sweep, **k); w_ = w * rng.uniform(.85, 1.2)
    card(P, N, lambda t: w_ * np.clip(.5 + 3 * t, 0, 1) * (1 - .45 * t ** 2), strip, camber=.25, twist=rng.normal(0, .35), soft=.4)
PART = .010
def fall(root, tip, w, strip, up=.016, out=.020, bow=.012, gap=.005, sway=.0, n=10, hook=0., arc=0.):
    """lock from the parting to a tip placed in front of the face: rises, arches outwards over the temple, tip turns back in"""
    c, nn = scalp(np.array(root) - C); r = c + nn * .003; tp = np.array([*tip, 0.]); h = TREE.ray_cast(Vector((tip[0], tip[1], .3)), Vector((0, 0, -1)))
    tp[2] = (h[0].z if h[0] else .012) + gap + .004; dx = tp[0] - r[0]; sd = np.sign(dx) or 1.; L = r[1] - tp[1]
    c1 = r + np.array([dx * .55, up, out]); c2 = np.array([tp[0] + sd * bow * (1 - arc) - dx * arc, tp[1] + L * (.52 - .12 * arc), max(tp[2], .040 - .4 * abs(tp[0])) + .010])
    t = np.linspace(0, 1, 30)[:, None]; P = (1 - t) ** 3 * r + 3 * t * (1 - t) ** 2 * c1 + 3 * t * t * (1 - t) * c2 + t ** 3 * tp; ph = rng.uniform(0, 6.28); P[:, 0] += sway * np.sin(ph + t[:, 0] * 6.5) * t[:, 0]; P[:, 0] += hook * t[:, 0] ** 5
    P = np.array([push(p, gap if i > 3 else .002) for i, p in enumerate(P)]); P = resample(P, n); N = np.array([unit(near(x)[1] * .5 + unit(x - C) * .5) for x in P]); W = w * rng.uniform(.88, 1.15)
    card(P, N, lambda t: W * np.clip(.50 + 3 * t, 0, 1) * (1 - .15 * t ** 2), strip, camber=.30, twist=rng.normal(0, .40), soft=.35)
RIGHT = [(-.018, 1.645, .0), (-.031, 1.630, .1), (-.043, 1.618, .2), (-.054, 1.601, .35), (-.063, 1.582, .5), (-.071, 1.562, .65), (-.077, 1.545, .8), (-.081, 1.530, 1.)]
LEFT = [(.038, 1.640, .1), (.050, 1.622, .25), (.061, 1.600, .45), (.070, 1.575, .7), (.077, 1.550, 1.)]
for side, L in ((-1, RIGHT), (1, LEFT)):
    for (xt, yt, q) in L:
        for k in range(5 if side < 0 else 4):
            if k in (1, 2) and rng.random() < .42: continue
            root = [PART + side * (.003 + .034 * q) + rng.normal(0, .003), 1.700 + rng.normal(0, .003), .062 - .046 * q + rng.normal(0, .006)]
            w, st_ = [(.024, ['s3', 's4']), (.017, ['s4', 's3', 's5']), (.013, ['s5', 's6', 's3']), (.014, ['s6', 's5', 's4']), (.009, ['s7', 'wisp1', 'wisp0'])][k]
            fall(root, (xt + rng.normal(0, .004 + .0025 * k), yt + rng.normal(0, .009) + (.012 if k == 3 else 0)), w, st_[rng.integers(len(st_))], up=rng.uniform(.012, .024), out=rng.uniform(.012, .024) * (1 - .4 * q), bow=rng.uniform(.004, .018), gap=.0035 + .002 * k, sway=rng.uniform(.001, .005), hook=rng.normal(0, .008) + side * .006 * (1 - q), arc=.62 - .42 * q)
# broad locks that sweep from the parting across the brow to the temples
for xt, yt, w, st_ in ((-.052, 1.612, .021, 's4'), (-.066, 1.590, .022, 's3'), (-.075, 1.566, .019, 's4'), (-.040, 1.622, .015, 's5'), (.058, 1.612, .019, 's4'), (.071, 1.584, .021, 's3'), (.078, 1.556, .017, 's4')):
    sd = np.sign(xt); fall([PART + sd * .004 + rng.normal(0, .002), 1.699, .058 + rng.normal(0, .004)], (xt, yt), w, st_, up=.022, out=.026, bow=.004, gap=.0075, sway=.003, hook=sd * .008, arc=.50)
# thin strands across the forehead
for xt, yt in ((-.008, 1.622), (.010, 1.640), (.022, 1.606), (-.026, 1.592)): fall([PART + rng.normal(0, .006), 1.700, .060], (xt, yt), .009, ['s5', 'wisp1', 's7', 'wisp0'][rng.integers(4)], up=.020, out=.026, gap=.008, sway=.005, bow=.012, hook=rng.normal(0, .012))
# short soft hairs along the forehead and temple line: they break the edge of the scalp layers
for s in np.linspace(-.52, .52, 46):
    h = hairline(s + rng.normal(0, .008)); c, nn = scalp(h - C); sd = np.sign(s) or 1.; d0 = unit(nn * .35 + unit(KN - c) * .9 + np.array([sd * .25, 0, 0]) * rng.random()); P, N = grow(c - unit(KN - c) * rng.uniform(.001, .008), d0, rng.uniform(.014, .030), sweep=(sd * .5, .6, -1.2), grav=.1, stiff=.86, gap=.0008, curl=.15, seg=5)
    card(P, N, rng.uniform(.006, .011), ['wisp0', 'wisp1', 's7', 'wisp0'][rng.integers(4)], nw=2, camber=0, twist=rng.normal(0, .3), soft=.6, v=(1, rng.uniform(.35, .6)))
# 4. side locks in front of the ears and behind them, nape strands
for sd in (1, -1):
    for i in range(9):
        z = rng.uniform(.018, .040); lock([sd * .068, 1.652 + rng.normal(0, .006), z], [sd * .8, .15, .2], rng.uniform(.060, .135), [sd * .06, 0, rng.uniform(-.15, .2)], rng.uniform(.008, .015), ['s4', 's5', 's6', 'wisp0', 's5'][rng.integers(5)], stiff=.70, curl=.10, gap=.003)
    for i in range(12):
        lock([sd * rng.uniform(.050, .070), 1.612 + rng.uniform(-.03, .02), rng.uniform(-.062, -.034)], [sd * .5, -.5, -.6], rng.uniform(.040, .100), [sd * rng.uniform(-.12, .10), 0, rng.uniform(-.10, .10)], rng.uniform(.010, .017), ['s4', 's5', 's6', 's3', 'wisp0'][rng.integers(5)], stiff=.70, curl=.12, gap=.0035)
for i in range(38):
    x = rng.uniform(-.055, .055); lock([x, 1.583 - .25 * abs(x) + rng.uniform(-.026, .020), -.074 + .3 * abs(x)], [x * 5, -.8, -.6], .030 + .062 * rng.random() ** 2.2, [x * 1.5, 0, rng.uniform(-.05, .12)], rng.uniform(.009, .017), ['s3', 's4', 's5', 's6', 'wisp0', 's5'][rng.integers(6)], stiff=.66, curl=.10, gap=.003)

# 5. topknot: twisted coils round a loose bun with bursting ends
AX = unit(np.array([.05, 1., -.42])); E1 = unit(np.cross(AX, [0, 0, 1.])); E2 = np.cross(AX, E1); BC = KN + AX * .034
hw = lambda t: np.full_like(t, .75)
for k in range(40):
    tl = axis_rot(np.array([1., 0, 0]), rng.normal(0, .42))[0] @ axis_rot(np.array([0, 0, 1.]), rng.normal(0, .42))[0]; X1, X2, X3 = tl @ E1, tl @ E2, tl @ AX; a0 = rng.uniform(0, 6.283); turns = rng.uniform(.45, .85) * (1 if rng.random() < .75 else -1); h0 = rng.normal(0, .010); R0 = .038 * np.sqrt(max(.25, 1 - (h0 / .034) ** 2)) * rng.uniform(.86, 1.06); t = np.linspace(0, 1, 15); a = a0 + turns * 6.283 * t
    r = R0 * (1 + .07 * np.sin(2 * a + k)) * (1 - .10 * abs(2 * t - 1) ** 3); hh = h0 + .010 * (t - .5) + .004 * np.sin(2.1 * a + k * 1.7); P = BC + np.outer(np.cos(a) * r * 1.10, X1) + np.outer(np.sin(a) * r, X2) + np.outer(hh * .85, X3); N = unit(P - BC); w = rng.uniform(.015, .024)
    card(P, N, lambda t: w * (1 - .35 * abs(2 * t - 1) ** 2), ['s0', 's1', 's2'][rng.integers(3)], camber=.35, w_hair=hw, soft=.15, v=(.05, .55))
for k in range(12):   # core
    a = np.linspace(0, 6.283 * .6, 9) + k * .8; el = np.linspace(-1.2, 1.2, 9) * (1 if k % 2 else -1); r = .031; P = BC + r * (np.outer(np.cos(a) * np.cos(el), E1) + np.outer(np.sin(a) * np.cos(el), E2) + np.outer(np.sin(el) * .85, AX))
    f = rng.uniform(0, .7); card(P, unit(P - BC), .036, 'cap', u=(f, f + .22), camber=.3, w_hair=hw, soft=.15)
for k in range(30):   # loose ends sprouting out and falling back
    a = rng.uniform(0, 6.283); d = unit(np.cos(a) * E1 + np.sin(a) * E2 * 1.0 + AX * rng.uniform(-.1, .75) + np.array([0, 0, -.45])); p = BC + d * .026 + AX * rng.uniform(-.004, .018); L = rng.uniform(.035, .075); Pt = [p.copy()]
    for i in range(10): d = unit(d * .84 + np.array([0, -1, -.25]) * .16 + rng.normal(0, .03, 3)); p = p + d * L / 10; Pt.append(p.copy())
    P = resample(Pt, 7); card(P, unit(P - BC), rng.uniform(.009, .018), ['s4', 's5', 's6', 's3', 'wisp0'][rng.integers(5)], camber=.3, twist=rng.normal(0, .4), w_hair=lambda t: .75 + .25 * t, soft=.15, v=(.10, 1))
# strands gathered at the tie
for k in range(18):
    a = k / 18 * 6.283; P = np.array([KN + (np.cos(a) * E1 + np.sin(a) * E2) * r + AX * h for r, h in ((.036, -.013), (.024, -.004), (.0150, .001), (.017, .008), (.030, .014))]); P = resample(P, 7)
    card(P, np.array([unit(np.cos(a) * E1 + np.sin(a) * E2 + AX * .2)] * 7), .016, ['s0', 's2'][k % 2], camber=.25, w_hair=lambda t: .2 + .5 * t, soft=.2, v=(.05, .6))
# 6. flyaways
for i in range(34):
    s = rng.uniform(-1, 1); d = unit(unit(hairline(s) - C) * (1 - (i_ := rng.uniform(.05, .8))) + unit(KN - C) * i_); a = rng.uniform(.014, .032); P, N = swept(d, lambda t: a * np.sin(np.pi * min(1, t * .8 + .05)) + .004, 9, wig=.25, stop=rng.uniform(.6, .95)); card(P, N, .010, ['s7', 'wisp1'][rng.integers(2)], twist=rng.normal(0, .8), soft=.4)

# 7. tie cord (three turns) ----------------------------------------------------------------
def tube(path, r, strip, seg=6, vs=1., w=0.):
    path = np.asarray(path); T = unit(np.gradient(path, axis=0)); ref = unit(np.cross(T, UPV) + 1e-5); B = np.cross(T, ref); a = np.linspace(0, 6.283, seg + 1); n = len(path)
    N = np.cos(a)[None, :, None] * ref[:, None] + np.sin(a)[None, :, None] * B[:, None]; P = path[:, None] + N * r; bx = box(strip)
    uu = bx[0] + (bx[2] - bx[0]) * np.linspace(.05, .95, seg + 1) * .3; vv = bx[3] + (bx[1] - bx[3]) * (np.abs(((np.linspace(0, vs, n) + 1) % 2) - 1)); UV = np.stack(np.broadcast_arrays(uu[None], vv[:, None]), 2)
    F = [(i * (seg + 1) + j, (i + 1) * (seg + 1) + j, (i + 1) * (seg + 1) + j + 1, i * (seg + 1) + j + 1) for i in range(n - 1) for j in range(seg)]
    parts.append(dict(v=P.reshape(-1, 3), n=N.reshape(-1, 3), uv=UV.reshape(-1, 2), f=quads_to_tris(np.array(F))[:, ::-1], hair=np.full(n * (seg + 1), w), t=np.zeros(n * (seg + 1))))
a = np.linspace(0, 6.283 * 3.15, 58); tube(KN + np.outer(np.cos(a), E1) * .0172 + np.outer(np.sin(a), E2) * .0172 + np.outer(np.linspace(-.0050, .0060, 58) + .0008 * np.sin(a * 1.3), AX), .0024, 'cord', vs=3, w=.3)
for sg in (1, -1):    # two short tails
    p = KN - E2 * .018 + E1 * sg * .004; d = unit(-E2 + E1 * sg * .7 - AX * .3); Pt = [p]
    for i in range(8): d = unit(d * .75 + np.array([sg * .12, -1, -.1]) * .25); p = push(p + d * .0062, .012); Pt.append(p)
    tube(Pt, .0018, 'cord', vs=.6, w=.5)

# 8. brows and lashes ---------------------------------------------------------------------------
e = np.load(f'{WORK}/eyes.npz')
def ribbon(A, B, nA, strip, u=(0, 1), v=(0, 1)):
    n = len(A); P = np.stack([A, B], 1); bx = box(strip); uu = bx[0] + (bx[2] - bx[0]) * np.linspace(*u, n); vv = np.array([bx[3] + (bx[1] - bx[3]) * v[0], bx[3] + (bx[1] - bx[3]) * v[1]]); UV = np.stack(np.broadcast_arrays(uu[:, None], vv[None]), 2)
    F = np.array([(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]); parts.append(dict(v=P.reshape(-1, 3), n=np.repeat(nA, 2, 0), uv=UV.reshape(-1, 2), f=quads_to_tris(F), hair=np.zeros(2 * n), t=np.zeros(2 * n)))
for sd, k in ((1, 'L'), (-1, 'R')):
    up, lo = e['up' + k], e['lo' + k]; c = face.EYE * [sd, 1, 1]
    for arr, L, dy in ((up, .0058, -.32),):
        A = resample(arr[1:-1] + unit(arr[1:-1] - c) * .0004 + [0, .0003, 0], 14); t = np.linspace(0, 1, 14); o = unit(A - c); o = unit(o * [1, .2, 1] + [0, dy, 0]); o = unit(o + np.outer(t * .5, [sd, 0, 0]))
        ribbon(A - o * .0004, A + o * (L * (.55 + .45 * np.sin(np.clip(t * 1.05, 0, 1) * 2.7)))[:, None], unit(o * .3 + [0, .3, 1]), 'lash', v=(0, .92))

V = {k: [] for k in ('v', 'n', 'uv', 'f', 'hair', 't')}; o = 0
for p in parts:
    for k in V: V[k].append(p[k] + o if k == 'f' else p[k])
    o += len(p['v'])
V = {k: np.concatenate(x) for k, x in V.items()}; print('hair tris', len(V['f']), 'verts', o, 'cards', len(parts), V['v'].min(0).round(3), V['v'].max(0).round(3))
np.savez(f'{WORK}/hair.npz', **V)

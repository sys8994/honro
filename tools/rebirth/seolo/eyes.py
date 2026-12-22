"""Eyeballs (recessed iris), cornea shells and lash guide curves. Output work/eyes.npz, eye_color.png"""
from common import *
from raster import *
import face, bpy
from mathutils.bvhtree import BVHTree
b = np.load(f'{WORK}/body.npz'); v = face.shape(b['v3']); q = b['q3']; m = (v[:, 1] > 1.55) & (v[:, 1] < 1.68) & (v[:, 2] > .02); qs = q[m[q].all(1)]
tree = BVHTree.FromPolygons([tuple(x) for x in v.tolist()], qs.tolist())
R = face.ER - .0001; IR = .0053                     # eyeball and iris radius


def grid(prof, seg):
    """revolve profile [(radius, z)] about +Z -> v, f, polar parameter"""
    P = np.array(prof); a = np.linspace(0, 2 * np.pi, seg, endpoint=False); n = len(P)
    V = np.stack([P[:, None, 0] * np.cos(a), P[:, None, 0] * np.sin(a), np.repeat(P[:, None, 1], seg, 1)], 2)
    F = [(i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(n - 1) for j in range(seg)]
    return V.reshape(-1, 3), np.array(F), np.repeat(np.arange(n), seg), np.tile(a, n)


# iris is a shallow cone behind the limbus; texture radius = angle on the ball / 80 deg
zi = np.sqrt(R * R - IR * IR); prof = [(1e-5, zi - .0011), (.0009, zi - .0012), (.0017, zi - .0012), (.0034, zi - .0008), (IR * .93, zi - .0003), (IR, zi)]
tr = [0, .042, .08, .16, .233, .25]
for th in np.radians([31, 34, 40, 48, 57, 68, 80, 95]): prof.append((R * np.sin(th), R * np.cos(th))); tr.append(.25 + (th - np.arcsin(IR / R)) / (np.radians(95) - np.arcsin(IR / R)) * .24)
EV, EF, ring, ang = grid(prof, 28); tr = np.array(tr)[ring]; EUV = np.c_[.5 + tr * np.cos(ang), .5 + tr * np.sin(ang)]
bul = [(1e-5, R + .00125), (.0012, R + .0012), (.0024, R + .00103), (.0036, R + .00068), (.0046, R + .00022), (.0054, zi + .00004), (.0062, np.sqrt(R * R - .0062 ** 2) - .00012), (.0070, np.sqrt(R * R - .0070 ** 2) - .0004)]
CV, CF, _, _ = grid(bul, 28)

# ---- aperture curves by orthographic ray casts
lash = {}
for s in (1, -1):
    c = face.EYE * [s, 1, 1]; up, lo = [], []
    for x in np.linspace(-.0155, .0165, 65):
        X = c[0] + x * s; open_ = []
        ys = np.linspace(c[1] - .009, c[1] + .010, 191)
        for y in ys:
            h = tree.ray_cast((X, y, .2), (0, 0, -1)); ze = c[2] + np.sqrt(max(0, R * R - x * x - (y - c[1]) ** 2)) if x * x + (y - c[1]) ** 2 < R * R else -1
            open_.append(ze > 0 and (h[0] is None or h[0].z < ze))
        i = np.where(open_)[0]
        if len(i) < 4: continue
        for arr, y, o in ((up, ys[i[-1]], 2e-4), (lo, ys[i[0]], -2e-4)):
            h = tree.ray_cast((X, y + o, .2), (0, 0, -1)); arr.append(tuple(h[0]))
    lash[s] = (np.array(up), np.array(lo)); print('eye', s, 'aperture', (lash[s][0][:, 1] - lash[s][1][:, 1]).max(), 'width', np.ptp(lash[s][0][:, 0]))
out = {}
for s, k in ((1, 'L'), (-1, 'R')):
    c = face.EYE * [s, 1, 1]
    # stern level gaze, a touch converged
    a = np.radians(-1.0 * s); rot = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    out['e' + k] = EV @ rot.T + c; out['c' + k] = CV @ rot.T + c; out['up' + k], out['lo' + k] = lash[s]

# tear line: a thin wet bead where the lower lid meets the ball (cornea material)
def bead_line(lo, c, r=.00034, seg=6):
    P = lo[2:-2]; P = np.stack([np.interp(np.linspace(0, len(P) - 1, 20), np.arange(len(P)), P[:, k]) for k in range(3)], 1); o = unit(P - c); P = P - o * .0001 + [0, .00012, 0]; T_ = unit(np.gradient(P, axis=0)); B_ = np.cross(T_, o); a = np.linspace(0, 2 * np.pi, seg + 1)[:-1]; rr = r * np.sin(np.linspace(.12, 3.02, 20)) ** .5
    V = P[:, None] + (np.cos(a)[None, :, None] * o[:, None] * .8 + np.sin(a)[None, :, None] * B_[:, None] * 1.5) * rr[:, None, None]; F = np.array([(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(19) for j in range(seg)]); return V.reshape(-1, 3), F
for s, k in ((1, 'L'), (-1, 'R')): out['t' + k], out['tf'] = bead_line(lash[s][1], face.EYE * [s, 1, 1])
np.savez(f'{WORK}/eyes.npz', ef=EF, euv=EUV, cf=CF, **out)          # the right eye uses the same map mirrored (build.py)

# ---- texture (the ball never turns, so lid shade and corner tint can be painted in)
n = 1024; yy, xx = np.mgrid[0:n, 0:n]; X, Y = (xx + .5) / n - .5, .5 - (yy + .5) / n; r = np.hypot(X, Y); a = np.arctan2(Y, X)
S = smoothstep; img = np.tile(np.array([158., 144., 133.]), (n, n, 1))
nz = noise2((n, n), 120, 3, 4); img += nz[..., None] * [4, 7, 8]
rng = np.random.default_rng(2); from PIL import Image, ImageDraw; from scipy.ndimage import gaussian_filter
ve = Image.new('L', (n * 2, n * 2), 0); dr = ImageDraw.Draw(ve)
for i in range(90):
    t = rng.uniform(-.75, .75) + np.pi * (rng.random() < .5); rr = .5; p = []; tw = rng.normal(0, .03)
    for k_ in range(int(rng.integers(9, 20))): p.append((n + 2 * n * rr * np.cos(t), n - 2 * n * rr * np.sin(t))); rr -= rng.uniform(.004, .014); t += tw + rng.normal(0, .035)
    dr.line(p, fill=int(rng.uniform(40, 150)), width=int(rng.integers(2, 4)))
ve = gaussian_filter(np.asarray(ve.resize((n, n), Image.LANCZOS), np.float32) / 255, .8)[..., None]; img = img * (1 - .45 * ve) + np.array([150, 66, 56]) * .45 * ve
k_ = S(.33, .47, r)[..., None]; img = img * (1 - .45 * k_) + np.array([158, 96, 80]) * .45 * k_                             # pink corners
# iris: radial fibres, collarette, limbal ring
ri = r / .2445; fib = np.zeros((n, n))
for f, w in ((37, 1.), (71, .9), (113, .8), (29, .7), (167, .5)): ph = rng.uniform(0, 6.28, 4); fib += w * np.sin(a * f + ph[0] + 2.2 * np.sin(ri * 5 + ph[1]) + 1.1 * np.sin(a * 5 + ph[2]))
fib = fib / 3.4; iris = np.array([40., 29., 23.]) * (1 + .48 * fib * S(.38, .55, ri))[..., None]; iris *= (1 + .60 * np.exp(-((ri - .48) / .08) ** 2) - .20 * S(.7, .95, ri))[..., None]
iris += np.array([24, 16, 10]) * (np.clip(-Y / .245, 0, 1) * S(.38, .6, ri) * (1 - S(.78, .97, ri)) * (1 + .5 * fib))[..., None]          # light gathered low in the iris
iris *= (1 - .88 * S(.80, .97, ri))[..., None]; pup = S(.375, .345, ri); iris = iris * (1 - pup)[..., None] + np.array([6, 5, 5]) * pup[..., None]
w = S(1.05, .94, ri)[..., None]; img = img * (1 - w) + iris * w
# shade of the lids: measured from the real lid curves of his left eye, warm, deepest right under the upper lid and in the corners
def on_map(P, c):
    d_ = unit(P - c); th = np.arccos(np.clip(d_[:, 2], -1, 1)); a_ = np.arctan2(d_[:, 1], d_[:, 0]); t0 = np.arcsin(IR / R); r_ = np.where(th < t0, .25 * np.sin(th) / np.sin(t0), .25 + (th - t0) / (np.radians(95) - t0) * .24); return np.c_[r_ * np.cos(a_), r_ * np.sin(a_)]
from scipy.spatial import cKDTree
dense = lambda q_: np.stack([np.interp(np.linspace(0, len(q_) - 1, 600), np.arange(len(q_)), q_[:, k]) for k in (0, 1)], 1)
cu, cl = (dense(on_map(q_, face.EYE)) for q_ in lash[1]); XY = np.c_[X.ravel(), Y.ravel()]; ord_ = np.argsort(cu[:, 0]); above = Y > np.interp(X, cu[ord_, 0], cu[ord_, 1]); ol = np.argsort(cl[:, 0]); below = Y < np.interp(X, cl[ol, 0], cl[ol, 1])
du, dl = (cKDTree(c_).query(XY)[0].reshape(n, n) for c_ in (cu, cl)); du, dl = np.where(above, 0, du), np.where(below, 0, dl)
k1 = .62 * (1 - S(.0, .105, du)) ** 1.3 + .26 * (1 - S(.02, .20, du)); k2 = .22 * (1 - S(.0, .045, dl)); cn = np.minimum(np.hypot(X - cu[0, 0], Y - cu[0, 1]), np.hypot(X - cu[-1, 0], Y - cu[-1, 1])); k3 = .45 * (1 - S(.0, .16, cn))
img *= 1 - np.clip(k1 + k2 + k3, 0, .86)[..., None] * np.array([.92, 1., 1.02])
# window light caught by the wet surface: one soft spot high on the pupil (in the middle: the map is mirrored for the other eye) and a faint return below, so the eye lives even where the engine draws no reflection
cat = np.exp(-(((X - .004) / .025) ** 2 + ((Y - .050) / .022) ** 2) ** 1.6); low_ = np.exp(-((X + .055) / .05) ** 2 - ((Y + .085) / .018) ** 2); img = img * (1 - .96 * cat)[..., None] + np.array([226., 224., 220.]) * (.96 * cat)[..., None] + low_[..., None] * [15, 13, 11]
img[:60, :60] = img[-60:, :60] = [112, 77, 68]                              # flesh of the inner eye corners (used by the lining behind the ball)
tt_ = np.linspace(.72, -.72, 60)[:, None, None]; img[-60:, -60:] = np.array([126, 104, 94]) * (1 - .80 * S(-.10, .22, tt_)) * np.ones((1, 60, 1))       # shaded white beyond the ball at the outer corner, dark below the upper lid
save(f'{WORK}/eye_glow.png', np.clip(np.stack([cat, cat, cat], 2), 0, 1)[::4, ::4])
save(f'{WORK}/eye_color.png', np.clip(img, 0, 255) / 255)

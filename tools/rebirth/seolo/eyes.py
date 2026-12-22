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
np.savez(f'{WORK}/eyes.npz', ef=EF, euv=EUV, cf=CF, **out)

# ---- texture
n = 512; yy, xx = np.mgrid[0:n, 0:n]; X, Y = (xx + .5) / n - .5, .5 - (yy + .5) / n; r = np.hypot(X, Y); a = np.arctan2(Y, X)
S = smoothstep; img = np.tile(np.array([206., 196., 186.]), (n, n, 1))
nz = noise2((n, n), 60, 3, 4); img += nz[..., None] * [3, 6, 7]
rng = np.random.default_rng(2); from PIL import Image, ImageDraw; from scipy.ndimage import gaussian_filter
ve = Image.new('L', (n * 2, n * 2), 0); dr = ImageDraw.Draw(ve)
for i in range(70):
    t = rng.uniform(0, 6.283); t = t if abs(np.sin(t)) < .75 else t * .3; rr = .5; p = []
    for k_ in range(16): p.append((n + 2 * n * rr * np.cos(t), n - 2 * n * rr * np.sin(t))); rr -= rng.uniform(.002, .011); t += rng.normal(0, .05)
    dr.line(p, fill=int(rng.uniform(50, 160)), width=int(rng.integers(1, 3)))
ve = gaussian_filter(np.asarray(ve.resize((n, n), Image.LANCZOS), np.float32) / 255, .7)[..., None]; img = img * (1 - .5 * ve) + np.array([170, 70, 60]) * .5 * ve
img = img * (1 - .30 * S(.34, .47, r)[..., None]) + np.array([188, 128, 112]) * .30 * S(.34, .47, r)[..., None]
# iris: radial fibres, collarette, limbal ring
ri = r / .2445; fib = np.zeros((n, n))
for k_, (f, w) in enumerate(((37, 1.), (71, .8), (113, .6), (29, .7))): ph = rng.uniform(0, 6.28, 4); fib += w * np.sin(a * f + ph[0] + 2.2 * np.sin(ri * 5 + ph[1]) + 1.1 * np.sin(a * 5 + ph[2]))
fib = fib / 3.1; iris = np.array([46., 30., 21.]) * (1 + .30 * fib)[..., None]; iris *= (1 + .55 * np.exp(-((ri - .50) / .10) ** 2) - .25 * S(.7, .95, ri))[..., None]
iris += np.array([20, 11, 5]) * (np.clip(-Y / .245, 0, 1) * S(.35, .6, ri) * (1 - S(.8, 1, ri)))[..., None]          # light gathered low in the iris
iris *= (1 - .78 * S(.80, 1.0, ri))[..., None]; pup = S(.355, .315, ri); iris = iris * (1 - pup)[..., None] + np.array([9, 7, 7]) * pup[..., None]
w = S(1.035, .955, ri)[..., None]; img = img * (1 - w) + iris * w
save(f'{WORK}/eye_color.png', np.clip(img, 0, 255) / 255)

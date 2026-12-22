"""log_v1 (CC0 trunk scan), stump_v1 and roots_v1..2 (modelled as distance grids, photo bark) on one atlas -> wood_done.blend, material RB_bark_root"""
from stonepaint import *
from scipy.spatial import cKDTree
SCAN = next((p for p in (f'{WORK}/scan/dead_tree_trunk/dead_tree_trunk.gltf', f'{SRC}/models/dead_tree_trunk/dead_tree_trunk.gltf') if os.path.exists(p)), None); CUT = -.11


# ------------------------------------------------------------------ limbs: polylines with radius
def limb(pts, rad, step=.006, seed=0, wob=.10):
    """smooth curve through pts (n, 3); returns samples, radii, tangents, arc length"""
    pts = np.array(pts, float); t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); from_ = np.linspace(0, t[-1], max(8, int(t[-1] / step)))
    from scipy.interpolate import PchipInterpolator, CubicSpline
    C = CubicSpline(t, pts)(from_); r = PchipInterpolator(t, rad)(from_); n = Noise(seed); q = np.stack([from_ * 9, from_ * 0 + seed, from_ * 0], 1) + 3; r = r * (1 + wob * 2 * (n.fbm(q, 1., 3) - .5) * 1.6); T = np.gradient(C, axis=0); return C, r, T / np.linalg.norm(T, axis=1, keepdims=True), from_


class Limbs:
    def __init__(s, limbs, top=.86, bottom=1., blend=.035): s.L = limbs; s.trees = [cKDTree(l[0]) for l in limbs]; s.flat = top, bottom; s.blend = blend      # flat: height of the upper and lower half of the profile

    def nearest(s, P, blend=None):
        """smooth union distance and, for the texture, index of the limb and of the sample"""
        d = np.full(len(P), 9.); best = np.full(len(P), 9.); li = np.zeros(len(P), int); si = np.zeros(len(P), int)
        for i, (C, r, T, L) in enumerate(s.L):
            q, j = s.trees[i].query(P, workers=2); v = P - C[j]; e = np.sqrt((v[:, 0] ** 2 + v[:, 1] ** 2) + (v[:, 2] / np.where(v[:, 2] > 0, *s.flat)) ** 2) - r[j]; m = e < best; best = np.where(m, e, best); li = np.where(m, i, li); si = np.where(m, j, si); d = smin(d, e, blend or s.blend)
        return d, li, si

    def frame(s, P):
        """texture coordinates in metres (around, along) and their directions in space"""
        _, li, si = s.nearest(P); C, r, T, L = (np.stack([l[k][np.minimum(si, len(l[k]) - 1)] for l in s.L])[li, np.arange(len(P))] for k in range(4)); v = P - C; v -= T * (v * T).sum(1)[:, None]; R = np.linalg.norm(v, axis=1); R = np.maximum(R, 1e-5); rad = v / R[:, None]; sd = np.cross(np.array([0, 0, 1.]), T); sd /= np.maximum(np.linalg.norm(sd, axis=1, keepdims=True), 1e-6); up = np.cross(T, sd); a = np.arctan2((v * sd).sum(1), (v * up).sum(1)); around = np.cross(rad, T); around *= np.sign((around * (sd * np.cos(a)[:, None] - up * np.sin(a)[:, None])).sum(1))[:, None]; return a * r + li * .37, L + li * .53, around, T


def bark(P, F, name, px, scale, rep=None):
    """photo bark along a frame (around, along, directions): samples and slope vector"""
    u, v, U, V = F; a, dim = photo.load(name, px * scale); d = dim * scale; s = photo.bilinear(a, u / d, -v / d); return s, s[:, 4:5] * U + s[:, 5:6] * V


# ------------------------------------------------------------------ models
def roots(i):
    """three or four roots that cross the path side by side, rise and dive several times and end below the ground"""
    r = np.random.default_rng([5, 23][i]); L = []; ys = [(-.33, -.04, .27), (-.30, .03, .33)][i]; big = [(.034, .047, .038), (.050, .034, .042)][i]; dips = [((.30,), (-.38,), (.12,)), ((-.10,), (.36,), (-.42, .40))][i]
    for k, (y0, R0) in enumerate(zip(ys, big)):
        xs = np.linspace(-.72 + r.uniform(-.05, .05), .72 + r.uniform(-.05, .05), 13); drift = r.normal(0, .07); w = r.uniform(4.0, 5.6); ph = r.uniform(0, 6.28); y = lambda x: y0 + drift * x + .050 * math.sin(w * x + ph) + .020 * math.sin(2.3 * w * x + 2 * ph); pts, rad = [], []
        for j, x in enumerate(xs): pts.append((x, y(x) + r.normal(0, .006), .020 + r.normal(0, .007) - sum(.074 * math.exp(-((x - q) / .075) ** 2) for q in dips[k]))); rad.append(R0 * r.uniform(.88, 1.12) * (1.12 - .34 * j / 12))
        x0, x1 = xs[0] - .11, xs[-1] + .11; pts = [(x0, y(x0), -.085)] + pts + [(x1, y(x1), -.095)]; rad = [R0 * .8] + rad + [R0 * .45]; L.append(limb(pts, rad, seed=11 * i + k, wob=.13))
    for k, (m, q, s) in enumerate([((1, .52, 1), (0, .22, 1), (2, .40, -1)), ((0, .62, 1), (2, .30, -1), (1, .20, 1))][i]):      # side roots leave a big one at a narrow angle, run beside it and go down
        C, R, T, _ = L[m]; q = int(len(C) * q); p = C[q]; g_ = [p + [.08, s * .045, .004], p + [.18, s * .100, .004], p + [.29, s * .125, -.004], p + [.40, s * .165, -.030], p + [.48, s * .18, -.085]]; L.append(limb([p, *g_], np.array([.66, .56, .50, .42, .32, .2]) * R[q], seed=90 + 7 * i + k, wob=.13))
    lb = Limbs(L, .70, .80, .022); g = Grid((-.90, -.62, -.135), (.90, .62, .09), .0066); P = np.stack(np.broadcast_arrays(g.X, g.Y, g.Z), -1).reshape(-1, 3); d = lb.nearest(P)[0]; f = d.reshape(g.shape).astype(np.float32)
    f = smax(f, g.Z - (.054 + g.noise(.30, 20 + i, .006)), .012)      # crown worn flat by feet
    st = Stone(f'roots_v{i + 1}', g, f, side=[70, 200][i], splash=.30, damp=.9, coarse=2, box=.06, fine=.5, litter=.2, crumbs=.004, probe=.015); st.limbs = lb; b, Q = g.band(f, .03); s, _ = bark(Q, lb.frame(Q), 'pine_bark', 1 / g.h, .55); v = st.f.ravel(); v[b] -= (.0075 * (s[:, 3] - .55) * (1 - .8 * smooth(Q[:, 2], .016, .034))).astype(np.float32); st.f = v.reshape(g.shape); st.moss([-.05, .10][i], st.o['side'], 210 + i, thick=.35)
    # washed down soil: a low wedge on the uphill side only, its edge below the ground
    k0 = int(round((.012 - g.lo[2]) / g.h)); inside = st.f[:, :, k0] < 0; dist, (_, iy) = ndi.distance_transform_edt(~inside, return_indices=True); Y = np.arange(g.shape[1])[None]; hill = smooth((iy - Y) / np.maximum(dist, 1), .15, .7); dist = dist * g.h; n = g.noise(.16, 220 + i)[:, :, 0]; hgt = .027 + .005 * n - .060 * (dist / (.075 + .018 * n)) + g.noise(.03, 230 + i)[:, :, 0] * .0015; hgt = np.where((hill > .02) & (dist > 0) & (hgt > -.034), hgt - .05 * (1 - hill), -9).astype(np.float32); fs = (g.Z - hgt[..., None]) * .8; st.soil = np.clip((st.f - fs) / .012, -1, 1).astype(np.float32); st.f = smin(st.f, fs, .006)
    st.f = np.minimum.accumulate(st.f[:, :, ::-1], axis=2)[:, :, ::-1].copy(); return st.finish()      # solid down to the floor: no undersides, no thin folds in the soil


def stump():
    """pine snapped by wind: flat fibrous splinters stand along one side, the rest broke off low and rough; the heart has rotted to soil"""
    g = Grid((-.86, -.86, -.16), (.86, .86, .56), .0088); az = np.arctan2(g.Y, g.X); r = np.hypot(g.X, g.Y); rng = np.random.default_rng(5); n = Noise(77); L = []
    for k, (a, e, q) in enumerate(((12, .66, 1.30), (66, .34, .70), (131, .50, 1.10), (188, .30, .80), (228, .78, 1.50), (301, .40, .90))):      # direction, reach, thickness of the root flares
        u, w = np.array([math.cos(math.radians(a)), math.sin(math.radians(a)), 0]), np.array([-math.sin(math.radians(a)), math.cos(math.radians(a)), 0]); b = rng.normal(0, .26); L.append(limb([u * .10 + [0, 0, .26], u * .19 + [0, 0, .13 + .02 * q], u * (.22 + .28 * (e - .2)) + w * b * .10 + [0, 0, .036 * q], u * (.22 + .62 * (e - .2)) + w * b * .35 + [0, 0, -.012], u * e + w * b * .9 + [0, 0, -.048], u * (e + .07) + w * b * 1.2 + [0, 0, -.13]], np.array([.070, .074, .062, .044, .028, .014]) * [q, q, q, q, q, q], seed=30 + k, wob=.12))
    lb = Limbs(L, .95, 1., .05); P = np.stack(np.broadcast_arrays(g.X, g.Y, g.Z), -1).reshape(-1, 3); d = np.full(len(P), 9., np.float32); m = P[:, 2] < .42; d[m] = lb.nearest(P[m])[0]; d = d.reshape(g.shape); c = np.stack([np.cos(az[..., 0]) * 1.2 + 4, np.sin(az[..., 0]) * 1.2 + 4, 0 * az[..., 0]], -1).astype(np.float32)
    x, y, a = g.X[..., 0], g.Y[..., 0], az[..., 0]; R0 = .225 + .040 * (n.fbm(c, 1.6, 3) - .5) * 2; side = math.radians(205); off = np.angle(np.exp(1j * (a - side))); lean = np.clip(g.Z - .24, 0, None); R = R0[..., None] + .045 * np.exp(-np.clip(g.Z, 0, None) / .11) + .22 * lean * smooth(np.cos(off), .1, .9)[..., None]; f = smin(((r - R) * .93).astype(np.float32), d, .075)
    # height of the break: rough low ring, splinter slabs, rotten filling
    q = np.stack(np.broadcast_arrays(x + 3, y + 3, 0 * x), -1); fib = n.fbm(q, 42., 2) - .5; mid = Noise(78).fbm(q, 13., 3) - .5; rr = np.hypot(x, y) / R0; T = .245 + .035 * mid * 2 + .050 * fib + .022 * np.cos(a - 1.2); edge = -math.radians(62)
    for k, (w, h, th, s) in enumerate(((.050, .29, .24, .5), (.088, .43, .20, -.9), (.034, .35, .30, .3), (.070, .485, .26, .8), (.105, .39, .22, -.5), (.040, .455, .18, 1.), (.078, .33, .28, -.7), (.050, .26, .2, .4))):      # width along the rim, top, depth, slant of the tip
        wa = w / .225; t = (off - edge - wa / 2) / (wa / 2); edge += wa + .010 / .225; body = (np.abs(t) < 1) & (rr > 1 - th - .05 * np.abs(mid) * 4); tip = h + .045 - .5 * w * np.clip(s * t + .2, 0, None) - .30 * w * np.abs(t) ** 2 + .05 * fib + .012 * mid; T = np.where(body, np.maximum(T, tip), T)
    cup = .152 + .014 * (Noise(79).fbm(q, 9., 3) - .5) * 2 + .030 * smooth(rr, .45, .75); T = np.where(rr < .76 + .16 * mid, cup, T); T = ndi.gaussian_filter(T, .55)
    st = Stone('stump_v1', g, f, side=150, splash=.7, damp=.8, coarse=2, box=.07, fine=.6); st.limbs = lb; st.axis = True; st.top = T.astype(np.float32); b, Q = g.band(f, .04); s, _ = bark(Q, stump_frame(st, Q), 'pine_bark', 1 / g.h, .5); v = f.ravel(); v[b] -= .017 * (s[:, 3] - .5); f = v.reshape(g.shape); below = np.broadcast_to(g.Z < T[..., None], g.shape); e = (ndi.distance_transform_edt(~below) - ndi.distance_transform_edt(below)) * g.h; cut = np.clip((g.Z - T[..., None]) * .55, e - g.h, e + g.h).astype(np.float32); st.f = smax(f, cut, .005); st.cut = cut; st.moss(.46, 150, 230, thick=.8); return st.finish()


def stump_frame(st, P):
    """bark runs down the trunk and out along the flares"""
    r = np.hypot(P[:, 0], P[:, 1]); a = np.arctan2(P[:, 1], P[:, 0]); U = np.stack([-np.sin(a), np.cos(a), 0 * a], 1); g = st.g; ou = np.stack([np.cos(a), np.sin(a), 0 * a], 1); k = smooth(r, .27, .42); V = np.array([0, 0, 1.]) * (1 - k[:, None]) - ou * k[:, None]; V /= np.linalg.norm(V, axis=1, keepdims=True); return a * (.48 * 3 / (2 * np.pi)) * 1.0, P[:, 2] - np.maximum(r - .25, 0) * .95, U, V


def log():
    """scan -> distance grid; bent straight so that its underside lies on the ground"""
    bpy.ops.import_scene.gltf(filepath=SCAN); o = next(x for x in bpy.data.objects if x.type == 'MESH'); M = np.array(o.matrix_world); me = o.data; me.calc_loop_triangles(); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; F = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', F); F = F.reshape(-1, 3); lo = np.empty(len(F) * 3, np.int32); me.loop_triangles.foreach_get('loops', lo); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[lo].reshape(-1, 3, 2)
    ax = int(np.argmax(np.ptp(V, axis=0))); V = V[:, [ax, 1 - ax, 2]] if ax < 2 else V; V -= (V.min(0) + V.max(0)) / 2; V[:, 0] *= 2.2 / np.ptp(V[:, 0]); V[:, 1:] *= 1.12; t = V[:, 0]; bins = np.linspace(-1.0, .95, 14); zz = np.array([np.percentile(V[np.abs(t - b) < .09][:, 2], 2) for b in bins]); yy = np.array([V[np.abs(t - b) < .09][:, 1].mean() for b in bins]); V[:, 2] -= np.polyval(np.polyfit(bins, zz, 3), t) + .060; V[:, 1] -= .5 * np.polyval(np.polyfit(bins, yy, 3), t)
    tree = BVHTree.FromPolygons(V.tolist(), F.tolist()); g = Grid((-1.32, -.48, -.14), (1.32, .48, .40), .0095); f = g.full(9.); box = np.abs(g.Y) < .23; P = np.stack(np.broadcast_arrays(g.X, g.Y, g.Z), -1); m = (np.abs(P[..., 1]) < .24) & (np.abs(P[..., 0]) < 1.17); q = P[m]; out = np.zeros(len(q), np.float32)
    for i, p in enumerate(q.tolist()): h = tree.find_nearest(p); w = Vector(p) - h[0]; out[i] = h[3] * (1 if w.dot(h[1]) >= 0 else -1)
    f[m] = out; f = np.where(np.abs(f) > .06, ndi.median_filter(f, 3), f); solid = ndi.binary_fill_holes(ndi.binary_closing(f < 0, iterations=1)); f = np.where(solid & (f > 0), -.004, f).astype(np.float32); part, n = ndi.label(f < 0); size = np.bincount(part.ravel()); size[0] = 0; f = np.where((part > 0) & (part != size.argmax()), .01, f).astype(np.float32)      # loose sheets of the scan go
    st = Stone('log_v1', g, f, side=80, splash=.5, damp=.8, coarse=2, box=.07, fine=.6); st.tree, st.uv = tree, uv; st.tris = V[F]; st.moss(.40, 80, 240, thick=.9); return st.finish()


# ------------------------------------------------------------------ painter
def grade(c, tone, keep=.6, contrast=1.): m = np.median(lum(c)); l = np.maximum(lum(c) / m, .05); h = c / np.maximum(lum(c), 1e-4)[:, None]; h = h / h.mean(0); return (l ** contrast)[:, None] * (1 + (h - 1) * keep) * srgb8(*tone)


def paint_wood(st, tx, m, dens, seed):
    g = st.g; P0 = tx.P[m]; P = g.project(st.f, st.G, P0); N = g.normals(st.G, P); M = g.normals(st.Gm, P); W = photo.weights(g.normals(st.Gw, P)); px = dens * 1.25; Q = P + 7; n0, n1, n2 = Noise(seed), Noise(seed + 1), Noise(seed + 2); ao = st.ao(P, N); ao = np.clip(ao / np.percentile(ao, 95), 0, 1); conv = g.sample(st.c2, P); crack = smooth(-conv, .0008, .0045); edge = smooth(conv, .001, .005); rough = np.full(len(P), .82, np.float32)
    if hasattr(st, 'tree'):
        from PIL import Image as I
        d = os.path.dirname(SCAN) + '/textures/'; c = lin(np.asarray(I.open(glob.glob(d + '*diff*')[0]).convert('RGB'), np.float32) / 255); nt = np.zeros((len(P), 2), np.float32); T = st.tris
        for i, p in enumerate(P.tolist()):
            h = st.tree.find_nearest(p); t = h[2]; a, b, e = T[t]; v0, v1, v2 = b - a, e - a, np.array(h[0]) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = d00 * d11 - d01 * d01 + 1e-20; v = (d11 * d20 - d01 * d21) / k; w = (d00 * d21 - d01 * d20) / k; nt[i] = st.uv[t][0] * (1 - v - w) + st.uv[t][1] * v + st.uv[t][2] * w
        C = photo.bilinear(c, nt[:, 0], 1 - nt[:, 1]); base = grade(C, (112, 101, 88), .45, 1.); ax = [((0, 1, 0), (1, 0, 0)), ((0, 0, 1), (1, 0, 0)), ((0, 1, 0), (1, 0, 0))]; S, sl = photo.project(photo.load('rough_wood', px * .45, None), P, W, seed, .45, ax); base *= np.clip(.55 + .45 * lum(S) / lum(S).mean(), .5, 1.5)[:, None]; l = np.clip(lum(C) / np.median(lum(C)), .2, 2.); slope = sl * .8; hb = .0016 * np.sqrt(l)
    else:
        stmp = hasattr(st, 'axis'); F = stump_frame(st, P) if stmp else st.limbs.frame(P); B, S = bark(P, F, 'pine_bark', px, .5 if stmp else .55); base = grade(B[:, :3], (96, 82, 68), .50, 1.05); slope = S * 1.0; base *= (.62 + .55 * np.clip(B[:, 3], 0, 1))[:, None]; hb = 0 * rough
        if stmp:                                 # torn wood: rings and radial cracks, dark rotten heart
            cut = g.sample(st.cut, P); k = smooth(cut + .006 * (n1.fbm(Q, 60., 2) - .5) * 2, -.013, -.005); r = np.hypot(P[:, 0], P[:, 1]); a = np.arctan2(P[:, 1], P[:, 0]); rw = r + .012 * (n0.fbm(Q, 6., 3) - .5) * 2; rings = .5 + .5 * np.sin(rw * 2 * np.pi / .0085 + 2 * n1(Q, 9.)); fib = n2.fbm(np.stack([np.cos(a) * 26, np.sin(a) * 26, P[:, 2] * 5], 1) + 40, 1., 3); X, xs = photo.project(photo.load('rough_wood', px * .4), P, W, seed, .4, [((0, 1, 0), (0, 0, 1)), ((1, 0, 0), (0, 0, 1)), ((1, 0, 0), (0, 1, 0))]); wc = np.broadcast_to(srgb8(134, 114, 90), P.shape) * (.78 + .13 * (rings - .5) * smooth(M[:, 2], .35, .8) + .55 * (fib - .3))[:, None] * np.clip(lum(X) / lum(X).mean(), .4, 1.6)[:, None] ** .6; hot = smooth(.80 - r / .235 + .4 * (n0.fbm(Q, 14., 3) - .5), .0, .22) * smooth(.23 - P[:, 2], 0, .06); SO, _ = photo.project(photo.load('forrest_ground_01', min(1000, px)), P, W, seed + 6, .7); wc = mix(wc, tint(SO[:, :3], (70, 55, 42), .5), .92 * hot); wc = mix(wc, wc * np.array([.72, .72, .70], np.float32), smooth(n1.fbm(Q, 5., 3), .45, .6)); base = mix(base, wc, k); slope = slope * (1 - k)[:, None] + xs * .8 * k[:, None]; hb = .0005 * rings * k * smooth(M[:, 2], .35, .8)
        else:                                    # worn, polished crown
            base = base * (.52 + .48 * smooth(P[:, 2], .004, .032))[:, None]; w = smooth(P[:, 2] + .012 * (n0.fbm(Q, 9., 3) - .5) * 2, .020, .038) * smooth(M[:, 2], .45, .85); X, xs = bark(P, F, 'rough_wood', px, .35); base = mix(base, grade(X[:, :3], (150, 131, 108), .5, .8), .88 * w); slope = slope * (1 - .8 * w)[:, None] + xs * .55 * w[:, None]; rough = rough - .24 * w
    base = mix(base, base * np.array([.45, .40, .34], np.float32), np.clip(.7 * crack + .6 * (1 - smooth(ao, .25, .85)), 0, 1)); base *= (1 + .18 * edge)[:, None]; base *= (.86 + .28 * n1.fbm(Q, 2.6, 3))[:, None]
    base, slope, rough, height = moss_layer(st, P, W, px, seed, base, slope, rough, hb); base, slope, rough = soil_layer(st, P, W, px, seed, base, slope, rough); return np.clip(base, .010, .60), N, slope, np.clip(rough, .42, 1), ao, height


def main(size=1536):
    rb.reset(); t = time.time(); S_ = []; O = []
    for fn, tris, k in ((log, 1480, 7), (stump, 1480, 11), (lambda: roots(0), 690, 26), (lambda: roots(1), 690, 26)):
        st = fn(); o = lod0(st, tris, cut=None if st.key[0] == 'r' else -.055, floor=CUT if st.key[0] != 'r' else -.048); unfold(o, charts(o, k, buried=-9, flat=.25)) if st.key[0] == 'r' else charts(o, k); V = arr(o)[0]; print(st.key, len(o.data.polygons), V.min(0).round(3), V.max(0).round(3), '%.0f s' % (time.time() - t), flush=True); S_.append(st); O.append(o)
    layout(O, size, bury=.35); density_check(O, size); files = bake(S_, O, size, 'wood', 512, 300, paint_wood); mat = material('RB_bark_root', files); out = []
    for st, o in zip(S_, O): out += lod_chain(st, o, [200 if st.key[0] == 'r' else 400], mat)
    bpy.data.libraries.write(f'{TMP}/wood_done.blend', set(out)); rb.export_glb(f'{TMP}/wood.glb', out, quality=88); print('done %.0f s' % (time.time() - t))


if __name__ == '__main__': main(int(sys.argv[1]) if len(sys.argv) > 1 else 1536)

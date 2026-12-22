"""Skin atlas (2k): repacked islands, CC0 MakeHuman skins as colour base, tan, broken wrinkles, spots, pores, AO. The brows are strips of
hair (head.py); the skin below them only carries a soft shade."""
import os, sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maps import *

SK = 2048; MM = 10                      # face canvas: 10 px per millimetre
S0, S1, Y0, Y1 = -.100, .100, 1.345, 1.600       # cylindrical face canvas (arc length, height)
ZC, RC = .02, .085


def area2(q): a, b = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; return np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0])


def cyl(p):
    """arc coordinate round the head axis and height"""
    return np.arctan2(p[:, 0], p[:, 2] - ZC) * RC, p[:, 1]


def islands(w, faces):
    """new uv layout for the visible faces. returns render vertices (index, old uv, new uv px), tris"""
    vi, uv, tri = corners(faces, w.vt); n = len(vi); e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)
    P = w.v0[vi]; a3 = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1); q = uv[tri]; a2 = area2(q); out = np.zeros((n, 2)); boxes = []
    for l in range(lab.max() + 1):
        k = lab == l; t = lab[tri[:, 0]] == l; c = P[k].mean(0); size = a3[t].sum() / 2
        if size < 2e-5: continue
        head = c[1] > 1.40; dens = 3300 if head else 2500 if abs(c[0]) > .30 else 900
        s = np.sqrt(a3[t].sum() / a2[t].sum()) * dens; u = uv[k] * s; u = np.stack([-u[:, 1], u[:, 0]], 1) if head else u; u = u - u.min(0); u = u[:, ::-1] * [1, 1] if not head and np.ptp(u[:, 1]) > np.ptp(u[:, 0]) * 1.15 else u; boxes.append([l, u, np.ptp(u, axis=0), size, head])
    boxes.sort(key=lambda b: -b[2][1]); f = 1.
    while True:                                      # shelf packing, shrink until it fits
        x = y = 6; row = 0; pos = []
        for b in boxes:
            W, H = b[2] * f + 12
            if x + W > SK: x, y, row = 6, y + row, 0
            pos.append((x, y)); x += W; row = max(row, H)
        if y + row <= SK and max(b[2][0] * f + 12 for b in boxes) <= SK: break
        f *= .985
    for b, p in zip(boxes, pos): out[lab == b[0]] = b[1] * f + p
    print('skin islands', len(boxes), 'scale', round(f, 3)); keep = np.isin(lab[tri[:, 0]], [b[0] for b in boxes]); return vi, uv, out, tri[keep]


class Canvas:
    """front of the head unrolled; layers in millimetres / 0..1"""
    def __init__(self, rng):
        self.rng = rng; self.H, self.W = int((Y1 - Y0) * 1000 * MM), int((S1 - S0) * 1000 * MM); z = lambda: np.zeros((self.H, self.W)); self.h, self.brow, self.red, self.dark = z(), z(), z(), z()

    def px(self, s, y): return (np.asarray(s) - S0) * 1000 * MM, (Y1 - np.asarray(y)) * 1000 * MM

    def dist(self, line, margin=9.):
        """distance (mm) to a smooth polyline given in mm (s, y-1500) and the running parameter"""
        line = np.asarray(line, float); t = np.linspace(0, 1, len(line)); from scipy.interpolate import CubicSpline; c = CubicSpline(t, line)(np.linspace(0, 1, 60)) if len(line) > 2 else line[0] + (line[1] - line[0]) * np.linspace(0, 1, 60)[:, None]
        X, Y = self.px(c[:, 0] / 1000, 1.5 + c[:, 1] / 1000); x0, x1 = int(max(X.min() - margin * MM, 0)), int(min(X.max() + margin * MM, self.W)); y0, y1 = int(max(Y.min() - margin * MM, 0)), int(min(Y.max() + margin * MM, self.H)); st = 3
        yy, xx = np.mgrid[y0:y1:st, x0:x1:st]; d, i = cKDTree(np.stack([X, Y], 1)).query(np.stack([xx.ravel(), yy.ravel()], 1)); from PIL import Image as I
        up = lambda a: np.asarray(I.fromarray(a.reshape(xx.shape).astype(np.float32)).resize((x1 - x0, y1 - y0), I.BILINEAR)); return np.s_[y0:y1, x0:x1], up(d / MM), up(i / 59.)

    def wrinkle(self, line, depth, width=.8, tint=.25, rough=.45):
        """a crease that swells and fades along its length: no two centimetres are alike"""
        sl, d, t = self.dist(line); q = gaussian_filter(self.rng.standard_normal(90), 1.6 + 6 * self.rng.random()); q /= q.std() + 1e-9; f = np.sin(np.pi * np.clip(t, .02, .98)) ** .6 * np.clip(1 - rough * .5 + rough * .75 * np.interp(t, np.linspace(0, 1, 60), q[15:75]), .05, 1.35); w = width * (.6 + .4 * f); v = -depth * f * np.exp(-(d / w) ** 2) + .38 * depth * f * np.exp(-((d - 2.1 * w) / (1.1 * w)) ** 2)
        self.h[sl] += v; self.dark[sl] = np.maximum(self.dark[sl], tint * f * np.exp(-(d / (w * 1.2)) ** 2))

    def spot(self, layer, s, y, rs, ry, a):
        X, Y = self.px(s / 1000, 1.5 + y / 1000); yy, xx = np.mgrid[0:self.H, 0:self.W]; layer += a * np.exp(-((xx - X) / (rs * MM)) ** 2 - ((yy - Y) / (ry * MM)) ** 2)


def face_canvas(L, rng):
    """L: landmarks in canvas millimetres"""
    import head
    c = Canvas(rng); r = lambda a: rng.uniform(-a, a)
    for sg in (1, -1):
        ox, oy = L['outer'][0] * sg, L['outer'][1]; ix, iy = L['inner'][0] * sg, L['inner'][1]
        for a, l, d in ((34, 11, .20), (16, 16, .32), (0, 19, .38), (-14, 16, .32), (-29, 13, .22), (-45, 9, .12)):             # crow's feet
            a = np.radians(a + r(6)); p0 = np.array([ox + sg * (3.4 + r(.8)) * np.cos(a), oy - 1 + 4.2 * np.sin(a)]); u = np.array([sg * np.cos(a), np.sin(a)]); l *= 1 + r(.25); c.wrinkle([p0, p0 + u * l * .5 + [0, -.6 + r(.5)], p0 + u * l + [0, -2.6 + r(.8)]], d, .55, .17, .8)
        for k, d in ((4.8, .26), (8.6, .22), (12.6, .12)): c.wrinkle([[ix + sg * (1.5 + r(1)), iy - k * .75], [(ix + ox) / 2 - sg * 2, iy - k - 2.6 + r(.6)], [ox - sg * (3 + r(2)), oy - k * .95]], d, .9, .15, .6)      # below the eyes
        for k in range(8): x0 = ix + sg * (3 + 3.0 * k + r(.8)); c.wrinkle([[x0, iy - 6 - r(1.4)], [x0 + sg * (1.4 + r(.8)), iy - 10 - r(1.8)]], .09, .45, .04, .8)
        c.wrinkle([[ix + sg * 1, iy + 5.0], [(ix + ox) / 2, L['lid'] + 3.6], [ox + sg * 2.5, oy + 3.4]], .30, .60, .34, .2)                 # upper lid crease
        nx, ny = L['wing'][0] * sg, L['wing'][1]; mx, my = L['mouth'][0] * sg, L['mouth'][1]
        c.wrinkle([[nx + sg * 1.2, ny + 5], [nx + sg * 4.8, ny - 6], [nx + sg * 6.0, ny - 17], [mx + sg * 6.4, my + 3]], .26, 1.05, .13, .5)      # nose to mouth
        c.wrinkle([[mx + sg * 1.2, my - .5], [mx + sg * 3.4, my - 5], [mx + sg * 3.2, my - 11]], .16, .9, .10, .6)
        for k in range(5): x0 = sg * (2.2 + 2.6 * k + r(.5)); c.wrinkle([[x0, my + 7.5 + r(.8)], [x0 * 1.04, my + 11.5 + r(1.5)]], .09, .42, .05, .8)            # above the lip
        c.wrinkle([[sg * (4.6 + r(.4)), L['brow'] + 1], [sg * (4.0 + r(.4)), L['brow'] + 5], [sg * 5.0, L['brow'] + 9 + r(1.5)]], .15 + r(.04), .75, .07, .6)
        c.spot(c.brow, sg * 14, L['brow'] + 1.2, 7, 3.8, .44); c.spot(c.brow, sg * 25, L['brow'] + 2.8, 11, 3.2, .50); c.spot(c.brow, sg * 38, L['brow'] + .4, 9, 2.2, .36)          # shade under the brow hairs
    for y, d, x0, x1 in ((17.5, .15, -36, 30), (24.5, .19, -30, 39), (26.0, .08, -8, 24), (34.5, .10, -26, 17)):                    # forehead: shallow, interrupted, at uneven distances
        y = L['brow'] + y; m = (x0 + x1) / 2; c.wrinkle([[x0, y - 3 + r(1.5)], [(x0 + m) / 2, y + 1.2 + r(1)], [m, y - .4 + r(1)], [(x1 + m) / 2, y + 1.4 + r(1)], [x1, y - 3 + r(1.5)]], d, .85, .07, 1.)
    for y, d in ((-104, .40), (-118, .34), (-133, .24)): c.wrinkle([[-60, y + 9], [-30, y + 1 + r(2)], [0, y - 3], [30, y + 1 + r(2)], [60, y + 9]], d, 1.3, .13)     # neck
    # flush: cheeks, nose, chin; darker lids and sockets
    for sg in (1, -1):
        c.spot(c.red, sg * 36, -30, 15, 12, .80); c.spot(c.red, sg * 48, -20, 13, 12, .40); ex = sg * (L['inner'][0] * .5 + L['outer'][0] * .5); ey = L['inner'][1]
        c.spot(c.dark, ex, ey + 6.5, 13, 4.2, .26); c.spot(c.dark, ex - sg * 2, ey - 7, 12, 4.5, .22); c.spot(c.dark, sg * L['inner'][0] * .8, ey, 4.5, 6, .18)
    c.spot(c.red, 0, L['wing'][1] + 3, 12, 9, .85); c.spot(c.red, 0, L['mouth'][1] - 24, 11, 8, .30); c.spot(c.red, 0, L['brow'] + 16, 26, 12, .14)
    return c


def freckles(p, cand, rng, n, size, strength):
    """round spots on the skin itself: centres picked among the texels cand (weights), radius in metres. returns their sum at p"""
    o = np.zeros(len(p)); w = cand / cand.sum(); T = cKDTree(p)
    for c in rng.choice(len(p), n, p=w): r = size[0] * (size[1] / size[0]) ** rng.random(); i = np.array(T.query_ball_point(p[c], 2.4 * r)); d = np.linalg.norm(p[i] - p[c], axis=1) / r; o[i] = np.maximum(o[i], strength * rng.uniform(.35, 1.) * np.exp(-d ** 2.6))
    return o


def hair_depth(p):
    """millimetres inside (+) or outside (-) of the hairline, for points of the head"""
    import hair
    ax = np.array([0, np.sin(np.radians(118)), np.cos(np.radians(118))]); u = np.array([1., 0, 0]); v = np.cross(ax, u)
    def flat(d): d = d / np.linalg.norm(d, axis=1, keepdims=True); a = np.arccos(np.clip(d @ ax, -1, 1)); e = np.stack([d @ u, d @ v], 1); return e / (np.linalg.norm(e, axis=1, keepdims=True) + 1e-9) * a[:, None]
    h = flat(hair.hairline()); q = flat(p - hair.C0); d = cKDTree(J.resample(np.r_[h, h[:1]], .01)).query(q)[0] * 92; return np.where(J.inside(h, q), d, -d)


def hands(w, p, n, rng, f3):
    """relief (mm) and tints of the hands: folds on the knuckles, tendons, veins, red joints, sooty cuticles"""
    H = np.zeros(len(p)); red, soot, blue, nail, back = np.zeros((5, len(p)))
    for s in 'LR':
        k = np.nonzero(p[:, 0] * (1 if s == 'L' else -1) > .36)[0]; q = p[k] * 1000; B = lambda i, j, e='head': w.B[f'finger{i}-{j}.{s}'][e] * 1000; wr = w.B['wrist.' + s]['head'] * 1000; mid = B(3, 1) - wr; bk = np.cross(B(2, 1) - B(5, 1), mid); bk /= np.linalg.norm(bk); bk = -bk if bk @ (B(3, 3, 'tail') - B(3, 1)) > 0 else bk; up = n[k] @ bk; dors = smooth(up, .05, .45); h, r, so, bl, nl = H[k], red[k], soot[k], blue[k], nail[k]
        for i in range(1, 6):
            a = [B(i, 1), B(i, 2), B(i, 3), B(i, 3, 'tail')]
            for j in (1, 2):                               # middle and end joints
                u = a[j + 1] - a[j - 1]; u /= np.linalg.norm(u); d = q - a[j]; t = d @ u; rad = np.linalg.norm(d - t[:, None] * u, axis=1); m = np.exp(-(np.maximum(rad - 9, 0) / 2.5) ** 2) * dors; wd = 1.25 if j == 1 else .9; side = np.cross(u, bk); x = d @ side
                for o, dp in ((-2.6, .20), (-1.2, .30), (.2, .34), (1.7, .28), (3.2, .16)): h += -dp * m * np.exp(-((t - o * wd - .055 * x ** 2 * np.sign(o) * .3 - .35 * np.sin(x * .9 + o)) / .42) ** 2)
                r += .75 * m * np.exp(-(t / 6.5) ** 2); h += .30 * m * np.exp(-(t / 5.) ** 2)
            if i > 1:                                      # knuckle and tendon
                d = q - a[0]; dd = np.linalg.norm(d - (d @ bk)[:, None] * bk, axis=1); r += .95 * dors * np.exp(-(dd / 8.5) ** 2); ax = a[0] - wr; L = np.linalg.norm(ax); ax /= L; t = (q - wr) @ ax; d = q - wr - t[:, None] * ax; x = d @ np.cross(ax, bk); h += (0, 0, .40, .30, .44, .22)[i] * dors * np.exp(-(x / 1.9) ** 2) * smooth(t / L, .15, .4) * (1 - smooth(t / L, .88, 1.05))
            t = (q - a[2]) @ (a[3] - a[2]) / ((a[3] - a[2]) @ (a[3] - a[2])); dd = np.linalg.norm(q - a[2] - np.clip(t, 0, 1.2)[:, None] * (a[3] - a[2]), axis=1); u = a[3] - a[2]; L = np.linalg.norm(u); x = (q - a[2]) @ np.cross(u / L, bk); e = np.hypot((t - .66) / .30, x / (5.6 if i == 1 else 4.4)); on = (dd < 12) * (smooth(up, .25, .6) if i > 1 else smooth(np.abs(up) * 0 + n[k] @ np.cross(u / L, np.cross(bk, u / L)), .0, .5)); nl += (1 - smooth(e, .80, 1.05)) * on; so += on * np.exp(-((e - 1.08) / .16) ** 2) + .18 * smooth(t, .3, .9) * (dd < 12)
        e1 = mid / np.linalg.norm(mid); e2 = np.cross(e1, bk); X = np.stack([(q - wr) @ e1, (q - wr) @ e2], 1); L = np.linalg.norm(mid)
        for line in (((-35, 6), (0, 9), (.35 * L, 4), (.62 * L, 11), (.9 * L, 13)), ((.35 * L, 4), (.60 * L, -3), (.92 * L, -5)), ((-30, -9), (.1 * L, -11), (.45 * L, -14), (.85 * L, -17)), ((.45 * L, -14), (.62 * L, -8), (.80 * L, -6)), ((-20, 16), (.2 * L, 20), (.5 * L, 22), (.82 * L, 23))):
            l = np.array(line, float) + rng.uniform(-1.5, 1.5, (len(line), 2)); from scipy.interpolate import CubicSpline; l = CubicSpline(np.linspace(0, 1, len(l)), l)(np.linspace(0, 1, 500)); d = cKDTree(l).query(X)[0]; m = dors * np.exp(-(d / 1.35) ** 2); h = h + rng.uniform(.14, .26) * m; bl += m * .7
        H[k], red[k], soot[k], blue[k], nail[k], back[k] = h, r, so, bl, nl, smooth(up, -.25, .35)
    return H, *(np.clip(a, 0, 1) for a in (red, soot, blue, nail, back))


def bake_skin(w, vi, old, new, tri, solids, own, rng=None):
    import hair, head as head_mod
    rng = np.random.default_rng(8) if rng is None else rng; box = (0, 0, SK, SK); P0 = w.v0[vi]; N0 = vertex_normals(w.v0, w.tri)[vi]; F, ok, ti = interp(None, new, tri, np.concatenate([P0, N0, old, w.p[vi], w.n[vi], w.W[vi]], 1), box); p = F[ok][:, :3]; n = F[ok][:, 3:6]; ou = F[ok][:, 6:8]
    src = [np.asarray(Image.open(SYS + f).convert('RGB'), float) for f in ('/skins/middleage_asian_female/middleage_lightskinned_female_diffuse2.png', '/skins/old_asian_female/old_lightskinned_female_diffuse2.png')]
    def tex(a): return np.stack([map_coordinates(a[..., k], [ou[:, 1] * 2048 - .5, ou[:, 0] * 2048 - .5], order=1, mode='nearest') for k in range(3)], 1)
    mid, old_ = tex(src[0]), tex(src[1]); head = p[:, 1] > 1.36; hand = np.abs(p[:, 0]) > .30; f3 = lambda x, sc: solid_noise(x, sc, rng)
    s, y = cyl(p); L = landmarks(w); cv = face_canvas(L, rng); face = head & (np.abs(s) < .099); front = face & (y > Y0)
    X, Y = cv.px(s, y); g = lambda a: np.where(front, map_coordinates(a, [Y, X], order=1, mode='constant'), 0); h, brow, red, dark = (g(a) for a in (cv.h, cv.brow, cv.red, cv.dark))
    # colour: the older skin gives texture, the younger one softens it; the painted-on hair of the sources is replaced
    c = .45 * mid + .55 * old_; hd = np.where(head & (p[:, 1] > 1.41), hair_depth(p), -99.); bald = smooth(hd, -14, 0) * head; plain = np.array([196, 150, 116.]); c = c + (plain - c) * (.9 * np.clip(bald, 0, 1))[:, None]
    # sun: everything that sees the sky is brown, below the jaw and behind the ears she is paler
    sky = np.clip(.5 + .5 * n[:, 1] + .35 * np.maximum(n[:, 2], 0), 0, 1); under = head * smooth(-n[:, 1], .10, .75) * smooth(-p[:, 1], -1.452, -1.425) + head * (p[:, 1] < 1.42) * .45; under = np.clip(under, 0, 1); tan = np.array([.840, .660, .505]) * (1 - .55 * under)[:, None] + np.array([.915, .775, .645]) * (.55 * under)[:, None]; c = c * tan * (1.035 - .055 * sky)[:, None]
    m = c.mean(0); c = m + (c - m) * [1.08, 1.14, 1.18]; blot = .5 * f3(p, .016) + .5 * f3(p, .006); c = c * (1 + .028 * blot)[:, None]
    ears = head * smooth(np.abs(p[:, 0]), .0765, .086) * (p[:, 1] > 1.45) * (p[:, 1] < 1.545); red = np.clip(red * (1 + .22 * f3(p, .005)) + .60 * ears, 0, 1.1); c = mix(c, (176, 84, 62), np.clip(red * .40, 0, .46)); c = mix(c, (96, 56, 42), np.clip(dark * .85, 0, .6))
    # broken veins on cheeks and nose
    v1 = np.abs(f3(p, .0034)); v2 = np.abs(f3(p, .0021)); vein = np.maximum(np.exp(-(v1 / .055) ** 2), .8 * np.exp(-(v2 / .06) ** 2)) * np.clip(f3(p, .007) * .5 + .45, 0, 1); c = mix(c, (150, 46, 42), np.clip(vein * np.clip(red - .25, 0, 1) * .50, 0, .34))
    lid = np.zeros(len(p))
    for e_ in ('l', 'r'):
        for z, (wd, am) in ((2, (.00085, .80)), (1, (.0006, .30))): lr = head_mod.lash_root(w, e_, z); q_ = np.nonzero(np.linalg.norm(p - lr.mean(0), axis=1) < .03)[0]; dl = cKDTree(resample3(lr, .0002)).query(p[q_])[0]; lid[q_] = np.maximum(lid[q_], am * np.exp(-(dl / wd) ** 2))
    lips = lip_mask(w, p, L); c = mix(c, (142, 78, 66), lips * .36); c = mix(c, (104, 50, 44), lips * .30 * np.exp(-((y - 1.4454) / .0016) ** 2))
    # freckles and sun spots over cheeks, nose, forehead and the backs of the hands
    H1, r1, so, bl, nl, back = hands(w, p, n, rng, f3)
    up = np.clip(n[:, 2] * .8 + n[:, 1] * .3, 0, 1); where = front * up * (np.exp(-((p[:, 1] - 1.489) / .016) ** 2 - ((np.abs(p[:, 0]) - .034) / .020) ** 2) + .35 * np.exp(-((p[:, 1] - 1.500) / .012) ** 2) + .22 * np.exp(-((p[:, 1] - 1.560) / .02) ** 2)) * (1 - lips); where = where * (1 - np.clip(brow * 3, 0, 1)) + 1e-12
    fk = freckles(p, where, rng, 150, (.00045, .00105), .30) + freckles(p, where, rng, 12, (.0014, .0024), .22); bk = hand * back
    if hand.any(): fk = fk + freckles(p, bk + 1e-12, rng, 70, (.0006, .0014), .22) + freckles(p, bk + 1e-12, rng, 12, (.0018, .0030), .20)
    c = mix(c, (108, 64, 42), np.clip(fk * (1 + .25 * f3(p, .0009)), 0, .40))
    if hand.any(): c[hand] = mix(c[hand], (138, 88, 60), np.clip(.30 + .10 * f3(p[hand], .010), 0, .5)); c = mix(c, (166, 78, 60), r1 * .36 * hand); c = mix(c, (112, 96, 88), bl * .09 * hand); c = mix(c, (188, 128, 106), (1 - back) * .22 * hand); c = mix(c, (200, 152, 130), nl * .42 * hand); c = mix(c, (74, 52, 41), np.clip(so * (.24 + .10 * f3(p, .0016) + .08 * f3(p, .005)), 0, .34) * hand)
    inner = (np.abs(p[:, 0]) < .030) & (np.abs(p[:, 1] - 1.4454) < .010) & (p[:, 2] > .085) & (n[:, 2] < .05); c[inner] = c[inner] * .35 + np.array([84, 40, 35.]) * .65
    # roots: the skin darkens in short strokes that run along the strands; below the cap it is as dark as the hair
    st = np.zeros(len(p)); near = hd > -9; k_, s_ = hair.strand_coordinates(p[near]) if near.any() else (0, 0); w1 = np.interp(k_, np.linspace(0, 1, 2600), gaussian_filter(rng.standard_normal(2600), 1.0) / .53); w2 = np.interp(k_, np.linspace(0, 1, 500), gaussian_filter(rng.standard_normal(500), 1.5) / .43); st[near] = np.clip(.85 * smooth(hd[near] + 1.9 * w1 + 1.0 * w2, -3.5, 5.5) + .15 * smooth(hd[near], -8, 2), 0, 1); part = np.exp(-(p[:, 0] / .0009) ** 2) * (hd > 3) * (p[:, 2] > -.045); st = st * (1 - .55 * part); c = mix(c, (50, 38, 31), np.clip(st, 0, .95)); c = mix(c, (60, 42, 33), np.clip(brow * 1.25, 0, .52)); c = mix(c, (54, 36, 30), lid); c = np.clip(c, 36, 232)
    # relief: folds are geometry, wrinkles and pores are normals
    H = np.zeros((SK, SK)); yy, xx = np.nonzero(ok); dens = density(new, P0, tri); a = tex(np.stack([gaussian_filter(src[1].mean(2), 1) - gaussian_filter(src[1].mean(2), 7)] * 3, -1))[:, 0]
    q = rng.standard_normal((SK, SK)); pore = gaussian_filter(q, 1.2) - .9 * gaussian_filter(q, 2.8); pore /= pore.std(); net = np.minimum(np.abs(f3(p, .0016)), 1.) * .5 + np.minimum(np.abs(f3(p, .0030)), 1.) * .5; cheeky = np.exp(-((np.abs(s) - .030) / .020) ** 2 - ((y - 1.475) / .028) ** 2) * front + np.exp(-(s / .014) ** 2 - ((y - 1.480) / .016) ** 2) * front
    H[ok] = h + H1 * hand + .013 * a * (1 - brow) * np.where(head | hand, 1, .6) * (1 - st) + .060 * net * (head | hand) * (1 - lips); H[ok] += np.where(lips > .3, .06 * lip_lines(p, rng), 0) + np.minimum(pore[ok], .8) * (.030 + .032 * np.clip(cheeky, 0, 1)); fill = distance_transform_edt(~ok, return_distances=False, return_indices=True); H = H[fill[0], fill[1]]
    fine = np.clip(pore[ok], -2.2, 1.6); mott = f3(p, .0026) * .55 + f3(p, .0055) * .45; bare = (1 - st) * (1 - .6 * lips); c = c * (1 + bare * (.026 * fine + .030 * mott))[:, None]; c = mix(c, (168, 92, 68), np.clip(.05 * mott, 0, .10) * bare); c = np.clip(c, 36, 232); at = Atlas(SK); at.mask[ok] = True; at.col[ok] = c
    N = F[ok][:, 11:14]; N /= np.linalg.norm(N, axis=1, keepdims=True); at.nrm[ok] = [0, 0, 1]; at.detail(box, H, dens, ok, 1.)
    pp, nn = F[ok][:, 8:11], N; sel = ((xx % 3 == 0) & (yy % 3 == 0)); o = Rays(*solids).ao(pp[sel] + nn[sel] * .0006, nn[sel], 96, .0012, .16); own = Rays(*own); hs = (np.abs(p[sel][:, 0]) > .30); o[hs] = np.maximum(.35 + .65 * np.minimum(own.ao(p[sel][hs] + n[sel][hs] * .0006, n[sel][hs], 96, .0012, .05), 1), .45)            # hands move away from each other: only their own hollows
    o = np.maximum(o, .46 * (1 - smooth(p[sel][:, 1], 1.41, 1.44)))          # under the collar the shade stays soft
    num = np.zeros((SK, SK)); wg = num.copy(); num[yy[sel], xx[sel]] = np.minimum(o, 1); wg[yy[sel], xx[sel]] = 1; num, wg = gaussian_filter(num, 2.6), gaussian_filter(wg, 2.6); at.ao = np.where(wg > 1e-5, num / np.maximum(wg, 1e-5), 1)
    at.ao[ok] = np.minimum(at.ao[ok], 1 - .62 * st)
    oil = np.exp(-(s / .013) ** 2) * smooth(y, 1.45, 1.47) * front + .7 * np.exp(-((np.abs(s) - .040) / .012) ** 2 - ((y - 1.492) / .010) ** 2) * front; rg = .72 - .11 * oil - .14 * lips + .045 * f3(p, .003) + .035 * mott + .085 * np.clip(-pore[ok], -1, 1.5) * bare + .10 * brow + .08 * st + .05 * (1 - front) + .05 * net; at.rgh[ok] = np.clip(rg, .40, .90)
    at.finish(); return at


def resample3(q, h):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; t = np.arange(0, d[-1], h); return np.stack([np.interp(t, d, q[:, k]) for k in range(3)], 1)


def solid_noise(p, scale, rng):
    """smooth 3D noise sampled at points"""
    q = p / scale; lo = q.min(0) - 2; q = q - lo; m = np.ceil(q.max(0)).astype(int) + 3
    if m.prod() > 6e7: return solid_noise(p, scale * 1.6, rng)
    g = rng.standard_normal(m).astype(np.float32); o = map_coordinates(g, q.T, order=1); return o / o.std()


def density(uv, P, tri):
    a3 = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1); q = uv[tri]; a2 = area2(q); return float(np.sqrt(np.median(a2 / np.maximum(a3, 1e-12))))


def landmarks(w):
    """millimetres in (arc, height-1500), her left side"""
    v = w.v0; g = lambda k: np.unique([c[0] for f in w.g[k] for c in f]); lo, up = v[g('helper-l-eyelashes-1')], v[g('helper-l-eyelashes-2')]; mm = lambda p: np.array([np.arctan2(p[0], p[2] - ZC) * RC * 1000, (p[1] - 1.5) * 1000]); al = np.concatenate([lo, up])
    out, inn = al[al[:, 0].argmax()], al[al[:, 0].argmin()]; b = proxy(v, SYS + '/eyebrows/eyebrow001/eyebrow001.mhclo')[0]; b = b[(b[:, 0] > .012) & (b[:, 0] < .045)]; j, d = target('mouth/mouth-lowerlip-volume-incr'); mo = v[j[np.linalg.norm(d, axis=1) > .15 * np.linalg.norm(d, axis=1).max()]]; m = mo[mo[:, 0].argmax()]
    nz = v[target('nose/nose-flaring-incr')[0]]; wn = nz[nz[:, 0].argmax()]
    L = dict(outer=mm(out), inner=mm(inn), lid=(up[:, 1].max() - 1.5) * 1000, brow=(w.B['eye.L']['head'][1] - 1.5) * 1000 + 14.6, mouth=np.array([15.4, -57.6]), wing=mm(wn)); return L


def lip_mask(w, p, L):
    """the lips from the redness of the source skin would bleed; use MakeHuman's lip vertices instead"""
    v = w.v0; i = np.unique(np.concatenate([target('mouth/mouth-upperlip-volume-incr')[0], target('mouth/mouth-lowerlip-volume-incr')[0]])); d = np.concatenate([target('mouth/mouth-upperlip-volume-incr')[1], target('mouth/mouth-lowerlip-volume-incr')[1]]); j = np.concatenate([target('mouth/mouth-upperlip-volume-incr')[0], target('mouth/mouth-lowerlip-volume-incr')[0]]); a = np.zeros(len(v)); np.maximum.at(a, j, np.linalg.norm(d, axis=1)); a /= a.max()
    k = np.nonzero(a > 0)[0]; q = (p[:, 1] < 1.475) & (p[:, 1] > 1.40) & (np.abs(p[:, 0]) < .045) & (p[:, 2] > .05); o = np.zeros(len(p)); dd, ii = cKDTree(v[k]).query(p[q], 4); ww = 1 / (dd + 1e-4) ** 2; r = (a[k][ii] * ww).sum(1) / ww.sum(1); o[q] = smooth(r, .22, .50) * (dd[:, 0] < .006); return o


def lip_lines(p, rng):
    g = gaussian_filter(rng.standard_normal(1200), 3); g /= g.std(); return np.interp(p[:, 0], np.linspace(-.05, .05, 1200), g)

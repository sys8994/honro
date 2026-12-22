"""Skin atlas (2k): repacked islands, CC0 MakeHuman skins as colour base, tan, brows, wrinkles, pores, AO."""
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
        head = c[1] > 1.40; dens = 2750 if head else 1900 if abs(c[0]) > .45 or c[1] < 1.0 else 1000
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
    def __init__(self):
        self.H, self.W = int((Y1 - Y0) * 1000 * MM), int((S1 - S0) * 1000 * MM); z = lambda: np.zeros((self.H, self.W)); self.h, self.brow, self.red, self.dark = z(), z(), z(), z()

    def px(self, s, y): return (np.asarray(s) - S0) * 1000 * MM, (Y1 - np.asarray(y)) * 1000 * MM

    def dist(self, line, margin=9.):
        """distance (mm) to a smooth polyline given in mm (s, y-1500) and the running parameter"""
        line = np.asarray(line, float); t = np.linspace(0, 1, len(line)); from scipy.interpolate import CubicSpline; c = CubicSpline(t, line)(np.linspace(0, 1, 60)) if len(line) > 2 else line[0] + (line[1] - line[0]) * np.linspace(0, 1, 60)[:, None]
        X, Y = self.px(c[:, 0] / 1000, 1.5 + c[:, 1] / 1000); x0, x1 = int(max(X.min() - margin * MM, 0)), int(min(X.max() + margin * MM, self.W)); y0, y1 = int(max(Y.min() - margin * MM, 0)), int(min(Y.max() + margin * MM, self.H)); st = 3
        yy, xx = np.mgrid[y0:y1:st, x0:x1:st]; d, i = cKDTree(np.stack([X, Y], 1)).query(np.stack([xx.ravel(), yy.ravel()], 1)); from PIL import Image as I
        up = lambda a: np.asarray(I.fromarray(a.reshape(xx.shape).astype(np.float32)).resize((x1 - x0, y1 - y0), I.BILINEAR)); return np.s_[y0:y1, x0:x1], up(d / MM), up(i / 59.)

    def wrinkle(self, line, depth, width=.8, tint=.25, rng=None):
        sl, d, t = self.dist(line); f = np.sin(np.pi * np.clip(t, .02, .98)) ** .6; w = width * (.6 + .4 * f); v = -depth * f * np.exp(-(d / w) ** 2) + .38 * depth * f * np.exp(-((d - 2.1 * w) / (1.1 * w)) ** 2)
        self.h[sl] += v; self.dark[sl] = np.maximum(self.dark[sl], tint * f * np.exp(-(d / (w * 1.2)) ** 2))

    def spot(self, layer, s, y, rs, ry, a):
        X, Y = self.px(s / 1000, 1.5 + y / 1000); yy, xx = np.mgrid[0:self.H, 0:self.W]; layer += a * np.exp(-((xx - X) / (rs * MM)) ** 2 - ((yy - Y) / (ry * MM)) ** 2)


def face_canvas(L, rng):
    """L: landmarks in canvas millimetres"""
    c = Canvas(); r = lambda a: rng.uniform(-a, a)
    for sg in (1, -1):
        ox, oy = L['outer'][0] * sg, L['outer'][1]; ix, iy = L['inner'][0] * sg, L['inner'][1]
        for a, l, d in ((34, 13, .22), (17, 17, .34), (2, 19, .38), (-13, 17, .34), (-28, 15, .26), (-44, 12, .16)):             # crow's feet
            a = np.radians(a + r(3)); p0 = np.array([ox + sg * 4.0 * np.cos(a), oy - 1 + 4.6 * np.sin(a)]); u = np.array([sg * np.cos(a), np.sin(a)]); l *= 1 + r(.12); c.wrinkle([p0, p0 + u * l * .5 + [0, -.5], p0 + u * l + [0, -2.2]], d, .62, .20)
        for k, d in ((5.2, .30), (9.2, .26), (13.2, .16)): c.wrinkle([[ix + sg * 2, iy - k * .7], [(ix + ox) / 2 - sg * 2, iy - k - 2.4], [ox - sg * 3, oy - k * .85]], d, .9, .22)      # below the eyes
        c.wrinkle([[ix + sg * 1, iy + 5.5], [(ix + ox) / 2, L['lid'] + 4.2], [ox + sg * 2, oy + 4.4]], .32, .65, .34)                 # upper lid crease
        nx, ny = L['wing'][0] * sg, L['wing'][1]; mx, my = L['mouth'][0] * sg, L['mouth'][1]
        c.wrinkle([[nx + sg * 1.5, ny + 4], [nx + sg * 6.5, ny - 5], [mx + sg * 7, my + 6], [mx + sg * 9, my - 5]], .62, 1.25, .30)      # nose to mouth
        c.wrinkle([[mx + sg * 1.5, my - 1], [mx + sg * 4, my - 7], [mx + sg * 3.5, my - 14]], .34, 1., .22); c.wrinkle([[mx + sg * 14, my + 12], [mx + sg * 17, my + 2], [mx + sg * 15, my - 9]], .16, 1.2, .08)
        c.wrinkle([[sg * 5.2, L['brow'] - 1], [sg * 4.4, L['brow'] + 6], [sg * 6.0, L['brow'] + 13]], .34 + r(.05), .8, .20)
    for i, y in enumerate((14, 21.5, 29.5)):                                                         # forehead
        y = L['brow'] + y; o = r(6); c.wrinkle([[-44 + o, y - 4 + r(1)], [-24, y + 1.6 + r(1)], [0 + o, y - .6 + r(1)], [22, y + 1.8 + r(1)], [43 + o, y - 4 + r(1)]], (.30, .34, .22)[i], .95, .16)
    for y, d in ((-104, .45), (-118, .40), (-133, .3)): c.wrinkle([[-60, y + 9], [-30, y + 1 + r(2)], [0, y - 3], [30, y + 1 + r(2)], [60, y + 9]], d, 1.3, .16)     # neck
    # brows: fairly straight, thick, a little raised at the inner end (worried)
    from PIL import ImageDraw, Image as I
    im = I.new('L', (c.W * 1, c.H * 1)); dr = ImageDraw.Draw(im)
    for sg in (1, -1):
        b = L['brow']; mid = lambda t: np.array([sg * (9.5 + 43 * t), b + 1.6 + 3.2 * np.sin(np.pi * np.clip(t * .82 + .06, 0, 1)) - 6.0 * t ** 2.1 + sg * .5]); half = lambda t: 4.0 * (np.clip(t / .10, .35, 1)) * (1 - .82 * t ** 1.7) + .35
        for i in range(700):
            t = rng.uniform(0, 1) ** .92; v = rng.uniform(-1, 1); p = mid(t) + [0, v * half(t)]; a = np.radians(82 * (1 - t) ** 2.6 + 16 - 34 * t - v * 24 + r(9)); l = rng.uniform(4.2, 7.8) * (1 - .35 * t); q = np.array([p, p + np.array([sg * np.cos(a), np.sin(a)]) * l * .55, p + np.array([sg * np.cos(a - .32), np.sin(a - .32)]) * l]); X, Y = c.px(q[:, 0] / 1000, 1.5 + q[:, 1] / 1000)
            dr.line(list(zip(X, Y)), fill=int(rng.uniform(95, 235)), width=int(rng.choice([2, 2, 3])))
    c.brow = np.clip(gaussian_filter(np.asarray(im) / 255., 1.1) * 1.05 + .16 * gaussian_filter(np.asarray(im) / 255., 9), 0, 1); c.h += .10 * gaussian_filter(c.brow, 1.5)
    # flush and sun
    for sg in (1, -1): c.spot(c.red, sg * 41, -36, 17, 12, .55); c.spot(c.dark, sg * (L['inner'][0] * .55 + L['outer'][0] * .45), L['inner'][1] - 7, 13, 5, .16)
    c.spot(c.red, 0, L['wing'][1] + 4, 13, 9, .55); c.spot(c.red, 0, L['mouth'][1] - 22, 12, 8, .18)
    return c


def bake_skin(w, vi, old, new, tri, solids, own, rng=None):
    rng = np.random.default_rng(8) if rng is None else rng; box = (0, 0, SK, SK); P0 = w.v0[vi]; N0 = vertex_normals(w.v0, w.tri)[vi]; F, ok, ti = interp(None, new, tri, np.concatenate([P0, N0, old, w.p[vi], w.n[vi], w.W[vi]], 1), box); p = F[ok][:, :3]; n = F[ok][:, 3:6]; ou = F[ok][:, 6:8]; W = F[ok][:, 14:]
    src = [np.asarray(Image.open(SYS + f).convert('RGB'), float) for f in ('/skins/middleage_asian_female/middleage_lightskinned_female_diffuse2.png', '/skins/old_asian_female/old_lightskinned_female_diffuse2.png')]
    def tex(a): return np.stack([map_coordinates(a[..., k], [ou[:, 1] * 2048 - .5, ou[:, 0] * 2048 - .5], order=1, mode='nearest') for k in range(3)], 1)
    mid, old_ = tex(src[0]), tex(src[1]); head = p[:, 1] > 1.36; hand = np.abs(p[:, 0]) > .30
    s, y = cyl(p); L = landmarks(w); cv = face_canvas(L, rng); face = head & (np.abs(s) < .099); front = face & (y > Y0)
    X, Y = cv.px(s, y); g = lambda a: np.where(front, map_coordinates(a, [Y, X], order=1, mode='constant'), 0); h, brow, red, dark = (g(a) for a in (cv.h, cv.brow, cv.red, cv.dark))
    # colour: the older skin gives texture, the younger one softens it
    c = .50 * mid + .50 * old_; lum = c.mean(1, keepdims=True); f3 = lambda x, sc: solid_noise(x, sc, rng)
    scalp = smooth(np.degrees(np.arctan2(p[:, 1] - 1.545, np.hypot(p[:, 0], p[:, 2] - .02))), 22, 34) * head; back = smooth(-p[:, 2], -.03, .03) * head
    plain = np.array([196, 150, 116.]); c = c + (plain - c) * (.75 * np.clip(scalp + back * (np.abs(p[:, 0]) < .083), 0, 1))[:, None]
    tan = np.array([.900, .775, .655]); c = c * tan; m = c.mean(0); c = m + (c - m) * [1.06, 1.12, 1.16]
    blot = .5 * f3(p, .016) + .5 * f3(p, .006); c = c * (1 + .022 * blot)[:, None]; c = mix(c, (186, 98, 78), np.clip(red * .30, 0, .4)); c = mix(c, (112, 66, 46), np.clip(dark * .75, 0, .6))
    lips = lip_mask(w, p, L); c = mix(c, (150, 82, 70), lips * .34)
    # freckles and sun spots over cheeks, nose, hands
    fk = np.clip(.75 * f3(p, .0009) + .65 * f3(p, .0016) - 1.45, 0, 1) * 1.1 * np.clip(.35 + .4 * f3(p, .012), 0, 1) * (np.exp(-((p[:, 1] - 1.487) / .022) ** 2) * front + .55 * hand); c = mix(c, (126, 78, 50), np.clip(fk, 0, .22) * (1 - lips))
    if hand.any():
        k = hand; c[k] = mix(c[k], (150, 100, 72), np.clip(.24 + .10 * f3(p[k], .010), 0, .5)); tip = w.X
    inner = (n[:, 2] < .15) & (np.abs(p[:, 0]) < .034) & (p[:, 1] > 1.425) & (p[:, 1] < 1.470) & (p[:, 2] > .095) & (p[:, 2] < .1235); c[inner] = c[inner] * .35 + np.array([84, 40, 34.]) * .65
    c = mix(c, (44, 35, 30), brow * .90); c = np.clip(c, 42, 232)
    at = Atlas(SK); at.mask[ok] = True; at.col[ok] = c
    # relief: folds are geometry, wrinkles and pores are normals
    H = np.zeros((SK, SK)); fine = np.zeros((SK, SK)); yy, xx = np.nonzero(ok); dens = density(new, P0, tri); a = tex(np.stack([gaussian_filter(src[1].mean(2), 1) - gaussian_filter(src[1].mean(2), 7)] * 3, -1))[:, 0]
    q = rng.standard_normal((SK, SK)); pore = gaussian_filter(q, 1.1) - .9 * gaussian_filter(q, 2.6); pore /= pore.std(); H[ok] = h + np.where(brow > .2, 0, 0) + .012 * a * (1 - brow) * np.where(head | hand, 1, .6); H[ok] += np.where(lips > .3, .05 * lip_lines(p, rng), 0)
    H += .030 * np.minimum(pore, .8); H = H + 0
    fill = distance_transform_edt(~ok, return_distances=False, return_indices=True); H = H[fill[0], fill[1]]
    N = F[ok][:, 11:14]; N /= np.linalg.norm(N, axis=1, keepdims=True); at.nrm[ok] = [0, 0, 1]; at.detail(box, H, dens, ok, 1.)
    pp, nn = F[ok][:, 8:11], N; sel = ((xx % 3 == 0) & (yy % 3 == 0)); o = Rays(*solids).ao(pp[sel] + nn[sel] * .0006, nn[sel], 96, .0012, .16); own = Rays(*own); hs = hand[(sel)] if False else (np.abs(p[sel][:, 0]) > .30); o[hs] = np.maximum(.35 + .65 * np.minimum(own.ao(p[sel][hs] + n[sel][hs] * .0006, n[sel][hs], 96, .0012, .05), 1), .45)            # hands move away from each other: only their own hollows
    num = np.zeros((SK, SK)); wg = num.copy(); num[yy[sel], xx[sel]] = np.minimum(o, 1); wg[yy[sel], xx[sel]] = 1
    num, wg = gaussian_filter(num, 2.6), gaussian_filter(wg, 2.6); at.ao = np.where(wg > 1e-5, num / np.maximum(wg, 1e-5), 1)
    oil = np.exp(-(s / .014) ** 2) * smooth(y, 1.43, 1.46) * front + .5 * np.exp(-((np.abs(s) - .034) / .012) ** 2 - ((y - 1.487) / .012) ** 2) * front; rg = .60 - .13 * oil - .14 * lips + .04 * f3(p, .003) * .5 + .10 * brow + .02 * hand; at.rgh[ok] = np.clip(rg, .34, .85)
    at.finish(); return at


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
    L = dict(outer=mm(out), inner=mm(inn), lid=(up[:, 1].max() - 1.5) * 1000, brow=(w.B['eye.L']['head'][1] - 1.5) * 1000 + 19.0, mouth=np.array([23., -52.5]), wing=mm(wn)); return L


def lip_mask(w, p, L):
    """the lips from the redness of the source skin would bleed; use MakeHuman's lip vertices instead"""
    v = w.v0; i = np.unique(np.concatenate([target('mouth/mouth-upperlip-volume-incr')[0], target('mouth/mouth-lowerlip-volume-incr')[0]])); d = np.concatenate([target('mouth/mouth-upperlip-volume-incr')[1], target('mouth/mouth-lowerlip-volume-incr')[1]]); j = np.concatenate([target('mouth/mouth-upperlip-volume-incr')[0], target('mouth/mouth-lowerlip-volume-incr')[0]]); a = np.zeros(len(v)); np.maximum.at(a, j, np.linalg.norm(d, axis=1)); a /= a.max()
    k = np.nonzero(a > 0)[0]; q = (p[:, 1] < 1.475) & (p[:, 1] > 1.40) & (np.abs(p[:, 0]) < .045) & (p[:, 2] > .05); o = np.zeros(len(p)); dd, ii = cKDTree(v[k]).query(p[q], 4); ww = 1 / (dd + 1e-4) ** 2; r = (a[k][ii] * ww).sum(1) / ww.sum(1); o[q] = smooth(r, .22, .50) * (dd[:, 0] < .006); return o


def lip_lines(p, rng):
    g = gaussian_filter(rng.standard_normal(1200), 3); g /= g.std(); return np.interp(p[:, 0], np.linspace(-.05, .05, 1200), g)

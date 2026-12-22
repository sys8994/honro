"""Hair: a smooth cap of strands swept from the centre parting and the hairline back to a low coiled bun (쪽진머리), two rows of fine cards that
start in the skin along the hairline, a few loose hairs at the temples, brows, lashes and the wooden 비녀. Built round the unposed head and moved to
pose space with the head joint. One procedural strand atlas (2048 x 1024), one alpha-tested material; every strand runs along v without a jump,
because the run-time shader takes its direction from that."""
import os, sys
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates, maximum_filter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *

C0 = np.array([0, 1.545, .02]); HW, HH = 2048, 1024
# strand families: (sagittal angle phi, lateral angle lam) in degrees from the start (parting / hairline) to the rim of the bun
a_ = lambda az, el: (np.degrees(np.arctan2(np.sin(np.radians(el)), np.cos(np.radians(el)) * np.cos(np.radians(az)))), np.degrees(np.arcsin(np.cos(np.radians(el)) * np.sin(np.radians(az)))))   # azimuth, elevation
GUIDES = [((142, 1), (156, -2), (169, -3), (182, -3), (193, -2)),
          ((124, .45), (131, 13), (145, 24), (165, 22), (194, 7)),
          ((100, .45), (105, 24), (121, 43), (150, 41), (196, 11)),
          ((62, .42), (71, 25), (94, 49), (138, 53), (199, 16)),
          ((20, .40), a_(31, 34), a_(60, 40), a_(110, 22), a_(160, -18)),
          (a_(31.5, 15.5), a_(40, 24), a_(66, 28), a_(109, 11), a_(160, -21)),
          (a_(50, 6.5), a_(58, 11), a_(78, 13), a_(111, 1), a_(161, -24)),
          (a_(63, -10), a_(71, -5), a_(88, -2), a_(114, -9), a_(163, -26)),
          (a_(100, -27), a_(113, -25), a_(130, -24), a_(148, -25), a_(166, -27)),
          (a_(112, -48), a_(125, -43), a_(141, -38), a_(156, -33), a_(170, -28)),
          (a_(143, -55), a_(150, -48), a_(159, -41), a_(167, -34), a_(175, -28)),
          (a_(183, -58), a_(183, -50), a_(183, -42), a_(183, -35), a_(183, -29))]
KEY = np.array([0, .9, 1.8, 2.8, 3.8, 4.6, 5.3, 6.0, 7.2, 8.0, 8.7, 9.3]); KEY = KEY / KEY[-1]
BUN = (199, 1.)                       # bun centre on the head (phi), distance factor


def direction(phi, lam):
    p, l = np.radians(phi), np.radians(lam); return np.stack([np.sin(l), np.cos(l) * np.sin(p), np.cos(l) * np.cos(p)], -1)


def flow(k, s, side):
    """directions of the strands: k 0..1 from the crown over the parting, forehead, temple and ear to the nape; s 0..1 root to bun"""
    g = np.array(GUIDES, float); D = direction(g[..., 0], g[..., 1]); a = PchipInterpolator(KEY, D, axis=0)(k); d = CubicSpline(np.linspace(0, 1, g.shape[1]), a, axis=1)(s); d /= np.linalg.norm(d, axis=-1, keepdims=True); d[..., 0] *= side; return d


def scalp(ry, d, side):
    o = np.broadcast_to(C0, d.shape).reshape(-1, 3); e = d.reshape(-1, 3) + [side * .002, 0, 0]; e /= np.linalg.norm(e, axis=1, keepdims=True); return (.22 - ry.cast(o + e * .22, -e, 0, .22)[0]).reshape(d.shape[:-1])


def volume(kk, ss, d):
    """height of the hair above the skin: flat on the scalp at the parting and the hairline, 5 to 7 mm further back, a little more behind the ears"""
    nape = smooth(kk, KEY[7], KEY[8]); up = smooth(ss, .02, .34); phi = np.degrees(np.arctan2(d[..., 1], d[..., 2])); back = np.exp(-((phi - 128) / 34) ** 2) * (1 - np.abs(d[..., 0]) ** 2); top = np.exp(-((phi - 104) / 40) ** 2) * (1 - np.abs(d[..., 0]) ** 1.4)
    return .0006 + .0010 * smooth(ss, .0, .06) + .0034 * top * smooth(ss, 0, .09) + .0046 * up * (1 - .20 * nape) + .0034 * back * up - .0020 * np.exp(-((kk - KEY[7]) / .06) ** 2) * up


def rows(n):
    """places along the strands, closer together where they bend: the shader sees every bend of the mesh as a step in the shine"""
    s = np.linspace(0, 1, 200); d = flow(np.linspace(0, 1, 40), s, 1); t = np.gradient(d, s, axis=1); t /= np.linalg.norm(t, axis=2, keepdims=True); c = np.linalg.norm(np.gradient(t, s, axis=1), axis=2); c = gaussian_filter1d(np.sqrt((c ** 2).mean(0)), 6); c = np.r_[0, np.cumsum(.35 * c.mean() + .5 * (c[1:] + c[:-1]))]; return np.interp(np.linspace(0, c[-1], n), c, s)


def columns(n):
    """strands of the cap, closer together where neighbours point different ways (the corners of the forehead, the crown): the shader keeps one
    direction per triangle, so every difference between two strands is an edge in the shine"""
    k = np.linspace(0, 1, 400); d = flow(k, np.linspace(0, 1, 60), 1); t = np.gradient(d, axis=1); t /= np.linalg.norm(t, axis=2, keepdims=True); c = np.gradient(t, axis=0); c -= d * (c * d).sum(2, keepdims=True); c = np.sqrt((np.linalg.norm(c, axis=2) ** 2 * np.linspace(1.3, .5, 60)).mean(1))
    c = gaussian_filter1d(c, 5, mode='nearest'); c = np.r_[0, np.cumsum(.30 * c.mean() + .5 * (c[1:] + c[:-1]))]; return np.interp(np.linspace(0, c[-1], n), c, k)


def sheet(ry, K, R, side, rng):
    """K strands x R points on the raised hair surface"""
    k = columns(K); s = rows(R); d = flow(k, s, side); r0 = scalp(ry, d, side); r = gaussian_filter(r0, (2.2, 1.8), mode='nearest'); r = r + gaussian_filter(maximum_filter(np.maximum(r0 + .0003 - r, 0), (7, 5), mode='nearest'), (1.8, 1.3), mode='nearest');   # smooth on purpose: a kink here is a step in the shine
    kk, ss = np.meshgrid(k, s, indexing='ij'); lift = volume(kk, ss, d) * (1 - .30 * smooth(ss, .75, 1.))
    # broad, shallow locks that run along the strands
    w2 = gaussian_filter1d(rng.standard_normal(K), 1.5); w2 /= np.abs(w2).max(); lift += smooth(ss, .10, .4) * (1 - .3 * smooth(ss, .8, 1)) * .0011 * w2[:, None]
    return C0 + d * (r + lift)[..., None], d, kk, ss


def coil(cb, ux, uy, uz):
    """twisted knot seen from behind: a thick rope wound 1.75 turns, sinking to the middle. uz points away from the head"""
    n = 66; t = np.linspace(0, 1, n); a = 2 * np.pi * (1.62 * t) + 2.0; wo = .0016 * np.sin(9 * t + .5) + .0012 * np.sin(23 * t); r = .0325 * (1 - .74 * t ** 1.15 - .15 * smooth(t, .86, 1.)) + wo; z = .004 + .016 * np.sin(np.pi * np.clip(t * 1.1, 0, 1) * .55); q = .0180 * (1 - .24 * t) * (1 + .09 * np.sin(13 * t + 1) + .05 * np.sin(31 * t)) * (.55 + .45 * smooth(t, 0, .10)) * (1 - .97 * smooth(t, .965, 1.) ** 2)
    line = cb + (np.cos(a) * r)[:, None] * ux + (np.sin(a) * r * 1.06)[:, None] * uy + z[:, None] * uz
    m = 11; ph = np.linspace(0, 2 * np.pi, m + 1); d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.cross(d, uz); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(u, d)
    tw = ph[None] + 5.5 * t[:, None]; rr = q[:, None] * (1 + .085 * np.cos(3 * ph[None] + 0 * t[:, None]))                      # three plies twisting along the rope
    return line[:, None] + (np.cos(tw) * rr)[..., None] * u[:, None] + (np.sin(tw) * rr * .92)[..., None] * v[:, None], t


def piece(name, G, uv, flip=False, col=None):
    P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(*G.shape[:2])); tri = tri[:, ::-1] if flip else tri
    return dict(name=name, P=P, tri=tri, uv=uv.reshape(-1, 2), N=welded_normals(P, tri), col=col)


def card(line, across, width, box, cols=(-1, 1), curl=.03):
    """strand card: across = unit vectors of the width; its edges bend a little towards the head"""
    c = np.array(cols, float); d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); n = np.cross(across, d); n *= np.sign((n * (line - C0)).sum()) or 1; G = line[:, None] + across[:, None] * (c[None, :, None] * np.broadcast_to(width, len(line))[:, None, None] / 2) - n[:, None] * (curl * np.max(width) * (c ** 2 - .3))[None, :, None]; x0, y0, x1, y1 = box; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; t = l / l[-1]
    return G, np.stack(np.broadcast_arrays((x0 + (x1 - x0) * (c + 1) / 2)[None], (y0 + (y1 - y0) * t)[:, None]), -1)


SHEET = (4, 4, 1276, 700); FINE = [(4 + 127 * i, 716, 4 + 127 * i + 118, 1016) for i in range(10)]; ROPE = (1300, 4, 1780, 1016)
BROWS = [(1808, 4, 1920, 344), (1930, 4, 2042, 344)]; LASH = [(1808, 360, 2042, 440), (1808, 454, 2042, 500)]; WISPS = [(1808 + 60 * i, 516, 1808 + 60 * i + 50, 1016) for i in range(4)]


def hairline(n=400):
    """directions along the edge of the hair, closed: her left side down from the forehead to the nape and back up on the right"""
    k = np.linspace(KEY[4], 1, n); d = flow(k, np.array([0.]), 1)[:, 0]; return np.concatenate([d, d[::-1] * [-1, 1, 1]])


def strand_coordinates(p):
    """(k, s) of the strand that passes over points of the scalp; s < 0 in front of the hairline"""
    k = np.linspace(0, 1, 700); s = np.linspace(-.12, .40, 53); d = flow(k, s, 1); kk, ss = np.meshgrid(k, s, indexing='ij'); q = p - C0; q = q / np.linalg.norm(q, axis=1, keepdims=True) * [1, 1, 1]; q[:, 0] = np.abs(q[:, 0]); dd, i = cKDTree(d.reshape(-1, 3)).query(q, 3); w = 1 / (dd + 1e-5); w /= w.sum(1, keepdims=True); return (kk.ravel()[i] * w).sum(1), (ss.ravel()[i] * w).sum(1)


def build(w):
    hv = w.v0.copy(); q = hv[:, 1] > 1.42; hv[q, 0] = np.clip(hv[q, 0], -.0795, .0795); ry = Rays(hv, w.tri); rng = np.random.default_rng(11); out = []; X = w.X['head']
    for sd in (1, -1):
        G, d, kk, ss = sheet(ry, 60, 22, sd, rng); x0, y0, x1, y1 = SHEET; uv = np.stack([x0 + (x1 - x0) * kk, y0 + (y1 - y0) * ss], -1); q = piece('sheet', G, uv); q['ref'] = d.reshape(-1, 3); out.append(q)
    # bun and pin
    bd = direction(BUN[0], 0); r0 = .22 - ry.cast((C0 + bd * .22)[None], -bd[None], 0, .22)[0][0]; cb = C0 + bd * (r0 + .0045); uz = bd * .92 + np.array([0, .10, -.12]); uz /= np.linalg.norm(uz); ux = np.array([1., 0, 0]); uy = np.cross(uz, ux); uy /= np.linalg.norm(uy)
    G, t = coil(cb, ux, uy, uz); x0, y0, x1, y1 = ROPE; n = G.shape[1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G.mean(1), axis=0), axis=1))]; uv = np.stack(np.broadcast_arrays((x0 + 4 + (x1 - x0 - 8) * np.linspace(0, 1, n))[None], (y0 + 4 + (y1 - y0 - 8) * l / l[-1])[:, None]), -1); q = piece('bun', G, uv); q['ref'] = (G - G[:, :-1].mean(1, keepdims=True)).reshape(-1, 3); out.append(q)

    def strand(k0, k1, s0, s1, sd, n, lift):
        """line along the flow and its outward directions; lift(t, volume) above the skin"""
        t = np.linspace(0, 1, n); k = k0 + (k1 - k0) * t ** 1.4; s = s0 + (s1 - s0) * t; d = flow(np.clip(k, 0, 1), s, sd)[np.arange(n), np.arange(n)]; r = gaussian_filter1d(scalp(ry, d, sd), 1.0, mode='nearest'); return C0 + d * (r + lift(t, volume(k, np.maximum(s, 0), d)))[:, None], d, t

    def add(name, L, D, width, box, mirror):
        a = np.cross(np.gradient(L, axis=0), D); a /= np.linalg.norm(a, axis=1, keepdims=True); box = (box[2], box[1], box[0], box[3]) if mirror else box; g, uv = card(L, a, width, box); q = piece(name, g, uv); q['ref'] = np.repeat(D, g.shape[1], 0); out.append(q)
    for sd in (1, -1):
        # hairline: staggered rows of thin cards whose hairs fade out towards the skin
        for row, (n, back, ln) in enumerate(((36, -.030, .17), (27, .004, .18))):
            for i in range(n):
                k = KEY[4] - .010 + (1.0 - KEY[4] + .008) * ((i + rng.uniform(.15, .85)) / n); s0 = back + rng.uniform(-.014, .014); L, D, t = strand(k, k + rng.normal(0, .008), s0, s0 + ln * rng.uniform(.85, 1.15), sd, 5, lambda t, v: .0002 + (v + .0004 + .0002 * row) * smooth(t, .0, .60) - .0012 * smooth(t, .70, 1.)); add('fringe', L, D, rng.uniform(.011, .016) * np.array([.9, 1, 1, 1, 1]), FINE[rng.integers(10)], rng.random() < .5)
        # hairs that have come loose at the temple and in front of the ear; each card holds two or three that run together
        for ph, la, ln, out_, fwd, cv, m in ((*a_(56, 13), .054, .004, .20, -.7, 1), (*a_(70, -2), .058, .003, .12, .8, 2)):
            for z in range(m):
                D = direction(ph + rng.uniform(-3, 3), la + rng.uniform(-3, 3)) * [sd, 1, 1]; t = np.linspace(0, 1, 7); l = ln * rng.uniform(.75, 1.1); side = np.cross(D, [0, 1., 0]) * sd; p0 = C0 + D * (scalp(ry, D[None], sd)[0] + .0025); line = p0 + np.array([0, -1., 0]) * (l * t)[:, None] + D * [1, 0, 1] * (out_ * np.sin(np.pi * t * .8) * rng.uniform(.6, 1.2))[:, None] + side * (l * .20 * cv * np.sin(np.pi * t * rng.uniform(.8, 1.15)) + fwd * l * t ** 2)[:, None]
                q = line - C0; rr = np.linalg.norm(q, axis=1); u = q / rr[:, None]; line = C0 + u * np.maximum(rr, scalp(ry, u, sd) + .0014)[:, None]; add('wisp', line, np.tile(D, (7, 1)), .0055 * rng.uniform(.8, 1.15), WISPS[rng.integers(4)], rng.random() < .5)
    for q in out:
        flip = (q['N'] * q['ref']).sum() < 0
        if flip: q['tri'] = q['tri'][:, ::-1]; q['N'] = -q['N']
        if q['name'] in ('fringe', 'wisp'): n = q['N'] * .15 + q['ref'] * .85; q['N'] = n / np.linalg.norm(n, axis=1, keepdims=True)
    # every card is lit like the cap below it
    cap = [q for q in out if q['name'] == 'sheet']; T = cKDTree(np.concatenate([q['P'] for q in cap])); CN = np.concatenate([q['N'] for q in cap])
    for q in out:
        if q['name'] == 'fringe': d_, i = T.query(q['P'], 4); m = (CN[i] / (d_ + 1e-4)[..., None]).sum(1); m /= np.linalg.norm(m, axis=1, keepdims=True); q['N'] = m
    # 비녀: turned wood, tapered, with a rounded budded head on her left
    s = np.array([-.079, -.074, -.05, 0, .05, .066, .070, .0725, .077, .083, .088, .0905]); r = np.array([.0006, .0022, .0031, .0036, .0039, .0040, .0033, .0052, .0068, .0066, .0044, .0008]); a = np.linspace(0, 2 * np.pi, 9); ax = np.array([.985, .165, .03]); ax /= np.linalg.norm(ax); u = np.cross(ax, [0, 0, 1]); u /= np.linalg.norm(u); v = np.cross(ax, u)
    pc = cb + uz * .0065 + uy * .004; s = CubicSpline(np.arange(12), s)(np.linspace(0, 11, 14)); r = np.maximum(PchipInterpolator(np.arange(12), r)(np.linspace(0, 11, 14)), .0006)
    G = pc + ax * s[:, None, None] + (np.cos(a)[None, :, None] * u + np.sin(a)[None, :, None] * v) * r[:, None, None] + np.array([0, -.002, 0]) * (np.sin(s * 14) ** 2)[:, None, None]
    uv = np.stack(np.broadcast_arrays(((s - s[0]) / np.ptp(s))[:, None], (a / a[-1])[None]), -1); pin = piece('pin', G, uv)
    if (pin['N'] * (G - G[:, :-1].mean(1, keepdims=True)).reshape(-1, 3)).sum() < 0: pin['tri'] = pin['tri'][:, ::-1]; pin['N'] = -pin['N']
    for q in out + [pin]: q['P'] = q['P'] @ X[:3, :3].T + X[:3, 3]; q['N'] = q['N'] @ X[:3, :3].T
    return out, pin


# ---- strand atlas ----------------------------------------------------------------------------------------------------------

def strands(W, H, rng, n, wave=2.5, width=(1.0, 2.2), cover=True, grey=None, taper=False, edge=0., scale=1.):
    """vertical strands -> height, tint (0 dark..1 grey), alpha"""
    hgt = np.zeros((H, W)); tint = np.zeros((H, W)); al = np.zeros((H, W)); y = np.arange(H); X = np.arange(W)
    if cover: hgt += gaussian_filter(rng.random((1, W)), (0, 1.2)) * .3
    fl = gaussian_filter(rng.standard_normal((H, W)), (H / 5, 26), mode='wrap'); fl *= wave / fl.std()
    for i in range(n):
        x0 = rng.uniform(0, W); w = rng.uniform(*width); f = rng.uniform(.4, 1.6, 2); p = rng.uniform(0, 6.3, 2); z = rng.uniform(.25, 1.); g = grey(x0 / W, rng); z = max(z, .72 + .3 * rng.random()) if g > .4 else z
        if taper: c = (x0 - W / 2) * (1 - rng.uniform(.25, .8) * (y / H) ** 1.6) + W / 2
        else: c = np.full(H, x0)
        c = c + fl[:, int(np.clip(x0, 0, W - 1))] + wave * (.13 if cover else .8) * (np.sin(y / H * 6.283 * f[0] + p[0]) + .5 * np.sin(y / H * 6.283 * 2 * f[1] + p[1])); e0 = rng.uniform(-.05, edge) if edge else -1; e1 = rng.uniform(.55, 1.08) if taper else 2.; prof = np.clip((y / H - e0) / .10, 0, 1) if edge else 1.
        ww = w * np.clip((e1 - y / H) / .25, 0, 1) * prof if taper else w * np.ones(H) * prof
        lo = np.floor(c - 3).astype(int)
        for k in range(7):
            xi = lo + k; d = np.abs(xi - c) / np.maximum(ww, .05); a = np.clip(1.25 - d, 0, 1) * (ww > .15); xx = xi % W if cover else np.clip(xi, 0, W - 1); h = z * np.sqrt(np.clip(1 - d * d, 0, 1)) + z * .35
            top = (h > hgt[y, xx]) & (a > .02); hgt[y, xx] = np.where(top, h, hgt[y, xx]); tint[y, xx] = np.where(top, g, tint[y, xx]); al[y, xx] = np.maximum(al[y, xx], a)
    return hgt, tint, al


def drawn(box, lines, widths, tones):
    """tapered hairs drawn at four times the size: lines (n, m, 2) in texels of the box, widths per point (texels); returns height, tint, alpha"""
    from PIL import ImageDraw
    W, H = box[2] - box[0], box[3] - box[1]; z = 4; im = Image.new('L', (W * z, H * z)); tn = Image.new('L', (W * z, H * z)); d, e = ImageDraw.Draw(im), ImageDraw.Draw(tn)
    for l, w, g in zip(lines, widths, tones):
        t = np.gradient(l, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; n = np.stack([-t[:, 1], t[:, 0]], 1) * w[:, None] / 2; q = np.concatenate([l + n, (l - n)[::-1]]) * z; q = [tuple(x) for x in q]; d.polygon(q, fill=255); e.polygon(q, fill=int(g * 255))
    a, g = (np.asarray(i.resize((W, H), Image.BOX), float) / 255 for i in (im, tn)); return .35 + .6 * a, g / np.maximum(a, .05) * (a > .02), a


def grey_strands(T, H, box, rng, n, where, strong=(.45, .95), span=(.35, .95)):
    """single grey hairs over the dark ones: long, one or two texels wide, tapering at both ends. where(rng) -> position across, 0..1"""
    x0, y0, x1, y1 = box; W, R = x1 - x0, y1 - y0
    for _ in range(n):
        u = where(rng); l = rng.uniform(*span); a = rng.uniform(0, 1 - l) if l < 1 else 0; y = np.arange(int(a * R), int((a + l) * R)); t = (y - y[0]) / len(y); c = u * W + rng.uniform(.4, 1.6) * np.sin(y / R * rng.uniform(1.5, 4) + rng.uniform(0, 6)); w = rng.uniform(.75, 1.25) * np.clip(np.minimum(t, 1 - t) / .22, 0, 1) ** .7; g = rng.uniform(*strong)
        for k in range(-2, 3): xi = np.floor(c).astype(int) + k; ok = (xi >= 0) & (xi < W); v = np.clip(w + .5 - np.abs(xi + .5 - c), 0, 1) * g; yy, xx = y[ok] + y0, xi[ok] + x0; T[yy, xx] = np.maximum(T[yy, xx], v[ok]); H[yy, xx] = np.maximum(H[yy, xx], v[ok] * 1.05)


def textures(seed=4):
    rng = np.random.default_rng(seed); H = np.zeros((HH, HW)); T = np.zeros((HH, HW)); A = np.zeros((HH, HW))

    def put(box, q):
        x0, y0, x1, y1 = [int(v) for v in box]
        for D, s in zip((H, T, A), q): D[y0:y1, x0:x1] = s
    none = lambda u, r: r.uniform(0, .07)
    x0, y0, x1, y1 = SHEET; h, t, a = strands(x1 - x0, y1 - y0, rng, 9500, 1.8, (.45, .95), True, none); W, R = x1 - x0, y1 - y0; k = np.arange(W) / W
    # the roots: the first hairs stand alone, the gaps between them close over about two centimetres
    hl = smooth(k, KEY[4] - .012, KEY[4] + .015); rag = gaussian_filter1d(rng.standard_normal(W), 14); rag /= rag.std(); start = hl * (20 + 7 * rag) + (1 - hl) * (.5 + .5 * rag); one = gaussian_filter1d(rng.random((R // 24 + 2, W)), .7, axis=1); one = map_coordinates(one, np.meshgrid(np.arange(R) / 24., np.arange(W), indexing='ij'), order=1); one = np.argsort(np.argsort(one, axis=1), axis=1) / W; span = hl * 62 + (1 - hl) * 6
    a = np.clip((np.clip((np.arange(R)[:, None] - start[None]) / span[None], 0, 1.4) - one) * 5 + .5, 0, 1); put(SHEET, (h, t, a))
    temple = lambda r: float(np.clip(r.choice([KEY[5] + .01, KEY[5] + .05, KEY[4] - .02, KEY[6]], p=[.4, .3, .15, .15]) + r.normal(0, .022), .01, .99)); anywhere = lambda r: r.uniform(.02, .72)
    grey_strands(T, H, SHEET, rng, 64, temple, (.26, .64)); grey_strands(T, H, SHEET, rng, 5, anywhere, (.12, .28))
    x0, y0, x1, y1 = ROPE; h, t, a = strands(x1 - x0, y1 - y0, rng, 3400, 2., (.5, 1.0), True, none); put(ROPE, (h, t, a * 0 + 1)); grey_strands(T, H, ROPE, rng, 9, lambda r: r.uniform(.03, .97), (.2, .5), (.2, .6))
    for b in FINE: put(b, strands(b[2] - b[0], b[3] - b[1], rng, int(rng.integers(40, 56)), 2.6, (.42, .78), False, none, True, .36))
    for b in FINE[::3]: grey_strands(T, H, b, rng, 3, lambda r: r.uniform(.2, .8), (.3, .7), (.5, .9))
    # brows: about 170 hairs each, rising at the inner end, lying down towards the temple. v runs along the brow (0 at the nose), u across it (0 above)
    for z, b in enumerate(BROWS):
        W, L_ = b[2] - b[0], b[3] - b[1]; ls, ws, ts = [], [], []
        for i in range(330):
            t0 = rng.uniform(0, 1) ** .92; half = (.29 * smooth(t0, -.10, .20) * (1 - .72 * t0 ** 1.8) + .02) * W; v = rng.uniform(-1, 1); x = W * .52 + v * half; y = (.03 + .84 * t0) * L_; up = np.radians(62 * (1 - t0) ** 2.4 + 6 - 26 * t0 + v * 24 + rng.uniform(-9, 9)); ln = rng.uniform(34, 58) * (1 - .30 * t0); q = [[x, y]]
            for j in range(4): q.append([q[-1][0] - np.sin(up) * ln / 4, q[-1][1] + np.cos(up) * ln / 4]); up -= .10 + .05 * j
            ls.append(np.array(q)); ws.append(rng.uniform(.9, 1.7) * np.array([.7, 1, .9, .55, .05]) * (.55 + .45 * min(t0 / .12, 1))); ts.append(.30 if rng.random() < .06 else rng.uniform(.02, .10))
        put(b, drawn(b, ls, ws, ts))
    # lashes: short clumps of two and three on a thin dark line at the lid. v from the root to the tip, u along the lid
    for z, (b, n, ln, wd) in enumerate(zip(LASH, (46, 26), (46, 24), (3.4, 1.9))):
        W, L_ = b[2] - b[0], b[3] - b[1]; ls, ws, ts = [], [], []
        for i in range(n):
            c = (i + rng.uniform(.2, .8)) / n * W; lean = (c / W - .35) * 22 + rng.uniform(-3, 3); l = ln * rng.uniform(.65, 1.1)
            for j in range(rng.integers(1, 4)): o = rng.uniform(-3.5, 3.5); y = np.linspace(0, l * rng.uniform(.75, 1), 5); u = y / l; ls.append(np.stack([c + o * (1 - .8 * u) + lean * u ** 1.4, y], 1)); ws.append(wd * np.array([1.1, 1, .8, .5, .06])); ts.append(.05)
        ls.append(np.array([[3., 1.5], [W * .33, 2], [W * .66, 2], [W - 3., 1.5]])); ws.append(np.array([.5, 1, 1, .5]) * (8. if z == 0 else 2.)); ts.append(.05); put(b, drawn(b, ls, ws, ts))
    # wisps: two or three hairs that run together
    for b in WISPS:
        W, L_ = b[2] - b[0], b[3] - b[1]; ls, ws, ts = [], [], []
        for i in range(int(rng.integers(2, 4))): y = np.linspace(0, L_ * rng.uniform(.6, .99), 14); u = y / L_; f = rng.uniform(2, 5); ls.append(np.stack([W / 2 + rng.uniform(-13, 13) * (.25 + np.sin(np.pi * u) * .8) + 3 * np.sin(u * f + i), y], 1)); ws.append(rng.uniform(1.9, 2.7) * np.clip(1.05 - y / y[-1], .02, 1) ** .55); ts.append(.45 if rng.random() < .15 else .04)
        put(b, drawn(b, ls, ws, ts))
    dark = np.array([21, 18, 16.]); grey_ = np.array([128, 121, 113.]); hn = np.clip(H, 0, 1.3) / 1.3; col = dark + (grey_ - dark) * np.clip(T, 0, 1)[..., None] ** 1.05; col *= (.74 + .40 * hn)[..., None]; col += rng.normal(0, .8, H.shape)[..., None]
    for b in BROWS + LASH: sl = np.s_[b[1]:b[3], b[0]:b[2]]; col[sl] = np.array([66, 51, 41.]) + (np.array([122, 111, 100.]) - [66, 51, 41.]) * T[sl][..., None]
    solid_ = distance_transform_edt(A < .5, return_distances=False, return_indices=True); col = np.where((A < .5)[..., None], col[solid_[0], solid_[1]], col)          # colour continues under transparent texels
    dy, dx = np.gradient(gaussian_filter(H, .45)); s = .55; lean = np.zeros_like(H)
    # hairs and locks do not lie equally flat: each catches the light a little earlier or later along its length. This is what breaks the shine of
    # combed hair into streaks, and it hides that the shader knows only one direction per triangle
    for (x0, y0, x1, y1), one, lock in ((SHEET, .15, .15), (ROPE, .10, .10)):
        for amp, sv, su in ((one, 46, .7), (lock, 80, 4.5)): f = gaussian_filter(rng.standard_normal((y1 - y0, x1 - x0)), (sv, su), mode='wrap'); lean[y0:y1, x0:x1] += amp * np.clip(f / f.std(), -2.2, 2.2) * (1 + .9 * (1 - smooth(np.linspace(0, 1, x1 - x0), .22, .44)) * (x0 == SHEET[0]))
    n = np.stack([-dx * s, dy * s + lean, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    for b in BROWS + LASH + WISPS: n[b[1]:b[3], b[0]:b[2]] = [0, 0, 1]
    orm = np.stack([.66 + .34 * hn, .60 + .14 * (1 - hn) + .05 * np.clip(T, 0, 1), 0 * hn], -1); u8 = lambda x: np.clip(x, 0, 255).round().astype(np.uint8)
    return dict(color=Image.fromarray(np.dstack([u8(col), u8(A * 255)]), 'RGBA'), normal=Image.fromarray(u8(n * 127.5 + 127.5)), orm=Image.fromarray(u8(orm * 255)))

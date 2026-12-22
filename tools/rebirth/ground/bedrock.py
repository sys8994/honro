"""Jointed bedrock outcrops: tilted beds cut by two joint sets, kept where they lie inside a mound; soil gathers on the ledges."""
from grid import *
# half extent of the grid (x, y, top); mounds: centre x, y, half axes, height, power (big = steep shoulder); bed dip azimuth, angle; joint azimuth; bed and joint spacing
OUT = [
    dict(size=(2.90, 2.20, 2.30), mounds=[((-.8, .1), (1.9, 1.45), 1.72, 3.), ((1.15, .15), (1.55, 1.25), 1.10, 2.4), ((.1, -.9), (1.7, .85), .50, 3.)], dip=(300, 9), joint=14, bed=(.24, .52), j1=(.8, 1.7), j2=(.55, 1.1), talus=3, round=.035),
    dict(size=(2.55, 2.20, 3.75), mounds=[((-.25, .25), (1.50, 1.30), 2.95, 2.8), ((.60, .0), (1.60, 1.30), 1.75, 2.4), ((-.30, -.40), (2.0, 1.45), .95, 2.4)], dip=(75, 24), joint=32, bed=(.42, 1.15), j1=(.85, 1.9), j2=(.8, 1.7), talus=4, round=.030),
    dict(size=(2.10, 1.90, 2.80), mounds=[((.10, .10), (1.45, 1.20), 2.30, 2.6), ((-.45, -.25), (1.6, 1.35), 1.05, 2.6)], dip=(195, 11), joint=62, bed=(.40, .95), j1=(1.0, 1.9), j2=(.95, 1.6), talus=3, round=.065),
    dict(size=(2.90, 1.80, 2.30), mounds=[((-.5, .05), (2.2, 1.15), 1.78, 2.2), ((1.4, -.1), (1.25, .95), .95, 2.2)], dip=(10, 13), joint=5, bed=(.14, .34), j1=(1.0, 2.2), j2=(.7, 1.3), talus=2, round=.030),
    dict(size=(2.80, 2.20, 3.90), mounds=[((-.70, .45), (1.75, 1.10), 3.20, 2.6), ((.75, .40), (1.7, 1.2), 1.95, 2.6), ((.1, -.45), (2.3, 1.35), .95, 2.2)], dip=(145, 13), joint=80, bed=(.30, 1.0), j1=(.9, 2.1), j2=(.8, 1.7), talus=4, round=.024, stagger=(.75, 1.85, .70, 1.55), beds=(.70, .55, .30, .95, .26, .40, 1.05, .30, .62, .36, .90, .5)),
]      # stagger: every bed has joints of its own; beds: thickness one by one
FLOOR = -.84


def steps(rng, lo, hi, spacing):
    e = [lo - rng.uniform(0, spacing[0])]
    while e[-1] < hi: e.append(e[-1] + spacing[0] + (spacing[1] - spacing[0]) * rng.beta(1.3, 1.8))
    return np.array(e)


def tidy(g, f, thin=.055, low=.10):
    """no sheets thinner than about 11 cm, no flat chips that barely show above the ground beside the rock"""
    core = ndi.distance_transform_edt(f < 0) * g.h > thin; f = np.maximum(f, (ndi.distance_transform_edt(~core) * g.h - thin * 1.12).astype(np.float32))
    z = np.broadcast_to(g.Z, f.shape); top = np.where(f < 0, z, -9.).max(2); far = ndi.distance_transform_edt(~(top > low)) * g.h      # column height; distance from real rock
    cut = smooth(far, .05, .14) * (top > -.02); k = (ndi.gaussian_filter(ndi.maximum_filter(cut, 3), 1.) * (top <= low))[..., None]; return np.where(k > .01, smax(f, g.Z + .16 * k - .10, .02), f).astype(np.float32)


def outcrop(i, h=.025):
    s = OUT[i]; rng = np.random.default_rng(830 + i); X, Y, Z = s['size']; g = Grid((-X - .42, -Y - .42, FLOOR - .06), (X + .42, Y + .42, Z), h); b = direction(s['dip'][0], 90 - s['dip'][1]); j1 = direction(s['joint'], 0) + 0.; j1 -= b * (j1 @ b); j1 /= np.linalg.norm(j1); j2 = np.cross(b, j1); sk = math.radians([14, -18, 9, 20, -12][i]); j2 = j2 * math.cos(sk) + j1 * math.sin(sk); warp = [g.noise(2.0, 40 * i + 20 + k, .085 if k < 2 else .05) + g.noise(.8, 40 * i + k, .035) + g.noise(.28, 40 * i + 5 + k, .008) for k in range(3)]
    c1, c2, c3 = (g.plane(n, 0) + w for n, w in zip((j1, j2, b), warp)); f = g.full(9.); R = math.hypot(X, Y); E1, E2 = steps(rng, -R, R, s['j1']), steps(rng, -R, R, s['j2']); beds = steps(rng, FLOOR - .7, Z + .5, s['bed']) if 'beds' not in s else FLOOR - .7 + np.cumsum((0,) + s['beds']); occ = np.zeros((0, 4)); n2 = Noise(50 + i)

    def top(x, y):
        return max(hh * (1 - (((x - m[0]) / a[0]) ** 2 + ((y - m[1]) / a[1]) ** 2) ** (p / 2)) if ((x - m[0]) / (a[0] * 1.25)) ** 2 + ((y - m[1]) / (a[1] * 1.25)) ** 2 < 1.6 else -9 for m, a, hh, p in s['mounds'])
    blocks = 0
    for k in range(len(beds) - 1):
        z0, z1 = beds[k], beds[k + 1]; new = []; off = rng.normal(0, .10, (2, 60))
        e1 = E1 + off[0][: len(E1)]; e2 = E2 + off[1][: len(E2)]
        if 'stagger' in s: r2 = np.random.default_rng([77, i, k]); a = s['stagger']; e1, e2 = steps(r2, -R, R, a[:2]), steps(r2, -R, R, a[2:]); inset = .14
        else: inset = .085
        for u in range(len(e1) - 1):
            for v in range(len(e2) - 1):
                c = j1 * (e1[u] + e1[u + 1]) / 2 + j2 * (e2[v] + e2[v + 1]) / 2 + b * (z0 + z1) / 2; flare = 1 + .16 * smooth(.5 - c[2], 0, .7)      # the foot spreads into the ground
                if abs(c[0]) > X - .2 or abs(c[1]) > Y - .2: continue
                pts = [c + j1 * a_ * (e1[u + 1] - e1[u]) + j2 * b_ * (e2[v + 1] - e2[v]) + b * d_ * (z1 - z0) for a_ in (-.33, 0, .33) for b_ in (-.33, 0, .33) for d_ in (-.3, .3)]
                if np.mean([q[2] < top(q[0] / flare, q[1] / flare) for q in pts]) < .46 + .5 * (n2(np.array([c * .9 + 9]))[0] - .5): continue
                if len(occ) and c[2] > .15:         # needs support from the bed below
                    q = (occ[:, 0] < e1[u + 1]) & (occ[:, 1] > e1[u]) & (occ[:, 2] < e2[v + 1]) & (occ[:, 3] > e2[v]); ov = np.clip(np.minimum(occ[q, 1], e1[u + 1]) - np.maximum(occ[q, 0], e1[u]), 0, None) * np.clip(np.minimum(occ[q, 3], e2[v + 1]) - np.maximum(occ[q, 2], e2[v]), 0, None)
                    if ov.sum() < .45 * (e1[u + 1] - e1[u]) * (e2[v + 1] - e2[v]): continue
                new.append((e1[u], e1[u + 1], e2[v], e2[v + 1])); r = np.array([e1[u + 1] - e1[u], e2[v + 1] - e2[v], z1 - z0]) / 2 + .16; ext = np.abs(np.stack([j1, j2, b], 1)) @ r; a = np.maximum(((c - ext - g.lo) / h).astype(int), 0); z = np.minimum(((c + ext - g.lo) / h).astype(int) + 2, g.shape)
                if (a >= z).any(): continue
                sl = tuple(slice(p, q) for p, q in zip(a, z)); in_ = rng.uniform(0, 1, 6) ** 2 * inset * (.5 if c[2] < 0 else 1); t = rng.normal(0, .055, (3, 2)); C1, C2, C3 = c1[sl], c2[sl], c3[sl]; A, B_, C_ = C1 - (e1[u] + e1[u + 1]) / 2, C2 - (e2[v] + e2[v + 1]) / 2, C3 - (z0 + z1) / 2; kr = s['round'] * rng.uniform(.5, 1.9); d = np.full(A.shape, -9., np.float32)
                w1, w2, w3 = r - .16; tt = t[2] * np.clip(.35 / max(w1, w2), 0, 1); faces = [A * 1 - w1 + in_[0] + C_ * t[0, 0] + B_ * t[0, 1], -A - w1 + in_[1] + C_ * t[0, 1], B_ - w2 + in_[2] + C_ * t[1, 0], -B_ - w2 + in_[3] + C_ * t[1, 1], C_ - w3 + in_[4] * .8 + A * tt[0] + B_ * tt[1], -C_ - w3 - .02]
                for q in faces: d = smax(d, q, kr)
                if rng.random() < .55:               # a broken corner
                    q = np.array([rng.choice([-1, 1]), rng.choice([-1, 1]), rng.uniform(-.2, 1.)]) * rng.uniform(.5, 1, 3); q /= np.linalg.norm(q); d = smax(d, A * q[0] + B_ * q[1] + C_ * q[2] - (abs(q[0]) * w1 + abs(q[1]) * w2 + abs(q[2]) * w3 - rng.uniform(.06, .24)), .02)
                f[sl] = np.minimum(f[sl], d); blocks += 1
        occ = np.array(new) if new else np.zeros((0, 4))
    x, y = g.X[:, :, 0], g.Y[:, :, 0]; T = np.max([hh * (1 - (((x - m[0]) / a[0]) ** 2 + ((y - m[1]) / a[1]) ** 2 + 1e-6) ** (p / 2)) for m, a, hh, p in s['mounds']], 0).astype(np.float32); T = np.maximum(T, -3.); gy, gx = np.gradient(ndi.gaussian_filter(T, 2), h); mound = (g.Z - T[..., None]) / np.sqrt(1 + gx ** 2 + gy ** 2)[..., None] - .16 + .05 * g.noise(.7, 60 + i); f = smax(smin(f, np.maximum(mound + .52 + .06 * g.noise(.45, 64 + i), g.Z - T.max() * .80), .05), mound - 1.6 * smooth(.42 - g.Z, 0, .5), .11)      # corners that stand proud of the mound are weathered off
    for t in range(s['talus']):                      # fallen blocks at the foot
        a = rng.uniform(0, 6.28); x, y = math.cos(a) * (X - .55), math.sin(a) * (Y - .5); rr = rng.uniform(.28, .48); d = g.full(-9.); c = np.array([x, y, rr * rng.uniform(-.15, .20)])
        k = np.arange(13) + .5; q = 1 - 2 * k / 13; dirs = np.stack([np.sqrt(1 - q * q) * np.cos(k * 2.4 + a), np.sqrt(1 - q * q) * np.sin(k * 2.4 + a), q], 1) + rng.normal(0, .28, (13, 3))
        for n in dirs: n /= np.linalg.norm(n); d = smax(d, g.plane(n, n @ c + rr * rng.uniform(.62, .95)) + warp[0], .045)
        f = np.minimum(f, d)
    f = f + g.fbm(.22, 60 + i, 3, .55) * np.float32(.009); q = g.noise(.9, 70 + i, .10) + g.noise(.3, 71 + i, .03); lim = np.maximum(smax(np.abs(g.X) - X + .10 + q, np.abs(g.Y) - Y + .10 - q, .3), g.Z - (Z - .1)); return g, smax(f, lim, .08), blocks


def close_gaps(f, h, r):
    """fill slits narrower than 2 r; everything else stays"""
    p = int(r / h) + 3; solid = np.pad(f < 0, p, mode='edge'); d = ndi.distance_transform_edt(~solid) * h < r; e = r - ndi.distance_transform_edt(d) * h; return np.minimum(f, e[(slice(p, -p),) * 3] + .3 * h).astype(np.float32)


def heal(g, f, r, size, seed, share=.5):
    """joints die out: in patches the slits are closed"""
    m = smooth(g.noise(size, seed), share - .06, share + .06); return (f * (1 - m) + np.minimum(f, close_gaps(f, g.h, r)) * m).astype(np.float32)


def ledge_soil(g, f, seed, amount=.13):
    """wedges of soil against the risers of flat ledges and in open joints; returns the soil surface as a distance"""
    solid = f < 0; nz = g.shape[2]; H = np.where(solid.any(2), g.ax[2][nz - 1 - np.argmax(solid[:, :, ::-1], 2)], -2.).astype(np.float32); r = int(.10 / g.h); up = ndi.grey_dilation(H, footprint=np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r); riser = up - H > .13; d = ndi.distance_transform_edt(~riser) * g.h; hs = ndi.median_filter(H, 5); gy, gx = np.gradient(ndi.gaussian_filter(hs, 2), g.h); flat = 1 - smooth(np.hypot(gx, gy), .5, 1.1); n = g.noise(.5, seed)[:, :, 0] * .5 + g.noise(.16, seed + 1)[:, :, 0] * .25 + .55; w = np.clip(amount * np.clip(n * 1.5 - .25, 0, 1.2) * np.exp(-d / .22) - .22 * d, -.08, .12); w = np.where(H > .10, w, -.08) - .30 * (1 - flat); hole = ndi.grey_closing(H, footprint=np.hypot(*np.mgrid[-3:4, -3:4]) <= 3.2) - H; w = np.maximum(w, np.where((hole > .10) & (H > 0), np.minimum(hole * .45, .30), -.08)); k = (up - H < .10) | (w > 0); w = ndi.gaussian_filter(np.where(k, w, 0), 2.2) / np.maximum(ndi.gaussian_filter(k.astype(np.float32), 2.2), .05); S = hs + w + g.noise(.06, seed + 2)[:, :, 0] * .006 * (w > -.02); S = np.where(w > -.03, S, -3); return np.maximum((g.Z - S[..., None]) * .85, (H - .10)[..., None] - g.Z)

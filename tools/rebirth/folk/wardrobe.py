"""The garments of the cast as patterns on a given body, draped one over the other. A drape is a dict: v (idle pose), T, P (pattern plane), side, lab, C, front and `path`, every frame of the fitting."""
from drape import *


def closest(p, V, N, tree=None):
    d, i = (tree or cKDTree(V)).query(p); return ((p - V[i]) * N[i]).sum(-1), N[i]


def outside(p, V, tri, gap, k=3):
    """push points out of a surface until they keep `gap`"""
    N = vertex_normals(V, tri); t = cKDTree(V); p = p.copy()
    for _ in range(k): d, n = closest(p, V, N, t); p += n * np.maximum(gap - d, 0)[..., None]
    return p


class Fit:
    """one person's fitting: body, frames and what is already worn"""
    def __init__(self, body, seed=1, **k):
        self.b = body; self.w = Wearer(body, **k); self.rig = body.rig; self.rng = np.random.default_rng(seed); self.worn = {}; self.chest = self.rig.idx['chest' if 'chest' in self.rig.idx else 'core']; self.k = self.rig.rest[self.rig.idx['head']][1] / 1.405; self.nx = .068 * self.k; self.ny = float(self.w.top(self.nx)[0]) + .006

    def follow(self, p, joint, f, frm=0):
        M = self.w.M[f][joint] @ np.linalg.inv(self.w.M[frm][joint]); return p @ M[:3, :3].T + M[:3, 3]

    def neckline(self, pt, vee, lift=0., gap=.008, stand=1.):
        """places of the neck edge: up against the back of the neck, over the shoulders, down the chest to where the sides cross"""
        from scipy.interpolate import CubicSpline
        k = self.k; I = np.nonzero(pt.lab == 'n')[0]; I = np.unique(np.r_[I, [int(np.argmin(np.hypot(pt.P[:, 0] - s * self.nx, pt.P[:, 1] - self.ny))) for s in (1, -1)]]); V = self.w.V[0][:BODY_N]; tri = self.b.tri; keep = (np.abs(V[tri][:, :, 0]).max(1) < .16); drop = self.ny - vee[1]
        def curve(sg):
            q = [(0, .012 * stand, -.040), (sg * .036, .010 * stand, -.031), (sg * .066, 0, .000), (sg * .062, -.2 * drop, .042)]; q = [np.array([x * k, self.ny + y, z * k]) for x, y, z in q]
            for t, x in ((.48, .044), (.76, .020)): x = sg * x * k; q.append(np.array([x + (vee[0] - x) * t ** 3, self.ny - drop * t, .075 + .02 * t]))
            q.append(np.array([vee[0], vee[1], .10])); q = np.array(q)
            for j in range(3, len(q)):                 # on the chest: straight in from the front
                h = V[(np.abs(V[:, 0] - q[j, 0]) < .014) & (np.abs(V[:, 1] - q[j, 1]) < .014)]; q[j, 2] = h[:, 2].max() + gap if len(h) else q[j, 2]
            d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1) ** .5)]; c = CubicSpline(d, q)(np.linspace(0, d[-1], 400)); c = outside(c, V, tri[keep], gap); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; side = s[np.argmin(np.abs(np.arange(400) - 400 * d[2] / d[-1]))] / s[-1]
            return (lambda u: np.stack([np.interp(u * s[-1], s, c[:, a]) for a in range(3)], -1)), side
        cv = {s: curve(s) for s in (1, -1)}; out = np.zeros((len(I), 3))
        for n, i in enumerate(I):
            x, y = pt.P[i]; back = pt.side[i] < 0
            if back: c, m = cv[1 if x >= 0 else -1]; u = m * min(abs(x) / self.nx, 1)
            else: c, m = cv[1 if x > vee[0] else -1]; u = m + (1 - m) * np.clip((self.ny - y) / (self.ny - vee[1]), 0, 1)
            out[n] = c(u) + [0, lift, 0]
        self.collar = {s: cv[s] for s in cv}; return I, out

    def ring(self, idx, ang, side, t, r, bone='fore', to='hand', wob=.0, along=None):
        """positions round a limb in the open pose: t along bone->to; ang 0 = up/outside"""
        M = self.w.rig.world(self.w.a); a, b = (M[self.rig.idx[q + side]][:3, 3] for q in (bone, to)); d = unit(b - a); u = np.array([0, 1., 0]) if abs(d[1]) < .7 else np.array([1. if side == 'L' else -1., 0, 0]); u = unit(u - d * (u @ d)); z = unit(np.cross(d, u)); z = z if z[2] > 0 else -z
        c = a + (b - a) * t; c = c + d * (np.zeros(len(ang)) if along is None else along)[:, None]; r = r * (1 + wob * np.sin(5 * ang + 1) + wob * .7 * np.sin(9 * ang)); return c + (np.cos(ang)[:, None] * u + np.sin(ang)[:, None] * z) * np.asarray(r)[..., None]

    def girth(self, side, t, bone='fore', to='hand'):
        """radius of the limb there"""
        M = self.w.rig.world(self.w.a); a, b = (M[self.rig.idx[q + side]][:3, 3] for q in (bone, to)); d = unit(b - a); V = self.w.V[0][:BODY_N]; w = self.b.W[:BODY_N][:, [self.rig.idx[bone + side], self.rig.idx[to + side]]].sum(1); q = V[w > .5] - (a + (b - a) * t); h = q @ d; q = q[np.abs(h) < .012]; return np.linalg.norm(q - np.outer(q @ d, d), axis=1).mean()

    def drape(self, name, pt, X, pins=(), over=(), flesh=(-9, 9), rest=None, frames=None, thick=.0035, arms=True, **k):
        """pins: (indices, joint or None, places in the open pose, frames to get there)"""
        fr = frames or self.w.frames; idx = np.concatenate([p[0] for p in pins]) if len(pins) else np.zeros(0, int); idx, u = np.unique(idx, return_index=True)
        def at(f):
            out = []
            for i, joint, goal, n in pins: q = X[i] + (goal - X[i]) * smooth(f, 0, n)[..., None]; out.append(self.follow(q, joint, min(f, self.w.frames)) if joint is not None else q)
            return np.concatenate(out)[u]
        hem = np.clip(1 - cKDTree(pt.P[pt.border]).query(pt.P)[0] / .02, 0, 1)
        col = [self.w.flesh(*flesh, arms=arms)] + [(self.worn[o]['path'], self.worn[o]['T']) for o in over]
        path = simulate(X, pt.T, pt.rest() if rest is None else rest, col, fr, idx, at if len(idx) else None, hem, label=name, thick=thick, **k)
        self.worn[name] = dict(v=path[-1].astype(float), T=pt.T, P=pt.P, side=pt.side, lab=pt.lab, C=pt.C, front=pt.front, path=path, E=pt.E); return self.worn[name]

    # ------------------------------------------------------------ garments
    def tee(self, name, reach, width, pit, half, hem, vee, line=.30, belly=.03, over=(), cuff=None, belt=None, H=.011, depth=1., hemhalf=None, lift=.004, grip=None, flesh=(.45, 1.6), gap=.009, flare=None, **k):
        """reach: half span of the sleeves, hem: height, pit: below the shoulder, vee: (x, below the neck)"""
        nk = (self.nx, self.ny); vee = (vee[0], self.ny - vee[1]); pt = tee(nk, line, reach, width, np.array([half - .002, self.ny - pit]), half, hem, hemhalf, vee, belly=belly, H=H, flare=flare)
        ax = np.abs(pt.P[:, 0]); seam = cKDTree(pt.P[pt.side == 0]).query(pt.P)[0]; dep = np.interp(ax, [0, .2, .3, .7], [.17 * depth, .15 * depth, .085, .06]) * np.minimum(1, seam / np.interp(ax, [0, .2, .3], [.08, .07, .05])) ** .5; X = np.c_[pt.P[:, 0], pt.P[:, 1] + lift, pt.side * dep]
        I, goal = self.neckline(pt, vee, gap=gap, lift=0); pins = [(I, self.chest, goal, self.w.settle)]; rest = pt.rest()
        if belt:                                       # cloth drawn in by a sash: (height, room over what is worn, bone)
            y, room = belt[:2]; bone = belt[2] if len(belt) > 2 else 'hips'; i = np.nonzero(np.abs(pt.P[:, 1] - y) < H * .62)[0]; w = np.interp(y, [hem, self.ny - pit], [hemhalf or half + .02, half]); a = np.pi / 2 * np.clip(pt.P[i, 0] / w, -1, 1); a = np.where(pt.side[i] < 0, np.pi - a, a); V = [self.w.V[0][:BODY_N][self.b.W[:BODY_N][:, [self.rig.idx[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']].sum(1) < .2]] + [self.worn[o]['path'][self.w.settle + 5] for o in over if o != 'hoop']; V = np.concatenate(V); q = V[(np.abs(V[:, 1] - y) < .025) & (np.abs(V[:, 0]) < .20 * self.k)]; cz = (q[:, 2].max() + q[:, 2].min()) / 2; q = q[:, [0, 2]] - [0, cz]; D = np.stack([np.sin(a), np.cos(a)], 1); from scipy.spatial import ConvexHull; hv = q[ConvexHull(q).vertices]; e = np.roll(hv, -1, 0) - hv; nn = unit(np.stack([e[:, 1], -e[:, 0]], 1)); off = (nn * hv).sum(1); nn[off < 0] *= -1; off = np.abs(off); dd = D @ nn.T; R = np.min(np.where(dd > 1e-9, off / np.maximum(dd, 1e-9), 9), 1) + room
            R = R + .0045 * np.sin(23 * a + 1) * np.sin(5 * a + 2); pins.append((i, self.rig.idx[bone], np.stack([D[:, 0] * R, pt.P[i, 1] + lift, D[:, 1] * R + cz], 1), self.w.settle + 4))
        if cuff:                                       # rolled ends hold on to the forearm: (place along the forearm, slack)
            t, slack = cuff[:2]
            for s, sg in (('L', 1), ('R', -1)):
                i = np.nonzero(pt.P[:, 0] * sg > reach - .022)[0]; f = np.clip((self.ny - line * (reach - self.nx) - pt.P[i, 1]) / width, 0, 1); a = np.pi * f * np.where(pt.side[i] < 0, -1, 1); r = self.girth(s, t) + slack; pins.append((i, self.rig.idx['fore' + s], self.ring(i, a, s, t, np.full(len(i), r), wob=.03, along=pt.P[i, 0] * sg - reach), self.w.settle + 6))
        elif flare:                                    # a wide sleeve lies on the wrist with its upper edge and hangs open below it
            for s, sg in (('L', 1), ('R', -1)):
                f = np.clip((self.ny - line * (np.abs(pt.P[:, 0]) - self.nx) - pt.P[:, 1]) / width, 0, 1); i = np.nonzero((pt.P[:, 0] * sg > reach - .022) & (f < .16))[0]; a = np.pi * f[i] * np.where(pt.side[i] < 0, -1, 1) * 1.6; pins.append((i, self.rig.idx['fore' + s], self.ring(i, a, s, .90, np.full(len(i), self.girth(s, .88) + .005), along=pt.P[i, 0] * sg - reach), self.w.settle + 6))
        d = self.drape(name, pt, X, pins, over, flesh, rest=rest, **k); d['vee'] = vee; d['cut'] = dict(reach=reach, width=width, flare=flare, line=line, neck=nk, half=half, hem=hem); return d

    def breeches(self, name='baji', half=.27, top=None, crotch=.10, knee=.215, ankle=.10, H=.012, grip=.0, foot=None, **k):
        """바지 gathered at the waist and above the ankle bone"""
        r = self.rig.rest; hip, kn, an = (r[self.rig.idx[q + 'L']] for q in ('thigh', 'shin', 'boot')); y0 = top or hip[1] + .17; cy = hip[1] - crotch; ay = foot or an[1] + .035; x = hip[0]; M = self.w.rig.world(self.w.a); kx, ax = M[self.rig.idx['shinL']][0, 3], M[self.rig.idx['bootL']][0, 3]
        pt = breeches(half, y0, cy, (kx - knee / 2 + .004, kx + knee / 2 + .012), kn[1], (ax - ankle * .6, ax + ankle * .7), ay, H=H); seam = cKDTree(pt.P[pt.side == 0]).query(pt.P)[0]; X = np.c_[pt.P, pt.side * np.interp(pt.P[:, 1], [ay, kn[1], cy, y0], [.07, .10, .15, .16]) * np.minimum(1, seam / .075) ** .5]; pins = []
        i = np.nonzero(pt.lab == 'w')[0]; i = np.unique(np.r_[i, np.nonzero(pt.P[:, 1] > y0 - .006)[0]]); V = self.w.V[0][:BODY_N]; a = np.pi * .5 * pt.P[i, 0] / half; a = np.where(pt.side[i] < 0, np.pi - a, a); R = V[(np.abs(V[:, 1] - y0) < .02) & (np.abs(V[:, 0]) < .19) & (self.b.W[:BODY_N][:, [self.rig.idx[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']].sum(1) < .2)]; rx, rz, cz = np.abs(R[:, 0]).max() + .008, (R[:, 2].max() - R[:, 2].min()) / 2 + .008, (R[:, 2].max() + R[:, 2].min()) / 2; w = .004 * np.sin(30 * a)
        pins.append((i, self.rig.idx['hips'], np.stack([np.sin(a) * (rx + w), np.full(len(i), y0), np.cos(a) * (rz + w) + cz], 1), 8))
        for s, sg in (('L', 1), ('R', -1)):
            i = np.nonzero((pt.P[:, 1] < ay + .004) & (pt.P[:, 0] * sg > 0))[0]; q = pt.P[i, 0] * sg; f = np.clip((q - (ax - ankle * .6)) / (ankle * 1.3), 0, 1); a = np.where(pt.side[i] < 0, -1, 1) * np.pi * (1 - f); M_ = self.w.rig.world(self.w.a); k_, b_ = M_[self.rig.idx['shin' + s]][:3, 3], M_[self.rig.idx['boot' + s]][:3, 3]; t = (k_[1] - ay) / (k_[1] - b_[1]); rad = self.girth(s, min(t, .9), 'shin', 'boot') + .003; pins.append((i, self.rig.idx['shin' + s], self.ring(i, a, s, t, rad * (1 + .07 * np.sin(11 * a)), 'shin', 'boot'), 12))
        d = self.drape(name, pt, X, pins, (), (-.1, y0 + .12), **k); d['cut'] = dict(top=y0, ankle=ay); return d

    def chima(self, name='chima', band=None, hem=.03, full=(1.15, 2.7), n=216, H=.0125, drop=.0, spread=(.20, .30), over=(), hoop=True, pleats=27, turn=0., **k):
        """치마: pleats under a band round the chest, over a hoop that stands for the petticoats"""
        y0 = band; rows = int((y0 - hem) / H) + 1; th = np.arange(n) * 2 * np.pi / n + turn; ys = np.linspace(y0, hem, rows); t = (y0 - ys) / (y0 - hem); W = full[0] + (full[1] - full[0]) * t ** .85; V = self.w.V[0][:BODY_N]; arms = self.b.W[:BODY_N][:, [self.rig.idx[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']].sum(1) < .2
        def section(y):
            q = V[(np.abs(V[:, 1] - y) < .02) & arms]; return np.abs(q[:, 0]).max(), (q[:, 2].max() - q[:, 2].min()) / 2, (q[:, 2].max() + q[:, 2].min()) / 2
        a, b, c = section(y0 - .01); a = min(a, .165 * self.k); G = np.zeros((rows, n, 3)); ph = self.rng.uniform(-.25, .25, pleats); phase = pleats * th + np.interp(th, np.arange(pleats) * 2 * np.pi / pleats, ph, period=2 * np.pi)
        for r, (y, s, w) in enumerate(zip(ys, t, W)):
            rx = a + .008 + (spread[1] - a) * s ** .8; rz = b + .008 + (spread[1] * .9 - b) * s ** .8; L = np.pi * (rx + rz); amp = 0. if w <= L else np.sqrt((w / L) ** 2 - 1) * L / pleats / 2 / 2.2; p = np.arcsin(np.sin(phase) * .97) / 1.5 * amp * 1.35; G[r] = np.stack([np.sin(th) * (rx + p), np.full(n, y), np.cos(th) * (rz + p) + c * (1 - s * .6)], 1)
        X = G.reshape(-1, 3); I = np.arange(rows * n).reshape(rows, n); A, B, C_, D = I[:-1], np.roll(I, -1, 1)[:-1], np.roll(I, -1, 1)[1:], I[1:]; alt = (np.add.outer(np.arange(rows - 1), np.arange(n)) % 2 == 0)
        T = np.concatenate([np.where(alt[..., None], np.stack([A, D, C_], -1), np.stack([A, D, B], -1)).reshape(-1, 3), np.where(alt[..., None], np.stack([A, C_, B], -1), np.stack([B, D, C_], -1)).reshape(-1, 3)])
        rest = np.concatenate([np.stack([np.sin(th) * w / 2 / np.pi, np.full(n, y), np.cos(th) * w / 2 / np.pi], 1) for y, w in zip(ys, W)])
        pt = Pattern.__new__(Pattern); pt.P = np.concatenate([np.stack([th * full[1] / 2 / np.pi, np.full(n, y)], 1) for y in ys]); pt.T = T; pt.side = np.ones(len(X)); pt.lab = np.array(['w'] * n + ['-'] * ((rows - 2) * n) + ['h'] * n); e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); pt.E, cc = np.unique(e, axis=0, return_counts=True); pt.border = np.arange((rows - 1) * n, rows * n); q = pt.P[T].copy(); w_ = full[1]; far = q[:, :, 0].max(1) - q[:, :, 0].min(1) > w_ / 2; q[far, :, 0] = np.where(q[far, :, 0] < w_ / 2 + turn * w_ / 2 / np.pi, q[far, :, 0] + w_, q[far, :, 0]); pt.C = q; pt.front = np.ones(len(T), bool)
        pins = [(np.arange(2 * n), self.chest if y0 > self.rig.rest[self.rig.idx['hips']][1] + .1 else self.rig.idx['hips'], X[:2 * n], 1)]; col = {}
        if hoop:
            hy = np.linspace(y0 - .22, hem + .04, 16); u = (y0 - hy) / (y0 - hem); hth = np.arange(48) * 2 * np.pi / 48; hx, hz = np.interp(y0 - .22, [0, 9], [0, 0]), 0; ra = a * .92 + (spread[0] - a * .92) * u; rb = b * .95 + (spread[0] * .86 - b * .95) * u; hv = np.concatenate([np.stack([np.sin(hth) * x_, np.full(48, y), np.cos(hth) * z_ + c * (1 - q_ * .6)], 1) for y, x_, z_, q_ in zip(hy, ra, rb, u)]); J = np.arange(16 * 48).reshape(16, 48); A, B, C_, D = J[:-1], np.roll(J, -1, 1)[:-1], np.roll(J, -1, 1)[1:], J[1:]; ht = np.concatenate([np.stack([A, D, C_], -1).reshape(-1, 3), np.stack([A, C_, B], -1).reshape(-1, 3)])
            M = [self.follow(hv, self.rig.idx['hips'], f) for f in range(self.w.frames + 1)]; self.worn['hoop'] = dict(path=M, T=ht); over = (*over, 'hoop')
        d = self.drape(name, pt, X, pins, over, (-.1, y0 + .10), rest=rest, arms=False, **k); d['cut'] = dict(band=y0, hem=hem, n=n, rows=rows, sect=(a, b, c)); return d


def save(path, worn): np.savez_compressed(path, **{f'{k}|{n}': (x if not isinstance(x, dict) else np.array(repr(x))) for k, d in worn.items() if k != 'hoop' for n, x in d.items() if n != 'path'})
def load(path):
    z = np.load(path, allow_pickle=False); out = {}
    for k in z.files: a, b = k.split('|'); x = z[k]; out.setdefault(a, {})[b] = eval(str(x), {'np': np, 'array': np.array, '__builtins__': {}}) if b == 'cut' else x
    return out

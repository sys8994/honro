"""버선 and 짚신: a sock lofted round the foot; the straw shoe is built like a real one: a woven sole with a twisted rope along its
edge, twelve cords from the sole to the instep cord, a heel loop and a tie round the ankle."""
import os, sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *


class Foot:
    """loft around the foot; a = 0 on top, pi below"""
    def __init__(self, w, s):
        self.s = s; sg = 1 if s == 'L' else -1; J_ = w.rig.world(POSE)[w.rig.idx['boot' + s]][:3, 3]; W = w.W[:13380]; on = W[:, w.rig.idx['boot' + s]] + W[:, w.rig.idx['shin' + s]] > .5
        t = w.tri[(w.tri < 13380).all(1)]; t = t[on[t].all(1)]; p = w.p; toe = p[on.nonzero()[0]]; toe = toe[toe[:, 1] < .05]; f = toe - J_; far = toe[np.argsort(-f[:, 2])[:30]].mean(0); d = np.array([far[0] - J_[0], 0, far[2] - J_[2]]); d /= np.linalg.norm(d)
        self.d, self.r, self.o = d, np.array([d[2], 0, -d[0]]), J_; ln = (toe - J_) @ d; self.lo, self.hi = ln.min(), ln.max()
        L = self.hi; k = np.array([[0, .205, 0], [0, .160, 0], [.0, .118, 4], [.004, .086, 14], [.010, .064, 34], [.026, .050, 58], [.048, .042, 78], [.074, .036, 90], [.098, .031, 92], [L - .046, .0285, 93]], float)
        # refine the spine
        from scipy.interpolate import CubicSpline
        q = np.linspace(0, len(k) - 1, 18); k = CubicSpline(np.arange(len(k)), k)(q); n = 20; a = np.arange(n) / n * 2 * np.pi; ry = Rays(p, t); G = np.zeros((len(k), n, 3))
        for i, (z, y, tilt) in enumerate(k):
            c = J_ * [1, 0, 1] + d * z + np.array([0, y, 0]); tl = np.deg2rad(tilt); up = d * np.cos(tl) + np.array([0, 1., 0]) * np.sin(tl)          # direction a = 0
            D = np.cos(a)[:, None] * up + np.sin(a)[:, None] * self.r; tt, kk = ry.cast(c + D * .16, -D, 0, .16); r = np.where(kk >= 0, .16 - tt, .012); G[i] = r[:, None] * D; G[i] += c * 0
            k[i] = k[i]; r = np.minimum(r, .085)
            for _ in range(3): r = np.maximum(r, .25 * np.roll(r, 1) + .5 * r + .25 * np.roll(r, -1)) if i > 8 else .25 * np.roll(r, 1) + .5 * r + .25 * np.roll(r, -1)
            G[i] = c + D * (r + .0035)[:, None]
        for _ in range(2): G[1:-1] = .5 * G[1:-1] + .25 * (G[2:] + G[:-2])
        tip = J_ * [1, 0, 1] + d * (L + .010) + np.array([0, .031, 0]); m = G[-1].mean(0); G = np.concatenate([G] + [[m + (tip - m) * [u, u ** 2.2, u] + (G[-1] - m) * (1 - u ** 2.3) ** .62] for u in (.18, .36, .54, .70, .84, .94, 1.)])           # 버선코: pointed, turned up
        G[..., 1] = np.maximum(G[..., 1], .001) + .008 * (1 - smooth(G[..., 1], .05, .16)); self.G = G

    def at(self, t, a, lift=0.):
        """surface point; t in ring units, a radians"""
        G = self.G; R, n = G.shape[:2]; t = np.clip(np.asarray(t, float), 0, R - 1.001); a = np.asarray(a, float) % (2 * np.pi) / (2 * np.pi) * n; i, j = t.astype(int), a.astype(int) % n; f, h = (t - i)[..., None], (a - np.floor(a))[..., None]
        P = (G[i, j] * (1 - h) + G[i, (j + 1) % n] * h) * (1 - f) + (G[i + 1, j] * (1 - h) + G[i + 1, (j + 1) % n] * h) * f; c = G.mean(1); m = c[i] * (1 - f) + c[i + 1] * f; q = P - m; return P + q / np.linalg.norm(q, axis=-1, keepdims=True) * lift


def ropes(line, r, n=6, closed=False, pitch=None, amp=.17, plies=2, seed=0.):
    """tube round a line; with pitch (m) the plies of a twisted rope show in the outline"""
    line = np.asarray(line, float); d = np.gradient(line, axis=0) if not closed else np.roll(line, -1, 0) - np.roll(line, 1, 0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12
    u = np.cross(d, [0.12, 1, .07]); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-12; v = np.cross(u, d); a = np.arange(n + 1) / n * 2 * np.pi; r = np.broadcast_to(r, len(line)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    if closed: L = s[-1] + np.linalg.norm(line[0] - line[-1]); pitch = L / max(1, round(L / pitch)) if pitch else None
    k = 1. if pitch is None else 1 + amp * (np.abs(np.cos(plies / 2 * (a[None] + 2 * np.pi * s[:, None] / pitch / plies * 1 + seed))) * 2 - 1.27)
    G = line[:, None] + (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * v[:, None]) * (r[:, None] * k)[..., None]
    return np.concatenate([G, G[:1]]) if closed else G


def dense(line, n, closed=False):
    """n evenly spaced points on a smooth curve through the given ones"""
    from scipy.interpolate import CubicSpline
    q = np.asarray(line, float); q = np.r_[q, q[:1]] if closed else q; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; c = CubicSpline(d, q, bc_type='periodic' if closed else 'natural')(np.linspace(0, d[-1], 600)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    t = np.linspace(0, s[-1], n + 1)[:-1] if closed else np.linspace(0, s[-1], n); return np.stack([np.interp(t, s, c[:, k]) for k in range(3)], 1)


def rope(name, line, r, box, rows, sides=6, closed=False, pitch=.021, amp=.17, fine=5):
    """twisted rope: low tube whose plies are also baked from a fine one"""
    lo = ropes(dense(line, rows, closed), r, sides, closed, pitch, amp); hi = ropes(dense(line, rows * fine, closed), r, 20, closed, pitch, amp * 1.35); c = np.repeat(lo[:, :-1].mean(1, keepdims=True), sides + 1, 1); p = strip_piece(name, 'rope', None, lo, box, orient=c)
    h = strip_piece(name, 'rope', None, hi, box, orient=np.repeat(hi[:, :-1].mean(1, keepdims=True), 21, 1)); p.HP, p.HN, p.Huv, p.Ht = h.HP, h.HN, h.Huv, h.Ht; return p


def cord(line, r, box, n=3):
    line = np.asarray(line, float); G = ropes(line, r, n); return strip_piece('cord', 'straw', None, G, box, orient=np.repeat(line[:, None], n + 1, 1))


def feet(w):
    out = []; from scipy.spatial import ConvexHull
    for s in 'LR':
        F = Foot(w, s); boot = np.zeros(15); boot[w.rig.idx['boot' + s]] = 1; G = close(F.G)[2:]; few = np.r_[0, 3, 6, 9, 12, 14, 16:len(G)]; k = strip_piece('sock' + s, 'sock', w, G[few], UV['sock']); hi = strip_piece('', 'sock', w, G, UV['sock']); k.HP, k.HN, k.Huv, k.Ht = hi.HP, hi.HN, hi.Huv, hi.Ht; G = G[few]; W = np.tile(boot, (len(k.P), 1)); b = smooth(k.P[:, 1], .07, .13); W[:, w.rig.idx['boot' + s]] = 1 - b; W[:, w.rig.idx['shin' + s]] = b; k.W = W
        m = np.repeat(G.mean(1), G.shape[1], 0)
        if (welded_normals(k.P, k.tri) * (k.P - m)).sum() < 0: k.tri = k.tri[:, ::-1]; k.Ht = k.Ht[:, ::-1]; k.HN = -k.HN
        out.append(k)
        # the sock as a cloud of surface points: cords are laid on it
        g = close(F.G); f = np.linspace(0, 1, 5)[:-1]; fine = np.concatenate([((g[:-1, :-1] * (1 - i) + g[1:, :-1] * i) * (1 - j) + (g[:-1, 1:] * (1 - i) + g[1:, 1:] * i) * j).reshape(-1, 3) for i in f for j in f]); gn = welded_normals(g.reshape(-1, 3), split_quads(g.reshape(-1, 3), grid_tri(*g.shape[:2]))).reshape(g.shape); mid = np.repeat(g.mean(1, keepdims=True), g.shape[1], 1); gn *= np.sign((gn * (g - mid)).sum())
        fn = np.concatenate([((gn[:-1, :-1] * (1 - i) + gn[1:, :-1] * i) * (1 - j) + (gn[:-1, 1:] * (1 - i) + gn[1:, 1:] * i) * j).reshape(-1, 3) for i in f for j in f]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-9; T = cKDTree(fine)

        def lay(p, lift):
            """moves points that lie in or on the sock to `lift` above it; free ones stay"""
            p = np.asarray(p, float); _, i = T.query(p, 3); q = fine[i].mean(1); n = fn[i].mean(1); n /= np.linalg.norm(n, axis=1, keepdims=True); h = ((p - q) * n).sum(1); return p + n * np.maximum(lift - h, 0)[:, None]
        at = lambda x, y, z: F.o * [1, 0, 1] + F.r * x + F.d * z + np.array([0, y, 0])              # across, up, along the foot
        # sole: outline of the sock seen from above, evenly a little larger
        q = F.G[7:].reshape(-1, 3); q = q[q[:, 1] < .050]; xz = np.stack([(q - F.o) @ F.r, (q - F.o) @ F.d], 1); h = xz[ConvexHull(xz).vertices]; h = np.r_[h, h[:1]]; h = J.resample(h, .001)[:-1]; n = 40; h = h[np.linspace(0, len(h), n, endpoint=False).astype(int)]
        for _ in range(3): h = .5 * h + .25 * (np.roll(h, 1, 0) + np.roll(h, -1, 0))
        c = h.mean(0); e = h - c; h = c + e * (1 + (.0015 / np.linalg.norm(e, axis=1))[:, None]); z0, z1 = h[:, 1].min(), h[:, 1].max(); lift = lambda z: .012 * smooth(z, z1 - .055, z1 + .008)
        P3 = lambda z, y: np.stack([at(a, yy, b) for (a, b), yy in zip(z, np.broadcast_to(y, len(z)) + lift(z[:, 1]))]); cs = []
        edge = P3(h, .0066); cs.append(rope('sole edge', edge, .0062, UV['rope'], 60, 5, True)); ring = lambda k, y: P3(c + (h - c) * k, y); X0, Y0, X1, Y1 = UV['mat']; px = lambda z: np.stack([X0 + 4 + (z[:, 1] - z0) / (z1 - z0) * (X1 - X0 - 8), (Y0 + Y1) / 2 + z[:, 0] / .11 * (Y1 - Y0) * .9], 1)
        for y, up in ((.0098, 1), (.0022, -1)):              # woven mat, above and below
            R = [(.98, y), (.55, y + .0006 * up)]; V = np.concatenate([ring(k_, y_) for k_, y_ in R] + [P3(c[None], y)]); uv = px(np.concatenate([c + (h - c) * k_ for k_, _ in R] + [c[None]])); t = []
            for i in range(n): j = (i + 1) % n; t += [[i, j, n + j], [i, n + j, n + i], [n + i, n + j, 2 * n]]
            t = np.array(t); nn = vertex_normals(V, t); t = t if nn[:, 1].sum() * up > 0 else t[:, ::-1]; cs.append(Piece('sole', 'mat', P=V, tri=t, uv=uv, W=np.zeros((len(V), 15)), HP=V, HN=np.tile([0, up * 1., 0], (len(V), 1)), Huv=uv, Ht=t))
        L = z1 - z0; w_ = lambda z: np.array([np.interp(z, *(lambda k_: (k_[:, 1], k_[:, 0]))(np.array(sorted(h[h[:, 0] * sg > 0].tolist(), key=lambda q_: q_[1])))) for sg in (1, -1)])                      # half widths of the sole
        # opening cord: round the heel, along the sides, over the instep
        pts = []
        for x, y, z in ((0, .052, z0 + .001), (.75, .047, z0 + .024), (.98, .036, z0 + .30 * L), (.92, .040, z0 + .47 * L), (.62, .052, z0 + .585 * L), (0, .058, z0 + .640 * L)): xr, xl = w_(np.clip(z, z0 + .01, z1 - .01)); pts.append((at(xr * x, y, z), at(xl * x, y, z)))
        loop = np.array([p_[0] for p_ in pts] + [p_[1] for p_ in pts[-2:0:-1]]); rim = lay(dense(loop, 46, True), .0026)
        for _ in range(2): rim = lay(.5 * rim + .25 * (np.roll(rim, 1, 0) + np.roll(rim, -1, 0)), .0026)
        cs.append(rope('rim', rim, .0034, UV['rope'], 42, 4, True, .013)); al = (rim - F.o) @ F.d; ac = (rim - F.o) @ F.r; front = al > z0 + .40 * L
        # twelve cords fan from the front half of the sole up to the opening cord, no two alike
        rng = np.random.default_rng(4 + (s == 'R')); ea = np.arctan2((edge - F.o) @ F.r, (edge - F.o) @ F.d - (z0 + .46 * L)); o_ = np.argsort(ea); ra = np.arctan2(ac, al - (z0 + .36 * L)); f_ = np.nonzero(np.abs(ra) < 1.5)[0]; f_ = f_[np.argsort(ra[f_])]
        for i in range(12):
            u = -1 + 2 * i / 11; a1 = u * 1.62 + rng.uniform(-.03, .03); a0 = u * 1.18 + rng.uniform(-.03, .03); top = np.array([np.interp(a0, ra[f_], rim[f_, j]) for j in range(3)]); foot = np.array([np.interp(a1, ea[o_], edge[o_, j]) for j in range(3)]) + [0, .003, 0]; t = np.linspace(0, 1, 7)[:, None]; ln = top + (foot - top) * t; ln[:, 1] += .010 * np.sin(np.pi * t[:, 0]); ln = lay(ln, .0026)
            for _ in range(2): ln[1:-1] = .5 * ln[1:-1] + .25 * (ln[2:] + ln[:-2]); ln = lay(ln, .0026)
            x0, y0, x1, y1 = UV['straw']; v = y0 + (y1 - y0) / 4 * rng.integers(4); cs.append(cord(ln, .0023 + .0004 * rng.random(), (x0, v + 1, x0 + 210, v + (y1 - y0) / 4 - 1), 3))
        # sides: a few slack loops, and the heel with its upright loop
        for sg in (1, -1):
            for z, dz in ((.10, .02), (.22, -.02), (.33, .02)): zz = z0 + z * L; j = np.argmin(np.abs(al - zz) + 9 * (ac * sg < 0)); k_ = np.argmin(np.abs((edge - F.o) @ F.d - zz - dz) + 9 * ((edge - F.o) @ F.r * sg < 0)); ln = lay(np.linspace(rim[j], edge[k_] + [0, .003, 0], 5), .002); x0, y0, x1, y1 = UV['straw']; cs.append(cord(ln, .0024, (x0 + 215, y0 + 1, x0 + 300, y0 + (y1 - y0) / 4 - 1)))
        hx = np.linspace(-1, 1, 5) * .017; heel = np.stack([lay(np.stack([at(x, y, z0 + .003 + 6 * x * x) for x in hx]), .0032 + .0012 * (k_ in (1, 2))) for k_, y in enumerate((.010, .024, .039, .053, .060))]); X0, Y0, X1, Y1 = UV['mat']; hb = (X0 + 6, Y0 + 60, X0 + 60, Y0 + 100); mid_ = np.broadcast_to(at(0, .03, z0 + .05), heel.shape); cs.append(strip_piece('heel', 'mat', None, heel, hb, orient=mid_)); back_ = strip_piece('heel', 'mat', None, heel + F.d * .0012, hb, orient=mid_); back_.tri = back_.tri[:, ::-1]; back_.Ht = back_.tri; back_.HN = -back_.HN; cs.append(back_); hl = np.stack([at(x, y, z0 + .002) for x, y in ((-.017, .012), (-.017, .040), (-.013, .061), (0, .067), (.013, .061), (.017, .040), (.017, .012))]); hl = lay(dense(hl, 15), .0046); cs.append(rope('heel loop', hl, .0030, UV['rope'], 15, 5, False, .012))
        # tie: from the heel loop round the ankle, knotted in front
        t = np.linspace(0, 2 * np.pi, 21); ank = F.o * [1, 0, 1] + np.array([0, .084, 0]); tie = ank + np.cos(t)[:, None] * (-F.d) * .05 + np.sin(t)[:, None] * F.r * .042; tie[:, 1] += -.020 * np.cos(t) ** 1 - .002; sock = F.G[0:14]
        ry = Rays(g.reshape(-1, 3), split_quads(g.reshape(-1, 3), grid_tri(*g.shape[:2]))); o0 = ank + F.d * .004; dd = tie - o0; dd[:, 1] *= .25; dd /= np.linalg.norm(dd, axis=1, keepdims=True); oo = np.stack([np.full(21, o0[0]), tie[:, 1], np.full(21, o0[2])], 1); tt, kk = ry.cast(oo + dd * .14, -dd, 0, .14); tie = np.where((kk >= 0)[:, None], oo + dd * (.14 - tt + .0022)[:, None], tie)
        for _ in range(2): tie[:-1] = .5 * tie[:-1] + .25 * (np.roll(tie[:-1], 1, 0) + np.roll(tie[:-1], -1, 0)); tie[-1] = tie[0]
        x0, y0, x1, y1 = UV['straw']; h_ = (y1 - y0) / 4; cs.append(cord(tie, .0024, (x0, y0 + 2 * h_ + 1, x1, y0 + 3 * h_ - 1), 4)); kn = tie[10]; cs.append(cord(np.array([kn + F.r * .006, kn + F.d * .004 + F.r * .002, kn + F.d * .004 - F.r * .003, kn - F.r * .007]) + [0, .001, 0], np.array([.002, .0042, .0042, .002]), (x0, y0 + 1, x0 + 40, y0 + h_ - 1), 5))
        for sg in (1, -1): ln = lay(np.array([kn + F.d * .003, kn + F.d * .010 + F.r * sg * .010 + [0, -.004, 0], kn + F.d * .016 + F.r * sg * .017 + [0, -.016, 0], kn + F.d * .021 + F.r * sg * .019 + [0, -.028, 0]]), .002); cs.append(cord(ln, np.array([.0022, .0021, .0019, .0007]), (x0, y0 + 1, x0 + 70, y0 + h_ - 1)))
        # stray fibres
        for i in range(8):
            k_ = rng.integers(len(edge)); p0 = edge[k_] + [0, rng.uniform(.0, .006), 0]; o1 = edge[k_] - at(0, .0066, z0 + .5 * L); o1 /= np.linalg.norm(o1); tg = np.cross(o1, [0, 1, 0]); v = o1 * rng.uniform(.4, 1) + tg * rng.uniform(-1, 1) + np.array([0, rng.uniform(-.2, .8), 0]); v /= np.linalg.norm(v); l = rng.uniform(.008, .022); ln = np.array([p0, p0 + v * l * .55, p0 + v * l + [0, -.2 * l, 0]]); ln[:, 1] = np.maximum(ln[:, 1], .001); a = np.cross(v, [0, 1, .1]); a /= np.linalg.norm(a); G = np.stack([ln - a * np.array([.0006, .0005, .0001])[:, None], ln + a * np.array([.0006, .0005, .0001])[:, None]], 1); cs.append(strip_piece('fibre', 'straw', None, G, (x0 + 310, y0 + 1, x0 + 330, y0 + h_ - 1)))
        z = merge('shoe' + s, 'straw', cs); z.parts = cs; z.W = np.tile(boot, (len(z.P), 1)); out.append(z)
    return out

"""Tavern set builder. build.py [--only a,b] [--no-ao] [--rays n] [--out file]; needs textures.py to have run once."""
import argparse, time
from parts import *
from cloth import Line, jacket, trousers, skirt
import check, lod, room
ap = argparse.ArgumentParser(); ap.add_argument('--only', default=''); ap.add_argument('--no-ao', action='store_true'); ap.add_argument('--no-cull', action='store_true'); ap.add_argument('--no-lod', action='store_true'); ap.add_argument('--rays', type=int, default=40); ap.add_argument('--out', default=''); ap.add_argument('--quality', type=int, default=86)
ARG = ap.parse_args() if __name__ == '__main__' else ap.parse_args([])
I4 = np.eye(4)
HZ, AZ = -3.155, -3.125
HOUSE, ANNEX, SEAT = frame(-21.89, 56.25, HZ, -.69), frame(-18.35, 57.91, AZ, -.73), frame(-19.38, 59.34, -3.13, -.69)
PYB = frame(-22.40, 58.30, -3.125, -.74)
SOCK = {}
G = rb.Ground()
OLD, DARK, WARM = (.90, .84, .77), (.62, .54, .47), (.98, .84, .70)


def ground_local(M, x, y):
    p = xform(M, np.array([[x, y, 0]]))[0]; return (G(p[0], -p[1]) or -3.13) - M[2, 3]


def wall(o, x0, x1, z0, z1, X, seed, tone=(.97, .93, .88), foot=None, hole=None, step=.075, wattle=None, uv=2., paint=None, base=MUD, deep=.055):
    """Mud-plaster panel in the local xz plane, facing -y after X. hole = (x0, x1, z0, z1) keeps an opening.
    wattle = (x, z, rx, rz): both coats of daub have come off there and show the lath, deep behind the surface. paint(P, W, C) → C adds stains."""
    r = RNG(seed); f = r.random(2); GV, GF, GN = [], [], []; at = o.M @ X
    def dy(P):
        W = xform(at, P * (1, 0, 1)); e = np.minimum(np.minimum(P[:, 0] - x0, x1 - P[:, 0]), np.minimum(P[:, 2] - z0, z1 - P[:, 2])); return .016 * noise(W, 1.7, seed, 2) + .005 * noise(W, 6, seed + 1) + .012 * (1 - smooth(0, .05, e))
    def put(x, z, bulge=0.):
        P = np.stack([x, 0 * x, z], -1).reshape(-1, 3); h = .012; N = np.stack([(dy(P + (h, 0, 0)) - dy(P - (h, 0, 0))) / (2 * h), 0 * P[:, 0] - 1, (dy(P + (0, 0, h)) - dy(P - (0, 0, h))) / (2 * h)], 1); P[:, 1] = dy(P) - np.ravel(bulge); GF.append(grid_faces(*x.shape) + sum(map(len, GV))); GV.append(P); GN.append(norm(N))
    def patch(a, b, c, d):
        if b - a < .01 or d - c < .01: return
        nu, nv = max(3, int((b - a) / step) + 1), max(3, int((d - c) / step) + 1); put(*np.meshgrid(np.linspace(a, b, nu), np.linspace(c, d, nv), indexing='ij'))
    def around(a, b, c, d): patch(x0, a, z0, z1); patch(b, x1, z0, z1); patch(a, b, z0, c); patch(a, b, d, z1)
    if hole: around(*hole)
    elif wattle:
        cx, cz, rx, rz = wattle; bx, bz = rx + .15, rz + .15; around(cx - bx, cx + bx, cz - bz, cz + bz); th = np.unique(np.concatenate([np.linspace(0, 2 * np.pi, 77), [np.arctan2(bz * i, bx * j) % (2 * np.pi) for i in (-1, 1) for j in (-1, 1)]])); e = np.stack([np.cos(th), np.sin(th)], 1); per = np.stack([e[:, 0] * 1.5, e[:, 1] * 1.5, 0 * th + seed], 1)
        q = 1 + .50 * noise(per, .8, seed + 9, 2) + .16 * noise(per, 2.6, seed + 10, 2); q = np.append(q[:-1], q[0]); kn = np.sort(RNG(seed + 8).choice(len(th) - 1, 23, False)); q = .30 * q + .70 * np.interp(np.arange(len(th)), np.concatenate([kn - len(th) + 1, kn, kn + len(th) - 1]), np.tile(q[kn], 3)); q = np.clip(q, .55, 1.34); ol = e * (rx, rz) * q[:, None]; sq = e / np.maximum(np.abs(e[:, :1]) / bx, np.abs(e[:, 1:]) / bz); s_ = np.array([0, .30, .58, .80, .93, 1.])[:, None, None]; R_ = sq * (1 - s_) + ol * s_; put(R_[..., 0] + cx, R_[..., 1] + cz, np.array([0, 0, .001, .003, .005, .003])[:, None] * np.ones(len(th)))
    else: patch(x0, x1, z0, z1)
    P, F, N = np.concatenate(GV), np.concatenate(GF), np.concatenate(GN); fl = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])[:, 1] > 0; F[fl] = F[fl][:, ::-1]; W = xform(at, P); C = shade(W, tone, .07, 1.3, seed); C = C * (1 - .10 * smooth(.1, .7, noise(W * (1, 1, .35), 2.4, seed + 7, 2)))[:, None]
    if foot is not None: s = 1 - smooth(.02, .42, P[:, 2] - foot + .10 * noise(W, 3.2, seed + 3, 3)); C = C * (1 - s[:, None]) + np.array([.56, .47, .40]) * np.mean(tone) / .927 * s[:, None]
    if paint: C = paint(P, W, C)
    clay(o, (P, F, np.stack([P[:, 0], P[:, 2]], 1) / uv + f), X, C, N, base)
    if not wattle: return
    # broken edge: the lime-pale top coat, a ledge of the rough coat under it, then the drop to the lath
    n = len(th); edge = P[-n:]; o1, o2 = noise(per, 7, seed + 11, 2), noise(per, 3.1, seed + 12, 2); o1, o2 = np.append(o1[:-1], o1[0]), np.append(o2[:-1], o2[0]); inw = -e; led = np.clip(.006 + .040 * o2 + .012 * o1, .002, .05); rows = [(0 * th, 0 * th), (.003 + .003 * o1, .009 + 0 * th), (.004 + led, .012 + .003 * o1), (.008 + led + .004 * o1, .026 + .004 * o2), (.002 + led, deep - .018 + 0 * th)]
    G_ = np.stack([edge + np.stack([inw[:, 0] * a, b, inw[:, 1] * a], 1) for a, b in rows]); cc = np.array([(.92, .86, .78), (.98, .88, .74), (.80, .66, .52), (.62, .50, .39), (.34, .27, .22)]) * np.mean(tone) / .927; K = np.repeat(cc, n, 0) * (1 + .12 * noise(G_.reshape(-1, 3), 30, seed + 13, 2))[:, None]; g = sheet(G_, np.stack([np.broadcast_to(th * rx * .5, (5, n)), np.broadcast_to(np.arange(5)[:, None] * .012, (5, n))], -1)); mid = G_[2].mean(0)
    nf = normals(g[0], g[1]); g = g if ((nf[n * 2:n * 3] * (mid - G_[2] + (0, -.05, 0))).sum(1)).mean() > 0 else (g[0], g[1][:, ::-1], g[2]); o.add(EARTH, g, X, col=np.clip(K, 0, 1))
    m = 9; gx, gz_ = np.meshgrid(np.linspace(-bx, bx, m), np.linspace(-bz, bz, m), indexing='ij'); iron(o, sheet(np.stack([gx + cx, 0 * gx + deep + .010, gz_ + cz], -1), np.stack([gx, gz_], -1)), X, (.62, .50, .42))              # the dark of the wall
    span_ = lambda v, a, b: b * np.sqrt(max(0, 1 - (v / a) ** 2)) * 1.25 + .05
    for x in np.arange(-rx * 1.18, rx * 1.18, .050): x = x + r.normal(0, .005); h = min(span_(x / 1.25, rx, rz), bz - .01); post(o, (cx + x, deep - .024, cz - h), (cx + x + r.normal(0, .010), deep - .022, cz + h), r.uniform(.0065, .0095), seed + int(x * 900) + 500, np.array([.78, .66, .52]) * r.uniform(.62, 1.) * np.mean(tone) / .927, .008, 5, M=X)
    for z in np.arange(-rz * 1.15, rz * 1.15, .105): w = min(span_(z / 1.25, rz, rx), bx - .01); post(o, (cx - w, deep - .010, cz + z), (cx + w, deep - .010, cz + z + r.normal(0, .010)), .0105, seed + 60 + int(z * 400), np.array([.68, .56, .45]) * np.mean(tone) / .927, .008, 6, M=X)
    it = [(cx + r.uniform(-.8, .8) * rx, deep - .014, cz + r.uniform(-.8, .8) * rz, r.uniform(.03, .08), .022, r.uniform(.02, .05), r.normal(0, .3)) for _ in range(7)]; rocks(o, X, it, tint=np.array((.62, .48, .37)) * np.mean(tone) / .927, sub=2, seed=seed + 14, moss=0, mat=EARTH)                     # clods still stuck between the sticks
    if foot is not None: it = [(cx + r.normal(0, rx * .7), -.10 - abs(r.normal(0, .07)), foot + .012, r.uniform(.03, .10), r.uniform(.03, .07), r.uniform(.018, .04), r.uniform(0, 3)) for _ in range(13)]; rocks(o, X, it, tint=(1., .90, .78), sub=2, seed=seed + 15, moss=0, mat=EARTH)       # and the rest lies at the foot


def lattice(o, w, h, X, seed, nv=8, groups=((.10, 3), (.5, 3), (.90, 3)), frame_w=.045, tone=(.72, .58, .46), bar=.013, gap=.048):
    """Paper-door leaf: stiles, rails and thin bars in the xz plane, lower-left corner at the origin."""
    f = frame_w; k = dict(bev=.003, wob=.0015); wood(o, beam((f / 2, 0, 0), (f / 2, 0, h), .034, f, seed=seed, **k), X, tone); wood(o, beam((w - f / 2, 0, 0), (w - f / 2, 0, h), .034, f, seed=seed + 1, **k), X, tone)
    for i, (z, b) in enumerate(((f * .6, f * 1.2), (h - f / 2, f))): wood(o, beam((f, 0, z), (w - f, 0, z), .032, b, seed=seed + 2 + i, **k), X, tone)
    k = dict(seg=1, bev=.002, wob=.0008, end=.001)
    for i in range(nv): x = f + (w - 2 * f) * (i + .5) / nv; wood(o, beam((x, .003, f), (x, .003, h - f), .018, bar, seed=seed + 10 + i, **k), X, tone, amp=.08)
    for z, m in groups:
        for j in range(m): q = f + (h - 2 * f) * z + (j - (m - 1) / 2) * gap; wood(o, beam((f, -.002, q), (w - f, -.002, q), .016, bar, seed=seed + 40 + j, **k), X, tone, amp=.08)


def pane(o, w, h, X, u, seed, nv=8, f=.045, rows=14, torn=None):
    """Glowing mulberry paper pasted behind a lattice; u = uv rectangle in the paper half of the atlas. It sags a little between the bars; torn = (column, row) is left out."""
    b = np.linspace(f, w - f, nv + 1); xs = np.sort(np.concatenate([[.012, w - .012], b, (b[1:] + b[:-1]) / 2])); zs = np.linspace(.012, h - .012, rows * 2 + 1); x, z = np.meshgrid(xs, zs, indexing='ij'); q = np.stack([x, 0 * x + seed, z], -1).reshape(-1, 3); belly = np.abs(np.sin(np.pi * (x - f) / (w - 2 * f) * nv)) * np.where((x > f) & (x < w - f), 1, 0)
    y = .0150 + belly * (.0035 + .0025 * noise(q, 9, seed).reshape(x.shape)) + .0015 * noise(q, 5, seed + 1).reshape(x.shape); V, F, U = sheet(np.stack([x, y, z], -1), np.stack([(u[0] + (u[2] - u[0]) * x / w) * .5, u[1] + (u[3] - u[1]) * z / h], -1))
    if torn: i, j = torn; c = V[F].mean(1); gone = (c[:, 0] > b[i]) & (c[:, 0] < b[i + 1]) & (c[:, 2] > zs[j * 2]) & (c[:, 2] < zs[j * 2 + 3]); F = F[~gone]
    o.add('Warm hanji paper', (V, F, U), X)


def rafters(o, R, us, r0=.038, d0=.05, d1=1.35, slope=.256, tone=DARK, seed=0):
    b = R.eave_bottom(us); on = R.out(us); r = RNG(seed)
    for i in range(len(us)):
        rr = r0 * r.uniform(.85, 1.15); j = r.normal(0, .02); post(o, b[i] - on[i] * (d0 + r.uniform(0, .05)) + (0, 0, slope * d0 - rr - .002 + j * .3), b[i] - on[i] * d1 + (0, 0, slope * d1 - rr + .01), rr, seed + i, np.array(tone) * r.uniform(.85, 1.15), .012, 5, taper=1.15)


# ---------------------------------------------------------------- main house
def roof_gourds(o, R):
    """Three gourds left to ripen on the thatch, sunk into the straw, among their withered leaves."""
    r = RNG(77); V0, F0 = icosphere(7); m = 60
    vines = ([(.655, .01), (.640, .10), (.618, .17), (.600, .25), (.612, .33), (.620, .42), (.595, .50)], [(.618, .17), (.598, .16), (.575, .22), (.560, .30), (.545, .33), (.530, .43)], [(.395, .01), (.405, .12), (.425, .22), (.440, .30), (.462, .36), (.470, .46)]); lines = []
    for k, q in enumerate(vines):
        q = spline(np.array(q, float), m); w = np.arange(m); q += .0030 * np.stack([np.sin(w * .34 + k), 2. * np.cos(w * .27 + k)], 1); P = R.taut(q[:, 0], np.clip(q[:, 1], 0, .9), .007); lines.append((q, P)); o.add(WOOD, tube(P, np.linspace(.0085, .0035, m), 5, caps=False), col=(.70, .60, .42))
    spots = ((0, 26, .098, 0), (1, 34, .078, 0), (2, 30, .088, 1)); seats = []
    for i, (k, j, s, bottle) in enumerate(spots):                          # (vine, node, radius, bottle-shaped)
        q, P = lines[k]; u, t = q[j] + (.006, -.012); p, N = R.skin(np.array([u]), np.array([max(.05, t)])); p, N = p[0], N[0]; seats.append((k, j, s)); X = T(*(p + N * (s * .80 - .042))) @ rot('z', r.uniform(0, 6)) @ rot('x', r.uniform(.5, .9))
        z = V0[:, 2]; a = np.arctan2(V0[:, 1], V0[:, 0]); k_ = 1 + .05 * noise(V0, 1.3, i) + .012 * noise(V0, 5, i) + .014 * np.cos(a * 9) * (1 - z ** 2); G_ = V0 * k_[:, None] * (s, s, s * .80)
        if bottle: f = 1 - .52 * smooth(.05, .62, z) + .10 * smooth(.62, .85, z); G_[:, :2] *= f[:, None]; G_[:, 2] = np.where(z > 0, z * s * 1.55, G_[:, 2])
        G_[:, 2] -= s * .10 * np.exp(-(V0[:, 0] ** 2 + V0[:, 1] ** 2) / .02) * (z > 0) * (0 if bottle else 1); n = noise(V0, 4.2, 40 + i, 3); w = smooth(-.1, .5, noise(V0, 1.4, 45 + i, 2)); C = (np.array([.96, .98, .82]) * (1 - w[:, None]) + np.array([1., .86, .66]) * w[:, None]) * (1 + .16 * n)[:, None] * (1 - .22 * smooth(.25, .6, noise(V0, 9, 50 + i, 2)))[:, None] * (1 - .30 * smooth(-.2, -.8, z))[:, None]; o.add(JAR, crock((G_, F0, np.stack([a / 6.2832 * 2, .08 + .84 * np.abs(((z * .5 + .5) * 1.) % 2 - 1)], 1)), 'gourd'), X, col=np.clip(C, 0, 1))
        top = 1.5 if bottle else .72; o.add(WOOD, tube(spline(np.array([(0, 0, top), (.03, 0, top + .20), (.14, .02, top + .34), (.34, .06, top + .30)]) * s, 7), np.linspace(.0085, .0050, 7), 6), X, col=(.62, .52, .34))
    for k, (q, P) in enumerate(lines):                                      # leaves crowd round the fruit, a few along the stem
        js = np.concatenate([np.clip(r.normal(j, 2.6, 10), 1, m - 2) for kk, j, s in seats if kk == k] + [r.uniform(2, m - 2, 9)]).astype(int); n = len(js); u, t = q[js, 0] + r.normal(0, .010, n), np.clip(q[js, 1] + r.normal(0, .022, n), .01, .9); p, N = R.skin(u, t); d = r.normal(0, 1, (n, 3)) - (0, 0, .7); d -= N * (d * N).sum(1, keepdims=True); d = norm(d) + N * r.uniform(.10, .60, (n, 1)); sz = r.uniform(.105, .165, n)
        cards(o, p + N * .012, d, np.cross(N, d), N, sz, sz, 500 + k, kind='vine', curl=-N * r.uniform(.02, .06, (n, 1)), mat=FRINGE, lift=.018, col=np.array([.70, .60, .44]) * r.uniform(.60, 1.0, (n, 1)))


def house():
    o, p = Obj('house'), Obj('house_paper'); o.M = p.M = HOUSE; r = RNG(11); X0, X1, YF, YB = -2.95, 1.85, -1.25, 2.0; PL = .32
    R = Thatch(-.475, .12, 2.825, 2.55, 2.00, 2.36, 3.72, r=.72, seed=3, bulge=.30, sags=((-1.45, -1.05, .75, .60, .065), (.95, -1.35, .60, .55, .055), (.2, 1.4, .9, .7, .07)), posts=(-2.95, -1.35, .25, 1.85), notch=(.875, .45, .10), seen=(.335, .875), fresh=((1, .705, .755), (2, .425, .478), (3, .478, .492), (5, .532, .596), (4, .655, .70), (6, .40, .44))); c = [R.corner(*k) for k in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    R.build(o, vropes=np.concatenate([.335 + .54 * (np.arange(18) + .5) / 18, (.875 + .46 * (np.arange(5) + .5) / 5) % 1.]), hropes=(.15, .33, .51, .69), soffit=(1.25, .32), stones=(c[0] + .012, c[1] + .135, c[2], c[3] - .01))
    roof_gourds(o, R); n = int(R.per / .33); rafters(o, R, (np.arange(n) + .5) / n, seed=20)
    # plinth: field stones, trodden clay on top
    px0, px1, py0, py1 = X0 - .34, X1 + .30, -2.22, YB + .25; gz = lambda x, y: ground_local(HOUSE, x, y)
    masonry(o, T((px0 + px1) / 2, py0 + .13, 0), px1 - px0, PL - .02, .27, 31, two=False, crest=False, moss=.55, dirt=HZ + .02, core=False, sub=4, size=(.2, .44), courseh=(.13, .21))
    for x, a, k in ((px0 + .13, -np.pi / 2, 32), (px1 - .13, np.pi / 2, 33)): masonry(o, T(x, (py0 + py1) / 2 + .1, 0) @ rot('z', a), py1 - py0 - .2, PL - .02, .27, k, two=False, crest=False, moss=.6, dirt=HZ + .02, core=False, size=(.2, .44), courseh=(.13, .21))
    masonry(o, T((px0 + px1) / 2, py1 - .13, 0) @ rot('z', np.pi), px1 - px0 - .2, PL - .02, .27, 34, two=False, crest=False, moss=.7, dirt=HZ + .02, core=False, sub=2, size=(.26, .5), courseh=(.15, .23))
    ins = .17; nx, ny = 58, 50; x, y = np.meshgrid(np.linspace(px0 + ins, px1 - ins, nx), np.linspace(py0 + ins, py1 - ins, ny), indexing='ij'); P = np.stack([x, y, 0 * x + PL], -1).reshape(-1, 3); W = xform(HOUSE, P); e = np.minimum(np.minimum(P[:, 0] - px0, px1 - P[:, 0]), np.minimum(P[:, 1] - py0, py1 - P[:, 1])) - ins; P[:, 2] += .012 * noise(W, 2.2, 5, 3) * smooth(0, .1, e) - .115 * (1 - smooth(-.03, .17, e + .03 * noise(W, 5, 6)))
    o.add(MUD, (P, grid_faces(nx, ny), P[:, :2] / 2), col=np.clip(shade(W, (.66, .58, .50), .16, 2.8, 4), 0, 1)); foot = PL
    q = np.arange(px0 + .3, px1 - .25, .125); ch = [(x + r.normal(0, .03), py0 + .235 + r.normal(0, .025), PL - .050 + r.normal(0, .008), *r.uniform(.05, .115, 2), r.uniform(.04, .06), r.uniform(0, 3)) for x in q] + [(a + r.normal(0, .02), y + r.normal(0, .03), PL - .055, *r.uniform(.05, .11, 2), .05, r.uniform(0, 3)) for a in (px0 + .24, px1 - .24) for y in np.arange(py0 + .3, py1 - .3, .17)]; rocks(o, I4, ch, seed=38, moss=.15, sub=2, tint=(.95, .92, .88))
    # posts on foundation stones
    xs = [X0, -1.35, .25, X1]; st = []
    for i, x in enumerate(xs):
        for y, top, rr in ((YF, 2.42, .082), (-1.96, 2.02, .068)):
            post(o, (x + .01 * (-1) ** i, y, PL + .06), (x, y, top), rr, 50 + i * 3 + (y < -1.5), OLD if y < -1.5 else (.80, .73, .66), .045 if y < -1.5 else .02, 12, low=PL + .05); st.append((x, y, PL + .025, .27, .25, .15, r.uniform(0, 3)))
    for x in (X0, X1):
        for y in (.35, YB): post(o, (x, y, PL + .04), (x, y, 2.45), .08, 70 + int(y * 3) + int(x), (.8, .73, .66), .02, 10, low=PL); st.append((x, y, PL + .02, .26, .26, .14, 1.))
    rocks(o, I4, st, seed=35, moss=.15, dirt=HZ + PL)
    # beams
    post(o, (X0 - .32, -1.96, 2.06), (X1 + .28, -1.96, 2.075), .066, 90, DARK, .02, 10); [post(o, (x, -2.12, 2.02), (x, YF, 2.10), .05, 91 + i, DARK, .012, 8) for i, x in enumerate(xs)]
    sq = lambda a, b, w, h, s, tn=(.78, .70, .62): wood(o, beam(a, b, w, h, seed=s, seg=max(3, int(np.linalg.norm(np.subtract(a, b)) / .25)), bev=.012, wob=.007), I4, tn, seed=s, low=PL)
    for a, b in ((X0, X1),): sq((a, YF, 2.40), (b, YF, 2.41), .13, .15, 100); sq((a, YF, .44), (b, YF, .43), .13, .13, 101)
    for i in range(3): sq((xs[i], YF - .012, (1.40, 1.95, .98)[i]), (xs[i + 1], YF - .012, (1.41, 1.945, .97)[i]), .10, .085, 102 + i)
    sq((xs[2], YF - .012, 1.80), (xs[3], YF - .012, 1.79), .10, .08, 108); sq((-1.18, YF - .02, .50), (-1.18, YF - .02, 1.93), .075, .10, 110); sq((-.06, YF - .02, .50), (-.06, YF - .02, 1.93), .075, .10, 111)
    for x, a in ((X0, 0), (X1, 1)):
        for z in (.44, 1.35, 2.40): sq((x, YF, z), (x, YB, z + .01), .12, .10 if z != 1.35 else .08, 112 + int(z * 9) + a)
    # walls
    for i, k in enumerate((dict(hole=(-2.36, -1.90, 1.56, 1.88)), dict(hole=(-1.14, -.10, .55, 1.92)), dict(hole=(.68, 1.44, 1.03, 1.76)))): wall(o, xs[i] - (0 if i else .0), xs[i + 1], PL - .02, 2.42, T(0, YF, 0), 120 + i, foot=foot, **k)
    ml = T(X1, 0, 0) @ rot('z', np.pi / 2); mr = T(X0, 0, 0) @ rot('z', -np.pi / 2)
    wall(o, YF, .35, PL - .02, 2.42, ml, 124, foot=foot, wattle=(-.50, .86, .27, .25)); wall(o, .35, YB, PL - .02, 2.42, ml, 125, foot=foot); wall(o, -YB, -YF, PL - .02, 2.42, mr, 126, foot=foot); wall(o, -X1, -X0, PL - .02, 2.42, T(0, YB, 0) @ rot('z', np.pi), 127, foot=foot, step=.16)
    room.add(o, p)                                                        # papered room behind the open leaf, with its lamplight baked in
    # door leaves, window, vent
    w, h, z = .505, 1.35, .565
    D0 = T(-1.135, YF - .035, z); lattice(o, w, h, D0, 200); pane(p, w, h, D0, (.0, .12, .48, .98), 1); D1 = T(-.105, YF - .045, z) @ rot('z', np.pi + 1.42); lattice(o, w, h, D1, 240); pane(p, w, h, D1 @ T(0, -.030, 0), (.52, .12, 1., .98), 2)
    wx0, wx1, wz0, wz1 = .685, 1.435, 1.03, 1.76; tn = (.70, .56, .45); fr = dict(bev=.008, wob=.004); yy = YF - .030; cxw = (wx0 + wx1) / 2       # two small leaves in a heavy frame over a thick sill
    for x in (wx0 + .012, wx1 - .012): wood(o, beam((x, yy, wz0 - .03), (x, yy, wz1 + .05), .085, .066, seed=int(x * 90), seg=6, **fr), I4, tn)
    wood(o, beam((wx0 - .10, yy - .006, wz1 + .022), (wx1 + .10, yy - .006, wz1 + .026), .095, .078, seed=286, seg=7, **fr), I4, tn); wood(o, beam((wx0 - .13, yy - .030, wz0 - .012), (wx1 + .13, yy - .030, wz0 - .016), .150, .070, seed=287, seg=8, **fr), I4, np.array(tn) * 1.1)
    lw, lh = (wx1 - wx0 - .092) / 2, wz1 - wz0 - .038; th = np.linspace(0, 2 * np.pi, 15)
    for i, x in enumerate((wx0 + .045, cxw + .001)):
        L_ = T(x, YF - .040, wz0 + .024) @ rot('z', (0, -.045)[i]); lattice(o, lw, lh, L_, 290 + i * 20, nv=6, groups=((.12, 3), (.5, 3), (.88, 3)), frame_w=.034, bar=.0105, gap=.036); pane(p, lw, lh, L_, ((.05, .20, .42, .84), (.50, .14, .87, .78))[i], 3 + i, nv=6, f=.034, rows=12, torn=(4, 3) if i else None); xr = (lw - .020, .020)[i]
        iron(o, plank(.030, .003, .030, seg=1, bev=.001, wob=0), L_ @ T(xr, -.0185, lh * .50) @ rot('y', .78)); iron(o, tube(np.stack([.0165 * np.cos(th), -.0235 - .004 * np.sin(th), -.015 + .0165 * np.sin(th)], 1), .0032, 5, caps=False), L_ @ T(xr, 0, lh * .50)); [iron(o, plank(.050, .004, .016, seg=1, bev=.001, wob=0), L_ @ T((.022, lw - .022)[i], -.0190, q)) for q in (lh * .17, lh * .83)]
    L_ = T(cxw + .001, YF - .040, wz0 + .024) @ rot('z', -.045); e = CELL['weave']; b = np.linspace(.034, lw - .034, 7); zc = np.linspace(.012, lh - .012, 25)
    G_ = np.array([[(b[4] + (b[5] - b[4]) * a, .012 - .045 * t ** 1.4 * (1 - .3 * a), zc[6] + .006 - .040 * t - .010 * a * t) for t in (0, .5, 1)] for a in (0, .5, 1)]); p.add('Warm hanji paper', sheet(G_, np.stack([.03 + G_[..., 0] * .1, .95 + G_[..., 2] * .05], -1)), L_)                          # the torn flap, curling out
    g = plank(.075, .062, .0012, seg=1, bev=.0004, wob=0); p.add('Warm hanji paper', (g[0], g[1], g[2] * 0 + (.05, .93)), T(wx0 + .045 + lw * .40, YF - .0225, wz0 + lh * .74) @ rot('x', np.pi / 2) @ rot('z', .12))                                       # a repair pasted on
    o.add('RB_plaster_glow', (np.array([(wx0, YF + .10, wz0), (wx1, YF + .10, wz0), (wx1, YF + .10, wz1), (wx0, YF + .10, wz1)]), np.array([[0, 1, 2, 3]]), np.array([(.02, .955), (.10, .955), (.10, .985), (.02, .985)])), occ=False)
    lattice(o, .46, .32, T(-2.36, YF - .02, 1.56), 320, nv=6, groups=((.5, 3),), frame_w=.035, gap=.034); pane(p, .46, .32, T(-2.36, YF - .02, 1.56), (.3, .3, .7, .62), 4, nv=6, f=.035, rows=6)
    for z_ in (.78, 1.70): iron(o, plank(.09, .018, .02, seg=1, bev=.003, seed=4), T(-.14, YF - .08, z_))
    th = np.linspace(0, 2 * np.pi, 13); iron(o, tube(np.stack([.028 * np.cos(th), -.012 + 0 * th, .028 * np.sin(th)], 1), .0045, 5, caps=False), T(-.672, YF - .055, 1.14))
    # porch of worn planks
    zt = .60; r = RNG(5); y = -1.33
    for k in range(4): wd = (.158, .172, .148, .166)[k]; wood(o, plank(1.84 + r.uniform(-.02, .04), wd - .006, .036, seg=8, bev=.007, wob=.004, seed=140 + k, cup=.0025), T(-.55 + r.normal(0, .01), y - wd / 2, zt - .018 + r.normal(0, .0015)), np.array([.96, .84, .72]) * r.uniform(.84, 1.02), seed=k); y -= wd
    wood(o, beam((-1.46, -1.94, zt - .085), (.36, -1.94, zt - .085), .055, .10, seed=150, bev=.01, seg=7), I4, (.82, .70, .60)); [post(o, (x, -1.93, PL + .02), (x, -1.93, zt - .10), .045, 151 + i, (.78, .68, .58), .01, 8) for i, x in enumerate((-1.0, -.12))]; [wood(o, beam((x, -1.95, zt - .07), (x, -1.28, zt - .07), .06, .06, seed=155 + i), I4, DARK) for i, x in enumerate((-1.38, -.55, .28))]
    rocks(o, I4, [(-.62, -2.52, .10, .74, .36, .22, .05), (-1.0, -1.93, PL + .0, .2, .2, .08, 0), (-.12, -1.93, PL + .0, .2, .2, .08, 1)], tint=(.95, .94, .92), seed=37, moss=.05, sub=6, dirt=HZ)
    # lamps
    for k, (x, y, z) in enumerate(((.64, -1.66, 1.95), (2.14, -1.42, 1.93))): SOCK[f'socket_lamp_{k + 1}'] = xform(HOUSE, (x, y, z - .23)); 
    post(o, (1.72, -1.42, 2.06), (2.24, -1.42, 2.035), .026, 160, DARK, .004, 7); post(o, (.645, -2.03, 2.055), (.635, -1.22, 2.05), .022, 161, DARK, .004, 7)   # sticks the lanterns hang from
    return [o, p]


# ---------------------------------------------------------------- open kitchen
def annex():
    o, e = Obj('annex'), Obj('annex_ember'); o.M = e.M = ANNEX; r = RNG(21); X0, X1, YF, YB = -1.0, 2.1, -.62, 1.35; yr = .36; zr = 2.30; ze = 1.70; ov = .46
    zroof = lambda y: zr - (zr - ze) * np.abs(y - yr) / (yr - YF)                          # underside plane
    xs = [X0, .62, X1]; st = []
    for i, x in enumerate(xs):
        for y, rr in ((YF, .062), (YB, .06)): post(o, (x, y, .06), (x + r.normal(0, .02), y, zroof(y) - .11), rr, 400 + i * 2 + (y > 0), OLD if y < 0 else DARK, .05, 11, low=.06); st.append((x, y, .02, .25, .24, .16, r.uniform(0, 3)))
    for i, x in enumerate((X0, X1)): post(o, (x, yr, .02), (x, yr, zr - .10), .055, 410 + i, DARK, .03, 9)
    for y, z in ((YF, zroof(YF) - .055), (YB, zroof(YB) - .055), (yr, zr - .06)): post(o, (X0 - .34, y, z), (X1 + .33, y, z + .01), .052, 412 + int(z * 9) + int(y > 0), np.array(DARK) * .82 if y != YF else OLD, .02, 9)
    for i, x in enumerate((X0, .62, X1)): post(o, (x, YF - .12, zroof(YF) - .14), (x, YB + .1, zroof(YF) - .13), .045, 416 + i, DARK, .02, 8)
    for x in np.arange(X0 - .22, X1 + .3, .36):
        for s in (-1, 1): post(o, (x + r.normal(0, .02), yr, zr + .0), (x + r.normal(0, .03), yr + s * (yr - YF + ov - .05), zroof(yr + s * (yr - YF + ov - .05))), .028, int(500 + x * 50 + s), np.array(DARK) * (1 - .42 * np.exp(-((x - 1.45) / .75) ** 2)), .012, 6)            # tarred by the smoke over the stove
    masonry(o, T((X0 + X1) / 2, YB - .02, 0), X1 - X0 + .3, .20, .26, 421, two=False, crest=False, moss=.5, dirt=AZ); [masonry(o, T(x, (YF + YB) / 2, 0) @ rot('z', s * np.pi / 2), YB - YF, .17, .24, 422 + s, two=False, crest=False, moss=.5, dirt=AZ) for x, s in ((X0, -1), (X1, 1))]
    rocks(o, I4, st, seed=36, moss=.1, dirt=AZ)
    # earth floor, trodden grey, ash raked out before the fire
    nx = 40; x, y = np.meshgrid(np.linspace(X0 - .05, X1 + .05, nx), np.linspace(YF - .28, YB, 28), indexing='ij'); P = np.stack([x, y, 0 * x], -1).reshape(-1, 3); W = xform(ANNEX, P); P[:, 2] = .035 + .010 * noise(W, 3, 3, 2) - .06 * (1 - smooth(YF - .28, YF - .02, P[:, 1])); C = shade(W, (.43, .395, .365), .16, 3.2, 4)
    d = np.hypot((P[:, 0] - 1.52) / .42, (P[:, 1] - .06) / .30) + .30 * noise(W, 5.5, 8, 2); ash = 1 - smooth(.45, 1.15, d); C = C * (1 - ash[:, None]) + np.array([.60, .585, .56]) * (1 + .18 * noise(W, 14, 9, 2))[:, None] * ash[:, None]; C = C * (1 - .62 * np.exp(-(((d - 1.05) / .28) ** 2)))[:, None] * (1 - .16 * np.exp(-((P[:, 1] + .1 - .25 * np.sin(P[:, 0] * 1.4)) / .22) ** 2))[:, None]; clay(o, (P, grid_faces(nx, 28), P[:, :2] / 2), None, C)
    # back wall: smoke has climbed it behind the cauldrons and blackened everything under the roof
    top = zroof(YB) - .02
    def smoke(P, W, C):
        n = noise(W * (1, 1, .55), 2.6, 77, 3); n2 = noise(W * (1.6, 1.6, .28), 7, 78, 2); x, z = P[:, 0], P[:, 2]; u = np.clip((z - .45) / 1.1, 0, 1); pl = np.exp(-((x - 1.44 - .10 * n) / (.40 + .30 * u)) ** 2) * smooth(.36, .72, z + .10 * n); hi = smooth(top - .75, top - .05, z + .20 * n) * (.58 + .32 * np.exp(-((x - 1.4) / 1.2) ** 2)); low = .35 * np.exp(-((x - .1) / .5) ** 2) * smooth(1.05, .5, z)
        s = np.clip(pl * (.92 + .16 * n2) + hi, 0, 1); return C * (1 - .945 * s ** .9)[:, None] * (1 - .20 * low * (1 + n2))[:, None] * (1 - .10 * smooth(0, .5, n2))[:, None] + np.array([.012, .010, .009]) * s[:, None]
    wall(o, X0, X1, .10, top, T(0, YB - .06, 0), 430, foot=.1, tone=(.485, .455, .43), wattle=(.87, 1.30, .165, .15), paint=smoke, base=EARTH, step=.055, deep=.052); wall(o, -X1, -X0, .10, top, T(0, YB + .02, 0) @ rot('z', np.pi), 431, foot=.1, tone=(.72, .64, .56), step=.15, base=EARTH)
    for x, s in ((X0, -1), (X1, 1)):
        y = YF + .06; k = 0
        while y < YB - .05: w = r.uniform(.10, .19); h = zroof(y + w / 2) - .10; wood(o, beam((x + s * .02, y + w / 2, .10 + r.uniform(0, .05)), (x + s * .02 + r.normal(0, .008), y + w / 2 + r.normal(0, .008), h - r.uniform(0, .05)), .022, w - r.uniform(.006, .018), seed=440 + k + 50 * s, seg=6, wob=.005), I4, np.array(OLD) * r.uniform(.68, 1.) * (.74 if s > 0 else 1), low=.1, seed=k); y += w; k += 1
        for z in (.5, 1.35): post(o, (x - s * .015, YF, z), (x - s * .015, YB, z + .02), .026, 470 + s + int(z * 5), DARK, .015, 7)
    roof_neowa(o, X0 - .33, X1 + .33, yr, yr - YF + ov, zr + .035, ze + .035, yr - YF)
    # clay stove with cauldron
    sx, sy, sw, sd, sh = 1.42, .55, 1.12, .78, .52; NC = 88; rr_ = rrect(1., 1., NC)
    rows = [(1.03, 0), (1.0, .06), (.985, .2), (.975, .36), (.965, .46), (.945, .505), (.90, .525), (.6, .53), (.0, .53)]; rows = [(np.interp(z, *zip(*[(b_, a_) for a_, b_ in rows[:6]])), z) for z in np.linspace(0, .505, 12)] + rows[6:]; Pg = np.array([np.stack([rr_[:, 0] * sw * f, rr_[:, 1] * sd * f, 0 * rr_[:, 0] + z], 1) for f, z in rows]); q = Pg.reshape(-1, 3); q = q + .012 * noise(q, 4, 5, 2)[:, None] * (1, 1, .5)
    fx = .10; d = np.hypot((q[:, 0] - fx) / .22, (q[:, 2] - .14) / .26); m = (q[:, 1] < -sd * .3); nq = noise(q * (1, 1, .5), 6, 9, 3); up = np.exp(-((q[:, 0] - fx - .04 * nq) / (.20 + .45 * np.clip(q[:, 2] - .28, 0, 1))) ** 2) * smooth(.16, .30, q[:, 2]) * m; C = shade(q, (.50, .455, .41), .14, 5, 3) * (1 - .945 * np.clip((1 - smooth(.75, 1.75, d + .15 * nq)) * m + .95 * up * (1 + .25 * nq), 0, 1))[:, None]; tp = smooth(.44, .52, q[:, 2] + .03 * nq); C = C * (1 - tp * (.70 + .16 * nq))[:, None] * (1 - tp[:, None] * (0, .03, .07)); per = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(Pg[1][:, :2], axis=0).T))]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Pg.mean(1) * 0 + np.array([(f * .5, 0, z) for f, z in rows]), axis=0), axis=1))]); F = grid_faces(len(rows), NC + 1, True); c = q[F].mean(1); hole = (((c[:, 0] - fx) / .165) ** 2 + (np.maximum(0, c[:, 2] - .15) / .15) ** 2 < 1) & (c[:, 1] < -sd * .3)
    rows_z, rows_y = np.array([b_ for a_, b_ in rows[:12]]), np.array([-sd / 2 * a_ for a_, b_ in rows[:12]]); S = T(sx, sy, .03); clay(o, (q, F[~hole], np.stack([np.broadcast_to(per, (len(rows), NC + 1)), np.broadcast_to(L[:, None], (len(rows), NC + 1))], -1).reshape(-1, 2) / 1.2), S, C)
    a = np.linspace(-np.pi / 2, np.pi / 2, 9); arc = np.concatenate([[(-.172, .012)], np.stack([.172 * np.sin(a), .150 + .150 * np.cos(a)], 1), [(.172, .012)]]); arc = np.concatenate([arc, [(.06, .008), (-.06, .008), (-.172, .012)]]); dp = np.array([-.012, .05, .12, .20, .30, .40, .45]); sc = np.array([1, 1.02, 1.03, 1.02, .96, .80, .30]); w_ = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(arc, axis=0).T))]); w_ /= w_[-1]                 # fire vault: soot and the red of the coals
    G_ = np.stack([np.stack([arc[:, 0] * k_, np.full(len(arc), y), (arc[:, 1] - .12) * k_ + .12], 1) for y, k_ in zip(dp, sc)]); G_ += (.007 * noise(G_.reshape(-1, 3), 9, 5)).reshape(*G_.shape[:2], 1) * (1, 0, 1); G_[:, -1] = G_[:, 0]; heat = np.clip(np.hypot(np.hypot(G_[..., 0] * .8, (G_[..., 1] - .13) * (1.0, 1.7)[0]), (G_[..., 2] - .03) * 1.25) / .25, .02, .97); e.add('RB_plaster_ember', sheet(G_, np.stack([.52 + .46 * np.broadcast_to(w_, heat.shape), heat], -1)), S @ T(fx, -sd / 2 + .035, 0), occ=False)
    q = np.linspace(-1.75, 1.75, 17); lip = np.stack([fx + .186 * np.clip(np.sin(q) * 1.02, -1, 1), np.interp(np.where(np.abs(q) > 1.57, 0, .150 + .162 * np.cos(q)), rows_z, rows_y) - .004, np.where(np.abs(q) > 1.57, .02, .150 + .162 * np.cos(q))], 1); g = tube(lip, .036 + .006 * np.sin(q * 5), 9, lump=.12, seed=5, ell=(1.1, .8)); clay(o, (g[0], g[1], g[2] * 1.2), S, shade(g[0], (.36, .31, .27), .15, 8, 2) * (.42 + .58 * smooth(.0, .035, np.hypot(g[0][:, 0] - fx, (g[0][:, 2] - .12) * 1.05) - .175))[:, None]); rocks(o, S, [(fx, -sd / 2 - .12, -.005, .50, .22, .07, .05)], tint=(.62, .56, .50), seed=50, moss=0, sub=3); r4 = RNG(41); rocks(o, S, [(fx + r4.normal(0, .16), -sd / 2 - .24 + r4.normal(0, .06), .012, *r4.uniform(.018, .05, 2), r4.uniform(.012, .026), r4.uniform(0, 3)) for _ in range(12)], tint=(.26, .24, .23), seed=57, moss=0, sub=2, mat=SOOT)       # cinders raked out
    r2 = RNG(3); [e.add('RB_plaster_ember', (lambda g: (g[0], g[1], np.clip(g[2] * .30 + .5, .02, .98) * (.46, .96) + (.01, .02)))(stone((s_, s_ * .8, s_ * .7), i, 1 + (i % 2), uv=.12, square=.75)), S @ T(fx + .015 + r2.normal(0, .062), -sd / 2 + .02 + r2.uniform(.0, .26), .030 + r2.uniform(0, .040)) @ rot('z', r2.uniform(0, 3))) for i, s_ in enumerate(r2.uniform(.040, .078, 15))]
    for k in range(3): split_log(o, S @ T(fx - .07 + .07 * k, -sd / 2 - .02 + .03 * k, .055 + .018 * (k == 1)) @ rot('z', (-.18, .10, .30)[k]) @ rot('x', -.06) @ rot('y', k * 2.), .036, .44, 2, 6100 + k, .62)       # sticks feeding the fire
    for (x, y, R_) in ((-.10, .03, .285), (.38, .12, .15)):
        K = S @ T(x, y, .53); iron(o, lathe(spline([(R_ * .98, -.03), (R_ * 1.0, .015), (R_ * 1.13, .028), (R_ * 1.13, .042), (R_ * 1.02, .05), (R_ * .99, .07)], 12), 30, u=(0, 3)), K, col=(1, .97, .93))
        iron(o, lathe(spline([(R_ * 1.03, .072), (R_ * 1.04, .080), (R_ * .97, .092), (R_ * .7, .118), (R_ * .3, .134), (R_ * .12, .137), (R_ * .09, .15), (R_ * .14, .172), (R_ * .10, .185), (.001, .187)], 22), 30, u=(0, 3)), K @ rot('y', .035 if R_ > .2 else 0), col=(.95, .93, .9))
    SOCK['socket_steam'] = xform(ANNEX @ S, (-.10, .03, .75))
    o.tag = 'stove ware'; gourd(o, S @ T(-.42, .25, .60) @ rot('z', 2.2) @ rot('x', .15), .085, 5); bowl(o, S @ T(.44, -.20, .53), .075, .06, seed=6); o.tag = o.name
    # shelves with crockery
    for z in (.98, 1.34):                                                  # each board lies on three pegs driven into the wall, every peg stayed from below
        wood(o, beam((X0 + .10, YB - .22, z), (.64, YB - .22, z + .012), .25, .028, seed=int(z * 30), seg=6), I4, (.62, .52, .44), low=None)
        for x in (X0 + .28, -.17, .44): zb = z + .012 * (x - X0 - .10) / 1.54 - .014 - .013; post(o, (x, YB + .0, zb - .004), (x, YB - .355, zb), .021, int(z * 9 + x * 40) + 700, np.array(DARK) * .95, .004, 7); post(o, (x, YB - .03, zb - .205), (x, YB - .275, zb - .006), .0145, int(z * 9 + x * 40) + 720, DARK, .004, 6)
    o.tag = 'shelf ware'; r3 = RNG(9); x = X0 + .24; WARE = ('sabal', 'jar', 'sabal', 'brass', 'jar', 'sabal')
    for i, (R_, h) in enumerate(((.085, .075), (.07, .09), (.10, .07), (.075, .07), (.085, .08), (.06, .055))):
        for j in range(r3.integers(1, 4)): bowl(o, T(x, YB - .22 + r3.normal(0, .015), .998 + .008 * (x + .9) + j * h * .42), R_, h, WARE[i], seed=i * 5 + j, col=np.array(((1., .97, .90), (.92, .90, .84))[j % 2]) * (.94 if WARE[i] == 'sabal' else 1), sides=15)
        x += R_ * 2 + .055
    for i, (x, h, R_) in enumerate(((X0 + .28, .20, .085), (X0 + .55, .15, .10), (X0 + .82, .23, .08), (X0 + 1.12, .17, .11), (X0 + 1.38, .13, .07))): jar(o, T(x, YB - .22, 1.357 + .008 * (x + .9)), h, R_, 600 + i, lid=i != 2, sides=16, glaze=('brown', 'smoke', 'ochre', 'dark', 'red')[i])
    o.tag = 'floor ware'; jar(o, T(X0 + .36, .72, .03), .66, .285, 610, glaze='red'); jar(o, T(X0 + .95, .92, .03), .42, .20, 611, sides=22, glaze='olive'); basket(o, T(.33, .84, .04), .16, .22, .22, 612); bucket(o, T(.10, .28, .04), seed=613)
    # drying food under the front beam and roof
    zb = zroof(YF) - .11; o.tag = 'drying food'
    for i, x in enumerate((X0 + .23, X0 + .42)): corn(o, (x, YF + .05, zb - .10), 620 + i); hang_rope(o, (x, YF, zb + .1), (x, YF + .05, zb - .06))
    garlic(o, (.34, YF - .055, zb + .01), 630, 9); garlic(o, (.45, YF - .05, zb - .01), 631, 7); greens(o, (.76, YF - .075, zb + .035), (1.98, YF - .075, zb + .035), 640, 9)
    for i, x in enumerate((1.18, 1.62)): gourd(o, T(x, YB - .13, 1.52) @ rot('x', np.pi / 2) @ rot('z', np.pi / 2 + .1), .095, 650 + i)
    o.tag = 'kitchen broom'; broom(o, T(.58, .98, .04) @ rot('x', -.12) @ rot('y', .06), 660); o.tag = o.name
    # chimney at the right end
    cx, cy = 2.62, 1.02; gz = ground_local(ANNEX, cx, cy); q = [(.235, gz - .15), (.23, .12), (.205, .35), (.19, .7), (.175, 1.05), (.165, 1.30), (.18, 1.36), (.17, 1.42), (.10, 1.425), (.095, 1.2)]; g = lathe(spline(q, 26), 22, wob=.06, seed=4, u=(0, 1)); V = g[0] * 1.; V[:, :2] *= (1 + .05 * noise(V, 3.5, 4, 2))[:, None]; s = smooth(.75, 1.4, V[:, 2] + .15 * noise(V, 5, 8)); f = 1 - smooth(.1, .5, V[:, 2] + .1 * noise(V, 4, 9))
    clay(o, (V, g[1], g[2] * (.7, .8)), T(cx, cy, 0), shade(V, (.76, .67, .58), .12, 5, 2) * (1 - .80 * s)[:, None] * (1 - .30 * f)[:, None]); it = [((.20) * np.cos(t) + cx, .20 * np.sin(t) + cy, z, .17, .13, .11, t + np.pi / 2) for z, m in ((.05, 9), (.19, 8), (.40, 5), (.66, 4), (.92, 3)) for t in np.linspace(0, 6.28, m, False) + z * 7]; rocks(o, I4, it, tint=(.8, .77, .72), seed=52, moss=.2, dirt=AZ)
    pot = lathe(spline([(.17, 0), (.185, .05), (.17, .16), (.13, .24), (.12, .25), (.112, .235), (.15, .15), (.16, .03)], 18), 20, seed=5, v=np.linspace(.25, .9, 18)); o.add(JAR, crock(pot, 'lid'), T(cx, cy, 1.40), col=np.array([.62, .56, .52]) * (1 - .45 * smooth(.1, .25, pot[0][:, 2]))[:, None]); SOCK['socket_smoke'] = xform(ANNEX, (cx, cy, 1.70))
    post(o, (1.9, .95, .22), (cx, cy, .30), .11, 9, (.4, .35, .3), .01, 10)
    x, y, z = -.45, YF - .30, zroof(YF - .30) - .10; SOCK['socket_lamp_3'] = xform(ANNEX, (x, y, z - .23))
    for p in e.parts: p['U'] = room.ember(p['U'])
    return [o, e]


def roof_neowa(o, x0, x1, yr, run, zr, ze, run0):
    """Split-pine shingle roof (너와) with weight poles and stones."""
    r = RNG(77); sl = (zr - ze) / run0; L = np.hypot(run, run * sl); ang = np.arctan(sl); ex = .235
    for s in (-1, 1):
        X = T(0, yr, zr) @ (I4 if s < 0 else rot('z', np.pi)) @ rot('x', ang)                # local -y runs down the slope
        a, b = (x0, x1) if s < 0 else (-x1, -x0); o.add(WOOD, plank(b - a - .04, L - .06, .012, seg=6), X @ T((a + b) / 2, -L / 2 + .02, -.012), col=(.35, .3, .26)); n = int(np.ceil(L / ex)); k = 0
        for i in range(n):
            y = -L + i * ex; x = a - r.uniform(.0, .10)
            while x < b - .03:
                w = r.uniform(.14, .27); ln = min(.43 * r.uniform(.92, 1.08), .05 - y); th = r.uniform(.013, .022); q = X @ T(x + w / 2, y + ln / 2 + r.normal(0, .018) - .02, .020 + th / 2 + r.uniform(0, .008)) @ rot('x', -.050) @ rot('z', r.normal(0, .025)) @ rot('y', r.normal(0, .02)) @ rot('z', np.pi / 2)
                g = plank(ln, w * 1.02, th, seg=1, bev=.004, wob=.004, seed=700 + k + (s > 0) * 400, cup=-.004 * r.random(), end=.006) if i == 0 else shingle(ln, w * 1.02, th, 700 + k + (s > 0) * 400); W = xform(o.M @ q, g[0]); butt = np.where(g[0][:, 0] < -ln / 2 + .003, .58, 1.)[:, None]; mo = smooth(-.02, .5, noise(W, 1.5, 6, 3) + .25 * (s > 0) + .12 * noise(W, 12, 8)); base = np.array([.92, .90, .88]) * r.uniform(.50, 1.0) * (1, r.uniform(.95, 1), r.uniform(.9, 1.03)); C = shade(W, base, .12, 5, k); C = C * (1 - mo[:, None] * .8) + np.array([.50, .56, .32]) * mo[:, None] * .8; o.add(WOOD, g, q, col=np.clip(C * butt, 0, 1)); x += w; k += 1
        for y in (-L * .20, -L * .72): post(o, xform(X, (a - .10, y, .075)), xform(X, (b + .08, y + r.normal(0, .02), .080)), .024, 780 + int(-y * 9) + s, (.80, .72, .64), .03, 7)
        it = [];  Z = xform(X, np.array([(x, y + r.normal(.03, .03), .115) for y in (-L * .20 + .06, -L * .72 + .07) for x in np.arange(a + .25, b - .1, .50) + r.normal(0, .15, len(np.arange(a + .25, b - .1, .50)))])); rocks(o, I4, [(*z, *(r.uniform(.14, .29) * np.array([1, r.uniform(.6, .9), r.uniform(.4, .6)])), r.uniform(0, 3)) for z in Z if r.random() < .8], tint=(.80, .80, .80), seed=60 + s, moss=.5, sub=3 if s < 0 else 2)
    x = x0
    while x < x1: w = r.uniform(.3, .5); wood(o, plank(min(w, x1 - x), .20, .02, seg=2, bev=.004, wob=.004, seed=int(x * 90) + 900), T(x + w / 2, yr - .075, zr + .040) @ rot('x', ang * .9), np.array((.8, .76, .72)) * r.uniform(.8, 1.1)); wood(o, plank(min(w, x1 - x), .20, .02, seg=2, bev=.004, wob=.004, seed=int(x * 90) + 950), T(x + w / 2, yr + .075, zr + .040) @ rot('x', -ang * .9), np.array((.7, .66, .62))); x += w


# ---------------------------------------------------------------- sitting platforms
def platform(o, X, x0, x1, yf, yb, top, seed, legs, gz, tone=(.98, .85, .72), wd=.17):
    """평상: planks pegged on cross beams, legs on stones. Highest point is exactly `top`, front edge exactly yf."""
    r = RNG(seed); n = round((yb - yf) / wd); y = yf; w = (yb - yf) / n; first = len(o.parts); wear = lambda V: 1 - .0
    for k in range(n):
        ww = w * (1 if k in (0, n - 1) else 1 + .08 * (-1) ** k); g = plank(x1 - x0 + (0 if k == 0 else r.uniform(-.03, .02)), w - r.uniform(.005, .010), .040, seg=10, bev=.008, wob=.0035, seed=seed + k, cup=.003, off=(k * .173 + seed * .1, r.random()))
        M = T((x0 + x1) / 2, y + w / 2, top - .020 + (0 if k == 0 else r.uniform(-.002, 0))); V = xform(M, g[0]); V[:, 2] = np.minimum(V[:, 2], top - .0012 * (noise(V, 3, seed) + 1) * .5); V[:, 1] = np.maximum(V[:, 1], yf); C = np.array(tone) * r.uniform(.80, 1.02); worn = smooth(-.3, .5, noise(V, 1.1, seed + 3)) * .10; o.add(WOOD, (V, g[1], g[2]), X, col=np.clip(shade(V, C, .10, 3.5, seed + k) + worn[:, None], 0, 1)); y += w
    P = [p for p in o.parts[first:]]; hi = max(p['V'][:, 2].max() for p in P); [p['V'].__iadd__(np.array([0, 0, xform(o.M @ X, (0, 0, top))[2] - hi])) for p in P]
    zz = top - .042; ym0, ym1 = yf + .05, yb - .05; k = dict(bev=.010, wob=.005)
    for y in (ym0, ym1): wood(o, beam((x0 + .04, y, zz - .045), (x1 - .04, y, zz - .045), .06, .085, seed=seed + 20 + int(y * 9), seg=8, **k), X, np.array(tone) * .80, seed=3)
    for x in np.linspace(x0 + .12, x1 - .12, 3): wood(o, beam((x, ym0, zz - .055), (x, ym1, zz - .055), .06, .07, seed=seed + 30 + int(x * 9), seg=5, **k), X, np.array(tone) * .66)
    for i, (x, y) in enumerate(legs): z0 = gz(x, y); post(o, (x + .02 * np.sign(x - (x0 + x1) / 2), y, z0 + .035), (x, y, zz - .03), .047, seed + 40 + i, np.array(tone) * .82, .012, 9, low=z0 + .02, M=X); rocks(o, X, [(x + .02 * np.sign(x), y, z0 + .005, .22, .20, .10, i * 1.3)], seed=seed + 60 + i, moss=.15)
    for x in (x0 + .12, (x0 + x1) / 2, x1 - .12):
        for q in range(n):
            for d in (-.04, .04): o.add(WOOD, (lambda e: tube(np.array([(x + e, yf + (q + .5) * w + d, top - .02), (x + e, yf + (q + .5) * w + d, top - .0008)]), .0085, 5, off=r.random(2)))(r.normal(0, .004)), X, col=(.52, .42, .33))


def seat():
    o = Obj('pyeongsang_seat', {SMOKED: WOOD}); o.M = SEAT; top = -2.739 + 3.13; gz = lambda x, y: ground_local(SEAT, x, y)
    platform(o, I4, -1.24, .80, -.414, .70, top, 801, ((-1.08, -.27), (.64, -.27), (-1.08, .56), (.64, .56), (-.22, .56)), gz)
    o.tag = 'sedge mat'                                                    # one end rolled up
    r = RNG(4); x0, x1 = -1.02, -.60; y0, y1 = -.31, .61; n = 16; t = np.linspace(0, 1, n); xs = x1 - (x1 - x0) * t; zs = top + .004 + .003 * noise(np.stack([xs * 6, 0 * xs, 0 * xs], 1), 1, 2) + .012 * smooth(.06, 0, t); th = np.linspace(0, 2 * np.pi * 3.2, 56); rr = .062 - .0052 * th / 6.28 * 1.6; cx, cz = x0, top + .066; sx, sz = cx - rr * np.sin(th), cz - rr * np.cos(th)
    X_, Z_ = np.concatenate([xs[:-1], sx]), np.concatenate([zs[:-1], sz]); L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(X_), np.diff(Z_)))]); ys = np.linspace(y0, y1, 17); P = np.stack([np.broadcast_to(X_[:, None], (len(L), 17)) + .012 * (ys / .9) * smooth(.3, .8, L)[:, None], np.broadcast_to(ys, (len(L), 17)), np.broadcast_to(Z_[:, None], (len(L), 17))], -1); U = np.stack([np.broadcast_to(L[:, None], P.shape[:2]), np.broadcast_to(np.linspace(0, 1, 17), P.shape[:2])], -1)
    C = np.array([1, .97, .90]) * np.where(np.abs(np.abs(ys - .16) - .40) < .035, .62, 1)[None, :, None] * np.ones((len(L), 1, 1)) * (.90 + .07 * np.sin(L * 30))[:, None, None]; V, F, U2 = cells(*sheet(P, U), 'mat'); o.add(WEAVE, (V, F, U2), col=C.reshape(-1, 3)); o.add(WEAVE, (V - 0, F[:, ::-1], U2), col=C.reshape(-1, 3) * .8, M=T(0, 0, -.0015))
    for y in (y0 + .16, y1 - .2): a = np.linspace(0, 6.283, 18); o.add(WEAVE, tube(np.stack([cx + .069 * np.sin(a), 0 * a + y, cz + .069 * np.cos(a)], 1), .005, 5, uv=.8, mode='rope', caps=False), col=.8)
    return [o]


def soban():
    o = Obj('soban'); c = np.array([-18.955, 59.497]); M = frame(c[0], c[1], -2.739, -.5); o.M = M; r = RNG(6); red = (.40, .205, .135); R, h = .185, .205; n = 24; a = np.linspace(0, 2 * np.pi, n + 1)
    a24 = a; top = lathe([(.001, h - .011), (R * .5, h - .011), (R * .955, h - .012)][::-1], n, wob=.004); under = lathe([(R * .93, h - .023), (.001, h - .023)][::-1], n, wob=.004); lq = np.array(red)                          # one board, straight grain; then a bent rim strip
    for g, f_, t in ((top, 0, 1.), (under, 0, .8)): o.add(LACQUER, (g[0], g[1], g[0][:, :2] * (1.3, .55) + .23), col=np.clip(shade(g[0], lq * t, .10, 9, 2), 0, 1))
    rim = lathe([(R * .955, h - .012), (R * .972, h + .004), (R * .990, h + .011), (R * 1.012, h + .007), (R * 1.016, h - .006), (R * 1.0, h - .021), (R * .93, h - .023)][::-1], n * 2, wob=.004); o.add(LACQUER, (rim[0], rim[1], np.stack([rim[2][:, 1] * .05 + .61, rim[2][:, 0] * 1.2 * .6], 1)), col=lq * (1.10 + .10 * noise(rim[0], 20, 3)[:, None]))
    for k in range(4): q = k * np.pi / 2 + .3; X = rot('z', q); P = spline([(R * .78, 0, h - .02), (R * .97, 0, h - .055), (R * .86, 0, h * .48), (R * .74, 0, h * .20), (R * .86, 0, .012), (R * .96, 0, .004)], 14); wood(o, mat=LACQUER, geo=tube(P, np.array([.020, .021, .021, .019, .017, .015, .0135, .012, .0115, .0115, .012, .014, .014, .010]), 8, ell=(1.3, .75)), M=X, tone=np.array(red) * .95, seed=k)
    for k in range(4): q = k * np.pi / 2 + .3; p0, p1 = [np.array([R * .76 * np.cos(z), R * .76 * np.sin(z), .042]) for z in (q, q + np.pi / 2)]; wood(o, beam(p0, p1, .010, .016, bev=.002, wob=.001, seg=2), I4, mat=LACQUER, tone= np.array(red) * .85); p0[2] = p1[2] = h - .036; wood(o, beam(p0, p1, .010, .026, bev=.002, wob=.001, seg=2), I4, mat=LACQUER, tone= np.array(red) * .8)
    z = h - .010; B = T(-.035, -.045, z); bowl(o, B, .082, .066, 'brass', seed=1, sides=26); a = np.linspace(0, 6.283, 25); t = np.array([0, .4, .8, 1.]); o.add(JAR, crock(sheet(np.stack([np.outer(t * .070, np.cos(a)), np.outer(t * .070, np.sin(a)), .047 + .0015 * np.broadcast_to(t[:, None], (4, 25)) ** 6], -1), np.stack([np.outer(t, np.cos(a)) * .1, .5 + .4 * np.outer(t, np.sin(a))], -1)), 'cream'), B)
    D = T(.082, .030, z); bowl(o, D, .056, .034, 'sabal', seed=2, sides=20, col=(1, .97, .92)); it = [D @ T(*(r.normal(0, .017, 2)), .022 + r.uniform(0, .012)) @ rot('z', r.uniform(0, 6)) @ rot('x', r.normal(0, .5)) for _ in range(13)]; [o.add(JAR, crock_flat(plank(r.uniform(.022, .036), r.uniform(.014, .022), .006, seg=3, bev=.002, wob=.0012, seed=k, uv=.3), ('persimmon', 'persimmon', 'gourd')[k % 3]), m, col=np.array([(.80, .66, .56), (1., .92, .80), (1., .84, .62)][k % 3])) for k, m in enumerate(it)]
    D = T(-.02, .098, z); bowl(o, D, .042, .028, seed=3, sides=18, col=(.95, .9, .85)); o.add(JAR, crock(lathe([(.030, .016), (.001, .016)], 14), 'iron'), D, col=(.40, .33, .28))
    S = T(.075, -.075, z + .004) @ rot('z', .55); P = spline([(0, .085, .002), (0, .02, .004), (0, -.035, .003), (0, -.052, .001)], 9); o.add(JAR, crock_flat(tube(P, .0032, 6, ell=(1.2, .7)), 'brass'), S); V, F = icosphere(5); V = V * (.0165, .021, .0045); V[:, 2] = np.where(V[:, 2] > 0, V[:, 2] * -.3, V[:, 2]); o.add(JAR, crock_flat((V, F, V[:, :2]), 'brass'), S @ T(0, -.069, .0045)); [o.add(JAR, crock_flat(tube(np.array([(x, .085, .003), (x * .9, -.10, .003)]), .0022, 5), 'brass'), S @ T(.022, .01, 0)) for x in (0, .009)]
    b = spline([(.035, 0), (.058, .01), (.082, .055), (.086, .10), (.066, .155), (.032, .19), (.022, .215), (.024, .236), (.031, .246), (.026, .25), (.018, .245)], 28); o.add(JAR, crock(lathe(b, 22, wob=.015, seed=8, v=np.linspace(.08, .97, 28)), 'jar'), T(-.31, .18, 0), col=np.ones((28 * 23, 3)) * (.92, .84, .74)); o.add(WEAVE, tube(np.array([(0, 0, .235), (.002, 0, .262)]), .016, 8, uv=.8, mode='rope'), T(-.31, .18, 0)); th = np.linspace(0, 12.6, 26); o.add(WEAVE, tube(np.stack([.028 * np.cos(th), .028 * np.sin(th), .205 + th * .0012], 1), .0035, 4, uv=.8, mode='rope', caps=False), T(-.31, .18, 0))
    return [o]


def platform_b():
    o = Obj('pyeongsang_b', {SMOKED: WOOD}); o.M = PYB; gz = lambda x, y: ground_local(PYB, x, y); platform(o, I4, -.70, .70, -.42, .38, .385, 860, ((-.55, -.28), (.55, -.28), (-.55, .26), (.55, .26)), gz, tone=(.90, .82, .74), wd=.155)
    o.tag = 'persimmon basket'; basket(o, T(.38, .08, .385), .20, .245, .10, 870, handle=False); r = RNG(3)                                                  # persimmons and drying mushrooms
    V0, F0 = icosphere(3); an = np.arctan2(V0[:, 1], V0[:, 0]); sp = [(0, 0, 0)] + [(.078 * np.cos(q), .078 * np.sin(q), 0) for q in np.arange(5) * 1.257 + .2] + [(.142 * np.cos(q), .142 * np.sin(q), .004) for q in np.arange(9) * .698] + [(.05 * np.cos(q), .05 * np.sin(q), .044) for q in (.6, 2.8, 4.7)]
    for k, (x, y, z) in enumerate(sp):                                       # astringent persimmons, dead matt orange under a papery calyx
        q = .035 * r.uniform(.90, 1.06); V = V0 * (1 + .035 * np.cos(an * 4) * (1 - V0[:, 2:3] ** 2)[:, 0])[:, None] * (q, q, q * .80); V[:, 2] -= .16 * q * np.exp(-(V0[:, 0] ** 2 + V0[:, 1] ** 2) / .06) * (V0[:, 2] > 0); X = T(.38 + x, .08 + y, .385 + .044 + z) @ rot('x', r.normal(0, .45)) @ rot('y', r.normal(0, .45)); c = np.array([1., .98, .95]) * r.uniform(.78, 1.) * np.array([1, r.uniform(.86, 1.), 1]); o.add(JAR, crock((V, F0, np.stack([an / 6.2832, V0[:, 2] * .45 + .5], 1)), 'persimmon'), X, col=np.clip(c * (1 - .10 * smooth(.2, .7, noise(V0, 2.5, k, 2)))[:, None], 0, 1))
        w = np.linspace(0, 6.2832, 17); pt = .5 + .5 * np.abs(np.cos(w * 2)) ** .7; G_ = np.stack([np.stack([t * pt * q * .62 * np.cos(w), t * pt * q * .62 * np.sin(w), q * (.80 - .16 + .10 * t + .16 * t ** 3 * (pt > .8))], 1) for t in (0, .5, 1)]); o.add(JAR, crock(sheet(G_, G_[..., :2] * 6 + .5), 'gourd'), X, col=(.62, .52, .38)); o.add(WOOD, tube(np.array([(0, 0, q * .62), (.001, .001, q * .86)]), .0035, 5), X, col=(.70, .56, .42))
    o.tag = 'round mat'; bowl(o, T(-.42, .12, .385), .075, .06, 'sabal', seed=4); w = np.linspace(.5, 7.6 * 6.2832, 128); q = .008 + .0245 * w / 6.2832     # a round seat sewn from one coil of straw rope
    P = np.stack([-.13 + q * np.cos(w), .03 + q * 1.02 * np.sin(w), .385 + .013 + .003 * noise(np.stack([q * np.cos(w) * 9, q * np.sin(w) * 9, 0 * w], 1), 1, 7) + .010 * smooth(.10, .19, q)], 1); o.add(WEAVE, tube(P, .0145, 6, uv=.5, mode='rope'), col=(.84, .75, .58))
    return [o]


# ---------------------------------------------------------------- yard
def jars():
    o = Obj('jars'); M = frame(-15.75, 60.05, -3.10, -.62); o.M = M; W, D, H = 2.15, 1.30, .24; gz = lambda x, y: ground_local(M, x, y); r = RNG(31); items = []
    masonry(o, T(0, -D / 2 + .13, 0), W, H - .01, .28, 41, two=False, crest=False, moss=.6, dirt=-3.1, core=False, size=(.22, .42), courseh=(.12, .18)); [masonry(o, T(k * (W / 2 - .13), .05, 0) @ rot('z', k * np.pi / 2), D, H - .01, .26, 42 + k, two=False, crest=False, moss=.6, dirt=-3.1, core=False, size=(.22, .42), courseh=(.12, .18)) for k in (-1, 1)]
    nx, ny = 26, 18; x, y = np.meshgrid(np.linspace(-W / 2 + .15, W / 2 - .15, nx), np.linspace(-D / 2 + .16, D / 2 + .3, ny), indexing='ij'); P = np.stack([x, y, 0 * x + H - .01], -1).reshape(-1, 3); e = np.minimum(W / 2 - .15 - np.abs(P[:, 0]), P[:, 1] + D / 2 - .16); P[:, 2] += .012 * noise(P, 5, 2, 2) - .085 * (1 - smooth(-.02, .14, e)); o.add(MUD, (P, grid_faces(nx, ny), P[:, :2] / 1.6), col=np.clip(shade(P, (.58, .51, .44), .2, 4), 0, 1)); fl = [(r.uniform(-W / 2 + .2, W / 2 - .2), r.uniform(-D / 2 + .16, D / 2), H - .005, r.uniform(.12, .3), r.uniform(.12, .24), .06, r.uniform(0, 3)) for _ in range(26)] + [(x, -D / 2 + .26 + r.normal(0, .02), H - .04, *r.uniform(.05, .11, 2), .05, r.uniform(0, 3)) for x in np.arange(-W / 2 + .2, W / 2 - .2, .15)]
    JS = ((-.70, .30, .80, .33, 1, 0, 'dark', 1.), (.02, .36, .92, .37, 0, 1, 'red', .92), (.74, .30, .74, .31, 2, 0, 'olive', .82), (-.86, -.22, .46, .21, 0, 0, 'red', 1.), (-.36, -.26, .54, .24, 2, 1, 'ochre', 1.), (.09, -.27, .40, .19, 1, 0, 'dark', 1.), (.54, -.24, .50, .225, 0, 0, 'smoke', 1.), (.93, -.27, .32, .155, 2, 0, 'brown', 1.), (-.62, -.46, .20, .10, 1, 0, 'ochre', .94))
    fl = [(x, y, z - .035 * any(np.hypot(x - q[0], y - q[1]) < q[3] * .62 + max(sx, sy) / 2 for q in JS), sx, sy, sz, a) for x, y, z, sx, sy, sz, a in fl]; rocks(o, I4, fl, seed=44, moss=.35, sub=2); B = np.concatenate([q['V'] for q in o.parts]) @ M[:3, :3] - M[:3, 3] @ M[:3, :3]; bed = lambda x, y, R: max(H, B[np.hypot(B[:, 0] - x, B[:, 1] - y) < R][:, 2].max(initial=H)) - .006                                  # flags lie lower where a jar stands on them
    for i, (x, y, h, R, k, wv, gl, tn) in enumerate(JS): o.tag = f'jar {i + 1}'; jar(o, T(x, y, bed(x, y, R * (.62, .52, .56)[k])) @ rot('x', r.normal(0, .020)) @ rot('y', r.normal(0, .020)), h, R, 300 + i, sides=28 if h > .5 else 22, tone=tn, shape=k, wave=bool(wv), glaze=gl)
    o.tag = 'peppers'; x, y, h, R = .02, .36, .92, .37; a = np.linspace(0, 6.283, 34); rr = R * float(np.interp(.855, JARS[0][:10, 1], JARS[0][:10, 0])) + .012; o.add(WEAVE, tube(np.stack([x + rr * np.cos(a), y + rr * np.sin(a), H + h * .855 + .012 * np.sin(a * 2)], 1), .013, 6, uv=.8, mode='rope', caps=False), col=.95)   # 금줄 with chillies and paper
    for k in range(9): q = -2.8 + k * .33; p = np.array([x + (rr + .012) * np.cos(q), y + (rr + .012) * np.sin(q), H + h * .845 + .012 * np.sin(q * 2)]); d = np.array([.02 * np.cos(q), .02 * np.sin(q), -1.]); (o.add(JAR, crock_flat(tube(spline([p, p + d * .035 + (.004, 0, 0), p + d * .075 - (.004, 0, 0)], 7), np.array([.006, .0085, .0085, .008, .0065, .004, .001]), 7), 'chilli')) if k % 3 else o.add(JAR, crock(sheet(np.stack([np.stack([p + (s * .012 * -np.sin(q), s * .012 * np.cos(q), 0) + d * z + (0, 0, 0) for z in (0, .04, .08, .11)]) for s in (-1, 1)]), np.stack(np.meshgrid([0, .1], np.linspace(.2, .8, 4), indexing='ij'), -1)), 'cream')))
    o.tag = 'offering bowl'; bowl(o, T(.29, -.49, H + .052), .10, .075, 'sabal', seed=9)
    return [o]


def walls():
    o = Obj('walls')
    for (x, y, rr, L, H, s, k) in ((-24.95, 59.09, -.54, 2.18, .40, 0, 1), (-22.75, 63.01, -.84, 2.1, .27, 1, 2), (-19.89, 63.34, .35, 2.5, .52, 2, 3)):
        o.M = frame(x, y, -3.10 if y < 63 else -3.14, rr); f = (lambda L, H, s: lambda q: H * (1 - .55 * smooth(.25, .5, q / L * (1 if s != 1 else -1)) - .10 * np.sin(q * 5 + s)))(L, H, s); masonry(o, I4, L, H, .42 if s else .46, 210 + s, sub=4, hfun=f, moss=.7, dirt=-3.1, size=(.16, .40)); r = RNG(s + 3)
        rocks(o, I4, [(r.uniform(-L / 2, L / 2), r.choice([-1, 1]) * r.uniform(.28, .48), .02, *(r.uniform(.08, .2, 2)), r.uniform(.05, .11), r.uniform(0, 3)) for _ in range(9)], seed=220 + s, moss=.4, dirt=-3.1)
    return [o]


def wood_stack():
    o = Obj('wood', {SMOKED: WOOD}); o.M = HOUSE; o.tag = 'stack'; h = firewood(o, T(-2.17, -1.58, .345), 1.28, 1.00, .44, 71, cover=True); r = RNG(8); gz = lambda x, y: ground_local(HOUSE, x, y)
    for x in (-2.87, -1.47): post(o, (x, -1.52, .30), (x + .01, -1.50, 1.42), .026, int(-x * 30), OLD, .01, 7)
    for k in range(7):
        x, y = -2.75 + .19 * k + r.normal(0, .05), -2.62 + r.normal(0, .13) - .10 * (k % 2); w = xform(HOUSE, (x, y, 0)); q = np.array([w[0] + 24.95, -w[1] - 57.35]); d = np.hypot(*q)
        if d < .56: w[:2] += np.array([q[0], -q[1]]) / d * (.56 - d); x, y = xform(np.linalg.inv(HOUSE), w)[:2]                     # not into the chopping block
        split_log(o, T(x, y, gz(x, y) + .030) @ rot('z', r.uniform(-.9, .9)) @ rot('x', r.normal(0, .05)) @ rot('y', r.uniform(0, 6.28)), r.uniform(.045, .075), r.uniform(.36, .44), int(r.choice([1, 2, 2, 3])), 7300 + k, r.uniform(.85, 1.05))                            # dropped at the foot
    return [o]


def clutter():
    o = Obj('clutter', {SMOKED: WOOD}); H = HOUSE; hz = lambda x, y: ground_local(H, x, y)
    o.M = H; r = RNG(14); o.tag = 'meju'
    for i, x in enumerate((-2.62, -2.40, -2.17, -1.96, -1.74)): meju(o, (x, -1.96, 2.00), 900 + i)                              # soybean bricks under the eave
    o.tag = 'corn'; corn(o, (.42, -1.38, 1.70), 910); hang_rope(o, (.42, -1.36, 1.92), (.42, -1.38, 1.72)); o.tag = 'garlic'; garlic(o, (1.66, -1.37, 1.80), 911, 9); hang_rope(o, (1.66, -1.36, 1.98), (1.66, -1.37, 1.84))
    # A-frame carrier on the seat side of the corner, both feet on the ground, its head against the porch post
    o.tag = 'jige'; jx, jy = 2.43, -2.02; zf, zb = hz(jx, jy - .27), hz(jx, jy + .27); jige(o, T(jx, jy, (zf + zb) / 2 - .004) @ rot('z', np.pi / 2 - .03) @ rot('y', -np.arctan2(zb - zf, .54)) @ rot('x', -.428), 1)
    o.tag = 'sandals'; sandals(o, T(-.62, -2.50, .215) @ rot('z', .08)); o.tag = 'broom'; broom(o, T(-1.22, -1.46, .62) @ rot('x', -.10) @ rot('y', -.08), 921, L=.98)
    o.tag = 'basket'; basket(o, T(-1.08, -2.84, hz(-1.08, -2.84)), .19, .27, .25, 930); o.tag = 'sacks'; sack(o, T(2.46, -.75, hz(2.4, -.7) + .27) @ rot('x', -.10), (.40, .30, .60), 940); sack(o, T(2.40, -1.18, hz(2.4, -1.1) + .13) @ rot('y', np.pi / 2) @ rot('x', .3), (.26, .34, .56), 941)
    o.tag = 'basket2'; basket(o, T(2.42, -.22, hz(2.42, -.22)) @ rot('z', .3), .16, .23, .21, 951, handle=True); o.tag = 'chopping'
    o.M = I4; gg = lambda x, y: G(x, y); at = lambda x, y, a=0.: frame(x, y, G(x, y), a)
    stump(o, at(-24.95, 57.35)); axe(o, at(-24.95, 57.35) @ T(.02, .10, .36) @ rot('z', .9) @ rot('x', 1.05) @ T(0, 0, -.60) , 1); r = RNG(5)
    for k in range(9): a = r.uniform(0, 6.28); q = r.uniform(.35, .75); x, y = -24.95 + q * np.cos(a), 57.35 + q * np.sin(a); split_log(o, at(x, y, a) @ T(0, 0, .016) @ rot('z', 1.) @ rot('y', r.uniform(0, 6.28)), r.uniform(.02, .05), r.uniform(.10, .30), 3, 5200 + k, 1.)
    o.tag = 'trough'; TR = at(-19.01, 62.32, 1.18) @ T(0, 0, .010); trough(o, TR, .92, .33, .225, seed=3); [rocks(o, TR, [(x, y, .035, .15, .11, .12, a)], seed=54 + k, moss=.2) for k, (x, y, a) in enumerate(((-.24, -.165, .3), (.27, .170, 1.9)))]; gourd(o, TR @ T(.17, .01, .185) @ rot('z', .8) @ rot('x', .4), .08, 9); o.tag = 'bucket'; bucket(o, at(-18.24, 62.52, .4), .14, .165, .26, 950); o.tag = 'laundry'; laundry(o); o.tag = 'sheaves'
    for k, (x, y, a, b, sl) in enumerate(((-14.62, 61.42, .15, .4, .04), (-14.27, 61.16, .20, 2.5, .10), (-14.22, 61.60, .10, 5.2, .34))): sheaf(o, at(x, y) @ rot('z', b) @ rot('x', a), 970 + k, H=.80 + .05 * k, R=.155, slump=sl)
    o.tag = 'sheaf lying'; sheaf(o, at(-20.21, 62.89) @ T(0, 0, .115) @ rot('z', -1.22) @ rot('x', np.pi / 2 - .04), 975, H=.76, R=.135, slump=.10)
    return [o]


def laundry(o):
    """A day's washing on a straw line: trousers, an indigo skirt, and at the free end a short jacket."""
    a, b = xform(ANNEX, (2.12, 1.32, 1.66)), np.array([-13.75, -60.65, -1.42]); z = G(b[0], -b[1]); post(o, (b[0] + .05, b[1], z - .1), (b[0], b[1], -1.36), .030, 960, OLD, .04, 8, low=z)
    post(o, b + (.0, .0, .02), b + (.06, .10, .16), .016, 961, OLD, .01, 6); post(o, b + (.0, .0, .02), b + (-.05, -.09, .17), .015, 962, OLD, .01, 6)
    line = Line(a, b, .16, -1); t = np.linspace(0, line.L, 26); o.add(WEAVE, tube(line.at(t), .007, 5, uv=.8, mode='rope'), col=.8)
    for x, f, seed in ((.92, trousers, 2), (1.55, skirt, 3), (2.47, jacket, 4)): pegs(o, line, f(o, line, x, seed), seed)


def yard():
    o = Obj('yard'); r = RNG(61); L = lambda a, b: (lambda p: (p[0], -p[1]))(xform(HOUSE, (a, -b, 0))); A = lambda a, b: (lambda p: (p[0], -p[1]))(xform(ANNEX, (a, -b, 0)))
    for i, (a, b) in enumerate(((-.62, 3.05), (-.35, 3.62), (.10, 4.25), (.42, 4.9))): x, y = L(a, b); rocks(o, I4, [(x, -y, G(x, y) - .015, r.uniform(.42, .56), r.uniform(.32, .42), .10, r.uniform(0, 3))], seed=700 + i, moss=.08, sub=6, tint=(.88, .86, .83))
    foot = [L(r.uniform(-3.2, 2.3), 2.32 + abs(r.normal(0, .10))) for _ in range(46)] + [A(r.uniform(-1.1, 2.3), .98 + abs(r.normal(0, .10))) for _ in range(22)]; rocks(o, I4, [(x, -y, G(x, y) + .004, *(r.uniform(.035, .10, 2)), r.uniform(.02, .05), r.uniform(0, 3)) for x, y in foot], seed=720, moss=.2, sub=2)
    # drifts bank up against whatever stops the wind: (x0, y0, x1, y1, reach, height) lines in sim space
    hx0, hx1, hf = -3.36, 2.22, 2.26; F_ = lambda M, x, y: (lambda p: (p[0], -p[1]))(xform(M, (x, y, 0))); seg = [(*L(hx0, hf), *L(-1.25, hf), .20, .055), (*L(-.05, hf), *L(hx1, hf), .20, .055), (*L(hx0, hf), *L(hx0, -2.), .22, .06), (*L(hx1, hf), *L(hx1, -1.), .18, .05), (*A(-1.05, .95), *A(-.30, .95), .15, .035), (*A(1.0, .95), *A(2.2, .95), .15, .035)]
    for (x, y, rr, L_, hh) in ((-24.95, 59.09, -.54, 2.18, .055), (-22.75, 63.01, -.84, 2.1, .04), (-19.89, 63.34, .35, 2.5, .055)):
        c, s_ = np.cos(rr), np.sin(rr)
        for sd in (-1, 1): ox, oy = s_ * .24 * sd, c * .24 * sd; seg.append((x - c * L_ / 2 + ox, y + s_ * L_ / 2 + oy, x + c * L_ / 2 + ox, y - s_ * L_ / 2 + oy, .16, hh))
    J = frame(-15.75, 60.05, 0, -.62); seg += [(*F_(J, -1.1, -.68), *F_(J, 1.1, -.68), .16, .045)]; spot = [(-24.95, 57.35, .26, .05), (-17.95, 60.62, .10, .03), (-19.05, 62.42, .30, .03)] + [(*F_(SEAT, x, y), .11, .03) for x, y in ((-1.08, .56), (.64, .56), (-.22, .56))] + [(*F_(PYB, x, y), .10, .03) for x, y in ((-.55, -.28), (.55, -.28))]
    Sg = np.array(seg); Sp = np.array(spot)
    def ground(x, y):
        z = G(x, y); z = -3.13 if z is None else z; a, b = Sg[:, :2], Sg[:, 2:4]; t = np.clip((((x, y) - a) * (b - a)).sum(1) / ((b - a) ** 2).sum(1), 0, 1); d = np.hypot(*((x, y) - a - t[:, None] * (b - a)).T); q = (Sg[:, 5] * np.exp(-(d / Sg[:, 4]) ** 2)).max(); d = np.maximum(np.hypot(Sp[:, 0] - x, Sp[:, 1] - y) - Sp[:, 2], 0); return z + max(q, (Sp[:, 3] * np.exp(-(d / .12) ** 2)).max()) - .010
    big, thin = [], []
    for k, q in enumerate(seg):
        ln = np.hypot(q[2] - q[0], q[3] - q[1]); dirn = np.array([q[2] - q[0], q[3] - q[1]]) / ln; t = 0.
        while t < ln: u = noise(np.array([[t * .9 + k * 7, k, 0.]]), 1, 5)[0]; sz = float(np.clip(.44 + .42 * u + r.normal(0, .08), .18, .82)); w = np.array(q[:2]) + dirn * t + np.array([-dirn[1], dirn[0]]) * r.normal(0, .07); (big if u > -.45 else thin).append((*w, sz, r.uniform(.006, .022) * sz / .5)); t += sz * r.uniform(.42, .75) + (.35 * r.random() if u < -.1 else 0)
    for x, y, rr, hh in spot: big += [(x + rr * np.cos(a), y + rr * np.sin(a), r.uniform(.20, .38), .012) for a in r.uniform(0, 6.28, 3)]
    litter(o, big[::2], ('litter0', 'litter1'), 62, ground); litter(o, big[1::2], ('litter2', 'litter3', 'litter3', 'litter0'), 63, ground); litter(o, thin, ('litter2', 'litter3'), 66, ground)
    S = [(x + r.normal(0, .16 + .3 * s_), y + r.normal(0, .16 + .3 * s_)) for x, y, s_, _ in big + big + thin for _ in range(2)] + [(-20.9 + r.normal(0, 1.8), 61.2 + r.normal(0, 1.6)) for _ in range(46)]; leaves(o, ground, S, 64)
    for (cx, cy, m, s) in ((-25.0, 59.3, 9, .7), (-19.9, 63.5, 9, .8), (-15.8, 60.9, 10, .9), (-25.6, 56.6, 6, .5), (-23.0, 62.75, 7, .9)):
        P = np.array([(cx + r.normal(0, s), cy + r.normal(0, .3)) for _ in range(m)]); P3 = np.array([(x, -y, G(x, y) - .01) for x, y in P]); hh = r.uniform(.14, .34, m); a = r.uniform(0, 3.1, m)
        for k in range(2): t = np.stack([np.cos(a + k * 1.57), np.sin(a + k * 1.57), 0 * a], 1); cards(o, P3 + np.array([0, 0, 1.]) * hh[:, None], np.tile([0, 0, -1.], (m, 1)), t, np.tile([0, -.3, 1.], (m, 1)), hh * .62, hh, 66 + k, kind='grass', sway=0., seg=2)
    return [o]


def fence():
    """싸리울: brushwood bundles lashed to rails."""
    o = Obj('fence', {SMOKED: WOOD}); r = RNG(91)
    for (x0, y0, x1, y1, h, s) in ((-26.6, 57.2, -25.72, 58.39, 1.20, 1), (-13.9, 59.4, -14.75, 58.15, 1.15, 2), (-14.75, 58.15, -15.0, 57.3, 1.1, 3)):
        a, b = np.array([x0, y0]), np.array([x1, y1]); L = np.linalg.norm(b - a); n = int(L / .021)
        for k in range(n):
            q = a + (b - a) * (k + r.random()) / n; z = G(*q) or -3.; H = h * r.uniform(.72, 1.10); d = r.normal(0, .045, 2); side = (-1) ** k * .022; nn = np.array([-(b - a)[1], (b - a)[0]]) / L * side; post(o, (q[0] + nn[0], -q[1] - nn[1], z - .05), (q[0] + nn[0] + d[0], -q[1] - nn[1] + d[1], z + H), r.uniform(.006, .013), k + s * 300, np.array([.78, .64, .54]) * r.uniform(.6, 1.1), .03, 4, taper=.45)
        m = int(L / .055); hz_ = r.uniform(-.45, .22, m) * h; q = a + (b - a) * ((np.arange(m) + r.random(m)) / m)[:, None]; P = np.stack([q[:, 0], -q[:, 1], np.array([G(*w) or -3. for w in q]) + h * .52], 1)
        c = np.array([*((b - a) * (1, -1) / L), 0]); nr = np.array([-c[1], c[0], 0]); top = P + np.stack([0 * hz_, 0 * hz_, hz_], 1); up = np.stack([r.normal(0, .08, m), r.normal(0, .08, m), np.ones(m)], 1); cards(o, top, up, np.tile(c, (m, 1)), np.tile(nr * np.sign(nr @ np.array([-.6, -.7, 0])) + (0, 0, .4), (m, 1)), .26, r.uniform(.42, .60, m), 95 + s, kind='twig', sway=.04)
        for z in (.30, .68, 1.0):
            if z < h * .95:
                for sd in (-1, 1): e = nr[:2] * .030 * sd; post(o, (a[0] + e[0], -a[1] + e[1], (G(*a) or -3) + z), (b[0] + e[0], -b[1] + e[1], (G(*b) or -3) + z + .02), .013, int(z * 70) + sd + s * 9, (.7, .56, .46), .03, 6)
        for k in range(3): q = a + (b - a) * (k * .5 * .96 + .02); z = G(*q) or -3; post(o, (q[0], -q[1], z - .1), (q[0] + r.normal(0, .02), -q[1], z + h * 1.08), .032, 97 + k + s, OLD, .03, 8, low=z)
    return [o]


BUILDERS = dict(house=house, annex=annex, seat=seat, soban=soban, platform_b=platform_b, jars=jars, walls=walls, wood=wood_stack, clutter=clutter, yard=yard, fence=fence)
if __name__ == '__main__':
    t0 = time.time(); objs = []
    for k, f in BUILDERS.items():
        if not ARG.only or k in ARG.only.split(','): objs += f(); print(k, round(time.time() - t0, 1), end=' ', flush=True)
    mt = {}; [mt.__setitem__((o.name, p['mat'][3:]), mt.get((o.name, p['mat'][3:]), 0) + len(p['T'])) for o in objs for p in o.parts]; print('\n', [(*k, v) for k, v in sorted(mt.items(), key=lambda q: -q[1])[:26]]); print({o.name: o.tris() for o in objs}, 'total', sum(o.tris() for o in objs), flush=True)
    bad = check_solids(objs); print('open edges in solids:', bad or 'none', flush=True); print('clashes:', check.clashes(objs) or 'none', flush=True)
    v, f = rb.terrain()['cteGround']; m = (np.abs(v[:, 0] + 20) < 12) & (np.abs(v[:, 1] + 59) < 12); land = (v, f[m[f].any(1)])
    if not ARG.no_cull: print('hidden faces dropped:', cull_hidden(objs, land)); print({o.name: o.tris() for o in objs}, 'total', sum(o.tris() for o in objs), flush=True)
    if not ARG.no_ao: bake_ao(objs, land, rays=ARG.rays); print('ao', round(time.time() - t0, 1), flush=True)
    import bpy
    rb.reset(); far = [] if ARG.no_lod else lod.lod1([o for o in objs if o.name in ('house', 'annex', 'walls', 'jars')]); print('lod1', {o.name: o.tris() for o in far}, 'all levels', sum(o.tris() for o in objs + far), flush=True); obs = [o.build() for o in objs] + [o.build(1) for o in far]
    for k, p in SOCK.items(): e = bpy.data.objects.new(k, None); e.location = tuple(p); bpy.context.scene.collection.objects.link(e); obs.append(e); print(k, 'three', round(p[0], 3), round(p[2], 3), round(-p[1], 3))
    bpy.context.view_layer.update(); rb.export_glb(ARG.out or rb.ASSETS + '/tavern/tavern_set.glb', obs, quality=ARG.quality); float_colors(ARG.out or rb.ASSETS + '/tavern/tavern_set.glb'); print('total', round(time.time() - t0, 1))

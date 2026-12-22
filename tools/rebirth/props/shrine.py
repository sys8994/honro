"""Roadside spirit house (당집): one bay, plastered walls, plank doors, gabled tile roof. Front is -Z."""
from kit import *
from stonework import drop, paper_strip
from spirits import tail

GX, EZ = 1.30, 1.10                       # half length of the roof, eaves


def roof(x, s):
    """Tile bed: s = 0 at the ridge, 1 at the eaves -> (y, z). Hollow slope, sagging ridge, lifted verge."""
    return 2.492 + .700 * max(0., 1 - s) ** 1.55 - .16 * max(0., s - 1) + .030 * abs(x / GX) ** 3 - .016 * math.cos(x * 1.1) + .010 * math.sin(x * 4.1 + s * 3), .02 + s * EZ


def tile_uv(rng, w, h):
    """Random window of w x h metres on the tile cell (640 px/m)."""
    u0, v0, u1, v1 = cell('giwa', 4); W, H = .80, .40; a, b = rng.uniform(0, max(0, 1 - w / W)), rng.uniform(0, max(0, 1 - h / H)); return lambda p, q: (u0 + (u1 - u0) * min(1, a + p * w / W), v0 + (v1 - v0) * min(1, b + q * h / H))


def g_tiles(lod, rng):
    f = not lod; g = Geo(); cols = 14; X = np.linspace(-GX + .045, GX - .045, cols); nc = 7 if f else 5; ns = 4 if f else 3; eps = 1e-3
    lost = {(1, 4, 6), (-1, 9, 5)} if f else set(); slip = {(-1, 4, 6): .05, (1, 10, 4): .035, (-1, 11, 3): .03} if f else {}
    for sg in (-1, 1):
        def bed(x, s, up=0.):
            y, z = roof(x, s); y2, z2 = roof(x, s + eps); t = unit(A(0, y2 - y, z2 - z)); n = A(0, t[2], -t[1]); p = A(0, y, z) + n * up; return A(x, p[1], sg * p[2])
        for i in range(cols - 1):       # hollow under-tiles
            x0, x1 = X[i], X[i + 1]; V, F, U, T = [], [], [], []
            for k in range(nc):
                s0, s1 = k / nc, (k + 1) / nc + (.012 if k == nc - 1 else 0); uv = tile_uv(rng, .20, .20); tt = rng.uniform(.72, 1.); d = rng.normal(0, .0025, 2); q = len(V); xs = (x0, (x0 + x1) / 2, x1) if f else (x0, x1); dip = (0, -.030, 0) if f else (-.012, -.012); m = len(xs)
                V += [bed(x, s0, dip[j]) for j, x in enumerate(xs)] + [bed(x, s1, dip[j] + .016 + d[j % 2]) for j, x in enumerate(xs)] + [bed(x, s1, dip[j] - .006) for j, x in enumerate(xs)]
                for r in range(2 if f else 1):
                    for j in range(m - 1): F.append((q + r * m + j, q + r * m + j + 1, q + (r + 1) * m + j + 1, q + (r + 1) * m + j)); U.append([uv(j / 2, r), uv((j + 1) / 2, r), uv((j + 1) / 2, r + (1 - r) if r == 0 else 1.1), uv(j / 2, r + (1 - r) if r == 0 else 1.1)]); T.append(tt * (1 if r == 0 else .7))
            t = np.repeat(np.array([T[(v // (3 * m)) * (m - 1) * (2 if f else 1)] for v in range(len(V))])[:, None], 3, 1); h = Geo().add(np.array(V), F, U, 'RB_ceramic_giwa', t); n0 = np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])
            if n0[1] < 0: h.f = [a[::-1] for a in h.f]; h.uv = [a[::-1] for a in h.uv]
            g.merge(h)
        for i, xc in enumerate(X):      # round cover tiles
            for k in range(nc):
                if (sg, i, k) in lost: continue
                sl = slip.get((sg, i, k), 0.); s0, s1 = k / nc - .008 + sl, (k + 1) / nc + sl + (.018 if k == nc - 1 else .004); uv = tile_uv(rng, .17, .19); ns = (4 if sg < 0 else 3) if f else 3; a = np.linspace(-.06, np.pi + .06, ns + 1); dx = rng.normal(0, .0025) + (sl * .12); V, F, U = [], [], []; tt = rng.uniform(.74, 1.02); r0, r1 = .046, .0525
                for s, r in ((s0, r0), (s1, r1)):
                    V += [bed(xc + dx + math.cos(b) * r, s, math.sin(b) * r * .92 + (.004 if s == s1 else 0)) for b in a]
                m = ns + 1
                for j in range(ns): F.append((j, j + 1, m + j + 1, m + j)); U.append([uv(j / ns, 0), uv((j + 1) / ns, 0), uv((j + 1) / ns, 1), uv(j / ns, 1)])
                h = Geo().add(np.array(V), F, U, 'RB_ceramic_giwa', tt); n0 = np.cross(V[F[1 if f else 0][1]] - V[F[1 if f else 0][0]], V[F[1 if f else 0][2]] - V[F[1 if f else 0][0]])
                if n0[1] < 0: h.f = [q[::-1] for q in h.f]; h.uv = [q[::-1] for q in h.uv]
                g.merge(h)
                if k == nc - 1:         # lotus end disc
                    u0, v0, u1, v1 = cell('tail', 2); um = u0 + (u1 - u0) * 256 / 384; m = (10 if sg < 0 else 7) if f else 5; c = bed(xc + dx, s1, .022); b = np.arange(m) / m * 2 * np.pi + rng.uniform(0, 6); R = .054; V = [c + A(math.cos(q) * R, math.sin(q) * R, -sg * math.sin(q) * R * .12) for q in b]; V = [v + A(0, 0, sg * .004) for v in V]; fc = tuple(range(m))[::sg]; g.add(np.array(V), [fc], [[((u0 + um) / 2 + (um - u0) * .49 * math.cos(b[q]), (v0 + v1) / 2 + (v1 - v0) * .49 * math.sin(b[q])) for q in fc]], 'RB_ceramic_giwa', tt)
        for i in range(cols - 1):       # drip tiles
            if not f: continue
            u0, v0, u1, v1 = cell('tail', 2); um = u0 + (u1 - u0) * 262 / 384; x0, x1 = X[i] + .035, X[i + 1] - .035; xs = np.linspace(x0, x1, 4); V = [bed(x, 1.012, -.024 - .014 * math.sin(np.pi * j / 3) + .012) for j, x in enumerate(xs)] + [bed(x, 1.012, -.024 - .034 * math.sin(np.pi * (j * .5 + .75) / 3)) + A(0, -.010 - .016 * math.sin(np.pi * (j + .001) / 3), sg * .006) for j, x in enumerate(xs)]; F, U = [], []
            for j in range(3): q = (j, 4 + j, 5 + j, j + 1)[::sg]; F.append(q); U.append([(um + (u1 - um) * (k % 4) / 3, v1 if k < 4 else v0 + (v1 - v0) * .35) for k in q])
            g.add(np.array(V), F, U, 'RB_ceramic_giwa', rng.uniform(.8, 1))
    for sg in (-1, 1):                  # dark clay bed under the tiles closes every joint
        n, m = (8, 6) if f else (6, 5); V = np.array([(x, roof(x, t)[0] - (.040 if f else .070), sg * roof(x, t)[1]) for t in np.linspace(0, .985, m + 1) for x in np.linspace(-GX + .01, GX - .01, n + 1)]); F = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i)[::sg] for j in range(m) for i in range(n)]; F = F if np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])[1] > 0 else [q[::-1] for q in F]; u0, v0, u1, v1 = cell('dark', 8); g.add(V, F, [[(u0 + (u1 - u0) * (V[k][0] / GX * .5 + .5), v0 + (v1 - v0) * abs(V[k][2]) / 1.2) for k in q] for q in F], 'RB_ceramic_giwa', .8)
    # ridge: three bedded courses and a row of cover tiles, sagging, ends turned up
    seg = 9 if f else 6; xs = np.linspace(-1.385, 1.385, seg + 1); ry = lambda x: roof(x, 0)[0] + .022 * abs(x / 1.385) ** 4
    for k, (w, y, h) in enumerate(((.105, -.045, .055), (.088, .010, .040), (.094, .050, .034), (.080, .084, .030)) if f else ((.095, -.045, .16),)):
        for i in range(seg):
            a, b = xs[i], xs[i + 1]; d = rng.normal(0, .003, 3); uv = tile_uv(rng, .24, .12); V = [(x, ry(x) + y + d[0] + e * h, z * (w + d[1])) for x in (a, b) for z, e in ((-1, 0), (-1, 1), (1, 1), (1, 0))]; F = [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3)]; g.merge(orient(Geo().add(np.array(V), F, [[uv(p // 4, q / 3) for p, q in ((c, c % 4) for c in t)] for t in F], 'RB_ceramic_giwa', rng.uniform(.74, 1.))))
    core = np.linspace(-1.375, 1.375, 9 if f else 7); V = np.array([(x, ry(x) + y, z) for x in core for y, z in ((-.06, -.070), (.118, -.056), (.118, .056), (-.06, .070))]); u0, v0, u1, v1 = cell('dark', 8); F = [(i * 4 + j, i * 4 + j + 1, i * 4 + 5 + j, i * 4 + 4 + j) for i in range(len(core) - 1) for j in range(3)]; g.merge(orient(Geo().add(V, F, [[(u0 + (u1 - u0) * (V[k][0] / 2.8 + .5), v0 + (v1 - v0) * (k % 4) / 3) for k in q] for q in F], 'RB_ceramic_giwa', .8)))
    for i in range(seg):
        a, b = xs[i], xs[i + 1] + .006; uv = tile_uv(rng, .24, .18); an = np.linspace(0, np.pi, 5 if f else 4); m = len(an); d = rng.normal(0, .002); V = [(x, ry(x) + .112 + math.sin(q) * r * .85 + d, math.cos(q) * r) for x, r in ((a, .058), (b, .064)) for q in an]; F = [(j, m + j, m + j + 1, j + 1) for j in range(m - 1)]; h = Geo().add(np.array(V), F, [[uv(c // m, (c % m) / (m - 1)) for c in t] for t in F], 'RB_ceramic_giwa', rng.uniform(.78, 1.)); v = h.v[0]; h = h if np.cross(v[F[1][1]] - v[F[1][0]], v[F[1][2]] - v[F[1][0]])[1] > 0 else Geo().add(v, [q[::-1] for q in F], [q[::-1] for q in h.uv], 'RB_ceramic_giwa', h.c[0]); g.merge(h)
    u0, v0, u1, v1 = cell('tail', 2); um = u0 + (u1 - u0) * 256 / 384
    for sg in (-1, 1):                  # end plates (망와)
        m = 10 if f else 6; b = np.arange(m) / m * 2 * np.pi + .3; x = sg * 1.400; c = A(x, ry(1.385) + .058, 0); R = A(0, .118, .108); P = np.array([c + A(sg * .020 * math.sin(q), math.sin(q) * R[1], math.cos(q) * R[2]) for q in b]); V = np.vstack([P, P - (sg * .026, 0, 0)]); F, U = [], []; fc = tuple(range(m)); n = np.cross(P[1] - P[0], P[2] - P[0])[0] * sg; fc = fc if n > 0 else fc[::-1]; F.append(fc); U.append([((u0 + um) / 2 + (um - u0) * .49 * math.cos(b[q]), (v0 + v1) / 2 + (v1 - v0) * .49 * math.sin(b[q])) for q in fc]); uv = tile_uv(rng, .3, .05)
        for j in range(m): F.append((j, (j + 1) % m, m + (j + 1) % m, m + j)); U.append([uv(0, 0), uv(.2, 0), uv(.2, 1), uv(0, 1)])
        g.merge(outward(Geo().add(V, F, U, 'RB_ceramic_giwa', .95)))
    return g


def beam(L, w, h, rng, n=6, rough=1.):
    """Squared beam with the faded pattern on all four long faces."""
    u0, v0, u1, v1 = cell('beam', 3); k = plank(L, h, w, rng, n=n, bevel=.010, rough=rough, column=0); V = k.verts(); q = Geo()
    lo, hi = V.min(0), V.max(0)
    F2, U2 = [], []
    for f, uv in zip(k.f, k.uv):
        P = V[list(f)]; n = np.abs(unit(np.cross(P[1] - P[0], P[2] - P[0])))
        if n[0] > .7: F2.append(f); U2.append(uv); continue
        c = 2 if n[1] > n[2] else 1; F2.append(f); U2.append([(u0 + (u1 - u0) * (p[0] - lo[0]) / (hi[0] - lo[0]), v0 + (v1 - v0) * (p[c] - lo[c]) / (hi[c] - lo[c])) for p in P])
    ends = [i for i, f in enumerate(F2) if np.abs(unit(np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])))[0] > .7]; side = [i for i in range(len(F2)) if i not in set(ends)]
    q.add(V, [F2[i] for i in side], [U2[i] for i in side], 'RB_wood_relic', 1.)
    if ends: q.add(V, [F2[i] for i in ends], [U2[i] for i in ends], 'RB_wood_old', .8)
    return q


def panel(P00, P10, P11, P01, n, m, rect, mat, rng, bump=.004, tint=1.):
    """Wall sheet between four corners, softly uneven; uv = rect."""
    P00, P10, P11, P01 = (np.asarray(p, float) for p in (P00, P10, P11, P01)); N = unit(np.cross(P10 - P00, P01 - P00)); o = rng.uniform(0, 50, 3); V, F, U = [], [], []; a, b, c, d = rect; uv = lambda i, j: (a + (c - a) * i / n, b + (d - b) * j / m)
    for j in range(m + 1):
        for i in range(n + 1): s, t = i / n, j / m; p = (P00 * (1 - s) + P10 * s) * (1 - t) + (P01 * (1 - s) + P11 * s) * t; V.append(p + N * bump * float(fbm((p * 3 + o)[None], 1)[0]) * 2)
    for j in range(m):
        for i in range(n): F.append((j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i)); U.append([uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)])
    V = np.array(V); q = np.clip(.5 + .75 * fbm(V * 1.9 + o, 41, 2), 0, 1); w = np.clip(.5 + .8 * fbm(V * (5, 1.1, 5) + o, 43, 2), 0, 1); t = tint * (1 - .30 * q ** 2 - .16 * w); t = t[:, None] * (1 - np.array([0, .035, .085]) * q[:, None]) if mat == 'RB_plaster_wall' else tint
    return Geo().add(V, F, U, mat, t)


PX, YM = 620, 1.35                        # texel density of the plaster, height of the middle rails


def field(p0, p1, y0, y1, px, top, flip, n, m, rng):
    """One plaster field from p0 to p1 (x, z), outside facing the viewer who sees p0 on the left. Upper fields take the
    stained head of the wall cell, lower ones its broken foot; px = first column."""
    a, b, c, d = cell('wall', 6); p0, p1 = A(p0[0], 0, p0[1]), A(p1[0], 0, p1[1]); s0 = px / 1024; u0, u1 = a + (c - a) * s0, a + (c - a) * (s0 + np.linalg.norm(p1 - p0) * PX / 1024); h = (d - b) * (y1 - y0) * PX / 640; u0, u1 = (u1, u0) if flip else (u0, u1); v0, v1 = (d - h, d) if top else (b, b + h); assert max(u0, u1) <= c + 1e-6 and h <= d - b + 1e-6
    return panel(p0 + (0, y0, 0), p1 + (0, y0, 0), p1 + (0, y1, 0), p0 + (0, y1, 0), n, m, (u0, v0, u1, v1), 'RB_plaster_wall', rng, .010)


def vent(at, f, rng):
    """Barred air hole (살창) in the +X wall."""
    g = Geo(); W, H = .42, .30; u0, v0, u1, v1 = cell('dark', 8); x = at[0] + .016; g.add(np.array([(x, at[1] + a * H / 2, at[2] - b * W / 2) for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1))]), [(0, 1, 2, 3)], [[(u0, v0), (u1, v0), (u1, v1), (u0, v1)]], 'RB_wood_relic', .7); ALZ = basis((0, 0, 1), (0, 1, 0)); UPz = basis((0, 1, 0), (1, 0, 0)); k = dict(rng=rng, n=2 if f else 1, low=not f, mat='RB_wood_painted')
    for sg in (-1, 1): g.merge(plank(W + .13, .058, .050, column=0, **k), ALZ, at + (.024, sg * (H / 2 + .012), rng.normal(0, .004))); g.merge(plank(H, .050, .050, column=1, **k), UPz, at + (.022, 0, sg * (W / 2)))
    k['low'] = True; k['n'] = 1
    for i in range(6 if f else 4): n = 6 if f else 4; g.merge(plank(H, .018, .018, column=i % 2, **k), rot((0, 1, 0), 45) @ UPz, at + (.030, 0, ((i + .5) / n - .5) * (W - .05) + rng.normal(0, .003)))
    return g


def broom(foot, lean, rng):
    """Twig broom (싸리비) stood on its brush against the wall; lean = direction of the handle."""
    g = Geo(); d = unit(lean); s = unit(np.cross(d, (0, 0, 1))); o = np.cross(s, d); c = foot + d * .47; g.merge(pole(np.array([c - d * .05, c + d * .30, c + d * .63]) + s * np.array([0, .006, 0])[:, None], [.017, .014, .012], 6, rng, column=1, rough=.05, mat='RB_wood_painted', capfan=(0, .004)))
    n = 60; a = rng.uniform(-1, 1, n); b = rng.normal(0, .5, n); P = c + s * (a * .026)[:, None] + o * (b * .018)[:, None]; T = foot + s * (a * .17 + rng.normal(0, .008, n))[:, None] + o * (b * .030)[:, None] + d * rng.uniform(0, .07, n)[:, None]
    for p, q in zip(P, T): L = np.linalg.norm(q - p); g.merge(straws(p, (q - p) / L, L / .9, rng, w=.0095, bend=.05, mat='RB_bark_pine', tint=rng.uniform(.62, .95), segs=2))
    for y, r in ((.0, .031), (-.045, .037), (-.10, .046)): t = np.linspace(0, 2 * np.pi, 10); g.merge(rope(c + d * y + s * (np.cos(t) * r * (1.15 - y * 4))[:, None] + o * (np.sin(t) * r)[:, None] + d * (.004 * np.sin(t))[:, None], .0065, 4, rng, ends=False))
    return g


ROW = {-.70: (.47, .55, .42, .57), .70: (.52, .44, .58, .47)}          # stones of the plinth, front and back; shared by both detail levels


def g_shrine(lod):
    rng = np.random.default_rng(127); g = Geo(); f = not lod; X_, Y_, Z_ = np.eye(3); lo = not f; Zf, Zb = -.68, .68; AX = np.eye(3); UPx = basis((0, 1, 0), (0, 0, 1)); ALZ = basis((0, 0, 1), (0, 1, 0))
    # plinth: rough-squared stones, two steps
    if f:
        for z in (-.70, .70):
            x = -1.0
            for i, w in enumerate(ROW[z]): g.merge(block((w - .008, (.232, .218, .235, .222)[i], .41), rng, n=(2 if z < 0 else 1, 1, 1), rough=.018, bevel=.024, chips=2, moss=((1, 1), *(((2, 1 if z > 0 else -1),) if i % 2 == (z > 0) else ()))), rot((0, 1, 0), rng.normal(0, 1.2)), (x + w / 2, .088, z + rng.uniform(-.015, .015)), 1., (.98, .82, .90, .86)[i]); x += w
        for sg in (-1, 1):
            for z, w in ((-.27, .45), (.23, .52)): g.merge(block((.40, .22, w), rng, n=(1, 1, 2), rough=.018, bevel=.024, chips=2, moss=((1, 1), *(((0, sg),) if z > 0 else ()))), None, (sg * .805, .088, z), 1., rng.uniform(.8, 1.))
        g.merge(block((1.10, .135, .33), rng, n=(3, 1, 1), rough=.018, bevel=.028, chips=3), rot((0, 1, 0), 1.4), (-.015, .052, -1.025)); g.merge(block((.98, .105, .30), rng, n=(3, 1, 1), rough=.016, bevel=.026, chips=2), rot((0, 1, 0), -1), (.02, .160, -.865))
    else:                    # far version: the same stones as bevelled boxes
        def box(w, h, d, at, moss=(), R=None, tint=1.): g.merge(frustum([(-h / 2, w / 2, d / 2), (h / 2 - .022, w / 2, d / 2), (h / 2, w / 2 - .020, d / 2 - .020)], 1, rng, lambda s, r: r > 0 or s in moss, c=.018, rough=.008, bottom=False), R, at, 1., tint)
        for z in (-.70, .70):
            x = -1.0
            for i, w in enumerate(ROW[z]): box(w - .008, (.232, .218, .235, .222)[i], .41, (x + w / 2, .088, z), ((0 if z > 0 else 2),) if i % 2 == (z > 0) else (), None, (.98, .82, .90, .86)[i]); x += w
        for sg in (-1, 1): box(.40, .22, .98, (sg * .805, .088, 0), (1 if sg > 0 else 3,), None, .9)
        box(1.10, .135, .33, (-.015, .052, -1.025), (), rot((0, 1, 0), 1.4)); box(.98, .105, .30, (.02, .160, -.865), (), rot((0, 1, 0), -1))
        for x, z, r, h, m in ((.08, -.905, .070, .110, 'wax'), (-.075, -.93, .048, .040, 'bowl'), (.215, -.935, .040, .036, 'bowl'), (-.23, -.915, .024, .11, 'wax'), (.325, -.90, .017, .085, 'wax')): u0, v0, u1, v1 = cell(m, 8); g.merge(tube(np.array([(x, .213, z), (x, .213 + h, z)]), [r * .7, r], 4, lambda i, j, s_: (u0 + (u1 - u0) * j / 4, v0 + (v1 - v0) * i), 'RB_wood_relic', lambda k: (lambda p, q: ((u0 + u1) / 2 + p * .008, (v0 + v1) / 2 + q * .008)), tint=.9))
    # frame
    for i, (x, z) in enumerate(((-.79, Zf), (.79, Zf), (-.79, Zb), (.79, Zb))):
        if f: g.merge(frustum([(.180, .168, .160), (.222, .172, .163), (.246, .160, .150), (.262, .122, .118)], 2, rng, lambda s, r: r > 0 and s % 2 == i % 2, c=.045, rough=.014, bottom=False, tint=.92), rot((0, 1, 0), (7, -11, 4, 15)[i]), (x, 0, z))
        y = np.array([.250, .7, 1.2, 1.8, 2.24]) if f else np.array([.22, 2.24]); g.merge(pole(np.stack([x + .008 * np.sin(y * 3 + i), y, np.full(len(y), z)], 1), np.linspace(.092, .082, len(y)), 10 if f else 5, rng, column=i % 2, rough=.05 if f else 0, mat='RB_wood_painted', scale=.8))
    n = 4 if f else 1
    for z in (Zf, Zb):
        g.merge(plank(1.44, .115, .10, rng, n=n, column=1, low=lo, mat='RB_wood_dark'), None, (0, .315, z)); g.merge(beam(1.86, .13, .175, rng, n), rot((0, 0, 1), rng.normal(0, .4)), (0, 2.188, z))
    for sg in (-1, 1):
        g.merge(plank(1.22, .115, .10, rng, n=n, column=1, low=lo, mat='RB_wood_dark'), ALZ, (sg * .79, .315, 0)); g.merge(plank(1.22, .09, .08, rng, n=n, column=0, low=lo, mat='RB_wood_painted'), ALZ, (sg * .79, YM, 0)); g.merge(plank(1.62, .12, .15, rng, n=n, column=0, low=lo, mat='RB_wood_painted'), ALZ, (sg * .79, 2.20, 0))
    # plaster in fields between the rails: sides, back, narrow cheeks beside the doors
    q = 4 if f else 1; hi, lw = (YM + .02, 2.165), (.345, YM - .02); g.merge(plank(1.44, .09, .08, rng, n=n, column=1, low=lo, mat='RB_wood_painted'), None, (0, YM, Zb))
    for sg, p, fl in ((-1, (255, 240), (0, 1)), (1, (236, 255), (1, 0))):
        x = sg * .775; e = (x, sg * .62), (x, -sg * .62); g.merge(field(*e, *lw, p[1], 0, fl[1], q, q, rng)); g.merge(field(*e, *hi, p[0], 1, fl[0], q, q, rng))
    e = (.72, .665), (-.72, .665); e = e[::-1]; g.merge(field(*e, *lw, 131, 0, 0, q + 1, q, rng)); g.merge(field(*e, *hi, 0, 1, 1, q + 1, q, rng))
    for x0, x1, s0, s1 in ((.72, .45, 330, 640), (-.45, -.72, 500, 262)):
        e = (x0, -.665), (x1, -.665); g.merge(field(*e, *lw, s1, 0, 0, 1, q, rng)); g.merge(field(*e, *hi, s0, 1, 0, 1, q, rng)); g.merge(plank(abs(x1 - x0), .08, .07, rng, n=1, column=0, low=True, mat='RB_wood_painted'), None, ((x0 + x1) / 2, YM, -.682))
    u0, v0, u1, v1 = cell('dark', 8)       # darkness behind the doors
    g.add(np.array([(.47, .33, -.668), (-.47, .33, -.668), (-.47, 2.13, -.668), (.47, 2.13, -.668)]), [(0, 1, 2, 3)], [[(u0, v0), (u1, v0), (u1, v1), (u0, v1)]], 'RB_wood_relic', .7); g.merge(vent(A(.778, 1.79, -.02), f, rng))
    # doors: frame, two leaves of boards on ledges, iron rings, talisman, one leaf hangs a little low
    for sg in (-1, 1): g.merge(plank(1.72, .075, .10, rng, n=n, column=0, low=lo, mat='RB_wood_painted'), UPx, (sg * .455, 1.225, -.700))
    g.merge(plank(1.00, .12, .11, rng, n=n, column=1, low=lo, mat='RB_wood_painted'), None, (0, 2.066, -.700)); g.merge(plank(.99, .06, .13, rng, n=n, column=1, low=lo, mat='RB_wood_dark'), None, (0, .385, -.700))
    for sg in (-1, 1):
        D = Geo(); xs = (-.140, .000, .135) if f else (0.,); w = (.140, .139, .128) if f else (.41,)
        for i, x in enumerate(xs): D.merge(plank(1.60 + rng.uniform(-.004, .004), w[i] - .003, .026, rng, n=2 if f else 1, column=(i + (sg > 0)) % 2, low=lo, warp=.003, mat='RB_wood_painted', bevel=.005), UPx, (x, 0, rng.uniform(-.0015, .0015)), 1., rng.uniform(.78, 1.) * 1.15)
        if f:
            for y in (-.58, .02, .60): D.merge(plank(.395, .062, .024, rng, n=2, column=1, mat='RB_wood_painted', bevel=.005), basis((1, 0, 0), (0, 0, -1)), (0, y, -.024), 1., .95)
            iu, iv, iu1, iv1 = cell('iron', 4); hx = sg * -.150; fe = lambda i, j, s: (iu + (iu1 - iu) * min(1, s / .3), iv + (iv1 - iv) * j / 6); t = np.linspace(0, 2 * np.pi, 10); D.merge(tube(np.stack([hx + .036 * np.sin(t), -.085 + .036 * np.cos(t), -.036 - .006 * np.cos(t)], 1), .0045, 4, fe, 'RB_metal_brass')); D.merge(tube(np.array([(hx, -.048, -.012), (hx, -.048, -.034), (hx, -.048, -.040)]), [.024, .020, .006], 7, fe, 'RB_metal_brass', lambda k: (lambda x, y: (iu + .02 + x * .01, iv + .02 + y * .01))))
            for y in (-.58, .60):
                for x in (-.13, 0, .13): D.merge(tube(np.array([(x, y, -.034), (x, y, -.041)]), [.009, .004], 4, fe, 'RB_metal_brass', lambda k: (lambda x, y: (iu + .03 + x * .008, iv + .03 + y * .008))))
        g.merge(D, rot((0, 0, 1), -.7 if sg > 0 else .1) @ rot((0, 1, 0), 1.2 if sg > 0 else 0), (sg * .208, 1.212 - (.006 if sg > 0 else 0), -.706))
    tn = (2, 4) if f else (1, 1); r = cell('talisman', 1); g.merge(panel((.255, 1.30, -.752), (.135, 1.296, -.752), (.138, 1.53, -.754), (.250, 1.535, -.752), *tn, (r[0], r[1], r[2], r[3]), 'RB_paper_rope', rng, .010)); r = cell('talisman2', 1); g.merge(panel((-.150, 1.36, -.752), (-.262, 1.352, -.752), (-.258, 1.575, -.752), (-.148, 1.58, -.752), *tn, (r[0], r[1], r[2], r[3]), 'RB_paper_rope', rng, .010, .85))
    for z, d in ((-.655, -1), (.655, 1)):          # boards between beam and rafters close the wall head
        o = rng.uniform(0, 1); P = [(-.80, 2.03, z), (.80, 2.03, z), (.80, 2.46, z), (-.80, 2.46, z)]; fc = (0, 1, 2, 3)[::d]; g.add(np.array(P), [fc], [[(.02 + (P[k][1] - 2.03) / WOOD_M * .8, o + P[k][0] / WOOD_M) for k in fc]], 'RB_wood_dark', .7)
    # purlins, rafters, soffit, eave board
    for y, z, r in ((3.085, 0, .065), (2.345, -.70, .060), (2.345, .70, .060)): g.merge(pole(np.array([(x, y, z) for x in ((-1.245, -.4, .4, 1.245) if f else (-1.245, 1.245))]), r, 9 if f else 5, rng, column=1, rough=.04 if f else 0, mat='RB_wood_painted'))
    for sg in (-1, 1):
        for x in (np.linspace(-1.17, 1.17, 11) if f else ()):
            P = [(x + rng.normal(0, .006), roof(x, s)[0] - .115, sg * roof(x, s)[1]) for s in ((.04, .35, .68, .955) if abs(x) > 1.1 else (.50, .955))]; g.merge(pole(np.array(P), np.linspace(.037, .033, len(P)), 6, rng, column=1, rough=.05, mat='RB_wood_painted', tint=.85))
        n2 = 8 if f else 2; m2 = 4 if f else 2; V = np.array([(x, roof(x, s)[0] - .060, sg * roof(x, s)[1]) for s in np.linspace(0, 1, m2 + 1) for x in np.linspace(-GX + .02, GX - .02, n2 + 1)]); F = [(j * (n2 + 1) + i, j * (n2 + 1) + i + 1, (j + 1) * (n2 + 1) + i + 1, (j + 1) * (n2 + 1) + i) for j in range(m2) for i in range(n2)]; F = F if np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])[1] < 0 else [q[::-1] for q in F]
        o = rng.uniform(0, 1); g.add(V, F, [[(.01 + (abs(V[k][2]) * .30), o + V[k][0] / WOOD_M) for k in q] for q in F], 'RB_wood_dark', .8)
        nb = 8 if f else 2; xs = np.linspace(-GX, GX, nb + 1); V = np.array([(x, roof(x, 1)[0] + dy, sg * (roof(x, 1)[1] + dz)) for x in xs for dy, dz in ((-.052, -.035), (-.052, .004), (-.012, .004), (-.012, -.035))]); F, U = [], []
        for i in range(nb):
            for j in range(4): F.append((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j)); U.append([(.05 + .04 * p, xs[i + e] / WOOD_M) for p, e in ((j, 0), (j + 1, 0), (j + 1, 1), (j, 1))])
        g.merge(orient(Geo().add(V, F, U, 'RB_wood_painted', .9)))
    # gables: board infill, curved bargeboards
    for sx in (-1, 1):
        S = np.linspace(0, 1.0, 9 if f else 4)
        for sg in (-1, 1):
            V, F, U = [], [], []
            for s in S: y, z = roof(sx * GX, s); w = .185 - .035 * s; V += [(sx * (GX - .028), y - .02 - w, sg * z), (sx * GX, y - .02 - w, sg * z), (sx * GX, y - .012, sg * z), (sx * (GX - .028), y - .012, sg * z)]
            for i in range(len(S) - 1):
                for j in range(4): F.append((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j)); u = [.38 + .0, .41, .41 + .17, .61, .62]; U.append([(u[j], S[i] * 1.15), (u[j + 1], S[i] * 1.15), (u[j + 1], S[i + 1] * 1.15), (u[j], S[i + 1] * 1.15)])
            F.append((0, 1, 2, 3)); U.append([(.4, 0), (.42, 0), (.42, .1), (.4, .1)]); e = 4 * (len(S) - 1); F.append((e, e + 1, e + 2, e + 3)); U.append([(.4, 0), (.42, 0), (.42, .1), (.4, .1)]); g.merge(outward(Geo().add(np.array(V), F, U, 'RB_wood_painted', .95)))
        zz = np.linspace(-.70, .70, 9 if f else 4)
        for i in range(len(zz) - 1):
            z0, z1 = zz[i], zz[i + 1]; ys = lambda z: roof(.8, abs(z) / EZ)[0] - .075; P = [(sx * (.80 + rng.uniform(-.003, .003)), y, z) for y, z in ((2.24, z0), (2.24, z1), (ys(z1), z1), (ys(z0), z0))]; o = rng.uniform(0, 1); c0 = rng.uniform(.02, .16) + .375 * (i % 2); fc = (0, 1, 2, 3); n0 = np.cross(np.subtract(P[1], P[0]), np.subtract(P[2], P[0]))[0] * sx; fc = fc if n0 > 0 else fc[::-1]; g.add(np.array(P), [fc], [[(c0 + (P[k][2] - z0) / WOOD_M, o + P[k][1] / WOOD_M) for k in fc]], 'RB_wood_painted', rng.uniform(.75, .95))
    g.merge(g_tiles(lod, rng))
    if not f:                              # far version: rope, papers, cloth and broom as plain strips
        xs = np.linspace(-.80, .80, 9); P = np.stack([xs, 1.985 - .075 * (1 - (xs / .8) ** 2), np.full(9, -.795)], 1); g.merge(rope(P, .015, 3, rng, ends=False)); u0, v0, u1, v1 = cell('hanji', 6)
        for x in (-.58, -.30, -.06, .20, .44, .64): y = 1.98 - .075 * (1 - (x / .8) ** 2); g.merge(strip(np.array([(x, y, -.805), (x + .01, y - .20, -.815)]), A(1, 0, 0) * np.ones((2, 1)), .046, 0, 'RB_paper_rope', rng, 1, 1., 0, 0, rect=(u0, v0, u0 + .3 * (u1 - u0), v1)))
        for c, y, col, a0 in ((-1, 1.93, ('red', 'blue', 'ochre'), 1.9), (1, 1.62, ('blue', 'hemp', 'red', 'ochre'), -.35)):
            for i, m in enumerate(col): an = a0 + .55 * i; d = A(math.cos(an), 0, -c * -1 * math.sin(an)) if c > 0 else A(math.cos(an), 0, -math.sin(an)); o = A(c * .79, y, c * .68); g.merge(strip(np.array([o + d * .095, o + d * .125 - (0, .24, 0), o + d * .12 - (0, .47, 0)]), np.cross(d, (0, 1, 0)) * np.ones((3, 1)), .05, .3, 'RB_cloth_' + m, rng, 1, 1., .05, 0))
            t = np.linspace(0, 2 * np.pi, 7); g.merge(rope(np.stack([c * .79 + .10 * np.cos(t), np.full(7, y + .02), c * .68 + .10 * np.sin(t)], 1), .022, 3, rng, ends=False))
        a, d = A(-.42, .205, .905), unit(A(.13, 1, -.155)); g.merge(pole(np.array([a + d * .42, a + d * 1.10]), .014, 4, rng, column=1, mat='RB_wood_painted')); s_ = unit(np.cross(d, (0, 0, 1))); g.merge(Geo().add(np.array([a + d * .47 - s_ * .028, a + d * .47 + s_ * .028, a + s_ * .105, a - s_ * .105]), [(0, 1, 2, 3)], [[(.2, band('straw', .2)), (.2, band('straw', .5)), (.6, band('straw', .8)), (.6, band('straw', .05))]], 'RB_thatch_rope', .38)); return g
    # taboo rope across the front with paper; five-colour cloth tied at the west post
    xs = np.linspace(-.80, .80, 15); P = np.stack([xs, 1.985 - .075 * (1 - (xs / .8) ** 2), np.full(15, -.795) + .02 * (np.abs(xs) > .74)], 1); g.merge(rope(P, .014, 4, rng, ends=False))
    for sg in (-1, 1): t = np.linspace(0, 2 * np.pi, 9); [g.merge(rope(np.stack([sg * .79 + .098 * np.cos(t), 1.975 + .024 * k + .005 * np.sin(t), Zf + .098 * np.sin(t)], 1), .0125, 4, rng, ends=False)) for k in range(2)]
    for x in (-.58, -.30, -.06, .20, .44, .64): y = 1.985 - .075 * (1 - (x / .8) ** 2); g.merge(paper_strip((x, y, -.800), rng.uniform(.17, .25), .046, rng, yaw=180 + rng.normal(0, 12)))
    for i, (m, L) in enumerate((('red', .52), ('blue', .46), ('ochre', .56), ('hemp', .42), ('blue', .38), ('red', .44))): an = 1.75 + .42 * i; d = A(math.cos(an), 0, -math.sin(an)); g.merge(tail(A(-.79, 1.93, Zf) + d * .092, d * .30, L, .052, rng, 'RB_cloth_' + m, 6, rng.uniform(.85, 1.05), 4))
    # behind: a broom, and a second rope with cloth and paper round the rear corner post
    g.merge(broom(A(-.42, .205, .905), A(.13, 1, -.155), rng)); t = np.linspace(0, 2 * np.pi, 11)
    for k in range(2): g.merge(rope(np.stack([.79 + .099 * np.cos(t), 1.62 + .025 * k + .008 * np.sin(t + k), Zb + .099 * np.sin(t)], 1), .012, 4, rng, ends=False))
    g.merge(tie(A(.86, 1.64, Zb + .078), (.7, 0, .7), .011, rng, drop=(.16, .24)))
    for an, m, L in ((-.35, 'blue', .44), (.15, 'hemp', .52), (.62, 'red', .40), (1.25, 'ochre', .50), (1.75, 'hemp', .36)): d = A(math.cos(an), 0, math.sin(an)); g.merge(tail(A(.79, 1.635, Zb) + d * .100, d * .30, L, .055, rng, 'RB_cloth_' + m, 6, rng.uniform(.85, 1.05), 4))
    # offerings on the upper step: brass bowl of rice, white cups, candles on pebbles, stones left by walkers
    def bowl(c, r, h, name, mat, fill=None):
        u0, v0, u1, v1 = cell(name, 6); pr = [(.42, 0), (.46, .10), (.78, .38), (.96, .78), (1., 1.), (.93, .985), (.80, .66)] if fill is None else [(.42, 0), (.46, .10), (.78, .38), (.96, .78), (1., 1.), (.93, .97)]; m = 20 if fill else 16; V, F, U = [], [], []
        for q, y in pr: V += [(math.cos(t) * q * r, y * h, math.sin(t) * q * r) for t in np.arange(m) / m * 2 * np.pi]
        for i in range(len(pr) - 1):
            for j in range(m): k = (j + 1) % m; F.append((i * m + j, (i + 1) * m + j, (i + 1) * m + k, i * m + k)); U.append([(u0 + (u1 - u0) * p / m, v0 + (v1 - v0) * min(1, i2 / 6)) for p, i2 in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))])
        e = (len(pr) - 1) * m; F.append(tuple(e + j for j in range(m))[::-1]); U.append([(u0 + (u1 - u0) * (.5 + .45 * math.cos(j / m * 6.283)), v0 + (v1 - v0) * (.5 + .45 * math.sin(j / m * 6.283))) for j in range(m)][::-1]); g.add(np.array(V) + c, F, U, mat, 1.)
        if fill:
            u0, v0, u1, v1 = cell(fill, 8); k = 3; m = 13; V, F = [(0, .60, 0)], []; r2 = np.random.default_rng(3)          # heaped rice, a little fallen in
            for a in range(1, k + 1): q = a / k; V += [(math.cos(t) * q * .92, .60 * (1 - q ** 2.4), math.sin(t) * q * .92) for t in (np.arange(m) + .5 * (a % 2)) / m * 2 * np.pi]
            V = np.array(V) * (r, r, r); V[:, 1] -= .10 * r * np.exp(-((V[:, 0] - .35 * r) ** 2 + (V[:, 2] + .3 * r) ** 2) / (.25 * r) ** 2); V = V + (0, h * .95, 0) + r2.normal(0, .0021, (len(V), 3)) * (np.arange(len(V)) < 1 + (k - 1) * m)[:, None]
            F = [(0, 1 + (j + 1) % m, 1 + j) for j in range(m)] + [(1 + a * m + j, 1 + a * m + (j + 1) % m, 1 + (a + 1) * m + (j + 1) % m, 1 + (a + 1) * m + j) for a in range(k - 1) for j in range(m)]; g.merge(orient(Geo().add(V + c, F, [[((u0 + u1) / 2 + (V[q][0] / r) * (u1 - u0) * .45, (v0 + v1) / 2 + (V[q][2] / r) * (v1 - v0) * .45) for q in t] for t in F], 'RB_paper_rope', r2.uniform(.74, 1., len(V)))))
    ys = .213; bowl((.08, ys, -.905), .072, .062, 'ochre', 'RB_metal_brass', 'wax'); bowl((-.075, ys, -.93), .050, .040, 'bowl', 'RB_wood_relic'); bowl((.215, ys, -.935), .042, .036, 'bowl', 'RB_wood_relic')
    u0, v0, u1, v1 = cell('wax', 6)
    for x, z, h in ((-.215, -.90, .115), (-.262, -.945, .062), (.325, -.90, .085)):          # burnt-down candles: sagging rim, runs of wax, a pool at the foot, sooty wick
        wuv = lambda i, j, s: (u0 + (u1 - u0) * j / 11, v0 + (v1 - v0) * min(1, s / .14)); e = rng.uniform(0, 6.28); lean = rng.normal(0, .004, 2); C = np.array([(x, ys - .004, z), (x, ys + .006, z), (x, ys + .013, z), (x + lean[0] * .6, ys + h * .8, z + lean[1] * .6), (x + lean[0], ys + h, z + lean[1]), (x + lean[0], ys + h - .006, z + lean[1])]); t = np.array([1, 1, 1, .96, .80, .52])
        q = tube(C, [.040, .031, .0185, .0165, .0155, .008], 11, wuv, 'RB_wood_relic', lambda k: (lambda p, q: ((u0 + u1) / 2 + p * .008, (v0 + v1) / 2 + q * .008)), tint=np.repeat(t[:, None], 3, 1) * (1, .97, .92), lobes=lambda a, s: 1 + (.16 * np.sin(3 * a + e) if s < .02 else .03 * np.sin(2 * a + e))); v = q.v[0]; top = v[:, 1] > ys + h - .002; v[top, 1] += .0045 * np.sin(np.arctan2(v[top, 2] - z, v[top, 0] - x) + e) ; g.merge(q)
        for a_ in e + np.array([0., 1.5, 3.4]): l = h * rng.uniform(.35, .75); d = A(math.cos(a_), 0, math.sin(a_)); p = A(x + lean[0], ys + h, z + lean[1]) + d * .0135; g.merge(tube(np.array([p + (0, .002, 0), p + d * .0032 - (0, l * .5, 0), p + d * .0040 - (0, l, 0)]), [.0030, .0032, .0046], 4, wuv, 'RB_wood_relic', lambda k: (lambda p, q: ((u0 + u1) / 2 + p * .004, (v0 + v1) / 2 + q * .004)), tint=.97))
        du, dv, *_ = cell('dark', 8); w = A(x + lean[0], ys + h - .007, z + lean[1]); g.merge(tube(np.array([w, w + (.001, .010, 0), w + (.005, .017, .002)]), [.0021, .0017, .0012], 4, lambda i, j, s: (du + .01 * j, dv + s), 'RB_wood_relic'))
    base = Geo().add(np.array([(x, .2, z) for x in (.3, 1.05) for z in (-1.1, -.6)], float), [(0, 1, 3, 2)], [[(0, 0)] * 4], 'RB_rock_field')
    for x, z, s in ((.80, -.83, .13), (.81, -.835, .10), (.80, -.83, .075), (.803, -.832, .05)): drop(base, fit((s, s * .55, s * .8), rng, .055 if s > .08 else .035, rot((0, 1, 0), rng.uniform(0, 360)), (x, 0, z), .95), .004)
    for q in (base.f, base.uv, base.nor, base.m): q.pop(0)
    g.merge(base)
    # grass seeded on the roof
    for x, s, sg in ((-.62, .30, -1), (.31, .62, -1), (.95, .18, 1), (-.2, .75, 1), (1.02, .55, -1)): y, z = roof(x, s); m = 9; g.merge(straws(np.repeat(A(x, y + .02, sg * z)[None], m, 0) + rng.normal(0, .018, (m, 3)) * (1, .1, 1), [A(rng.normal(0, .5), 1, rng.normal(0, .5)) for _ in range(m)], .13, rng, w=.006, bend=.25))
    return g


ALL = dict(shrine=g_shrine)
BUDGET = dict(shrine=(14000, 3000))
AO = dict(shrine=dict(reach=.7, sharp=53))

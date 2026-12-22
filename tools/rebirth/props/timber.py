"""Broken gate, grain cart, straw sacks."""
from kit import *
from stonework import lower, streamer, seat, gravel


# --- straw bag (섬): upright straw held by rows of cord, tied shut; the usual grain bag of the period --------------------
def bag(rings, segs, rng, tint=1., axis='y', lump=.012, skip=(False, False), dome=.012):
    """Closed body over rings (s, half width, half depth, centre x, centre y or z, pleat). s runs along the straw.
    uv: straw along u, cord rows every 9 cm; the two halves of the girth mirror each other, so there is no seam."""
    V, F, U = [], [], []; a = np.arange(segs) / segs * 2 * np.pi; ph = rng.uniform(0, 50); u0 = rng.uniform(0, 1); y0, y1, _ = FIBRE['gamani']; R = np.array([r[:6] for r in rings], float); s = np.r_[0, np.cumsum(np.hypot(np.diff(R[:, 0]), np.diff(R[:, 1])))]; pl = max(3, segs // 2)
    bv = lambda j: 1 - (y0 + 3 + (y1 - y0 - 6) * (1 - abs(2 * (j / segs) - 1))) / 1024; n = len(R)
    for i, (t, rx, rz, cx, cz, p) in enumerate(R):
        q = 1 + p * np.cos(pl * a) + lump / .2 * fbm(np.stack([np.cos(a) * 1.6 + ph, np.full(segs, t * 5), np.sin(a) * 1.6], 1), 4, 2); x, z = np.cos(a) * rx * q + cx, np.sin(a) * rz * q + cz
        V.append(np.stack([x, np.full(segs, t), z], 1) if axis == 'y' else np.stack([x, z, np.full(segs, t)], 1))
    for i in range(n - 1): F += [(i * segs + j, i * segs + (j + 1) % segs, (i + 1) * segs + (j + 1) % segs, (i + 1) * segs + j) for j in range(segs)]; U += [[(u0 + s[e] / 2., bv(k)) for k, e in ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))] for j in range(segs)]
    g = Geo().add(np.vstack(V), F, U, 'RB_thatch_sack', tint)
    for i, no in zip((0, n - 1), skip):      # the straw is gathered towards the middle of both ends
        if no: continue
        c = V[i].mean(0); ax = A(0, 1, 0) if axis == 'y' else A(0, 0, 1); k = 1 if i == 0 else -1; rr = np.linalg.norm(V[i] - c, axis=1); M = c + (V[i] - c) * .5 - ax * k * dome; W = np.vstack([V[i], M, c - ax * k * dome * 1.2]); T, Q = [], []; ue = u0 + s[i] / 2.; L = rr.mean() / 2. * k * -1
        for j in range(segs):
            q = (j + 1) % segs; T += [(j, segs + j, segs + q, q)[::k], (segs + j, 2 * segs, segs + q)[::k]]; h = [(ue, bv(j)), (ue + L * .5, bv(j)), (ue + L * .5, bv(j + 1)), (ue, bv(j + 1))]; Q += [h[::k], [h[1], (ue + L, bv(j + .5)), h[2]][::k]]
        g.merge(Geo().add(W, T, Q, 'RB_thatch_sack', np.vstack([np.ones((segs, 1)) * .9, np.ones((segs, 1)) * .72, [[.5]]]) * np.ones(3) * np.asarray(tint)))
    return orient(g), V


def hoop(ring, r, rng, seg=4, off=.6, tint=1., step=1):
    """Cord pulled tight round a ring of a bag."""
    c = ring.mean(0); P = ring[::step] + unit_rows(ring[::step] - c) * r * off; return rope(np.vstack([P, P[:1]]), r, seg, rng, ends=False, tint=tint)


def unit_rows(v): return v / (np.linalg.norm(v, axis=1)[:, None] + 1e-12)
def tufts(g, pts, dirs, L, rng, **k): return g.merge(straws(np.array(pts), np.array(dirs), L, rng, **k))


def g_sack(lod):
    """Full bag standing on its end, slumped, the neck drawn shut."""
    rng = np.random.default_rng(61); f = not lod
    R = [(.004, .185, .150, 0, 0, 0), (.018, .212, .172, 0, 0, 0), (.055, .229, .188, .0, .002, .008), (.12, .236, .194, .001, .004, 0), (.19, .231, .190, .002, .005, 0), (.225, .220, .181, .002, .005, .006), (.26, .226, .186, .003, .004, 0), (.33, .212, .176, .006, .002, .006), (.395, .180, .152, .010, -.002, .020), (.440, .136, .120, .015, -.006, .045), (.470, .090, .084, .020, -.010, .085), (.488, .070, .068, .022, -.012, .10), (.508, .074, .070, .024, -.014, .11), (.540, .096, .090, .028, -.018, .13), (.565, .110, .102, .031, -.020, .15)]
    if lod: R = [R[i] for i in (0, 2, 5, 8, 11, 14)]
    g, V = bag(R, 28 if f else 9, rng, lump=.012 if f else 0, skip=(False, f), dome=0. if f else -.03)
    if not f: return g
    g.merge(hoop(V[5], .0085, rng, step=2)); g.merge(hoop(V[11], .0095, rng, off=.2, step=2, seg=5)); g.merge(hoop(V[12] - A(0, .003, 0), .0095, rng, off=.05, step=2, seg=5))
    g.merge(tie(V[5][7] + A(0, 0, .012), (0, 0, 1), .0080, rng, drop=(.075, .105), seg=4, n=11)); d = unit(A(-.35, 0, 1)); g.merge(tie(A(.022, .498, -.012) + d * .083, d, .0085, rng, drop=(.10, .15), seg=4, n=11))
    e = V[-1]; c = e.mean(0); m = 86; pick = rng.integers(0, len(e), m); q = rng.uniform(.10, .95, m)[:, None] ** .7; P = c + (e[pick] - c) * q; tufts(g, P * (.86, 1, .86) + c * (.14, 0, .14) - (0, .055, 0), [(p - c) * 3.0 * rng.uniform(.6, 1.1) + A(0, 1, 0) * .42 + rng.normal(0, .05, 3) for p in P], .074, rng, w=.0085, bend=.12); g.merge(Geo().add(np.vstack([V[12], V[12].mean(0)]), [(j, 28, (j + 1) % 28)[::-1] for j in range(28)], [[(.3, band('straw', .3 + .1 * k)) for k in range(3)]] * 28, 'RB_thatch_sack', .45))
    B = np.vstack(V[2:9]); pick = B[rng.integers(0, len(B), 26)]; tufts(g, pick, [unit(p * (1, 0, 1)) * .45 + A(0, -.5, 0) + rng.normal(0, .35, 3) for p in pick], .045, rng, w=.005); g.v = [np.maximum(v, (-9, 0, -9)) for v in g.v]; return g


def lying(lod, rng, w=.25, h=.150, L=.80, flat=.62, sag=0., tint=1., burst=False):
    """Full bag on its side along z: belly flattened below, drawn in by three cords. y = 0 is the floor."""
    f = not lod; S = (0, .03, .10, .19, .24, .29, .42, .50, .58, .71, .76, .81, .90, .97, 1) if f else (0, .12, .5, .88, 1); K = np.interp(S, (0, .03, .10, .19, .24, .29, .42, .50, .58, .71, .76, .81, .90, .97, 1), (.66, .86, .97, 1., .94, 1., 1., .95, 1., 1., .94, 1., .97, .84, .62)); seg = 22 if f else 8
    g, V = bag([((t - .5) * L, w * k, h * k, .006 * math.sin(t * 7), 0, .02 * (t in (.24, .5, .76))) for t, k in zip(S, K)], seg, rng, tint, 'z', .014 if f else 0, (burst, False))
    def settle_(v):
        y = v[:, 1]; low = y < 0; y = np.where(low, -h * flat * (1 - np.exp(-np.abs(y) / (h * .42))), y * (1 - .10 * np.exp(-(v[:, 0] / (w * .5)) ** 2))); y = y - sag * np.where(low, np.exp(-(v[:, 0] / (w * .55)) ** 2), .5 * np.exp(-(v[:, 0] / w) ** 2)); return np.stack([v[:, 0] * np.where(low, 1.06, 1.), y + h * flat, v[:, 2]], 1)
    g.v = [settle_(v) for v in g.v]; V = [settle_(v) for v in V]
    if f:
        for i in (4, 7, 10): g.merge(hoop(V[i], .0085, rng, step=1 if i == 7 else 2, off=.3)) if not (burst and i == 4) else None
        i = 10; k = int(rng.integers(3, 6)); p = V[i][k]; g.merge(tie(p + A(0, .012, 0), (0, 1, 0), .0082, rng, drop=(.06, .09), seg=4, n=11, down=(1, -.25, .2)))
        for e, sg in ((V[0], -1), (V[-1], 1)):
            c = e.mean(0); m = 44 if burst and sg < 0 else 24; pick = rng.integers(0, len(e), m); q = rng.uniform(.35, 1., m)[:, None]; P = c + (e[pick] - c) * q - (0, 0, sg * .02); o = 1.9 if burst and sg < 0 else 1.; tufts(g, P, [(p - c) * 2.6 * o + A(0, -.12, sg) + rng.normal(0, .22 * o, 3) for p in P], .070, rng, w=.006, bend=.14)
    return g


def spill(at, rx, rz, h, rng, drift=(0, 0), rings=5, seg=16, wild=.16):
    """Heap of grain; the uv window jumps from face to face, which loose grain hides."""
    x0, y0, x1, y1 = cell('grain', 3); V, F, U = [np.array([[drift[0], h, drift[1]]])], [], []; a = np.arange(seg) / seg * 2 * np.pi
    for i in range(1, rings + 1): t = i / rings; r = t * (1 + wild * (1 + t) * .75 * vnoise(np.stack([np.cos(a) * 1.7, np.sin(a) * 1.7, np.full(seg, 3.)], 1), 8)); y = h * np.maximum(0, 1 - t) ** 1.15 * (1 + .15 * rng.normal(0, 1, seg)) + (.001 if i < rings else -.004); V.append(np.stack([np.cos(a) * r * rx + drift[0] * (1 - t), y, np.sin(a) * r * rz + drift[1] * (1 - t)], 1))
    V = np.vstack(V); F = [(0, 1 + (j + 1) % seg, 1 + j) for j in range(seg)] + [(1 + i * seg + j, 1 + i * seg + (j + 1) % seg, 1 + (i + 1) * seg + (j + 1) % seg, 1 + (i + 1) * seg + j) for i in range(rings - 1) for j in range(seg)]; k = .20
    for f in F: q = V[list(f)][:, (0, 2)]; lo = q.min(0); sp = np.minimum((q - lo) / (k, k / 2), 1); o = rng.uniform(0, 1, 2) * (1 - sp.max(0)); U.append([(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v) for u, v in sp + o])
    return orient(Geo().add(V, F, U, 'RB_wood_relic', 1.)).move(at)


def snapped(L, w, h, rng, ends=(0, 1), n=3, column=0, **k):
    """Board broken across the grain: the given ends run out into splinters."""
    g = plank(L, w, h, rng, n=n, column=column, rough=1.6, warp=.004, **k); m = 4
    for e in (0, 1):
        if ends[e]:
            sg = 1 if e else -1; W = rng.dirichlet(np.full(m, 5.)) * w * .98; z = -w * .49; l = rng.permutation([.03, .07, .12, .17]) * rng.uniform(.8, 1.15)
            for q in range(m): g.merge(plank(l[q] + .03, W[q], h * rng.uniform(.45, .85), rng, n=1, column=column, low=True, taper=rng.uniform(.08, .4), ends=False), rot((0, 1, 0), 0 if e else 180) @ rot((0, 0, 1), rng.normal(0, 2.5)), (sg * (L / 2 + l[q] / 2 - .015), rng.uniform(-.12, .12) * h, z + W[q] / 2), 1., rng.uniform(.95, 1.12)); z += W[q]
    return g


# --- cart -----------------------------------------------------------------------------------------------------------
def wheel(rng, lod, R=.45, spokes=12):
    """Joined oxcart wheel around the x axis: felloes, spokes, hub, iron tyre nails."""
    g = Geo(); f = not lod; nf = 6
    for i in range(nf):      # felloe segments: short arcs with visible joints
        m = 5 if f else 2; a = np.linspace(i / nf * 2 * np.pi + .012, (i + 1) / nf * 2 * np.pi - .012, m + 1); V, F, U = [], [], []; S = 1 / WOOD_M; u0 = rng.uniform(.006, .095) + (.375 if i % 2 else 0); v0 = rng.uniform(0, 1); r0, r1 = R - .078, R + rng.uniform(-.003, .001); w = .032
        ring = [(-w, r0), (-w, r1 - .006), (-w + .008, r1), (w - .008, r1), (w, r1 - .006), (w, r0)] if f else [(-w, r0), (-w, r1), (w, r1), (w, r0)]; k = len(ring); per = np.r_[0, np.cumsum([math.hypot(ring[(q + 1) % k][0] - ring[q][0], ring[(q + 1) % k][1] - ring[q][1]) for q in range(k)])]
        for t in a: V += [(x + rng.normal(0, .0008), math.sin(t) * r, math.cos(t) * r) for x, r in ring]
        for q in range(m):
            for j in range(k): F.append((q * k + j, q * k + (j + 1) % k, (q + 1) * k + (j + 1) % k, (q + 1) * k + j)); vv = lambda t: v0 + t * R * S; U.append([(u0 + per[j] * S, vv(a[q])), (u0 + per[j + 1] * S, vv(a[q])), (u0 + per[j + 1] * S, vv(a[q + 1])), (u0 + per[j] * S, vv(a[q + 1]))])
        for q in (0, m): F.append(tuple(q * k + j for j in range(k))[::1 if q else -1]); U.append([(.8 + .1 * V[q * k + j][0], .1 + V[q * k + j][1] * .2) for j in range(k)])
        g.merge(orient(Geo().add(np.array(V), F, U, 'RB_wood_old', rng.uniform(.85, 1))))
    for i in range(spokes if f else spokes // 2):
        if f and i == 7: continue           # one spoke has gone
        a = (i + .5) / (spokes if f else spokes // 2) * 2 * np.pi; L = R - .078 - .075 + .02; g.merge(plank(L, .040, .028, rng, n=1, column=1, low=True, taper=.82, ends=False, rough=.6), basis((0, math.sin(a), math.cos(a)), (1, 0, 0)), A(0, math.sin(a), math.cos(a)) * (.070 + L / 2), 1., rng.uniform(.8, .95))
    P = [(x, 0, 0) for x in ((-.085, -.075, -.045, -.030, .030, .045, .075, .085) if f else (-.085, .085))]; g.merge(pole(np.array(P), [.050, .058, .062, .082, .082, .062, .058, .050] if f else .075, 10 if f else 6, rng, column=1, end=1, rough=.02)); return g


def nail(p, n, r=.0065):
    """Square forged nail head."""
    n = unit(n); a = unit(np.cross(n, (.31, .9, .2))); b = np.cross(n, a); u0, v0, u1, v1 = cell('iron', 6); p = np.asarray(p, float); V = [p + (a * x + b * y) * r * k + n * h for k, h in ((1.25, -.002), (.8, .0045)) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; F = [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)] + [(4, 5, 6, 7)]; return orient(Geo().add(np.array(V), F, [[(u0 + (.2 + .1 * q) * (u1 - u0), v0 + (.2 + .15 * (q % 3)) * (v1 - v0)) for q in f] for f in F], 'RB_metal_brass', .9))


def g_cart(lod):
    """Ox cart with one wheel off: the bed leans that way and rests on stones pushed under the long beam."""
    rng = np.random.default_rng(67); g = Geo(); f = not lod; n = 3 if f else 1; Lz = 1.82; C = Geo(); TILT = rot((0, 0, 1), 4.2); PV = A(.60, .449, 0)
    tilt = lambda p: TILT @ (np.asarray(p, float) - PV) + PV
    B = lambda *c, **k: C.merge(plank(c[0], c[1], c[2], rng, n=k.pop('n', n), low=not f or k.pop('low', False), **{q: v for q, v in k.items() if q in ('column', 'taper', 'rough', 'bevel', 'warp', 'wane', 'end', 'tint')}), k['R'], k['t'], 1., k.get('shade', 1.))
    N = lambda p, d: C.merge(nail(p, d)) if f else None
    ALONG = basis((0, 0, 1), (0, 1, 0)); ACROSS = np.eye(3); FACE = basis((0, 1, 0), (0, 0, 1))
    for i, x in enumerate(np.linspace(-.57, .57, 7)): B(Lz + rng.uniform(-.03, .03), .182 + rng.uniform(-.006, .004), .036, R=ALONG, t=(x, .490 + rng.uniform(-.003, .003), rng.uniform(-.01, .01) - .005), column=i % 2, warp=.004, shade=rng.uniform(.80, 1.))
    for z, L in ((-.72, 1.50), (-.05, 1.34), (.62, 1.50), (.885, 1.36)): B(L, .078, .072, R=ACROSS, t=(0, .436, z), column=1, shade=.78, n=2)
    for sg in (-1, 1): B(1.86, .075, .085, R=ALONG, t=(sg * .50, .362, -.02), column=1, shade=.75)
    for sg in (-1, 1):       # raves: three boards a side nailed to stakes that stand in the cross beams; one board has slipped
        for i, y in enumerate((.592, .756, .932)):
            if f and (sg, i) in ((1, 2), (-1, 1)):          # broken through: the load shows in the gap
                Rb = basis((0, 0, 1), (sg, 0, 0)); col = (i + (sg > 0)) % 2
                for z0, z1, e, dr in (((-.915, -.10, (0, 1), 2.6), (.395, .895, (1, 0), 0)) if sg > 0 else ((-.905, -.055, (0, 1), -1.),)): C.merge(snapped(z1 - z0, .162, .030, rng, e, column=col), rot((1, 0, 0), dr) @ Rb, (sg * .650, y - .012 * (dr != 0), (z0 + z1) / 2), 1., rng.uniform(.84, 1.))
                continue
            if not f and (sg, i) in ((1, 2), (-1, 1)):
                for z0, z1 in ((-.915, -.03), (.33, .895))[:2 if sg > 0 else 1]: B(z1 - z0, .162, .030, R=basis((0, 0, 1), (sg, 0, 0)), t=(sg * .650, y - .006, (z0 + z1) / 2), column=(i + (sg > 0)) % 2, shade=.9)
                continue
            slip = sg < 0 and i == 2; Rb = basis((0, 0, 1), (sg, 0, 0)); Rb = rot((1, 0, 0), 5.5) @ Rb if slip else Rb; B(Lz - (.14 if slip else rng.uniform(0, .05)), .158 if i < 2 else .168, .030, R=Rb, t=(sg * (.650 if not slip else .642), y - (.03 if slip else 0), rng.uniform(-.01, .01) + (.05 if slip else -.01)), column=(i + (sg > 0)) % 2, warp=.004, shade=rng.uniform(.82, 1.), rough=1.2)
        for z in (-.72, .62):
            B(.66, .085, .055, R=basis((0, 1, 0), (sg, 0, 0)), t=(sg * .692, .728, z), column=1, n=2 if f else 1, shade=.80)
            for y in (.592, .756, .932 if sg > 0 or z < 0 else .60): N((sg * .720, y + rng.uniform(-.02, .02), z + rng.uniform(-.015, .015)), (sg, 0, 0))
    for i, x in enumerate(np.linspace(-.57, .57, 7)):   # tail boards: over the end beam and nailed to it
        L = .30 if i == 5 else .585 + rng.uniform(-.035, .025); B(L, .184, .030, R=rot((0, 0, 1), rng.normal(0, .5) - (2.5 if i == 5 else 0)) @ FACE, t=(x, .388 + L / 2, .940 + rng.uniform(-.003, .003)), column=(i + 1) % 2, n=3 if f else 1, shade=rng.uniform(.82, 1.), rough=2. if i == 5 else 1.2, warp=.003)
        for dx in (-.045, .05): N((x + dx, .436 + rng.uniform(-.008, .008), .955), (0, 0, 1))
        if i != 5: N((x + rng.uniform(-.03, .03), .858, .993), (0, 0, 1))
    B(1.34, .066, .036, R=basis((1, 0, 0), (0, 0, 1)), t=(0, .86, .972), column=1, shade=.82)
    if f:
        for i, x in enumerate(np.linspace(-.57, .57, 7)):
            for z in (-.72, .62): N((x + rng.uniform(-.05, .05), .509, z + rng.uniform(-.01, .01)), (0, 1, 0))
    C.merge(pole(np.array([(-.80, .405, .22), (-.3, .405, .22), (.3, .405, .22), (.80, .405, .22)]), [.032, .042, .042, .034], 8 if f else 5, rng, column=0, end=0), tint=.8)
    # load: two bags sunk flat, one laid across them; the right one has burst and runs out over the boards
    for (x, y, z, yaw), k in (((.300, .506, .30, 3), dict(w=.255, h=.140, flat=.45, burst=True)), ((-.262, .506, .24, -5), dict(w=.262, h=.145, flat=.42)), ((.015, .664, .20, 8), dict(w=.245, h=.145, flat=.55, sag=.050, tint=.95))): C.merge(lying(lod, np.random.default_rng(int(90 + x * 10)), **k), rot((0, 1, 0), yaw), (x, y, z))
    C.merge(spill((.275, .506, -.215), .265, .385, .135, rng, (.015, .16), 6 if f else 2, 18 if f else 8, .34 if f else .16))
    if f:
        gx, gz, gx1, gz1 = cell('grain', 8)
        for _ in range(46):      # single grains
            r, a = .25 + abs(rng.normal(0, .13)), rng.uniform(np.pi, 2 * np.pi); p = A(.285 + math.cos(a) * r * .9, .5105, -.235 + math.sin(a) * r * 1.2); d = rng.uniform(0, 3.14); e = A(math.cos(d), 0, math.sin(d)) * .0052; w = A(-e[2], 0, e[0]) * .40; u = rng.uniform(gx, gx1 - .004), rng.uniform(gz, gz1 - .004); C.add(np.array([p - e, p - w, p + e, p + w]), [(0, 1, 2, 3) if np.cross(-w + e, 2 * e)[1] > 0 else (3, 2, 1, 0)], [[(u[0], u[1]), (u[0] + .001, u[1]), (u[0] + .001, u[1] + .002), (u[0], u[1] + .002)]], 'RB_wood_relic', 1.)
    g.merge(C, TILT, PV - TILT @ PV)
    # shafts run out and down to the ground
    for sg in (-1, 1): a, b = tilt((sg * .505, .420, -.55)), tilt((sg * .497, .392, -.93)); q = spline([a, b, (sg * .478, .205, -1.32), (sg * .470, .028, -1.655)], 9 if f else 3); g.merge(pole(q, np.linspace(.047, .038, len(q)), 9 if f else 5, rng, column=1, end=1, rough=.05, capfan=(0, .01)), tint=.86)
    g.merge(wheel(rng, lod), rot((0, 0, 1), 3.2) @ rot((1, 0, 0), 10), tilt((.728, .405, .22)) * (1, 0, 1) + A(0, .449, 0)); g.merge(wheel(rng, lod), rot((0, 0, 1), -17.5) @ rot((1, 0, 0), 38), (-.940, .428, -.47))          # the wheel that came off leans on the bed
    top = tilt((-.50, .3195, .30))[1]; c = .10 if f else .3; pile = Geo()     # stones under the long beam
    for kind, h, x, z, yaw in (('chunk', top * .60, -.52, .30, 20), ('block', top * .34, -.50, .29, 75), ('slab', .040, -.51, .31, 10)): i = STONES[kind]; w = {'chunk': 1.05, 'block': .92, 'slab': .72}[kind]; d = st.KINDS[i]['dims']; y = pile.bbox()[1][1] if pile.n else -.035; h = h + .035 if not pile.n else h; g_ = stone(i, c, (w, h / d[1] * 1.12, w), rot((0, 1, 0), yaw), (0, 0, 0), rng.uniform(.85, 1.)); lo, hi = g_.bbox(); hh = top + .006 - (hi[1] - lo[1]) if kind == 'slab' else y - (.012 if pile.n else 0); g_.move((x, hh - lo[1], z)); pile.merge(g_)
    g.merge(pile)
    if f:
        s0 = tilt((-.70, .52, -.66)); g.merge(rope(spline([s0, s0 + (-.02, -.05, -.06), (-.69, .28, -.74), (-.76, .10, -.80), (-.80, .012, -.92), (-.66, .012, -1.05), (-.52, .012, -.98), (-.60, .012, -.86)], 26), .011, 5, rng)); m = 34; tufts(g, np.stack([rng.uniform(-1., .6, m), np.full(m, .006), rng.uniform(-1.5, .8, m)], 1), np.stack([rng.normal(0, 1, m), np.full(m, .05), rng.normal(0, 1, m)], 1), .13, rng, w=.005, bend=.02)
        g.merge(spill((.37, 0, -1.03), .185, .150, .046, rng, (-.03, .03), 4, 14, .42)); m = 16; tufts(g, np.stack([rng.normal(.37, .17, m), np.full(m, .010), rng.normal(-1.05, .15, m)], 1), np.stack([rng.normal(0, 1, m), np.full(m, .08), rng.normal(0, 1, m)], 1), .11, rng, w=.005, bend=.02)          # what ran through and over the edge
        g.merge(snapped(.62, .160, .029, rng, (1, 0), column=0), rot((0, 1, 0), 62) @ rot((1, 0, 0), 3), (-.955, .014, .47), .1 + .9, .88)          # the missing half of a side board
    for i, v in enumerate(g.v):                   # splashed mud on wheels, beams and shaft ends
        k = np.clip((.27 + .10 * fbm(v * 5., 17, 2) - v[:, 1]) / .22, 0, 1)[:, None]; g.c[i] = g.c[i] * (1 - k * A(.42, .50, .60))
    g.v = [np.maximum(v, (-9, -.028, -9)) for v in g.v]; return g


# --- gate -----------------------------------------------------------------------------------------------------------
def half_tile(L, r, rng, segs=8, tint=1., both=True):
    """Cover tile lying along z, open side down, with its thickness at the ends; fallen ones are closed below as well."""
    from shrine import tile_uv
    uv = tile_uv(rng, r * math.pi, L); a = np.linspace(-.04, np.pi + .04, segs + 1); m = segs + 1; V, F, U = [], [], []
    for z, k in ((-L / 2, r * .86), (-L / 2, r * .94), (L / 2, r), (L / 2, r * .82)) + (((-L / 2, r * .86),) if both else ()): V += [(math.cos(q) * k, math.sin(q) * k * .9, z) for q in a]
    for i in range(3 + both): F += [(i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j) for j in range(segs)]; w = ((0, .06), (.0, 1), (1, .92), (.92, 0))[i]; U += [[uv((k % m) / segs, w[k // m - i]) for k in f] for f in F[-segs:]]
    V = np.array(V); f = F[segs + segs // 2]
    if np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])[1] < 0: F = [q[::-1] for q in F]; U = [q[::-1] for q in U]
    return Geo().add(V, F, U, 'RB_ceramic_giwa', tint)


RX = lambda x: -.016 * (x + 1.3) - .045 * smooth_(-.25, .60, x) - .008 * math.sin(x * 4 + 1)      # sag of the whole roof
RS = .58                                                                                           # slope


ROOF_Z = .82             # the roof is drawn in to the depth of the original


def gate_roof(lod, rng):
    """Little tiled roof: rafters, a thick bed of straw clay, three courses of tiles a side. Whole over the left post,
    broken off towards the right where the rafters stand bare."""
    from shrine import tile_uv
    f = not lod; g = Geo(); axis = lambda x, z: 2.262 + RX(x) - RS * abs(z); H = .040; c = math.cos(math.atan(RS)); X = np.arange(-1.225, .40, .171)
    ends = {-1: .08, 1: .27}
    # rafters
    for x in np.arange(-1.17, .90, .188):
        for sz in (-1, 1):
            if x > .5 and sz < 0 and rng.random() < .6 or not f and x < .1: continue
            z1 = .340 + rng.uniform(-.012, .010) if x < .3 else rng.uniform(.24, .35); x1 = x + rng.normal(0, .006) + (.05 * rng.normal() if x > .2 else 0); P = np.array([(x, axis(x, .0) + .006 * sz, -.02 * sz), (x1, axis(x, z1), sz * z1)]); g.merge(pole(P, [.021, .018], 4 if f and x > -.05 else 3, rng, column=1, rough=.05 if f else 0, scale=.8))
    # split sticks laid over the rafters carry the clay; they stick out where it has fallen
    if f:
        for sz in (-1, 1):
            for z in (.06, .145, .225, .305): x0 = ends[sz] - .16; x1 = ends[sz] + rng.uniform(.12, .55); g.merge(pole(np.array([(x0, axis(x0, z) + .024, sz * z), (x1, axis(x1, z) + .020 + rng.uniform(-.012, .006), sz * (z + rng.uniform(-.018, .018)))]), [.0085, .0065], 3, rng, column=1, rough=0, scale=.8), tint=rng.uniform(.75, 1.))
    # clay bed: thin, eaves to eaves; the broken end crumbles back in steps along both slopes
    zs = np.array([-.332, -.25, -.165, -.08, 0, .08, .165, .25, .332]) if f else np.array([-.332, 0, .332]); k = len(zs); xs = np.r_[np.arange(-1.29, -.16, CLAY_M / 2 * 1.25 if f else .56), 9.]; V, F = [], []; n = len(xs); bite = rng.uniform(-.085, .075, k)
    for i, x in enumerate(xs):
        for up in (.022, .022 + H / c):
            for j, z in enumerate(zs): px = x if i < n - 1 else np.interp(z, (-.35, 0, .35), (ends[-1], .24, ends[1])) + (bite[j] if f else 0) - (up > .05) * rng.uniform(.02, .07); thin = .6 if i == n - 1 and up > .05 else 1.; V.append((px, axis(min(px, 1.), z) + .022 + (up - .022) * thin + (rng.uniform(-.006, .006) if up > .05 else 0) - (.012 if up > .05 and abs(z) > .32 else 0), z * (1 if up > .05 else 1.01)))
    for i in range(n - 1):
        for j in range(k - 1): a = 2 * k * i + j; F.append((a, a + 1, a + 2 * k + 1, a + 2 * k)); a += k; F.append((a, a + 2 * k, a + 2 * k + 1, a + 1))
        for j in (0, k - 1): a = 2 * k * i + j; F.append((a, a + k, a + 3 * k, a + 2 * k))
    for i in (0, n - 1): F += [(2 * k * i + j, 2 * k * i + j + 1, 2 * k * i + j + k + 1, 2 * k * i + j + k) for j in range(k - 1)]
    g.merge(outward(Geo().add(np.array(V), F, clay_uv(V, F, rng), 'RB_rock_field', A(.66, .62, .58)))); e0 = np.array(V)[2 * k * (n - 1) + k:]
    if f:          # chopped straw standing out of the broken clay
        w = rng.uniform(0, k - 1.001, 42); i = w.astype(int); P = e0[i] + (e0[i + 1] - e0[i]) * (w - i)[:, None] - np.c_[rng.uniform(.0, .02, 42), rng.uniform(.0, .03, 42), np.zeros(42)]; g.merge(straws(P, np.c_[rng.uniform(.5, 1., 42), rng.uniform(-.7, .35, 42), rng.normal(0, .4, 42)], rng.uniform(.035, .10, 42), rng, w=.0032, bend=.3, tint=.8))
    top = lambda x, s, sg, up=0.: A(x, axis(x, .012 + s * .328) + .022 + H / c + up * c - .004, sg * (.012 + s * .328 + up * RS * c * .9)); nc = 3 if f else 1
    for sg in (-1, 1):
        front = f and sg > 0; nc = (3 if sg > 0 else 2) if f else 1; seg = 6 if front else 3          # the slope away from the path is plainer
        for i, x in enumerate(X):
            for q in range(nc):
                edge = ends[sg] - .02 - .10 * (nc - 1 - q) / 2; bad = x > edge - .20
                if x > edge or bad and rng.random() < .30: continue
                dx, sl = rng.normal(0, .003, 2); sl = sl + (rng.uniform(.02, .16) if bad else 0); yaw = rng.normal(0, .035) * (5 if bad else 1); s0, s1 = q / nc - .035 + sl, (q + 1) / nc + .028 + sl; w = q == nc - 1; r0, r1 = .043, .050; an = np.linspace(-.05, np.pi + .05, seg + 1); m = seg + 1; uv = tile_uv(rng, .16, .17 if f else .4); tt = rng.uniform(.76, 1.)
                Vt = np.array([top(x + dx + yaw * (s - s0) * .3 + math.cos(b) * r, s, sg, math.sin(b) * r * .92 + d) for s, r, d in ((s0, r0, .0), (s1, r1, .008), (s1, r1 * .80, .006))[:3 if front and w else 2] for b in an]); Ft = [(e * m + j, e * m + j + 1, e * m + m + j + 1, e * m + m + j) for e in range(2 if front and w else 1) for j in range(seg)]; Ut = [[uv((h % m) / seg, (0, 1, .92)[h // m]) for h in t] for t in Ft]; t = Ft[seg // 2]
                if np.cross(Vt[t[1]] - Vt[t[0]], Vt[t[2]] - Vt[t[0]])[1] < 0: Ft = [h[::-1] for h in Ft]; Ut = [h[::-1] for h in Ut]
                g.add(Vt, Ft, Ut, 'RB_ceramic_giwa', tt)
                if w and f and not bad:
                    u0, v0, u1, v1 = cell('tail', 2); um = u0 + (u1 - u0) * 256 / 384; b = np.arange(8) / 8 * 2 * np.pi; ce = top(x + dx, s1, sg, .014) + (0, 0, sg * .003); fc = tuple(range(8))[::sg]; g.add(np.array([ce + A(math.cos(q_) * .052, math.sin(q_) * .052, -sg * math.sin(q_) * .010) for q_ in b]), [fc], [[((u0 + um) / 2 + (um - u0) * .49 * math.cos(b[q_]), (v0 + v1) / 2 + (v1 - v0) * .49 * math.sin(b[q_])) for q_ in fc]], 'RB_ceramic_giwa', tt)
            if i == len(X) - 1: continue
            for q in range(nc):      # trough tiles
                edge = ends[sg] - .13 - .10 * (nc - 1 - q) / 2
                if x > edge: continue
                xa, xb = x + .012, X[i + 1] - .012; px = np.linspace(xa, xb, 4 if front else 2); m = len(px); s0, s1 = q / nc - .02, (q + 1) / nc + .035; dip = lambda j: .032 - .023 * math.sin(np.pi * j / (m - 1)) if front else .024; uv = tile_uv(rng, .17, .17 if f else .4); tt = rng.uniform(.62, .86)
                Vt = np.array([top(p, s, sg, dip(j) + d) for s, d in ((s0, -.004), (s1, .010), (s1, -.008))[:3 if front and q == nc - 1 else 2] for j, p in enumerate(px)]); Ft = [(e * m + j, e * m + j + 1, e * m + m + j + 1, e * m + m + j) for e in range(2 if front and q == nc - 1 else 1) for j in range(m - 1)]; Ut = [[uv((h % m) / (m - 1), (0, 1, .94)[h // m]) for h in t] for t in Ft]
                if np.cross(Vt[Ft[0][1]] - Vt[Ft[0][0]], Vt[Ft[0][2]] - Vt[Ft[0][0]])[1] < 0: Ft = [h[::-1] for h in Ft]; Ut = [h[::-1] for h in Ut]
                g.add(Vt, Ft, Ut, 'RB_ceramic_giwa', tt)
    # ridge: two bedded courses under a row of cover tiles, broken off with the slopes
    y0 = 2.262 + .022 + H / c - .012; xs = np.linspace(-1.325, .10, 8 if f else 3)
    for i in range(len(xs) - 1):
        a, b = xs[i] + .002, xs[i + 1] - .002; last = i == len(xs) - 2
        for y, w, h in (((-.026, .072, .036), (.006, .060, .032)) if f else ((-.024, .068, .060),)): uv = tile_uv(rng, .2, .12); d = rng.normal(0, .003, 2); V = np.array([(x, y0 + RX(x) + y + d[0] + e * h - (.5 - e) * .012, z * (w + d[1])) for x in (a, b - (.06 if last else 0)) for z, e in ((-1, 0), (-1, 1), (1, 1), (1, 0))]); F = [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (0, 1, 2, 3), (4, 5, 6, 7)][:5 if last else 4 if i == 0 else 3]; g.merge(outward(Geo().add(V, F, [[uv(k // 4, (k % 4) / 3) for k in q] for q in F], 'RB_ceramic_giwa', rng.uniform(.75, 1.))))
        if not (last and f): g.merge(half_tile(b - a + .012, .054, rng, 5 if f else 3, rng.uniform(.8, 1.), False), rot((0, 0, 1), -.9 * (1 + (i > 4)) + rng.normal(0, .5)) @ basis((0, 0, -1), (0, 1, 0)), ((a + b) / 2, y0 + RX((a + b) / 2) + .030, rng.normal(0, .002)))
    return g


def lay(pile, s, sink): s.move((0, 2., 0)); return s.move((0, lower(pile, s, sink), 0))


def smooth_(a, b, x): t = min(1., max(0., (x - a) / (b - a))); return t * t * (3 - 2 * t)


WALL_X = .915            # where the wall meets the gate post


def rubble(inside, box, sizes, rng, squash=1.45, px=.010, rounds=36):
    """Packs stones of very different sizes into an outline (power diagram, relaxed). Returns (x, y, w, h, angle)."""
    x0, x1, y0, y1 = box; X, Y = np.meshgrid(np.arange(x0, x1, px), np.arange(y0, y1, px)); m = inside(X, Y); Q = np.stack([X[m], Y[m]], 1); S = A(1, squash); C = Q[rng.integers(0, len(Q), len(sizes))].copy(); r = np.asarray(sizes) / 2
    for it in range(rounds + 1):
        d = ((Q[:, None] - C[None]) * S / squash ** .5) ** 2; o = np.argmin(d.sum(2) - r ** 2, 1)
        if it < rounds:
            for i in range(len(C)): q = Q[o == i]; C[i] = q.mean(0) if len(q) > 6 else Q[rng.integers(0, len(Q))]
    out = []
    for i in range(len(C)):
        q = Q[o == i]
        if len(q) * px * px < .004: continue
        e, E = np.linalg.eigh(np.cov(q.T) + np.eye(2) * 1e-9); a = math.degrees(math.atan2(E[1, 1], E[0, 1])); a = (a + 90) % 180 - 90
        if abs(a) > 45: e = e[::-1]; a = a - 90 * np.sign(a)          # keep the bed roughly level
        a = np.clip(a, -24, 24); c = q.mean(0); out.append((c[0], c[1], 3.4 * math.sqrt(e[1]), 3.4 * math.sqrt(e[0]), a))
    return out


def shut(g, hidden):
    """Drops the faces nobody can see; hidden(corner points) -> bool."""
    V = g.verts(); keep = [i for i, f in enumerate(g.f) if not hidden(V[list(f)])]; g.f, g.uv, g.m, g.nor = ([l[i] for i in keep] for l in (g.f, g.uv, g.m, g.nor)); return g


def wall_end(sg, lod, rng):
    """Broken end of a clay-bonded rubble wall (토석담): a clay core, angular field stones from fist to head size packed in both
    faces, through stones at the gate post, a stepped break and the fallen part lying in a low bank of washed-out clay."""
    f = not lod; W = Geo(); hi = 1.30 if sg < 0 else 1.14; kx, ky = ((0, .20, .33, .52, .66, .90, 1.06, 1.24, 1.36), (1., .97, .80, .70, .53, .43, .24, .13, 0.)) if sg < 0 else ((0, .13, .30, .42, .70, .84, 1.05, 1.18, 1.30), (1., .92, .88, .66, .55, .34, .28, .10, 0.)); prof = lambda d: hi * np.interp(d, kx, ky); T = lambda y: .195 - .035 * y
    # clay core, set back behind the stones
    q = CLAY_M * (.62 if f else 1.6); ds = np.linspace(0, 1.30, max(3, int(round(1.30 / q)) + 1)) if f else A(0, .26, .56, .90, 1.30); hc = lambda d: float(np.interp(d, ds, [max(.05, prof(e) - .05) for e in ds])); V, F = [], []; ny = 4 if f else 2; ys = np.linspace(0, 1, ny)
    for d in ds:
        h = max(.05, prof(d) - .05)
        for sz in (-1, 1):
            for t in ys: y = -.04 + t * (h + .04); V.append((sg * (WALL_X - .015 + d), y + (rng.uniform(-.02, .02) if 0 < t < 1 else 0), sz * (T(y) - .068 - (.030 if t == 1 else 0) + rng.uniform(-.010, .010))))
    idx = lambda i, s, j: (2 * i + s) * ny + j; n = len(ds)
    for i in range(n - 1): F += [(idx(i, s, j), idx(i + 1, s, j), idx(i + 1, s, j + 1), idx(i, s, j + 1)) for s in (0, 1) for j in range(ny - 1)] + [(idx(i, 0, e), idx(i, 1, e), idx(i + 1, 1, e), idx(i + 1, 0, e)) for e in (0, ny - 1)]
    for i in (0, n - 1): F += [(idx(i, 0, j), idx(i, 1, j), idx(i, 1, j + 1), idx(i, 0, j + 1)) for j in range(ny - 1)]
    W.merge(outward(Geo().add(np.array(V), F, clay_uv(V, F, rng), 'RB_rock_field', .60)))
    # through stones against the gate post: whole stones, broken bond
    y = -.06; tr = lambda w, h, sz=1: int(np.clip(15 + 250 * w * h, 18, 36) * (1 if sz > 0 else .66)) if f else 14; k = 0
    rc = np.random.default_rng(5 + int(sg > 0))
    while y < hi - .05:
        h = rc.uniform(.11, .25) * (1 if y < .8 else .8); cut = rc.uniform(-.05, .05); parts = ((0, .40),) if k % 3 == 1 else ((-.103 + cut / 2, .235 + cut), (.103 + cut / 2, .235 - cut)); k += 1
        for z, dz in parts: w = rc.uniform(.20, .32); W.merge(shut(fit((w, h * 1.22, dz * 1.06), rc, 0, rot((0, 1, 0), rc.normal(0, 6) + 180 * ((k + (z > 0)) % 2)) @ rot((0, 0, 1), rc.normal(0, 5)), (sg * (WALL_X + w / 2 - .02), y + h / 2, z), rc.uniform(.62, 1.) * A(1, rc.uniform(.93, 1.), rc.uniform(.84, 1.)), kinds=((0, 8), (5, 2), (2, 0), (8, 5))[(k + 2 * (z > 0)) % 4], best=2, tris=tr(max(w, dz), h, z)), lambda P: (np.abs(P[:, 2]).max() < .125) & (P[:, 1].max() < hi - .25)))
        y += h * (.97 if y < .8 and f else .84 if f else .80)
    # the two faces
    sizes = np.r_[rng.uniform(.34, .44, 4), rng.uniform(.22, .32, 9), rng.uniform(.13, .19, 9)] if f else np.r_[rng.uniform(.34, .44, 4), rng.uniform(.24, .32, 4)]
    for sz in (-1, 1):
        if f and sz < 0: sizes = np.r_[rng.uniform(.34, .46, 4), rng.uniform(.24, .33, 7), rng.uniform(.15, .20, 2)]          # the side away from the path
        for d, y, w, h, a in rubble(lambda d, y: (y < prof(d) - .01) & (d > .19), (.19, 1.36, -.07, hi), sizes, rng):
            y -= (.65 if f else .95) * max(0., y + h * .5 - hc(d + w * (.25 if f else .50)) - (.04 if f else 0)); t = min(.24, max(.15, w * .8))          # stones at the break bed into the slope
            out = rng.uniform(-.012, .020) + .012 * (w > .3); g_ = fit((w * 1.20, h * 1.22, t), rng, 0, rot((0, 0, 1), a * sg + rng.normal(0, 4)) @ rot((0, 1, 0), rng.normal(0, 8)) @ rot((1, 0, 0), rng.normal(0, 7)), (sg * (WALL_X + d), y, sz * (T(y) + out - t * .40)), rng.uniform(.62, 1.) * A(1, rng.uniform(.93, 1.), rng.uniform(.84, 1.)), kinds=(0, 2, 5, 8, 3, 6), best=4, tris=tr(w, h, sz))
            if y < prof(d) - .20: P = np.concatenate(g_.v); keep = [i for i, t_ in enumerate(g_.f) if (P[list(t_)][:, 2] * sz).max() > T(y) - .105]; g_.f, g_.uv, g_.m, g_.nor = ([l[i] for i in keep] for l in (g_.f, g_.uv, g_.m, g_.nor))      # the bedded side is never seen
            W.merge(g_)
    # what came down: bank of clay at the foot of the break, stones on the steps, on the bank and around it
    nr, na = (3, 9) if f else (1, 6); c0 = 1.16; V = [(sg * (WALL_X + c0 - .06), .155, 0)]
    for i in range(1, nr + 1):
        t = i / nr
        for j in range(na): a = j / na * 2 * np.pi; r = t * (1 + rng.uniform(-.10, .10)); V.append((sg * (WALL_X + c0 + .36 * r * math.cos(a)), .155 * (1 - t) ** 1.25 - .012 * t + (rng.uniform(-.012, .012) if t < 1 else 0), .30 * r * math.sin(a)))
    F = [(0, 1 + j, 1 + (j + 1) % na) for j in range(na)] + [(1 + i * na + j, 1 + (i + 1) * na + j, 1 + (i + 1) * na + (j + 1) % na, 1 + i * na + (j + 1) % na) for i in range(nr - 1) for j in range(na)]; V = np.array(V); B = Geo().add(V, F, clay_uv(V, F, rng), 'RB_rock_field', .66)
    fl = [i for i, t in enumerate(F) if np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]])[1] < 0]
    for i in fl: B.f[i] = B.f[i][::-1]; B.uv[i] = B.uv[i][::-1]
    W.merge(B); base = Geo().merge(W); solid = lambda k, s: stone(k, s=s, tris=26 if f else 14); kinds = (0, 2, 5, 8, 0, 3); X = lambda k, w: w / st.KINDS[k]['dims'][0]
    def throw(d, z, w, sink, tilt=20.):
        def pick(): k = kinds[int(rng.integers(0, len(kinds)))]; return k, X(k, w), rng.uniform(0, 360), sg * (WALL_X + d + rng.uniform(-.03, .03)), z + rng.uniform(-.03, .03)
        k, s, R, t = seat(base, solid, pick, sink, 5 if f else 3, tilt); q = solid(k, s); base.merge(q, R, t); W.merge(q, R, t, 1., rng.uniform(.66, 1.) * A(1, rng.uniform(.93, 1.), rng.uniform(.84, 1.)))
    for d, z, w in ((.10, -.07, .25), (.13, .10, .19), (.36, .04, .28), (.56, -.07, .21), (.76, .03, .27), (.97, -.06, .24)) if f else ((.11, 0, .30), (.36, .03, .29), (.58, 0, .26), (.78, .02, .28)): throw(d, z, w, .045 if f else .085)
    for d, z, w in ((1.13, .06, .27), (1.28, -.09, .22), (1.33, .13, .19), (1.42, .02, .17), (1.12, -.20, .20), (1.20, .235, .13), (.72, -.245, .14)) if f else ((1.13, .03, .29), (1.30, -.09, .24), (1.38, .10, .20)): throw(d, z, w, .035 if f else .05, 30.)
    if f: W.merge(gravel([(sg * (WALL_X + d), z) for d, z in np.c_[rng.uniform(.45, 1.50, 9), rng.uniform(.17, .29, 9) * rng.choice((-1, 1, 1), 9)]], None, (.025, .070), rng, 12, .3, (.6, .95)))
    return W


def g_gate(lod):
    """Ruined one-bay gate (일각문) between the ends of a fallen clay and stone wall."""
    rng = np.random.default_rng(71); g = Geo(); f = not lod; lo = lod; n = 3 if f else 1; Z = basis((0, 0, 1), (0, 1, 0)); UP = basis((0, 1, 0), (0, 0, 1))
    for sg in (-1, 1): g.merge(wall_end(sg, lod, rng)); g.merge(fit((.36, .23, .36), rng, 0, rot((0, 1, 0), 20 * sg), (sg * .785, .095, 0), .9, kinds=(0, 5), tris=44 if f else 16))
    # posts on their stones; the right one leans in
    y = np.array([.185, .70, 1.35, 2.06]) if f else np.array([.18, 2.06]); lean = {-1: .012, 1: -.040}; PX = lambda sg, h: sg * .785 + lean[sg] * (h - .2) / 1.9 + .008 * math.sin(h * 2.6 + sg)
    for sg in (-1, 1): t = (y - .2) / 1.9; g.merge(pole(np.stack([[PX(sg, h) for h in y], y, .012 * np.sin(t * 3 + sg)], 1), .100 - .014 * t, 9 if f else 6, rng, column=0 if sg < 0 else 1, end=0, rough=.09 if f else 0, scale=.8))
    # lintel let into the posts, its tenons pegged outside; cross beams notched over the post heads; purlins
    P = lambda L, w, h, R, t, **k: g.merge(plank(L, w, h, rng, n=k.pop('n', n), low=k.pop('low', lo), **{q: v for q, v in k.items() if q != 'shade'}), R, t, 1., k.get('shade', 1.)); X = np.eye(3); RZ = lambda a: rot((0, 0, 1), a)
    P(1.52, .110, .150, RZ(-1.) , (-.008, 1.885, 0), column=0, bevel=.014, rough=1.6, warp=.006, scale=.8)
    for sg in (-1, 1):
        x = PX(sg, 1.95)
        if f: P(.27, .045, .095, RZ(-1.), (x + sg * .040, 1.885 - sg * .013, 0), column=1, n=1, low=True); P(.13, .024, .020, UP, (x + sg * .118, 1.885 - sg * .013, 0), column=0, n=1, low=True)
        P(.57, .090, .115, Z @ rot((0, 0, 1), rng.normal(0, .8)), (x, 1.985 + RX(sg * .785) * .7, 0), column=1, bevel=.012, rough=1.5, n=1)
        if f: P(.14, .09, .075, UP, (x, 2.115 + RX(sg * .785), 0), column=0, n=1, low=True)
    m = 3 if f else 2
    for z, y_, r, x0, x1 in ((0, 2.196, .040, -1.31, .97), (-.245 * ROOF_Z, 2.056, .033, -1.27, .90), (.245 * ROOF_Z, 2.056, .033, -1.29, 1.02)):
        xs = np.linspace(x0, x1, m); g.merge(pole(np.array([(x, y_ + RX(x) - .012 * (z != 0) * (x > .8), z) for x in xs]), r, 6 if f else 4, rng, column=int(z == 0), rough=.06 if f else 0, scale=.8, capfan=(.0, .03)))
        for k in range(2 if f else 0): L = rng.uniform(.06, .13); a = k * 2.1; P(L, .024, .014, RZ(rng.normal(-1, 5)), (x1 + L * .4, y_ + RX(x1) + math.sin(a) * r * .5, z + math.cos(a) * r * .5), n=1, low=True, taper=.2, ends=False)          # splinters
    g.merge(gate_roof(lod, rng), None, (0, 0, 0), (1, 1, ROOF_Z))
    # sill let into the post stones; pivot blocks; the last door leaf, off its upper pivot, leaning on the post
    P(1.44, .115, .100, RZ(-.6), (.0, .205, .0), column=1, rough=1.6, bevel=.014); hx, hz = -.630, .066
    if f: P(.17, .10, .055, X, (hx - .005, .270, hz), column=0, n=1, bevel=.008, shade=.85); P(.17, .115, .055, RZ(3), (hx + .010, 1.838, hz), column=0, n=1, bevel=.008, shade=.85)
    D = Geo(); H = 1.50; Q = lambda L, w, h, R, t, **k: D.merge(plank(L, w, h, rng, low=k.pop('low', lo), **{q: v for q, v in k.items() if q != 'shade'}), R, t, 1., k.get('shade', 1.))
    if f:
        D.merge(pole(np.array([(0, -.075, 0), (0, .02, 0), (0, H * .5, 0), (0, H, 0), (0, H + .010, 0), (0, H + .095, 0)]), [.018, .024, .026, .025, .016, .015], 7, rng, column=1, rough=.05, end=0), tint=.9)
        for i, (x, w, L, y_) in enumerate(((.098, .142, H - .02, 0), (.243, .140, H + .005, 0), (.386, .138, 1.02, -.262))): Q(L, w, .024, UP @ rot((0, 1, 0), -2.5 * (i > 1)), (x + .014 * (i > 1), .015 + L / 2 + y_, rng.uniform(-.002, .002) + .004 * (i > 1)), n=1 + (i > 1), column=(i + 1) % 2, rough=2.0, warp=.004, bevel=.005, shade=rng.uniform(.84, 1.), wane=.004)
        for yy, L, a in ((.20, .455, 0), (.76, .46, 1.5), (1.26, .33, -1)): Q(L, .066, .030, RZ(a) @ basis((1, 0, 0), (0, 0, 1)), (L / 2 + .010, yy, -.026), n=1, low=True, column=1, rough=1.4, shade=.88)
        iu, iv, iu1, iv1 = cell('iron', 4); D.merge(tube(np.array([(.405 + .032 * math.sin(t), .80 + .032 * math.cos(t), .022 + .004 * math.cos(t)) for t in np.linspace(0, 6.283, 9)]), .0048, 3, lambda i, j, s: (iu + (iu1 - iu) * min(1, s / .3), iv + (iv1 - iv) * j / 5), 'RB_metal_brass'))
    else: Q(H, .43, .03, UP, (.225, H / 2, 0), n=1, column=0)
    g.merge(D, rot((0, 0, 1), -.9) @ rot((0, 1, 0), 34), (hx, .275, hz))
    if not f: return g
    # fallen tiles and clods, a board leant on the wall, straw rope and a cloth on the right post
    for x, z, yaw, up in ((.36, .20, 34, 1), (.60, .17, -20, 0), (.12, -.20, 152, 1), (.47, -.16, 8, 0)): g.merge(half_tile(.22, .054, rng, 5, .95), rot((0, 1, 0), yaw) @ rot((0, 0, 1), 4 if up else 176), (x, -.002 if up else .046, z))
    g.merge(plank(1.30, .135, .028, rng, n=3, column=0, rough=2.2, bevel=.007, wane=.01), RZ(66) @ basis((1, 0, 0), (0, 0, 1)), (1.11, .60, .268))
    yy = 1.52; cx = PX(1, yy); rr = .0955
    for k in range(2): a = np.linspace(0, 6.283, 9); g.merge(rope(np.stack([cx + np.cos(a) * rr, yy + .021 * k + .010 * np.sin(a + k * 1.4), np.sin(a) * rr], 1), .0112, 3, rng, ends=False))
    g.merge(tie((cx - .055, yy + .02, rr * .92), (-.35, 0, 1), .0112, rng, drop=(.17, .26), n=9, seg=3)); g.merge(streamer((cx + .030, yy + .012, rr * .90), .36, .050, rng, 'RB_cloth_rust', yaw=14, n=5)); return g


def gate(lod):
    """The gate, held to the depth of the original placement."""
    g = g_gate(lod); g.v = [np.clip(v, (-9, -.13, -.330), (9, 9, .330)) for v in g.v]; return g


ALL = dict(ruin_gate=gate, grain_cart=g_cart, cargo_sack=g_sack)
BUDGET = dict(ruin_gate=(6000, 1500), grain_cart=(9000, 2000), cargo_sack=(2000, 300))
AO = dict(grain_cart=dict(reach=.5), cargo_sack=dict(sharp=60), ruin_gate=dict(reach=.45, sharp=45))

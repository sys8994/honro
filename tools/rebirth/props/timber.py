"""Broken gate, grain cart, straw sacks."""
from kit import *
from stonework import lower, streamer, tree_of


# --- straw sack (가마니): two woven mats sewn on three sides, inflated and dropped by the cloth solver ------------------
_pil = {}


def pillow(nx=26, ny=36, w=.60, h=.86):
    """Returns the settled grid (2, ny+1, nx+1, 3) lying flat, long axis z, resting near y = 0. Cached on disk."""
    import pickle; p = f'{WORK}/pillow.pkl'
    if 'g' in _pil: return _pil['g']
    if not os.path.exists(p):
        reset(); V, F = [], []; idx = np.zeros((2, ny + 1, nx + 1), int)
        for s in (0, 1):
            for j in range(ny + 1):
                for i in range(nx + 1):
                    if s and (i in (0, nx) or j in (0, ny)): idx[s, j, i] = idx[0, j, i]; continue
                    idx[s, j, i] = len(V); V.append(((i / nx - .5) * w, (j / ny - .5) * h, .30 + (.012 if s else -.012) * (0 if i in (0, nx) or j in (0, ny) else 1)))
            for j in range(ny):
                for i in range(nx): f = (idx[s, j, i], idx[s, j, i + 1], idx[s, j + 1, i + 1], idx[s, j + 1, i]); F.append(f if s else f[::-1])
        me = bpy.data.meshes.new('p'); me.from_pydata(V, [], F); o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); c = o.modifiers.new('c', 'CLOTH').settings; c.quality = 8; c.mass = .5; c.tension_stiffness = 40; c.compression_stiffness = 25; c.shear_stiffness = 12; c.bending_stiffness = 6; c.use_pressure = True; c.uniform_pressure_force = 90.; c.air_damping = 3; o.modifiers['c'].collision_settings.distance_min = .004
        bpy.ops.mesh.primitive_plane_add(size=6); fl = bpy.context.object; fl.modifiers.new('k', 'COLLISION'); fl.collision.thickness_outer = .004; o.modifiers['c'].point_cache.frame_end = 90
        for f in range(1, 91): bpy.context.scene.frame_set(f)
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.array([v.co for v in ev.vertices]); G = P[idx]; G = np.stack([G[..., 0], G[..., 2], -G[..., 1]], -1); pickle.dump(G, open(p, 'wb')); materials(); print('pillow', G.min((0, 1, 2)), G.max((0, 1, 2)))
    _pil['g'] = pickle.load(open(p, 'rb')); return _pil['g']


def sack(nx, ny, rng, shape=None, tint=1.):
    """Low mesh over the settled grid; uv from the flat pattern on the gamani band; normals from the dense grid."""
    G = pillow(); H, W = G.shape[1] - 1, G.shape[2] - 1; G = G.copy(); G[..., 1] -= G[..., 1].min()
    if shape: G = shape(G)
    g = Geo(); ci = np.round(np.linspace(0, W, nx + 1)).astype(int); cj = np.round(np.linspace(0, H, ny + 1)).astype(int); u0 = rng.uniform(0, 1); y0, y1, _ = FIBRE['gamani']; band_v = lambda t: 1 - (y0 + 3 + (y1 - y0 - 6) * t) / 1024
    for s in (0, 1):
        D = G[s]; N = np.cross(np.gradient(D, axis=0), np.gradient(D, axis=1)); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9; N = -N if s else N
        if ((N * (D - G.reshape(-1, 3).mean(0))).sum(-1)).mean() < 0: N = -N
        V = D[cj][:, ci].reshape(-1, 3); Nn = N[cj][:, ci].reshape(-1, 3); k = nx + 1; F, U, Q = [], [], []
        for j in range(ny):
            for i in range(nx):
                f = (j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i); uv = [(u0 + s * .5 + (cj[b] / H) * .43, band_v(ci[a] / W)) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
                n = np.cross(V[f[1]] - V[f[0]], V[f[3]] - V[f[0]]) @ Nn[f[0]] > 0; f, uv = (f, uv) if n else (f[::-1], uv[::-1]); F.append(f); U.append(uv); Q.append([Nn[q] for q in f])
        g.add(V, F, U, 'RB_thatch_sack', tint, Q)
    return g


def wrap(g, c, u, v, r, n, rng, off=.75, seg=5, knot=True):
    """Cord around a sack in the plane (u, v) through c, pulled tight."""
    T = tree_of(g); c, u, v = (np.asarray(k, float) for k in (c, u, v)); a = np.arange(n) / n * 2 * np.pi; R = np.zeros(n)
    for i in range(n): d = u * math.cos(a[i]) + v * math.sin(a[i]); h = T.ray_cast(tuple(c + d * 2), tuple(-d)); R[i] = 2 - h[3] if h[0] is not None else .1
    P = np.stack([c + (u * math.cos(t) + v * math.sin(t)) * (q + r * off) for t, q in zip(a, R)]); P = np.vstack([P, P[:1]]); o = rope(P, r, seg, rng, ends=False)
    if knot:
        i = int(n * .20); p = P[i]; d = unit(p - c); s = unit(np.cross(d, np.cross(u, v)))
        for sg in (-1, 1): e = p + d * .012; o.merge(rope(spline([e - s * sg * .01, e + s * sg * .03 + d * .02, e + s * sg * .05 - d * .004 + A(0, -.03, 0)], 5), r * .85, 4, rng)); o.merge(straws(np.repeat((e + s * sg * .05 + A(0, -.03, 0))[None], 5, 0), np.array([s * sg * .5 + A(0, -.6, 0) + rng.normal(0, .3, 3) for _ in range(5)]), .05, rng, w=.005))
        o.merge(rope(np.array([p - s * .022, p + d * .018, p + s * .022]), r * 1.25, 5, rng))
    return o


def tufts(g, pts, dirs, L, rng, **k): return g.merge(straws(np.array(pts), np.array(dirs), L, rng, **k))


def g_sack(lod):
    rng = np.random.default_rng(61)
    def stand(G):          # stand the filled sack on its closed end; belly sinks, mouth gathers
        P = G.copy(); L = P[..., 2]; t = (L - L.min()) / (L.max() - L.min()); x = P[..., 0]; d = P[..., 1] - (P[..., 1].max() + P[..., 1].min()) / 2; w = np.interp(t, (0, .08, .35, .7, .88, .95, 1), (.98, 1.08, 1.13, .98, .66, .50, .60)); dd = np.interp(t, (0, .08, .35, .7, .88, .95, 1), (1.05, 1.16, 1.22, 1.02, .72, .60, .62)); y = np.interp(t, (0, .06, .12, .20, .30, 1), (.004, .0, .006, .040, .110, .565))
        x = x + np.where(t > .8, (t - .8) * .22, 0) + .015 * np.sin(t * 5); return np.stack([x * w, y, d * dd + .02 * np.sin(t * 4) - np.where(t > .85, (t - .85) * .30, 0)], -1)
    g = sack(13 if not lod else 5, 18 if not lod else 6, rng, stand); g.v = [v * (.80, .95, 1.0) for v in g.v]
    if lod: return g
    body = Geo().merge(g); g.merge(wrap(body, (.0, .27, .0), (1, 0, 0), (0, 0, 1), .0085, 22, rng, seg=4)); g.merge(wrap(body, (.035, .485, -.01), (1, 0, 0), (0, 0, 1), .0105, 14, rng, seg=4))
    top = body.verts(); top = top[top[:, 1] > top[:, 1].max() - .03]; pick = top[rng.integers(0, len(top), 34)]; tufts(g, pick - (0, .012, 0), [unit(p - A(.03, .30, -.03)) + rng.normal(0, .25, 3) + A(0, .5, 0) for p in pick], .055, rng, w=.006)
    low = body.verts(); low = low[(low[:, 1] > .05) & (low[:, 1] < .5)]; pick = low[rng.integers(0, len(low), 16)]; tufts(g, pick, [unit(p * (1, 0, 1)) * .5 + A(0, -.2, 0) + rng.normal(0, .4, 3) for p in pick], .045, rng, w=.005); g.v = [np.minimum(v, (9, 9, .225)) for v in g.v]; return g


# --- cart -----------------------------------------------------------------------------------------------------------
def wheel(rng, lod, R=.45, spokes=12):
    """Joined oxcart wheel around the x axis: felloes, spokes, hub, iron tyre nails."""
    g = Geo(); f = not lod; nf = 6
    for i in range(nf):      # felloe segments: short arcs with visible joints
        m = 5 if f else 2; a = np.linspace(i / nf * 2 * np.pi + .012, (i + 1) / nf * 2 * np.pi - .012, m + 1); V, F, U = [], [], []; S = 1 / WOOD_M; u0 = rng.uniform(.01, .30) + (.375 if i % 2 else 0); v0 = rng.uniform(0, 1); r0, r1 = R - .078, R + rng.uniform(-.003, .001); w = .032
        ring = [(-w, r0), (-w, r1 - .006), (-w + .008, r1), (w - .008, r1), (w, r1 - .006), (w, r0)] if f else [(-w, r0), (-w, r1), (w, r1), (w, r0)]; k = len(ring); per = np.r_[0, np.cumsum([math.hypot(ring[(q + 1) % k][0] - ring[q][0], ring[(q + 1) % k][1] - ring[q][1]) for q in range(k)])]
        for t in a: V += [(x + rng.normal(0, .0008), math.sin(t) * r, math.cos(t) * r) for x, r in ring]
        for q in range(m):
            for j in range(k): F.append((q * k + j, q * k + (j + 1) % k, (q + 1) * k + (j + 1) % k, (q + 1) * k + j)); vv = lambda t: v0 + t * R * S; U.append([(u0 + per[j] * S * .3, vv(a[q])), (u0 + per[j + 1] * S * .3, vv(a[q])), (u0 + per[j + 1] * S * .3, vv(a[q + 1])), (u0 + per[j] * S * .3, vv(a[q + 1]))])
        for q in (0, m): F.append(tuple(q * k + j for j in range(k))[::1 if q else -1]); U.append([(.8 + .1 * V[q * k + j][0], .1 + V[q * k + j][1] * .2) for j in range(k)])
        g.merge(orient(Geo().add(np.array(V), F, U, 'RB_wood_old', rng.uniform(.85, 1))))
    for i in range(spokes if f else spokes // 2):
        if f and i == 7: continue           # one spoke has gone
        a = (i + .5) / (spokes if f else spokes // 2) * 2 * np.pi; L = R - .078 - .075 + .02; g.merge(plank(L, .040, .028, rng, n=1, column=1, low=True, taper=.82, ends=False, rough=.6), basis((0, math.sin(a), math.cos(a)), (1, 0, 0)), A(0, math.sin(a), math.cos(a)) * (.070 + L / 2), 1., rng.uniform(.8, .95))
    P = [(x, 0, 0) for x in ((-.085, -.075, -.045, -.030, .030, .045, .075, .085) if f else (-.085, .085))]; g.merge(pole(np.array(P), [.050, .058, .062, .082, .082, .062, .058, .050] if f else .075, 10 if f else 6, rng, column=1, end=1, rough=.02)); return g


def g_cart(lod):
    rng = np.random.default_rng(67); g = Geo(); f = not lod; n = 4 if f else 1; Lz = 1.86
    B = lambda *c, **k: g.merge(plank(c[0], c[1], c[2], rng, n=k.pop('n', n), low=not f, **{q: v for q, v in k.items() if q in ('column', 'taper', 'rough', 'bevel', 'warp', 'wane', 'end', 'tint')}), k['R'], k['t'], 1., k.get('shade', 1.))
    ALONG = basis((0, 0, 1), (0, 1, 0)); ACROSS = np.eye(3)
    for i, x in enumerate(np.linspace(-.57, .57, 7)): B(Lz + rng.uniform(-.03, .03), .178 + rng.uniform(-.006, .004), .036, R=ALONG, t=(x, .490 + rng.uniform(-.003, .003), rng.uniform(-.01, .01)), column=i % 2, warp=.004, shade=rng.uniform(.80, 1.))
    for z in (-.72, -.05, .62): B(1.34, .075, .07, R=ACROSS, t=(0, .435, z), column=1, shade=.75)
    for sg in (-1, 1): B(1.90, .075, .085, R=ALONG, t=(sg * .50, .405, 0), column=1, shade=.75)
    slope = {(1, 2): (.02, .06)}
    for sg in (-1, 1):       # raves: three boards a side, the last one on the left has slipped
        for i, y in enumerate((.595, .755, .935)):
            slip = sg < 0 and i == 2; Rb = basis((0, 0, 1), (sg, 0, 0)); Rb = rot((1, 0, 0), 5.5) @ Rb if slip else Rb; B(Lz - (.14 if slip else rng.uniform(0, .05)), .150 if i < 2 else .165, .030, R=Rb, t=(sg * (.648 if not slip else .640), y - (.03 if slip else 0), rng.uniform(-.01, .01) + (.05 if slip else 0)), column=(i + (sg > 0)) % 2, warp=.004, shade=rng.uniform(.82, 1.), rough=1.2)
        for z in (-.795, .60): B(.61, .085, .055, R=basis((0, 1, 0), (sg, 0, 0)), t=(sg * .692, .728, z), column=1, n=2 if f else 1, shade=.78)
    for i, x in enumerate(np.linspace(-.57, .57, 7)):   # headboard
        if i == 5: B(.30, .17, .028, R=basis((0, 1, 0), (0, 0, 1)), t=(x, .655, .905), column=0, n=2, shade=.86, rough=2.); continue
        B(.455 + rng.uniform(-.03, .03), .176, .030, R=rot((0, 0, 1), rng.normal(0, .5)) @ basis((0, 1, 0), (0, 0, 1)), t=(x, .728, .908 + rng.uniform(-.003, .003)), column=(i + 1) % 2, n=2 if f else 1, shade=rng.uniform(.82, 1.))
    B(1.30, .06, .04, R=basis((1, 0, 0), (0, 0, 1)), t=(0, .86, .940), column=1, shade=.8)
    for sg in (-1, 1):       # shafts run out and down to the ground
        q = spline([(sg * .505, .455, -.60), (sg * .492, .400, -.95), (sg * .475, .205, -1.32), (sg * .470, .028, -1.655)], 9 if f else 3); g.merge(pole(q, np.linspace(.047, .038, len(q)), 9 if f else 5, rng, column=1, end=1, rough=.05, capfan=(0, .01)), tint=.86)
    g.merge(pole(np.array([(-.80, .449, .22), (-.3, .449, .22), (.3, .449, .22), (.80, .449, .22)]), [.034, .042, .042, .034], 8 if f else 5, rng, column=0, end=0), tint=.8)
    g.merge(wheel(rng, lod), rot((0, 0, 1), -2.2) @ rot((1, 0, 0), 10), (.728, .449, .22)); g.merge(wheel(rng, lod), rot((0, 1, 0), 20) @ rot((0, 0, 1), 90 + 1.4), (-.780, .046, -.48))
    for i, (x, y, z, yaw, tilt, s) in enumerate(((.235, .507, .30, 3, 0, (.96, .92, 1.02)), (-.265, .507, .22, -5, 0, (1.0, .95, 1.0)), (-.02, .745, .10, 12, 4, (.95, .85, .98)))):
        k = sack(9 if f else 3, 13 if f else 4, np.random.default_rng(90 + i), tint=(1., .92, .97)[i]); body = Geo().merge(k)
        if f:
            h = body.bbox()[1][1] / 2
            for zz in (-.20, .19): k.merge(wrap(body, (0, h, zz), (1, 0, 0), (0, 1, 0), .0085, 16, rng, seg=4, knot=zz > 0))
            V = body.verts(); e = V[np.abs(V[:, 2]) > .385]; pick = e[rng.integers(0, len(e), 20)]; tufts(k, pick, [A(rng.normal(0, .35), rng.normal(0, .3), np.sign(p[2])) for p in pick], .05, rng, w=.006)
        g.merge(k, rot((0, 1, 0), yaw) @ rot((1, 0, 0), tilt), (x, y, z), np.array(s) * (.90, .92, .98))
    if f:
        g.merge(rope(spline([(-.70, .52, -.62), (-.72, .47, -.70), (-.69, .30, -.74), (-.76, .10, -.80), (-.80, .012, -.92), (-.66, .012, -1.05), (-.52, .012, -.98), (-.60, .012, -.86)], 26), .011, 5, rng)); tufts(g, np.stack([rng.uniform(-1., .6, 40), np.full(40, .006), rng.uniform(-1.5, .8, 40)], 1), np.stack([rng.normal(0, 1, 40), np.full(40, .05), rng.normal(0, 1, 40)], 1), .13, rng, w=.005, bend=.02)
    g.v = [np.maximum(v, (-9, -.028, -9)) for v in g.v]; return g


# --- gate -----------------------------------------------------------------------------------------------------------
def half_tile(L, r, rng, segs=4, tint=1.):
    """Cover tile lying along z, open side down; both faces so that fallen ones read from any side."""
    from shrine import tile_uv
    uv = tile_uv(rng, .17, L); a = np.linspace(0, np.pi, segs + 1); m = segs + 1; V = np.array([(math.cos(q) * k, math.sin(q) * k * .9, z) for z, k in ((-L / 2, r * .9), (L / 2, r)) for q in a]); F = [(j, m + j, m + j + 1, j + 1) for j in range(segs)]; U = [[(uv((k % m) / segs, k // m)) for k in q] for q in F]
    if np.cross(V[F[1][1]] - V[F[1][0]], V[F[1][2]] - V[F[1][0]])[1] < 0: F = [q[::-1] for q in F]; U = [q[::-1] for q in U]
    return Geo().add(V, F, U, 'RB_ceramic_giwa', tint).add(V * (.92, .90, 1), [q[::-1] for q in F], [q[::-1] for q in U], 'RB_ceramic_giwa', tint * .8)


def gate_roof(lod, rng):
    """What is left of the little tiled roof: whole over the left post, fallen in towards the right."""
    from shrine import tile_uv
    f = not lod; g = Geo(); top = lambda x: 2.352 - .028 * max(0, x + .9) - .012 * math.sin(x * 3); bed = lambda x, s, sg, up=0.: A(x, top(x) - .150 * max(s, 0.) ** .85 + up, sg * (.012 + .285 * s)); X = np.arange(-1.30, .56, .172); nc = 2 if f else 1; m = 5 if f else 3; gone = lambda x: rng.random() < smooth_(-.25, .55, x)
    for sg in (-1, 1):
        for i, x in enumerate(X):
            for k in range(nc):
                if gone(x): continue
                dx, sl = rng.normal(0, .004, 2) * (1 + 3 * (x > -.2)); s0, s1 = k / nc - .02 + sl, (k + 1) / nc + .03 + sl; uv = tile_uv(rng, .17, .18); an = np.linspace(-.05, np.pi + .05, m); V = np.array([bed(x + dx + math.cos(q) * r, s, sg, math.sin(q) * r * .9 + .004) for s, r in ((s0, .044), (s1, .050)) for q in an]); F = [(j, j + 1, m + j + 1, m + j) for j in range(m - 1)]; U = [[uv((q % m) / (m - 1), q // m) for q in t] for t in F]; w = 1 if len(F) > 2 else 0
                if np.cross(V[F[w][1]] - V[F[w][0]], V[F[w][2]] - V[F[w][0]])[1] < 0: F = [q[::-1] for q in F]; U = [q[::-1] for q in U]
                tt = rng.uniform(.75, 1.); g.add(V, F, U, 'RB_ceramic_giwa', tt)
                if k == nc - 1 and f:
                    u0, v0, u1, v1 = cell('tail', 2); um = u0 + (u1 - u0) * 256 / 384; n = 8; b = np.arange(n) / n * 2 * np.pi; c = bed(x + dx, s1, sg, .018) + (0, 0, sg * .003); fc = tuple(range(n))[::sg]; g.add(np.array([c + A(math.cos(q) * .051, math.sin(q) * .051, 0) for q in b]), [fc], [[((u0 + um) / 2 + (um - u0) * .49 * math.cos(b[q]), (v0 + v1) / 2 + (v1 - v0) * .49 * math.sin(b[q])) for q in fc]], 'RB_ceramic_giwa', tt)
            if i == len(X) - 1: continue
            for k in range(nc):
                if gone(x + .05): continue
                x1 = X[i + 1]; xs = (x, (x + x1) / 2, x1) if f else (x, x1); s0, s1 = k / nc, (k + 1) / nc + .02; uv = tile_uv(rng, .19, .18); q = len(xs); dip = (0, -.022, 0) if f else (-.01, -.01); V = np.array([bed(p, s, sg, d + (.012 if s == s1 else 0)) for s in (s0, s1) for p, d in zip(xs, dip)] + [bed(p, s1, sg, d - .008) for p, d in zip(xs, dip)]); F = [(r * q + j, r * q + j + 1, (r + 1) * q + j + 1, (r + 1) * q + j) for r in range(2 if f else 1) for j in range(q - 1)]; U = [[uv((t % q) / (q - 1), min(1, t // q)) for t in p] for p in F]
                if np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])[1] < 0: F = [p[::-1] for p in F]; U = [p[::-1] for p in U]
                g.add(V, F, U, 'RB_ceramic_giwa', rng.uniform(.62, .85))
        # clay bed and boards under the tiles, torn off to the right
        n = 7 if f else 2; xs = np.linspace(-1.33, .30, n + 1); u0, v0, u1, v1 = cell('dark', 8)
        for up, mat, tint, flip in ((-.030, 'RB_ceramic_giwa', 1., 1), (-.046, 'RB_wood_dark', .85, -1)):
            V = np.array([bed(x + (rng.uniform(-.06, .10) if i == n else 0), s, sg, up) for i, x in enumerate(xs) for s in (0, .5, .97)]); F = [(i * 3 + j, i * 3 + 3 + j, i * 3 + 4 + j, i * 3 + 1 + j) for i in range(n) for j in range(2)]; ny = np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])[1]; F = F if ny * flip > 0 else [q[::-1] for q in F]; g.add(V, F, [[(u0 + (u1 - u0) * (k // 3) / n, v0 + (v1 - v0) * (k % 3) / 2) if flip > 0 else (.03 + (k % 3) * .12, V[k][0] / WOOD_M) for k in q] for q in F], mat, tint)
    seg = 7 if f else 2; xs = np.linspace(-1.36, .08, seg + 1)          # ridge courses
    for i in range(seg):
        a, b = xs[i], xs[i + 1] + .004
        for y, w, h in (((-.020, .072, .034), (.012, .062, .028)) if f else ((-.02, .07, .06),)): uv = tile_uv(rng, .2, .12); d = rng.normal(0, .003); V = np.array([(x, top(x) + y + d + e * h, z * w) for x in (a, b) for z, e in ((-1, 0), (-1, 1), (1, 1), (1, 0))]); F = [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (0, 1, 2, 3), (4, 5, 6, 7)]; g.merge(orient(Geo().add(V, F, [[uv(k // 4, (k % 4) / 3) for k in q] for q in F], 'RB_ceramic_giwa', rng.uniform(.75, 1.))))
        if i < seg - 1 or not f: g.merge(half_tile(b - a, .054, rng, 4 if f else 2, rng.uniform(.8, 1.)), basis((0, 0, -1), (0, 1, 0)) @ np.eye(3), ((a + b) / 2, top((a + b) / 2) + .034, 0))
    return g


def lay(pile, s, sink): s.move((0, 2., 0)); return s.move((0, lower(pile, s, sink), 0))


def smooth_(a, b, x): t = min(1., max(0., (x - a) / (b - a))); return t * t * (3 - 2 * t)


def g_gate(lod):
    """Ruined one-bay gate (일각문) between the ends of a fallen field-stone wall."""
    rng = np.random.default_rng(71); g = Geo(); f = not lod
    for sg in (-1, 1):       # wall ends stepping down from the posts: big stones, chinked with small ones
        W = Geo()
        for x, y, w, h in ((sg * 1.50, .28, .92, .46), (sg * 1.28, .74, .50, .34)): W.merge(block((w, h, .20), rng, n=(1, 1, 1), rough=.02, bevel=.03, tint=.34), None, (x, y, 0))
        for y, x0, x1, m, hh in ((.145, .965, 2.42, 4, .31), (.420, .975, 2.17, 3, .30), (.680, .985, 1.86, 2, .29), (.930, 1.00, 1.60, 2 if sg < 0 else 1, .27), (1.150, 1.02, 1.38, 1, .23)):
            w = (x1 - x0) / m
            for i in range(m):
                x = x0 + (i + .5) * w; W.merge(stone(int(rng.choice((0, 1, 3, 5, 6, 4))), 3 if f else 4, (w * rng.uniform(1.06, 1.2), hh * rng.uniform(1.08, 1.24), .54 * rng.uniform(.94, 1.06)), rot((0, 1, 0), rng.choice((0, 180)) + rng.normal(0, 6)) @ rot((0, 0, 1), rng.normal(0, 4)), (sg * x, y + rng.uniform(-.015, .015), rng.uniform(-.015, .015)), rng.uniform(.88, 1.08)))
        base = Geo().merge(W)
        for i in range(13 if f else 0):       # rubble that rolled down and came to rest on the steps
            q = rng.uniform(.09, .18); W.merge(lay(base, stone(int(rng.integers(0, 7)), 4, (q * 1.25, q * .8, q), rot((0, 1, 0), rng.uniform(0, 360)), (sg * rng.uniform(1.05, 2.36), 0, rng.uniform(-.15, .15)), rng.uniform(.85, 1.1)), .035))
        for i in range(5 if f else 0): q = rng.uniform(.07, .13); g.merge(stone(i, 4, (q * 1.25, q * .8, q), rot((0, 1, 0), 70 * i), (sg * rng.uniform(1.0, 2.3), q * .22, rng.choice((-1, 1)) * rng.uniform(.22, .25)), rng.uniform(.85, 1.1)))
        g.merge(W)
        g.merge(block((.36, .22, .38), rng, n=(1, 1, 1), rough=.02, bevel=.03), rot((0, 1, 0), rng.normal(0, 5)), (sg * .775, .105, 0))
    y = np.array([.20, .45, .80, 1.2, 1.6, 1.95, 2.20]) if f else np.array([.2, 2.2])
    for sg, lean in ((-1, .015), (1, -.050)): t = (y - .2) / 2.; g.merge(pole(np.stack([sg * .785 + lean * t + .010 * np.sin(t * 5 + sg), y, .016 * np.sin(t * 3 + sg)], 1), .104 - .016 * t, 12 if f else 6, rng, column=0 if sg < 0 else 1, end=0, rough=.09 if f else 0, scale=.8))
    n = 5 if f else 1; lo = not f
    g.merge(plank(1.86, .165, .115, rng, n=n, column=0, low=lo, bevel=.016, rough=1.8, warp=.006, scale=.8), rot((0, 0, 1), -1.5) @ basis((1, 0, 0), (0, 0, 1)), (.0, 2.035, 0))          # head beam
    if f: g.merge(plank(2.02, .085, .085, rng, n=n, column=1, bevel=.012, rough=1.8, warp=.006), rot((0, 0, 1), -1.3), (-.20, 2.255, 0))      # ridge support, snapped at the right
    for sz in (-1, 1): g.merge(plank(1.84 if sz < 0 else 2.18, .055, .060, rng, n=n, column=1, low=lo, bevel=.010, rough=1.8, warp=.006), rot((0, 0, 1), -1.2) @ rot((0, 1, 0), .8 * sz), (-.33 if sz < 0 else -.18, 2.165, sz * .205))
    if f:
        for x in (-1.02, -.785, -.52, -.26, .0, .27, .56, .74):      # cross arms and rafters; the bare ones stand out on the right
            for sz in (-1, 1):
                if x > .5 and sz > 0: continue
                L = rng.uniform(.29, .32); g.merge(plank(L, .036, .034, rng, n=1, column=1, low=True, rough=.8), basis((0, -.47, sz), (1, 0, 0)), (x + rng.normal(0, .008), 2.262 - .026 * max(0, x + .9), sz * .150))
        for i in range(6): z = rng.uniform(-.04, .04); L = rng.uniform(.08, .20); g.merge(plank(L, .034, .022, rng, n=1, column=0, low=True, taper=.2, ends=False), rot((0, 0, 1), rng.normal(0, 5)), (.80 + L * .35, 2.232 + rng.uniform(-.03, .03), z))
    g.merge(gate_roof(lod, rng))
    # threshold, and the one door leaf that still hangs from the left post
    g.merge(plank(1.46, .11, .10, rng, n=n, column=1, low=lo, rough=1.6, bevel=.014), rot((0, 0, 1), -.8), (.01, .150, .0))
    D = Geo(); xs = (0., .150, .296) if f else (.15,)
    for i, x in enumerate(xs): L = (1.70, 1.71, 1.38)[i] if f else 1.62; D.merge(plank(L, .144 if f else .44, .026, rng, n=3 if f else 1, column=i % 2, low=lo, rough=1.8, warp=.004, bevel=.005), basis((0, 1, 0), (0, 0, 1)), (x + .075, L / 2, rng.uniform(-.002, .002)), 1., rng.uniform(.85, 1.))
    if f:
        for yy, L in ((.22, .475), (.82, .46), (1.44, .31)): D.merge(plank(L, .070, .032, rng, n=2, column=1, rough=1.2), basis((1, 0, 0), (0, 0, 1)), (L / 2 + .005, yy, .030), 1., .9)
    g.merge(D, rot((0, 0, 1), -2.4) @ rot((0, 1, 0), -36), (-.665, .225, .030))
    if not f: return g
    for x, z, yaw, tilt in ((.42, .19, 34, 0), (.62, .20, 12, 172), (.16, -.19, 152, 4), (.52, -.17, 8, 176)): g.merge(half_tile(.25, .056, rng, 4, .95), rot((0, 1, 0), yaw) @ rot((0, 0, 1), tilt), (x, .003 if tilt < 90 else .050, z))
    g.merge(plank(1.32, .135, .028, rng, n=4, column=0, rough=2.2, bevel=.007, wane=.01), rot((0, 0, 1), 68) @ basis((1, 0, 0), (0, 0, 1)), (1.035, .63, .285))          # board leant on the wall
    for yy in (1.60, 1.624, 1.648): k = np.linspace(0, 6.283, 11); g.merge(rope(np.stack([.752 + np.cos(k) * .100, yy + .008 * np.sin(k + yy * 90), np.sin(k) * .100], 1), .0115, 4, rng, ends=False))
    P = spline([(.700, 1.62, .098), (.690, 1.50, .125), (.715, 1.28, .112), (.700, 1.10, .118)], 9); g.merge(rope(P, .0115, 5, rng)); tufts(g, np.repeat(P[-1:], 12, 0), [A(rng.normal(0, .25), -1, rng.normal(0, .25)) for _ in range(12)], .10, rng)
    g.merge(streamer((.800, 1.615, .100), .34, .045, rng, 'RB_cloth_rust', yaw=20, n=8)); return g


ALL = dict(ruin_gate=g_gate, grain_cart=g_cart, cargo_sack=g_sack)
BUDGET = dict(ruin_gate=(6000, 1500), grain_cart=(9000, 2000), cargo_sack=(2000, 300))
AO = dict(grain_cart=dict(reach=.5), cargo_sack=dict(sharp=180), ruin_gate=dict(reach=.45, sharp=45))

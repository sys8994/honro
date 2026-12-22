"""drywall_v1..3 (walls.py), stepstone_v1..3, pebbles_v1..3 on one atlas: python rocks_field.py [size]   -> tmp/field_done.blend, material RB_rock_field"""
from walls import *
LEAF = 6                                          # leaf patterns on the atlas


rot = turn


def rounded(g, c, half, R, rr, r, facets=5, cut=(.78, .95), warp=None):
    """irregular rounded stone in its own window of the grid: (slices, distance)"""
    half = np.asarray(half, float); ext = np.abs(R) @ half + .04; a = np.maximum(((c - ext - g.lo) / g.h).astype(int), 0); b = np.minimum(((c + ext - g.lo) / g.h).astype(int) + 2, g.shape)
    if (a >= b).any(): return None
    s = tuple(slice(i, j) for i, j in zip(a, b)); p = np.stack(np.broadcast_arrays(g.X[a[0]:b[0]] - c[0], g.Y[:, a[1]:b[1]] - c[1], g.Z[:, :, a[2]:b[2]] - c[2]), -1) @ R; rr = min(rr, half.min() * .96); q = np.abs(p) - (half - rr); d = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - rr
    for _ in range(facets):                       # worn planar faces and knocked off corners
        n = r.normal(0, 1, 3) / half ** .5; n /= np.linalg.norm(n); d = smax(d, p @ n - np.linalg.norm(n * half) * r.uniform(*cut), min(.030, half.min() * .55))
    return s, (d + (warp[s] if warp is not None else 0)).astype(np.float32)


class Mass:
    """union of stones that remembers which stone is nearest"""
    def __init__(s, g): s.g, s.f, s.id, s.n = g, g.full(9.), np.zeros(g.shape, np.int16), 0
    def add(s, w):
        if w is None: return
        sl, d = w; s.n += 1; m = d < s.f[sl]; s.id[sl] = np.where(m, s.n, s.id[sl]); s.f[sl] = np.minimum(s.f[sl], d)
    def ids(s, P): q = np.clip(np.round((P - s.g.lo) / s.g.h).astype(int), 0, np.array(s.g.shape) - 1); return s.id[tuple(q.T)].astype(int) % 400


# ------------------------------------------------------------------ small stones
def stepstone(v):
    """broken flat stones: one or two straight fracture edges, the rest worn; the middle is hollowed and polished by feet"""
    r = np.random.default_rng([41, 52, 63][v]); g = Grid((-.36, -.32, -.115), (.36, .32, .095), .0058); f = g.full(-9.)
    sides = [[(8, .225, 1), (74, .195, 0), (128, .230, 0), (197, .265, 1), (268, .185, 0), (318, .250, 0)], [(20, .205, 0), (95, .200, 1), (150, .220, 0), (215, .205, 0), (262, .215, 0), (305, .222, 1), (345, .215, 0)], [(-12, .290, 0), (52, .185, 1), (100, .160, 0), (171, .285, 1), (232, .200, 0), (284, .165, 0)]][v]      # direction, distance, fresh break
    for a, d, sharp in sides: t = math.radians(a); n = np.array([math.cos(t), math.sin(t), r.uniform(.02, .10) if sharp else r.uniform(.12, .38)]); n /= np.linalg.norm(n); f = smax(f, g.plane(n, d) + (0 if sharp else g.noise(.16, 405 + int(a) % 50, .007)), .010 if sharp else .045)
    c = [(.02, .0), (-.02, .01), (.03, -.01)][v]; rr = np.hypot((g.X - c[0]) / [.24, .20, .27][v], (g.Y - c[1]) / [.18, .19, .15][v]); lam = [.0, .010, .0][v] * smooth(g.X * .6 + g.Y + .05 + g.noise(.12, 407 + v, .02), -.004, .010)
    top = g.Z - [.050, .046, .054][v] - g.noise(.26, 400 + v, .0050) + .009 * np.exp(-rr ** 2 * 1.4) + lam + .10 * (g.X * r.normal(0, .3) + g.Y * r.normal(0, .3)) + .010 * smooth(f, -.07, -.005); f = smax(f + g.noise(.10, 410 + v, .004), top, .014)
    if v == 1: f = joint(g, f)                   # one is cracked through
    st = Stone(f'stepstone_v{v + 1}', g, f, side=[30, 140, 260][v], lichen=[.30, .45, .15][v], warm=[.3, .5, .9][v], disp_seed=70 + v, tone=[(121, 119, 115), (112, 110, 106), (127, 117, 103)][v], coarse=2, box=.05, damp=1., splash=.8, fine=.6); st.worn = c, [.24, .20, .27][v], [.18, .19, .15][v]; st.relief([('rock_boulder_dry', 71 + v, .7, .006), ('rock_face_04', 70 + v, .6, .006)], fade=(-.10, -.06)).moss([-.10, .04, -.12][v], st.o['side'], 420 + v, thick=.35); return st.finish()


def paint_step(st, tx, m, dens, seed):
    """polished light middle, dark damp rim (1.9: the whole stone lies in the damp zone of paint_stone)"""
    C, N, S, R, A, H = paint_stone(st, tx, m, dens, seed); P = tx.P[m]; c, a, b = st.worn; r = np.hypot((P[:, 0] - c[0]) / a, (P[:, 1] - c[1]) / b) + .22 * (Noise(seed + 30).fbm(P + 7, 7., 3) - .5) * 2; up = smooth(N[:, 2], .6, .92); k = (1 - smooth(r, .35, .95)) * up; rim = np.maximum(smooth(r, .80, 1.20), 1 - up)
    C = 1.9 * C * (1 + .16 * k - .40 * rim)[:, None] * np.where(rim[:, None] > 0, 1 - rim[:, None] * np.array([.0, .02, .06]), 1); return C, N, S * (1 - .55 * k)[:, None], R - .22 * k - .06 * rim, A, H


def joint(g, f):
    import shapes
    return shapes.joint(g, f, shapes.direction(62, 4), .02, .0055, .034, .004, g.noise(.12, 440, .008))


def pebbles(v):
    """a loose cluster: two or three fist sized stones that stand clear of the ground, smaller ones gathered at their feet. The engine sinks the patch by 12 mm"""
    r = np.random.default_rng([71, 82, 93][v]); g = Grid((-.33, -.33, -.045), (.33, .33, .090), .0044); m = Mass(g); pts = []; w = g.noise(.035, 450 + v, .0016); N = [11, 13, 14][v]; a0 = r.uniform(0, 6.28); hub = np.array([[math.cos(a0 + k * 2.3), math.sin(a0 + k * 2.3)] for k in range(3)]) * r.uniform(.05, .16, (3, 1))
    nb = [2, 3, 3][v]; sizes = np.sort(np.concatenate([r.uniform(.036, .046, nb), r.uniform(.018, .028, 4), r.uniform(.011, .0165, N - 4 - nb)]))[::-1]
    for s in sizes:
        for _ in range(300):                      # small ones gather around the big ones
            c = hub[r.integers(3)] + r.normal(0, .060, 2) if len(pts) < 3 or r.random() < .82 else r.uniform(-.24, .24, 2)
            if np.abs(c).max() < .27 and all(np.hypot(*(c - q[:2])) > (s + q[2]) * .95 for q in pts): break
        big = s > .03; half = s * np.array([r.uniform(.95, 1.25), r.uniform(.75, .95), r.uniform(.62, .80)]); pts.append((*c, s)); m.add(rounded(g, np.array([*c, .012 + half[2] * r.uniform(.25, .45)]), half, rot(r, .35) if big else rot(r, .8), s * (.40 if r.random() < .5 else .70), r, 7 if big else 5, (.74, .95), w * min(1, s / .02)))
    st = Stone(f'pebbles_v{v + 1}', g, m.f, side=0, lichen=.10, warm=.4, disp_seed=80, tone=[(126, 121, 113), (121, 117, 110), (125, 117, 106)][v], crumbs=0., coarse=1, box=.05, splash=.35, damp=.5, fine=.25, tones=[(1.08, 1.08, 1.08), (1.22, 1.06, .80), (.72, .73, .76), (.98, .90, .78), (1.30, 1.27, 1.20), (.76, .66, .56)]); st.ids = m.ids; st.moss(-3., 0, 460 + v); return st.finish()


# ------------------------------------------------------------------ leaves on the soil bank
def leaf_sheet():
    """one flat pattern per leaf; packed with the stones so that it shares their atlas"""
    V, F = [], []; r = np.random.default_rng(3); prof = [(0, .02), (.14, .30), (.38, .50), (.62, .46), (.84, .24), (1, .02)]
    for i in range(LEAF):
        b = len(V); W = [.52, .56, .50, .62, .58, .54][i]
        for t, w in prof: V += [(i * .2 - w * W * .115, t * .115, 9), (i * .2, t * .115, 9), (i * .2 + w * W * .115, t * .115, 9)]
        for k in range(len(prof) - 1):
            for j in (0, 1): a = b + 3 * k + j; F += [(a, a + 1, a + 4), (a, a + 4, a + 3)]
    return mesh('leaves__lod0', np.array(V, np.float32), np.array(F))


def paint_leaf(st, tx, m, dens, seed):
    """photo leaves laid into the patterns"""
    P = tx.P[m]; k = np.clip(np.round(P[:, 0] / .2).astype(int), 0, LEAF - 1); u = (P[:, 0] - k * .2) / .115; v = P[:, 1] / .115; C = np.zeros((len(P), 3), np.float32); import json; a = np.asarray(Image.open(TMP + '/cover_color.png'), np.float32) / 255; reg = json.load(open(TMP + '/cover_regions.json')); c = lin(a[..., :3])
    for i, name in enumerate(('leaf0', 'leaf6', 'leaf2', 'leaf17', 'leaf3', 'leaf9')):
        q = k == i; x0, y0, x1, y1 = reg[name][:4]; asp = reg[name][4]; W = [.52, .56, .50, .62, .58, .54][i]; uu = x0 + (x1 - x0) * np.clip(.5 + u[q] / W * .92, .03, .97); vv = y0 + (y1 - y0) * np.clip(.10 + .86 * v[q], 0, 1); C[q] = photo.bilinear(c, uu, 1 - vv)
    n = Noise(9).fbm(P * 1. + 3, 60., 3); N = np.tile(np.array([0, 0, 1.], np.float32), (len(P), 1)); C = C * (.62 + .35 * n)[:, None]; rib = np.exp(-(u / .018) ** 2); return np.clip(C * (1 + .25 * rib)[:, None], .012, .5), N, np.zeros_like(C), np.full(len(P), .82, np.float32), np.ones(len(P), np.float32), .0006 * rib + .0009 * n


def scatter(st, sheet, n, seed, name):
    """curled leaves lying on the bank"""
    r = np.random.default_rng(seed); SV, SF, SU = arr(sheet); nv = len(SV) // LEAF; nf = len(SF) // LEAF; V, F, U, N = [], [], [], []; g = st.g
    for i in range(n):
        for _ in range(400):
            x, s = r.uniform(-1.2, 1.2), r.choice([-1, 1]); y = s * r.uniform(.20, .27); a, b = int((x - g.lo[0]) / g.h), int((y - g.lo[1]) / g.h); col = st.f[a, b]; k = len(col) - 1 - np.argmax((col < 0)[::-1]); z = g.ax[2][k]
            if -.02 < z < float(st.bank(np.array([x]), np.array([y]))[0]) + .007: break      # on the soil, not on a stone
        else: continue
        l = r.integers(LEAF); q = SV[l * nv:(l + 1) * nv].copy(); q[:, 0] -= l * .2; q[:, 1] -= .0575; q[:, 2] = 0; sc = r.uniform(.62, 1.0); q *= sc; c = r.uniform(4, 15); q[:, 2] = c * q[:, 0] ** 2 + r.uniform(-1, 6) * q[:, 1] ** 2 + r.normal(0, .9) * q[:, 0] * q[:, 1] * 3; e = st.g.normals(st.Gm, np.array([[x, y, z]]))[0]; yaw = r.uniform(0, 6.28); t = np.cross(e, [math.cos(yaw), math.sin(yaw), 0]); t /= np.linalg.norm(t); w = np.cross(t, e); M = np.stack([t, w, e], 1) @ rot(r, .12); p = q @ M.T + [x, y, z + .004]; k = 0
        while g.sample(st.f, p).min() < .004 and k < 20: p[:, 2] += .003; k += 1      # no part of a leaf cuts into soil or stone
        f = SF[l * nf:(l + 1) * nf]; T = p[f - l * nv]; fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); vn = np.zeros_like(p); [np.add.at(vn, (f - l * nv)[:, j], fn) for j in range(3)]; vn /= np.linalg.norm(vn, axis=1, keepdims=True); vn *= np.sign(vn @ e)[:, None]; F.append(f - l * nv + len(V) * nv); V.append(p); N.append(vn); U.append(SU[l * nf:(l + 1) * nf])
    V, F, U, N = np.concatenate(V), np.concatenate(F), np.concatenate(U), np.concatenate(N); T = V[F]; bad = (np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) * N[F].mean(1)).sum(1) < 0; F[bad] = F[bad][:, ::-1]; U[bad] = U[bad][:, ::-1]; o = mesh(name, V, F); o.data.uv_layers.new(name='UVMap'); o.data.uv_layers.active.data.foreach_set('uv', U.astype(np.float32).ravel()); C = np.ones((len(V), 4), np.float32); C[:, :3] = .9; a = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.ravel()); set_normals(o, N); return o


def paint_pebbles(st, tx, m, dens, seed):
    """dry stones: light, because the engine tones small stones down"""
    q = list(paint_stone(st, tx, m, dens, seed)); q[0] = np.clip(q[0] * 1.8, 0, .55); return tuple(q)


def painter(st, tx, m, dens, seed): return (paint_leaf if st.key == 'leaves' else paint_wall if hasattr(st, 'blocks') and not getattr(st, 'far', False) else paint_step if hasattr(st, 'worn') else paint_pebbles if st.key[0] == 'p' else paint_stone)(st, tx, m, dens, seed)


class Sheet: key = 'leaves'; o = {}


def join(a, b):
    """append b to a; normals and colours survive"""
    n = a.name; bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.join(); a.name = a.data.name = n


def main(size=2048):
    rb.reset(); t = time.time(); S_, O = [], []
    for v in range(3): st = Wall(v); o = st.build(8380); V = arr(o)[0]; print(st.key, len(st.blocks), 'stones', len(o.data.polygons), V.min(0).round(3), V.max(0).round(3), '%.0f s' % (time.time() - t), flush=True); S_.append(st); O.append(o)
    ready, dens = far_shells(S_, O, [(2, 480, .045, 2, .42, 12)])
    for fn, tris, k in [(lambda v=v: stepstone(v), 556, 5) for v in range(3)] + [(lambda v=v: pebbles(v), 490, 8) for v in range(3)]:
        st = fn(); o = lod0(st, tris, cut=None, floor={'s': -.085, 'p': -.016}[st.key[0]]); charts(o, k, buried=-9); V = arr(o)[0]; print(st.key, len(o.data.polygons), V.min(0).round(3), V.max(0).round(3), '%.0f s' % (time.time() - t), flush=True); S_.append(st); O.append(o)
    sheet = leaf_sheet(); seams(sheet, arr(sheet)[1], np.repeat(np.arange(LEAF), len(sheet.data.polygons) // LEAF)); S_.append(Sheet()); O.append(sheet); layout(O, size, scale=dict(dens, pebbles=1.5, stepstone=1.25, leaves__lod0=1.5), shade={o.name: st.open_faces(o) for st, o in zip(S_, O) if hasattr(st, 'open_faces') and o.name.endswith('lod0')}); density_check(O, size); files = bake(S_, O, size, 'field', 512, 500, painter); mat = material('RB_rock_field', files); out = []
    for i, (st, o) in enumerate(zip(S_, O)):
        if getattr(st, 'far', False) or st.key == 'leaves': continue
        if st.key[0] == 'd':
            c = wall_chain(st, o, 2360, mat, ready)
            for q, n in ((c[0], 12), (c[1], 6)): lf = scatter(st, sheet, n, 600 + i, 'lf'); lf.data.materials.append(mat); join(q, lf); print(q.name, len(q.data.polygons), 'with leaves')
        else: c = lod_chain(st, o, dict(s=[158, 44], p=[118])[st.key[0]], mat, ready)
        out += c
    bpy.data.libraries.write(f'{TMP}/field_done.blend', set(out)); rb.export_glb(f'{TMP}/field.glb', out, quality=88); print('done %.0f s' % (time.time() - t))


if __name__ == '__main__': main(int(sys.argv[1]) if len(sys.argv) > 1 else 2048)

"""Skin: low mesh (level 1 where it is seen closely, level 0 elsewhere), 2k albedo / normal / ORM painted in object space.
Output work/skin.npz, skin_color.png, skin_normal.png, skin_orm.png"""
from common import *
from raster import *
import face
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw
SZ = 2048
import time; T0 = time.time(); tick = lambda n: print('%6.1fs %s' % (time.time() - T0, n), flush=True)
d = np.load(f'{WORK}/hbm.npz'); b = np.load(f'{WORK}/body.npz'); names = b['names'].tolist()
ls, li, region = d['b0_ls'], d['b0_li'], d['region']; st = np.r_[0, np.cumsum(ls)]
v1 = face.shape(b['v1']); v3 = face.shape(b['v3']); paint3 = face.first(b['v3'])      # features are painted on the first-pass face, so they follow the likeness pass
v1n = v1; q1, uv1, q3, uv3 = b['q1'], d['b1_uv'], b['q3'], d['b3_uv']
n1 = normals(v1, quads_to_tris(q1))
r1 = np.repeat(region, ls)                       # one level-1 quad per base loop, in loop order
par3 = np.repeat(np.arange(len(r1)), 16) if len(q3) == 16 * len(q1) else None
c3 = v3[q3].mean(1); k = cKDTree(uv1.mean(1)[r1 > 0]);  # level-3 quads: region through their uv/position neighbour
dd, kk = cKDTree(v1[q1].mean(1)).query(c3); r3 = r1[kk]
n3 = normals(v3, quads_to_tris(q3))


def low_mesh():
    """mixed level mesh; returns v,n,uv,f + index of source level-1 vertex"""
    cen = np.array([v1[li[st[k]:st[k + 1]]].mean(0) for k in range(len(ls))])
    x, y, z = abs(cen[:, 0]), cen[:, 1], cen[:, 2]
    wrap = np.isin(region, [2, 3])
    # drop skin that is always covered: chest under the collar, forearm under wraps, scalp is kept low
    T = skeleton()[2]
    def along(s, a, b_):
        A, B = T[f'{a}_{s}'][:3, 3], T[f'{b_}_{s}'][:3, 3]; return (cen - A) @ (B - A) / ((B - A) @ (B - A))
    t = np.where(cen[:, 0] > 0, along('l', 'lowerarm', 'hand'), along('r', 'lowerarm', 'hand'))
    drop = (region == 0) | (region == 8) & (z < .0895 - 18 * x ** 2)          # the mouth bag ends 6 mm behind the seam
    drop |= wrap & ((t < -.25) | ((t > .50) & (t < 1.06)))
    drop |= (region == 7) & ((y < 1.235) | (x > .118) | (z < -.02) & (y < 1.40))
    fine = np.isin(region, [1]) | wrap & np.isin(d['fs'], [*range(64, 104)])
    fine &= ~((region == 1) & ((y > 1.655) | (z < .036) & (y < 1.60) | (z < .046) & (y >= 1.60)))     # hairline, temples and the back of the cheeks are smooth: the coarser level is enough
    fine &= ~drop
    # level-1 quad of loop l: [corner, edge mid, centre, edge mid]
    edge = {}
    tris, uvs = [], []
    for k in np.where(fine)[0]:
        for l in range(st[k], st[k + 1]):
            q, u = q1[l], uv1[l]; tris += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]; uvs += [(u[0], u[1], u[2]), (u[0], u[2], u[3])]
            vs = set(q.tolist()); base = [i for i in q if i < 10582]
            for m in q:
                if m >= 10582:
                    edge.setdefault(int(m), None)
    mids = set(edge)
    for k in np.where(~fine & ~drop)[0]:
        poly, pu = [], []; n = ls[k]
        for a in range(n):
            q, u = q1[st[k] + a], uv1[st[k] + a]; i0 = [i for i in range(4) if q[i] < 10582][0]
            nxt = q1[st[k] + (a + 1) % n]; shared = [i for i in range(4) if q[i] in nxt and q[i] >= 10582]
            poly.append(int(q[i0])); pu.append(u[i0])
            c = [i for i in shared if sum(q[i] in q1[st[k] + j] for j in range(n)) == 2]
            if c and int(q[c[0]]) in mids: poly.append(int(q[c[0]])); pu.append(u[c[0]])
        for a in range(1, len(poly) - 1): tris.append((poly[0], poly[a], poly[a + 1])); uvs.append((pu[0], pu[a], pu[a + 1]))
    F = np.array(tris); U = np.array(uvs)
    # the lid rims get one more level: every edge near the opening of the eye is split, its middle comes from the level-3 surface
    e_ = np.load(f'{WORK}/eyes.npz'); near = np.zeros(len(v1), bool); i_ = np.where((abs(v1[:, 1] - 1.612) < .02) & (v1[:, 2] > .05))[0]; near[i_] = cKDTree(np.concatenate([e_[k] for k in ('upL', 'loL', 'upR', 'loR')])).query(v1[i_])[0] < .0021
    u3_ = uv3.reshape(-1, 2); w3 = np.where((abs(v3[q3.reshape(-1)][:, 1] - 1.612) < .03) & (v3[q3.reshape(-1)][:, 2] > .04))[0]; K = cKDTree(u3_[w3]); ids, vx, F2, U2 = {}, [], [], []
    def mid(a, b_, ua, ub):
        k = (min(a, b_), max(a, b_))
        if k not in ids: ids[k] = len(v1) + len(vx); vx.append(q3.reshape(-1)[w3[K.query((ua + ub) / 2)[1]]])
        return ids[k], (ua + ub) / 2
    for f, u in zip(F.tolist(), U):
        c = [near[f[i]] and near[f[(i + 1) % 3]] for i in range(3)]; n = sum(c)
        if n == 0: F2.append(f); U2.append(u); continue
        M = [mid(f[i], f[(i + 1) % 3], u[i], u[(i + 1) % 3]) if c[i] else None for i in range(3)]; poly = [x for i in range(3) for x in ((f[i], u[i]), M[i]) if x is not None]
        if n == 3: T_ = [(0, 1, 5), (1, 2, 3), (3, 4, 5), (1, 3, 5)]
        else: k = next(i for i in range(len(poly)) if poly[i][0] >= len(v1) and (n == 1 or poly[(i + 2) % len(poly)][0] >= len(v1))); m_ = len(poly); T_ = [(k, (k + a) % m_, (k + a + 1) % m_) for a in range(1, m_ - 1)]
        for t in T_: F2.append([poly[i][0] for i in t]); U2.append(np.array([poly[i][1] for i in t]))
    F, U = np.array(F2), np.array(U2); vx = np.array(vx, int); VA, NA, own = np.r_[v1, v3[vx]], np.r_[n1, n3[vx]], np.r_[np.arange(len(v1)), cKDTree(v1).query(v3[vx])[1]]; print('lid edges split', len(vx))
    key = np.c_[F.reshape(-1), np.round(U.reshape(-1, 2) * 8192).astype(int)]; uq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    src = F.reshape(-1)[first]
    return dict(v=VA[src], n=NA[src], uv=U.reshape(-1, 2)[first], f=inv.reshape(-1, 3)), own[src]


tick('regions')
# base vertices must come first in every level
assert len(d['b0_v']) == 10582
low, src = low_mesh(); print('skin tris', len(low['f']), 'verts', len(low['v']))
W = b['W'][src]

tick('low')
# ------------------------------------------------------------------ bake object-space maps
sel = np.isin(r3, [1, 2, 4, 5, 6, 7])
t3 = quads_to_tris(q3[sel]); u3 = np.concatenate([uv3[sel][:, [0, 1, 2]], uv3[sel][:, [0, 2, 3]]]); rr = np.r_[r3[sel], r3[sel]].astype(np.float32)
A = np.concatenate([paint3[t3], n3[t3], np.repeat(rr[:, None, None], 3, 1), v3[t3]], 2)
img, mask = raster(u3, A, SZ)
P, N, R, PN = img[..., :3], img[..., 3:6], np.round(img[..., 6]).astype(int), img[..., 7:10]; N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
notR = low['v'][low['f']].mean(1)[:, 0] > -.2       # right arm reuses the left arm's texels
nm, _ = bake_normal(low['uv'][low['f']][notR], low['v'], low['n'], low['f'][notR], N, mask)

# occlusion of the head itself (nostrils, lids, ear, under the jaw) on the level-1 surface
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
hq = np.where((v1[q1][:, :, 1].min(1) > 1.44) & (abs(v1[q1][:, :, 0]).max(1) < .13))[0]; hv = np.unique(q1[hq]); BT = BVHTree.FromPolygons([tuple(x) for x in v1.tolist()], q1[hq].tolist()); D_ = unit(np.random.default_rng(3).normal(size=(40, 3))); ao1 = np.ones(len(v1), np.float32)
for i in hv:
    h_ = 0.; o_ = Vector(v1[i] + n1[i] * .0006)
    for r_ in unit(n1[i] * 1.02 + D_):
        t_ = BT.ray_cast(o_, Vector(r_), .05)
        if t_[0] is not None: h_ += 1 - t_[3] / .05 * .7
    ao1[i] = 1 - h_ / len(D_)
AOI, am = raster(np.concatenate([uv1[hq][:, [0, 1, 2]], uv1[hq][:, [0, 2, 3]]]), ao1[quads_to_tris(q1[hq])][..., None], SZ); AOI = np.where(am, AOI[..., 0], 1.)
tick('bake')
m = mask; p = P[m].astype(np.float64); reg = R[m]; ax = abs(p[:, 0]); y, z = p[:, 1], p[:, 2]; sx = np.sign(p[:, 0])
PX = np.select([np.isin(reg, [1]), reg == 6, reg == 7, np.isin(reg, [4, 5])], [4100, 1100, 1400, 3000], 2100.)
ap = np.c_[ax, y, z]
B = lambda c, r, k=1.5: face.bump(ap, c, r, k)
n_a, n_b, n_c, n_d = noise3(p, .030, 1, 3), noise3(p, .010, 2, 3), noise3(p, .0028, 3, 2), noise3(p, .055, 4, 2)
isface, neck, ear, arm = np.isin(reg, [1]), reg == 7, np.isin(reg, [4, 5]), reg == 2
S = lambda a, b_, x: smoothstep(a, b_, x)
tick('noise')
# --- albedo in sRGB 0..255
col = np.tile(np.array([163., 119., 87.]), (len(p), 1))
def mix(w, c): col[:] = col * (1 - w[:, None]) + np.asarray(c, float) * w[:, None]
def add(w, c): col[:] += w[:, None] * np.asarray(c, float)
head = isface | ear | (reg == 6)
add(head * S(1.630, 1.665, y), [3, 6, 2])                                                   # forehead: yellower
add(isface * B((.0, 1.560, .090), (.050, .040, .060)) * S(1.590, 1.560, y), [-3, 0, 3])      # mouth and chin: cooler
add(head * B((.044, 1.588, .070), (.034, .026, .050)), [3, -4, -5])                          # cheeks
add(head * B((.0, 1.592, .112), (.022, .018, .030)), [7, -11, -10])                          # nose tip
add(ear.astype(float), [10, -9, -9])
add(head * B((.030, 1.6135, .078), (.024, .016, .030)), [-10, -14, -8])                      # orbit
add(head * B((.022, 1.601, .082), (.018, .008, .020)), [-7, -10, -3])                        # tear trough
add(head * B((.0, 1.60, .098), (.010, .030, .030)), [6, 5, 4])                               # bridge
add(head * B((.016, 1.583, .094), (.010, .010, .016)), [2, -12, -12])                        # wings

add(neck * S(1.550, 1.490, y), [-8, -6, -3]); add(neck * S(1.40, 1.33, y), [4, -4, -4])
# blood and melanin mottling
add(n_a, [2.0, -2.0, -2.2]); add(n_b, [1.8, -1.8, -1.8]); add(n_c, [2.4, 2.0, 1.8]); add(n_d, [3, 3, 3])
mot = np.clip(noise3(p, .006, 9, 3) - .25, 0, 1); add(mot * (isface | neck | arm), [2, -5, -5])
fre = np.clip(noise3(p, .0022, 19, 2) - .62, 0, 1) * np.clip(.3 + noise3(p, .02, 20, 2), 0, 1); add(fre * isface * S(1.55, 1.58, y), [-60, -56, -46])      # sun spots
# lips
lip_y = 1.5497 + .0006 * np.cos(ax / .024 * 3.14) - .0011 * S(.014, .028, ax)
up_h = .0088 * np.clip(1 - (ax / .0245) ** 2.2, 0, 1) - .0016 * np.exp(-(ax / .0040) ** 2); lo_h = .0118 * np.clip(1 - (ax / .0225) ** 2.4, 0, 1)
dy = y - lip_y; lip = isface * (z > .066) * np.where(dy > 0, S(up_h + .0011, up_h - .0011, dy), S(lo_h + .0016, lo_h - .0016, -dy)) * S(.0255, .0225, ax)
tmp_ = np.zeros((SZ, SZ), np.float32); tmp_[m] = lip; gaussian_lip = gaussian_filter(tmp_, 3.5)[m]; mix(gaussian_lip * .58, [146, 91, 74]); add(lip * n_b, [6, 4, 4]); add(lip * (dy > 0), [-7, -6, -5])
seal = isface * np.exp(-(dy / .0013) ** 2) * S(.0275, .023, ax) * (z > .062); mix(seal * .72, [74, 40, 34])
# nostrils
nos = isface * np.exp(-((ax - .0075) / .0052) ** 2 - ((y - 1.5835) / .0036) ** 2) * S(-.15, -.55, N[m][:, 1]); ao_t = AOI[m]; mix(isface * (z > .075) * (abs(y - 1.585) < .02) * (ax < .018) * S(.58, .34, ao_t) * .99, [16, 8, 7]); mix(np.clip(nos, 0, 1) * .35, [110, 62, 50])
# beard shadow: upper lip, chin, jaw
beard = isface * np.clip(B((.0, 1.567, .098), (.030, .010, .040), 1) * .8 + S(1.555, 1.530, y) * S(-.02, .03, z) + B((.052, 1.546, .030), (.030, .030, .040), 1) * .7, 0, 1) * (1 - lip) * S(1.588, 1.566, y)
beard = np.maximum(beard, neck * S(1.455, 1.490, y) * S(.0, .04, z) * .5); beard *= (.80 + .30 * n_a) * S(.002, .034, z)
mix(np.clip(beard, 0, 1) * .17, [98, 95, 92])
# lid line, waterline, inner corner
q = np.c_[abs(PN[m][:, 0]), PN[m][:, 1:]].astype(float) - face.EYE; er = np.linalg.norm(q, axis=1); lid = isface * S(face.ER + .0042, face.ER + .0008, er) * (z > .06)
mix(lid * .40, [132, 84, 70]); mix(lid * S(.0, .0035, q[:, 1]) * .30, [96, 62, 52])
from scipy.spatial import cKDTree as _KD
_e = np.load(f'{WORK}/eyes.npz'); _p = lambda a: np.stack([np.interp(np.linspace(0, len(a) - 1, 400), np.arange(len(a)), a[:, k]) for k in range(3)], 1)
apn = np.c_[abs(PN[m][:, 0]), PN[m][:, 1:]]; _du, _dl = _KD(_p(_e['upL'])).query(apn)[0], _KD(_p(_e['loL'])).query(apn)[0]; _c = (apn[:, 0] - face.EYE[0]) / .0105; mix(isface * S(.0014, .0005, _du) * S(-.0002, .0004, _dl - _du) * S(-1.0, -.45, _c) * S(1.15, .80, _c) * .86, [34, 24, 22]); mix(isface * S(.0010, .0003, _dl) * S(-.9, -.1, _c) * .30, [92, 60, 52])        # lash line above, faint rim below
mix(isface * np.exp(-((ax - .0165) / .0030) ** 2 - ((y - 1.6120) / .0026) ** 2) * .38, [168, 106, 90])
# ears: inner shadow colour
mix(ear * S(.0, -.4, N[m][:, 0] * sx) * .12, [150, 92, 78])
tick('face colour')
# hands
if arm.any():
    T = skeleton()[2]; ids = [f'{n}_0{i}_l' for n in ('index', 'middle', 'ring', 'pinky') for i in (1, 2, 3)] + ['thumb_02_l', 'thumb_03_l']
    H = T['hand_l'][:3, 3]; dors = np.cross(T['index_01_l'][:3, 3] - H, T['pinky_01_l'][:3, 3] - H); dors = unit(dors); dors *= np.sign(dors[1]); nd = N[m] @ dors
    for i in ids:
        J = T[i][:3, 3]; w = arm * np.exp(-(np.linalg.norm(p - J, axis=1) / .012) ** 2) * S(-.1, .5, nd); add(w, [-6, -18, -17])
    add(arm * S(.0, -.7, nd) * S(1.10, 1.07, y), [13, 3, 2])                                 # palm
    for n in ('index', 'middle', 'ring', 'pinky', 'thumb'): J = T[n + '_03_l'][:3, 3]
fsn = d['fs']; nails = np.isin(np.repeat(fsn, ls), [67, 71, 75, 79, 83]) & (r1 == 2)
nc = np.zeros(len(p))
if nails.any():
    yy, xx = np.nonzero(m); uvt = np.c_[(xx + .5) / SZ, 1 - (yy + .5) / SZ]
    for f0 in (67, 71, 75, 79, 83):
        s_ = (np.repeat(fsn, ls) == f0) & (r1 == 2); c = uv1[s_].reshape(-1, 2); lo, hi = c.min(0), c.max(0); cc = (lo + hi) / 2; h_ = (hi - lo) / 2 * 1.45
        nc = np.maximum(nc, S(1.12, .92, (((uvt - cc) / h_) ** 4).sum(1) ** .25))
    mix(nc * .7, [206, 158, 142]); 
tick('hands')
# scar on HIS right cheek (x<0), nick on the nose
def seg(pts, wid):
    pts = np.array(pts); best = np.full(len(p), 9.); tt = np.zeros(len(p))
    for i in range(len(pts) - 1):
        a, c = pts[i], pts[i + 1]; t = np.clip(((p[:, :2] - a) @ (c - a)) / ((c - a) @ (c - a)), 0, 1); dst = np.linalg.norm(p[:, :2] - a - t[:, None] * (c - a), axis=1); u = dst < best; best[u] = dst[u]; tt[u] = (i + t[u]) / (len(pts) - 1)
    w = wid * (.35 + .65 * np.sin(np.clip(tt, .02, .98) * np.pi)); return np.exp(-(best / w) ** 2), tt
wob = .0004 * noise3(p, .004, 12, 2)
p[:, 1] += wob; path = [(-.0245, 1.6035), (-.0330, 1.5978), (-.0440, 1.5905), (-.0555, 1.5795)]; sc1, _ = seg(path, .00060); lipS, _ = seg(path, .00175); sc3, _ = seg([(-.0060, 1.6060), (.0010, 1.6035), (.0050, 1.6028)], .00042); lip3, _ = seg([(-.0060, 1.6060), (.0010, 1.6035), (.0050, 1.6028)], .0011); p[:, 1] -= wob
cheek = isface * (z > .02); brk = np.clip(.75 + .5 * noise3(p, .0035, 13, 2), .35, 1); scar = cheek * np.maximum(sc1, sc3 * .6); edge_s = cheek * np.clip(np.maximum(lipS, lip3 * .55) - scar, 0, 1) * brk       # one old cut: pale sunken middle, slightly redder raised edges
mix(np.clip(edge_s, 0, 1) * .60, [150, 76, 62]); mix(np.clip(scar, 0, 1) * .72, [196, 152, 130])
# scalp: dark under-cap with a soft hairline
def inside(poly, q):
    r = np.zeros(len(q), bool)
    for a, b_ in zip(poly, np.roll(poly, -1, 0)): c = (a[1] > q[:, 1]) != (b_[1] > q[:, 1]); r ^= c & (q[:, 0] < (b_[0] - a[0]) * (q[:, 1] - a[1]) / (b_[1] - a[1] + 1e-12) + a[0])
    return r
SIDE = np.array([(.070, 1.700), (.062, 1.676), (.052, 1.657), (.043, 1.640), (.035, 1.624), (.0300, 1.608), (.0260, 1.596), (.0160, 1.593), (.0120, 1.612), (.004, 1.628), (-.012, 1.630), (-.021, 1.618), (-.026, 1.600), (-.029, 1.582), (-.034, 1.566), (-.046, 1.553), (-.062, 1.546), (-.120, 1.546), (-.120, 1.760), (.070, 1.760)])      # hair on the side of the head in (z, y): temple, sideburn, round the ear, nape
hl = .0065 * noise3(p, .009, 21, 3); zy = np.c_[z, y]; sg_ = np.concatenate([a + np.linspace(0, 1, 40, endpoint=False)[:, None] * (b_ - a) for a, b_ in zip(SIDE, np.roll(SIDE, -1, 0))]); sd = cKDTree(sg_).query(zy)[0]; sd *= np.where(inside(SIDE, zy), 1, -1)
hair_line = 1.675 - .010 * np.clip((ax - .030) / .03, 0, 1) - .55 * np.clip(ax - .050, 0, 1); top = np.minimum(y - hair_line, .04); sd = np.where(z > .035, np.maximum(top, np.where(ax > .035, sd, -1)), sd) + hl
pinna = ear & ~((y > 1.6285) | (ax < .0690) & (sd > .001)); sd = np.where(pinna, -1, sd) * (~arm); cap = S(.001, .011, sd) * S(1.500, 1.535, y); fringe = S(-.009, .004, sd) * S(1.500, 1.535, y) * ~pinna * ~arm
under = (neck | isface | (reg == 6)) * S(.012, -.030, z) * S(1.500, 1.545, y) * (1 - cap) * ~pinna; col *= (1 - .26 * under)[:, None]; mix(fringe * (1 - cap) * np.where(z < -.02, .62, .30), [78, 68, 62]); mix(cap * .93, [35, 33, 33])          # soft shadow of the hair on the neck, short hair fading out

tick('scar')
# ------------------------------------------------------------------ height (metres) and roughness
H_ = np.zeros((SZ, SZ), np.float32); rng = np.random.default_rng(5)
def band(s1, s2, seed):
    g = np.random.default_rng(seed).normal(size=(SZ, SZ)).astype(np.float32); f = gaussian_filter(g, s1, mode='wrap') - gaussian_filter(g, s2, mode='wrap'); return f / f.std()
fineN, midN, wideN = band(.75, 1.7, 1), band(1.6, 3.4, 2), band(5, 14, 4); pores = np.clip(-band(1.0, 2.4, 3) - .85, 0, 2.5)
gy_, gx_ = np.mgrid[0:SZ, 0:SZ].astype(np.float32); cp = np.stack(np.meshgrid(np.arange(-1, SZ // 5 + 2), np.arange(-1, SZ // 5 + 2)), -1).reshape(-1, 2) * 5. + rng.uniform(0, 4.6, ((SZ // 5 + 3) ** 2, 2)); cd_ = cKDTree(cp).query(np.c_[gx_[m], gy_[m]], k=2)[0]; cells = np.exp(-(cd_[:, 1] - cd_[:, 0]) / .9)          # fine net of creases between skin cells, 5 texels wide
zone = np.clip(B((.0, 1.600, .100), (.026, .034, .040), 1) + S(1.630, 1.648, y), 0, 1); zone = isface * (.55 + .45 * zone) * np.clip(.75 + .45 * n_a, .35, 1.1)      # pores: nose and forehead, calm cheeks and jaw
poreW = zone * np.clip(.50 + B((.020, 1.590, .092), (.034, .028, .044)) * .9 + B((.0, 1.655, .086), (.040, .020, .030)) * .3 - lip * 2, 0, 1.4) * (1 - lid)
hh = 1.5e-5 * fineN[m] * (1 - lip) * zone + 2.4e-5 * midN[m] * (1 - .5 * lip) * zone - 5.0e-5 * pores[m] * poreW - 2.6e-5 * cells * (1 - lip) * (1 - lid) * zone
hh = np.where(reg == 2, 2.2e-5 * fineN[m] + 3.0e-5 * midN[m] - 3.4e-5 * cells, hh); hh = np.where(reg == 7, 1.1e-5 * noise3(p, .0011, 61, 2) + 1.6e-5 * noise3(p, .0032, 62, 2), hh)      # neck: volume noise, its uv is stretched
lipn = np.sin((p[:, 0] + .0008 * noise3(p, .004, 33, 2)) / .00125 * 3.1416) * .5 + .3 * noise3(p, .0016, 34, 2); hh += lip * 2.6e-5 * lipn
# expression lines: two faint furrows between the brows, forehead creases, crow's feet
fur = np.exp(-((ax - .0052 - .10 * np.clip(y - 1.630, -.01, .02)) / .0009) ** 2) * S(1.622, 1.629, y) * S(1.647, 1.637, y); hh -= isface * fur * 1.3e-4 * S(1.650, 1.640, y)
for y0, a_ in ((1.652, 5e-5), (1.6605, 4e-5)): hh -= isface * a_ * np.exp(-((y - y0 - .0022 * np.cos(ax / .02)) / .0007) ** 2) * S(.040, .028, ax)
hh += edge_s * 1.1e-4 - scar * 1.5e-4; hh -= nc * 2e-5 * fineN[m]
hh -= isface * seal * 2.0e-4
jaw_ = 1 - .85 * isface * S(.054, .030, z) * S(1.618, 1.596, y); hh = hh * jaw_                 # stretched part of the chart behind the jaw: fine relief would turn into streaks
H_[m] = hh * PX; H_ = np.where(m, H_, dilate(H_[..., None], m, 24)[..., 0]); dn = height_normal(H_, 1.); fl_ = np.ones((SZ, SZ), np.float32); fl_[m] = jaw_; fl_ = gaussian_filter(fl_, 5)[..., None]; nm = unit(nm * [1, 1, 1] * fl_ + np.array([0, 0, 1.]) * (1 - fl_)); nm = blend_normal(nm, dn)
ro = .60 + .03 * n_b
Tz = np.clip(B((.0, 1.655, .088), (.034, .026, .040)) + B((.0, 1.600, .104), (.014, .032, .030)) * 1.2 + B((.0, 1.523, .098), (.016, .012, .03)) * .5 + B((.040, 1.598, .072), (.016, .012, .03)) * .15, 0, 1)
ro -= isface * Tz * .17; ro -= lip * .13; ro -= lid * .12; ro += .25 * isface * S(.0020, .0008, _du); ro += isface * (1 - lip) * (.050 * wideN[m] + .040 * midN[m] + .05 * cells) * jaw_; ro += beard * .05; ro += arm * .03; ro -= nc * .22; ro -= scar * .14; nh = isface * (z > .075) * (abs(y - 1.585) < .02) * (ax < .018) * S(.70, .45, ao_t); brw = isface * np.exp(-((y - 1.6330) / .006) ** 2) * S(.008, .014, ax) * S(.060, .050, ax); ro = ro * (1 - nh) + .98 * nh; ro += .16 * brw; ro = np.clip(ro + .10 * poreW * np.clip(pores[m], 0, 1) + .025 * fineN[m], .28, .9); ro = np.where(cap > .5, .75, ro)
# pores and stubble in the albedo
add(-np.clip(pores[m], 0, 1.5) * poreW, [9, 10, 9]); add(isface * midN[m] * (1 - lip), [1.6, 1.4, 1.2])
tick('pores')
img = np.zeros((SZ, SZ, 3), np.float32); img[m] = np.clip(col, 0, 255)

tick('height')
# ------------------------------------------------------------------ painted hairs: brows, stubble, hairline
yy, xx = np.nonzero(m); fm = isface; tree = cKDTree(p[fm]); FX = np.c_[xx, yy][fm]; fn = N[m][fm]
SS = 3; lay_b = Image.new('L', (1290 * SS, 1330 * SS), 0); db = ImageDraw.Draw(lay_b)
tree2 = cKDTree(p[fm][fn[:, 2] > .15][:, :2]); FX2 = FX[fn[:, 2] > .15]
def strand(draw, a, dirv, length, width, val, bend, steps=5, flat=False):
    pts = [np.array(a, float)]; dv = np.array(dirv, float)
    for i in range(steps): dv = dv + bend / steps; dv /= np.linalg.norm(dv); pts.append(pts[-1] + dv * length / steps)
    pts = np.array(pts); dst, i = tree2.query(pts[:, :2], distance_upper_bound=.004) if flat else tree.query(pts, distance_upper_bound=.012)
    if not np.isfinite(dst).all(): return
    px = (FX2 if flat else FX)[i] * SS + rng.uniform(-1, 1, 2)
    if dst.max() > .006: return

    if abs(np.diff(px, axis=0)).max() > 26 * SS: return          # the stroke crosses a chart border
    for s_ in range(len(px) - 1): draw.line([tuple(px[s_]), tuple(px[s_ + 1])], fill=int(val * (1 - .55 * s_ / len(px))), width=max(1, int(round(width * (1 - .6 * s_ / len(px))))))
def strands(A, D, L, width, val, bend, steps, ss=2, chart=None):
    """many short hairs at once, over the whole atlas -> coverage 0..1"""
    lay = Image.new('L', (SZ * ss, SZ * ss), 0); dr = ImageDraw.Draw(lay); tr, fx = chart; pts = [A]; dv = unit(D)
    for k in range(steps): dv = unit(dv + bend / steps); pts.append(pts[-1] + dv * (L / steps)[:, None])
    q = np.stack(pts, 1); ds, i = tr.query(q.reshape(-1, 3), distance_upper_bound=.008); ok = np.isfinite(ds).reshape(q.shape[:2]).all(1); i = np.where(np.isfinite(ds), i, 0); px = fx[i].reshape(*q.shape[:2], 2) * ss + rng.uniform(-.5 * ss, .5 * ss, (len(q), 1, 2)); ok &= abs(np.diff(px, axis=1)).max((1, 2)) < 14 * ss
    for j in np.where(ok)[0]:
        for k in range(steps): dr.line([tuple(px[j, k]), tuple(px[j, k + 1])], fill=int(val[j] * (1 - .6 * k / steps)), width=max(1, int(round(width[j] * (1 - .5 * k / steps)))))
    return np.asarray(lay.resize((SZ, SZ), Image.LANCZOS), np.float32) / 255
brow = lambda t: np.array([.0088 + .0440 * t, 1.6228 + .0112 * t ** .95 - .0105 * np.clip(t - .62, 0, 1) ** 1.35 * 2.0])        # centre line
thick = lambda t: .0039 * np.clip(.74 + 1.2 * t, 0, 1) * np.clip((1.04 - t) / .55, 0, 1) ** .8
BROW = []
for side in (1, -1):
    for i in range(820):
        t = rng.uniform(0, 1) ** .9; o_ = rng.uniform(-1, 1); c = brow(t) + [0, o_ * thick(t)]
        a = np.r_[side * c[0], c[1], .0905 - 8.5 * c[0] ** 2]; ang = np.radians(62 - 58 * S(.0, .35, np.array(t)) - 30 * S(.5, 1, np.array(t)) + rng.normal(0, 10)) - .35 * max(o_, 0) * (t > .15)
        dv = np.r_[side * np.cos(ang), np.sin(ang), -.35]; strand(db, a, dv, rng.uniform(.0045, .0080), rng.uniform(1.8, 3.2), rng.uniform(150, 255), np.r_[side * .25, -.35, -.2], flat=True); BROW.append((a, dv))
box = (1290, 1330); sb = np.asarray(lay_b.resize(box, Image.LANCZOS), np.float32) / 255
tick('strands')
# soft skin tint under the brow
bt = np.zeros((SZ, SZ), np.float32); g_ = gaussian_filter(sb, 6); H0, W0 = sb.shape
sub = img[:H0, :W0]; a_ = np.clip(g_ * 1.15, 0, .62)[..., None]; sub[:] = sub * (1 - a_) + np.array([58, 46, 42]) * a_
a_ = np.clip(sb * 1.30, 0, .90)[..., None]; sub[:] = sub * (1 - a_) + np.array([36, 30, 28]) * a_
# stubble: separate short hairs, denser on chin, jaw edge and upper lip
bw = np.clip(beard, 0, 1) * isface * (1 - lip); hd = np.where(bw > .04)[0]; pick = rng.choice(hd, 13000, p=bw[hd] / bw[hd].sum()); a0 = p[pick] + 0; sd_ = np.sign(a0[:, 0]); tanv = np.c_[sd_ * .35 * S(.015, .05, abs(a0[:, 0])), -np.ones(len(a0)), -.6 * S(.02, .06, abs(a0[:, 0]))] + rng.normal(0, .28, (len(a0), 3)); chart = cKDTree(p[isface]), np.c_[xx, yy][isface]
st_ = strands(a0, tanv, rng.uniform(.0005, .0012, len(a0)), np.ones(len(a0)), rng.uniform(110, 255, len(a0)), np.zeros(3), 2, 3, chart); a_ = np.clip(st_ * 1.35, 0, .62)[..., None]; img = img * (1 - a_) + np.array([46, 41, 39]) * a_
# short hair growing out of the hairline: temples, sideburns, behind the ears, nape
hd = np.where((fringe > .03) & (sd < .014) & ~pinna)[0]; fr = np.clip(fringe[hd] * 1.1, 0, 1) ** 1.3; dens = fr / PX[hd] ** 2; pick = hd[rng.choice(len(hd), 26000, p=dens / dens.sum())]; a0 = p[pick] + 0; sd_ = np.sign(a0[:, 0]); az, ay = a0[:, 2], a0[:, 1]
burn = S(.004, .012, az) * S(1.640, 1.618, ay); nape_ = S(-.010, -.030, az) * S(1.61, 1.58, ay); up_ = np.clip(1 - burn - nape_, 0, 1)[:, None]; d0 = up_ * np.c_[sd_ * .15, .30 + 1.2 * S(.045, .075, az), -np.ones(len(a0))] + burn[:, None] * np.c_[0 * az, -np.ones(len(a0)), -.35 + 0 * az] + nape_[:, None] * np.c_[-sd_ * .25, -np.ones(len(a0)), .15 + 0 * az]; d0 = unit(d0) + rng.normal(0, .16, (len(a0), 3))
hf_ = fringe[pick]; chart = cKDTree(p[~pinna & ~arm]), np.c_[xx, yy][~pinna & ~arm]; fh = strands(a0, d0, rng.uniform(.004, .011, len(a0)) * (.5 + .6 * hf_), rng.choice([1, 2], len(a0), p=[.45, .55]), rng.uniform(120, 255, len(a0)) * np.clip(.35 + hf_, 0, 1), np.zeros(3), 4, 2, chart); a_ = np.clip(fh * 1.25, 0, .93)[..., None]; img = img * (1 - a_) + np.array([33, 30, 30]) * a_; tick('short hair')
img[690:711, 1478:1499] = [92, 48, 42]; mask = mask.copy(); mask[690:711, 1478:1499] = True; img = dilate(img, mask, 0); nm = dilate(nm, mask, 0)
rim = np.full((SZ, SZ), .6, np.float32); rim[m] = ro; rim[690:711, 1478:1499] = .95; rim[:H0, :W0] += .30 * np.clip(sb, 0, 1) + .30 * np.clip(g_ * 1.4, 0, 1); rim += .15 * np.clip(fh, 0, 1); rim = dilate(rim[..., None], mask, 0)[..., 0]
save(f'{WORK}/skin_color.png', img / 255); save(f'{WORK}/skin_normal.png', nm * .5 + .5)
aoi = np.ones((SZ, SZ), np.float32); aoi[m] = np.clip(.10 + 1.02 * AOI[m] ** 1.15, .10, 1); aoi = dilate(aoi[..., None], mask, 0)[..., 0]
save(f'{WORK}/skin_orm.png', np.stack([aoi, np.clip(rim, 0, 1), np.zeros_like(rim)], 2))
np.savez(f'{WORK}/skin.npz', W=W, names=np.array(names), src=src, **low)
quick(f'{WORK}/v_skin.glb', [('skin', low, dict(color=f'{WORK}/skin_color.png', normal=f'{WORK}/skin_normal.png', orm=f'{WORK}/skin_orm.png'))])

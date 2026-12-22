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
v1 = face.shape(b['v1']); v3 = face.shape(b['v3']); q1, uv1, q3, uv3 = b['q1'], d['b1_uv'], b['q3'], d['b3_uv']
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
    drop = region == 0
    drop |= wrap & ((t < -.25) | ((t > .50) & (t < 1.06)))
    drop |= (region == 7) & ((y < 1.235) | (x > .118) | (z < -.02) & (y < 1.40))
    fine = np.isin(region, [1]) | wrap & np.isin(d['fs'], [*range(64, 104)])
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
    key = np.c_[F.reshape(-1), np.round(U.reshape(-1, 2) * 8192).astype(int)]; uq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    src = F.reshape(-1)[first]
    return dict(v=v1[src], n=n1[src], uv=U.reshape(-1, 2)[first], f=inv.reshape(-1, 3)), src


tick('regions')
# base vertices must come first in every level
assert len(d['b0_v']) == 10582
low, src = low_mesh(); print('skin tris', len(low['f']), 'verts', len(low['v']))
W = b['W'][src]

tick('low')
# ------------------------------------------------------------------ bake object-space maps
sel = np.isin(r3, [1, 2, 4, 5, 6, 7])
t3 = quads_to_tris(q3[sel]); u3 = np.concatenate([uv3[sel][:, [0, 1, 2]], uv3[sel][:, [0, 2, 3]]]); rr = np.r_[r3[sel], r3[sel]].astype(np.float32)
A = np.concatenate([v3[t3], n3[t3], np.repeat(rr[:, None, None], 3, 1)], 2)
img, mask = raster(u3, A, SZ)
P, N, R = img[..., :3], img[..., 3:6], np.round(img[..., 6]).astype(int); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
notR = low['v'][low['f']].mean(1)[:, 0] > -.2       # right arm reuses the left arm's texels
nm, _ = bake_normal(low['uv'][low['f']][notR], low['v'], low['n'], low['f'][notR], N, mask)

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
col = np.tile(np.array([184., 139., 112.]), (len(p), 1))
def mix(w, c): col[:] = col * (1 - w[:, None]) + np.asarray(c, float) * w[:, None]
def add(w, c): col[:] += w[:, None] * np.asarray(c, float)
head = isface | ear | (reg == 6)
add(head * S(1.630, 1.665, y), [3, 5, 2])                                                   # forehead: yellower, lighter
add(head * B((.044, 1.585, .070), (.034, .030, .050)), [3, -5, -6])                          # cheeks
add(head * B((.0, 1.592, .112), (.022, .018, .030)), [7, -11, -10])                          # nose tip
add(ear.astype(float), [10, -9, -9])
add(head * B((.030, 1.6135, .078), (.024, .016, .030)), [-10, -14, -8])                      # orbit
add(head * B((.022, 1.601, .082), (.018, .008, .020)), [-7, -10, -3])                        # tear trough
add(head * B((.0, 1.60, .098), (.010, .030, .030)), [6, 5, 4])                               # bridge
add(head * B((.016, 1.583, .094), (.010, .010, .016)), [2, -12, -12])                        # wings

add(neck.astype(float), [-3, -2, 0]); add(neck * S(1.40, 1.33, y), [4, -4, -4])
# blood and melanin mottling
add(n_a, [2.5, -3.0, -3.0]); add(n_b, [2.2, -2.6, -2.4]); add(n_c, [2.4, 2.0, 1.8]); add(n_d, [3, 3, 3])
mot = np.clip(noise3(p, .006, 9, 3) - .25, 0, 1); add(mot * (isface | neck | arm), [2, -8, -8])
# lips
lip_y = 1.5497 + .0006 * np.cos(ax / .024 * 3.14) - .0011 * S(.014, .028, ax)
up_h = .0088 * np.clip(1 - (ax / .0245) ** 2.2, 0, 1) - .0016 * np.exp(-(ax / .0040) ** 2); lo_h = .0118 * np.clip(1 - (ax / .0225) ** 2.4, 0, 1)
dy = y - lip_y; lip = isface * (z > .066) * np.where(dy > 0, S(up_h + .0011, up_h - .0011, dy), S(lo_h + .0016, lo_h - .0016, -dy)) * S(.0255, .0225, ax)
tmp_ = np.zeros((SZ, SZ), np.float32); tmp_[m] = lip; gaussian_lip = gaussian_filter(tmp_, 3.5)[m]; mix(gaussian_lip * .62, [156, 102, 86]); add(lip * n_b, [6, 4, 4]); add(lip * (dy > 0), [-8, -7, -6])
seal = isface * np.exp(-(dy / .0011) ** 2) * S(.027, .023, ax) * (z > .062); mix(seal * .75, [92, 48, 42])
# nostrils
nos = isface * np.exp(-((ax - .0075) / .0052) ** 2 - ((y - 1.5835) / .0036) ** 2) * S(-.15, -.55, N[m][:, 1]); mix(np.clip(nos * 1.2, 0, 1) * .8, [84, 45, 38])
# beard shadow: upper lip, chin, jaw
beard = isface * np.clip(B((.0, 1.567, .098), (.030, .010, .040), 1) * .8 + S(1.555, 1.530, y) * S(-.02, .03, z) + B((.052, 1.546, .030), (.030, .030, .040), 1) * .7, 0, 1) * (1 - lip) * S(1.588, 1.566, y)
beard = np.maximum(beard, neck * S(1.455, 1.490, y) * S(.0, .04, z) * .5); beard *= .75 + .35 * n_a
mix(np.clip(beard, 0, 1) * .30, [118, 104, 98])
# lid line, waterline, inner corner
q = ap - face.EYE; er = np.linalg.norm(q, axis=1); lid = isface * S(face.ER + .0042, face.ER + .0008, er) * (z > .06)
mix(lid * .55, [120, 74, 62]); mix(lid * S(.0, .0035, q[:, 1]) * .55, [58, 36, 32])
from scipy.spatial import cKDTree as _KD
_e = np.load(f'{WORK}/eyes.npz'); _p = lambda a: np.stack([np.interp(np.linspace(0, len(a) - 1, 400), np.arange(len(a)), a[:, k]) for k in range(3)], 1)
_du, _dl = _KD(_p(_e['upL'])).query(ap)[0], _KD(_p(_e['loL'])).query(ap)[0]; mix(isface * S(.0030, .0008, _du) * S(-.0002, .0004, _dl - _du) * .86, [38, 27, 25]); mix(isface * S(.0016, .0004, _dl) * .40, [88, 54, 47])        # lash line above, faint rim below
mix(isface * np.exp(-((ax - .0165) / .0022) ** 2 - ((y - 1.6120) / .0022) ** 2) * .5, [176, 100, 88])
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
p[:, 1] += wob; sc1, _ = seg([(-.0235, 1.6040), (-.0330, 1.5975), (-.0440, 1.5905), (-.0555, 1.5795)], .0011); sc2, _ = seg([(-.0310, 1.6020), (-.0400, 1.5970), (-.0475, 1.5925)], .00055)
sc3, _ = seg([(-.0060, 1.6060), (.0010, 1.6035), (.0050, 1.6028)], .0007); p[:, 1] -= wob
scar = isface * (z > .02) * np.clip(np.maximum(sc1, np.maximum(sc2 * .7, sc3 * .75)), 0, 1); halo = gaussian_filter(np.where(m, 0, 0).astype(np.float32), 1)[m] * 0
im_ = np.zeros((SZ, SZ), np.float32); im_[m] = scar; halo = gaussian_filter(im_, 7)[m]
add(np.clip(halo * 1.6, 0, 1), [8, -14, -12]); mix(scar * .62, [206, 146, 130]); 
edge_s = np.clip(gaussian_filter(im_, 2.2)[m] * 1.7 - scar, 0, 1); mix(edge_s * .55, [150, 82, 72])
# scalp: dark under-cap with a soft hairline
hl = .010 * noise3(p, .010, 21, 3)
hair_line = np.where(z > .0, 1.673 - .012 * np.clip((ax - .030) / .03, 0, 1) - .55 * np.clip(ax - .050, 0, 1), 0)
cap = (reg == 6) * (z < .02) * S(-.012, .012, y - (1.548 + hl + 1.1 * np.clip(z + .062, 0, .06))); hf = S(-.007, .008, y - hair_line - hl * .5 + np.clip(.02 - z, 0, .05) * 1.6) * (z > -.02) * (y > 1.585) * (~ear) * ~arm
neckhair = (~ear) * S(-.012, .012, y - (1.545 + hl + 1.1 * np.clip(z + .062, 0, .05))) * S(-.008, -.030, z)
cap = np.clip(np.maximum(np.maximum(cap, hf), neckhair), 0, 1); mix(cap * .93, [38, 33, 32])

tick('scar')
# ------------------------------------------------------------------ height (metres) and roughness
H_ = np.zeros((SZ, SZ), np.float32); rng = np.random.default_rng(5)
def band(s1, s2, seed):
    g = np.random.default_rng(seed).normal(size=(SZ, SZ)).astype(np.float32); f = gaussian_filter(g, s1, mode='wrap') - gaussian_filter(g, s2, mode='wrap'); return f / f.std()
fineN, midN = band(.75, 1.7, 1), band(1.6, 3.4, 2); pores = np.clip(-band(.9, 2.2, 3) - .9, 0, 2.5)
poreW = isface * np.clip(.45 + B((.022, 1.588, .092), (.030, .024, .040)) * .9 + B((.0, 1.655, .086), (.040, .020, .030)) * .3 - lip * 2, 0, 1.4) * (1 - lid)
hh = 1.4e-5 * fineN[m] * (1 - lip) + 1.6e-5 * midN[m] * (1 - .5 * lip) - 2.6e-5 * pores[m] * poreW
hh = np.where(reg == 2, 2.2e-5 * fineN[m] + 3.0e-5 * midN[m], hh); hh = np.where(reg == 7, 2.6e-5 * midN[m] + 2e-5 * fineN[m], hh)
lipn = np.sin((p[:, 0] + .0008 * noise3(p, .004, 33, 2)) / .00125 * 3.1416) * .5 + .3 * noise3(p, .0016, 34, 2); hh += lip * 5.5e-5 * lipn
# expression lines: two faint furrows between the brows, forehead creases, crow's feet
fur = np.exp(-((ax - .0052 - .10 * np.clip(y - 1.630, -.01, .02)) / .0009) ** 2) * S(1.622, 1.629, y) * S(1.647, 1.637, y); hh -= isface * fur * 2.4e-4
for y0, a_ in ((1.652, 5e-5), (1.6605, 4e-5)): hh -= isface * a_ * np.exp(-((y - y0 - .0022 * np.cos(ax / .02)) / .0007) ** 2) * S(.040, .028, ax)
hh += isface * scar * 1.3e-4 - edge_s * 7e-5; hh -= nc * 2e-5 * fineN[m]
hh -= isface * seal * 2.0e-4
H_[m] = hh * PX; H_ = np.where(m, H_, dilate(H_[..., None], m, 24)[..., 0]); dn = height_normal(H_, 1.); nm = blend_normal(nm, dn)
ro = .56 + .03 * n_b
Tz = np.clip(B((.0, 1.655, .088), (.034, .026, .040)) + B((.0, 1.600, .104), (.014, .032, .030)) * 1.2 + B((.0, 1.523, .098), (.016, .012, .03)) * .5 + B((.040, 1.598, .072), (.016, .012, .03)) * .5, 0, 1)
ro -= isface * Tz * .15; ro -= lip * .16; ro -= lid * .16; ro += .42 * isface * S(.0034, .0010, _du); ro += beard * .05; ro += arm * .03; ro -= nc * .22; ro -= scar * .10; ro = np.clip(ro + .05 * poreW * np.clip(pores[m], 0, 1) + .025 * fineN[m], .28, .9); ro = np.where(cap > .5, .75, ro)
# pores and stubble in the albedo
add(-np.clip(pores[m], 0, 1.5) * poreW, [7, 8, 7])
tick('pores')
img = np.zeros((SZ, SZ, 3), np.float32); img[m] = np.clip(col, 0, 255)

tick('height')
# ------------------------------------------------------------------ painted hairs: brows, stubble, hairline
yy, xx = np.nonzero(m); fm = isface; tree = cKDTree(p[fm]); FX = np.c_[xx, yy][fm]; fn = N[m][fm]
SS = 3; ov = Image.new('L', (1290 * SS, 1330 * SS), 0); dr = ImageDraw.Draw(ov); lay_b = Image.new('L', ov.size, 0); db = ImageDraw.Draw(lay_b)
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
brow = lambda t: np.array([.0088 + .0440 * t, 1.6228 + .0112 * t ** .95 - .0105 * np.clip(t - .62, 0, 1) ** 1.35 * 2.0])        # centre line
thick = lambda t: .0043 * np.clip(.74 + 1.2 * t, 0, 1) * np.clip((1.04 - t) / .55, 0, 1) ** .8
BROW = []
for side in (1, -1):
    for i in range(980):
        t = rng.uniform(0, 1) ** .9; o_ = rng.uniform(-1, 1); c = brow(t) + [0, o_ * thick(t)]
        a = np.r_[side * c[0], c[1], .0905 - 8.5 * c[0] ** 2]; ang = np.radians(62 - 58 * S(.0, .35, np.array(t)) - 30 * S(.5, 1, np.array(t)) + rng.normal(0, 10)) - .35 * max(o_, 0) * (t > .15)
        dv = np.r_[side * np.cos(ang), np.sin(ang), -.35]; strand(db, a, dv, rng.uniform(.0045, .0080), rng.uniform(1.8, 3.2), rng.uniform(150, 255), np.r_[side * .25, -.35, -.2], flat=True); BROW.append((a, dv))
pf, bf = p[fm], beard[fm]; cand = np.where((bf > .05) & (abs(pf[:, 0]) < .07))[0]
for i in range(7500):      # stubble
    j = cand[rng.integers(len(cand))]; q_ = pf[j]
    if rng.uniform() > bf[j] * 1.05: continue
    strand(dr, q_, [rng.normal(0, .3), -1, .2], rng.uniform(.0006, .0016), rng.uniform(1.2, 2.0), rng.uniform(80, 170), np.zeros(3), 2)
box = (1290, 1330); sb = np.asarray(lay_b.resize(box, Image.LANCZOS), np.float32) / 255; ss = np.asarray(ov.resize(box, Image.LANCZOS), np.float32) / 255
tick('strands')
# soft skin tint under the brow
bt = np.zeros((SZ, SZ), np.float32); g_ = gaussian_filter(sb, 6); H0, W0 = sb.shape
sub = img[:H0, :W0]; a_ = np.clip(g_ * .75, 0, .5)[..., None]; sub[:] = sub * (1 - a_) + np.array([84, 64, 56]) * a_
a_ = np.clip(sb * 1.45, 0, .95)[..., None]; sub[:] = sub * (1 - a_) + np.array([30, 25, 24]) * a_
a_ = np.clip(ss * .75, 0, .6)[..., None]; sub[:] = sub * (1 - a_) + np.array([52, 45, 43]) * a_
img[690:711, 1478:1499] = [70, 38, 34]; mask = mask.copy(); mask[690:711, 1478:1499] = True; img = dilate(img, mask, 0); nm = dilate(nm, mask, 0)
rim = np.full((SZ, SZ), .6, np.float32); rim[m] = ro; rim[690:711, 1478:1499] = .5; rim[:H0, :W0] += .40 * np.clip(sb, 0, 1); rim = dilate(rim[..., None], mask, 0)[..., 0]
save(f'{WORK}/skin_color.png', img / 255); save(f'{WORK}/skin_normal.png', nm * .5 + .5)
save(f'{WORK}/skin_orm.png', np.stack([np.ones_like(rim), np.clip(rim, 0, 1), np.zeros_like(rim)], 2))
np.savez(f'{WORK}/skin.npz', W=W, names=np.array(names), src=src, **low)
quick(f'{WORK}/v_skin.glb', [('skin', low, dict(color=f'{WORK}/skin_color.png', normal=f'{WORK}/skin_normal.png', orm=f'{WORK}/skin_orm.png'))])

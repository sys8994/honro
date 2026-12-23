"""Skin set for the H2 head.  python skin.py <h04 tex dir> <head.npz> <hairs.npz> <out dir> [<h04 hair.npz>]
Cleans the painted albedo (dark canthus blots, one-sided sideburn strokes, blue brow smear, candy lips), replaces the streaky bump by pores,
creases and lip lines laid out on the surface in millimetres, and writes 4096 masters plus the 2048 game set with more room for the face."""
import sys, os, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import raster as R
from scipy.spatial import cKDTree
S = 4096
lin = lambda a: np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda a: np.where(a < .0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - .055)
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s) if s < 24 else cv2.resize(cv2.GaussianBlur(cv2.resize(a, None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA), (0, 0), s / 8), (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR)
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def warp_axis(lo, hi, share, n=4097, soft=.05):
    """monotone 0..1 map that gives [lo,hi] the given share of the output; returns (x, w(x)) samples"""
    x = np.linspace(0, 1, n); a, b = share / (hi - lo), (1 - share) / (1 - hi + lo); m = ss(x, lo - soft, lo + soft) * (1 - ss(x, hi - soft, hi + soft)); d = b + (a - b) * m; w = np.cumsum((d[1:] + d[:-1]) / 2); w = np.r_[0, w]; return x, w / w[-1]


UV_U, UV_V = warp_axis(.275, .725, .80), warp_axis(.375, .84, .76)          # v up
def warp_uv(uv): return np.stack([np.interp(uv[..., 0], *UV_U), np.interp(uv[..., 1], *UV_V)], -1)
def to_game(img, size, inter=cv2.INTER_AREA):
    c = (np.arange(size) + .5) / size; u = np.interp(c, UV_U[1], UV_U[0]); v = 1 - np.interp(1 - c, UV_V[1], UV_V[0]); mx, my = np.meshgrid(u * img.shape[1] - .5, v * img.shape[0] - .5)
    return cv2.remap(G(img, .55), mx.astype(np.float32), my.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def fill(P, m):
    """push surface values outward over the seams"""
    out, w = P * m[..., None], m.astype(np.float32); acc = out.copy(); wt = w.copy()
    for s in (2, 6, 18, 60): b, c = G(out, s), G(w, s); k = (wt < .5) & (c > 1e-3); acc[k] = (b / np.maximum(c, 1e-6)[..., None])[k]; wt[k] = 1
    return acc


def main(tex, head, hairs, out, groom=None):
    os.makedirs(out, exist_ok=True); D = np.load(head); v, q, uv, L = D['sv'].astype(np.float32), D['sq'], D['suv'], D['lm68']; F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); T = np.concatenate([uv[:, [0, 1, 2]], uv[:, [0, 2, 3]]])
    s = 2048; tid, _, bc = R.raster(T * [s, -s] + [0, s], np.zeros((len(T), 3)), s, s); m = tid >= 0; P2 = fill(R.interp(v, F, tid, bc).astype(np.float32), m); up = lambda a: cv2.resize(a.astype(np.float32), (S, S), interpolation=cv2.INTER_LINEAR); P = up(P2)
    n2 = fill(R.interp(R.normals(v.astype(float), F), F, tid, bc).astype(np.float32), m)
    at = lambda c, r: up(np.exp(-(((P2 - np.float32(c)) / np.float32(r)) ** 2).sum(-1)))
    A = lin(cv2.imread(tex + '/seolo_albedo.png')[..., ::-1].astype(np.float32) / 255).astype(np.float32); lg = np.log(np.clip(A, 2e-3, 1))
    flip = lambda a: a[:, ::-1]
    # broad colour: both sides averaged, without what the photo painted into it (lid corners, sideburn strokes, brow smear)
    eye = np.maximum(at((L[37] + L[40]) / 2, (.024, .03, .012)), at((L[43] + L[46]) / 2, (.024, .03, .012))); browm = np.maximum.reduce([at(L[i] + [0, 0, .001], (.012, .03, .0085)) for i in range(17, 27)]); lipm = np.maximum.reduce([at(L[i], (.0085, .012, .0055)) for i in range(48, 60)])
    face = np.clip(at((0, 0, -.045), (.075, .06, .085)) * 1.6, 0, 1); med = np.median(lg[1500:2300, 1500:2600].reshape(-1, 3), 0)
    lo = G(lg, 34); lo = (lo + flip(lo)) / 2; hi = lg - G(lg, 34); wrong = np.clip(np.maximum(eye * 1.7, browm * 2.2), 0, 1)[..., None]
    rim = cKDTree(L[36:48])
    base = lo * (1 - wrong * .8) + (med + np.array([.02, -.02, -.03], np.float32)) * wrong * .8
    pale = np.log(np.clip(np.exp(hi).mean(-1), .05, 4)); streak = ss(np.abs(pale), .10, .22) * ss(np.abs(P[..., 0]), .034, .044)              # painted strokes on the jaw sides
    old = up((np.abs(P2[..., 0] - L[36][0] - .005) < .017) * (np.abs(P2[..., 2] - L[36][2] + .024) < .013) * (P2[..., 1] < .03) * 1.); keep = (.62 * (1 - G(old, 8)) * (1 - wrong[..., 0]) * (1 - .85 * streak))[..., None]; C = base + np.clip(hi, -.35, .25) * keep
    # lips: less pink, darker towards the line where they meet
    red = np.array([-.10, -.25, -.20], np.float32); lipw = np.clip((lg[..., 0] - lg[..., 1]) - (med[0] - med[1]) - .10, 0, .3) / .3 * np.clip(lipm * 1.6, 0, 1); lipw = G(lipw.astype(np.float32), 5)
    lum = lg.mean(-1, keepdims=True); C = C * (1 - lipw[..., None] * .75) + lipw[..., None] * .75 * (lum * .55 + (med.mean() - .20) * .45 + np.array([.42, -.17, -.25], np.float32))
    # sun and blood: nose, cheeks, ears; olive shade of a shaven beard
    N = lambda sc, seed: up(cv2.resize(cv2.GaussianBlur(np.random.default_rng(seed).normal(size=(1024, 1024)).astype(np.float32), (0, 0), sc) * sc * 3.5, (2048, 2048), interpolation=cv2.INTER_CUBIC))
    cheek = np.maximum(at(L[36] + [.004, .004, -.034], (.022, .04, .017)), at(L[45] + [-.004, .004, -.034], (.022, .04, .017))); nose = at(L[30], (.015, .02, .015)); C += (cheek * .6 + nose * .75)[..., None] * np.array([.055, -.050, -.060], np.float32)
    C += (N(5, 1) * .018 + N(14, 2) * .026)[..., None] * np.array([.7, 1.1, 1.2], np.float32) * face[..., None] + (N(9, 3) * .02)[..., None] * np.array([1, .2, .1], np.float32) * face[..., None]
    beard = np.clip(np.maximum.reduce([at((L[33] + L[51]) / 2, (.021, .02, .0055)), at(L[8] + [0, 0, .012], (.022, .03, .014)), .55 * at(L[5] + [.004, 0, .004], (.018, .03, .014)), .55 * at(L[11] + [-.004, 0, .004], (.018, .03, .014))]), 0, 1) * (1 - lipw); C += beard[..., None] * np.array([-.125, -.085, -.055], np.float32)
    # moist rim of the lids and the dark line at the lash roots
    H = np.load(hairs); rt = H['lashu_p'][:, 0]; rl = H['lashl_p'][:, 0]; near = lambda pts, w: up(np.exp(-(np.minimum(cKDTree(pts).query(P2.reshape(-1, 3), distance_upper_bound=.012)[0], .012).reshape(s, s) / w) ** 2)); du, dl = near(rt, .00085), near(rl, .0006)
    # the fold of the upper lid comes as close as the rim does: keep to the rim's own line on the sheet
    kk = cKDTree(P2.reshape(-1, 3)).query(rt)[1]; keepline = np.zeros((s, s), np.uint8)
    for sd in (-1, 1):
        k = kk[rt[:, 0] * sd > 0]; q = np.c_[k % s, k // s].astype(float); q = q[np.argsort(q[:, 0])]; pad = np.pad(q[:, 1], 30, mode='edge'); q[:, 1] = np.median(np.lib.stride_tricks.sliding_window_view(pad, 61), -1)[:len(q)]
        cv2.polylines(keepline, [np.round(q).astype(np.int32).reshape(-1, 1, 2)], False, 255, max(3, int(s * .0052)), cv2.LINE_AA)
    du *= np.clip(up(cv2.GaussianBlur(keepline.astype(np.float32) / 255, (0, 0), s * .0009)) * 1.3, 0, 1)
    du, dl = np.clip(G(du, 4) * 1.25, 0, 1), G(dl, 4); C += du[..., None] * np.array([-1.15, -1.0, -.95], np.float32) + dl[..., None] * np.array([-.18, -.30, -.30], np.float32)
    # scar: an old cut, brown-red, with the few cross scratches of the portrait
    rng = np.random.default_rng(8); eo, al = L[36], L[31]; tr = cKDTree(P2[m]); idx = np.argwhere(m)
    surf = lambda xz: tr.query(np.c_[xz[:, 0], np.interp(np.arange(len(xz)), [0, len(xz) - 1], [.004, -.012]), xz[:, 1]], k=1)[1]
    def on_skin(x, z): k = (np.abs(P2[..., 0] - x) < .0012) & (np.abs(P2[..., 2] - z) < .0012) & m & (P2[..., 1] < .03); return P2[k].mean(0)
    a0, a1 = np.array([eo[0] - .0075, eo[2] - .0325]), np.array([eo[0] + .0170, eo[2] - .0165]); line = []
    for t in np.linspace(0, 1, 60): p = a0 * (1 - t) + a1 * t + np.array([.25, -1.]) * .0007 * np.sin(np.pi * t) + np.array([0, 1.]) * .00022 * np.sin(23 * t + 1); line.append(on_skin(*p))
    line = np.array(line); w_ = .00050 * np.sin(np.pi * np.clip(np.linspace(.03, 1.02, 60), 0, 1)) ** .6; cuts = [(line, w_, 1.)]
    for t0, ln, an, st in ((.44, .0060, 1.05, .55), (.56, .0085, .30, .6), (.70, .0045, 1.5, .4), (.24, .0040, .15, .35)):
        c = line[int(t0 * 59)]; cuts.append((np.array([on_skin(c[0] + ln * (u - .5) * np.cos(an), c[2] + ln * (u - .5) * np.sin(an)) for u in np.linspace(0, 1, 16)]), np.full(16, .00030), st))
    nb = [on_skin(L[29][0] + dx, L[29][2] - .001 + dx * .55) for dx in np.linspace(-.0075, .0085, 24)]; cuts.append((np.array(nb), np.full(24, .00030), .5)); scar = np.zeros((s, s), np.float32); groove = scar.copy()
    for pts, w, st in cuts:
        pp = np.concatenate([pts[:-1] * (1 - f) + pts[1:] * f for f in (0, .25, .5, .75)]); ww = np.concatenate([w[:-1] * (1 - f) + w[1:] * f for f in (0, .25, .5, .75)]); d, i = cKDTree(pp).query(P2.reshape(-1, 3), distance_upper_bound=.006); ok = np.isfinite(d); g = np.zeros(s * s); g[ok] = st * np.exp(-(d[ok] / (ww[i[ok]] + 1e-5)) ** 2); h = np.zeros(s * s); h[ok] = st * (np.exp(-(d[ok] / (ww[i[ok]] * .9 + 1e-5)) ** 2) - .55 * np.exp(-((d[ok] - ww[i[ok]] * 2.2) / (ww[i[ok]] * 1.1 + 1e-5)) ** 2)); scar = np.maximum(scar, g.reshape(s, s).astype(np.float32)); groove = np.where(np.abs(h.reshape(s, s)) > np.abs(groove), h.reshape(s, s), groove).astype(np.float32)
    scar, groove = up(scar), up(groove); C += scar[..., None] * np.array([-.30, -.95, -.92], np.float32) + (G(scar, 9) * .5)[..., None] * np.array([.03, -.16, -.15], np.float32)
    # moles and freckles, a few
    for x, z, r, k in ((.026, -.052, .00075, .55), (-.031, -.060, .0006, .45), (.040, -.020, .0005, .4), (-.012, .034, .0005, .35)): c = on_skin(x, z); C += (up(np.exp(-(np.linalg.norm(P2 - c, axis=-1) / r) ** 3)) * k)[..., None] * np.array([-.55, -.9, -1.0], np.float32)
    # shade of the roots: strand density on the skull, so the cards never have to be solid at the hairline
    if groom:
        Q = np.load(groom); root = np.concatenate([Q[k + '_p'][:, 0].astype(np.float32) for k in ('base_36', 'olock_40', 'mlock_40', 'lock_40', 'side_12', 'nape_40', 'baby_10') if k + '_p' in Q]); dd, _ = cKDTree(root).query(P2.reshape(-1, 3), k=6, distance_upper_bound=.012); dd = np.where(np.isfinite(dd), dd, .012).mean(1).reshape(s, s).astype(np.float32); cover = up((1 - ss(dd, .0006, .0085)) ** 1.6) * (1 - np.clip(eye * 2, 0, 1)); cover = G(cover, 14); C += (cover ** 1.35)[..., None] * np.array([-1.75, -1.55, -1.40], np.float32)
    # inside the socket, seen past the tear duct: flesh, never black
    A2 = np.clip(np.exp(C), .002, .95); sock = np.zeros(len(v), bool); cv2.imwrite(out + '/albedo.png', (srgb(A2)[..., ::-1] * 255 + .5).clip(0, 255).astype(np.uint8))
    # --- relief in millimetres ---
    reg = np.zeros((S, S), np.float32); wf = (face * (1 - lipw)).astype(np.float32); k2 = m & (P2[..., 1] < .06) & (P2[..., 2] > -.13) & (P2[..., 2] < .075); pts = P2[k2]; print('relief texels', len(pts))
    def cells(step, seed, k=2):
        r = np.random.default_rng(seed); a = pts[r.permutation(len(pts))[:int(min(len(pts), .030 / step ** 2))]]; key = np.floor(a / step).astype(int); _, u = np.unique(key, axis=0, return_index=True); return cKDTree(a[u] + r.normal(size=(len(u), 3)) * step * .2).query(pts, k=k, workers=-1)
    d1, id1 = cells(.00115, 1); d2, _ = cells(.00062, 2); amp = np.random.default_rng(3).uniform(.35, 1, id1.max() + 1)[id1[:, 0]]
    pore = -np.exp(-(d1[:, 0] / .00021) ** 2) * amp * .085; mesh = -np.exp(-((d2[:, 1] - d2[:, 0]) / .00011) ** 2) * .030 - np.exp(-((d1[:, 1] - d1[:, 0]) / .00017) ** 2) * .034; r2 = np.zeros((s, s), np.float32); r2[k2] = pore + mesh
    por = at(L[30], (.022, .03, .022)) * .7 + cheek * .55 + at((0, -.01, .038), (.05, .05, .02)) * .35 + .42; rel = up(r2) * por * wf * (1 - .75 * np.clip(eye * 1.3, 0, 1)) + N(3, 9) * .010 * wf + N(7, 10) * .020 * wf
    # lip lines run across the lip; forehead and glabella carry the faintest creases, more when he frowns (morph)
    x = P[..., 0] * 1000; z = P[..., 2] * 1000; jt = N(6, 11); lines = np.abs(np.sin(x * 2.9 + jt * 1.3 + np.sign(z - L[62][2] * 1000) * x * .02 * np.abs(z - L[62][2] * 1000))) ** .55 - .7; rel += lipw * lines * .055 * (.6 + .4 * N(4, 12))
    for x0, st in ((-3.3, 1.), (3.7, .75)): rel -= .15 * st * np.exp(-((x - x0 - (z - 9) * .10 * np.sign(x0)) / .55) ** 2) * ss(z, 1.5, 6.) * (1 - ss(z, 12., 19.)) * (P[..., 1] < .03)
    for z0, st in ((27., .5), (34.5, .35)): rel -= .05 * st * np.exp(-((z - z0 - .0011 * x * x - 1.0 * np.sin(x * .12)) / .45) ** 2) * (1 - ss(np.abs(x), 18, 34)) * (P[..., 1] < .03)
    rel -= groove * .16; rel = rel.astype(np.float32); np.save(out + '/relief_mm.npy', rel.astype(np.float16)); lohi = .4; cv2.imwrite(out + '/bump.png', (np.clip(rel / lohi + .5, 0, 1) * 65535).astype(np.uint16))
    # roughness: oily T zone, dry cheeks, moist lids and lips; reflectance of pores drops
    ro = .50 - .085 * at(L[30] + [0, 0, .002], (.014, .02, .016)) - .055 * at((0, -.005, .032), (.034, .05, .022)) - .035 * cheek + .03 * beard - .13 * lipw - .17 * np.clip(du * .5 + dl + near(rl + np.array([0, .0012, .0008]), .0009), 0, 1) + N(4, 21) * .012 + N(11, 22) * .02 - scar * .06 + np.clip(-rel, 0, .06) * 1.5; ro = np.clip(ro, .26, .74); cv2.imwrite(out + '/rough.png', (ro * 65535).astype(np.uint16))
    # --- game set ---
    g = 2048; cv2.imwrite(out + '/game_color.png', (srgb(np.clip(to_game(A2.astype(np.float32), g), 0, 1))[..., ::-1] * 255 + .5).clip(0, 255).astype(np.uint8))
    # tangent space normal from the relief, doubled because mips and the frame soften it: texel size in millimetres along u and v of the warped layout
    Pg = to_game(P, g); rg = to_game(rel, g); du_ = np.linalg.norm(np.gradient(G(Pg, 3), axis=1), axis=-1) * 1000; dv_ = np.linalg.norm(np.gradient(G(Pg, 3), axis=0), axis=-1) * 1000; K = 2.0; gx = K * np.gradient(rg, axis=1) / np.clip(du_, .05, 3); gy = K * np.gradient(rg, axis=0) / np.clip(dv_, .05, 3); nm = np.stack([-gx, gy, np.ones_like(gx)], -1); nm /= np.linalg.norm(nm, axis=-1, keepdims=True); cv2.imwrite(out + '/game_normal.png', ((nm * .5 + .5)[..., ::-1] * 255 + .5).astype(np.uint8))
    cav = np.clip(1 + G(rg, 1.2) * 6, .6, 1); ears = up((np.abs(P2[..., 0]) > .066).astype(np.float32) * (P2[..., 1] > .055) * (P2[..., 1] < .115) * (P2[..., 2] < .03) * (P2[..., 2] > -.045)); thin = np.clip(G(ears, 6) * .95 + at(L[33] + [0, 0, .003], (.014, .012, .006)) * .6 + np.maximum(at(L[31], (.006, .01, .008)), at(L[35], (.006, .01, .008))) * .6 + lipw * .35 + np.clip(eye - .55, 0, 1) * .5, 0, 1)
    cv2.imwrite(out + '/game_orm.png', (np.clip(np.stack([cav, to_game(ro.astype(np.float32), g), to_game(thin.astype(np.float32), g)], -1), 0, 1) * 255 + .5).astype(np.uint8)); print('skin set', out)


if __name__ == '__main__': main(*sys.argv[1:6])

"""Curvature of the source surface into the game normal map.   python bake.py <head.npz> <head_game.npz> <skin dir>
The game head has a quarter of the source's faces; interpolated normals show its rows as bands. The difference to the
smooth source normal is stored in the tangent frame Three.js derives from the texture coordinates, under the pores of skin.py."""
import sys, os, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import raster as R
from scipy.spatial import cKDTree
from skin import warp_uv, G, ss
N = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9); toy = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); AT = np.array([0, 1.6135, .0805])


def stubble(face, Z, skin, S=2048):
    """The shaven beard as short strokes in the colour map; hairs this fine are not worth geometry in the game."""
    H = np.load(face + '/hairs.npz'); f, uv, v = Z['skin|f'], Z['skin|uv'], Z['skin|v']; D = S * 2; tid, _, bc = R.raster(uv[f] * [D, -D] + [0, D], np.zeros((len(f), 3)), D, D); yy, xx = np.where(tid >= 0); pos = R.interp(v, f, tid, bc)[yy, xx]
    p = toy(H['stubble_p'].astype(float)) + AT; lo, hi = p.reshape(-1, 3).min(0) - .004, p.reshape(-1, 3).max(0) + .004; k = ((pos > lo) & (pos < hi)).all(1); t = cKDTree(pos[k]); xy = np.c_[xx, yy][k]
    a, ia = t.query(p[:, 0]); b, ib = t.query(p[:, -1]); A, B = xy[ia], xy[ib]; ok = (a < .0015) & (np.linalg.norm(A - B, axis=1) < 26); ink = np.zeros((D, D), np.uint8)
    for i, j in zip(A[ok], (A + (B - A) * .8)[ok]): cv2.line(ink, (int(i[0]), int(i[1])), (int(j[0]), int(j[1])), 255, 1, cv2.LINE_AA)
    # brows and lash roots leave a stain too: density under the hairs near by, the whole brow from afar
    stain = np.zeros((D, D), np.uint8); q = toy(np.concatenate([H['brow_p'][:, :8], H['lashu_p'][:, :1].repeat(8, 1)]).astype(float)) + AT; full = cKDTree(pos[::3]); XY = np.c_[xx, yy][::3]; dq, iq = full.query(q.reshape(-1, 3)); iq = XY[iq].reshape(len(q), 8, 2); dq = dq.reshape(len(q), 8)
    for g, e in zip(iq, dq):
        if e.max() < .004 and np.abs(np.diff(g, axis=0)).max() < 30: cv2.polylines(stain, [g.astype(np.int32).reshape(-1, 1, 2)], False, 255, 2, cv2.LINE_AA)
    stain = np.clip(G(cv2.resize(stain, (S, S), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, 3.0) * 1.15, 0, .74)[..., None]; print('brow stain', float((stain > .3).mean()))
    ink = cv2.resize(ink, (S, S), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; shade = np.clip(G(ink, 7) * 1.1, 0, .22); c = cv2.imread(skin + '/game_color.png').astype(np.float32); m = np.clip(1 - ink * .50, .3, 1)[..., None] * (1 - shade[..., None] * np.array([.75, .95, 1.1])); c = c * m; c = c * (1 - stain) + stain * np.array([22., 26., 34.]); cv2.imwrite(skin + '/game_color_full.png', (c + .5).clip(0, 255).astype(np.uint8)); print('stubble', ok.sum())


def main(head, game, skin, S=2048):
    D, Z = np.load(head), np.load(game, allow_pickle=True); stubble(os.path.dirname(head), Z, skin); px = lambda uv: uv * [S, -S] + [0, S]
    def spread(a, m, sig):
        w = m.astype(np.float32); a = (a * w[..., None]).astype(np.float32); o = np.stack([G(a[..., i], sig) for i in range(3)], -1); return o / np.maximum(G(w, sig), 1e-4)[..., None]
    q = D['sq']; F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); t = warp_uv(D['suv']); T = np.concatenate([t[:, [0, 1, 2]], t[:, [0, 2, 3]]]); v = toy(D['sv'].astype(float)); tid, _, bc = R.raster(px(T), np.zeros((len(T), 3)), S, S); m = tid >= 0
    hi = R.interp(R.normals(v, F), F, tid, bc); pos = R.interp(v + AT, F, tid, bc); fine = N(spread(hi, m, 2.2)); soft = N(spread(hi, m, 5.)); k = G((np.linalg.norm(fine - soft, axis=-1) > .10).astype(np.float32), 4)[..., None]; hi = N(soft * (1 - np.clip(k * 2, 0, 1)) + fine * np.clip(k * 2, 0, 1))     # smooth where the skin is smooth, sharp at lids and lips
    f, uv, lv, ln = Z['skin|f'], Z['skin|uv'], Z['skin|v'], Z['skin|n']; P = uv[f]; tl, _, bl = R.raster(px(P), np.zeros((len(f), 3)), S, S); ml = tl >= 0; lo = N(R.interp(ln, f, tl, bl)); lp = R.interp(lv, f, tl, bl)
    e1, e2 = lv[f[:, 1]] - lv[f[:, 0]], lv[f[:, 2]] - lv[f[:, 0]]; d1, d2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
    dU, dV = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det, (e2 * d1[:, :1] - e1 * d2[:, :1]) / det; fn = N(np.cross(e1, e2)); gu, gv = np.cross(dV, fn), np.cross(fn, dU); s_ = np.sign((gu * dU).sum(1, keepdims=True)); gu, gv = gu * s_, gv * s_
    # Three: T,B are the uv gradients on the surface, both scaled by the longer one
    J = np.linalg.norm(np.cross(dU, dV), axis=1, keepdims=True); gu, gv = gu / np.maximum(J, 1e-12), gv / np.maximum(J, 1e-12); sc = 1 / np.maximum(np.linalg.norm(gu, axis=1), np.linalg.norm(gv, axis=1))[:, None]; gu, gv = gu * sc, gv * sc
    tt = np.maximum(tl, 0); a, b = gu[tt], gv[tt]; a = a - lo * (a * lo).sum(-1, keepdims=True); b = b - lo * (b * lo).sum(-1, keepdims=True); c = (hi * lo).sum(-1); ra, rb = (hi * a).sum(-1), (hi * b).sum(-1); aa, bb, ab = (a * a).sum(-1), (b * b).sum(-1), (a * b).sum(-1); dt = np.maximum(aa * bb - ab * ab, 1e-6); x, y = (ra * bb - rb * ab) / dt, (rb * aa - ra * ab) / dt
    same = 1 - ss(np.linalg.norm(pos - lp, axis=-1), .0008, .003); w = (m & ml & (c > .5)) * same; x, y = [np.clip(np.nan_to_num(g / np.maximum(c, .2)), -.6, .6) * w for g in (x, y)]; mean = (float(np.abs(x[w > .5]).mean()), float(np.abs(y[w > .5]).mean()))
    n = cv2.imread(skin + '/game_normal.png')[..., ::-1].astype(np.float32) / 255 * 2 - 1; nx, ny = n[..., 0] / n[..., 2] + x, n[..., 1] / n[..., 2] + y; o = N(np.stack([nx, ny, np.ones_like(nx)], -1)); cv2.imwrite(skin + '/game_normal_full.png', ((o * .5 + .5)[..., ::-1] * 255 + .5).clip(0, 255).astype(np.uint8)); print('baked, mean slope', mean)


if __name__ == '__main__': main(*sys.argv[1:4])

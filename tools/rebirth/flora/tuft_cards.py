"""Bakes whole clumps (silver grass leaves, mountain grass, bushes with their stems) from their own lod0 into the tuft_* cells of the leaf atlas, for the crossed
cards of lod2. Runs after leaf_atlas.py and before shrubs.py; writes the card frames to tufts_fit.json.
"""
from kit import *
import json
import leaf_atlas as LA, needle_atlas as NA, shrubs as S
from PIL import Image
from scipy import ndimage as ndi
from pine_cards import bake_material

KEYS = ('eulalia_v1', 'eulalia_v2', 'grassclump_v1', 'grassclump_v2', 'grassclump_v3', 'shrub_v1', 'shrub_v2', 'shrub_v3'); SKIP = ('plume', 'seed')
GAIN = {'eulalia': .90, 'grassclump': .92, 'shrub': .95}      # the flat pictures catch more light than the clump
SHARE = {'eulalia': .80, 'eulalia_v2': .90, 'grassclump': .70, 'shrub': .84, 'shrub_v3': .90}      # of the area lod0 covers at the lod2 switch


def clump(key):
    """Cards (slot 1) and wood (slot 0) of lod0 as arrays."""
    kind, v = key.split('_'); keep = {}
    def grab(s, lod, mats, k, seg, extra=(), shape=True, drop=()): s.build_wood(0, None if kind == 'shrub' else ()); m = s.wood; m.merge(s.mesh([c for c in s.cards if c['group'] not in SKIP], 0, 1., {g: q[0] for g, q in seg.items()}), 1); keep['m'] = m.arrays()
    old, S.Plant.finish = S.Plant.finish, grab
    try: S.KINDS[kind][0](v, 0, None)
    finally: S.Plant.finish = old
    return keep['m']


def main():
    rb.reset(); size, pad, parts, k, fit, meshes = LA.SIZE, 7, [[], [], [], [], [], []], 0, {}, {}
    for key in KEYS:
        v, n, uv, c, f, mi = clump(key); leaf = np.zeros(len(v), bool); leaf[f[mi == 1]] = True; meshes[key] = (v, uv, f[mi == 1]); x, y, w, h = LA.CELLS['tuft_' + key]; lo, hi = np.percentile(v[:, 0], [.3, 99.7]); y0, y1 = max(v[:, 1].min(), -.03), v[:, 1].max(); cx, hw = (lo + hi) / 2, (hi - lo) / 2; sx, sy = (w - 2 * pad) / size / (2 * hw), (h - pad - 2) / size / (y1 - y0)
        fit[key] = dict(x=float(cx), w=float(2 * hw * w / (w - 2 * pad)), h=float((y1 - y0) * h / (h - pad - 2)), y0=float(y0)); lim = (w / 2 - pad + 2) / size
        P = np.stack([np.clip((v[:, 0] - cx) * sx, -lim, lim) + (x + w / 2) / size, np.maximum(v[:, 1] - y0, 0) * sy + 1 - (y + h - 2) / size, v[:, 2] * .05], 1); m = n.copy(); m[:, 2] = np.abs(m[:, 2]); m = unit(m * .55 + V(0, .85, 0)); m[:, 2] = np.maximum(m[:, 2], .10)
        tint = (.69 + .31 * c[:, :1]) / .975 * lerp(V(.84, .92, .96), V(1.16, 1.05, .86), c[:, 2:] * .6 + .2) / lerp(V(.84, .92, .96), V(1.16, 1.05, .86), .5); tint = np.where(leaf[:, None], tint, c) * GAIN[key.split('_')[0]]
        for lst, a in zip(parts, (P, uv, tint, f + k, unit(m) * .5 + .5, mi)): lst.append(a)
        k += len(v)
    P, U, T, F, Q, M = (np.concatenate(a) for a in parts); me = fast_mesh('tufts', P, F, U, extra={'tint': T, 'nrm': Q}); mats = [bake_material('w', tex('maple_bark_color'), False), bake_material('t', tex('leaves_color'), True)]; [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index', M.astype(np.int32)); me.update(); sc = bpy.context.scene
    ob = bpy.data.objects.new('tufts', me); sc.collection.objects.link(ob); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1; co = bpy.data.objects.new('c', cam); co.location = (.5, .5, 5); sc.collection.objects.link(co); sc.camera = co; sc.cycles.transparent_max_bounces = 128; out = []
    for attr, sp in (('tint', 24), ('nrm', 8)):
        for m in mats: m.node_tree.nodes['switch'].inputs[0].default_value = float(attr == 'nrm'); m.node_tree.nodes['attr'].attribute_name = attr
        A = NA.render(ob, attr, f'{WORK}/tuft_{attr}.exr', sp, size); a = A[..., 3]; out.append((NA.fill_transparent(A[..., :3] / np.maximum(a, 1e-4)[..., None], a), a))
    (col, a), (nr, _) = out; json.dump(fit, open(S.TUFT, 'w')); al = np.clip(a * 1.1, 0, 1); src = np.asarray(Image.open(tex('leaves_color')).getchannel('A').resize((size, size))).astype(np.float32) / 255
    for key in KEYS:          # erode the alpha until three crossed cards cover a little less than the clump does (loose cards add the rest)
        kind = key.split('_')[0]; px = S.SWITCH[kind][1]; v, uv, f = meshes[key]; ref = coverage(v, uv, f, src, size, px) * SHARE.get(key, SHARE[kind]); x, y, w, h = LA.CELLS['tuft_' + key]; cell = (slice(y, y + h), slice(x, x + w)); soft = ndi.gaussian_filter(a[cell], .8); lo, hi = -.4, .9; plant = S.Plant(key, 0, (0, 0, 0)); tv, _, tu, _, tf, _ = plant.mesh(S.tufts(key), 2, 1., dict(tuft=(2, 1))).arrays()
        for _ in range(8):
            g = (lo + hi) / 2; al[cell] = np.clip((soft - g) * 1.6, 0, 1); area = coverage(tv, tu, tf, al, size, px); lo, hi = (g, hi) if area > ref else (lo, g)
        print(f'{key}: crossed cards {area:.3f} m2, wanted {ref:.3f}, alpha cut {g:.2f}')
    y = min(LA.CELLS['tuft_' + q][1] for q in KEYS); s = np.where(col <= .0031308, col * 12.92, 1.055 * np.clip(col, 0, 1) ** (1 / 2.4) - .055); nr = unit(nr * 2 - 1)
    im = np.asarray(Image.open(tex('leaves_color')).convert('RGBA').resize((size, size))).astype(float) / 255; im = im.copy(); im[y:] = np.dstack([s, al])[y:]; NA.save_webp(im, 'leaves_color', 90)
    q = np.asarray(Image.open(tex('leaves_normal')).convert('RGB').resize((1024, 1024))).astype(float) / 255; q = q.copy(); q[y // 2:] = np.asarray(Image.fromarray(((nr * .5 + .5) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS))[y // 2:] / 255.; NA.save_webp(q, 'leaves_normal', 88)
    o = np.asarray(Image.open(tex('leaves_orm')).convert('RGB').resize((512, 512))).astype(float) / 255; o = o.copy(); o[y // 4:] = V(1, .93, 0); NA.save_webp(o, 'leaves_orm', 80)


if __name__ == '__main__': main()

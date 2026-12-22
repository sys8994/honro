"""Render modelled grass blades (photo fibre detail from CC0 blade scans) into clump cards: colour, normal, alpha."""
from common import *
import bpy, math
import rb_common as rb

BLADES = [('Foliage001', k) for k in (1, 3, 4, 5, 7)]


def blade_sources():
    """crop straight blades from Foliage001, normalise their luminance; returns image path and uv boxes"""
    col, op = acg('Foliage001', 'Color'), acg('Foliage001', 'Opacity')
    lab, n = ndi.label(ndi.binary_dilation(op > .4, iterations=2)); boxes = []
    for s in ndi.find_objects(lab):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if h > 1200 and w < 330: boxes.append((s[1].start, s[0].start, s[1].stop, s[0].stop))
    boxes.sort(); boxes = boxes[:-1]
    l = lum(lin(col)); m = op > .8
    base = ndi.gaussian_filter(np.where(m, l, 0), 60) / np.maximum(ndi.gaussian_filter(m.astype(np.float32), 60), .02)
    d = np.clip(l / np.maximum(base, .01), .45, 1.9); d = dilate_fill(d, m)
    save(TMP + '/blade_detail.png', np.dstack([d / 2] * 3 + [op]))
    H, W = op.shape
    return TMP + '/blade_detail.png', [(a / W, 1 - d_ / H, c / W, 1 - b / H) for a, b, c, d_ in boxes]


# colour ramps root -> tip, sRGB 0..255
RAMPS = {
    'olive': [(128, 118, 78), (97, 98, 52), (92, 97, 50), (104, 104, 56), (134, 118, 66)],
    'green': [(120, 116, 74), (82, 93, 48), (76, 90, 46), (84, 95, 50), (108, 104, 60)],
    'ochre': [(136, 114, 74), (142, 118, 68), (150, 124, 70), (160, 132, 78), (170, 142, 92)],
    'straw': [(150, 126, 86), (172, 146, 98), (182, 156, 108), (188, 164, 118), (176, 150, 106)],
    'rust': [(118, 92, 62), (130, 94, 58), (140, 100, 60), (146, 106, 66), (150, 116, 78)],
}


def card(name, w, h, px, spec, seed):
    """spec: list of (count, ramp, height range, lean range, curl range, width range, spread)"""
    rng = np.random.default_rng(seed); sc = rb.reset(); img, boxes = blade_sources_cache
    V, F, UV, C = [], [], [], []; order = []
    for cnt, ramp, hr, lean, curl, wr, spread in spec:
        for _ in range(cnt): order.append((ramp, hr, lean, curl, wr, spread))
    rng.shuffle(order); S = 14
    for i, (ramp, hr, lean, curl, wr, spread) in enumerate(order):
        L = rng.uniform(*hr) * h; wd = rng.uniform(*wr); depth = i / max(1, len(order) - 1)      # 0 back .. 1 front
        x = rng.normal(0, .5) * spread * w * .5; x = np.clip(x, -w * .36, w * .36)
        a = rng.uniform(*lean) * (1 if rng.random() < .5 + .8 * x / w else -1); c = rng.uniform(*curl) * np.sign(a)
        box = boxes[rng.integers(len(boxes))]; tilt = rng.uniform(-.5, .5); r = np.array(RAMPS[ramp], np.float32) / 255 * {'straw': .86, 'ochre': .88, 'rust': .9}.get(ramp, .97)
        jit = rng.normal(1, .10) * np.array([1, 1 + rng.normal(0, .02), 1 + rng.normal(0, .05)]); p = np.array([x, 0., -.004]); b0 = len(V)
        ph = rng.uniform(0, 6)
        lim = rng.uniform(.12, .47)
        for _try in range(14):                                                                    # reduce lean until the tip stays on the card
            q = np.array([x, 0.]); mx = 0
            for s in range(S + 1):
                t = s / S; ang = a + c * t ** 1.6 + .05 * math.sin(ph + 5 * t); mx = max(mx, abs(q[0]))
                q += np.array([math.sin(ang), math.cos(ang)]) * L / S
            if mx < w * lim: break
            a *= .84; c *= .86; x *= .9
        p[0] = x
        for s in range(S + 1):
            t = s / S; ang = a + c * t ** 1.6 + .05 * math.sin(ph + 5 * t)
            d = np.array([math.sin(ang), math.cos(ang)]); side = np.array([d[1], -d[0]])
            ww = wd * (.55 + .45 * min(1, t * 5)) * (1 - max(0, (t - .55) / .45) ** 1.7 * .85) * .5
            col = lin(np.array([np.interp(t * 4, range(5), r[:, k]) for k in range(3)])) * jit * (.72 + .28 * depth)
            for k in (-1, 0, 1):
                V.append((p[0] + side[0] * ww * k, -.02 * depth * 1. - .004 * t - (.35 * ww if k == 0 else 0) + tilt * ww * k, p[2] + side[1] * ww * k)); C.append(col)
            p[0] += d[0] * L / S; p[2] += d[1] * L / S
        for s in range(S):
            for k in range(2):
                q = [b0 + s * 3 + k, b0 + s * 3 + k + 1, b0 + s * 3 + k + 4, b0 + s * 3 + k + 3]; F.append(q)
                t0, t1 = .02 + .97 * s / S, .02 + .97 * (s + 1) / S
                for kk, t in ((k, t0), (k + 1, t0), (k + 1, t1), (k, t1)):
                    UV.append((box[0] + (box[2] - box[0]) * (.12 + .38 * kk), box[1] + (box[3] - box[1]) * t))
    m = bpy.data.materials.new('b'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, K = nt.nodes.new, nt.links.new
    tx = N('ShaderNodeTexImage'); tx.image = rb.load_image(img, 'Non-Color'); at = N('ShaderNodeVertexColor'); at.layer_name = 'Color'
    mul = N('ShaderNodeVectorMath'); mul.operation = 'MULTIPLY'; mu2 = N('ShaderNodeVectorMath'); mu2.operation = 'SCALE'; mu2.inputs['Scale'].default_value = 2
    K(tx.outputs[0], mul.inputs[0]); K(at.outputs[0], mul.inputs[1]); K(mul.outputs[0], mu2.inputs[0])
    geo = N('ShaderNodeNewGeometry'); nm = N('ShaderNodeVectorMath'); nm.operation = 'MULTIPLY_ADD'
    nm.inputs[1].default_value = (.5, -.5, .5); nm.inputs[2].default_value = (.5, .5, .5); K(geo.outputs['Normal'], nm.inputs[0])
    em = N('ShaderNodeEmission'); o = N('ShaderNodeOutputMaterial'); K(em.outputs[0], o.inputs[0])
    ob = rb.mesh_object('g', V, F, UV, C, m)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co)
    co.location = (0, -2, h / 2); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = 1.
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = px; sc.view_settings.view_transform = 'Raw'; sc.display_settings.display_device = 'sRGB'
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '32'
    out = []
    for which, sock in (('c', mu2.outputs[0]), ('n', nm.outputs[0])):
        K(sock, em.inputs[0]); sc.render.filepath = f'{TMP}/{name}_{which}.exr'; bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(sc.render.filepath); im.colorspace_settings.name = 'Non-Color'
        a = np.empty(px[0] * px[1] * 4, np.float32); im.pixels.foreach_get(a); out.append(a.reshape(px[1], px[0], 4)[::-1])
    c, n = out; al = c[..., 3]; a1 = np.maximum(al, 1e-4)[..., None]
    np.savez_compressed(f'{WORK}/cards/{name}.npz', color=c[..., :3] / a1, normal=(n[..., :3] / a1)[..., [0, 2, 1]], alpha=al)   # colour is linear


G, O, H, S, R = 'green', 'olive', 'ochre', 'straw', 'rust'
UP, ARCH = (.0, .32), (.05, .5)
CARDS = {
    # name: (width m, height m, px, blades)
    'short0': (.16, .16, (256, 256), [(15, O, (.5, .97), UP, (.0, .5), (.0034, .0052), .9), (9, G, (.4, .85), UP, (.1, .6), (.0034, .005), .9), (8, H, (.35, .8), UP, (.2, .9), (.003, .0044), 1.)]),
    'short1': (.16, .16, (256, 256), [(12, G, (.45, .9), UP, (.1, .7), (.0034, .005), 1.), (11, O, (.45, .97), UP, (.0, .7), (.0034, .005), .9), (9, S, (.3, .75), ARCH, (.2, 1.), (.0028, .0042), 1.)]),
    'short2': (.16, .16, (256, 256), [(14, H, (.4, .95), UP, (.1, .7), (.003, .0046), 1.), (9, O, (.45, .9), UP, (.0, .7), (.0034, .005), .9), (9, S, (.3, .8), ARCH, (.2, 1.1), (.0028, .0042), 1.)]),
    'mid0': (.24, .42, (288, 504), [(14, O, (.55, .95), (.02, .24), (.2, .9), (.0042, .0064), .75), (9, G, (.45, .85), (.02, .3), (.2, 1.), (.0042, .0062), .8), (10, H, (.4, .92), (.05, .35), (.3, 1.2), (.0032, .005), .8), (6, O, (.2, .45), (.05, .4), (.3, 1.2), (.0032, .005), 1.)]),
    'mid1': (.24, .42, (288, 504), [(16, O, (.5, .97), (.02, .28), (.1, .8), (.004, .006), .8), (8, S, (.45, .9), (.05, .35), (.3, 1.2), (.0032, .005), .8), (7, G, (.4, .8), (.02, .3), (.3, 1.), (.004, .006), .8), (6, H, (.2, .45), (.05, .4), (.3, 1.2), (.0032, .005), 1.)]),
    'dry0': (.24, .42, (288, 504), [(14, S, (.45, .95), (.03, .4), (.3, 1.5), (.0036, .0056), .8), (10, H, (.35, .9), (.03, .45), (.4, 1.7), (.0032, .005), .8), (6, R, (.3, .8), (.1, .5), (.4, 1.6), (.0032, .005), .8)]),
    'dry1': (.24, .42, (288, 504), [(12, H, (.45, .95), (.03, .4), (.2, 1.3), (.0036, .0056), .8), (12, S, (.35, .85), (.1, .5), (.5, 1.9), (.0032, .005), .9), (6, O, (.3, .8), (.05, .4), (.4, 1.2), (.0036, .0054), .8)]),
}
if __name__ == '__main__':
    os.makedirs(WORK + '/cards', exist_ok=True); blade_sources_cache = blade_sources(); print(len(blade_sources_cache[1]), 'blades')
    only = sys.argv[1:]
    for i, (k, (w, h, px, spec)) in enumerate(CARDS.items()):
        if only and k not in only: continue
        card(k, w, h, px, spec, 11 + i)
    ims = []
    for k in CARDS:
        d = np.load(f'{WORK}/cards/{k}.npz'); a = d['alpha'][..., None]; ims += [srgb(d['color']) * a + .25 * (1 - a), d['normal'] * a + .25 * (1 - a)]
    H_ = max(i.shape[0] for i in ims); save(TMP + '/cards.png', np.concatenate([np.pad(i, ((H_ - i.shape[0], 0), (0, 4), (0, 0))) for i in ims], 1))

"""lod3 of the pines: three upright crossed pictures and two domed storey cards baked from lod0, plus a thin trunk; one atlas for all variants.

Atlas `pinecard_color` 2048 x 2048 with `pinecard_normal` 1024: one row per variant, three side views (azimuth 0, 60, 120 degrees) and the
lower and upper storey from above, all without the trunk (it is real geometry). The bottom 48 px strip is trunk bark (u = height).
Every plane is two quads back to back, so a shader that flips back faces never shows one. The normal map points mostly up, like the tufts
it stands for: the crown keeps its brightness when the sun goes round it.
"""
from kit import *
import needle_atlas as NA
from scipy import ndimage as ndi
from PIL import Image

AZ = (0, 60, 120)
def sheet(size=2048, stem='pinecard', trunk=(-.25, .42, 2.12, 3.35), strip=(-.25, 6.35), red=(1.7, 2.7), fit=None):
    """Where the pictures of a family lie. trunk: heights of the rows of its card trunk, on the runtime's stretch limits; strip: height range of
    the bark strip and where it turns red; fit: level and from above, measured in the real renderer, which shows less of thin leftovers than coverage() counts."""
    global SIZE, CH, TOP, STRIP, PAD, XS, TOPH, STEM, TRUNK, TRUNK_Y, RED, FIT; k = size // 1024
    SIZE, CH, TOP, STRIP, PAD, TOPH = size, 192 * k, 20 * k, 24 * k, 9 * k, 176 * k       # PAD: empty rim of a cell, wide enough for four mip levels at 2048
    XS = tuple((a * k, b * k) for a, b in ((0, 224), (224, 224), (448, 224), (672, 176), (848, 176))); STEM, TRUNK, TRUNK_Y, RED, FIT = stem, trunk, strip, red, fit or {}
sheet(fit={'v1': (1.19, 1.08), 'v2': (1.18, 1.09), 'v3': (1.20, 1.10), 'v4': (1.30, 1.11), 'v5': (1.29, 1.12)})
GAIN = V(.88, .88, .94)       # matches the lit mean colour of lod2


def bake_material(name, img, foliage):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new
    out, em, tr, mix, tx, at, mul, sw = N('ShaderNodeOutputMaterial'), N('ShaderNodeEmission'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeMixShader'), N('ShaderNodeTexImage'), N('ShaderNodeAttribute'), N('ShaderNodeMix'), N('ShaderNodeMix')
    tx.image = rb.load_image(img); at.name = 'attr'; at.attribute_name = 'tint'; mul.data_type = sw.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1.; sw.name = 'switch'; sw.inputs[0].default_value = 0.
    nt.links.new(tx.outputs[0], mul.inputs[6]); nt.links.new(at.outputs['Color'], mul.inputs[7]); nt.links.new(mul.outputs[2], sw.inputs[6]); nt.links.new(at.outputs['Color'], sw.inputs[7]); nt.links.new(sw.outputs[2], em.inputs[0])
    if foliage:
        gt = N('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .4; nt.links.new(tx.outputs[1], gt.inputs[0]); nt.links.new(gt.outputs[0], mix.inputs[0])
        nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs[0])
    else: nt.links.new(em.outputs[0], out.inputs[0])
    return m


def read(ob):
    me = ob.data; n = len(me.vertices); v = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    nl = len(me.loops); li = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', li); uv = np.empty(nl * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); nr = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', nr)
    c = np.empty(n * 4, np.float32); me.color_attributes[0].data.foreach_get('color', c); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi)
    U, N = np.zeros((n, 2)), np.zeros((n, 3)); U[li] = uv.reshape(-1, 2); N[li] = nr.reshape(-1, 3); th = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
    return th(v), th(N), U, c.reshape(-1, 4)[:, :3], li.reshape(-1, 3), mi


def frames(t, v, crown):          # crown: which vertices are foliage
    """Card frames of a crown: centre and half width of the side views; height split, centre and half size of the two storeys."""
    c = v[crown]; m = (np.percentile(c, .2, 0) + np.percentile(c, 99.8, 0)) / 2; r = np.percentile(np.hypot(c[:, 0] - m[0], c[:, 2] - m[2]), 99.8) + .02; y0, y1 = c[:, 1].min() - .02, c[:, 1].max() + .02
    hubs = np.array([h[2] for h in t.hubs]); w = np.array([h[1] ** 2 for h in t.hubs]); o = np.argsort(hubs[:, 1]); cut = hubs[o, 1][np.searchsorted(np.cumsum(w[o]), w.sum() * .52)]; low = hubs[:, 1] <= cut; st = []
    if (~low).sum() < 2: low = hubs[:, 1] < np.median(hubs[:, 1])
    split = (hubs[low, 1].max() + hubs[~low, 1].min()) / 2
    for s in (low, ~low): h = hubs[s]; rr = np.array([q[1] for q in t.hubs])[s] + .14; a, b = (h - rr[:, None]).min(0), (h + rr[:, None]).max(0); q = (a + b) / 2; st.append((q[0], np.average(h[:, 1], weights=w[s]) + .10, q[2], max(b[0] - a[0], b[2] - a[2]) / 2))
    return dict(x=m[0], z=m[2], r=r, y0=y0, y1=y1, split=split, storey=st)


def bake(objs, keys, trees, samples=10):
    """Lay out rotated copies of every lod0 in front of one orthographic camera."""
    sc = bpy.context.scene; hidden = [o for o in sc.objects if not o.hide_render]
    for o in hidden: o.hide_render = True
    mats = [bake_material(f'b{i}', tex(n), i == 2) for i, n in enumerate(('pine_bark_color', 'pine_upper_color', 'needles_color'))]; parts, info, k = [[], [], [], [], [], []], {}, 0; e = PAD / SIZE
    for r, key in enumerate(keys):
        v, n, uv, c, f, mi = read(objs[key + '_0']); t, bare = trees[key]; trunk = np.zeros(len(v), bool); trunk[:bare[0]] = True; trunk[t.bark.count:t.bark.count + bare[1]] = True; use = ~trunk[f].any(1); fol = np.zeros(len(v), bool); fol[f[mi == 2]] = True; fol &= v[:, 1] > t.CROWN; fr = info[key] = frames(t, v, fol)
        shade = (.69 + .31 * c[:, :1]) / .985; hue = lerp(V(.84, .92, .96), V(1.16, 1.05, .86), (c[:, 2:] * .6 + .2)) / lerp(V(.84, .92, .96), V(1.16, 1.05, .86), .5); tint = np.where(fol[:, None], shade * hue * GAIN, c)
        views = [(np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]), use) for a in np.radians(AZ)]; flat = np.array([[1, 0, 0], [0, 0, -1.], [0, 1, 0]]); fy = v[f][:, :, 1].mean(1); views += [(flat, use & (fy < fr['split'] + .06)), (flat, use & (fy > fr['split'] - .06))]
        for q, (R, sel) in enumerate(views):
            x0, w = XS[q]
            if q < 3: p = (v - [fr['x'], 0, fr['z']]) @ R.T; sx, sy = (w / SIZE - 2 * e) / (2 * fr['r']), (CH / SIZE - 2 * e) / (fr['y1'] - fr['y0']); X, Y = p[:, 0] * sx, (p[:, 1] - fr['y0']) * sy + e; H = CH
            else: cx, _, cz, h = fr['storey'][q - 3]; p = (v - [cx, 0, cz]) @ R.T; sx = (w / SIZE - 2 * e) / (2 * h); X, Y = p[:, 0] * sx, p[:, 1] * sx + TOPH / SIZE / 2; H = TOPH
            lim = w / SIZE / 2 - e * .8; X = np.clip(X, -lim, lim) + (x0 + w / 2) / SIZE; Y = np.clip(Y, e * .8, H / SIZE - e * .8) + 1 - (TOP + (r + 1) * CH) / SIZE; m = n @ R.T
            if q < 3: m[:, 2] = np.abs(m[:, 2])
            m = unit(m * .50 + (V(0, 1.05, -.12) if q < 3 else V(0, 0, .9))); m[:, 2] = np.maximum(m[:, 2], .06); m = unit(m); cut = f[sel]          # lit from the sky first, whatever side is seen
            for lst, a in zip(parts, (np.stack([X, Y, p[:, 2] * .05], 1), uv, tint, cut + k, mi[sel], m * .5 + .5)): lst.append(a)
            k += len(v)
    g = 64; h = np.linspace(*TRUNK_Y, g); w = STRIP / SIZE; T = lerp(V(.45, .43, .40), V(.85, .43, .24), smooth(*RED, h)[:, None])          # bark strip
    P = np.concatenate([np.stack([np.linspace(0, 1, g), np.full(g, yy), np.zeros(g)], 1) for yy in (0, w - .002)]); U = np.concatenate([np.stack([np.full(g, u), h], 1) for u in (0, .5)]); i = np.arange(g - 1); F = np.concatenate([np.stack([i, i + 1, i + g + 1], 1), np.stack([i, i + g + 1, i + g], 1)])
    for lst, a in zip(parts, (P, U, np.tile(T, (2, 1)), F + k, np.zeros(len(F), int), np.tile(V(.5, .5, 1), (2 * g, 1)))): lst.append(a)
    P, U, T, F, M, Q = (np.concatenate(a) for a in parts); me = fast_mesh('cardbake', P, F, U, extra={'tint': T, 'nrm': Q}); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index', M.astype(np.int32)); me.update()
    ob = bpy.data.objects.new('cardbake', me); sc.collection.objects.link(ob); cam = bpy.data.cameras.new('cb'); cam.type = 'ORTHO'; cam.ortho_scale = 1; co = bpy.data.objects.new('cb', cam); co.location = (.5, .5, 5); sc.collection.objects.link(co); sc.camera = co; sc.cycles.transparent_max_bounces = 128
    out = []
    for attr, sp in (('tint', samples), ('nrm', 4)):
        for m in mats: m.node_tree.nodes['attr'].attribute_name = attr; m.node_tree.nodes['switch'].inputs[0].default_value = float(attr == 'nrm')
        class O: data = type('D', (), {'materials': [mats[0]]})
        A = NA.render(O, attr, f'{WORK}/card_{attr}.exr', sp, SIZE); a = A[..., 3]; out.append((NA.fill_transparent(A[..., :3] / np.maximum(a, 1e-4)[..., None], a), a))
    bpy.data.objects.remove(ob); bpy.data.objects.remove(co)
    for o in hidden: o.hide_render = False
    (col, a), (nr, _) = out; a[-STRIP:] = 1; nr = unit(nr * 2 - 1); nr[-STRIP:] = V(0, 0, 1); return info, col, nr, a


def cell(r, q):
    x, w = XS[q]; h = CH if q < 3 else TOPH; y = TOP + (r + 1) * CH; e = PAD * .5 / SIZE; return x / SIZE + e, 1 - y / SIZE + e, (x + w) / SIZE - e, 1 - (y - h) / SIZE - e


def crown_cards(r, fr):
    m = Mesh(); grow = lambda size, px: size * (px - PAD) / (px - 2 * PAD); top = fr['y1']; data = lambda p: np.stack([np.full(len(p), .95), .5 * smooth(fr['y0'], top, p[:, 1]) * smooth(.1, fr['r'], np.hypot(p[:, 0] - fr['x'], p[:, 2] - fr['z'])), np.full(len(p), .5)], 1)
    hw, hh, yc = grow(fr['r'], XS[0][1]), grow((top - fr['y0']) / 2, CH), (top + fr['y0']) / 2
    for q, az in enumerate(AZ):
        a = np.radians(az); s = V(np.cos(a), 0, -np.sin(a)); d = V(np.sin(a), 0, np.cos(a)); u0, v0, u1, v1 = cell(r, q); P = np.array([V(fr['x'], yc + y * hh, fr['z']) + s * x * hw for y in (-1, 1) for x in (-1, 1)])
        for k in (1, -1): m.add(P + d * .006 * k, np.tile(d * k, (4, 1)), [(u0, v0), (u1, v0), (u0, v1), (u1, v1)], data(P), [(0, 1, 3)[::k], (0, 3, 2)[::k]])
    for q, (x, y, z, h) in enumerate(fr['storey']):          # shallow dome: centre high, four corners sagging
        h = grow(h, XS[3][1]); u0, v0, u1, v1 = cell(r, 3 + q); P = np.array([V(x, y, z)] + [V(x + i * h, y - .30, z - j * h) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); U = [((u0 + u1) / 2, (v0 + v1) / 2), (u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        m.add(P, unit((P - V(x, y - 2.2, z)) * V(.6, 1, .6)), U, data(P), [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1)])
    return m


def trunk_mesh(C, m):
    """4-sided trunk with rows on the runtime's stretch limits."""
    top = C[-1, 1] - .10; ys = np.array([*TRUNK, top]); P, T, N = [], [], []; w = STRIP / SIZE
    for y in ys:
        c = np.array([np.interp(y, C[:, 1], C[:, k]) for k in range(4)])
        for i in range(5): a = np.radians(i * 90 + 20); P.append(c[:3] + V(np.cos(a), 0, np.sin(a)) * c[3] * (1.12 if y > 0 else 1.35)); N.append(V(np.cos(a), .15, np.sin(a))); T.append(((y - TRUNK_Y[0]) / (TRUNK_Y[1] - TRUNK_Y[0]), .002 + (w - .006) * i / 4))
    f = [t for j in range(len(ys) - 1) for i in range(4) for a in [j * 5 + i] for t in ((a, a + 5, a + 1), (a + 1, a + 5, a + 6))]; m.add(np.array(P), np.array(N), T, np.tile([1., 0, .5], (len(P), 1)), f)


def build(objs, _mats, keys=None):
    import pine; keys = keys or list(pine.VARIANTS); trees = {}
    for k in keys: t = pine.KIND.get(k, pine.Pine)(k, pine.SPECS[k], 0); bare = (t.bark.count, t.upper.count); trees[k] = (pine.GROW[type(t)](t), bare)
    info, col, nr, a = bake(objs, keys, trees); al = np.clip(a * 1.1, 0, 1); px = pine.SWITCH[2]; crowns = {}
    for r, k in enumerate(keys):          # row by row: erode or grow the alpha until the cards cover what lod0 covers at the switch
        crowns[k] = m = crown_cards(r, info[k]); v, _, uv, _, f, _ = m.arrays(); ref = pine.REF.get(k) or pine.REF.setdefault(k, trees[k][0].reference()); y = slice(TOP + r * CH, TOP + (r + 1) * CH); soft = ndi.gaussian_filter(a[y], 1.0); up, top = FIT.get(k, (1.22, 1.10)); xs = XS[3][0]; al[y] = np.clip((soft - .3) * 1.5, 0, 1); log = []
        for x, want, pitch in ((slice(0, xs), up * ref[3], 6), (slice(xs, None), top * ref[4], 38), (slice(0, xs), up * ref[3], 6)):          # side views fit the level view, storeys the view from above
            lo, hi = -.4, .85
            for _ in range(9):
                g = (lo + hi) / 2; al[y, x] = np.clip((soft[:, x] - g) * 1.5, 0, 1); area = coverage(v, uv, f, al, SIZE, px, pitches=(pitch,)); lo, hi = (g, hi) if area > want else (lo, g)
            log.append(f'{pitch} deg {area:.2f} m2 of {want:.2f}, alpha cut {g:.2f}')
        print(f'pine_{k}__lod3 at {px:.0f} px/m:', '; '.join(log)); trunk_mesh(trees[k][0].C, m)
    al[:TOP] = 0; al[-STRIP:] = 1; s = np.where(col <= .0031308, col * 12.92, 1.055 * np.clip(col, 0, 1) ** (1 / 2.4) - .055)
    NA.save_webp(np.dstack([s, al]), STEM + '_color', 86, 92); NA.save_webp(nr * .5 + .5, STEM + '_normal', 86, size=SIZE // 2)
    mat = material('RB_foliage_' + STEM, STEM, .88, alpha=.45, orm=False, specular=.3); return {k + '_3': make_object(f'pine_{k}__lod3', crowns[k], [mat]) for k in keys}

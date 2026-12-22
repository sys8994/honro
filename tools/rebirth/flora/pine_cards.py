"""lod3 of the pines: four crossed cards baked from lod0 plus one thin trunk mesh; a single atlas for all variants.

Atlas `pinecard_color` 2048 x 2048: one row per variant (384 px), 4 crown views of 512 px at azimuth 0, 45, 90, 135 degrees, without
the trunk (it is real geometry, so the cards never show ghost trunks); the bottom 48 px strip is baked trunk bark (u = height).
"""
from kit import *
import needle_atlas as NA
from PIL import Image

SIZE, CW, CH, TOP, STRIP, ALPHA = 2048, 512, 384, 40, 48, 1.15     # TOP: empty band; the opaque strip must not touch a row, wrapped or not
GAIN = V(1.18, 1.10, 1.25)      # matches the lit mean colour of lod2
AZ = (0, 45, 90, 135)
TRUNK_Y = (-.25, 6.35)      # height range of the bark strip


def crown(v):
    """Card frame of a crown: centre, half width, bottom, top."""
    c = v[v[:, 1] > 2.3]; m = (c.min(0) + c.max(0)) / 2; r = np.percentile(np.hypot(c[:, 0] - m[0], c[:, 2] - m[2]), 99.7) + .05
    return m[0], m[2], r, 2.12, c[:, 1].max() + .04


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


def ndsmooth(a): return np.convolve(np.pad(a, 12, 'edge'), np.ones(25) / 25, 'valid')


def bake(objs, keys, trunks, samples=8):
    """Lay out rotated copies of every lod0 in front of one orthographic camera."""
    sc = bpy.context.scene; hidden = [o for o in sc.objects if not o.hide_render]
    for o in hidden: o.hide_render = True
    mats = [bake_material('b0', tex('pine_bark_color'), False), bake_material('b1', tex('needles_color'), True)]; parts, info, k = [[], [], [], [], []], {}, 0
    for r, key in enumerate(keys):
        v, n, uv, c, f, mi = read(objs[key + '_0']); nb = trunks[key]; cx, cz, hw, y0, y1 = info[key] = crown(v); sx, sy = CW / SIZE / (2 * hw), CH / SIZE / (y1 - y0); fol = np.zeros(len(v), bool); fol[f[mi == 1]] = True
        tint = np.where(fol[:, None], (.42 + .63 * c[:, :1]) * np.stack([1 + (c[:, 2] - .5) * .5, 1 + (c[:, 2] - .5) * .12, 1 - (c[:, 2] - .5) * .35], 1) * (.93 + .22 * n[:, 1:2]) * GAIN, c)
        for q in range(4):
            a = np.radians(AZ[q]); R = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); p = (v - [cx, 0, cz]) @ R.T
            use = (v[f][:, :, 1].min(1) > y0 - .3) & (f.min(1) >= nb); px, py, pz = p[:, 0] * sx, (p[:, 1] - y0) * sy, p[:, 2] * .05
            # crop to the cell
            X = np.clip(px, -CW / SIZE / 2 + .001, CW / SIZE / 2 - .001) + (q + .5) * CW / SIZE; Y = np.clip(py, .001, CH / SIZE - .001) + 1 - (TOP + (r + 1) * CH) / SIZE
            for lst, a in zip(parts, (np.stack([X, Y, pz], 1), uv, tint, f[use] + k, mi[use])): lst.append(a)
            k += len(v)
    # bark strip: a flat sheet with the tint of v1's trunk
    v, n, uv, c, f, mi = read(objs[keys[0] + '_0']); g = 64; h = np.linspace(*TRUNK_Y, g); w = STRIP / SIZE
    bark = np.zeros(len(v), bool); bark[f[mi == 0]] = True; near = bark & (np.arange(len(v)) < trunks[keys[0]]); o = np.argsort(v[near][:, 1]); T = np.stack([np.interp(h, v[near][o, 1], ndsmooth(c[near][o, j])) for j in range(3)], 1); e = .002
    P = np.concatenate([np.stack([np.linspace(0, 1, g), np.full(g, yy), np.zeros(g)], 1) for yy in (0, w - e)]); U = np.concatenate([np.stack([np.full(g, u), h], 1) for u in (0, 1.)]); i = np.arange(g - 1); F = np.concatenate([np.stack([i, i + 1, i + g + 1], 1), np.stack([i, i + g + 1, i + g], 1)])
    for lst, a in zip(parts, (P, U, np.tile(T, (2, 1)), F + k, np.zeros(len(F), int))): lst.append(a)
    P, U, T, F, M = (np.concatenate(a) for a in parts); me = fast_mesh('cardbake', P, F, U, extra={'tint': T}); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index', M.astype(np.int32)); me.update()
    ob = bpy.data.objects.new('cardbake', me); sc.collection.objects.link(ob); cam = bpy.data.cameras.new('cb'); cam.type = 'ORTHO'; cam.ortho_scale = 1; co = bpy.data.objects.new('cb', cam); co.location = (.5, .5, 5); sc.collection.objects.link(co); sc.camera = co
    sc.cycles.transparent_max_bounces = 128
    class O: data = type('D', (), {'materials': mats})
    A = NA.render(O, 'tint', WORK + '/card.exr', samples, SIZE); a = A[..., 3]; col = NA.fill_transparent(A[..., :3] / np.maximum(a, 1e-4)[..., None], a)
    s = np.where(col <= .0031308, col * 12.92, 1.055 * np.clip(col, 0, 1) ** (1 / 2.4) - .055); al = np.clip(a * ALPHA, 0, 1); al[-STRIP:] = 1
    for r in range(len(keys)):       # empty gutters: geometry clamped to a cell border must not draw a line there
        t, b = TOP + r * CH, TOP + (r + 1) * CH; al[t:t + 4] = al[b - 4:b] = 0
        for q in range(5): al[t:b, max(0, q * CW - 4):q * CW + 4] = 0
    NA.save_webp(np.dstack([s, al]), 'pinecard_color', 82, 90)
    bpy.data.objects.remove(ob); bpy.data.objects.remove(co)
    for o in hidden: o.hide_render = False
    return info


def uv_cell(r, q, e=2 / SIZE): return (q * CW / SIZE + e, 1 - (TOP + (r + 1) * CH) / SIZE + e, (q + 1) * CW / SIZE - e, 1 - (TOP + r * CH) / SIZE - e)


def card_tree(name, r, frame, trunk, mat):
    """4 upright crossed cards, two-faced (16 tris), and a 4-sided trunk (40 tris) with rows on the engine's stretch limits."""
    cx, cz, hw, y0, y1 = frame; m = Mesh(); data = lambda p: np.stack([np.full(len(p), .95), .55 * smooth(y0, y1, p[:, 1]) * smooth(.1, hw, np.hypot(p[:, 0] - cx, p[:, 2] - cz)), np.full(len(p), .5)], 1)
    for q, az in enumerate(AZ):
        a = np.radians(az); s = V(np.cos(a), 0, -np.sin(a)); d = V(np.sin(a), 0, np.cos(a)); u0, v0, u1, v1 = uv_cell(r, q)
        for side in (1, -1):    # two quads back to back: the nearer one always shows its front, so shaders that flip back faces keep the dome normals
            P = np.array([V(cx, y, cz) + s * x + d * .04 * side for y in (y0, y1) for x in (-hw, hw)]); n = unit(unit((P - V(cx, y0 - .2, cz)) * V(1, .5, 1)) * .55 + UP)
            m.add(P, n, [(u0, v0), (u1, v0), (u0, v1), (u1, v1)], data(P), [(0, 1, 3), (0, 3, 2)] if side > 0 else [(0, 3, 1), (0, 2, 3)])
    top = trunk[-1, 1] - .12; ys = np.array([-.25, .42, 2.12, 3.35, lerp(3.35, top, .52), top]); P, T, N = [], [], []; w = STRIP / SIZE
    for y in ys:
        c = np.array([np.interp(y, trunk[:, 1], trunk[:, k]) for k in range(4)])
        for i in range(5): a = np.radians(i * 90 + 20); P.append(c[:3] + V(np.cos(a), 0, np.sin(a)) * c[3] * (1.12 if y > 0 else 1.35)); N.append(V(np.cos(a), .25, np.sin(a))); T.append(((y - TRUNK_Y[0]) / (TRUNK_Y[1] - TRUNK_Y[0]), .001 + (w - .004) * i / 4))
    f = [t for j in range(len(ys) - 1) for i in range(4) for a in [j * 5 + i] for t in ((a, a + 5, a + 1), (a + 1, a + 5, a + 6))]
    m.add(np.array(P), np.array(N), T, np.tile([1., 0, .5], (len(P), 1)), f)
    return make_object(name, m, [mat])


def build(objs, _mats):
    import pine; keys = list(pine.VARIANTS); trees = {k: pine.Pine(k, pine.SPECS[k], 0) for k in keys}
    info = bake(objs, keys, {k: len(t.bark.v[0]) for k, t in trees.items()}); mat = material('RB_foliage_pinecard', 'pinecard', .85, alpha=.45, orm=False, normal=False)
    return {k + '_3': card_tree(f'pine_{k}__lod3', r, info[k], trees[k].C, mat) for r, k in enumerate(keys)}

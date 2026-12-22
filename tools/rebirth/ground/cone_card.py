"""Render a modelled pine cone to colour/normal/alpha (side view, 38 x 48 mm)."""
from common import *
import bpy, math
import rb_common as rb


def main():
    sc = rb.reset(); V, F, C = [], [], []; rng = np.random.default_rng(3)
    def scale(pos, out, up, w, l, th, tone):
        side = np.cross(up, out); b = len(V); nu, nv = 7, 7
        for i in range(nv):
            v = i / (nv - 1); prof = math.sin(min(1, .25 + v * .9) * math.pi * .56) * (1 - .55 * max(0, v - .72) / .28)
            for j in range(nu):
                u = j / (nu - 1) * 2 - 1; h = th * (1 - u * u) * (.3 + .7 * v) + (th * 1.1 * math.exp(-((v - .86) ** 2 + (u * .35) ** 2) * 90))
                p = pos + out * (l * v) + side * (u * w * .5 * prof) + up * (h + l * .28 * v * v); V.append(p)
                C.append(lin(np.array([92 + 62 * v ** 2, 68 + 52 * v ** 2, 48 + 42 * v ** 2]) / 255) * tone * (1 + .25 * (abs(u) < .16)))
        for i in range(nv - 1):
            for j in range(nu - 1): a = b + i * nu + j; F.append((a, a + 1, a + nu + 1, a + nu))
    n = 84; g = math.pi * (3 - 5 ** .5)
    for i in range(n):
        t = (i + .5) / n; z = .004 + t * .038; r = .0105 * math.sin(min(1, .30 + t * .62) * math.pi) ** .7; a = i * g
        pr = math.sin((.24 + .66 * t) * math.pi) ** .8; tilt = math.radians(-30 + 100 * t); rad = np.array([math.cos(a), math.sin(a), 0]); out = rad * math.cos(tilt) + np.array([0, 0, 1]) * math.sin(tilt); up = np.cross(out, np.array([-math.sin(a), math.cos(a), 0])); up = -up if up[2] * math.cos(tilt) - math.sin(tilt) * (up @ rad) < 0 else up
        scale(np.array([0, 0, z]) + rad * r * .35, out, up, .0125 * pr * rng.uniform(.9, 1.1), .0118 * pr, .0016, rng.uniform(.75, 1.15))
    m = bpy.data.materials.new('b'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, K = nt.nodes.new, nt.links.new
    at = N('ShaderNodeVertexColor'); at.layer_name = 'Color'; ao = N('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .006; ao.samples = 4
    pw = N('ShaderNodeMath'); pw.operation = 'MULTIPLY_ADD'; pw.inputs[1].default_value = .75; pw.inputs[2].default_value = .25; K(ao.outputs['AO'], pw.inputs[0])
    mu = N('ShaderNodeVectorMath'); mu.operation = 'SCALE'; K(at.outputs[0], mu.inputs[0]); K(pw.outputs[0], mu.inputs['Scale'])
    geo = N('ShaderNodeNewGeometry'); nm = N('ShaderNodeVectorMath'); nm.operation = 'MULTIPLY_ADD'
    nm.inputs[1].default_value = (.5, -.5, .5); nm.inputs[2].default_value = (.5, .5, .5); K(geo.outputs['Normal'], nm.inputs[0])
    em = N('ShaderNodeEmission'); o = N('ShaderNodeOutputMaterial'); K(em.outputs[0], o.inputs[0])
    rb.mesh_object('cone', V, F, None, C, m)
    w, h, px = .0432, .054, (256, 320)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co)
    co.location = (0, -2, h / 2 - .003); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.use_denoising = False
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = px; sc.view_settings.view_transform = 'Raw'
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '32'; out = []
    for which, s in (('c', mu.outputs[0]), ('n', nm.outputs[0])):
        K(s, em.inputs[0]); sc.render.filepath = f'{TMP}/cone_{which}.exr'; bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(sc.render.filepath); im.colorspace_settings.name = 'Non-Color'
        a = np.empty(px[0] * px[1] * 4, np.float32); im.pixels.foreach_get(a); out.append(a.reshape(px[1], px[0], 4)[::-1])
    c, n = out; al = c[..., 3]; a1 = np.maximum(al, 1e-4)[..., None]
    np.savez_compressed(f'{WORK}/cards/cone.npz', color=c[..., :3] / a1, normal=(n[..., :3] / a1)[..., [0, 2, 1]], alpha=al)
    save(TMP + '/cone.png', np.concatenate([srgb(c[..., :3]), n[..., :3]], 1))


main()

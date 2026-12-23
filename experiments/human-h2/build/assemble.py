"""R2 body + H2 head -> plain GLB.   <bpy python> assemble.py <r2 plain glb> <game dir> <skin dir> <out.glb>
The R2 head, eyes and hair go; hands, clothes, gear, node table and sockets stay byte for byte. Adds two eye joints below the head joint."""
import sys, os, io, json, struct, numpy as np
from PIL import Image
import bpy  # noqa: F401  (brings mathutils)
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../../../tools/rebirth/seolo'))
from glb import Glb, world, CT
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); N = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
CODE = {np.dtype(v): k for k, v in CT.items()}


class Out:
    def __init__(s, path):
        g = Glb(path); s.g, s.js, s.blob, s.tex = g, g.js, bytearray(g.bin), {}
    def bv(s, data, target=None):
        while len(s.blob) % 4: s.blob.append(0)
        v = {'buffer': 0, 'byteOffset': len(s.blob), 'byteLength': len(data)}; v.update({'target': target} if target else {}); s.blob += data; s.js['bufferViews'].append(v); return len(s.js['bufferViews']) - 1
    def acc(s, a, typ, target=None, mm=False, norm=False):
        a = np.ascontiguousarray(a); d = {'bufferView': s.bv(a.tobytes(), target), 'componentType': CODE[a.dtype], 'count': len(a), 'type': typ}
        if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        if norm: d['normalized'] = True
        s.js['accessors'].append(d); return len(s.js['accessors']) - 1
    def texture(s, path, q, size=None):
        if path in s.tex: return s.tex[path]
        im = Image.open(path); im = im.resize(size, Image.LANCZOS) if size else im; b = io.BytesIO(); im.save(b, 'WEBP', method=6, exact=True, **(dict(lossless=True, quality=80) if q > 100 else dict(quality=q, alpha_quality=95))); js = s.js; js['images'].append({'mimeType': 'image/webp', 'bufferView': s.bv(b.getvalue()), 'name': 'human_' + os.path.basename(path)[:-4]}); js['textures'].append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(js['images']) - 1}}}); s.tex[path] = len(js['textures']) - 1; print(os.path.basename(path), len(b.getvalue()) // 1024, 'KB'); return s.tex[path]
    def material(s, name, color=None, normal=None, orm=None, rough=1., q=90, nq=90, base=(1, 1, 1, 1), **kw):
        p = {'baseColorFactor': list(base), 'roughnessFactor': rough, 'metallicFactor': 0.}; m = {'name': name, 'pbrMetallicRoughness': p}
        if color: p['baseColorTexture'] = {'index': s.texture(color, q)}
        if orm: p['metallicRoughnessTexture'] = {'index': s.texture(orm, 84, (1024, 1024))}
        if normal: m['normalTexture'] = {'index': s.texture(normal, nq)}
        m.update(kw); s.js['materials'].append(m); return len(s.js['materials']) - 1
    def prim(s, d, mat, names=None, T=None):
        f32 = lambda a: a.astype(np.float32); at = {'POSITION': s.acc(f32(d['v']), 'VEC3', 34962, True), 'NORMAL': s.acc(f32(N(d['n'])), 'VEC3', 34962)}
        if 'uv' in d: at['TEXCOORD_0'] = s.acc(f32(np.array([0, 1]) + d['uv'] * [1, -1]), 'VEC2', 34962)
        if 't' in d: at['TANGENT'] = s.acc(f32(np.c_[N(d['t']), np.ones(len(d['t']))]), 'VEC4', 34962)
        if 'c' in d: at['COLOR_0'] = s.acc(f32(np.c_[d['c'], np.ones(len(d['c']))] if d['c'].shape[1] == 3 else d['c']), 'VEC4', 34962)
        at['JOINTS_0'], at['WEIGHTS_0'] = s.acc(d['j'].astype(np.uint8), 'VEC4', 34962), s.acc(f32(d['w']), 'VEC4', 34962); f = d['f'].reshape(-1); p = {'attributes': at, 'indices': s.acc(f.astype(np.uint16 if len(d['v']) < 65535 else np.uint32), 'SCALAR', 34963), 'material': mat}
        if names: p['targets'] = [{'POSITION': s.acc(f32(T[k][0]), 'VEC3', 34962, True), 'NORMAL': s.acc(f32(T[k][1]), 'VEC3', 34962)} for k in names]
        return p
    def write(s, path):
        while len(s.blob) % 4: s.blob.append(0)
        s.js['buffers'] = [{'byteLength': len(s.blob)}]; t = json.dumps(s.js, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(s.blob))); f.write(struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(s.blob), 0x004E4942) + bytes(s.blob))


def curvature(S, n=6):
    """how tightly the surface turns, 0..1 at a radius of 9 mm: thin places bleed more light"""
    key, inv = np.unique(np.round(S['v'], 5), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[S['f']]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); nn = np.zeros_like(key); np.add.at(nn, inv, S['n']); nn = N(nn); k = np.linalg.norm(nn[e[:, 0]] - nn[e[:, 1]], axis=1) / np.maximum(np.linalg.norm(key[e[:, 0]] - key[e[:, 1]], axis=1), 4e-4)
    cnt = np.maximum(np.bincount(e[:, 0], minlength=len(key)), 1); c = np.bincount(e[:, 0], k, len(key)) / cnt
    for _ in range(n): c = c * .5 + .5 * np.bincount(e[:, 0], c[e[:, 1]], len(key)) / cnt
    return np.clip(c * .009, 0, 1)[inv]


def main(r2, game, skin, out):
    o = Out(r2); js, g = o.js, o.g; Z = np.load(game + '/head_game.npz', allow_pickle=True); H = np.load(game + '/hair_game.npz'); names, joints = Z['names'].tolist(), Z['joints'].tolist(); W, _ = world(js); ni = {n['name']: i for i, n in enumerate(js['nodes'])}; sk = js['skins'][0]; hw = W[ni['head']]
    # eye joints
    for k in ('eye_l', 'eye_r'):
        m = np.eye(4); m[:3, 3] = Z[k]; loc = np.linalg.inv(hw) @ m; R = loc[:3, :3]; q = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], 0.]); w = np.sqrt(max(0, 1 + np.trace(R))) / 2
        if w > .05: q = np.array([*(q[:3] / (4 * w)), w])
        else: raise SystemExit('eye joint needs the general quaternion')
        js['nodes'].append({'name': k, 'translation': loc[:3, 3].tolist(), 'rotation': q.tolist()}); js['nodes'][ni['head']].setdefault('children', []).append(len(js['nodes']) - 1); sk['joints'].append(len(js['nodes']) - 1); ni[k] = len(js['nodes']) - 1; W.append(m)
    ibm = g.acc(sk['inverseBindMatrices']); ibm = np.concatenate([ibm, np.stack([np.linalg.inv(W[ni[k]]).T.reshape(16) for k in ('eye_l', 'eye_r')])]).astype(np.float32); sk['inverseBindMatrices'] = o.acc(ibm, 'MAT4'); jn = [js['nodes'][j]['name'] for j in sk['joints']]; col = np.array([jn.index(n) for n in joints])
    def top(Wt): i = np.argsort(-Wt, 1)[:, :4]; w = np.take_along_axis(Wt, i, 1); w[w < .01] = 0; w /= w.sum(1, keepdims=True); j = np.where(w > 0, col[i] if len(col) else 0, 0); return j, w
    # the body keeps hands and arms only
    body = next(m for m in js['meshes'] if m['name'] == 'Seolo | skinned body'); keep = []
    for p in body['primitives']:
        nm = js['materials'][p['material']]['name']
        if nm in ('RB_eye_seolo', 'RB_cornea_seolo', 'RB_hair_seolo'): continue
        if nm == 'RB_skin_seolo':
            v = g.acc(p['attributes']['POSITION']); f = g.acc(p['indices']).reshape(-1, 3).astype(int); f = f[(np.abs(v[f][:, :, 0]) > .2).all(1)]; u = np.unique(f); r = np.zeros(len(v), int); r[u] = np.arange(len(u)); a = {k: g.acc(i, False)[u] for k, i in p['attributes'].items()}; typ = {k: js['accessors'][i] for k, i in p['attributes'].items()}
            p = {'attributes': {k: o.acc(x, typ[k]['type'], 34962, k == 'POSITION', typ[k].get('normalized', False)) for k, x in a.items()}, 'indices': o.acc(r[f].reshape(-1).astype(np.uint16), 'SCALAR', 34963), 'material': p['material']}; print('hands', len(f), 'triangles')
        keep.append(p)
    body['primitives'] = keep
    # shade that never leaves: under the hair, inside collar, nostrils, ears
    part = lambda k: {a.split('|')[1]: Z[a] for a in Z.files if a.startswith(k + '|') and '|t|' not in a}; morph = lambda k: {n: Z[f'{k}|t|{n}'] for n in names}; S = part('skin')
    cl = [(g.acc(p['attributes']['POSITION']), g.acc(p['indices']).reshape(-1, 3).astype(int)) for p in keep if 'cloth' in js['materials'][p['material']]['name']]; vs = [S['v']] + [a for a, _ in cl]; off = np.r_[0, np.cumsum([len(v) for v in vs])]; tr = BVHTree.FromPolygons(np.concatenate(vs).tolist(), np.concatenate([f + k for f, k in zip([S['f']] + [b for _, b in cl], off)]).tolist()); th = BVHTree.FromPolygons(H['v'].tolist(), H['f'].tolist())
    i = np.arange(48) + .5; z = 1 - 2 * i / 48; a = i * 2.39996; D = np.stack([np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z], 1); key, first, inv = np.unique(np.round(S['v'], 5), axis=0, return_index=True, return_inverse=True); ao = np.ones(len(key)); hv = np.zeros(len(key))
    for i, k in enumerate(first):
        p, n = S['v'][k], S['n'][k]; q = Vector(p + n * .0007); h = 0.; hh = 0.
        for d in D:
            x = Vector(N(n * 1.03 + d)); t = tr.ray_cast(q, x, .09)
            if t[0] is not None: h += 1 - (t[3] / .09) ** .7; continue
            t = th.ray_cast(q, x, .06)
            if t[0] is not None: hh += 1 - .6 * t[3] / .06
        ao[i] = 1 - h / 48; hv[i] = hh / 48
    ao, hv = ao[inv.ravel()], hv[inv.ravel()]; ao = np.clip(.20 + .80 * np.clip(ao * 1.10, 0, 1), 0, 1)
    # shade folded into the lid would come out as a stain when the eye shuts
    slide = np.linalg.norm(Z['skin|t|blink'][0], axis=1) * 1000; lid = ss(slide, .5, 1.8) * (S['v'][:, 1] > 1.606); ao = np.maximum(ao, lid * .80); print('lid vertices', int((lid > .5).sum()), 'slide', slide.max().round(1))
    # nostrils: walls on nearly every side at the same height
    nose = np.where((np.abs(np.abs(S['v'][:, 0]) - .009) < .0075) & (np.abs(S['v'][:, 1] - 1.576) < .016) & (S['v'][:, 2] > .074))[0]; ring = [Vector((np.cos(a), .12, np.sin(a))) for a in np.arange(12) * np.pi / 6]
    shut = np.array([np.mean([tr.ray_cast(Vector(S['v'][k] + S['n'][k] * .0006), d.normalized(), .016)[0] is not None for d in ring]) for k in nose]); shut *= ss(S['v'][nose, 1], 1.584, 1.579) * ss(np.abs(S['v'][nose, 0]), .0148, .0130); ao[nose] *= 1 - .92 * ss(shut, .50, .80); print('nostril vertices', int((shut > .7).sum())); S['c'] = np.stack([ao, np.clip(1 - hv * .95, .25, 1), curvature(S)], 1)
    ms = o.material('HM_skin', skin + '/game_color_full.png', skin + '/game_normal_full.png', skin + '/game_orm.png', q=95, nq=101)       # lossy WebP turns fine normals into 16-pixel tiles
    mm = o.material('HM_moist', rough=.22); mt = o.material('HM_strand', game + '/strand.png', rough=.5, q=80, alphaMode='BLEND', doubleSided=True); me = o.material('HM_eye', game + '/iris.png', rough=.1, q=92); mh = o.material('HM_hair', game + '/hair.png', rough=.45, q=88, alphaMode='MASK', alphaCutoff=.5, doubleSided=True)
    S['j'], S['w'] = top(S['W']); prims = [o.prim({k: S[k] for k in ('v', 'n', 'uv', 'c', 'f', 'j', 'w')}, ms, names, morph('skin'))]
    rgb = {'duct': (.46, .17, .13), 'teeth': None}; L = []; T = {n: [] for n in names}; off = 0
    for k, c in rgb.items():
        d = part(k); c = np.tile(c, (len(d['v']), 1)) if c else np.where(d['uv'][:, :1] > .5, [[.60, .53, .42]], [[.30, .085, .07]]) * (.05 + .95 * ss(d['v'][:, 2:3], .068, .094)) * (1 - .75 * ss(np.abs(d['v'][:, :1]), .012, .024)); L.append(dict(v=d['v'], n=d['n'], c=c, f=d['f'] + off, W=d['W'])); off += len(d['v']); M = morph(k); [T[n].append(M[n]) for n in names]
    d = {k: np.concatenate([x[k] for x in L]) for k in ('v', 'n', 'c', 'f', 'W')}; d['j'], d['w'] = top(d['W']); prims.append(o.prim(d, mm, names, {n: np.concatenate(T[n], 1) for n in names})); d = part('strand'); d['j'], d['w'] = top(d['W']); prims.append(o.prim({k: d[k] for k in ('v', 'n', 'uv', 'f', 'j', 'w')}, mt, names, morph('strand')))
    js['meshes'].append({'name': 'Seolo | head', 'primitives': prims, 'weights': [0] * len(names), 'extras': {'targetNames': names}}); d = part('eye'); d['j'], d['w'] = top(d['W']); js['meshes'].append({'name': 'Seolo | eyes', 'primitives': [o.prim({k: d[k] for k in ('v', 'n', 'uv', 'f', 'j', 'w')}, me)]})
    # hair: rides on the head; free ends lean on the neck and trail with the hair joint
    hp = H['v']; order = np.argsort(H['lod'], kind='stable'); jj = {n: i for i, n in enumerate(['head', 'neck_01', 'follow_hair', 'spine_03'])}; Wh = np.zeros((len(hp), 4)); free = H['c'][:, 2]; back = ss(hp[:, 2], .02, -.03); fo = free * .55 * back; ne = ss(hp[:, 1], 1.53, 1.44) * .6 * back; Wh[:, 0] = 1; Wh = Wh * (1 - ne[:, None]) + ne[:, None] * np.eye(4)[1]; Wh = Wh * (1 - fo[:, None]) + fo[:, None] * np.eye(4)[2]; ii = np.argsort(-Wh, 1); w = np.take_along_axis(Wh, ii, 1); cc = np.array([jn.index(n) for n in ('head', 'neck_01', 'follow_hair', 'spine_03')]); lod = [int((H['lod'] <= k).sum()) * 3 for k in (0, 1, 2)]
    p = o.prim(dict(v=hp, n=H['n'], uv=H['uv'], c=H['c'], t=H['t'], f=H['f'][order], j=np.where(w > 0, cc[ii], 0), w=w), mh); js['meshes'].append({'name': 'Seolo | hair', 'primitives': [p], 'extras': {'lod': lod}})
    root = next(n for n in js['nodes'] if n['name'] == 'Seolo | skinned body'); par = next(n for n in js['nodes'] if ni['Seolo | skinned body'] in n.get('children', [])) if any(ni['Seolo | skinned body'] in n.get('children', []) for n in js['nodes']) else None
    for m in ('Seolo | head', 'Seolo | eyes', 'Seolo | hair'):
        js['nodes'].append({'name': m, 'mesh': next(i for i, x in enumerate(js['meshes']) if x['name'] == m), 'skin': 0}); (par.setdefault('children', []) if par else js['scenes'][0]['nodes']).append(len(js['nodes']) - 1)
    o.write(out); tot = sum(js['accessors'][p['indices']]['count'] // 3 for m in js['meshes'] for p in m['primitives']); print('total', tot, 'triangles', round(os.path.getsize(out) / 1e6, 2), 'MB; hair lod', lod)


if __name__ == '__main__': main(*sys.argv[1:5])

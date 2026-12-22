"""Checks the exported GLB against the original file and the asset contract.  python validate.py [file.glb]   (exit code 1 on any failure)"""
import sys, io
from common import *
from PIL import Image
F = sys.argv[1] if len(sys.argv) > 1 else OUT; g, o = Glb(F), Glb(ORIG); js, jo = g.js, o.js; bad = []
MESH = ['Seolo | skinned body', 'Sash ties and charm', 'SeoloBow', 'SeoloBowString', 'SeoloArrow', 'SeoloQuiver']
MATS = {'RB_skin_seolo', 'RB_eye_seolo', 'RB_cornea_seolo', 'RB_hair_seolo', 'RB_cloth_seolo', 'RB_cloth_seolo_trim', 'RB_leather_seolo', 'RB_metal_seolo', 'RB_wood_bow'}


def check(ok, text): print(('ok    ' if ok else 'FAIL  ') + text); ok or bad.append(text)


# nodes
check(len(js['nodes']) == len(jo['nodes']) == 79, f"{len(js['nodes'])} nodes"); check([n['name'] for n in js['nodes']] == [n['name'] for n in jo['nodes']], 'node names and order')
check(all(n.get('children') == m.get('children') for n, m in zip(js['nodes'], jo['nodes'])), 'hierarchy'); check(all(n.get(k) == m.get(k) for n, m in zip(js['nodes'], jo['nodes']) for k in ('translation', 'rotation', 'scale', 'matrix')), 'local TRS identical'); check(js['scenes'] == jo['scenes'], 'scene roots')
# skin
check(len(js['skins']) == 1, 'one skin'); s, so = js['skins'][0], jo['skins'][0]; check(s['joints'] == so['joints'] and s.get('skeleton') == so.get('skeleton'), f"joint list of the original ({len(s['joints'])})")
W, _ = world(js); ibm = g.acc(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); check(max(abs(W[j] @ m - np.eye(4)).max() for j, m in zip(s['joints'], ibm)) < 1e-5, 'bind pose = rest pose')
check(not js.get('animations'), 'no animations'); check(set(js.get('extensionsUsed', [])) <= {'EXT_texture_webp', 'KHR_materials_specular'}, f"extensions {js.get('extensionsUsed')}")
used = {k for m in js['materials'] + js['textures'] for k in m.get('extensions', {})}; check(used == set(js.get('extensionsUsed', [])), f'extensions in use are declared {sorted(used)}')
# meshes
bones = {js['nodes'][j]['name'] for j in s['joints']}; check(not bones & {m['name'] for m in js['meshes']}, 'no mesh is named like a bone'); check(sorted(n['name'] for n in js['nodes'] if 'mesh' in n) == sorted(MESH), 'mesh nodes')
check({m['name'] for m in js['materials']} == MATS, 'materials ' + ' '.join(sorted(m['name'] for m in js['materials']))); total = 0; lo = {}
for n in js['nodes']:
    if 'mesh' not in n: continue
    rows, V = [], []; rigid = n['name'] == 'SeoloBow'; check(('skin' in n) == (not rigid), f"{n['name']}: {'rigid' if rigid else 'skinned'}")
    for p in js['meshes'][n['mesh']]['primitives']:
        a = {k: g.acc(i) for k, i in p['attributes'].items()}; t = 'indices' in p; I = g.acc(p['indices']).ravel(); mat = js['materials'][p['material']]['name']; v = a['POSITION']; nt = len(I) // 3; total += nt; rows.append(f'{mat} {nt}'); e = []
        if not t: e.append('not indexed')
        if p.get('targets'): e.append('morph targets')
        if I.max() >= len(v): e.append('index range')
        if any(js['accessors'][p['attributes'][k]]['componentType'] != 5126 for k in ('POSITION', 'NORMAL', 'TEXCOORD_0') if k in a): e.append('quantised attribute')
        if not all(np.isfinite(x).all() for x in a.values()): e.append('non-finite values')
        if abs(np.linalg.norm(a['NORMAL'], axis=1) - 1).max() > 1e-3: e.append('normal length')
        c = a.get('COLOR_0'); u = c is not None and (c[:, :3].min(), c[:, :3].max())
        if u and (u[0] < .35 or u[1] > 1.0001): e.append(f'vertex colour {u}')
        if not rigid:
            w, j = a['WEIGHTS_0'], a['JOINTS_0']
            if 'JOINTS_1' in a or abs(w.sum(1) - 1).max() > 1e-3 or j.max() >= len(s['joints']): e.append('weights')
            if w.min() < 0: e.append('negative weight')
        x = np.linalg.norm(np.cross(v[I[1::3]] - v[I[::3]], v[I[2::3]] - v[I[::3]]), axis=1)
        if (x < 1e-12).any(): e.append(f'{int((x < 1e-12).sum())} degenerate triangles')
        check(not e, f"  {n['name']} / {mat}: {nt} tris, {len(v)} verts, AO {u[0]:.2f}-{u[1]:.2f}" + (' <- ' + ', '.join(e) if e else '')); V.append(v if not rigid else v * n['scale'] + n['translation']); lo[mat] = lo.get(mat, 0) + nt
    V = np.concatenate(V); print(f"      box {n['name']}: {V.min(0).round(3).tolist()} .. {V.max(0).round(3).tolist()}")
    if n['name'] == 'Seolo | skinned body': check(abs(V[:, 1].min() - .002) < .0012, f'sole plane y = {V[:, 1].min():.4f}')
    if n['name'] == 'SeoloArrow': check(abs(V[:, 2].min()) < .012 and abs(V[:, 2].max() - .6957) < .002, f'arrow nock at the origin, length {V[:, 2].max():.4f}')
check(60000 <= total <= 95000, f'{total} triangles'); check(12000 <= lo['RB_hair_seolo'] <= 25000, f"{lo['RB_hair_seolo']} hair triangles")
# textures
for i, m in enumerate(js['images']):
    im = Image.open(io.BytesIO(g.view(m['bufferView']))); ok = m['mimeType'] == 'image/webp' and max(im.size) <= 2048; check(ok, f"  image {i} {im.format} {im.size[0]}x{im.size[1]} {len(g.view(m['bufferView'])) / 1e6:.2f} MB")
print(f"\n{os.path.getsize(F) / 1e6:.2f} MB, {len(bad)} failure(s)"); sys.exit(bool(bad))

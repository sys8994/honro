"""download the CC0 sources listed below into the scratch folder (only images, glTF and bin data are written)"""
from common import *
import io, json, urllib.request, zipfile
UA = {'User-Agent': 'asset-fetch/1.0'}
SCANS = dict(dead_tree_trunk='4k', dry_branches_medium_01='2k')                   # scans, used by wood.py and atlas_cover.py
TILES = 'rock_boulder_dry rock_01 rock_08 rock_surface dark_rock rock_face_04 forrest_ground_01 forest_leaves_04 pine_bark rough_wood'.split()      # tiling photo sets
ACG = 'Foliage001 Foliage002 Leaf002 Leaf003 LeafSet011 LeafSet012 LeafSet015 LeafSet020 LeafSet021 LeafSet023 LeafSet028 FlowerSet001 Moss001'.split()


def read(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180).read()


def scan(name, res):
    base = os.path.abspath(f'{WORK}/scan/{name}')
    if os.path.exists(f'{base}/{name}.gltf'): return
    g = json.loads(read('https://api.polyhaven.com/files/' + name))['gltf'][res]['gltf']
    for k, v in list(g['include'].items()) + [(name + '.gltf', g)]:
        p = os.path.abspath(os.path.join(base, k)); assert p.startswith(base + os.sep) and p.lower().endswith(('.gltf', '.bin', '.jpg', '.png')), k
        os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(read(v['url']))


def maps(name):
    d = f'{WORK}/acg/{name}'
    if os.path.isdir(d): return
    z = zipfile.ZipFile(io.BytesIO(read(f'https://ambientcg.com/get?file={name}_2K-JPG.zip'))); os.makedirs(d)
    for n in z.namelist():
        b = os.path.basename(n)
        if b.lower().endswith(('.jpg', '.png')): open(f'{d}/{b}', 'wb').write(z.read(n))


def tile(name):
    d = f'{WORK}/tex/{name}'
    if os.path.isdir(d) or os.path.isdir(f'{SRC}/tex/{name}'): return
    f = json.loads(read('https://api.polyhaven.com/files/' + name)); os.makedirs(d)
    for key, out in (('Diffuse', 'diffuse.jpg'), ('nor_gl', 'nor_gl.jpg'), ('Displacement', 'displacement.png')): e = out[-3:]; open(f'{d}/{out}', 'wb').write(read(f[key]['2k'][e]['url']))


if __name__ == '__main__':
    for n, r in SCANS.items(): scan(n, r); print('scan', n, flush=True)
    for n in TILES: tile(n); print('tile', n, flush=True)
    for n in ACG: maps(n); print('maps', n, flush=True)

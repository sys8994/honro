"""Minimal GLB reader / writer (numpy). The writer keeps the original node table verbatim."""
import json, struct
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Glb:
    def __init__(self, path):
        d = open(path, 'rb').read()
        n = struct.unpack('<I', d[12:16])[0]
        self.js = json.loads(d[20:20 + n])
        o = 20 + n
        self.bin = d[o + 8:o + 8 + struct.unpack('<I', d[o:o + 4])[0]]

    def view(self, i):
        v = self.js['bufferViews'][i]; o = v.get('byteOffset', 0)
        return self.bin[o:o + v['byteLength']]

    def acc(self, i, norm=True):
        a = self.js['accessors'][i]; v = self.js['bufferViews'][a['bufferView']]
        t = CT[a['componentType']]; c = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        size = np.dtype(t).itemsize; st = v.get('byteStride', 0) or size * c
        raw = np.lib.stride_tricks.as_strided(np.frombuffer(self.bin, np.uint8, offset=o, count=st * (a['count'] - 1) + size * c),
                                              (a['count'], size * c), (st, 1)).copy()
        out = raw.view(t).reshape(a['count'], c)
        if norm and a.get('normalized'):
            out = np.maximum(out.astype(np.float32) / np.iinfo(t).max, -1)
        return out


def trs(n):
    m = np.eye(4)
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    r = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    m[:3, :3] = r * np.array(n.get('scale', [1, 1, 1])); m[:3, 3] = n.get('translation', [0, 0, 0])
    return m


def world(js):
    par = {c: i for i, n in enumerate(js['nodes']) for c in n.get('children', [])}
    loc = [trs(n) for n in js['nodes']]; out = [None] * len(loc)

    def f(i):
        if out[i] is None:
            out[i] = loc[i] if i not in par else f(par[i]) @ loc[i]
        return out[i]
    return [f(i) for i in range(len(loc))], par


class Writer:
    """Collects typed blobs and writes a plain float GLB."""
    def __init__(self):
        self.js = {'asset': {'version': '2.0', 'generator': 'honro rebirth seolo'}, 'scene': 0, 'scenes': [{'nodes': []}],
                   'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'materials': [], 'textures': [],
                   'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]}
        self.blob = bytearray(); self.tex = {}

    def bv(self, data, target=None):
        while len(self.blob) % 4: self.blob.append(0)
        v = {'buffer': 0, 'byteOffset': len(self.blob), 'byteLength': len(data)}
        if target: v['target'] = target
        self.blob += data; self.js['bufferViews'].append(v)
        return len(self.js['bufferViews']) - 1

    def acc(self, a, typ, target=None, minmax=False):
        a = np.ascontiguousarray(a); ct = {np.dtype(v): k for k, v in CT.items()}[a.dtype]
        d = {'bufferView': self.bv(a.tobytes(), target), 'componentType': ct, 'count': len(a), 'type': typ}
        if minmax: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        self.js['accessors'].append(d)
        return len(self.js['accessors']) - 1

    def texture(self, path, quality=88):
        """PNG on disk -> WebP texture index (cached by path)."""
        if path in self.tex: return self.tex[path]
        import io
        from PIL import Image
        im = Image.open(path); b = io.BytesIO()
        im.save(b, 'WEBP', quality=quality, method=4, alpha_quality=95, exact=True)
        self.js['images'].append({'mimeType': 'image/webp', 'bufferView': self.bv(b.getvalue()), 'name': path.split('/')[-1][:-4]})
        self.js['textures'].append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(self.js['images']) - 1}}})
        self.js['extensionsUsed'] = sorted(set(self.js.get('extensionsUsed', [])) | {'EXT_texture_webp'}); self.js['extensionsRequired'] = ['EXT_texture_webp']
        self.tex[path] = len(self.js['textures']) - 1
        return self.tex[path]

    def material(self, name, color=None, normal=None, orm=None, base=(1, 1, 1, 1), rough=1., metal=0., nscale=1., cutoff=None,
                 double=False, blend=False, quality=88, ao=False, ext=None, glow=None, gf=0.):
        m = {'name': name, 'pbrMetallicRoughness': {'baseColorFactor': list(base), 'roughnessFactor': rough, 'metallicFactor': metal}}
        if color: m['pbrMetallicRoughness']['baseColorTexture'] = {'index': self.texture(color, quality)}
        if orm: m['pbrMetallicRoughness']['metallicRoughnessTexture'] = {'index': self.texture(orm, quality)}
        if orm and ao: m['occlusionTexture'] = {'index': self.texture(orm, quality)}
        if normal: m['normalTexture'] = {'index': self.texture(normal, 92), 'scale': nscale}
        if glow: m['emissiveTexture'] = {'index': self.texture(glow, 90)}; m['emissiveFactor'] = [gf] * 3
        if cutoff is not None: m['alphaMode'] = 'MASK'; m['alphaCutoff'] = cutoff
        if blend: m['alphaMode'] = 'BLEND'
        if double: m['doubleSided'] = True
        if ext: m['extensions'] = ext; self.js.setdefault('extensionsUsed', []); self.js['extensionsUsed'] = sorted(set(self.js['extensionsUsed']) | set(ext))
        self.js['materials'].append(m)
        return len(self.js['materials']) - 1

    def prim(self, d, material):
        """d: dict v,f,n,uv,c,j,w (numpy). uv has v up (flipped here to the glTF convention)."""
        n = len(d['v']); at = {'POSITION': self.acc(d['v'].astype(np.float32), 'VEC3', 34962, True),
                               'NORMAL': self.acc(d['n'].astype(np.float32), 'VEC3', 34962)}
        if d.get('uv') is not None: at['TEXCOORD_0'] = self.acc((np.array([0, 1]) + d['uv'] * [1, -1]).astype(np.float32), 'VEC2', 34962)
        if d.get('c') is not None:
            c = d['c']; c = np.c_[c, np.ones(n)] if c.shape[1] == 3 else c
            at['COLOR_0'] = self.acc(c.astype(np.float32), 'VEC4', 34962)
        if d.get('j') is not None:
            at['JOINTS_0'] = self.acc(d['j'].astype(np.uint8), 'VEC4', 34962)
            at['WEIGHTS_0'] = self.acc(d['w'].astype(np.float32), 'VEC4', 34962)
        f = d['f'].reshape(-1); f = f.astype(np.uint16 if n < 65535 else np.uint32)
        p = {'attributes': at, 'indices': self.acc(f, 'SCALAR', 34963)}
        if material is not None: p['material'] = material
        return p

    def write(self, path):
        while len(self.blob) % 4: self.blob.append(0)
        self.js['buffers'] = [{'byteLength': len(self.blob)}]
        js = {k: v for k, v in self.js.items() if v != []}
        t = json.dumps(js, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(self.blob)))
            f.write(struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(self.blob), 0x004E4942) + bytes(self.blob))


def normals(v, f):
    """Angle-weighted smooth normals."""
    n = np.zeros_like(v, dtype=float); a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    fn = np.cross(b - a, c - a); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-20
    for i, (p, q, r) in enumerate(((a, b, c), (b, c, a), (c, a, b))):
        e, g = q - p, r - p
        ang = np.arccos(np.clip((e * g).sum(1) / (np.linalg.norm(e, axis=1) * np.linalg.norm(g, axis=1) + 1e-20), -1, 1))
        np.add.at(n, f[:, i], fn * ang[:, None])
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-20)


def quick(path, parts):
    """Debug GLB: parts = [(name, dict v/f/uv/c, rgb or material kwargs)]."""
    w = Writer()
    for name, d, col in parts:
        d = dict(d); d['f'] = np.asarray(d['f']); d.setdefault('n', normals(d['v'], d['f']))
        kw = col if isinstance(col, dict) else dict(base=(*col, 1), rough=.6)
        m = w.material(name + '_m', **kw)
        w.js['meshes'].append({'name': name, 'primitives': [w.prim(d, m)]})
        w.js['nodes'].append({'name': name, 'mesh': len(w.js['meshes']) - 1}); w.js['scenes'][0]['nodes'].append(len(w.js['nodes']) - 1)
    w.write(path)

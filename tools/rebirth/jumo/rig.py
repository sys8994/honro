"""Original jumo armature: read, pose (Idle), skinning maths and a plain GLB writer.

Everything is authored in "pose space" = the body as the Idle clip holds it (hands in front of the
belly), then moved back to the bind pose with inverse linear-blend skinning. Three.js axes throughout
(+Y up, +Z forward, her left = +X, metres).
"""
import io, json, struct, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '../../..'))
ORIG = os.path.join(REPO, 'topview/assets/characters3d/jumo.glb')
OUT = os.environ.get('JUMO_OUT') or os.path.join(REPO, 'topview/assets/rebirth/characters/jumo-rebirth.glb')
SRC = os.environ.get('REBIRTH_SRC', '/home/user/rebirth-src')
WORK = os.path.join(SRC, 'work/jumo')
MH = os.path.join(WORK, 'src/mhgit/makehuman/data')
SYS = os.path.join(WORK, 'src/sys')

_CT = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5125: np.uint32}
_NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read_glb(path=ORIG):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[20 + n + 8:]


def accessor(j, d, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
    t = np.dtype(_CT[a['componentType']]); n = _NC[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', t.itemsize * n)
    raw = np.frombuffer(d, np.uint8)
    idx = o + np.arange(a['count'])[:, None] * s + np.arange(t.itemsize * n)[None]
    out = raw[idx].copy().view(t).reshape(a['count'], n)
    if a.get('normalized'):
        out = out.astype(np.float64) / np.iinfo(t).max
    return out


def quat_mat(q):
    x, y, z, w = np.asarray(q, float) / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def euler_quat(e):
    """three.js Euler XYZ -> quaternion xyzw"""
    c = np.cos(np.array(e) / 2); s = np.sin(np.array(e) / 2)
    return np.array([s[0] * c[1] * c[2] + c[0] * s[1] * s[2], c[0] * s[1] * c[2] - s[0] * c[1] * s[2],
                     c[0] * c[1] * s[2] + s[0] * s[1] * c[2], c[0] * c[1] * c[2] - s[0] * s[1] * s[2]])


def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])


class Rig:
    def __init__(self):
        self.j, self.d = read_glb()
        self.nodes = self.j['nodes']; self.joints = self.j['skins'][0]['joints']
        self.names = [self.nodes[i]['name'] for i in self.joints]
        self.idx = {n: i for i, n in enumerate(self.names)}
        self.parent = {}
        for i, n in enumerate(self.nodes):
            for c in n.get('children', []):
                self.parent[c] = i
        ibm = accessor(self.j, self.d, self.j['skins'][0]['inverseBindMatrices'])
        self.ibm = np.array([m.reshape(4, 4).T for m in ibm], float)
        self.rest = np.linalg.inv(self.ibm)[:, :3, 3]
        self.clip = {}
        a = self.j['animations'][0]
        for c in a['channels']:
            s = a['samplers'][c['sampler']]
            t = accessor(self.j, self.d, s['input'])[:, 0]; v = accessor(self.j, self.d, s['output']).astype(float)
            self.clip[(c['target']['node'], c['target']['path'])] = (t, v)

    def world(self, phase=None, additive=None):
        """joint world matrices; phase of Idle (None = bind); additive {joint: euler} post-multiplied."""
        out = {}
        for i in self.joints:
            n = self.nodes[i]; T = np.array(n.get('translation', [0, 0, 0]), float)
            q = np.array(n.get('rotation', [0, 0, 0, 1]), float)
            if phase is not None:
                for path in ('translation', 'rotation'):
                    if (i, path) in self.clip:
                        t, v = self.clip[(i, path)]
                        x = phase * t[-1]; k = int(np.clip(np.searchsorted(t, x) - 1, 0, len(t) - 2))
                        f = (x - t[k]) / (t[k + 1] - t[k])
                        a, b = v[k], v[k + 1]
                        if path == 'rotation' and a @ b < 0: b = -b
                        r = a + (b - a) * f
                        if path == 'rotation': q = r / np.linalg.norm(r)
                        else: T = r
            if additive and n['name'] in additive:
                q = qmul(q, euler_quat(additive[n['name']]))
            m = np.eye(4); m[:3, :3] = quat_mat(q); m[:3, 3] = T
            out[i] = out[self.parent[i]] @ m if self.parent.get(i) in out else m
        return np.array([out[i] for i in self.joints])

    def skin(self, phase=None, additive=None):
        return self.world(phase, additive) @ self.ibm


POSE = .25          # Idle phase used as authoring pose


def blend(M, W):
    return np.einsum('vj,jab->vab', W, M)


def skin_points(M, W, p, n=None):
    B = blend(M, W)
    q = np.einsum('vab,vb->va', B[:, :3, :3], p) + B[:, :3, 3]
    if n is None: return q
    m = np.einsum('vab,vb->va', B[:, :3, :3], n)
    return q, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


def unskin(M, W, p, n=None):
    """pose space -> bind space (inverse LBS)."""
    B = blend(M, W); I = np.linalg.inv(B[:, :3, :3])
    q = np.einsum('vab,vb->va', I, p - B[:, :3, 3])
    if n is None: return q
    m = np.einsum('vab,vb->va', I, n)
    return q, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


def top4(W):
    k = np.argsort(-W, axis=1)[:, :4]
    w = np.take_along_axis(W, k, 1); w /= w.sum(1, keepdims=True)
    return k, w


def limit4(W):
    k, w = top4(W); R = np.zeros_like(W); np.put_along_axis(R, k, w, 1)
    return R


class Glb:
    def __init__(self):
        self.bin = bytearray(); self.views = []; self.acc = []; self.images = []; self.textures = []; self.materials = []

    def view(self, raw, target=None):
        while len(self.bin) % 4: self.bin.append(0)
        v = {'buffer': 0, 'byteOffset': len(self.bin), 'byteLength': len(raw)}
        if target: v['target'] = target
        self.bin += raw; self.views.append(v); return len(self.views) - 1

    def add(self, arr, kind, target=None, bounds=False):
        arr = np.ascontiguousarray(arr)
        ct = {np.dtype(np.float32): 5126, np.dtype(np.uint16): 5123, np.dtype(np.uint8): 5121, np.dtype(np.uint32): 5125}[arr.dtype]
        a = {'bufferView': self.view(arr.tobytes(), target), 'componentType': ct, 'count': len(arr), 'type': kind}
        if bounds:
            f = arr.reshape(len(arr), -1); a['min'] = f.min(0).tolist(); a['max'] = f.max(0).tolist()
        self.acc.append(a); return len(self.acc) - 1

    def image(self, path_or_img, quality=88, lossless=False, name=None):
        im = path_or_img if isinstance(path_or_img, Image.Image) else Image.open(path_or_img)
        b = io.BytesIO(); im.save(b, 'WEBP', quality=quality, lossless=lossless, method=5, exact=True)
        self.images.append({'bufferView': self.view(b.getvalue()), 'mimeType': 'image/webp', **({'name': name} if name else {})})
        self.textures.append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(self.images) - 1}}})
        return len(self.textures) - 1

    def material(self, name, color=None, normal=None, orm=None, base=(1, 1, 1, 1), rough=1., metal=0., cutoff=None,
                 double=False, blend=False, normal_scale=1., ao=True):
        m = {'name': name, 'pbrMetallicRoughness': {'baseColorFactor': list(base), 'metallicFactor': metal, 'roughnessFactor': rough}}
        if color is not None: m['pbrMetallicRoughness']['baseColorTexture'] = {'index': color}
        if normal is not None: m['normalTexture'] = {'index': normal, 'scale': normal_scale}
        if orm is not None:
            m['pbrMetallicRoughness']['metallicRoughnessTexture'] = {'index': orm}
            if ao: m['occlusionTexture'] = {'index': orm}
        if cutoff is not None: m['alphaMode'] = 'MASK'; m['alphaCutoff'] = cutoff
        if blend: m['alphaMode'] = 'BLEND'
        if double: m['doubleSided'] = True
        self.materials.append(m); return len(self.materials) - 1

    def primitive(self, p, n, uv, idx, material, W=None, color=None, targets=()):
        at = {'POSITION': self.add(p.astype(np.float32), 'VEC3', 34962, True), 'NORMAL': self.add(n.astype(np.float32), 'VEC3', 34962)}
        at['TEXCOORD_0'] = self.add(uv.astype(np.float32), 'VEC2', 34962)
        if color is not None:
            c = np.asarray(color, np.float32)
            if c.ndim == 1: c = np.stack([c] * 3, 1)
            at['COLOR_0'] = self.add(c[:, :3].astype(np.float32), 'VEC3', 34962)
        if W is not None:
            k, w = top4(W)
            at['JOINTS_0'] = self.add(k.astype(np.uint16), 'VEC4', 34962); at['WEIGHTS_0'] = self.add(w.astype(np.float32), 'VEC4', 34962)
        idx = np.asarray(idx).reshape(-1, 1)
        idx = idx.astype(np.uint16 if len(p) < 65535 else np.uint32)
        out = {'attributes': at, 'indices': self.add(idx, 'SCALAR', 34963), 'material': material}
        if len(targets): out['targets'] = [{'POSITION': self.add(d.astype(np.float32), 'VEC3', 34962, True)} for d in targets]
        return out

    def save(self, path, nodes, scene_nodes, meshes, skins=None, animations=None):
        j = {'asset': {'version': '2.0', 'generator': 'honro rebirth jumo'}, 'scene': 0, 'scenes': [{'nodes': scene_nodes}], 'nodes': nodes,
             'meshes': meshes, 'accessors': self.acc, 'bufferViews': self.views, 'materials': self.materials}
        if self.images:
            j.update(images=self.images, textures=self.textures, samplers=[{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
                     extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp'])
        if skins: j['skins'] = skins
        if animations: j['animations'] = animations
        while len(self.bin) % 4: self.bin.append(0)
        j['buffers'] = [{'byteLength': len(self.bin)}]
        t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = path + '.tmp'
        with open(tmp, 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(t) + 8 + len(self.bin)))
            f.write(struct.pack('<II', len(t), 0x4E4F534A)); f.write(t)
            f.write(struct.pack('<II', len(self.bin), 0x004E4942)); f.write(self.bin)
        os.replace(tmp, path)


def static_glb(path, parts):
    """quick look: parts = [(verts, normals, uv, tris, dict(material kwargs))]"""
    g = Glb(); prims = []
    for p, n, uv, f, mk in parts:
        mk = dict(mk); col = mk.pop('vcol', None)
        for k in ('color', 'normal', 'orm'):
            if mk.get(k) is not None and not isinstance(mk[k], int): mk[k] = g.image(mk[k], 90)
        prims.append(g.primitive(p, n, uv if uv is not None else np.zeros((len(p), 2)), f, g.material(**mk), color=col))
    g.save(path, [{'name': 'look', 'mesh': 0}], [0], [{'primitives': prims}])


def vertex_normals(p, tri):
    a, b, c = p[tri[:, 0]], p[tri[:, 1]], p[tri[:, 2]]
    fn = np.cross(b - a, c - a)
    n = np.zeros_like(p)
    for k in range(3): np.add.at(n, tri[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

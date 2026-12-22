"""Shared paths and small numpy/image helpers of the ground set."""
import os, sys, glob
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../lib'))
SRC = os.environ.get('REBIRTH_SRC', '/home/user/rebirth-src')
WORK = os.path.join(SRC, 'work/ground')
OUT = os.path.abspath(os.path.join(HERE, '../../../topview/assets/rebirth/ground'))
TMP = os.path.join(WORK, 'tmp')
os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)


def acg(name, kind):
    """ambientCG map as float array 0..1"""
    p = glob.glob(f'{WORK}/acg/{name}/*_{kind}.jpg')[0]
    return np.asarray(Image.open(p).convert('L' if kind in ('Opacity', 'Roughness', 'Displacement') else 'RGB'), np.float32) / 255


def lin(c):
    c = np.asarray(c, np.float32); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(np.asarray(c, np.float32), 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def lum(c):
    return c[..., 0] * .2126 + c[..., 1] * .7152 + c[..., 2] * .0722


def save(path, a):
    a = np.clip(np.asarray(a), 0, 1); Image.fromarray((a * 255 + .5).astype(np.uint8)).save(path)


def resize(a, w, h):
    """area-ish resize of a float image (Lanczos, per channel)"""
    a = np.asarray(a, np.float32)
    if a.ndim == 2:
        return np.asarray(Image.fromarray(a, 'F').resize((w, h), Image.LANCZOS))
    return np.stack([np.asarray(Image.fromarray(a[..., i], 'F').resize((w, h), Image.LANCZOS)) for i in range(a.shape[2])], -1)


def dilate_fill(img, mask):
    """fill texels outside mask with the nearest inside texel"""
    idx = ndi.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    return img[idx[0], idx[1]]


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Noise:
    """Tile-free 3D value noise (vectorised, cubic interpolation), returns ~0..1"""
    def __init__(self, seed=0, n=64):
        self.n = n; self.g = np.random.default_rng(seed).random((n, n, n)).astype(np.float32)

    def __call__(self, p, scale=1.):
        p = np.asarray(p, np.float32) * scale; i = np.floor(p).astype(np.int32); f = p - i; f = f * f * (3 - 2 * f); n = self.n
        x0, y0, z0 = i[..., 0] % n, i[..., 1] % n, i[..., 2] % n; x1, y1, z1 = (x0 + 1) % n, (y0 + 1) % n, (z0 + 1) % n
        g = self.g; fx, fy, fz = f[..., 0], f[..., 1], f[..., 2]
        a = g[x0, y0, z0] * (1 - fx) + g[x1, y0, z0] * fx; b = g[x0, y1, z0] * (1 - fx) + g[x1, y1, z0] * fx
        c = g[x0, y0, z1] * (1 - fx) + g[x1, y0, z1] * fx; d = g[x0, y1, z1] * (1 - fx) + g[x1, y1, z1] * fx
        return (a * (1 - fy) + b * fy) * (1 - fz) + (c * (1 - fy) + d * fy) * fz

    def fbm(self, p, scale=1., octaves=4, gain=.5):
        s = 0; w = 0; a = 1.
        for o in range(octaves):
            s = s + a * self(np.asarray(p) + o * 17.3, scale * 2.03 ** o); w += a; a *= gain
        return s / w


def plain_floats(path):
    """the exporter writes vertex colours as 16 bit integers; the contract asks for floats: rewrite those views of the GLB"""
    import json, struct
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + n]); B = d[28 + n:]; own = {g['accessors'][p['attributes']['COLOR_0']]['bufferView']: p['attributes']['COLOR_0'] for m in g['meshes'] for p in m['primitives'] if 'COLOR_0' in p['attributes']}; out = bytearray()
    for i, v in enumerate(g['bufferViews']):
        a = v.get('byteOffset', 0); b = B[a:a + v['byteLength']]
        if i in own and g['accessors'][own[i]]['componentType'] == 5123:
            c = g['accessors'][own[i]]; assert c.get('byteOffset', 0) == 0 and 'byteStride' not in v; b = (np.frombuffer(b, np.uint16).astype(np.float32) / 65535).astype('<f4').tobytes(); c['componentType'] = 5126; c.pop('normalized', None); c.pop('min', None); c.pop('max', None)
        v['byteOffset'], v['byteLength'] = len(out), len(b); out += b + b'\0' * (-len(b) % 4)
    g['buffers'][0]['byteLength'] = len(out); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + out)

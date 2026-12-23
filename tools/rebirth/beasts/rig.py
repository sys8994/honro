"""Reads the shipped beast GLBs: skeleton, inverse binds, clips, old surface.
Nothing here is changed by the rebuild; the new meshes are skinned to it."""
import json, struct
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def quat_mat(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                     [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                     [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])


def trs(t, r, s):
    m = np.eye(4)
    m[:3, :3] = quat_mat(r) * np.asarray(s)[None, :]
    m[:3, 3] = t
    return m


class Rig:
    def __init__(self, path):
        raw = open(path, 'rb').read()
        n = struct.unpack_from('<I', raw, 12)[0]
        self.gltf = g = json.loads(raw[20:20+n])
        self.bin = raw[28+n:]
        self.nodes = g['nodes']
        self.parent = {}
        for i, node in enumerate(self.nodes):
            for c in node.get('children', []):
                self.parent[c] = i
        skin = g['skins'][0]
        self.joints = skin['joints']
        self.names = [self.nodes[j]['name'] for j in self.joints]
        self.ibm = self.read(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
        self.mesh_node = next(i for i, x in enumerate(self.nodes) if 'mesh' in x)
        prim = g['meshes'][0]['primitives'][0]
        self.old = {k: self.read(v) for k, v in prim['attributes'].items()}
        self.old_faces = self.read(prim['indices']).reshape(-1, 3)
        self.scale = np.array(self.nodes[self.parent[self.mesh_node]].get('scale', [1, 1, 1]))
        self.rest = self.pose()

    def read(self, i):
        a = self.gltf['accessors'][i]
        v = self.gltf['bufferViews'][a['bufferView']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        c = NC[a['type']]
        out = np.frombuffer(self.bin, CT[a['componentType']], a['count']*c, off)
        out = out.reshape(-1, c) if c > 1 else out
        if a.get('normalized'):
            out = out.astype(np.float32) / np.iinfo(out.dtype).max
        return out

    def local(self, clip=None, t=0.):
        loc = {i: [list(n.get('translation', [0, 0, 0])), list(n.get('rotation', [0, 0, 0, 1])), list(n.get('scale', [1, 1, 1]))]
               for i, n in enumerate(self.nodes)}
        if clip:
            an = next(a for a in self.gltf['animations'] if a['name'] == clip)
            for ch in an['channels']:
                s = an['samplers'][ch['sampler']]
                ts, vs = self.read(s['input']), self.read(s['output'])
                k = np.clip(np.searchsorted(ts, t) - 1, 0, max(0, len(ts)-2))
                u = 0 if len(ts) < 2 else np.clip((t-ts[k])/(ts[k+1]-ts[k]), 0, 1)
                a, b = vs[k], vs[min(k+1, len(ts)-1)]
                path = ch['target']['path']
                if path == 'rotation' and np.dot(a, b) < 0:
                    b = -b
                v = a*(1-u)+b*u
                if path == 'rotation':
                    v = v/np.linalg.norm(v)
                loc[ch['target']['node']][['translation', 'rotation', 'scale'].index(path)] = list(v)
        return loc

    def pose(self, clip=None, t=0.):
        loc = self.local(clip, t)
        world = {}

        def w(i):
            if i not in world:
                m = trs(*loc[i])
                world[i] = w(self.parent[i]) @ m if i in self.parent else m
            return world[i]
        return {self.nodes[i]['name']: w(i) for i in range(len(self.nodes))}

    def skin_matrices(self, clip=None, t=0.):
        """Matrices that carry rest vertices (metres, +z forward) into the posed frame."""
        p = self.pose(clip, t)
        return np.stack([p[n] @ self.ibm[i] for i, n in enumerate(self.names)])


if __name__ == '__main__':
    import sys
    for f in sys.argv[1:]:
        r = Rig(f)
        print(f.split('/')[-1], 'scale', r.scale)
        dev = max(np.abs(m - np.eye(4)).max() for m in r.skin_matrices())
        print('  rest vs bind', dev)
        idle = r.pose('Idle', 0.)
        for n in r.names:
            print('  %-10s rest %s   idle %s' % (n, np.round(r.rest[n][:3, 3], 3), np.round(idle[n][:3, 3], 3)))
        v = r.old['POSITION']
        j, w = r.old['JOINTS_0'], r.old['WEIGHTS_0']
        for i, n in enumerate(r.names):
            m = (w * (j == i)).sum(1) > .6
            if m.any():
                print('  %-10s n%4d min %s max %s' % (n, m.sum(), np.round(v[m].min(0), 3), np.round(v[m].max(0), 3)))

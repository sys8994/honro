"""Refit the cervical rings of CHARACTER-OPT Seolo. Input GLB, output GLB."""
import hashlib
import json
import struct
import sys
from pathlib import Path

import numpy as np
from seolo_anatomy_glb import GLB, S, T


def smooth(x, low, high):
    u = np.clip((x - low) / (high - low), 0, 1)
    return u * u * (3 - 2 * u)


def bridge(p):
    # Keep both stitched boundaries and their vertex IDs. Zipper the 76 collar
    # and 177 donor samples by angular midpoint, not by sample number.
    angle = np.arctan2(p[:, 0], p[:, 2] + .023)
    events = []
    for start, stop in [(0, 76), (76, 253)]:
        a = np.unwrap(angle[start:stop])
        assert (np.diff(a) < 0).all()
        mid = (a + np.r_[a[1:], a[0] - 2*np.pi]) / 2
        events.extend((v % (2*np.pi), start, i, start+(i-start+1) % len(a))
                      for i, v in enumerate(mid, start))
    current = {}
    faces = []
    for _, row, i, j in sorted(events):
        current[row] = i
    for _, row, i, j in sorted(events, reverse=True):
        assert i == current[row]
        faces.append([current[0], current[76], j])
        current[row] = j
    return np.array(faces)


def sculpt(source, output):
    gl = GLB(source)
    assert hashlib.sha256(gl.src).hexdigest() == '97bbec5dfba91ddafd6f4443b604c698a00ddce6f749181c40ad4029d5e80495'
    parts = [gl.prim(2, i) for i in (2, 4, 3)]  # lower, joining strip, donor
    attrs = [part['attributes'] for part in parts]
    p = np.vstack([gl.read(a['POSITION']) for a in attrs]) * S + T
    # CHARACTER-OPT retained different copies of the lower boundary, up
    # to 1.13 mm apart. Only pair the cut ring, never its nearby inner row.
    lower = len(gl.read(attrs[0]['POSITION']))
    strip = np.arange(lower, lower+253)
    pairs = []
    for row, boundary in [(strip[:76], np.flatnonzero(abs(p[:lower,1]-1.465) < 1e-6)),
                          (strip[76:], lower+253+np.flatnonzero(abs(p[lower+253:,1]-1.477) < 1e-6))]:
        dist = np.linalg.norm(p[row,None] - p[boundary], axis=2)
        paired = boundary[dist.argmin(1)]
        assert len(np.unique(paired)) == len(row) and dist.min(1).max() < .0012
        p[row] = p[paired]
        pairs.append((row, paired))
    _, y, z = p.T
    # Leave the occiput, jaw, hairline and shoulder seams fixed. Taper the
    # upper trapezius toward the mastoid and carry the throat under the jaw.
    rear = 1 - smooth(z, -.037, .017)

    def surface(points):
        x, y, z = points.T
        rear = 1 - smooth(z, -.037, .017)
        falloff = smooth(y, 1.430, 1.480) * (1 - smooth(y, 1.496, 1.550))
        falloff *= 1 - smooth(z, .021, .045)
        # Maintain clearance above the dark inner robe inside the V of the collar.
        sternum = smooth(y, 1.335, 1.360) * (1 - smooth(y, 1.410, 1.444))
        sternum *= smooth(z, .014, .034) * (1 - smooth(abs(x), .030, .046))
        depth = z + falloff * (.005 * rear - .001) + .0035 * sternum
        return np.column_stack((x * (1 - falloff * .05), y, depth))

    q = surface(p)
    # Transport the original smooth normals. Rebuilding by face area here
    # overweights the wide triangles at the 76-to-177 transition.
    axes = np.eye(3) * .00005
    jac = np.stack([(surface(p+d)-surface(p-d))/.0001 for d in axes], axis=2)
    assert np.linalg.det(jac).min() > .5
    original = np.vstack([gl.read(a['NORMAL']) for a in attrs])
    normals = np.linalg.solve(jac.transpose(0,2,1), original[:,:,None])[:,:,0]
    # Soften the flat laryngeal patch left by the two horizontal cuts.
    throat = smooth(z, .012, .029) * (1 - smooth(abs(p[:, 0]), .007, .020))
    throat *= smooth(y, 1.439, 1.465) * (1 - smooth(y, 1.477, 1.491))
    normals[:, 1] *= 1 - .82 * throat
    for row, paired in pairs:
        normals[row] = normals[paired] = (normals[row]+normals[paired])*.5
    normals /= np.linalg.norm(normals,axis=1,keepdims=True)
    # Continuous fields across all three materials, including UV duplicates.
    # Jaw follows the skull earlier than the nape. The lower neck rolls
    # gradually off the thorax instead of following it as a rigid extension.
    mix = smooth(y, 1.331, 1.366) * (1 - smooth(y, 1.545, 1.563))
    skull = smooth(y, 1.461, 1.515 + .041 * rear)
    skull += (1 - skull) * smooth(z, .023, .048) * smooth(y, 1.485, 1.507)
    chest = (1 - smooth(y, 1.400, 1.494)) * (1 - skull)
    weights = np.column_stack((chest, 1 - skull - chest, skull))
    offset = 0
    for k, (part, a) in enumerate(zip(parts, attrs)):
        pos = gl.raw(a['POSITION'])
        section = slice(offset, offset + len(pos))
        f = gl.raw(part['indices']).reshape(-1, 3)
        if k == 0:
            # The 58–71 diagonal passed almost through 70. Under a nod
            # this sliver lost most of its area. Flip the
            # diagonal inside the same four-vertex patch.
            for source_face, target in [([58,70,71], [58,70,200]), ([71,200,58], [70,71,200])]:
                match = (f == source_face).all(1)
                assert match.sum() == 1
                f[match] = target
        if k == 1:
            f[:] = bridge(q[section])
        f = f.astype(int) + offset
        def areas(v):
            return np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]])
        before, after = areas(p), areas(q)
        assert np.all((after * before).sum(1) >= .4 * (before * before).sum(1))
        if k == 1:
            assert np.all((after[:, [0, 2]] * (q[f].mean(1)[:, [0, 2]] + [0, .023])).sum(1) > 0)
        moved = np.any(p[section]!=q[section],axis=1)
        gl.raw(a['NORMAL'])[moved] = normals[section][moved]
        pos[moved] = ((q[section] - T) / S)[moved]
        gl.g['accessors'][a['POSITION']].update(min=pos.min(0).tolist(), max=pos.max(0).tolist())
        joints, w = gl.raw(a['JOINTS_0']), gl.raw(a['WEIGHTS_0'])
        for i in np.flatnonzero(mix[section]):
            t = mix[offset+i]
            assert set(joints[i,w[i]>0]) <= {4, 43, 44}
            for j, bone in enumerate((4, 43, 44)):
                weights[offset+i, j] = t*weights[offset+i, j] + (1-t)*w[i, joints[i]==bone].sum()
            w[i] = [*weights[offset+i], 0]
            joints[i] = [4, 43, 44, 0]
        offset += len(pos)
    doc = json.dumps(gl.g, ensure_ascii=False, separators=(',', ':')).encode()
    doc += b' ' * (-len(doc) % 4)
    Path(output).write_bytes(struct.pack('<4sIII4s', b'glTF', 2, 28+len(doc)+len(gl.b), len(doc), b'JSON') +
                             doc + struct.pack('<I4s', len(gl.b), b'BIN') + gl.b)


if __name__ == '__main__':
    sculpt(*sys.argv[1:])

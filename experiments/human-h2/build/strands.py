"""The H04 groom as a compact source file: 16-bit positions on a 7 micrometre grid, stored as bends along each strand.
python strands.py pack <hair.npz> <strands.npz>    python strands.py unpack <strands.npz> <hair.npz>"""
import sys, numpy as np
LO, HI = -.20, .26; STEP = (HI - LO) / 65535


def pack(src, dst):
    Z = np.load(src); o = {}
    for k in Z.files:
        a = Z[k]
        if k.endswith('_p'):
            assert a.min() > LO and a.max() < HI, (k, a.min(), a.max()); q = np.round((a - LO) / STEP).astype(np.uint16); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; e = d.copy(); e[:, 2:] = d[:, 2:] - d[:, 1:-1]; e = e.transpose(2, 1, 0) + np.uint16(128); o['q|' + k] = np.stack([e & 255, e >> 8]).astype(np.uint8)
        elif k.endswith('_r'): m = a.max(1, keepdims=True); o['m|' + k] = m.astype(np.float32); o['r|' + k] = np.round(a / m * 255).astype(np.uint8).T
        else: o['x|' + k] = a
    np.savez_compressed(dst, **o)


def unpack(src, dst):
    Z = np.load(src); o = {}
    for k in Z.files:
        t, n = k.split('|')
        if t == 'q': e = Z[k].astype(np.uint16); e = ((e[0] | e[1] << 8) - np.uint16(128)).transpose(2, 1, 0).copy(); e[:, 1:] = np.cumsum(e[:, 1:], 1, dtype=np.uint16); o[n] = (np.cumsum(e, 1, dtype=np.uint16) * STEP + LO).astype(np.float32)
        elif t == 'r': o[n] = (Z[k].T.astype(np.float32) / 255 * Z['m|' + n]).astype(np.float32)
        elif t == 'x': o[n] = Z[k]
    np.savez(dst, **o)


if __name__ == '__main__': {'pack': pack, 'unpack': unpack}[sys.argv[1]](*sys.argv[2:4])

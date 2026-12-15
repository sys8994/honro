"""Rebuild the fixed pine torch and the open-door variant of the Act 1 hut."""
from pathlib import Path
from math import cos, sin, pi, sqrt
import json
import struct

root = Path(__file__).resolve().parents[1] / 'assets/world3d/act1'


def save(name, model, data):
    model['buffers'] = [{'byteLength': len(data)}]
    text = json.dumps(model, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    (root / (name + '.glb')).write_bytes(
        struct.pack('<4sIII4s', b'glTF', 2, 28 + len(text) + len(data), len(text), b'JSON') +
        text + struct.pack('<I4s', len(data), b'BIN\0') + data)


def attribute(model, data, values, dims, target=34962):
    raw = struct.pack('<' + ('f' if dims > 1 else 'H') * len(values), *values)
    model['bufferViews'].append(dict(buffer=0, byteOffset=len(data), byteLength=len(raw), target=target))
    data.extend(raw + bytes(-len(raw) % 4))
    a = dict(bufferView=len(model['bufferViews']) - 1, componentType=5126 if dims > 1 else 5123,
             count=len(values)//dims, type='VEC3' if dims > 1 else 'SCALAR')
    if dims == 3:
        a.update(min=[min(values[i::3]) for i in range(3)], max=[max(values[i::3]) for i in range(3)])
    model['accessors'].append(a)
    return len(model['accessors']) - 1


def torch():
    pos, norm, colors = [], [], []

    def triangle(a, b, c, color, value):
        u, v = [[p[i]-a[i] for i in range(3)] for p in (b, c)]
        n = [u[i-2]*v[i-1]-u[i-1]*v[i-2] for i in range(3)]
        length = sqrt(sum(t*t for t in n))
        for point in (a, b, c):
            pos.extend(point)
            norm.extend(t/length for t in n)
            colors.extend(((color >> i & 255)/255)**2.2 * value for i in (16, 8, 0))

    def turn(x, z, profile, color, n=8, tilt=0):
        rings = []
        for h, r in profile:
            ring = [(x+cos(i*2*pi/n)*r+h*tilt, h, z+sin(i*2*pi/n)*r) for i in range(n)]
            if rings:
                prev = rings[-1]
                for i in range(n):
                    a, b, c, d = prev[i-1], ring[i-1], ring[i], prev[i]
                    shade = .81 + ((i*7) % 11)*.026
                    triangle(a,b,c,color,shade)
                    triangle(a,c,d,color,shade)
            rings.append(ring)
        for i in range(2, n):
            triangle(ring[0],ring[i],ring[i-1],color,1)

    # Split pine tied with straw rope, an iron cup with a burnt rim and a fieldstone foot.
    turn(0,0,[(-.09,.24),(.13,.21),(.2,.16)],0x696357,7)
    turn(0,0,[(.12,.078),(.83,.054),(1.39,.068)],0x714124,9)
    for h in (.2,.23,.26,1.11,1.145,1.18):
        turn(0,0,[(h,.078),(h+.012,.087),(h+.031,.078)],0xb98a4a,9)
    turn(0,0,[(1.24,.06),(1.37,.164),(1.42,.174)],0x342722,10)
    for i in range(9):
        a = i*2*pi/9
        turn(.09*cos(a),.09*sin(a),[(1.37,.045),(1.53+(i%4)*.029,.028)],0x674128,5)
    turn(0,0,[(1.45,.145),(1.49,.148)],0x282122,10)
    model = dict(asset={'version':'2.0'}, scene=0, scenes=[{'nodes':[0]}],
                 nodes=[{'name':'Pine torch','mesh':0}], bufferViews=[], accessors=[],
                 materials=[{'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.94}}])
    data = bytearray()
    attrs = {k:attribute(model,data,a,3) for k,a in zip(['POSITION','NORMAL','COLOR_0'],[pos,norm,colors])}
    model['meshes'] = [{'primitives':[{'attributes':attrs,'material':0}]}]
    save('pine-torch',model,data)


def room():
    # Reuse the original weathered wall atlas, joinery, window and swept roof.
    # The source authoring mesh has 24 vertices per wall or door board.
    raw = (root / 'hut.glb').read_bytes()
    end = 20 + struct.unpack_from('<I', raw, 12)[0]
    model, data = json.loads(raw[20:end]), bytearray(raw[end+8:])
    assert [a['count'] for a in model['accessors'][0:15:5]] == [672,792,552]
    parts = []
    for number in (1,2):
        primitive = model['meshes'][number]['primitives'][0]
        def info(k):
            a = model['accessors'][k]
            return model['bufferViews'][a['bufferView']]['byteOffset'], a['count']
        offset, count = info(primitive['attributes']['POSITION'])
        xyz = []
        for i in range(count):
            at = offset + i*12
            x,y,z = struct.unpack_from('<fff',data,at)
            # Slide the jambs back for a clear 1.46 m opening on the same centre.
            if z>1.28 and -.99<x<.18:
                x += -.37 if x<-.43 else .37
            if number==1 and y<.35:
                y -= .75
            struct.pack_into('<fff',data,at,x,y,z)
            xyz.append((x,y,z))
        a = model['accessors'][primitive['attributes']['POSITION']]
        a.update(min=list(map(min,zip(*xyz))),max=list(map(max,zip(*xyz))))
        start, count = info(primitive['indices'])
        indices = struct.unpack_from('<'+'H'*count,data,start)
        for front in (False,True):
            keep = []
            for i in range(0,count,3):
                tri = indices[i:i+3]
                if number==2 and tri[0]//24 in (0,1,2,3,6,8):
                    continue
                # Beam 25 is the solid ceiling. Keep whole timber members together
                # when hiding the facade and the eaves above the doorway.
                board = tri[0]//24
                occluder = board in (6,11) or board>=15 if number==1 else board<16
                if occluder==front:
                    keep.extend(tri)
            parts.append(dict(name=('Front' if front else 'Room') + str(number),
                              primitives=[dict(primitive,indices=attribute(model,data,keep,1,34963))]))
    parts.append(model['meshes'][3])
    model['meshes'] = parts
    model['nodes'] = [dict(name=p['name'],mesh=i) for i,p in enumerate(parts)]
    model['scenes'] = [dict(nodes=list(range(len(parts))))]
    save('hut-room',model,data)


if __name__ == '__main__':
    torch()
    room()

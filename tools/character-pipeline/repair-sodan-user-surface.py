#!/usr/bin/env python3
"""Reproduce the local R6 neck/mouth correction; never re-export the rig.

The source is immutable. Only skin POSITION/NORMAL streams and their bounds
may change; textures, topology, skinning and every animation remain exact.
Apply the saved HCE user parameters separately, using bake-character.mjs.
"""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import numpy as np
from sodan_surface_neck import fix, load_glb, save_glb, _view
from sodan_surface_mouth import apply_mouth_fix

SOURCE_SHA = 'b79ba13dd414b13219742bb81d7eb1570e5b8917e8d77512fb9ee8fa6a8adc55'

def repair(source, output, report_file=None):
    source_bytes = Path(source).read_bytes()
    if hashlib.sha256(source_bytes).hexdigest() != SOURCE_SHA:
        raise ValueError('Use the immutable R6 face/R7 body source, without HCE parameters baked in')
    document, binary = load_glb(source)
    original, original_binary = copy.deepcopy(document), bytes(binary)
    neck = fix(document, binary)
    mouth = apply_mouth_fix(document, binary)

    # Scope verification compares all bytes and metadata, not selected samples.
    allowed = np.zeros(len(binary), dtype=bool)
    position_ids = set()
    for primitive_id in (1, 2, 3):
        primitive = document['meshes'][4]['primitives'][primitive_id]
        position_ids.add(primitive['attributes']['POSITION'])
        for semantic in ('POSITION', 'NORMAL'):
            accessor = document['accessors'][primitive['attributes'][semantic]]
            view = document['bufferViews'][accessor['bufferView']]
            offset = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
            stride = view.get('byteStride', 12)
            for i in range(accessor['count']):
                allowed[offset+i*stride:offset+i*stride+12] = True
    changed = np.frombuffer(original_binary, dtype='u1') != np.frombuffer(binary, dtype='u1')
    if np.any(changed & ~allowed):
        raise ValueError('Repair changed protected model bytes')
    for key in original:
        if key != 'accessors' and original[key] != document[key]:
            raise ValueError('Repair changed protected metadata: ' + key)
    for i, before in enumerate(original['accessors']):
        after = document['accessors'][i]
        if i in position_ids:
            before = {k:v for k,v in before.items() if k not in ('min', 'max')}
            after = {k:v for k,v in after.items() if k not in ('min', 'max')}
        if before != after:
            raise ValueError('Repair changed protected accessor: ' + str(i))

    # The nape's original inward folds intentionally change orientation; the
    # connected face and lower skin must never gain an inverted triangle.
    min_ratio = 1.0
    for pi in (1, 2):
        primitive = document['meshes'][4]['primitives'][pi]
        p = _view(document, binary, primitive['attributes']['POSITION'])
        old = _view(original, original_binary, primitive['attributes']['POSITION'])
        triangles = _view(document, binary, primitive['indices']).reshape(-1,3)
        cross = lambda a: np.cross(a[triangles[:,1]]-a[triangles[:,0]], a[triangles[:,2]]-a[triangles[:,0]])
        a, b = cross(old.astype(float)), cross(p.astype(float))
        good = np.linalg.norm(a, axis=1) > 1e-12
        if np.any(np.einsum('ij,ij->i',a,b)[good] <= 0):
            raise ValueError('Repair inverted connected skin triangles')
        min_ratio = min(min_ratio, float(np.min(np.linalg.norm(b[good],axis=1)/np.linalg.norm(a[good],axis=1))))
    save_glb(output, document, binary)
    report = {'sourceSha256': SOURCE_SHA,
        'outputSha256': hashlib.sha256(Path(output).read_bytes()).hexdigest(),
        'neck': neck, 'mouth': mouth, 'protectedBinaryChanges': 0,
        'connectedSkinInversions': 0, 'connectedSkinMinAreaRatio': min_ratio,
        'animationsPreserved': len(document['animations']),
        'meshesPreserved': len(document['meshes']),
        'jointsPreserved': len(document['skins'][0]['joints'])}
    if report_file:
        Path(report_file).write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
    return report

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source'); parser.add_argument('output'); parser.add_argument('--report')
    args = parser.parse_args()
    print(json.dumps(repair(args.source, args.output, args.report), ensure_ascii=False, indent=2))

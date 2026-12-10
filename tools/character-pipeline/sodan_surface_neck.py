"""Repair the folded rear-neck loft of Sodan F03 R6 without re-exporting GLB.

Public API: ``fix(document, binary_bytearray) -> JSON-serializable report``.
It changes only POSITION/NORMAL bytes in the connected skin mesh and accessor
bounds. Indices, UVs, colors, skin weights, joints, animations, and other meshes
are kept intact. The R6 37-by-13 loft topology is checked before mutation.

CLI: python neck_fix.py input.glb output.glb [report.json]
"""
from __future__ import annotations

import collections
import json
import struct
import sys
from pathlib import Path

import numpy as np


def _view(document, binary, index):
    a = document['accessors'][index]
    b = document['bufferViews'][a['bufferView']]
    dimensions = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    dtype = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
    width = dimensions[a['type']]
    itemsize = np.dtype(dtype).itemsize
    return np.ndarray((a['count'], width), dtype=dtype, buffer=binary,
                      offset=b.get('byteOffset', 0) + a.get('byteOffset', 0),
                      strides=(b.get('byteStride', width * itemsize), itemsize))


def _key(position):
    # All intended material-boundary duplicates are bit-identical float32.
    return tuple(float(x) for x in position)


def _grid(positions, triangles):
    if positions.shape != (481, 3) or triangles.shape != (864, 3):
        raise ValueError('Expected the Sodan R6 481-vertex/864-triangle nape loft')
    edges = collections.Counter(tuple(sorted((int(t[k]), int(t[(k+1) % 3]))))
                                for t in triangles for k in range(3))
    boundary = {}
    for (i, j), count in edges.items():
        if count == 1:
            boundary.setdefault(i, []).append(j)
            boundary.setdefault(j, []).append(i)
        elif count != 2:
            raise ValueError('Nonmanifold nape edge')
    bottom = set(np.flatnonzero(np.abs(positions[:, 1] - positions[:, 1].min()) < 1e-6))
    if len(bottom) != 13 or any(len(neighbors) != 2 for neighbors in boundary.values()):
        raise ValueError('Unexpected nape boundary')

    def walk(start, end):
        path = [int(start)]
        while path[-1] != end:
            choices = [i for i in boundary[path[-1]] if i not in path and i not in bottom]
            if len(choices) != 1 or len(path) > 37:
                raise ValueError('Cannot recover nape side boundary')
            path.append(choices[0])
        return path

    left = walk(min(bottom, key=lambda i: positions[i, 0]), int(positions[:, 0].argmin()))
    right = walk(max(bottom, key=lambda i: positions[i, 0]), int(positions[:, 0].argmax()))
    if len(left) != 37 or len(right) != 37:
        raise ValueError('Unexpected nape side row count')
    # Blender exported the 74 side vertices first, then 11 interior vertices
    # per loft row. Validate the resulting quad lattice against all triangles.
    grid = np.asarray([[left[row], *range(74 + 11*row, 85 + 11*row), right[row]]
                       for row in range(37)], dtype=np.int32)
    if len(np.unique(grid)) != 481:
        raise ValueError('Unexpected nape vertex ordering')
    row_column = {int(vertex): (r, c) for r, row in enumerate(grid) for c, vertex in enumerate(row)}
    cells = collections.Counter()
    for triangle in triangles:
        rc = np.asarray([row_column[int(i)] for i in triangle])
        low = rc.min(axis=0)
        if not np.array_equal(rc.max(axis=0) - low, [1, 1]):
            raise ValueError('Nape triangles do not form the expected loft grid')
        cells[tuple(low)] += 1
    if len(cells) != 432 or set(cells.values()) != {2}:
        raise ValueError('Unexpected nape quad triangulation')
    return grid


def _face_vectors(positions, triangles):
    return np.cross(positions[triangles[:, 1]] - positions[triangles[:, 0]],
                    positions[triangles[:, 2]] - positions[triangles[:, 0]])


def _hairline_transition(face_positions, face_triangles, patch_positions, grid, cover):
    """Fade a 3.5 mm hairline extension into four nearby rear-skin rings.

    Only the additional upward coverage is propagated. The longitudinal nape
    fairing stays on its original material boundary. Position-identical UV
    duplicates share one unknown, so the transition cannot open a UV seam.
    """
    unique, inverse = np.unique(face_positions, axis=0, return_inverse=True)
    lookup = {_key(p): i for i, p in enumerate(unique)}
    boundary = {}
    for row in range(37):
        for i in (grid[row, 0], grid[row, -1]):
            j = lookup.get(_key(patch_positions[i]))
            if j is not None:
                boundary[j] = float(cover[row])
    neighbors = [set() for p in unique]
    for a, b, c in inverse[face_triangles]:
        neighbors[a].update((b, c))
        neighbors[b].update((a, c))
        neighbors[c].update((a, b))
    distance = {i: 0 for i, shift in boundary.items() if shift > 0}
    queue = collections.deque(distance)
    while queue:
        i = queue.popleft()
        if distance[i] == 5:
            continue
        for j in neighbors[i]:
            if j not in distance:
                distance[j] = distance[i] + 1
                queue.append(j)
    unknown = [i for i, level in distance.items() if 0 < level < 5 and i not in boundary]
    row_index = {i: row for row, i in enumerate(unknown)}
    matrix = np.zeros((len(unknown), len(unknown)), dtype=np.float64)
    rhs = np.zeros(len(unknown), dtype=np.float64)
    for row, i in enumerate(unknown):
        for j in neighbors[i]:
            weight = 1 / max(float(np.linalg.norm(unique[i] - unique[j])), 1e-7)
            matrix[row, row] += weight
            if j in row_index:
                matrix[row, row_index[j]] -= weight
            elif j in boundary:
                rhs[row] += weight * boundary[j]
    shifts = np.linalg.solve(matrix, rhs)
    if unknown and (unique[unknown, 2].max() > .034 or np.any(shifts < -1e-10)):
        raise ValueError('Hairline transition escaped the rear-neck skin region')
    result = {}
    for i, shift in zip(unknown, shifts):
        if shift > 1e-10:
            replacement = unique[i].copy()
            replacement[1] += shift
            result[_key(unique[i])] = replacement
    return result


def _fair_neck_normals(document, binary, passes=6):
    material = next(i for i, m in enumerate(document['materials'])
                    if m.get('name') == 'F03_NapeSkin_Match')
    mesh_index, patch_index = next((mi, pi) for mi, mesh in enumerate(document['meshes'])
                                  for pi, p in enumerate(mesh['primitives']) if p.get('material') == material)
    primitives = document['meshes'][mesh_index]['primitives']
    arrays = [{'p': _view(document, binary, p['attributes']['POSITION']),
               'n': _view(document, binary, p['attributes']['NORMAL']),
               't': _view(document, binary, p['indices']).reshape(-1, 3)} for p in primitives]
    originals = [a['n'].copy() for a in arrays]
    patch = arrays[patch_index]
    grid = _grid(patch['p'], patch['t'])
    values = patch['n'][grid].astype(np.float64)
    for _ in range(passes):
        values[1:-1] = .25*values[:-2] + .5*values[1:-1] + .25*values[2:]
        values[1:-1] /= np.linalg.norm(values[1:-1], axis=2)[:, :, None]
    patch['n'][grid[1:-1]] = values[1:-1]

    face_index = next(i for i, p in enumerate(primitives)
                      if document['materials'][p['material']].get('name') == 'Sodan_F03_R6_SkinInk')
    face = arrays[face_index]
    unique, inverse = np.unique(face['p'], axis=0, return_inverse=True)
    lookup = {_key(p): i for i, p in enumerate(unique)}
    boundary = {}
    for row in grid:
        for i in (row[0], row[-1]):
            j = lookup.get(_key(patch['p'][i]))
            if j is not None:
                boundary[j] = patch['n'][i].astype(np.float64) - originals[patch_index][i]
    neighbors = [set() for p in unique]
    for a, b, c in inverse[face['t']]:
        neighbors[a].update((b, c)); neighbors[b].update((a, c)); neighbors[c].update((a, b))
    distance = {i: 0 for i in boundary}
    queue = collections.deque(distance)
    while queue:
        i = queue.popleft()
        if distance[i] == 4:
            continue
        for j in neighbors[i]:
            if j not in distance:
                distance[j] = distance[i] + 1
                queue.append(j)
    unknown = [i for i, depth in distance.items() if 0 < depth < 4]
    if unique[unknown, 2].max() > .045:
        raise ValueError('Neck normal transition escaped rear-skin region')
    row_index = {i: row for row, i in enumerate(unknown)}
    matrix = np.zeros((len(unknown), len(unknown)))
    rhs = np.zeros((len(unknown), 3))
    for row, i in enumerate(unknown):
        for j in neighbors[i]:
            weight = 1 / max(float(np.linalg.norm(unique[i] - unique[j])), 1e-7)
            matrix[row, row] += weight
            if j in row_index:
                matrix[row, row_index[j]] -= weight
            elif j in boundary:
                rhs[row] += weight * boundary[j]
    correction = np.zeros_like(unique, dtype=np.float64)
    correction[unknown] = np.linalg.solve(matrix, rhs)
    for i, change in boundary.items():
        correction[i] = change
    selected = np.flatnonzero(np.linalg.norm(correction[inverse], axis=1) > 1e-10)
    face_values = originals[face_index][selected].astype(np.float64) + correction[inverse[selected]]
    face_values /= np.linalg.norm(face_values, axis=1)[:, None]
    face['n'][selected] = face_values

    # Material/UV duplicates on the actual nape seam get precisely one normal.
    patch_values = {_key(p): n.copy() for p, n in zip(patch['p'], patch['n'])}
    for pi, a in enumerate(arrays):
        if pi == patch_index:
            continue
        for i, position in enumerate(a['p']):
            normal = patch_values.get(_key(position))
            if normal is not None:
                a['n'][i] = normal

    changes = []
    for pi, a in enumerate(arrays):
        changed = np.any(a['n'] != originals[pi], axis=1)
        if changed.any():
            cosines = np.sum(a['n'][changed] * originals[pi][changed], axis=1)
            changes.append({'primitive': pi, 'normal_count': int(changed.sum()),
                            'max_normal_angle_degrees': float(np.degrees(np.arccos(np.clip(cosines, -1, 1))).max()),
                            'changed_position_bounds_min': a['p'][changed].min(axis=0).tolist(),
                            'changed_position_bounds_max': a['p'][changed].max(axis=0).tolist()})
    return {'repair': 'rear-neck-longitudinal-normal-fairing', 'normal_fairing_passes': passes,
            'additional_position_changes': 0, 'changes': changes}


def fix(document, binary):
    """Repair in place; caller retains ownership of JSON/BIN and final writing."""
    if not isinstance(binary, bytearray):
        raise TypeError('binary must be a writable bytearray containing only the GLB BIN chunk')
    material = next(i for i, m in enumerate(document['materials'])
                    if m.get('name') == 'F03_NapeSkin_Match')
    found = [(mi, pi) for mi, mesh in enumerate(document['meshes'])
             for pi, p in enumerate(mesh['primitives']) if p.get('material') == material]
    if len(found) != 1:
        raise ValueError('Expected exactly one rear-neck primitive')
    mesh_index, patch_index = found[0]
    primitives = document['meshes'][mesh_index]['primitives']
    arrays = []
    for p in primitives:
        arrays.append({
            'p': _view(document, binary, p['attributes']['POSITION']),
            'n': _view(document, binary, p['attributes']['NORMAL']),
            't': _view(document, binary, p['indices']).reshape(-1, 3),
        })
    originals = [a['p'].copy() for a in arrays]
    original_normals = [a['n'].copy() for a in arrays]
    old = originals[patch_index]
    triangles = arrays[patch_index]['t']
    grid = _grid(old, triangles)
    before_vectors = _face_vectors(old, triangles)
    folded_before = np.flatnonzero(before_vectors[:, 2] > 0)
    if len(folded_before) != 12:
        raise ValueError('Expected the original R6 12-triangle nape fold; do not apply this repair twice')

    repaired = old[grid].astype(np.float64)
    # Three small longitudinal fairing passes remove the two reversed row
    # bands and the neighboring corrugation. Preserve the front/back coordinate
    # of the face-cut boundary: its small existing contour triangles must not
    # be flattened across their winding. Smooth the interior depth only.
    for _ in range(3):
        repaired[1:-1] = (.25*repaired[:-2] + .5*repaired[1:-1] + .25*repaired[2:])
    transverse = np.sin(np.linspace(0, np.pi, 13))**2
    repaired[:, :, 2] = (old[grid, 2] + transverse[None, :] *
                         (repaired[:, :, 2] - old[grid, 2]))
    repaired[:, (0, -1), 2] = old[grid[:, (0, -1)], 2]

    # The old upper row stopped a few millimeters short of the scalp, leaving
    # a visible triangular opening behind the ear. Continue the same skin
    # surface under the existing hair, with a smooth vertical ramp. The lower
    # collar row, head position, and neck length/pose are not changed.
    upper = np.clip((np.arange(37) - 29) / 7, 0, 1)
    cover = upper*upper*(3 - 2*upper) * .0035
    repaired[:, :, 1] += cover[:, None]
    new_patch = old.copy()
    new_patch[grid] = repaired
    after_vectors = _face_vectors(new_patch, triangles)
    if np.any(after_vectors[:, 2] >= 0) or not np.isfinite(new_patch).all():
        raise ValueError('Rear-neck repair did not produce a consistently rear-facing surface')

    changed_positions = {}
    for initial, replacement in zip(old, new_patch):
        if not np.array_equal(initial, replacement):
            changed_positions[_key(initial)] = replacement
    face_index = next(i for i, p in enumerate(primitives)
                      if document['materials'][p['material']].get('name') == 'Sodan_F03_R6_SkinInk')
    changed_positions.update(_hairline_transition(originals[face_index], arrays[face_index]['t'],
                                                   old, grid, cover))

    moved = []
    for a in arrays:
        indices = []
        for i, position in enumerate(a['p']):
            replacement = changed_positions.get(_key(position))
            if replacement is not None:
                a['p'][i] = replacement
                indices.append(i)
        moved.append(np.asarray(indices, dtype=np.int32))

    # Folding the donor's cut-edge sliver triangles would trade one defect
    # for another. Check every skin triangle outside the repaired nape before
    # calculating the final normals; this also protects the untouched face.
    minimum_face_dot = 1.0
    minimum_face_area_ratio = 1.0
    for pi, a in enumerate(arrays):
        if pi == patch_index or not len(moved[pi]):
            continue
        previous = _face_vectors(originals[pi].astype(np.float64), a['t'])
        current = _face_vectors(a['p'].astype(np.float64), a['t'])
        old_length = np.linalg.norm(previous, axis=1)
        new_length = np.linalg.norm(current, axis=1)
        valid = old_length > 1e-14
        dots = np.sum(previous[valid] * current[valid], axis=1) / (old_length[valid] * new_length[valid])
        minimum_face_dot = min(minimum_face_dot, float(dots.min()))
        minimum_face_area_ratio = min(minimum_face_area_ratio, float((new_length[valid]/old_length[valid]).min()))
        if np.any(dots <= 0) or np.any(new_length[valid] <= 1e-14):
            raise ValueError('Rear-neck edit would invert an adjacent skin triangle')

    # Normal recomputation is restricted to the patch and the one-ring of its
    # moved material-boundary vertices. Aggregate coincident vertices across
    # materials so both copies of each skin seam get identical smooth normals.
    groups = {}
    for pi, a in enumerate(arrays):
        for i, position in enumerate(a['p']):
            groups.setdefault(_key(position), []).append((pi, i))
    sums = []
    affected = set()
    for pi, a in enumerate(arrays):
        values = np.zeros_like(a['p'], dtype=np.float64)
        vectors = _face_vectors(a['p'].astype(np.float64), a['t'])
        for column in range(3):
            np.add.at(values, a['t'][:, column], vectors)
        sums.append(values)
        if pi == patch_index:
            affected.update(_key(p) for p in a['p'])
        elif len(moved[pi]):
            impacted = a['t'][np.isin(a['t'], moved[pi]).any(axis=1)]
            affected.update(_key(p) for p in a['p'][np.unique(impacted)])
    for key in affected:
        group = groups[key]
        normal = sum((sums[pi][i] for pi, i in group), np.zeros(3))
        length = np.linalg.norm(normal)
        if length < 1e-14:
            raise ValueError('Degenerate rear-neck normal')
        normal /= length
        for pi, i in group:
            arrays[pi]['n'][i] = normal

    normal_fairing = _fair_neck_normals(document, binary, passes=6)

    per_primitive = []
    for pi, (p, a, original, original_normal) in enumerate(zip(primitives, arrays, originals, original_normals)):
        displacement = np.linalg.norm(a['p'].astype(np.float64) - original, axis=1)
        position_count = int(np.count_nonzero(displacement))
        normal_count = int(np.count_nonzero(np.any(a['n'] != original_normal, axis=1)))
        if position_count:
            accessor = document['accessors'][p['attributes']['POSITION']]
            accessor['min'] = a['p'].min(axis=0).tolist()
            accessor['max'] = a['p'].max(axis=0).tolist()
        if position_count or normal_count:
            per_primitive.append({
                'primitive': pi, 'material': p.get('material'),
                'positions_changed': position_count, 'normals_changed': normal_count,
                'max_displacement_mm': float(displacement.max() * 1000),
                'moved_bounds_min': a['p'][displacement > 0].min(axis=0).tolist() if position_count else None,
                'moved_bounds_max': a['p'][displacement > 0].max(axis=0).tolist() if position_count else None,
            })
    return {
        'repair': 'sodan-r6-rear-neck-loft-v3',
        'mesh': mesh_index, 'mesh_name': document['meshes'][mesh_index].get('name'),
        'patch_primitive': patch_index, 'grid_rows': 37, 'grid_columns': 13,
        'cause': 'Two nonmonotonic loft-row bands folded the rear neck and inverted 12 projected triangles; the patch has constant color and no texture.',
        'folded_triangles_before': int(len(folded_before)),
        'folded_triangles_after': int(np.count_nonzero(after_vectors[:, 2] >= 0)),
        'folded_triangle_centers_before': old[triangles[folded_before]].mean(axis=1).tolist(),
        'minimum_projected_triangle_area_after_mm2': float((-after_vectors[:, 2]).min() * .5e6),
        'longitudinal_fairing_passes': 3,
        'pinned_rows': [0],
        'face_boundary_depth_preserved': True,
        'hairline_coverage_extension_mm': 3.5,
        'new_adjacent_skin_triangle_inversions': 0,
        'minimum_adjacent_skin_face_normal_dot': minimum_face_dot,
        'minimum_adjacent_skin_triangle_area_ratio': minimum_face_area_ratio,
        'normal_fairing': normal_fairing,
        'primitive_changes': per_primitive,
        'preserved': ['triangle indices', 'UV', 'COLOR_0', 'JOINTS_0', 'WEIGHTS_0',
                      'all other meshes', 'all joints and inverse bind matrices', 'all 52 animations'],
    }


fix_neck = fix


def load_glb(path):
    data = Path(path).read_bytes()
    magic, version, length = struct.unpack_from('<III', data)
    if magic != 0x46546C67 or version != 2 or length != len(data):
        raise ValueError('Invalid GLB')
    json_length, json_type = struct.unpack_from('<II', data, 12)
    binary_length, binary_type = struct.unpack_from('<II', data, 20 + json_length)
    if json_type != 0x4E4F534A or binary_type != 0x004E4942:
        raise ValueError('Expected JSON and BIN GLB chunks')
    return json.loads(data[20:20 + json_length]), bytearray(data[28 + json_length:28 + json_length + binary_length])


def save_glb(path, document, binary):
    text = json.dumps(document, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    text += b' ' * (-len(text) % 4)
    binary = bytes(binary) + b'\x00' * (-len(binary) % 4)
    length = 12 + 8 + len(text) + 8 + len(binary)
    Path(path).write_bytes(struct.pack('<III', 0x46546C67, 2, length) +
                          struct.pack('<II', len(text), 0x4E4F534A) + text +
                          struct.pack('<II', len(binary), 0x004E4942) + binary)


if __name__ == '__main__':
    doc, blob = load_glb(sys.argv[1])
    report = fix(doc, blob)
    save_glb(sys.argv[2], doc, blob)
    report_text = json.dumps(report, indent=2, ensure_ascii=False)
    if len(sys.argv) > 3:
        Path(sys.argv[3]).write_text(report_text + '\n')
    print(report_text)

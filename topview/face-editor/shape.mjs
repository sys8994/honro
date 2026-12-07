import {THREE} from '../characters/world-api.mjs';

export function unpackBasis(data, binary, basisHash) {
  const sourceCount = data.parts.reduce((sum, part) => sum + part.count, 0);
  const words = new DataView(binary);
  let offset = 0;
  const read = () => {
    const value = words.getInt16(offset, true);
    offset += 2;
    return value;
  };
  const mapping = Int16Array.from({length: data.vertexCount}, read);
  if (mapping.some(index => index < -1 || index >= sourceCount)) throw new Error('기저의 정점 매핑이 올바르지 않습니다.');
  const fields = data.controls.map(control => control.counts.map(count => {
    const values = Int16Array.from({length: count * 4}, read);
    for (let i = 0; i < values.length; i += 4) {
      if (values[i] < 0 || values[i] >= sourceCount || (i && values[i] <= values[i - 4])) {
        throw new Error('기저의 변형 정점이 올바르지 않습니다.');
      }
    }
    return values;
  }));
  if (offset !== binary.byteLength) throw new Error('기저 파일의 크기가 올바르지 않습니다.');
  return {...data, fields, mapping, sourceCount, basisHash};
}

export function sourceDeltas(basis, parameters, output = new Float64Array(3 * basis.sourceCount)) {
  output.fill(0);
  for (const [i, control] of basis.controls.entries()) {
    const value = parameters[control.id];
    if (value === 0) continue;
    const field = basis.fields[i][value < 0 ? 0 : 1];
    const weight = Math.abs(value) * basis.unit;
    for (let record = 0; record < field.length; record += 4) {
      const target = 3 * field[record];
      output[target] += weight * field[record + 1];
      output[target + 1] += weight * field[record + 2];
      output[target + 2] += weight * field[record + 3];
    }
  }
  return output;
}

function floats(attribute) {
  const output = new Float32Array(attribute.count * 3);
  for (let i = 0; i < attribute.count; i++) {
    output[i * 3] = attribute.getX(i);
    output[i * 3 + 1] = attribute.getY(i);
    output[i * 3 + 2] = attribute.getZ(i);
  }
  return output;
}

export function geometryEditor(mesh, basis) {
  const base = mesh.geometry;
  if (!mesh.isSkinnedMesh || base.getAttribute('position').count !== basis.vertexCount ||
      base.morphAttributes.position?.length || !base.index) {
    throw new Error('설오 GLB의 얼굴 토폴로지가 기저와 다릅니다.');
  }
  const positions = floats(base.getAttribute('position'));
  const normals = floats(base.getAttribute('normal'));
  const deltas = new Float64Array(basis.sourceCount * 3);
  const scratch = new THREE.BufferGeometry();
  scratch.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  scratch.setIndex(base.index);
  scratch.computeVertexNormals();
  const neutral = scratch.getAttribute('normal').array.slice();
  const inverseScale = 1 / basis.scale;

  function createBuffer() {
    const output = new THREE.BufferGeometry();
    output.setIndex(base.index);
    for (const [name, attribute] of Object.entries(base.attributes)) output.setAttribute(name, attribute);
    output.setAttribute('position', new THREE.BufferAttribute(positions.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    output.setAttribute('normal', new THREE.BufferAttribute(normals.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    return output;
  }

  function apply(output, parameters) {
    if (basis.controls.every(({id}) => parameters[id] === 0)) return base;
    sourceDeltas(basis, parameters, deltas);
    const p = output.getAttribute('position');
    const n = output.getAttribute('normal');
    p.array.set(positions);
    for (let i = 0; i < basis.mapping.length; i++) {
      const source = 3 * basis.mapping[i];
      if (source < 0) continue;
      const k = 3 * i;
      p.array[k] += deltas[source] * inverseScale;
      p.array[k + 1] += deltas[source + 2] * inverseScale;
      p.array[k + 2] -= deltas[source + 1] * inverseScale;
    }
    scratch.setAttribute('position', p);
    scratch.computeVertexNormals();
    const changed = scratch.getAttribute('normal').array;
    n.array.set(normals);
    for (let k = 0; k < changed.length; k += 3) {
      const dx = changed[k] - neutral[k];
      const dy = changed[k + 1] - neutral[k + 1];
      const dz = changed[k + 2] - neutral[k + 2];
      if (dx === 0 && dy === 0 && dz === 0) continue;
      const x = normals[k] + dx, y = normals[k + 1] + dy, z = normals[k + 2] + dz;
      const length = Math.hypot(x, y, z) || 1;
      n.setXYZ(k / 3, x / length, y / length, z / length);
    }
    p.needsUpdate = true;
    n.needsUpdate = true;
    return output;
  }

  return {createBuffer, apply};
}

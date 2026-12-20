// Orthographic projection of a small world-space instrument. The two rows
// are the current camera's right and CSS-down axes in engine XYZ order.
export function projectAim(matrix, heading, elevation, windX, windY) {
  const project = (x, y, z = 0) => [
    matrix[0] * x + matrix[8] * y + matrix[4] * z,
    -matrix[1] * x - matrix[9] * y - matrix[5] * z
  ];
  const bearing = -heading * Math.PI / 180;
  const pitch = elevation * Math.PI / 180;
  const x = Math.cos(bearing), y = Math.sin(bearing);
  const axis = (distance, slope) =>
    project(distance * x * Math.cos(slope), distance * y * Math.cos(slope), distance * Math.sin(slope));
  const horizontal = axis(34, 0);
  const raised = axis(34, pitch);
  const arc = pitch ? Array.from({length: 7}, (_, i) => axis(23, pitch * i / 6)) : [];
  const strength = Math.hypot(windX, windY);
  let arrow = [];
  if (strength >= .5) {
    const wx = windX / strength, wy = windY / strength;
    arrow = [project(wx * 29, wy * 29),
      project(wx * 21 - wy * 3.6, wy * 21 + wx * 3.6),
      project(wx * 21 + wy * 3.6, wy * 21 - wx * 3.6)];
  }
  return {east: project(1, 0), south: project(0, 1), horizontal, raised, arc, arrow};
}

const coordinate = p => p.map(value => Math.round(value * 10) / 10).join(' ');
const path = points => points.length ? 'M' + points.map(coordinate).join('L') : '';
function set(node, name, value) {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

export function mountAimInstrument(host) {
  // The existing elevation button and charge meter stay in this group.
  host.insertAdjacentHTML('afterbegin', `<svg class="ui4-projection" viewBox="-37 -37 74 74" aria-hidden="true">
    <circle class="plane" r="34" vector-effect="non-scaling-stroke"/>
    <path class="azimuth"/><path class="launch"/><path class="angle-arc"/>
    <path class="wind-shaft"/><path class="wind-head"/><circle class="pivot" r="1.4"/>
  </svg><small role="img" class="ui4-wind-value" hidden></small>`);
  const [svg, label] = host.children;
  const [plane, azimuth, launch, arc, shaft, head] = svg.children;
  let prior, reading, strength, wx = 0, wy = 0;
  return scene => {
    const preview = scene.xyzPreview;
    const camera = scene.aimHudCamera();
    const visible = !!(preview && camera && Number.isFinite(preview.elevation));
    svg.toggleAttribute('hidden', !visible);
    if (!visible) {
      if (!label.hidden) label.hidden = true;
      reading = null;
      return;
    }
    if (reading !== preview) {
      reading = preview;
      ({x: wx, y: wy} = preview.wind ?? {x: 0, y: 0});
      strength = preview.wind ? Math.round(Math.hypot(wx, wy)) : null;
      const hideWind = strength === null;
      if (label.hidden !== hideWind) label.hidden = hideWind;
      if (strength !== null) {
        const value = String(strength);
        if (label.textContent !== value) label.textContent = value;
        set(label, 'aria-label', strength ? '바람 ' + value : '무풍');
      }
    }
    // Compare the six view coefficients and the actual input. Position and
    // lens zoom cannot change this projection. Pitch and roll can.
    const values = [camera[0], camera[8], camera[4], camera[1], camera[9], camera[5],
      preview.angle, preview.elevation, wx, wy];
    if (prior && values.every((value, i) => value === prior[i])) return;
    prior = values;
    const g = projectAim(camera, preview.angle, preview.elevation, wx, wy);
    set(plane, 'transform', `matrix(${[...g.east, ...g.south].map(value => Math.round(value * 10000) / 10000).join(" ")} 0 0)`);
    set(azimuth, 'd', path([[0, 0], g.horizontal]));
    set(launch, 'd', path([[0, 0], g.raised]));
    set(arc, 'd', path(g.arc));
    set(shaft, 'd', g.arrow.length ? path([[0, 0], g.arrow[0]]) : '');
    set(head, 'd', g.arrow.length ? path(g.arrow) + 'Z' : '');
  };
}

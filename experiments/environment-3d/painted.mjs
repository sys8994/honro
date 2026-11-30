// A controlled rearrangement of current HONRO terrain textures and painted props.
// Projection is shared with the real-time scene so feet and bridge ends stay comparable.
export function paintField(ctx, {project, sections, layout, width, height, pixelScale, images}) {
  ctx.clearRect(0, 0, width, height);
  const anchor = project([0, 0, 0]);
  const texture = (name, scale) => {
    const pattern = ctx.createPattern(images[name], 'repeat');
    pattern.setTransform(new DOMMatrix().translate(...anchor).scale(scale * pixelScale / 68));
    return pattern;
  };
  const polygon = (points, style) => {
    const [first, ...rest] = points.map(project);
    ctx.beginPath();
    ctx.moveTo(...first);
    for (const p of rest) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle = style;
    ctx.fill();
  };
  const sprite = (name, point, metres, ax, ay, sy = 1, flip = false) => {
    const image = images[name];
    const [x, y] = project(point);
    const w = metres * pixelScale;
    const h = w * image.height / image.width * sy;
    if (name === 'seolo') {
      const size = pixelScale * (1.72 * Math.cos(Math.PI / 6) / 160) * 256;
      ctx.drawImage(image, 256, 0, 256, 256, x - size / 2, y - size * 223 / 256, size, size);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(image, -w * ax, -h * ay, w, h);
    ctx.restore();
  };
  ctx.fillStyle = texture('grass', .5);
  ctx.fillRect(0, 0, width, height);
  const track = [[-5, -17], [-2.6, -8], [-.4, -4.25], [1.3, -3.05], [2.1, -1.5],
    [2.1, 1.5], [2.46, 3.4], [4.1, 7], [10, 24]];
  ctx.save();
  ctx.shadowColor = '#6b6045aa';
  ctx.shadowBlur = pixelScale * .16;
  polygon([
    ...track.map(([x, y]) => [x - .73, y, 0]),
    ...track.slice().reverse().map(([x, y]) => [x + .73, y, 0]),
  ], texture('dirt', .48));
  ctx.restore();
  polygon([
    ...sections.map(([x, lo]) => [x, lo, -.09]),
    ...sections.slice().reverse().map(([x, , hi]) => [x, hi, -.09]),
  ], texture('water', .47));

  const edge = [[-10, 4.2], [-8.3, 4.17], [-6, 3.96], [-4.2, 3.58],
    [-4.08, 1.43], [-4, 0], [-4.15, -1.71], [-4.43, -3.68], [-7.1, -4.25], [-10, -4.2]];
  polygon([
    ...edge.slice(0, 8).map(([x, y]) => [x, y, 1.5]),
    ...edge.slice(0, 8).reverse().map(([x, y]) => [x, y, 0]),
  ], texture('stone', .47));
  polygon(edge.map(([x, y]) => [x, y, 1.5]), texture('grass', .5));
  polygon([[-10, -1, 1.5], [-4, -1, 1.5], [-4, 1.02, 1.5], [-10, 1, 1.5]], texture('water', .47));
  sprite('fall', [-3.97, 0, -.06], 2.13, .5, .97, 1.7);

  const spriteParams = {
    bridge: [4.90, .5, .56, .97, true],
    shrine: [3.55, .5, .89, 1.04],
    pine: [4.80, .5, .94],
    rock: [2.48, .5, .84],
    seolo: [1.21, .5, .96],
  };
  const props = Object.entries(spriteParams).flatMap(([name, params]) =>
    layout.models[name].map(placement => ({name, params, ...placement})));
  props.sort((a, b) => project(a.at)[1] - project(b.at)[1]);
  for (const {name, at, scale = 1} of props) {
    if (name === 'bridge') continue;
    const [x, y] = project(at);
    const radius = pixelScale * scale * ({pine: .72, rock: .80, shrine: 1.05, seolo: .33}[name]);
    ctx.save();
    ctx.translate(x + radius * .33, y + radius * .15);
    ctx.scale(1, .45);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    shadow.addColorStop(0, '#11170d94');
    shadow.addColorStop(1, '#11170d00');
    ctx.fillStyle = shadow;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }
  for (const {name, at, scale = 1, params: [metres, ax, ay, sy, flip]} of props) {
    sprite(name, at, metres * scale, ax, ay, sy, flip);
  }
  ctx.fillStyle = '#25291a13';
  ctx.fillRect(0, 0, width, height);
}

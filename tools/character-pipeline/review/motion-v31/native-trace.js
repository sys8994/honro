() => {
  const app = HonroApp, {engine, scene} = app, actor = engine.active;
  const trace = window.seoloEvidence = {timeOrigin: performance.timeOrigin, actor: actor.id,
    frames: [], inputs: [], launches: [], contacts: [], flight: [], markers: []};
  const xyz = point => point && {x: point.x, y: point.y, z: point.z};
  const fromRender = point => point && {x: point.x, y: point.z, z: point.y};
  const stamp = () => ({t: performance.now(), shot: engine.b.shot, turnPhase: engine.b.phase});
  const summarizeContact = hit => hit && {kind: hit.kind, id: hit.id, point: xyz(hit.point), normal: xyz(hit.normal)};
  const launchState = state => state && {xyz: xyz(state.xyz), nock: xyz(state.nock), axis: xyz(state.axis),
    length: state.length, draw: state.draw, pitch: state.pitch, angle: state.angle,
    obstruction: summarizeContact(state.obstruction)};
  const trajectory = prediction => prediction?.points?.slice(0, 4).map(row => ({age: row.age, xyz: xyz(row.xyz)}));
  const shotState = candidate => candidate && {id: candidate.id, shot: candidate.shot,
    xyz: xyz(candidate), velocity: {x: candidate.vx, y: candidate.vy, z: candidate.vz},
    launchXYZ: xyz(candidate.launchXYZ), launchState: launchState(candidate.launchState)};
  const guide = () => ({state: launchState(scene.pred?.launchState), points: trajectory(scene.pred),
    power: scene.xyzPreview?.power, yaw: scene.xyzPreview?.angle, elevation: scene.xyzPreview?.elevation});

  for (const type of ['pointerdown', 'pointerup', 'keydown', 'keyup']) {
    document.addEventListener(type, event => {
      const fire = event.target.closest?.('#fire');
      if (fire || event.code === 'KeyZ' || event.code === 'Space') trace.inputs.push({...stamp(), type,
        target: event.code === 'Space' ? 'Space' : fire ? 'fire' : 'Z',
        charge: app.spatialCharge?.power, charging: app.charging, guide: guide()});
    }, true);
  }

  const emit = engine.emit;
  engine.emit = function (type, event, ...args) {
    if (type === 'topviewActorLaunch' && event.id === trace.actor) {
      trace.launches.push({...stamp(), launch: shotState(event.projectile), guide: guide(),
        lastDisplayed: trace.frames.at(-1),
        lastHeld: trace.frames.findLast(frame => frame.arrow && frame.shot < engine.b.shot),
        input: trace.inputs.at(-1)});
    }
    return emit.call(this, type, event, ...args);
  };

  const contact = engine.onWorldContact;
  engine.onWorldContact = function (projectile, hit, ...args) {
    if (projectile.owner === trace.actor) trace.contacts.push({...stamp(), id: projectile.id,
      unit: hit.unit?.id, hit: summarizeContact(hit.worldSurface), point: xyz(hit.xyz),
      life: projectile.xyz?.life, physical: xyz(projectile.xyz)});
    return contact?.call(this, projectile, hit, ...args);
  };

  const projectiles = scene.projectiles3d, renderShot = projectiles.shot;
  projectiles.shot = function (projectile, ...args) {
    if (projectile.owner !== trace.actor || !(projectile.xyz?.life <= .100001))
      return renderShot.call(this, projectile, ...args);
    const restores = [];
    for (const name of ['precision', 'heavy', 'arc', 'arrow']) {
      const batch = this.models[name];
      if (!batch) continue;
      const add = batch.add;
      batch.add = function (matrix, ...other) {
        const [x, y, z] = matrix.elements.slice(12, 15);
        trace.flight.push({...stamp(), id: projectile.id, life: projectile.xyz.life,
          tip: fromRender({x, y, z}), physical: xyz(projectile.xyz),
          tailHistory: xyz(projectiles.history?.rows.get(projectile.id)?.head)});
        return add.call(this, matrix, ...other);
      };
      restores.push(() => { batch.add = add; });
    }
    try { return renderShot.call(this, projectile, ...args); }
    finally { for (const restore of restores) restore(); }
  };

  function screenBox(entry, camera) {
    if (!entry.root?.visible || !camera || !entry.pickBounds) return {visible: false};
    const {min, max} = entry.pickBounds;
    const ndc = min.clone();
    let xMin = Infinity, yMin = Infinity, xMax = -Infinity, yMax = -Infinity;
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
      ndc.set(x, y, z).project(camera);
      if (ndc.z < -1 || ndc.z > 1) continue;
      xMin = Math.min(xMin, ndc.x); yMin = Math.min(yMin, ndc.y);
      xMax = Math.max(xMax, ndc.x); yMax = Math.max(yMax, ndc.y);
    }
    if (!Number.isFinite(xMin)) return {visible: false};
    const topPx = (1-yMax)*scene.canvas.clientHeight/2;
    const bottomPx = (1-yMin)*scene.canvas.clientHeight/2;
    const canvasY = scene.canvas.getBoundingClientRect().top;
    const footerY = app.ui1?.footer?.getBoundingClientRect().top ?? innerHeight;
    const visibleHeight = Math.min(scene.canvas.clientHeight, footerY-canvasY);
    const visible = xMin < 1 && xMax > -1 && bottomPx > 0 && topPx < visibleHeight;
    return {visible, full: xMin >= -1 && xMax <= 1 && topPx >= 56 && bottomPx <= visibleHeight,
      heightPx: (yMax - yMin) * scene.canvas.clientHeight / 2,
      topPx, bottomPx, visibleHeight,
      centerPx: [(xMin + xMax + 2) * scene.canvas.clientWidth / 4,
        (2 - yMin - yMax) * scene.canvas.clientHeight / 4]};
  }

  const actors = scene.actors3d, update = actors.update;
  actors.update = function (e, dt, charging, time, renderer, camera, ...args) {
    const result = update.call(this, e, dt, charging, time, renderer, camera, ...args);
    const entry = this.entries.get(trace.actor);
    if (!entry?.sample || !entry.archeryRig) return result;
    const rig = entry.archeryRig;
    const world = node => node?.getWorldPosition(node.position.clone());
    const tip = world(rig.arrowTip), nock = world(rig.arrowNock), grip = world(rig.grip),
      hand = world(rig.leftContact), draw = world(rig.rightContact), right = world(rig.nock);
    const arrowAxis = tip && nock && tip.clone().sub(nock).normalize();
    const expected = scene.pred?.launchState;
    const renderedFrame = entry.root.visible && entry.sample;
    trace.frames.push({...stamp(), time, dt, clip: renderedFrame?.clip, phase: renderedFrame?.phase,
      yaw: actor.angle, elevation: scene.aim3dHud()?.elevation, power: app.spatialCharge?.power,
      arrow: !!(renderedFrame && rig.arrowMesh?.visible), tip: fromRender(tip), nock: fromRender(nock),
      axis: fromRender(arrowAxis), obstructed: !!entry.seoloAnchor?.obstructed,
      gripError: grip && hand && grip.distanceTo(hand),
      nockError: draw && right && draw.distanceTo(right), launchState: launchState(expected),
      camera: {owner: scene.cameraState?.()?.owner ?? scene.fieldCameraOwner, manual: scene.manual,
        heldGesture: globalThis.HonroAttackCamera?.status(scene)?.gesture,
        aimView: scene.aim3dHud()?.view, actor: screenBox(entry, camera)},
      activeProjectiles: e.b.projectiles.filter(projectile => projectile.owner === trace.actor).length});
    return result;
  };
}

// Local evidence stage. Actor loading, pose transitions, contact and archery use each version's runtime.
async function packetAt(base) {
  const response = await fetch(new URL('data/cte-act1-01-world3d.json.gz', base));
  if (!response.ok) throw Error('Stage 01 packet: ' + response.status);
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

export async function stage(version) {
  const base = new URL('/' + version + '/topview/', location.origin);
  const load = name => import(new URL('src/' + name + '.mjs', base));
  const [
    {THREE, GLTFLoader}, {loadWorldActors}, {afternoon}, {objectArt},
    {applySeoloFootContact}, {poseSeoloAim, seoloAimDirection, seoloLaunchAnchor},
    {guideSeoloRecovery, setCutscenePose}, {createSeoloRestBow}, {fieldZoom},
    {buildWorldCollision}, {sampleDeparture}, {seoloAimWeight,seoloLaunchPose}, packet,
  ] = await Promise.all([
    import(new URL('characters/world-api.mjs', base)), load('world3d-actors'), load('world3d-look'), load('world3d-object-art'),
    load('seolo-foot-contact'), load('seolo-archery'), load('cutscene-poses'), load('seolo-rest-bow'),
    load('perspective'), load('world3d-collision'), load('rest-layout'), load('seolo-launch'), packetAt(base),
  ]);
  const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const world = new THREE.Scene();
  world.background = new THREE.Color('#64706c');
  const assembly = new THREE.Group();
  world.add(assembly);
  const actorLibrary = await loadWorldActors(base, objectArt(''), ['seolo']);
  const actors = actorLibrary.create(assembly);
  const manifest = actors.manifest.seolo;
  const locomotion = actors.locomotion('seolo');
  const stride = actors.strideMeters('seolo');
  const camera = new THREE.PerspectiveCamera(38, 1, .08, 200);
  const sun = new THREE.DirectionalLight(), fill = new THREE.HemisphereLight();
  world.add(sun, fill);
  Object.assign(sun.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:35});
  sun.castShadow = true;
  sun.shadow.mapSize.set(512,512);
  sun.shadow.normalBias=.016;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({
    color: 0x556757, roughness: 1,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.012;
  floor.receiveShadow = true;
  world.add(floor);
  const grid = new THREE.GridHelper(180, 360, 0x66806d, 0x56705e);
  grid.position.y = -.010;
  world.add(grid);
  const clay = new THREE.MeshStandardMaterial({color: 0xaaa5a0, roughness: .86, side: THREE.DoubleSide});

  const collision = buildWorldCollision(packet, 0, {prepareSweeps: false});
  const {seat, innkeeper, route: routeWorld} = packet.campaign.rest;
  const land = surface => surface.landable && surface.kind === 'ground';
  const seatFloor = collision.support(...seat, Infinity, land);
  if (!seatFloor) throw Error('Missing Stage 01 ground support at the daybed');
  const tavernFloor = (x, y) => {
    const surface = collision.support(x + seat[0], y + seat[1], Infinity, land);
    return surface && {...surface, z: surface.z - seatFloor.z};
  };
  const route = routeWorld.map(([x, y]) => {
    const dx = x - seat[0], dy = y - seat[1];
    return {x: dx, y: dy, z: tavernFloor(dx, dy)?.z ?? 0};
  });
  const placed = packet.placements.find(row => row.id === 'rest-01-platform' && row.asset === 'tavern-daybed');
  if (!placed) throw Error('Missing Stage 01 daybed asset placement');
  const daybed = {...placed, x: placed.x - seat[0], y: placed.y - seat[1], z: placed.z - seatFloor.z};
  const bed = (await new GLTFLoader().loadAsync(new URL('assets/world3d/act1/tavern-daybed.glb', base).href)).scene;
  bed.position.set(daybed.x, daybed.z, daybed.y);
  bed.rotation.y = daybed.rotation;
  bed.scale.setScalar(daybed.visual.act1Model.scale);
  world.add(bed);
  const seatYaw = Math.atan2(innkeeper[0] - seat[0], innkeeper[1] - seat[1]);
  const levelSupport = (x, y, ceiling = Infinity) => ceiling < 0 ? null :
    {x, y, z: 0, id: 'review-stage', kind: 'ground', landable: true, normal: {x: 0, y: 0, z: 1}};
  const radians = THREE.MathUtils.degToRad;
  const smooth = THREE.MathUtils.smoothstep;
  const clamp = THREE.MathUtils.clamp;
  const phase = (clip, time) => clamp(time / manifest.clips[clip], 0, .999999);
  const idle = time => ({clip: 'Idle', phase: (time / manifest.clips.Idle) % 1, footContact: true});
  const arc = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

  let entry, locomotionState, restBow, previous;
  function reset() {
    if (entry) {
      restBow?.restore();
      actors.remove('review', entry);
    }
    entry = actors.createEntry({id: 'review'}, 'seolo');
    entry.rig.traverse(node=>{if(node.isMesh)node.castShadow=true;});
    restBow = undefined;
    locomotionState = {};
    previous = 0;
  }

  function motion(spec, time) {
    if (spec.sequence === 'walk' || spec.sequence === 'tactical' || spec.sequence === 'mobile') {
      const speed = 1.5;
      const distance = clamp(time - .25, 0, 2.45) * speed;
      const travel = distance - clamp(previous - .25, 0, 2.45) * speed;
      entry.root.position.z = distance;
      const desired = time >= 3.22 ? -.87 : 0;
      return actors.seoloPose({}, locomotionState, locomotion, manifest.clips, travel > 0 ? 'walk' : 'idle',
        null, time, travel, {atWorld: {z: 0}, verticalVelocity: 0}, desired);
    }
    if (spec.sequence === 'landing') {
      // Review input with a short jump followed by a drop, at metre/second game scale.
      const t = time - .45;
      const velocity = 3.0 - 9.81 * t;
      const height = Math.max(0, 3.0 * t - 4.905 * t * t);
      const jump = t >= 0 && height > 0;
      const drop = time - 1.88;
      const falling = drop >= 0 && drop < Math.sqrt(4 / 9.81);
      const ground = drop >= 0 ? -2 : 0;
      const altitude = drop >= 0 ? ground + (falling ? 2 - 4.905 * drop * drop : 0) : height;
      floor.position.y = ground - .012;
      grid.position.y = ground - .010;
      entry.root.position.y = altitude;
      return actors.seoloPose({airborne: jump || falling, jumping: jump, landing: !jump && !falling ? 1 : 0},
        locomotionState, locomotion, manifest.clips, 'idle', null, time, 0,
        {atWorld: {z: altitude}, verticalVelocity: jump ? velocity : falling ? -9.81 * drop : 0}, 0);
    }
    if (spec.sequence === 'reaction') {
      if (time >= 1.28) return {clip: 'Death', phase: phase('Death', time - 1.28)};
      if (time >= .38 && time < .38 + manifest.clips.Hurt) return {clip: 'Hurt', phase: phase('Hurt', time - .38)};
      return idle(time);
    }
    const clip = spec.clip ?? 'Idle';
    if (!Object.hasOwn(manifest.clips, clip)) return null;
    return {clip, phase: spec.phase ?? .13, footContact: true};
  }

  function aimFor(subject, pitch, phase, axisYaw) {
    const engine = {aimElevation: () => ({angle: pitch})};
    const actor = {angle: THREE.MathUtils.radToDeg(axisYaw - Math.PI / 2)};
    const axis = seoloAimDirection(engine, actor, {cls:'archer'});
    const draw = clamp((phase-.61)/.39,0,1);
    const {side,up,forward,length}=seoloLaunchPose({pitch,draw,form:pitch>=40?'arc':'precision'});
    const nock=entry.root.localToWorld(new THREE.Vector3(side,up,forward));
    const xyz=nock.clone().addScaledVector(axis,length);
    const enginePoint=v=>({x:v.x,y:v.z,z:v.y});
    const launch=seoloLaunchAnchor({xyz:enginePoint(xyz),nock:enginePoint(nock),axis:enginePoint(axis),length,draw});
    const release = subject.clip === 'Release' ? subject.phase : subject.clip === 'Recover' ? 1 : null;
    const cancel = subject.clip === 'Cancel' ? subject.phase : null;
    const weight = cancel!==null ? 1-smooth(cancel,.04,.53)
      :release===null?seoloAimWeight(phase)
      :subject.clip==='Recover'?.55*(1-smooth(subject.phase,0,.87)):1-.45*smooth(release,.18,1);
    const carry=subject.clip==='Draw'&&phase>0&&phase<.53;
    const showArrow=release===null&&(cancel===null?phase>=.14:cancel<.945);
    return {axis,weight,pull:smooth(phase,.60,1),release,cancel,carry,showArrow,launch,lock:showArrow&&cancel===null&&phase>=.61};
  }

  function archery(spec, time) {
    if (spec.sequence !== 'archery') {
      const subject = {clip: spec.clip, phase: spec.phase, footContact: true};
      return {subject, aim: aimFor(subject, spec.pitch, 1, spec.actorYaw ?? 0)};
    }
    const shot = Math.min(3, Math.floor(time / 2.44));
    const pitch = [-20, 25, 80, 80][shot], local = time - shot * 2.44;
    let subject, pull = 1;
    if (local < .30) return {subject: idle(time)};
    if (local < 1.19) {
      const elapsed = local - .30;
      pull = elapsed < .40 ? .61 * elapsed / .40 : .61 + .39 * (elapsed - .40) / .49;
      subject = {clip: 'Draw', phase: pull};
    } else if (local < 1.54) {
      subject = {clip: 'Hold', phase: ((local - 1.19) / manifest.clips.Hold) % 1, footContact: true};
    } else {
      const clip = shot === 3 ? 'Cancel' : 'Release';
      const elapsed = local - 1.54;
      const duration = manifest.clips[clip];
      if (elapsed < duration) {
        subject = {clip, phase: clamp(elapsed / duration, 0, .999999), footContact: clip === 'Release'};
        if (clip === 'Cancel') pull = 1 - subject.phase;
      } else if (shot !== 3 && elapsed < manifest.clips.Release + manifest.clips.Recover) {
        subject = {clip: 'Recover', phase: phase('Recover', elapsed - manifest.clips.Release)};
        pull = 0;
      } else return {subject: idle(time)};
    }
    return {subject, aim: aimFor(subject, pitch, pull, 0)};
  }

  function rehearseRest(time) {
    const restTime = 1.65, departure = time - restTime, preparation = 2.75;
    const rising = departure >= 0;
    const rise = rising ? smooth(departure, .20, 1.10) : 0;
    const step = rising ? smooth(departure, 1.28, preparation) : 0;
    const distance = Math.max(0, departure - preparation) * 1.5;
    const origin = route[0], point = sampleDeparture(route, distance, tavernFloor);
    if (departure < preparation) {
      point.x = origin.x * step;
      point.y = origin.y * step;
      point.z = tavernFloor(point.x, point.y)?.z ?? 0;
    }
    entry.root.position.set(point.x, point.z, point.y);
    const turn = rising ? smooth(departure, 1.08, 1.83) : 0;
    const onward = rising ? smooth(departure, 1.55, preparation) : 0;
    const toRoute = Math.atan2(origin.x, origin.y);
    const heading = toRoute + arc(toRoute, point.heading) * onward;
    entry.root.rotation.y = seatYaw + arc(seatYaw, heading) * turn;
    const cover = distance + Math.hypot(origin.x, origin.y) * step;
    const subject = {clip: cover > 0 ? 'Walk' : 'Idle', active: true, phase: cover > 0 ? (cover / stride) % 1 : .13,
      footContact: cover > 0};
    restBow?.restore();
    actors.setPose(entry, subject, time);
    restBow ??= createSeoloRestBow(entry, tavernFloor, daybed);
    if (!restBow) throw Error('Seolo production rest bow rig did not resolve');
    restBow.sample();
    if (departure <= preparation) {
      const gesture = rising ? Math.sin(Math.PI * clamp((departure - .32) / 1.3, 0, 1)) : 0;
      setCutscenePose(entry, rising ? (departure < 1 ? 'reach' : 'bowHead') : 'resolve',
        rising ? gesture * .70 : .32, 1 - rise, true);
    }
    if (subject.footContact) applySeoloFootContact(entry, subject, locomotion, time, tavernFloor);
    if (rising) restBow.place(departure, preparation, restTime);
    else restBow.place(time);
    return subject;
  }

  function capture(spec) {
    const {width, height, distance = 3.55, yaw = 40, viewPitch = 14, centerHeight = .84,
      lens, time = 0, rest = false, matte = false} = spec;
    if (!entry || spec.reset) reset();
    bed.visible = rest;
    floor.position.y = -.012;
    grid.position.y = -.010;
    const look = afternoon;
    renderer.toneMappingExposure = look.exposure;
    sun.position.fromArray(look.direction);
    sun.color.set(look.sun);
    sun.intensity = look.strength;
    fill.color.set(look.sky);
    fill.groundColor.set(look.ground);
    fill.intensity = look.fill;
    floor.visible = grid.visible = !matte;

    let subject, aimContacts;
    if (rest) subject = rehearseRest(time);
    else {
      entry.root.position.y = 0;
      entry.root.rotation.y = spec.actorYaw ?? 0;
      let aim;
      if (spec.pitch !== undefined || spec.sequence === 'archery') ({subject, aim} = archery(spec, time));
      else subject = motion(spec, time);
      if (!subject) return {name: spec.clip, missing: true};
      if (Number.isFinite(subject.visualYaw)) entry.root.rotation.y = subject.visualYaw;
      actors.setPose(entry, {...subject, active: true}, time, !!aim?.weight);
      const ground = floor.position.y + .012;
      const support = (x, y, ceiling) => {
        const row = levelSupport(x, y, ceiling - ground);
        return row && {...row, z: ground};
      };
      if (!spec.raw) applySeoloFootContact(entry, subject, locomotion, time, support);
      if (spec.raw && ['Draw','Hold'].includes(subject.clip) && aim?.showArrow) {
        const arrow = entry.rig.getObjectByName('Arrow');
        arrow.scale.setScalar(1);
        entry.rig.getObjectByName('SeoloArrow').visible = true;
      }
      if (aim && !spec.raw) {
        const result = poseSeoloAim(entry, aim);
        if (result?.tip && aim.launch) {
          const world = name => {
            const object = entry.rig.getObjectByName(name);
            return object.getWorldPosition(new THREE.Vector3()).toArray();
          };
          aimContacts = {
            leftShoulder:world('upperarm_l'),leftElbow:world('lowerarm_l'), leftHand:world('hand_l'),
            rightShoulder:world('upperarm_r'),rightElbow:world('lowerarm_r'), rightHand:world('hand_r'),
            head:world('head'), pelvis:world('pelvis'), nock:result.nock.toArray(),tip:result.tip.toArray(),
            shelf:result.shelf.toArray(), base:aim.launch.tip.toArray(),
            shaftShelfErrorM:result.shelf.clone().sub(result.tail).cross(aim.axis).length(),
            arrowVisible: true,
            axisErrorDegrees: THREE.MathUtils.radToDeg(result.tip.clone().sub(result.tail).angleTo(aim.axis)),
            launchErrorM: result.tip.distanceTo(aim.launch.tip),
            grippingHandErrorM: result.leftGrip.distanceTo(result.bowGrip),
            drawingHandErrorM: result.rightGrip.distanceTo(result.nock),
          };
        }
      }
    }
    for (const {part, material} of entry.meshes) part.material = matte ? clay : material;
    previous = time;
    const zoom = lens && fieldZoom(width, height)[lens];
    const arm = zoom ? height / (2 * Math.tan(radians(camera.fov) / 2) * zoom * 40) : distance;
    const turn = radians(yaw), pitch = radians(viewPitch);
    const root = entry.root.position, follow = rest ? .55 : 1;
    const baseY = spec.sequence === 'landing' ? root.y * .66 + (floor.position.y + .012) * .34 : 0;
    const target = new THREE.Vector3(root.x * follow, centerHeight + baseY, root.z * follow);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.position.set(Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch))
      .multiplyScalar(arm).add(target);
    camera.lookAt(target);
    if (renderer.domElement.width !== width || renderer.domElement.height !== height) renderer.setSize(width, height, false);
    renderer.render(world, camera);
    const {calls, triangles} = renderer.info.render;
    return {canvas: renderer.domElement, name: subject.clip, phase: subject.phase, calls, triangles, aimContacts};
  }

  return {capture, clips: manifest.clips, stride};
}

export async function loadComparison() {
  const stages = await Promise.all(['p1', 'final'].map(stage));
  const canvas = document.createElement('canvas'), output = canvas.getContext('2d');
  return {
    clips: stages.map(row => row.clips),
    strides: stages.map(row => row.stride),
    capture(spec) {
      const {width, height} = spec;
      canvas.width = width * stages.length;
      canvas.height = height;
      const rows = stages.map((row, i) => {
        const {canvas: rendered, ...details} = row.capture(spec);
        if (rendered) output.drawImage(rendered, width * i, 0);
        else {
          output.fillStyle = '#313735';
          output.fillRect(width * i, 0, width, height);
          output.fillStyle = 'white';
          output.font = '16px sans-serif';
          output.fillText('Clip unavailable', width * i + 16, 65);
        }
        return details;
      });
      return {image: canvas.toDataURL().split(',')[1], rows};
    },
  };
}

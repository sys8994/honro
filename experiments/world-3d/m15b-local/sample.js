// Invoked by Playwright in the isolated review page. The production renderer is unchanged.
(() => {
  const app = HonroApp, engine = app.engine, scene = app.scene;
  const hero = engine.unit('p-archer'), worldCanvas = document.querySelector('.tv-world3d');
  const gl = worldCanvas.getContext('webgl2');
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');

  function snapshot() {
    const actor = scene.actors3d.entries.get(hero.id);
    return {
      x: hero.x, y: hero.y, cx: scene.cx, cy: scene.cy, zoom: scene.zoomLevel,
      angle: hero.angle, charge: app.charging, shot: engine.b.shot ?? 0,
      hp: engine.unit('watch-1-pass-1-1')?.hp ?? null, clip: actor?.sample?.clip,
    };
  }

  function start(gpuEnabled = true) {
    const frames = [], raf = [], gpu = [], queries = [], inputs = [];
    const nativeRender = scene.render;
    let frameId, requestedInput, disjoint = 0, droppedQueries = 0;
    const timestamp = () => performance.now();
    function nextFrame(t) {
      raf.push(t);
      frameId = requestAnimationFrame(nextFrame);
    }
    const recordInput = event => {
      if (!event.isTrusted || event.type !== requestedInput?.type) return;
      inputs.push({ ...requestedInput, t: timestamp(), state: snapshot() });
      requestedInput = null;
    };
    // The production key handler stops propagation on window. The early
    // Playwright listener records the event before it reaches that handler.
    window.m15RecordKey = recordInput;
    const events = ['pointerdown', 'pointerup', 'wheel'];
    for (const type of events) document.addEventListener(type, recordInput, true);
    function queryResults() {
      if (!queries.length) return;
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
        disjoint++;
        for (const entry of queries.splice(0)) gl.deleteQuery(entry.query);
        return;
      }
      while (queries.length && gl.getQueryParameter(queries[0].query, gl.QUERY_RESULT_AVAILABLE)) {
        const { query, frame } = queries.shift();
        gpu.push([frame, gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6]);
        gl.deleteQuery(query);
      }
    }
    scene.render = function (...args) {
      queryResults();
      const timeQuery = gpuEnabled && timer && frames.length % 4 === 0;
      let query;
      if (timeQuery && queries.length < 8) {
        query = gl.createQuery();
        gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      } else if (timeQuery) droppedQueries++;
      const start = timestamp();
      let end;
      try {
        nativeRender.apply(this, args);
        end = timestamp();
      } finally {
        if (query) {
          gl.endQuery(timer.TIME_ELAPSED_EXT);
          queries.push({ query, frame: frames.length });
        }
      }
      const s = scene.worldStats;
      frames.push({
        t: end, sceneCpuMs: end - start, updateSubmitMs: s.submitMs, workMs: s.frameWorkMs,
        calls: s.calls, triangles: s.triangles, actors: s.actors, render: [s.width, s.height],
        textures: s.textures, ...snapshot(),
      });
    };
    frameId = requestAnimationFrame(nextFrame);
    return {
      arm(label, type) { requestedInput = { label, type }; },
      stop() {
        cancelAnimationFrame(frameId);
        scene.render = nativeRender;
        delete window.m15RecordKey;
        for (const type of events) document.removeEventListener(type, recordInput, true);
        queryResults();
        const unfinishedQueries = queries.length;
        for (const { query } of queries) gl.deleteQuery(query);
        const visibleClips = {};
        for (const id of scene.actors3d.visible.keys()) {
          const clip = scene.actors3d.entries.get(id)?.sample?.clip ?? 'pending';
          visibleClips[clip] = (visibleClips[clip] ?? 0) + 1;
        }
        return {
          frames, raf, gpu, disjoint, droppedQueries, unfinishedQueries, inputs,
          visibleClips,
          timerAvailable: !!timer, device: scene.worldStats.device,
          canvasCss: [worldCanvas.clientWidth, worldCanvas.clientHeight],
          overlay: [scene.canvas.width, scene.canvas.height],
        };
      },
    };
  }

  // Same roster principle as verify_play.py. Place render probes on legal ground
  // in the real camera view. They have no scripted shots or position updates.
  function roster(count, activeCount) {
    const b = engine.b, space = HonroTopview.space;
    const template = engine.unit('watch-1-pass-1-1') ?? b.units.find(unit => unit.side === 1);
    if (!template) throw Error('A native enemy template is required');
    const view = scene.canvas.getBoundingClientRect();
    const roster = [];
    const used = [];
    const companions = [['damheo', 'mage', 'M01'], ['hwigyeom', 'knight', 'S00'], ['sodan', 'occultist', 'O01']];
    for (let row = 0; row < 13 && roster.length < count; row++) {
      for (let col = 0; col < 18 && roster.length < count; col++) {
        const x = view.width * (.09 + .82 * col / 17);
        const y = view.height * (.14 + .70 * row / 12);
        const point = scene.world(x, y);
        if (!space.legal(point, Math.max(hero.r, template.r)) ||
            used.some(p => Math.hypot(p.x - point.x, p.y - point.y) < 32)) continue;
        const reprojected = scene.screenPoint(point.x, point.y);
        if (Math.abs(reprojected.x - x) > 12 || Math.abs(reprojected.y - y) > 12) continue;
        const index = roster.length;
        let unit;
        if (index === 0) unit = hero;
        else if (index <= companions.length) {
          const [partyKind, cls, skill] = companions[index - 1];
          unit = { ...structuredClone(hero), id: 'm15-probe-' + index, partyKind, cls, loadout: [skill] };
        } else {
          unit = { ...structuredClone(template), id: 'm15-probe-' + index, partyKind: 'hound', awake: false };
          delete unit.honroMonsterState;
          delete unit.honroMonsterWindup;
          delete unit.enemyEffectCast;
        }
        Object.assign(unit, {
          x: point.x, y: point.y + unit.h / 2, vx: 0, vy: 0, hurt: 0, moving: 0, tvPath: [],
          tvHeading: { x: index % 2 ? -1 : 1, y: 0 }, tvStride: 0,
        });
        used.push(point);
        roster.push(unit);
      }
    }
    if (roster.length !== count) throw Error('Only ' + roster.length + ' legal visible slots found');
    b.units = roster;
    const movers = roster.slice(0, activeCount);
    const update = scene.actors3d.update;
    const started = performance.now();
    scene.actors3d.update = function (...args) {
      for (const [index, unit] of movers.entries()) {
        unit.moving = 0.1;
        unit.tvStride = index * 13 + (performance.now() - started) * 0.065;
      }
        try {
          return update.apply(this, args);
        } finally {
          for (const unit of movers) unit.moving = 0;
        }
    };
    return roster.map(unit => ({ id: unit.id, kind: unit.partyKind ?? 'seolo', x: unit.x, y: unit.y }));
  }

  window.m15Bench = { start, roster };
})();

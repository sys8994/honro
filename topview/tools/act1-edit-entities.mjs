import {CTE_ACTORS} from '../src/cte/editor-actors.mjs';
import {buildCtePacket, resolveCtePlacement} from '../src/cte/map.mjs';
import {worldCoordinates} from '../src/world3d-coordinates.mjs';

const playerAssets = {
  'p-archer':'seolo', 'p-mage':'damheo', 'p-knight':'hwigyeom', 'p-occultist':'sodan'
};
const namedActors = {
  'npc-woodcutter':'woodcutter', 'ally-bokman':'woodcutter', 'ally-baeksan':'baeksan',
  'npc-yeonsil':'yeonsil', 'npc-damheo':'damheo', 'npc-hwigyeom':'hwigyeom',
  'npc-chunrye':'village_healer', 'resident-1':'woodcutter', 'resident-2':'village_woman',
  'resident-3':'woodcutter', 'ally-ropeguard':'hwigyeom', 'npc-sodan':'sodan',
  ledger:'binding'
};

function offsets(step, radius) {
  const points = [[0,0]];
  for (let distance = step; distance <= radius + 1e-6; distance += step) {
    const samples = Math.max(8, Math.ceil(distance / step * 8));
    for (let i = 0; i < samples; i++) {
      const angle = 2 * Math.PI * i / samples;
      points.push([distance * Math.cos(angle), distance * Math.sin(angle)]);
    }
  }
  return points;
}

const actorOffsets = offsets(.25, 2);
const doodadOffsets = offsets(.24, 1.2);
const round = n => +n.toFixed(6);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function locationFor(id, name, note, at, bounds, cellMeters) {
  const size = Math.min(.7, cellMeters);
  const [left, top, right, bottom] = bounds;
  const x = clamp(at.x - size / 2, left, right - size);
  const y = clamp(at.y - size / 2, top, bottom - size);
  return {id, name, note, rect:{x,y,width:size,height:size}};
}

// Use the ordinary CTE footprint checks so the result remains editable and can
// launch a sandbox battle directly. Legacy campaign-only placements stay in
// the source reference with their projected world positions.
export function addAct1Entities(target, source, packet, collision, catalog) {
  const coords = worldCoordinates(source, packet, collision);
  const worldPoint = ({x,y}) => coords.toWorld(x * source.cell, y * source.cell);
  const built = buildCtePacket(target, catalog, {draft:true});
  const terrainCollision = built.editorCollision;
  const movement = built.editorMovement;
  const placements = [...built.placements];
  const context = {collision:terrainCollision, movement, doodads:catalog, placements};
  const surfaceIds = [target.terrain.surfaceId, ...built.cte.links.map(link => link.id)];
  const stage = source.meta.stage;
  const anchorReferences = {};
  const actorReferences = {};
  const doodadReferences = [];
  const reinforcementReferences = {};
  const addLocation = (id, name, note, at) => target.locations.push(
    locationFor(id, name, note, at, built.bounds, target.grid.cellMeters)
  );

  function place(base, at, candidates) {
    let reason = '지지면 없음';
    for (const [dx,dy] of candidates) {
      const x = round(at.x + dx), y = round(at.y + dy);
      const supports = surfaceIds.map(id => movement.surfaceAt(x,y,Infinity,id)).filter(Boolean)
        .sort((a,b) => Math.abs(a.z-at.z) - Math.abs(b.z-at.z));
      for (const support of supports) {
        const row = {...base, x,y, surfaceId:support.surfaceId};
        if (row.airborne) row.z = round(Math.max(at.z, support.z) + 2);
        try {
          placements.push(resolveCtePlacement(row, context));
          target.entities.push(row);
          return row;
        } catch (error) {
          if (dx === 0 && dy === 0) reason = error.message;
        }
      }
    }
    return reason;
  }

  for (const [id, point] of Object.entries(source.anchors)) {
    const at = worldPoint(point);
    anchorReferences[id] = {...point, world:at};
    const name = id === 'start' ? '시작 지점' : id === 'exit' ? '출구' : id;
    addLocation(`act1-location-${id}`, name, `1막 ${stage}장의 원본 지점입니다. 원본 ID는 ${id}입니다.`, at);
  }

  const actorIds = new Set([...Object.keys(source.placements), ...Object.keys(source.actorSites)]);
  for (const id of actorIds) {
    const anchor = source.placements[id];
    const point = source.actorSites[id] ?? source.anchors[anchor];
    if (!point) continue;
    const at = worldPoint(point);
    const asset = playerAssets[id] ?? namedActors[id] ??
      (stage === 4 && id === 'objective' ? 'refuge_gate' : point.kind);
    const actor = Object.hasOwn(CTE_ACTORS,asset) ? CTE_ACTORS[asset] : undefined;
    const team = Object.hasOwn(playerAssets,id) ? 'player' :
      Object.hasOwn(namedActors,id) && !actor?.building ? 'neutral' : actor?.team;
    const reference = actorReferences[id] = {...point, world:at, ...(anchor?{anchor}:null)};
    const result = actor ? place({
      id, kind:'unit', asset, team, radius:actor.radius,
      rotation:team === 'enemy' ? -Math.PI / 2 : Math.PI / 2,
      ...(actor.airborne?{airborne:true}:null)
    }, at, actorOffsets) : '캠페인 전용 유닛 또는 지점';
    if (typeof result === 'string') {
      reference.reason = result;
      addLocation(`act1-actor-site-${id}`, id,
        `원본 배치 지점입니다. 원본 ID는 ${id}입니다. ${actor?'배치할 수 있는 지형을 찾지 못했습니다.':'캠페인 전용 배치입니다.'}`, at);
    } else reference.entityId = result.id;
  }

  for (const [id, point] of Object.entries(source.spawnSites)) {
    const at = worldPoint(point);
    reinforcementReferences[id] = {...point, world:at};
    addLocation(`act1-spawn-site-${id}`, id,
      `캠페인 증원 위치입니다. 원본 ID는 ${id}입니다. 원본 배치 유형은 ${point.kind}입니다.`, at);
  }

  if (!target.entities.some(row => row.kind === 'unit' && row.team === 'player')) {
    const at = worldPoint(source.anchors[source.placements['p-archer']] ?? source.anchors.start);
    const {origin:[ox,oy],width,height,cellMeters} = target.grid;
    const centers = Array.from({length:width*height}, (_, index) => {
      const x = ox + (index % width + .5) * cellMeters;
      const y = oy + (Math.floor(index / width) + .5) * cellMeters;
      return [x-at.x,y-at.y];
    }).sort((a,b) => Math.hypot(...a) - Math.hypot(...b));
    const row = place({id:'p-archer', kind:'unit', asset:'seolo', team:'player',
      radius:CTE_ACTORS.seolo.radius, rotation:Math.PI/2}, at, centers);
    if (typeof row === 'string') throw Error(`1막 ${stage}장에 플레이테스트 시작점을 배치할 수 없습니다.`);
    const reference = actorReferences['p-archer'];
    delete reference.reason;
    reference.entityId = row.id;
  }

  for (const prop of source.objects) {
    const at = worldPoint(prop);
    const reference = {...prop, world:at};
    const asset = prop.asset === 'guardtree' && prop.id.startsWith('ancient-guardtree-')
      ? 'ancient-guardtree' : prop.asset;
    const definition = Object.hasOwn(catalog,asset) ? catalog[asset] : undefined;
    if (prop.deck || definition?.type === 'bridge') {
      reference.reason = '원본 덱과 교량은 지형 참조에 포함됩니다.';
    } else if (definition) {
      const scale = round(clamp(prop.width / definition.width, .55, 1.6));
      const result = place({id:prop.id, kind:'doodad', asset, scale}, at, doodadOffsets);
      if (typeof result === 'string') reference.reason = result;
      else reference.entityId = result.id;
    } else reference.reason = '공통 배치 카탈로그에 등록되지 않은 에셋입니다.';
    doodadReferences.push(reference);
  }

  target.legacyReference = {
    ...target.legacyReference, anchors:anchorReferences, actors:actorReferences,
    doodads:doodadReferences, reinforcements:reinforcementReferences,
    convoy:source.convoy.map(point => ({...point, world:coords.toWorld(point.x,point.y)})),
    summary:{
      actors:Object.values(actorReferences).filter(ref => ref.entityId).length,
      actorSites:Object.keys(actorReferences).length,
      doodads:doodadReferences.filter(ref => ref.entityId).length,
      sourceDoodads:doodadReferences.length,
      reinforcementSites:Object.keys(reinforcementReferences).length
    }
  };
  return target;
}

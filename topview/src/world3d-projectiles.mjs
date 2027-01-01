import {applyShadowPolicy} from './world3d-shadow.mjs';
import {groundStakeMark,stakeColors} from './world3d-stake-marks.mjs';
import {blastVisual,vfxProfile,passiveGrowth,passiveVfxProfile} from './world3d-vfx-profile.mjs';
import {blowWeight} from './hit-feel.mjs';
import {TargetReactions} from './world3d-hit-vfx.mjs';
import {supportVisual} from './world3d-vfx-support.mjs';
import {LodgedProjectiles} from './world3d-vfx-lodged.mjs';
import {WorldInk,worldShapeLife} from './world3d-vfx-ink.mjs';
import {arrowShaftLength,displayScale,stakePivot} from './world3d-vfx-scale.mjs';
import {uploadPrefix} from './world3d-instance-upload.mjs';
import {THREE} from '../characters/world-api.mjs';
import {createArtQSkillGlow,prepareImpact} from './world3d-artq-effects.mjs';
import {artEvents,artLife,bladeFrame,bladePlane,bladeRing,bladeThrust,sealRope,skyStrand,standingArts} from './world3d-vfx-arts.mjs';
import {tetraEdges,tetraFaces,shellPoint,directionFrame,orbitWorldPoint,crescentProfile,wavePlan,waveSlices,WAVE_FRONT_SPEED} from './world3d-skill-geometry.mjs';

import {flightProfiles,FlightHistory,FlightRibbons,arrowForm,flyPalette} from './world3d-vfx-flight.mjs';
import {drawFlightElement,elementalModels,gourdPose} from './world3d-vfx-models.mjs';
import {GleanerSpirits} from './gleaner-spirit.mjs';
import {BladeGuide} from './world3d-blade-guide.mjs';
import {spherePoints} from './world3d-skill-geometry.mjs';
import {GuideRibbon} from './world3d-guide-ribbon.mjs';

// 견인참 hook rides the pulled body; its cords never reach past the caster.
function followHook(e,shape){
  const t=e.unit?.(shape.target),o=e.unit?.(shape.owner);
  if(!t||typeof e.aimWorld!=='function')return;
  shape.at=e.aimWorld(t);
  shape.maxLength??=shape.length;
  if(o){const q=e.aimWorld(o);shape.length=Math.min(shape.maxLength,Math.max(.35,.85*Math.hypot(q.x-shape.at.x,q.y-shape.at.y,q.z-shape.at.z)));}
}
const up = new THREE.Vector3(0, 1, 0);
const xAxis = new THREE.Vector3(1, 0, 0);
const batchSize = 48;
const lineVertices = 8192;
const fieldColors = {gravity:0xb4a1ec, storm:0xcbb8ff};
const zoneColors = {frost:0xa5dce5, fire:0xb9a5ed, delay:0xcbb5f2, bomb:0xefa1a1};
const stationary = new Set(['skyWait', 'ironEmitter', 'microEmitter', 'microWait']);
const effectLife = {spark: .29, burst: .43, ring: .6, rune: .6, fireBloom: .85,
  qiBurst: .55, inkImpact: .8, lightningBolt: .9, inkLine: .6, line: .45, slash: .34, skillGeometry: .9, worldSkillShape:.43};
const glowFor={lightningBolt:'thunder',fireBloom:'fire',frostBloom:'frost'};
const mainGlows=new Set(['fire','frost','sky','thunder','spirit','qi','dust']);
const mainEffects=new Set(['burst','fireBloom','lightningBolt','qiBurst','skillGeometry','worldSkillShape']);
export function visualAction(b){return b&&JSON.stringify(b.enemyTurn?.groups[b.enemyTurn.cursor]?.solo===false
  ?[b.round,'group',b.enemyTurn.cursor]:[b.round,b.shot,b.active,b.summonTurn?.index]);}
const baseY = 0.028;
const clay = new THREE.Color(0x9a6a46);
const groove = new THREE.Color(0x241a14);

const lit = color => new THREE.MeshStandardMaterial({color, roughness: .83});
const piece = (geometry, color, tint = false, material = lit(color),role='surface') => ({geometry, material, tint,role});
const xyzOf = point => point?.xyz ?? point;
const position = (point, out) => out.set(point.x, point.z, point.y);
const valid = point => point != null && Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z);

// Sample in world meters, so a step breaks the line even when the arc's flight
// samples are far apart. Surface lookup uses the current flight height as a ceiling.
export function projectGroundPath(points,support){
  const segments=[];
  let previous;
  for(let i=1;i<points.length;i++){
    const a=xyzOf(points[i-1]),b=xyzOf(points[i]);
    if(!valid(a)||!valid(b)){previous=undefined;continue;}
    const distance=Math.hypot(b.x-a.x,b.y-a.y);
    const steps=Math.max(1,Math.ceil(distance/.18));
    for(let j=i===1?0:1;j<=steps;j++){
      const t=j/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
      const floor=support(x,y,z+1e-6);
      const projected=floor&&(floor.landable||floor.kind==='water')?{x,y,z:floor.z+.06}:null;
      if(projected&&previous&&Math.abs(projected.z-previous.z)<.13)segments.push([previous,projected]);
      previous=projected;
    }
  }
  return segments;
}

function arrowModel() {
  const shaft = new THREE.CylinderGeometry(.022, .028, .62, 6).translate(0, -.035, 0);
  const point = new THREE.ConeGeometry(.054, .17, 4).translate(0, .341, 0);
  const feather = new THREE.BufferGeometry();
  const triangles = [];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, x = Math.cos(a), z = Math.sin(a);
    triangles.push(.017*x, -.34, .017*z, .075*x, -.32, .075*z, .017*x, -.17, .017*z,
      .075*x, -.32, .075*z, .066*x, -.235, .066*z, .017*x, -.17, .017*z);
  }
  feather.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
  feather.computeVertexNormals();
  // The collision receipt and the leading point of the image share an origin.
  for (const geometry of [shaft,point,feather]) geometry.translate(0,-.426,0);
  return [piece(shaft, 0x806447), piece(point, 0xc7c2ab),
    piece(feather, 0xe0d5af, false, new THREE.MeshStandardMaterial({color:0xe0d5af, roughness:.98, side:THREE.DoubleSide}))];
}

function gourdModel() {
  const points = [[0,-.23],[.10,-.221],[.16,-.19],[.195,-.12],[.195,-.06],[.155,.015],
    [.097,.05],[.107,.095],[.139,.142],[.122,.18],[.082,.207],[.058,.23],[.057,.266],[0,.269]];
  const shell = new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)), 10);
  return [piece(shell, 0xffffff, true),
    piece(new THREE.CylinderGeometry(.056, .061, .044, 8).translate(0, .271, 0), 0x543d29),
    piece(new THREE.TorusGeometry(.086, .014, 4, 10).rotateX(Math.PI / 2).translate(0, .053, 0), 0xab966c)];
}

function stakeModel() {
  // The base lies on the support plane. The narrow cap and parchment remain
  // readable as one shape from the actual chapter camera.
  const pole = new THREE.CylinderGeometry(.07, .084, .72, 6).translate(0, .35, 0);
  const cap = new THREE.CylinderGeometry(.088, .089, .091, 6).translate(0, .633, 0);
  const parchment = new THREE.PlaneGeometry(.135, .29).translate(0, .438, .076);
  return [piece(pole, 0x735a3d), piece(cap, 0xffffff, true),
    piece(parchment, 0xdcc9a1, false, new THREE.MeshStandardMaterial({color:0xdcc9a1, roughness:1, side:THREE.DoubleSide}))];
}

function bladeModel() {
  const profile = new THREE.Shape();
  profile.moveTo(0,-.23);
  profile.quadraticCurveTo(-.23,.09,.09,.32);
  profile.quadraticCurveTo(-.07,.06,.13,-.12);
  profile.lineTo(0,-.23);
  const edge = new THREE.ExtrudeGeometry(profile,{depth:.016,bevelEnabled:false,curveSegments:5}).translate(0,0,-.008);
  return [piece(edge,0xffffff,true,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),'none')];
}

function crescentModel(gauze=false) {
  const outline=new THREE.Shape();
  crescentProfile.forEach(({forward,height},i)=>i?outline.lineTo(forward,height):outline.moveTo(forward,height));
  for(const {forward,height} of crescentProfile.slice(1,-1).reverse())
    outline.lineTo(forward-.055,height);
  outline.closePath();
  const edge=new THREE.ExtrudeGeometry(outline,{depth:.034,bevelEnabled:false}).translate(0,0,-.017);
  if(!gauze)return [piece(edge,0xffffff,true,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),'none')];
  const vertices=edge.attributes.position,rgba=new Float32Array(vertices.count*4);
  for(let i=0;i<vertices.count;i++){
    const h=vertices.getY(i),crest=crescentProfile.reduce((a,b)=>Math.abs(h-a.height)<Math.abs(h-b.height)?a:b);
    const k=Math.max(0,Math.min(1,1+(vertices.getX(i)-crest.forward)/.055));
    rgba.set([.66+.27*k,.74+.24*k,.75+.19*k,.12+.80*k],i*4);
  }
  edge.setAttribute('color',new THREE.BufferAttribute(rgba,4));
  const lacquer=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,forceSinglePass:true});
  return [piece(edge,0xffffff,true,lacquer,'none')];
}

class Models {
  constructor(group, parts, shared=false) {
    this.shared=shared;
    this.group = group;
    this.parts = parts;
    this.batches = [];
    this.count = 0;
  }

  begin() { this.count = 0; }

  add(matrix, color) {
    const batch = Math.floor(this.count / batchSize);
    const index = this.count++ % batchSize;
    if (!this.batches[batch]) {
      this.batches[batch] = this.parts.map(({geometry, material,role}) => {
        const mesh = new THREE.InstancedMesh(geometry, material, batchSize);
        applyShadowPolicy(mesh,role);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        // A small number of arrows spans the visible world. This avoids a CPU
        // rebuild of the aggregate bounding volume every frame.
        mesh.frustumCulled = false;
        this.group.add(mesh);
        return mesh;
      });
    }
    this.batches[batch].forEach((mesh, i) => {
      const offset=index*16,array=mesh.instanceMatrix.array,elements=matrix.elements;
      for(let j=0;j<16;j++)if(array[offset+j]!==Math.fround(elements[j])){
        mesh.setMatrixAt(index,matrix);mesh.userData.matrixDirty=true;break;
      }
      if(this.parts[i].tint){
        const rgb=mesh.instanceColor?.array,k=index*3;
        if(!rgb||rgb[k]!==Math.fround(color.r)||rgb[k+1]!==Math.fround(color.g)||rgb[k+2]!==Math.fround(color.b)){
          mesh.setColorAt(index,color);mesh.userData.colorDirty=true;
        }
      }
    });
  }

  finish() {
    this.batches.forEach((meshes, i) => {
      const count = Math.min(batchSize, Math.max(0, this.count - i * batchSize));
      for (const mesh of meshes) {
        mesh.count = count;
        mesh.visible = count > 0;
        if (count > 0) {
          if(mesh.userData.matrixDirty){uploadPrefix(mesh.instanceMatrix,count);mesh.userData.matrixDirty=false;}
          if(mesh.userData.colorDirty){uploadPrefix(mesh.instanceColor,count);mesh.userData.colorDirty=false;}
        }
      }
    });
  }

  dispose() {
    for (const batch of this.batches) for (const mesh of batch) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    if(this.batches.length||!this.shared)for (const {geometry, material} of this.parts) { geometry.dispose(); material.dispose(); }
  }
}

export function projectileKind(shot) {
  if (shot.body || stationary.has(shot.mode)) return null;
  if (shot.skill.startsWith('A') && !shot.secondary) return 'arrow';
  if (shot.mode.startsWith('gourd')) return 'gourd';
  if (shot.mode.startsWith('stake')) return 'stake';
  if (shot.skill==='S09') return 'crescent';
  if (shot.skill.startsWith('S')) return 'blade';
  return 'spirit';
}

// 결사일섬의 끝점 표시 반지름(m).
const THRUST_MARK=.20;

export class WorldProjectiles {
  constructor(world, spatial, scale, artifacts, artFx=true, impactFx=true, refined=true,polished=true,growth=true,reactions=true) {
    this.group = new THREE.Group();
    this.group.name = 'world-projectiles';
    this.spatial = spatial;
    this.scale = scale;
    this.effects = [];
    this.artFx=artFx;
    this.impactFx=artFx&&impactFx;
    this.refined=refined;
    this.polished=polished;
    this.growth=refined&&growth;
    this.reactions=this.growth&&reactions?new TargetReactions():null;
    this.ink=refined?new WorldInk(this.group,polished):null;
    if(this.ink){this.ink.floorZ=at=>this.ground(at.x,at.y,at.z+.2)?.z;this.ink.wallReach=(at,angle,far)=>this.wallReach(at,angle,far);}
    this.lodged=refined?new LodgedProjectiles():null;
    this.models = {
      ...(!artifacts?{
        arrow:new Models(this.group,arrowModel()),gourd:new Models(this.group,gourdModel()),
        stake:new Models(this.group,stakeModel()),
        spirit:new Models(this.group,[piece(new THREE.OctahedronGeometry(.115),0xffffff,true,
          new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),'none')])
      }:Object.fromEntries(Object.entries(artifacts).map(([name,parts])=>[name,new Models(this.group,parts,true)]))),
      blade: new Models(this.group, bladeModel()),
      crescent: new Models(this.group, crescentModel(!!artifacts))
    };
    if(artifacts){
      this.history=new FlightHistory(this.growth);
      this.ribbons=new FlightRibbons(this.group);
      this.emissionPose=new THREE.Object3D();
      this.flightHeadings=new Map();
      this.socketOffset=new THREE.Vector3();
      this.models.landingMarker=new Models(this.group,[piece(new THREE.OctahedronGeometry(.115),0xffffff,true,
        new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),'none')]);
      const visuals=elementalModels(refined);
      for(const [name,parts] of Object.entries(visuals))this.models[name]=new Models(this.group,parts);
    }
    this.pose = new THREE.Object3D();
    this.heading = new THREE.Vector3();
    this.edgeAxes=Array.from({length:3},()=>new THREE.Vector3());
    this.edgeBasis=new THREE.Matrix4();
    this.color = new THREE.Color();
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position', 'color']) {
      geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(lineVertices * 3), 3)
        .setUsage(THREE.DynamicDrawUsage));
    }
    this.lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
      vertexColors:true, transparent:true, opacity:.83, depthWrite:false, toneMapped:false
    }));
    this.lines.frustumCulled = false;
    const guideGeometry=geometry.clone();
    this.guideLines=new THREE.LineSegments(guideGeometry,this.lines.material);
    this.guideLines.frustumCulled=false;
    this.guideLines.visible=false;
    this.group.add(this.lines,this.guideLines);
    const faces=new THREE.BufferGeometry();
    faces.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3072),3).setUsage(THREE.DynamicDrawUsage));
    this.sheets=new THREE.Mesh(faces,new THREE.MeshBasicMaterial({color:0xdfe6df,transparent:true,
      opacity:.16,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    this.sheets.frustumCulled=false;
    this.guideSheets=new THREE.Mesh(faces.clone(),this.sheets.material);
    this.guideSheets.frustumCulled=false;
    this.guideSheets.visible=false;
    this.group.add(this.sheets,this.guideSheets);
    this.guideRibbon=new GuideRibbon(this.group);
    this.guideTwin=new GuideRibbon(this.group);
    this.bladeGuide=new BladeGuide(this.group);
    this.gleaners=new GleanerSpirits(this.group);
    world.add(this.group);
  }

  // Allocate just the first existing batch per distinct flight model. Keep
  // one invisible material owner per impact path so ending the last burst
  // doesn't evict its program. Real bursts retain their own uniforms/clocks.
  prepare(battle,actors,reduced,fresh=true){
    const {SKILLS}=globalThis.HONRO_CORE;
    const units=[...battle.units,...Object.values(battle.honroStaging?.hidden??{})];
    const ids=new Set(units.flatMap(u=>u.loadout??[]));
    const models=new Set(),impacts=new Set(['chip','dust']);
    for(const id of ids){
      const skill=SKILLS[id],kind=flightProfiles[id]?.kind;
      if(!skill||skill.passive)continue;
      models.add(kind==='arrow'&&this.history?arrowForm(skill):kind);
      const impact=blastVisual(id,skill.mode);
      if(impact)impacts.add(impact);
      if(kind==='stake')impacts.add(kind);
      const element=flyPalette[id]?.kind;
      if(element==='fire'){models.add('flame');models.add('ember');}
      if(element==='frost'){models.add('frost');impacts.add('frost');}
    }
    const draws=[];
    if(ids.has('O11')&&(fresh||!this.gleaners.pool.length))draws.push(...this.gleaners.prepare());
    if(fresh){
      const charge=actors.prepareCharge();
      draws.push(charge.sigil,this.lines,this.guideLines,this.guideRibbon.mesh,this.guideTwin.mesh,this.bladeGuide.mesh);
      if(!reduced)draws.push(charge.motes);
      if(this.ink)draws.push(this.ink.mesh);
      if(this.ribbons)draws.push(this.ribbons.mesh);
    }
    if(!reduced&&actors.toolVfx){
      draws.push(actors.toolVfx.motes.points,actors.toolVfx.crackle.lines);
      if(models.has('gourd'))for(const entry of actors.entries.values()){
        if(entry.toolFrame?.gourd)draws.push(...actors.toolVfx.prepareGourd(entry));
      }
    }
    for(const name of models){
      const model=this.models[name];
      if(!model||!fresh&&model.batches.length)continue;
      if(!model.batches.length){
        model.add(this.pose.matrix,this.color);
        model.begin();model.finish();
      }
      draws.push(...model.batches[0]);
    }
    if(this.impactFx&&!this.impactSamples){
      this.impactSamples=new THREE.Group();
      this.impactSamples.visible=false;
      this.group.add(this.impactSamples);
    }
    if(this.impactSamples){
      for(const kind of impacts){
        if(this.impactSamples.children.some(group=>group.userData.kind===kind))continue;
        const sample=prepareImpact(kind,this.refined);
        this.impactSamples.add(sample);
        if(!fresh)sample.traverse(o=>{if(o.isMesh)draws.push(o);});
      }
    }
    if(fresh)this.impactSamples?.traverse(o=>{if(o.isMesh)draws.push(o);});
    return draws;
  }

  addEffect(effect,e,major=false){
    if(major)effect.action=visualAction(e?.b);
    this.effects.push(effect);
  }

  record(ev,e) {
    if(ev.name==='worldDamage'){
      const struck=ev.hit&&e?.unit(ev.hit.targetId);
      if(struck)ev.hit.weight=blowWeight(ev.hit.actual,struck.maxHp);
      this.reactions?.add(ev,e,visualAction(e?.b));
      return true;
    }
    const support=this.polished&&this.ink&&supportVisual(e,ev);
    if(support&&(!Object.hasOwn(passiveGrowth,support.skill)||support.rank>0)){
      const growth=vfxProfile(support.skill,{rank:support.rank,enabled:this.growth});
      this.addEffect({support,growth,age:0,life:support.kind==='circulation'||support.kind==='summon'?.64:.44},e,
        support.kind==='summon'||support.kind==='ward'||support.kind==='restore'||support.kind==='curse');
      if(ev.name!=='text')return true;
    }
    if(!valid(ev.xyz))return false;
    if(ev.name==='arrowLodged'){
      this.lodged?.add(ev);
      return true;
    }
    const art=this.ink&&artEvents[ev.name];
    if(art){
      this.addEffect({art,data:art.read(ev),growth:vfxProfile(ev.visual?.skill,{...ev.visual,enabled:this.growth}),age:0,life:art.life},e,true);
      return true;
    }
    if(ev.name==='swordCut'){
      if(!this.ink||!ev.cut)return false;
      const {skill,rank,edgeRank}=ev.cut,blade=ev.cut.thrust?'thrust':ev.cut.ring?'ring':ev.cut.roll!==undefined?'blade':null;
      if(blade){
        // 판정과 같은 칼면을 그린다. 닿은 몸의 상처와 충격은 피해 사건이 따로 낸다.
        const draw={thrust:bladeThrust,ring:bladeRing,blade:bladePlane}[blade];
        this.addEffect({art:{draw:(ink,row,age,growth)=>draw(ink,row.data,age,growth)},data:{at:ev.xyz,...ev.cut},
          growth:vfxProfile(skill,{rank,enabled:this.growth}),age:0,life:artLife[blade]},e,true);
        return true;
      }
      this.addEffect({worldShape:{kind:'slash',at:ev.xyz,...ev.cut},
        growth:vfxProfile(skill,{rank,enabled:this.growth}),passive:passiveVfxProfile('SP01',edgeRank,this.growth),
        age:0,life:.60,color:ev.color},e,true);
      return true;
    }
    const impact=this.impactFx&&(!ev.art3||this.refined)?ev.impact:null;
    if(ev.name==='worldImpact'&&!impact)return true;
    if(ev.name==='ring'&&['frost','sky','spirit'].includes(impact?.kind))return true;
    const kind=impact?.kind??glowFor[ev.name];
    if(this.artFx&&kind&&ev.name!=='ring'){
      const seed=Number.isFinite(ev.lightningSeed)?ev.lightningSeed/4294967296*Math.PI*2:
        ev.xyz.x*7+ev.xyz.y*13+(impact?.id??0)*.618;
      const glow=createArtQSkillGlow(kind,ev.xyz,ev.xyz2,impact?{...impact,seed,lightningSeed:ev.lightningSeed,refined:this.refined,polished:this.polished,
        growth:vfxProfile(impact.skill,{...impact,enabled:this.growth}),
        passive:passiveVfxProfile(impact.passive?.id,impact.passive?.rank,this.growth),tint:impact.color??'#f7efe6'}:null);
      if(glow){
        this.group.add(glow.group);
        // update() presents age zero once, with the actual motion preference.
        this.addEffect({glow,age:0,life:glow.life,contactId:kind==='chip'?impact?.id:undefined},e,mainGlows.has(kind));
        return true;
      }
    }
    if(ev.name==='eaterSwallow'||ev.name==='eaterRelease'){
      const growth=vfxProfile('O14',{rank:ev.visual?.rank,enabled:this.growth});
      this.addEffect({name:ev.name,at:ev.xyz,color:ev.color,size:ev.size*growth.size,growth,age:0,life:.52+.15*(growth.rank-1)/7},e,true);
      return true;
    }
    if(ev.name==='frostBloom')ev={...ev,name:'burst'};
    if(!Object.hasOwn(effectLife,ev.name))return false;
    if (['lightningBolt','inkLine','line'].includes(ev.name) && !valid(ev.xyz2)) return false;
    if (ev.name==='skillGeometry' && !ev.text) return false;
    const growth=vfxProfile(ev.visual?.skill,{...ev.visual,enabled:this.growth});
    const passive=passiveVfxProfile(ev.visual?.passive?.id,ev.visual?.passive?.rank,this.growth);
    const worldShape=ev.name==='worldSkillShape'?JSON.parse(ev.text):null;
    if(worldShape?.propagate){
      // While the pulse exists, draw directly from its saved simulation age.
      // On completion retain only the fading, already harmless drawing.
      if(ev.pulseComplete)this.addEffect({worldShape,growth,passive,color:ev.color??'#f7f9f0',age:wavePlan(worldShape).duration,life:worldShapeLife(worldShape)},e,true);
      return true;
    }
    if(worldShape?.kind==='bladeRelease'){
      if(this.ink)this.addEffect({worldShape,growth,age:0,life:worldShapeLife(worldShape)},e);
      return true;
    }
    this.addEffect({name:ev.name,growth,passive, at:{...ev.xyz}, to:ev.xyz2 && {...ev.xyz2}, color:ev.color ?? '#ddd7bf',
      shape:ev.name==='skillGeometry'?JSON.parse(ev.text):null,worldShape,size:ev.size ?? 40,
      seed:ev.lightningSeed ?? ev.xyz.x*7 + ev.xyz.y*13,age:0,life:worldShape?.kind==='slash'?.77:worldShape&&this.ink?worldShapeLife(worldShape):effectLife[ev.name]},
      e,mainEffects.has(ev.name)||ev.name==='line'&&!!ev.visual?.skill);
    return true;
  }

  segment(a, b) {
    if (!valid(a) || !valid(b) || this.count + 2 > lineVertices) return;
    this.vertices.setXYZ(this.count, a.x, a.z, a.y);
    this.colors.setXYZ(this.count++, this.color.r, this.color.g, this.color.b);
    this.vertices.setXYZ(this.count, b.x, b.z, b.y);
    this.colors.setXYZ(this.count++, this.color.r, this.color.g, this.color.b);
  }

  path(points, dotted) {
    let distance = 0;
    const dash = .13, period = .30;
    for (let i = 1; i < points.length; i++) {
      const a = xyzOf(points[i-1]), b = xyzOf(points[i]);
      if (!valid(a) || !valid(b)) continue;
      if (!dotted) { this.segment(a, b); continue; }
      const dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z, length=Math.hypot(dx,dy,dz);
      if (length < 1e-6) continue;
      const point = offset => ({x:a.x+dx*offset/length, y:a.y+dy*offset/length, z:a.z+dz*offset/length});
      const phase = distance % period;
      for (let start=-phase; start<length && this.count+2<=lineVertices; start+=period) {
        if (start+dash > 0) this.segment(point(Math.max(0,start)), point(Math.min(length,start+dash)));
      }
      distance += length;
    }
  }

  ground(x, y, ceiling) {
    const surface = this.spatial?.support(x, y, ceiling);
    return surface ? {x, y, z:surface.z+baseY} : null;
  }

  groundedAt(at) {
    const floor=this.ground(at.x,at.y,at.z+.12);
    return floor && Math.abs(at.z-floor.z)<.20 ? floor : null;
  }

  ring(at, r, followSurface = false, dash = false, count = 32, start = 0, sweep = Math.PI * 2) {
    const point = a => {
      const x=at.x+r*Math.cos(a), y=at.y+r*Math.sin(a);
      // A floor-level mark may follow the grade, but may not drop down to
      // a different floor or climb onto a roof across a cliff or railing.
      if (!followSurface) return {x, y, z:at.z+baseY};
      const p=this.ground(x,y,at.z+.75);
      return p && Math.abs(at.z-p.z)<.75 ? p : null;
    };
    for (let i=0; i<count; i+=dash?2:1) {
      this.segment(point(start+i*sweep/count), point(start+(i+1)*sweep/count));
    }
  }

  meleeOutline(e,{at,radius,angle,span,conditional,elevation=0}){
    const full=span>=Math.PI*2-1e-6;
    const count=full?48:Math.max(8,Math.ceil(span*8));
    const lift=p=>({...p,z:p.z+baseY});
    // A pitched slash draws its fan on the tilted plane through the chest.
    const pitch=elevation*Math.PI/180,flatReach=radius*Math.cos(pitch),rise=radius*Math.sin(pitch);
    const edge=Array.from({length:count+1},(_,i)=>{
      const bearing=angle+span*(i/count-.5);
      const end={x:at.x+Math.cos(bearing)*flatReach,y:at.y+Math.sin(bearing)*flatReach,z:at.z+rise};
      const hit=e.sweepTerrain(at,end,0);
      return lift(hit?.point??end);
    });
    const origin=lift(at);
    return {origin,edge,full,conditional};
  }

  // 한 번의 칼질이 실제로 지나는 기운 면.
  bladeOutline(e,{at,radius,angle,elevation=0},{roll,from,to}){
    const {forward,side}=bladeFrame({angle,pitch:elevation,roll}),count=Math.max(8,Math.ceil(Math.abs(to-from)/8));
    const lift=p=>({...p,z:p.z+baseY});
    const edge=Array.from({length:count+1},(_,i)=>{
      const t=(from+(to-from)*i/count)*Math.PI/180,c=Math.cos(t)*radius,s=Math.sin(t)*radius;
      const end={x:at.x+forward.x*c+side.x*s,y:at.y+forward.y*c+side.y*s,z:at.z+forward.z*c+side.z*s},hit=e.sweepTerrain(at,end,0);
      return lift(hit?.point??end);
    });
    const origin=lift(at);
    return {origin,edge};
  }

  // 결사일섬은 면이 아니라 앞으로 뾰족한 한 줄기다. 세운 날과 눕힌 날을 겹쳐 어느 쪽에서 보아도 가늘게 읽힌다.
  drawThrustGuide(e,{at,radius,angle,elevation=0,thrust}){
    const lift=p=>({...p,z:p.z+baseY}),n=18;
    // Seen along its length the needle hides its reach; the ground shows it.
    const ahead=bladeFrame({angle,pitch:elevation,roll:0}).forward,end={x:at.x+ahead.x*radius,y:at.y+ahead.y*radius,z:at.z+ahead.z*radius};
    const point=e.sweepTerrain(at,end,0)?.point??end,tip=lift(point);
    this.color.set('#bdbca3').multiplyScalar(.72);
    for(const [a,b] of projectGroundPath([at,point],this.spatial.support))this.segment(a,b);
    // Where the point arrives: one open brush ring across the thrust, and its foot on the ground.
    const {forward,side}=bladeFrame({angle,pitch:elevation,roll:0});
    const up={x:side.y*forward.z-side.z*forward.y,y:side.z*forward.x-side.x*forward.z,z:side.x*forward.y-side.y*forward.x};
    const ring=Array.from({length:33},(_,i)=>{const a=-2.2+i/32*5.7,c=Math.cos(a)*THRUST_MARK,s=Math.sin(a)*THRUST_MARK;
      return {x:tip.x+side.x*c+up.x*s,y:tip.y+side.y*c+up.y*s,z:tip.z+side.z*c+up.z*s};});
    this.bladeGuide.stroke(tip,ring);
    const floor=this.ground(point.x,point.y,point.z+.12);
    if(floor&&tip.z-floor.z>THRUST_MARK){
      this.path([{...tip,z:tip.z-THRUST_MARK},floor],true);
      this.ring(floor,.12,false,true,16);
    }
    for(const roll of [0,90]){
      const {forward,side}=bladeFrame({angle,pitch:elevation,roll});
      const on=(k,w)=>({x:at.x+forward.x*radius*k+side.x*w,y:at.y+forward.y*radius*k+side.y*w,z:at.z+forward.z*radius*k+side.z*w});
      const far=e.sweepTerrain(at,on(1,0),0),reach=far?Math.max(.1,far.t):1,half=thrust*(roll?.55:.8);
      for(const s of [-1,1]){
        const axis=[],edge=[];
        for(let i=0;i<=n;i++){
          const k=i/n,w=half*(k<.3?Math.sin(k/.3*Math.PI/2):1-((k-.3)/.7)**1.5);
          axis.push(lift(on(reach*(.10+.90*k),0)));edge.push(lift(on(reach*(.10+.90*k),s*w)));
        }
        this.bladeGuide.stroke(axis,edge,{strength:roll?.3:.5});
      }
    }
  }

  // 검막이 설 자리. 땅에 닿는 선과 윗선, 막아 낼 수만 놓일 자리에 세운다.
  drawScreenGuide({origin,normal,width,height,blocks,from}){
    const side={x:normal.y,y:-normal.x},n=16;
    const foot=k=>{const bend=-.12*width*k*k,x=origin.x+side.x*k*width/2+normal.x*bend,y=origin.y+side.y*k*width/2+normal.y*bend;
      return {x,y,z:(this.ground(x,y,origin.z+1.4)?.z??origin.z)+.03};};
    const low=Array.from({length:n+1},(_,i)=>foot(i/n*2-1)),top=low.map(p=>({...p,z:origin.z+height}));
    this.bladeGuide.stroke(top,low,{strength:.9});
    this.bladeGuide.stroke(low,top,{strength:.6});
    for(let i=0;i<blocks;i++){
      const k=(i+.5)/blocks*2-1,p=foot(k*.92),z=origin.z+height*(.22+.10*(i%3)),lean=(i%2?1:-1)*.22,m=8;
      const cut=Array.from({length:m+1},(_,j)=>{const t=j/m*2-1;return {x:p.x+side.x*lean*t,y:p.y+side.y*lean*t,z:z+height*.23*(t+1)};});
      this.bladeGuide.stroke(cut.map(q=>({x:q.x-side.x*.3,y:q.y-side.y*.3,z:q.z})),cut,{strength:.5});
    }
    if(from){this.color.set('#bdbca3').multiplyScalar(.72);for(const [a,b] of projectGroundPath([from,origin],this.spatial.support))this.segment(a,b);}
  }

  /** 실제로 베이는 테두리. 경사를 따르고 벽에 막힌 곳은 비운다. */
  drawRingGuide(e,{at,axis,radius}){
    const n=56;let arc=[];
    const flush=()=>{if(arc.length>2)this.bladeGuide.stroke(at,arc,{strength:.95,closed:true});arc=[];};
    for(let i=0;i<=n;i++){
      const a=i/n*Math.PI*2,x=Math.cos(a)*radius,y=Math.sin(a)*radius,rim={x:at.x+x,y:at.y+y,z:at.z-(axis.x*x+axis.y*y)/axis.z};
      if(e.sweepTerrain(at,rim,0,face=>face.kind!=='water'))flush();
      else{const floor=this.ground(rim.x,rim.y,rim.z+.5);arc.push(floor&&rim.z-floor.z<1?{...rim,z:floor.z+.03}:rim);}
    }
    flush();
  }

  /** 날개가 지나는 폭. 길의 양옆에 가는 붓선 하나씩만 둔다. */
  drawWingGuide(points){
    if(!points[0]?.wing)return;
    const row=[];
    for(const p of points){const last=row.at(-1);if(!last||Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z)>.30)row.push(p);}
    if(row.length<3)return;
    for(const k of [-1,1]){
      const at=u=>row.map((p,i)=>{const a=row[Math.max(0,i-1)],b=row[Math.min(row.length-1,i+1)],n=Math.hypot(b.x-a.x,b.y-a.y)||1,w=p.wing*u*k;return {x:p.x+(b.y-a.y)/n*w,y:p.y-(b.x-a.x)/n*w,z:p.z};});
      this.bladeGuide.stroke(at(.78),at(1),{strength:.72});
    }
  }

  drawMeleeGuide({origin,edge,full,conditional},strength){
    this.bladeGuide.stroke(origin,edge,{strength,closed:full,broken:conditional});
  }

  guide(e,pred, color) {
    if (!pred) return;
    const obstruction=pred.launchState?.obstruction;
    let points=obstruction?pred.points?.slice(1)??[]:pred.points??[];
    // A body path (rush) runs at the feet, hidden by the ground, the arm and
    // the HUD. It is drawn where the chest travels in every view (first
    // person since STANCE-SHOW, all views 2026-12-18); the ground shadow
    // follows the real path and a drop line meets the real landing.
    const style=this.guideStyle,lift=style?.lift??0,feet=points;
    if(lift>0&&points.length)points=points.map(q=>{const w=xyzOf(q);return {x:w.x,y:w.y,z:w.z+lift};});
    this.guideRibbonPoints=points.map(xyzOf).filter(valid);
    this.guideTwinPoints=pred.paths?.[0]?.map(xyzOf).filter(valid)??null;
    const groundSegments=projectGroundPath(feet,this.spatial.support);
    this.color.set('#bdbca3').multiplyScalar(.72);
    for(const [a,b] of groundSegments)this.segment(a,b);
    this.color.set(color).multiplyScalar(.86);
    this.path(points,true);
    this.drawWingGuide(points);
    if(this.guideTwinPoints){
      this.path(this.guideTwinPoints,true);
      this.color.set('#bdbca3').multiplyScalar(.72);
      for(const [a,b] of projectGroundPath(pred.paths[0],this.spatial.support))this.segment(a,b);
      this.color.set(color).multiplyScalar(.86);
    }
    if(lift>0&&points.length>1&&valid(pred.xyz)){
      // Drop line from the lifted path's end to the real landing.
      const end=xyzOf(points.at(-1));
      this.path([end,{x:pred.xyz.x,y:pred.xyz.y,z:pred.xyz.z}],true);
    }
    const shape=pred.spatialShape;
    // 겹치는 칼질은 획마다 힘을 낮춰 합친 무게를 한 번의 칼질과 맞춘다.
    if(shape?.kind==='meleeSector'&&shape.planes)for(const plane of shape.planes)this.drawMeleeGuide(this.bladeOutline(e,shape,plane),shape.planes.length>1?.72:1);
    else if(shape?.kind==='meleeSector'&&shape.thrust)this.drawThrustGuide(e,shape);
    else if(shape?.kind==='meleeSector')this.drawMeleeGuide(this.meleeOutline(e,shape),shape.conditional?.6:1);
    else if(shape?.kind==='ring')this.drawRingGuide(e,shape);
    else if(shape?.kind==='bladeScreen')this.drawScreenGuide(shape);
    else if(pred.spatialShape){
      this.color.set('#d5dfd9').multiplyScalar(.78);
      this.spatialShape(pred.spatialShape,true);
    }
    const at=pred.xyz;
    if (valid(at) && Number.isFinite(pred.radius) && pred.radius>0) {
      const floor=this.ground(at.x,at.y,at.z+.12);
      if(pred.geometry)this.shape(pred.geometry,at,1,true);
      else if(floor)
        this.ring(floor,pred.radius/this.scale,true,true,44);
      this.color.set(color);
      for (const [dx,dy] of [[.09,0],[0,.09]]) this.segment(
        {x:at.x-dx,y:at.y-dy,z:at.z+.03}, {x:at.x+dx,y:at.y+dy,z:at.z+.03});
    }
    const touched=pred.firstContact?.xyz;
    if(obstruction){
      this.color.set('#db9272');
      this.ring(obstruction.point,.19,false,true,20);
    }else if (valid(touched) && (!valid(at) || Math.hypot(at.x-touched.x,at.y-touched.y,at.z-touched.z)>.18)) {
      this.color.set('#e7d9b7');
      this.ring(touched,.15,false,true,20);
    }
  }

  updateGuide(e,pred,color){
    const lines=this.guideLines;
    lines.visible=!!pred;
    this.stats.guideBuildMs=0;
    if(!pred){
      this.guidePrediction=null;this.guideSheets.visible=false;this.bladeGuide.hide();this.stats.guideSegments=0;
      this.guideRibbon.set(null,null);this.guideTwin.set(null,null);
      return;
    }
    const baseOnly=!!this.guideBaseOnly;
    const styleKey=this.guideStyle?.key??'';
    if(this.guidePrediction===pred&&this.guideColor===color&&this.lastGuideBaseOnly===baseOnly&&this.lastGuideStyle===styleKey){
      lines.visible=lines.geometry.drawRange.count>0;
      return;
    }
    const start=performance.now(),previous={vertices:this.vertices,colors:this.colors,count:this.count,
      sheets:this.sheets,sheetCount:this.sheetCount};
    const g=lines.geometry;
    this.vertices=g.getAttribute('position');this.colors=g.getAttribute('color');this.count=0;
    this.sheets=this.guideSheets;this.sheetCount=0;
    try{
      this.bladeGuide.begin(this.guideStyle?.stance?color:null);
      this.guide(e,pred,color);
      this.bladeGuide.end();
      this.guideSheets.geometry.setDrawRange(0,this.sheetCount);
      this.guideSheets.visible=this.sheetCount>0;
      uploadPrefix(this.guideSheets.geometry.attributes.position,this.sheetCount);
      g.setDrawRange(0,this.count);
      lines.visible=this.count>0;
      uploadPrefix(this.vertices,this.count);
      uploadPrefix(this.colors,this.count);
      this.guidePrediction=pred;this.guideColor=color;this.lastGuideBaseOnly=baseOnly;this.lastGuideStyle=styleKey;
      this.guideRibbon.set(this.guideRibbonPoints,this.guideStyle?.ribbon);
      this.guideTwin.set(this.guideTwinPoints,this.guideStyle?.ribbon);
      this.stats.guideSegments=this.count/2;
      this.stats.guideBuildMs=performance.now()-start;
    }finally{Object.assign(this,previous);}
  }

  bindFlight(e){
    if(!this.history||this.flightEngine===e)return;
    if(this.flightEngine&&this.flightEngine.onWorldFlight===this.observeFlight)this.flightEngine.onWorldFlight=undefined;
    this.flightEngine=e;
    this.observeFlight=(p,q,t,part,corner)=>{
      if(this.traceBattle!==e.b){
        this.history.clear();this.flightHeadings.clear();this.traceBattle=e.b;
      }
      const at=p.body&&q?{...q,z:q.z+.87}:q;
      this.history.record(p,at,t,part,corner);
    };
    e.onWorldFlight=this.observeFlight;
  }

  shot(p,step,anchor,wet=false) {
    // 지주참은 땅에 그린다(world3d-vfx-arts.groundBlades).
    if(p.worldPulse||p.mode==='bladeGround'&&this.ink)return;
    const at=p.xyz;
    if (!valid(at)||p.launchObstruction) return;
    if(p.worldSkill?.kind==='tetra'&&p.worldSkill.children){
      p.worldSkill.children.forEach((child,index)=>{
        this.pose.position.set(child.x,child.z,child.y);
        this.pose.quaternion.identity();
        this.pose.scale.setScalar(child.landed?.59:.90);
        this.pose.updateMatrix();
        this.color.set(child.landed?'#becbc7':'#e4e8dc');
        const model=this.history?(child.landed?'landingMarker':'wave'):'spirit';
        this.models[model].add(this.pose.matrix,this.color);
        if(this.history){
          if(!child.landed)this.history.mark(p,'tetra'+index);
        }else if(!child.landed){
          const tail={x:child.x-child.vx*.038,y:child.y-child.vy*.038,z:child.z-child.vz*.038};
          this.segment(tail,child);
        }
      });
      return;
    }
    const profile=this.history?.profile(p);
    const kind=this.history?profile?.kind:projectileKind(p);
    if(this.history&&kind&&!p.orbit)this.history.mark(p);
    if(p.orbit?.blades?.length){
      const C=globalThis.HONRO_CORE;
      this.color.set(p.color??'#d3ddd2');
      for(const [index,blade] of p.orbit.blades.entries()){
        if(blade.blocked)continue;
        if(p.worldOrbit){
          const frame=p.worldOrbit.frame??directionFrame({x:at.vx,y:at.vy,z:at.vz});
          const head=orbitWorldPoint(at,frame,blade,p.age,this.scale);
          const next=orbitWorldPoint(at,frame,blade,p.age+step,this.scale);
          position(head,this.pose.position);
          this.heading.set((next.x-head.x)/step+at.vx,(next.z-head.z)/step+at.vz,(next.y-head.y)/step+at.vy);
          this.pose.quaternion.identity();
          if(this.heading.lengthSq()>1e-8)this.pose.quaternion.setFromUnitVectors(up,this.heading.normalize());
          this.pose.scale.setScalar(.8);this.pose.updateMatrix();
          this.models.blade.add(this.pose.matrix,this.color);
          if(this.history)this.history.mark(p,'orbit'+index);
          else{
            const previous=orbitWorldPoint(at,frame,blade,p.age-.05,this.scale);
            this.segment({x:previous.x-at.vx*.05,y:previous.y-at.vy*.05,z:previous.z-at.vz*.05},head);
          }
          continue;
        }
        const now=C.orbitPoint(p,blade), next=C.orbitPoint(p,blade,p.age+C.STEP);
        this.pose.position.set(at.x+(now.x-p.x)/this.scale,at.z,at.y+(now.y-p.y)/this.scale);
        this.heading.set((next.x-now.x)/(C.STEP*this.scale)+(at.vx??0),at.vz??0,(next.y-now.y)/(C.STEP*this.scale)+(at.vy??0));
        this.pose.quaternion.identity();
        if(this.heading.lengthSq()>1e-8)this.pose.quaternion.setFromUnitVectors(up,this.heading.normalize());
        this.pose.scale.setScalar(.8);
        this.pose.updateMatrix();
        this.models.blade.add(this.pose.matrix,this.color);
      }
    }else if(kind&&kind!=='body'){
      position(at,this.pose.position);
      this.heading.set(at.vx??0,at.vz??0,at.vy??0);
      this.pose.quaternion.identity();
      if(kind==='crescent'){
        const {d,up:lift,right}=directionFrame({x:at.vx,y:at.vy,z:at.vz});
        const axes=this.edgeAxes;
        position(d,axes[0]);position(lift,axes[1]);position(right,axes[2]);
        this.pose.quaternion.setFromRotationMatrix(this.edgeBasis.makeBasis(...axes));
      }else if(this.heading.lengthSq()>1e-8)this.pose.quaternion.setFromUnitVectors(up,this.heading.normalize());
      let model=kind;
      let size=kind==='arrow'&&!this.refined?displayScale.arrow:kind==='spirit'&&p.secondary?.61:1;
      const life=at.life??p.age;
      // The visible tip leaves the hand immediately and rejoins the
      // HPX trajectory as the shaft clears the bow.
      if(kind==='arrow'&&anchor?.offset&&anchor.shot===p.shot){
        const travel=life*anchor.speed;
        if(travel<anchor.length)this.pose.position.addScaledVector(anchor.offset,1-THREE.MathUtils.smoothstep(travel,0,anchor.length));
      }
      this.color.set(p.color??'#c9d4b0');
      if(kind==='stake')this.color.setHex(stakeColors[p.skill]??stakeColors.M07);
      if(this.history){
        if(this.heading.lengthSq()>1e-8&&kind!=='crescent'){
          let previous=this.flightHeadings.get(p.id);
          if(!previous){previous=new THREE.Quaternion();this.flightHeadings.set(p.id,previous);}
          previous.copy(this.pose.quaternion);
        }else if(kind!=='crescent'&&this.flightHeadings.has(p.id))this.pose.quaternion.copy(this.flightHeadings.get(p.id));
        if(kind==='arrow')model=arrowForm(globalThis.HONRO_CORE?.SKILLS[p.skill]);
        if(kind==='gourd'){gourdPose(p.id,life,this.pose.quaternion);this.color.setHex(flyPalette[p.skill]?.binding??0xc3ae82);}
        if(kind==='stake'){
          this.pose.rotateOnAxis(xAxis,Math.PI);
          this.pose.position.sub(this.socketOffset.fromArray(stakePivot).multiplyScalar(this.refined?displayScale.stake:1).applyQuaternion(this.pose.quaternion));
        }
        if(kind==='coal'){this.color.setHex(0xffffff);gourdPose(p.id,life*.35,this.pose.quaternion);}
        if(kind==='charm'){
          this.color.setHex(0xffffff);
          this.pose.rotateOnAxis(xAxis,.30*Math.sin(life*14+p.id));
        }
        if(kind==='spirit'){
          if(profile.edge)this.color.setHex(profile.edge);
          size*=profile.size??1;
          this.pose.rotateY(.22*Math.sin(life*9+p.id));
          this.pose.rotateOnAxis(xAxis,.14*Math.sin(life*6+p.id));
          if(p.mode==='convergeSpirit')size=.71*(profile.size??1);
          if(p.skill==='O01'&&!p.secondary)size=1.14;
          if(p.skill==='O04')this.pose.scale.set(.76,1.59,.76).multiplyScalar(profile.size??1);
        }
      }else if(kind==='gourd'){
        this.pose.rotateOnAxis(xAxis,(p.age??0)*11+(p.id??0)*.7);
        this.color.lerp(clay,.76);
      }
      if(p.stanceCast?.id==='weight'&&(kind==='gourd'||kind==='stake')){
        size*=1.2;this.color.multiplyScalar(.77);
      }
      if(!(this.history&&kind==='spirit'&&p.skill==='O04'))this.pose.scale.setScalar(size*(this.refined?(displayScale[model]??1):1));
      this.pose.updateMatrix();
      this.models[model].add(this.pose.matrix,this.color);
      if(wet&&kind==='arrow'&&this.ink){
        // Keep the glint on the rendered nock, including the launch blend.
        const m=this.pose.matrix.elements,back=.9*arrowShaftLength[model]/displayScale[model];
        this.ink.bead(m[12]-back*m[4],m[14]-back*m[6],m[13]-back*m[5]-.016,0,.90,.032);
      }
    }
    if(this.history)return;
    const focused=kind==='arrow'&&p.stanceCast?.id==='focus';
    if (kind==='arrow' && !focused&&!p.child && !p.returning&&!p.worldArc) return;
    const tail=p.trail;
    if (!tail?.length) return;
    this.color.set(focused?'#fb7461':p.body?'#c4c6b0':p.color??'#d3d8ba').multiplyScalar(focused?.92:.57);
    this.path(tail.slice(focused?-6:p.worldArc?-5:-12),false);
    this.segment(xyzOf(tail.at(-1)),at);
  }

  stake(e,stake,selected,time){
    const from=stake.xyz??this.spatial?.toWorld(stake.x,stake.y,0);
    if(!valid(from))return;
    const caster=e.unit(stake.owner);
    const {effect,trigger}=globalThis.HONRO_CORE.stakeRanges(e,stake);
    const key=[from.x,from.y,from.z,e.b.sceneVersion,e.b.physics?.revision,trigger,effect].join('/');
    this.stakeMarks??=new WeakMap();
    let mark=this.stakeMarks.get(stake);
    if(mark?.key!==key){
      mark={key,geometry:caster&&groundStakeMark(this.spatial,from,stake.skill,effect/this.scale,trigger/this.scale),
        at:from,since:time,flash:-Infinity,round:stake.lastTriggerRound,active:stake.active};
      this.stakeMarks.set(stake,mark);
    }
    const {at,geometry}=mark;
    position(at,this.pose.position);
    this.pose.quaternion.identity();
    const n=stake.normal??geometry?.normal;
    if(valid(n)&&n.z>.40)this.pose.quaternion.setFromUnitVectors(up,position(n,this.heading).normalize());
    this.pose.rotateY(((stake.id??0)%20)*.31);
    this.pose.scale.setScalar((this.refined?displayScale.stake:1)*(stake.stanceCast?.id==='weight'?1.2:1));
    this.pose.updateMatrix();
    this.color.setHex(stakeColors[stake.skill]??stakeColors.M07);
    if(stake.stanceCast?.id==='weight')this.color.multiplyScalar(.77);
    this.models.stake.add(this.pose.matrix,this.color);
    if(!geometry||!this.ink)return;
    if(mark.round!==stake.lastTriggerRound||mark.active!==stake.active)mark.flash=time;
    mark.round=stake.lastTriggerRound;mark.active=stake.active;
    const growth=vfxProfile(stake.skill,{rank:stake.rank,enabled:this.growth});
    const focus=stake.owner===e.active?.id&&stake.skill===selected?.id;
    const shimmer=Math.max(0,1-(time-mark.flash)*2.8);
    const reveal=Math.max(.35,Math.min(1,(time-mark.since)*4.8));
    const alpha=(stake.active?.84:focus?.74:.58)*reveal;
    const color=this.color;
    for(const path of geometry.boundary)this.ink.line(path,.027*growth.width,alpha*(stake.active?1:.64),color);
    for(const path of geometry.mark){
      // 땅에 팬 금이 먼저 보이고, 그 안쪽에 기운이 낮게 깔린다.
      this.ink.line(path,.075*growth.width,alpha*.72,groove,false);
      this.ink.line(path,.026*growth.width,Math.min(.90,alpha*growth.alpha*.62+shimmer*.34),color,true,f=>.35+.65*f);
    }
    for(const path of geometry.trigger)this.ink.line(path,.030,Math.min(.98,alpha+.15+shimmer*.18),color);
    if(geometry.posts){
      const lift=stake.active?Math.min(1,Math.max(0,(time-mark.flash)/.45)):0;
      sealRope(this.ink,{at,radius:effect/this.scale,posts:geometry.posts},lift*lift*(3-2*lift),time,color);
    }
  }

  shape(shape, at, reveal, dashed) {
    if(!this.spatial)return;
    const floor=this.groundedAt(at);
    for(const path of globalThis.HONRO_CORE.geometryPaths(shape)){
      const n=Math.max(2,Math.ceil(path.length*reveal));
      const xyz=path.slice(0,n).map(({x,y})=>{
        const q=this.spatial.toWorld(x,y,0);
        if(!floor)return {...q,z:at.z+baseY};
        const p=this.ground(q.x,q.y,at.z+.75);
        return p&&Math.abs(at.z-p.z)<.75?p:null;
      });
      this.path(xyz,dashed);
    }
  }

  areas(e, time) {
    if(!this.spatial)return;
    const mark=(zone,color)=>{
      const at=zone.worldAnchor??zone.xyz??this.spatial.toWorld(zone.x,zone.y,0);
      if(!valid(at))return;
      const r=zone.radius/this.scale,floor=this.groundedAt(at);
      this.color.setHex(color).multiplyScalar(.63+.09*Math.sin(time*3));
      this.ring(floor??at,r,!!floor,true,48);
      this.color.multiplyScalar(.58);
      this.ring(floor??at,Math.max(.10,r*.91),!!floor,false,40);
      if(zone.kind==='fire')for(let i=-3;i<=3;i++){
        const x=at.x+r*i/4, p=this.ground(x,at.y,at.z+.75);
        if(!p||Math.abs(p.z-at.z)>.75)continue;
        const h=.21+.062*Math.sin(time*5+i);
        this.segment(p,{x:x+.045,y:p.y+.03,z:p.z+h*.50});
        this.segment({x:x+.045,y:p.y+.03,z:p.z+h*.50},{x:x-.02,y:p.y,z:p.z+h});
      }
    };
    for(const zone of e.b.zones??[])mark(zone,zoneColors[zone.kind]??0xe4c791);
    for(const field of e.b.fields??[])mark(field,fieldColors[field.kind]??0x80d8d1);
  }

  // Metres from `at` to the first wall that way, or Infinity inside `far`.
  wallReach(at,angle,far){
    const hit=this.spatial.collision?.sweep(at,{x:at.x+Math.cos(angle)*far,y:at.y+Math.sin(angle)*far,z:at.z},0);
    return hit?hit.t*far:Infinity;
  }

  sheet(a,b,c){
    const vertices=this.sheets.geometry.getAttribute('position');
    if(this.sheetCount+3>vertices.count)return;
    for(const p of [a,b,c])vertices.setXYZ(this.sheetCount++,p.x,p.z,p.y);
  }

  spatialShape(shape,guide,age=0){
    if(!guide&&shape.propagate){
      const plan=wavePlan(shape),elapsed=Math.min(plan.duration,age*worldShapeLife(shape));
      for(const {a,b} of waveSlices(shape,0,elapsed)){
        this.segment(a,b);
        if(shape.kind==='baguaWall'){
          const top=q=>({...q,z:q.z+shape.height});this.path([a,b,top(b),top(a)],false);
          this.sheet(a,b,top(b));this.sheet(a,top(b),top(a));
        }
      }
      if(shape.kind==='tetra'&&elapsed>=plan.faceAt-1e-8)for(const [i,j,k] of tetraFaces)this.sheet(shape.vertices[i],shape.vertices[j],shape.vertices[k]);
      if(shape.kind==='ringShell'&&elapsed>0)for(const lift of [.07,.5,1.3]){
        const r=shape.radius*elapsed/plan.duration,points=spherePoints(shape,r,{floor:at=>this.ground(at.x,at.y,at.z+.2)?.z,lift,steps:36,
          wall:(i,n,far)=>this.wallReach(shape.at,(shape.startAngle??0)+i/n*Math.PI*2,far)});
        for(let i=1;i<points.length;i++)if(points[i-1].open&&points[i].open)this.segment(points[i-1],points[i]);
      }
      if(shape.kind==='arcShell')for(const side of [-1,1]){
        const extent=shape.yaw*elapsed/plan.duration;
        for(const pitch of [-shape.pitch,0,shape.pitch])this.path(Array.from({length:25},(_,i)=>shellPoint(shape,(shape.startAngle??0)+side*extent*i/24,pitch)),false);
      }
      if(shape.kind==='baguaWall'&&elapsed>0){const top={...shape.at,z:shape.at.z+Math.min(shape.height,elapsed*plan.rise)};this.ring(top,shape.radius,false,false,24);this.segment(shape.at,top);}
      return;
    }
    if(shape.kind==='invalid'){
      this.color.set('#bf9e87');
      this.ring(shape.at,.14,false,true,12);
      return;
    }
    if(shape.kind==='slash'){
      const floor=guide?this.ground(shape.at.x,shape.at.y,shape.at.z+.12):null;
      if(guide){if(floor)this.ring(floor,shape.radius,true,true,48);return;}
      this.ring(shape.at,shape.radius,false,false,48);
      if(!guide)this.ring(shape.at,shape.radius*.95,false,false,36,age*Math.PI,Math.PI*1.67);
      return;
    }
    if(shape.kind==='arcShell'||shape.kind==='ringShell'){
      const levels=guide?[-shape.pitch,0,shape.pitch]:[-shape.pitch,-shape.pitch*.5,0,shape.pitch*.5,shape.pitch];
      for(const pitch of levels){
        const n=Math.max(16,Math.ceil(22*shape.yaw));
        const points=Array.from({length:n+1},(_,i)=>shellPoint(shape,shape.yaw*(2*i/n-1),pitch));
        if(guide)for(const [a,b] of projectGroundPath(points,this.spatial.support))this.segment(a,b);
        else this.path(points,false);
      }
      if(shape.kind==='arcShell')for(const yaw of [-shape.yaw,shape.yaw]){
        const points=Array.from({length:13},(_,i)=>shellPoint(shape,yaw,shape.pitch*(2*i/12-1)));
        if(guide)for(const [a,b] of projectGroundPath(points,this.spatial.support))this.segment(a,b);
        else this.path(points,false);
      }
      return;
    }
    if(shape.kind==='skyColumn'){
      const {at,radius,height}=shape,top={...at,z:at.z+height};
      if(guide){
        const floor=this.ground(at.x,at.y,at.z+.12);
        if(floor)this.ring(floor,radius,true,true,48);
        return;
      }
      this.ring(at,radius,false,true,48);
      this.ring(top,radius,false,true,48);
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4,x=at.x+radius*Math.cos(angle),y=at.y+radius*Math.sin(angle);
        this.path([{x,y,z:at.z},{x,y,z:top.z}],true);
      }
      return;
    }
    if(shape.kind==='baguaWall'){
      const {at,vertices,radius,height}=shape,top=q=>({...q,z:q.z+height});
      if(guide){
        const floor=this.ground(at.x,at.y,at.z+.12);
        if(floor)this.ring(floor,radius,true,true,32);
        for(const [i,b] of vertices.entries())
          for(const [a,end] of projectGroundPath([at,b,vertices[(i+1)%8]],this.spatial.support))this.segment(a,end);
        return;
      }
      this.ring(at,radius,false,false,32);
      this.ring(top(at),radius,false,guide,32);
      for(const [i,b] of vertices.entries())for(const a of [at,vertices[(i+1)%8]]){
        this.path([a,b,top(b),top(a)],guide);
        if(!guide){this.sheet(a,b,top(b));this.sheet(a,top(b),top(a));}
      }
      return;
    }
    if(shape.kind==='bladePanel'){
      const v=shape.vertices;
      this.path([...v,v[0]],guide);
      if(!guide){this.sheet(v[0],v[1],v[2]);this.sheet(v[0],v[2],v[3]);}
      return;
    }
    if(shape.kind==='tetra'){
      for(const [i,j] of tetraEdges){
        const a=shape.vertices[i],b=shape.vertices[j];
        this.path([a,b],guide);
        if(!guide){
          const at=(p,z)=>({...p,z:p.z+z});
          this.sheet(at(a,shape.edgeWidth*.16),at(b,shape.edgeWidth*.16),at(b,-shape.edgeWidth*.16));
          this.sheet(at(a,shape.edgeWidth*.16),at(b,-shape.edgeWidth*.16),at(a,-shape.edgeWidth*.16));
        }
      }
      if(!guide)for(const [i,j,k] of tetraFaces)this.sheet(shape.vertices[i],shape.vertices[j],shape.vertices[k]);
      return;
    }
    if(shape.kind==='ricochet'){
      for(const [a,b] of [...(guide?[]:shape.outbound),...shape.returning]){
        this.path([a,b],guide);
        const x=b.x-a.x,y=b.y-a.y,length=Math.hypot(x,y);
        if(length<1e-6)continue;
        const offset=(p,sign)=>({...p,x:p.x-y/length*shape.width*.5*sign,y:p.y+x/length*shape.width*.5*sign});
        if(!guide){
          const a0=offset(a,-1),a1=offset(a,1),b0=offset(b,-1),b1=offset(b,1);
          this.sheet(a0,b0,b1);this.sheet(a0,b1,a1);
        }
      }
    }
  }

  drawEffect(effect,reduced) {
    const {at,to,name,seed,size,growth,passive}=effect, t=Math.min(1,effect.age/effect.life);
    this.color.set(effect.color).multiplyScalar(Math.max(.14,1-t)*(growth?.glow??1));
    if(effect.worldShape){
      if(!this.ink?.shape(effect.worldShape,t,growth,passive,reduced))this.spatialShape(effect.worldShape,false,t);
      return;
    }
    if(effect.shape){this.shape(effect.shape,at,Math.min(1,.15+t*7),false);return;}
    if (to && name==='lightningBolt' && this.ink) {
      const falling=Math.hypot(to.x-at.x,to.y-at.y)<.2,end=falling?{...to,z:this.ground(to.x,to.y,to.z)?.z??to.z}:to;
      skyStrand(this.ink,at,end,seed,effect.age);
      return;
    }
    if (to && (name==='line' || name==='inkLine')) {
      if(this.ink&&growth?.rank>1)this.ink.line([at,to],.022*growth.width,(1-t)*.6*growth.alpha,this.color);
      else this.segment(at,to);
      return;
    }
    const decorative=name==='spark'||name==='inkImpact'||name==='rune';
    const r=Math.min(4,Math.max(.09,size/this.scale)*(decorative?(growth?.size??1):1));
    if(name==='eaterSwallow'||name==='eaterRelease'){
      if(this.ink)for(let i=0;i<4;i++){
        const sweep=i*Math.PI/2,closing=name==='eaterSwallow';
        const points=Array.from({length:11},(_,j)=>{
          const a=sweep+j*.11+t*.45,d=r*(.05+.72*(closing?1-t:t))*(.84+j*.016);
          return {x:at.x+Math.cos(a)*d,y:at.y+Math.sin(a)*d,z:at.z+.09+.53*(closing?t:1-t)*j/10};
        });
        this.ink.line(points,.024,.61*(1-t),this.color,false,f=>Math.sin(Math.PI*f));
      }
      return;
    }
    if (name==='spark' || name==='burst' || name==='inkImpact') {
      const count=name==='spark'?7:12;
      for (let i=0;i<count;i++) {
        const a=i/count*Math.PI*2+seed, dx=Math.cos(a), dy=Math.sin(a);
        const z=at.z+(Math.sin(i*1.7)*.37+.2)*r*t;
        this.segment({x:at.x+dx*r*t*.43,y:at.y+dy*r*t*.43,z},
          {x:at.x+dx*r*(t+.18),y:at.y+dy*r*(t+.18),z:z+.05});
      }
      if (name!=='inkImpact') return;
    }
    const floor=this.ground(at.x,at.y,at.z+.10), grounded=floor&&Math.abs(at.z-floor.z)<.18;
    const center=grounded?floor:at;
    if (name==='slash') {
      this.ring(center,r*(.75+.25*t),false,false,18,seed+t,Math.PI*.85);
    } else this.ring(center,r*(.25+.75*t),!!grounded,name==='rune',28);
  }

  clearEffects(){
    for(const effect of this.effects)effect.glow?.dispose();
    this.effects.length=0;
    this.stakeMarks=new WeakMap();
    this.lodged?.clear();
    this.reactions?.clear();
  }

  hasMajorEffect(b){
    const action=visualAction(b);
    return this.effects.some(effect=>effect.action===action)||!!this.reactions?.shots.some(shot=>shot.action===action);
  }

  update(e, pred, color, dt, time=0, selected, reduced=false, camera, actors, visibleDt=dt,questWisps) {
    if(this.battle&&this.battle!==e.b)this.clearEffects();
    this.battle=e.b;
    const geometry=this.lines.geometry;
    this.vertices=geometry.getAttribute('position');
    this.colors=geometry.getAttribute('color');
    this.count=0;this.sheetCount=0;
    this.ink?.begin(camera);
    for (const model of Object.values(this.models)) model.begin();
    this.bindFlight(e);
    if(this.history&&this.traceBattle!==e.b){
      this.history.clear();this.flightHeadings.clear();this.traceBattle=e.b;
    }
    const step=e.simulationStep??globalThis.HONRO_CORE.STEP;
    for (const shot of e.b.projectiles){
      if(shot.echoDelay)continue;
      if(shot.worldPulse){
        const {shape,elapsed}=shot.worldPulse;
        const growth=vfxProfile(shot.skill,{rank:shot.visualRank??shot.skillRank,enabled:this.growth}),passive=passiveVfxProfile('MP01',shot.visualPassiveRank,this.growth);
        this.drawEffect({worldShape:shape,age:elapsed,life:worldShapeLife(shape),growth,passive,color:shot.color??'#f7f9f0'},reduced);
      }else this.shot(shot,step,actors?.get(shot.owner)?.seoloAnchor,!reduced&&e.waterPass?.get(shot)===true);
    }
    if(this.history){
      this.ribbons.begin();
      const dense=this.history.rows.size>=10;
      for(const row of this.history.visible(dt)){
        this.ribbons.draw(row,dense,reduced);
        const element=flyPalette[row.skill]?.kind;
        if((row.profile.kind==='gourd'||row.profile.kind==='coal')&&element)drawFlightElement(this,element,row,row.fading===0,reduced);
      }
      this.ribbons.finish();
      for(const id of this.flightHeadings.keys())if(!e.b.projectiles.some(p=>p.id===id))this.flightHeadings.delete(id);
    }
    for (const stake of e.b.stakes ?? []) if ((stake.expires??Infinity)>e.b.round) this.stake(e,stake,selected,time);
    if(this.ink)for(const u of e.b.units){
      const screen=u.honroMonsterWindup?.screen;
      if(screen&&!u.dead)this.ink.cordScreen(screen,reduced?0:time);
    }
    this.gleaners.update(e,time,visibleDt,reduced,this.ink);
    if(this.ink)standingArts(this.ink,e,time,reduced,(x,y,z)=>this.ground(x,y,z));
    const marks=this.lodged&&actors?this.lodged.update(e,actors,this.models,this.ink,this.growth,camera,visibleDt,reduced):null;
    for (const model of Object.values(this.models)) model.finish();
    const active=Object.values(this.models).filter(model=>model.count>0);
    this.stats={...marks,ribbons:this.ribbons?.routes??0,trailVertices:this.ribbons?.count??0,
      instances:active.reduce((n,m)=>n+m.count,0),
      materialBatches:active.reduce((n,m)=>n+m.parts.length*Math.ceil(m.count/batchSize),0),
      triangles:active.reduce((n,m)=>n+m.count*m.parts.reduce((t,part)=>t+
        (part.geometry.index?.count??part.geometry.attributes.position.count)/3,0),(this.ribbons?.count??0)/3)};
    for(const effect of this.effects){
      if(effect.drawn)effect.age+=visibleDt;
      effect.drawn=true;
      if(effect.age>=effect.life)effect.glow?.dispose();
      else if(effect.glow){
        const row=this.lodged?.rows.get(effect.contactId);
        if(row?.target&&row.renderAt){
          position(row.renderAt,effect.glow.group.position);
          effect.contactId=undefined;
        }
        effect.glow.update(effect.age,reduced);
      }
      else if(effect.support){
        const u=e.unit(effect.support.receiver);
        if(u&&!u.dead)this.ink.support(e.actorWorld(u),effect.support.kind,this.color.set(effect.support.color),
          effect.age/effect.life,effect.growth);
      }else{
        if(effect.art){effect.art.draw(this.ink,effect,effect.age,effect.growth,reduced);continue;}
        if(effect.worldShape?.kind==='bladeHook')followHook(e,effect.worldShape);
        this.drawEffect(effect,reduced);
      }
    }
    this.effects=this.effects.filter(effect=>effect.age<effect.life);
    this.stats.impactDraws=0;this.stats.impactTriangles=0;
    for(const effect of this.effects)if(effect.glow?.group.visible){
      for(const group of effect.glow.group.children)group.traverseVisible(mesh=>{
        if(!mesh.isMesh)return;
        this.stats.impactDraws++;
        this.stats.impactTriangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
      });
    }
    this.stats.hitParticles=this.reactions?.update(this.ink,visibleDt,reduced)??0;
    if(questWisps)this.ink?.questWisps(questWisps);
    this.ink?.finish();
    this.stats.inkTriangles=(this.ink?.count??0)/3;
    this.areas(e,time);
    this.updateGuide(e,pred,color);
    this.guideRibbon.update(camera,reduced?0:time);this.guideTwin.update(camera,reduced?0:time);
    this.sheets.geometry.setDrawRange(0,this.sheetCount);
    this.sheets.visible=this.sheetCount>0;
    uploadPrefix(this.sheets.geometry.attributes.position,this.sheetCount);
    this.lines.visible=this.count>0;
    geometry.setDrawRange(0,this.count);
    uploadPrefix(this.vertices,this.count);
    uploadPrefix(this.colors,this.count);
  }

  dispose() {
    if(this.flightEngine?.onWorldFlight===this.observeFlight&&this.flightEngine)this.flightEngine.onWorldFlight=undefined;
    this.impactSamples?.traverse(o=>{
      if(o.isMesh){o.material.dispose();o.geometry.dispose();}
    });
    this.ribbons?.dispose();this.history?.clear();
    this.ink?.dispose();
    for (const model of Object.values(this.models)) model.dispose();
    this.guideLines.geometry.dispose();
    this.guideRibbon.dispose();this.guideTwin.dispose();this.bladeGuide.dispose();this.gleaners.dispose();
    this.lines.geometry.dispose();
    this.lines.material.dispose();
    this.guideSheets.geometry.dispose();
    this.sheets.geometry.dispose();this.sheets.material.dispose();
    this.group.removeFromParent();
    this.clearEffects();
  }
}

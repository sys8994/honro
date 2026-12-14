import {hwigyeomBasis,hwigyeomPayload} from './hwigyeom-runtime.mjs';
import {hwigyeomEditor} from './hwigyeom-runtime-view.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {deathGroundOffset} from '../src/actor-geometry.mjs';
import {readMotionPack,checkMotionSource} from '../src/motion-pack.mjs';
import {GLTFLoader, MeshoptDecoder, THREE} from '../characters/world-api.mjs';
import {fieldZoom} from '../src/perspective.mjs';
import {artilleryCameraPitch, artilleryFov, defaultArtilleryArm, tacticalFov, tacticalMapPixelsPerMeter, tacticalPitch} from '../src/tactical-camera.mjs';
import {actorFinish} from '../src/world3d-object-art.mjs';
import {unpackBasis} from './shape.mjs';
import {characterEditor, partBasis} from './character-shape.mjs';
import {EVALUATOR_VERSION, heroes} from './catalog.mjs';
import {V7_ID,V7_DIRECT_ID,V7_WIDE_ID,V7_HASH,v7Basis,v7BasisPayload,v7R1BasisPayload,directBasis,directBasisPayload,wideBasis,wideBasisPayload} from './sodan-v7.mjs';
import {v7CharacterEditor} from './sodan-v7-view.mjs';
import {neutralSodanGlb,F03_ID,F03_HASH,F03_R6_ID,F03_R6_HASH,f03Basis,f03BasisPayload,f03R6Basis,f03R6BasisPayload} from './sodan-f03.mjs';
import {materializeR3,R3_DERIVED_HASH} from './sodan-surface-r3.mjs';
import {softenSodanSkin,SOFT_TONE_HASH} from './sodan-skin-tone.mjs';
import {f03CharacterEditor} from './sodan-f03-view.mjs';
import {seoloRuntimeBasis,seoloRuntimePayload} from './seolo-runtime.mjs';
import {seoloRuntimeEditor} from './seolo-runtime-view.mjs';
import {damheoRuntimeBasis,damheoRuntimePayload} from './damheo-runtime.mjs';
import {dressDamheoStaff} from '../src/damheo-staff.mjs';
import {shapeHwigyeomBlade} from '../src/hwigyeom-blade.mjs';
import {dressSignatureArms} from '../src/signature-arms.mjs';
import {damheoRuntimeEditor} from './damheo-runtime-view.mjs';

const assets = new URL('./', import.meta.url);

async function bytes(url) {
  const response = await fetch(url, {cache: 'no-cache'});
  if (!response.ok) throw new Error(`파일을 열 수 없습니다. ${url.pathname ?? url} (HTTP ${response.status})`);
  return response.arrayBuffer();
}

async function digest(data) {
  if (!globalThis.crypto?.subtle) throw new Error('HTTPS 또는 localhost에서 얼굴 에디터를 열어 주세요.');
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('');
}

export function basisPayload(metadata, binary, faceMetadata, faceBinary) {
  const pieces=[new TextEncoder().encode(EVALUATOR_VERSION),metadata,binary,faceMetadata,faceBinary].filter(Boolean);
  const combined=new Uint8Array(pieces.reduce((length,b)=>length+b.byteLength,0));
  let offset=0;
  for(const piece of pieces){
    combined.set(new Uint8Array(piece),offset);
    offset+=piece.byteLength;
  }
  return combined;
}

let manifestRequest;
async function manifest(){
  manifestRequest??=bytes(new URL('candidates.json',assets)).catch(error=>{manifestRequest=null;throw error;});
  return JSON.parse(new TextDecoder().decode(await manifestRequest));
}

const bases = new Map();
export function loadBasis(id,{legacy=false,mode='f03',seoloLegacy=false,seoloPrior=false,hwigyeomLegacy=false,hwigyeomPrior=false,damheoLegacy=false}={}) {
  if(legacy)mode='legacy';
  const key=id==='damheo'&&damheoLegacy?'damheo-legacy':id==='hwigyeom'&&hwigyeomLegacy?'hwigyeom-legacy':id==='hwigyeom'&&hwigyeomPrior?'hwigyeom-prior':id==='sodan'?`${id}-${mode}`:id==='seolo'&&seoloLegacy?'seolo-legacy':id==='seolo'&&seoloPrior?'seolo-prior':id;
  if (!bases.has(key)) bases.set(key, readBasis(id,mode,seoloLegacy,seoloPrior,hwigyeomLegacy,hwigyeomPrior,damheoLegacy).catch(error=>{bases.delete(key);throw error;}));
  return bases.get(key);
}

async function readBasis(id,mode,seoloLegacy,seoloPrior,hwigyeomLegacy,hwigyeomPrior,damheoLegacy) {
  if(!Object.hasOwn(heroes,id))throw new Error('지원하는 캐릭터가 아닙니다.');
  const models=await manifest();
  const assetInfo=id==='damheo'&&damheoLegacy?models[id].legacy:id==='hwigyeom'&&hwigyeomLegacy?models[id].legacy:id==='hwigyeom'&&hwigyeomPrior?models[id].priorRuntime:id==='seolo'&&seoloLegacy?models[id].legacy:id==='seolo'&&seoloPrior?models[id].priorRuntime:id==='sodan'&&mode==='legacy'?models[id].legacy:
    id==='sodan'&&mode==='v7'?models[id].v7:id==='sodan'&&mode==='r6'?models[id].r6:models[id];
  if(id==='hwigyeom'&&assetInfo.runtime){
    const basis=hwigyeomBasis(assetInfo,await digest(new TextEncoder().encode(hwigyeomPayload(assetInfo))));
    return {basis,assetInfo};
  }
  if(id==='damheo'&&assetInfo.runtime){
    if(assetInfo.evaluatorVersion!==EVALUATOR_VERSION)throw Error('담허 편집기 버전 오류');
    return {basis:damheoRuntimeBasis(assetInfo,await digest(new TextEncoder().encode(damheoRuntimePayload(assetInfo)))),assetInfo};
  }
  if(id==='seolo'&&assetInfo.runtime){
    if(assetInfo.evaluatorVersion!==EVALUATOR_VERSION)throw Error('설오 편집기 버전 오류');
    const basis=seoloRuntimeBasis(assetInfo,await digest(new TextEncoder().encode(seoloRuntimePayload(assetInfo))));
    if(assetInfo.previousDefault){const previous={...assetInfo,...assetInfo.previousDefault,previousDefault:undefined};basis.previousDefault=seoloRuntimeBasis(previous,await digest(new TextEncoder().encode(seoloRuntimePayload(previous))));}
    return {basis,assetInfo};
  }
  if([F03_ID,F03_R6_ID].includes(assetInfo.id)){
    const old=assetInfo.id===F03_R6_ID,hash=old?F03_R6_HASH:F03_HASH;
    if(id!=='sodan'||assetInfo.glbSha256!==hash||assetInfo.sourceSha256!==hash||(!old&&(assetInfo.derivedSha256!==R3_DERIVED_HASH||assetInfo.softToneSha256!==SOFT_TONE_HASH))||assetInfo.evaluatorVersion!==EVALUATOR_VERSION)
      throw Error('소단 얼굴 후보 등록 정보가 잘못되었습니다.');
    return {basis:(old?f03R6Basis:f03Basis)(await digest(new TextEncoder().encode((old?f03R6BasisPayload:f03BasisPayload)()))),assetInfo};
  }
  if([V7_ID,V7_DIRECT_ID,V7_WIDE_ID].includes(assetInfo.id)){
    if(id!=='sodan'||assetInfo.glbSha256!==V7_HASH||assetInfo.sourceSha256!==V7_HASH||assetInfo.evaluatorVersion!==EVALUATOR_VERSION)
      throw Error('소단 V7 후보 등록 정보가 잘못되었습니다.');
    const r2Hash=await digest(new TextEncoder().encode(v7BasisPayload()));
    const r3Hash=await digest(new TextEncoder().encode(directBasisPayload()));
    const basis=assetInfo.id===V7_WIDE_ID?wideBasis(await digest(new TextEncoder().encode(wideBasisPayload()))):assetInfo.id===V7_DIRECT_ID?directBasis(r3Hash):v7Basis(r2Hash);
    basis.r3BasisHash=r3Hash;
    basis.r2BasisHash=r2Hash;
    basis.r1BasisHash=await digest(new TextEncoder().encode(v7R1BasisPayload()));
    return {basis,assetInfo};
  }
  const [metadata, binary, faceMetadata, faceBinary] = await Promise.all([
    bytes(new URL(id+'-parts.json', import.meta.url)), bytes(new URL(id+'-parts.bin', import.meta.url)),
    ...id==='seolo'?[bytes(new URL('seolo-basis.json', import.meta.url)),bytes(new URL('seolo-basis.bin', import.meta.url))]:[]
  ]);
  const decoder = new TextDecoder();
  const data = JSON.parse(decoder.decode(metadata));
  if (assetInfo.evaluatorVersion!==EVALUATOR_VERSION||assetInfo.glbSha256!==data.baseAssetHash||
      assetInfo.sourceSha256!==data.sourceHash||data.characterId!==id||!data.surface)
    throw new Error('편집 후보와 형상 기저의 버전이 다릅니다.');
  const basisHash = await digest(basisPayload(metadata,binary,faceMetadata,faceBinary));
  const oldFace=faceMetadata?unpackBasis(JSON.parse(decoder.decode(faceMetadata)),faceBinary,basisHash):null;
  const basis=partBasis({...data,candidateId:assetInfo.id},binary,basisHash,oldFace);
  return {basis, assetInfo};
}

export async function loadHero(id,options) {
  const {basis, assetInfo} = await loadBasis(id,options);
  // The parameter identity is still R3; the finish is a separate material/closure revision.
  const finished=Boolean(basis.derivedHash&&assetInfo.finishAsset);
  const modelUrl = new URL(finished?assetInfo.finishAsset:assetInfo.asset, assets);
  modelUrl.searchParams.set('v', (finished?assetInfo.finishSha256:assetInfo.glbSha256).slice(0, 12));
  let asset = await bytes(modelUrl);
  if (await digest(asset) !== (finished?assetInfo.finishSha256:basis.baseAssetHash)) throw new Error('받은 GLB의 SHA-256이 기준 모델과 다릅니다.');
  if(finished&&assetInfo.embeddedNeutral){
    asset=neutralSodanGlb(asset).buffer;
    if(await digest(asset)!==assetInfo.neutralSha256)throw Error('소단 편집 원형 해시 불일치');
  }
  if(basis.derivedHash&&!finished){
    asset=materializeR3(asset).buffer;
    if(await digest(asset)!==basis.derivedHash)throw Error('소단 R3 표면 자산 해시 불일치');
    asset=softenSodanSkin(asset).buffer;
    if(await digest(asset)!==SOFT_TONE_HASH)throw Error('소단 피부 재질 자산 해시 불일치');
  }
  const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(asset, assets.href);
  // The game rebuilds Damheo's staff head at load (damheo-staff.mjs); show the same staff.
  if (id === 'damheo') dressDamheoStaff(model.scene);
  // ...and reshapes Hwigyeom's hwando and dresses every hero's worn pieces
  // (hwigyeom-blade.mjs, signature-arms.mjs): the preview shows the game's arms.
  if (id === 'hwigyeom') shapeHwigyeomBlade(model.scene);
  dressSignatureArms(model.scene, id);
  const clips = new Map(model.animations.map(clip => [clip.name, clip]));
  if (clips.size !== model.animations.length || clips.size !== Object.keys(assetInfo.clips).length ||
      Object.entries(assetInfo.clips).some(([name, duration]) => Math.abs((clips.get(name)?.duration ?? -1) - duration) > 1e-4)) {
    throw new Error('출고 GLB와 등록 모션 목록이 일치하지 않습니다.');
  }
  // The game plays a hero's motion pack, not the GLB's own clips (motion-pack.mjs);
  // the pose preview shows what the game shows. The GLB and its export are untouched.
  const catalog=new URL('../assets/characters3d/manifest.json',assets);
  const shipping=JSON.parse(new TextDecoder().decode(await bytes(catalog)))[id];
  const hash=finished?assetInfo.finishSha256:assetInfo.glbSha256;
  // Historical bases retain their own clips. The approved F03 basis has
  // a separate finished GLB, so match the hash before extracting neutral.
  if(shipping?.motion&&shipping.glbSha256===hash){
    const {pack,sha256}=shipping.motion;
    const binary=await bytes(new URL(`${pack}?v=${sha256.slice(0,12)}`,catalog));
    if(await digest(binary)!==sha256)throw Error('출고 모션 파일 해시 불일치');
    const motion=checkMotionSource(readMotionPack(binary),id,shipping);
    return {basis, model, clips:new Map(motion.clips.map(clip=>[clip.name,clip])), height:basis.height, asset};
  }
  return {basis, model, clips, height:basis.height, asset};
}

export const initialCamera = () => ({yaw: 0, pitch: .025, zoom: 1, panX: 0, panY: 0, framing: 'body'});
export const cameraAngles = {
  front: [0, .025], threeQuarter: [Math.PI / 4, .04], side: [Math.PI / 2, .025],
  back: [Math.PI, .025], rest:[.36,.14], part:[0,.025], tactical: [0, tacticalPitch], aim: [Math.PI - .18, artilleryCameraPitch(0)]
};

export function makeViewer(canvas, {basis, model, clips, height, asset}, renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true})) {
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .95;
  const scene = new THREE.Scene();
  scene.add(model.scene);
  if(!basis.v7&&!basis.f03)actorFinish(model.scene, basis.characterId);
  model.scene.traverse(part => { if (part.isSkinnedMesh) part.frustumCulled = false; });
  const head = model.scene.getObjectByName('head');
  const geometry = basis.runtimeHwigyeom?hwigyeomEditor(model,asset):basis.runtimeDamheo?damheoRuntimeEditor(model):basis.runtimeSeolo?seoloRuntimeEditor(model,basis):basis.f03?f03CharacterEditor(model):basis.v7?v7CharacterEditor(model,{direct:!!basis.direct,wide:!!basis.wide}):characterEditor(model,basis);
  const buffers = Array.from({length: 4}, geometry.createBuffer);
  const shown = new Array(4);
  const applied = new Array(4);
  const portrait = new THREE.OrthographicCamera(-1, 1, 1, -1, .05, 100);
  const gameLens = new THREE.PerspectiveCamera(tacticalFov, 1, .05, 100);
  const hemi = new THREE.HemisphereLight(0xeae5dc, 0x797983, 1.72);
  const key = new THREE.DirectionalLight(0xffebe0, 2.05);
  const fill = new THREE.DirectionalLight(0xd8e5ff, .57);
  scene.add(hemi, key, fill);
  const motion = new MotionPose(model.scene, true);
  const target = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  const caps=basis.parts.filter(part=>['hair','knot','hat'].includes(part.role)).map(part=>part.max[2]);
  const bodyTop=Math.max(height,...caps);
  const faceTarget = head.worldToLocal(basis.runtimeHwigyeom||basis.runtimeDamheo||basis.runtimeSeolo||basis.v7||basis.f03?geometry.faceAnchor.clone():new THREE.Vector3(0, (basis.eye.min[2]+basis.eye.max[2])*.5-.025, .048));
  let selected, clipTime;
  function pose(clip, time) {
    selected=clips.get(clip);
    clipTime=Math.min(time,selected.duration);
    motion.seek(selected,clipTime);
    model.scene.position.y=clip==='Death'?deathGroundOffset({partyKind:basis.characterId},clipTime/selected.duration):0;
    scene.updateMatrixWorld(true);
  }

  function draw(cards, variants, view, hidden) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const resolution = Math.min(window.devicePixelRatio || 1, 1.35, 1420 / bounds.width, 1120 / bounds.height);
    const width = Math.max(1, Math.round(resolution * bounds.width));
    const heightPx = Math.max(1, Math.round(resolution * bounds.height));
    if (canvas.width !== width || canvas.height !== heightPx) renderer.setSize(width, heightPx, false);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, heightPx);
    renderer.clear();
    renderer.setScissorTest(true);
    for (const [i, card] of cards.entries()) {
      if (!variants[i]) continue;
      if (shown[i]?.parameters !== variants[i] || shown[i]?.hidden !== hidden) {
        applied[i] = geometry.evaluate(buffers[i], variants[i],hidden);
        shown[i] = {parameters:variants[i],hidden};
      }
      geometry.display(applied[i],motion,selected,clipTime);
      const rect = card.getBoundingClientRect();
      const x = Math.round((rect.left - bounds.left) * width / bounds.width);
      const y = Math.round((bounds.bottom - rect.bottom) * heightPx / bounds.height);
      const w = Math.max(1, Math.round(rect.width * width / bounds.width));
      const h = Math.max(1, Math.round(rect.height * heightPx / bounds.height));
      const aspect = w / h;
      const tactical = view.framing === 'tactical';
      const aimed = view.framing === 'aim';
      const camera = tactical || aimed ? gameLens : portrait;
      let half;
      let distance;
      if (camera === gameLens) {
        camera.fov = tactical ? tacticalFov : artilleryFov;
        camera.aspect = aspect;
        const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const gameDistance = tactical
          ? rect.height / (2 * slope * fieldZoom(rect.width, rect.height).normal * tacticalMapPixelsPerMeter)
          : defaultArtilleryArm;
        distance = gameDistance / view.zoom;
        half = distance * slope;
      } else {
        half = (view.framing === 'face' ? Math.max(.164, .108 / aspect) : view.framing === 'part' ? Math.max(.36,.24/aspect) : Math.max(bodyTop*.5+.15, .67 / aspect)) / view.zoom;
        distance = 8;
        camera.left = -half * aspect;
        camera.right = half * aspect;
        camera.top = half;
        camera.bottom = -half;
      }
      if (view.framing === 'face') head.localToWorld(target.copy(faceTarget));
      else target.set(0, view.framing==='body'?bodyTop*.495:height*(view.framing==='part'?(view.partHeight??.62):.49), 0);
      normal.set(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch));
      right.set(Math.cos(view.yaw), 0, -Math.sin(view.yaw));
      up.crossVectors(normal, right);
      target.addScaledVector(right, view.panX * half).addScaledVector(up, view.panY * half);
      camera.position.copy(target).addScaledVector(normal, distance);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      key.position.copy(normal).multiplyScalar(3).addScaledVector(right, -1.75);
      key.position.y += 2.6;
      fill.position.copy(normal).addScaledVector(right, 2);
      fill.position.y += .55;
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.render(scene, camera);
    }
  }

  return {renderer, draw, pose, check:parameters=>basis.direct?geometry.check(parameters):null, restore() { shown.fill(null); }};
}

import {questGlyphs} from './cte/quest-progress.mjs';
import * as encounterCamera from './encounter-camera.mjs';
import {THREE} from '../characters/world-api.mjs';
import {actorHighlight} from './actor-highlight.mjs';
import {arrivalRadius} from './arrival-radius.mjs';
import {bowPlane} from './body.mjs';
import {drawAttention,drawQuestTargets,questDisplayColor} from './field-signals.mjs';
import {center} from './terrain.mjs';
import {actingFieldUnit,actingMarkerAnchor} from './tactical-camera.mjs';

const maxMarks=512;
const facingOutline=[
  [.47,-.24],[.58,-.245],[.91,-.027],[.78,-.042],
  [.47,.24],[.58,.245],[.91,.027],[.78,.042],
];
const controlledField=(scene,e)=>e.usesHybridAim&&!!scene.playerCanInput;
const aimingNow=(scene,charging=false)=>scene.playerCanInput()&&(charging||scene.aimMode?.());

function facingMark(){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(facingOutline.length*3),3)
    .setUsage(THREE.DynamicDrawUsage));
  const colors=new Float32Array(facingOutline.length*3);
  const bronze=new THREE.Color(0xb58a48),ivory=new THREE.Color(0xffe3a7);
  for(let i=0;i<facingOutline.length;i++)(i%4<2?bronze:ivory).toArray(colors,i*3);
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const mark=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,
    opacity:.83,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  mark.frustumCulled=false;
  mark.visible=false;
  return mark;
}

function turnRing(inner,outer,color){
  const geometry=new THREE.RingGeometry(inner,outer,24).rotateX(-Math.PI/2);
  const points=geometry.getAttribute('position');
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,transparent:true,
    opacity:1,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,polygonOffset:true,
    polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  mesh.userData.ringOffsets=Array.from({length:points.count},(_,i)=>[points.getX(i),points.getZ(i)]);
  mesh.frustumCulled=false;mesh.visible=false;
  return mesh;
}

export class WorldMarks {
  constructor(world,terrain,spatial){
    this.terrain=terrain;
    this.spatial=spatial;
    const geometry=new THREE.BufferGeometry();
    for(const key of ['position','color']){
      geometry.setAttribute(key,new THREE.BufferAttribute(new Float32Array(maxMarks*3),3).setUsage(THREE.DynamicDrawUsage));
    }
    this.ink=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({vertexColors:true,toneMapped:false}));
    this.ink.frustumCulled=false;
    this.color=new THREE.Color();
    this.questBounds=new Map();
    this.facing=facingMark();
    this.turnOutline=turnRing(.481,.53,0x24251e);
    this.turnOutline.material.opacity=.28;
    this.turnHighlight=actorHighlight();
    this.speakerHighlight=actorHighlight('speaker');
    this.turnOutline.renderOrder=20;this.turnHighlight.renderOrder=21;
    world.add(this.ink,this.facing,this.turnOutline,this.turnHighlight,this.speakerHighlight);
  }
  dispose(){
    for(const mesh of [this.ink,this.facing,this.turnOutline,this.turnHighlight,this.speakerHighlight]){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
    }
  }
  updateFacing(scene,e){
    const mark=this.facing,active=e.active;
    mark.visible=false;
    if(!active||active.side!==0||active.summoned||active.enthrall||active.airborne||
        !controlledField(scene,e)||!scene.playerCanInput()||scene.aimMode?.())return;
    const foot=e.actorWorld(active),angle=-(active.angle||0)*Math.PI/180;
    const previous=this.facingPose,version=e.b.sceneVersion,waterfall=e.b.honroState?.waterfallSight;
    if(previous?.actor===active&&previous.angle===angle&&previous.version===version&&previous.waterfall===waterfall&&
        previous.x===foot.x&&previous.y===foot.y&&previous.z===foot.z){
      mark.visible=previous.supported;
      return;
    }
    const pose=this.facingPose={...foot,angle,actor:active,version,waterfall,supported:false};
    const dx=Math.cos(angle),dy=Math.sin(angle);
    const sample=(forward,lateral)=>{
      const floor=this.spatial.support(foot.x+dx*forward-dy*lateral,foot.y+dy*forward+dx*lateral,foot.z+.18);
      return floor?.landable&&Math.abs(floor.z-foot.z)<.18?floor:null;
    };
    const ahead=sample(.90,0);
    if(!ahead||e.sweepTerrain({...foot,z:foot.z+.13},{...ahead,z:ahead.z+.13}))return;
    const points=mark.geometry.getAttribute('position');
    for(let i=0;i<facingOutline.length;i++){
      const floor=sample(...facingOutline[i]);
      if(!floor)return;
      points.setXYZ(i,floor.x,floor.z+.029,floor.y);
    }
    points.needsUpdate=true;
    mark.visible=pose.supported=true;
  }
  updateTurnMarker(scene,e,actors,time){
    const bark=document.querySelector('#banter[data-live-speaker]:not([hidden])');
    const speaker=!scene.cutscene?.composed&&actors.get(scene.cutscene?.speakerId??bark?.dataset.liveSpeaker);
    this.speakerHighlight.visible=!!speaker;
    if(speaker){
      const {x,y,z}=speaker.renderFoot;
      this.speakerHighlight.position.set(x,y+.047,z);
      this.speakerHighlight.scale.setScalar(Math.max(1,speaker.body.rx/40/.45));
    }
    const actor=actingFieldUnit(e),entry=actors.get(actor?.id);
    const meshes=[this.turnOutline,this.turnHighlight];
    const visible=!!entry&&!actor.dead&&actor.hp>0&&e.playerSpiritVisible(actor)&&!scene.cutscene&&!scene.storyFrozen&&
      !['won','lost','transition'].includes(e.b.phase);
    for(const mesh of meshes)mesh.visible=visible;
    if(!visible)return;
    const {x,y,z}=entry.renderFoot,floor=this.spatial.support(x,z,y+.04);
    if(!floor){for(const mesh of meshes)mesh.visible=false;return;}
    const radius=Math.max(1,entry.body.rx/40/.45);
    const key=[actor.id,x,z,floor.z,radius,e.b.sceneVersion];
    if(!this.turnPose||key.some((value,i)=>value!==this.turnPose[i])){
      this.turnPose=key;
      for(const mesh of meshes){
        const points=mesh.geometry.getAttribute('position');
        for(const [i,[dx,dy]] of mesh.userData.ringOffsets.entries()){
          const sx=x+dx*radius,sy=z+dy*radius;
          const support=this.spatial.support(sx,sy,floor.z+.35);
          points.setXYZ(i,sx,(support?.z??floor.z)+.045,sy);
        }
        points.needsUpdate=true;
      }
    }
    this.turnHighlight.material.opacity=.49+.035*Math.sin(time*2);
  }
  update(scene,e,actors,time){
    if(e.flow){
      this.facing.visible=this.ink.visible=this.turnOutline.visible=this.turnHighlight.visible=this.speakerHighlight.visible=false;
      return;
    }
    this.updateFacing(scene,e);
    this.updateTurnMarker(scene,e,actors,time);
    const g=this.ink.geometry,xyz=g.getAttribute('position'),colors=g.getAttribute('color'),terrain=this.terrain;
    let count=0;
    const point=(x,y)=>{
      const q=terrain.position(x,y,.035);
      xyz.setXYZ(count,q.x,q.y,q.z);
      colors.setXYZ(count++,this.color.r,this.color.g,this.color.b);
    };
    const wPoint=(x,y,z)=>{
      xyz.setXYZ(count,x,z,y);
      colors.setXYZ(count++,this.color.r,this.color.g,this.color.b);
    };
    const wSegment=(a,b)=>{
      if(!a||!b||count+1>=maxMarks)return;
      wPoint(a.x,a.y,a.z);wPoint(b.x,b.y,b.z);
    };
    const questFloor=(x,y,foot)=>{
      const floor=this.spatial.support(x,y,foot.z+.32,face=>face.landable&&(!foot.surfaceId||face.surfaceId===foot.surfaceId));
      return floor&&Math.abs(floor.z-foot.z)<.42?{x,y,z:floor.z+.065}:null;
    };
    const questBoundary=(foot,mark,radius)=>{
      const cache=this.questBounds;
      let row=cache.get(mark.id);
      if(!row||row.x!==foot.x||row.y!==foot.y||row.z!==foot.z||row.surface!==foot.surfaceId||row.radius!==radius){
        const points=[];
        for(let i=0;i<4;i++)for(let j=0;j<=5;j++){
          const a=i*Math.PI/2+.17+j*.245;
          points.push(questFloor(foot.x+radius*Math.cos(a),foot.y+radius*Math.sin(a),foot));
        }
        row={x:foot.x,y:foot.y,z:foot.z,surface:foot.surfaceId,radius,points};
        if(cache.size>=8&&!cache.has(mark.id))cache.clear();
        cache.set(mark.id,row);
      }
      for(let i=1;i<row.points.length;i++)if(i%6)wSegment(row.points[i-1],row.points[i]);
    };
    const ring=(m,r,color)=>{
      this.color.setHex(color);
      for(let i=0;i<4;i++)for(let j=0;j<5&&count+1<maxMarks;j++){
        const a=i*Math.PI/2+.18+j*.184, b=a+.184;
        point(m.x+r*Math.cos(a),m.y+r*Math.sin(a));
        point(m.x+r*Math.cos(b),m.y+r*Math.sin(b));
      }
    };
    const groundMark=(at,r,angle,color,form)=>{
      if(!this.spatial)return;
      let last;
      this.color.setHex(color);
      const steps=form==='heading'?4:32;
      for(let j=0;j<=steps;j++){
        const a=angle+j*Math.PI/16,x=at.x+r*Math.cos(a),y=at.y+r*Math.sin(a);
        const floor=this.spatial.support(x,y,at.z+.20);
        const next=floor?.landable&&Math.abs(floor.z-at.z)<.20?{x,y,z:floor.z+.045}:null;
        if(last&&next&&(form!=='segments'||j%8>0&&j%8<=5)&&count+1<maxMarks){
          for(const q of [last,next]){
            xyz.setXYZ(count,q.x,q.z,q.y);
            colors.setXYZ(count++,this.color.r,this.color.g,this.color.b);
          }
        }
        last=next;
      }
    };
    if(e.enemyGroup?.solo===false&&!scene.cutscene&&!scene.storyFrozen){
      for(const a of e.b.enemyTurn.actions){
        const u=e.unit(a.owner);
        if(a.state!=='done'&&u&&!u.dead)groundMark(e.actorWorld(u),.48,0,0xcbb589,'segments');
      }
    }
    const active=e.active,path=active?.tvPath??[];
    for(const m of scene.cutscene?[]:scene.activeTargets??[]){
      if(m.questRole)continue;
      const arrival=['exit','reach','route'].includes(m.kind);
      ring(m,arrival?(m.arrivalRadius??arrivalRadius(m.radius??120)):m.radius??43+Math.sin(time*2)*3,
        m.kind==='hostile'?0xd59b83:0xead097);
    }
    let blockers=0;
    for(const {mark,visible,foot} of scene.questFrame??[]){
      if(!visible||mark.questRole==='blocker'&&blockers++>=3)continue;
      this.color.setStyle(questDisplayColor(scene,mark.questRole,mark.primary));
      const radius=mark.arrivalRadius??(mark.questRole==='witness'?mark.radius:undefined);
      if(radius&&(!mark.unitId||mark.arrivalRadius)){
        questBoundary(foot,mark,radius/this.spatial.scale);
      }else{
        const scale=mark.primary?.57:mark.questRole==='blocker'?.32:.43;
        let last=null;
        for(const point of questGlyphs[mark.questRole]){
          const next=point&&{x:foot.x+point[0]*scale,y:foot.y+point[1]*scale,z:foot.z+.095};
          wSegment(last,next);last=next;
        }
        if(mark.primary&&['object','ritual','destructible','protect'].includes(mark.questRole)){
          for(const side of [-1,1]){
            const corner={x:foot.x+side*scale,y:foot.y-side*scale,z:foot.z+.095};
            const cap={...corner,z:corner.z+.18};
            wSegment(corner,cap);
            wSegment(cap,{...cap,x:cap.x-side*.16});
          }
        }
      }
    }
    if(scene.questDirection){
      const {from,angle}=scene.questDirection;
      const sin=Math.sin(angle),cos=Math.cos(angle);
      const point=(x,y)=>questFloor(from.x+x*cos-y*sin,from.y+x*sin+y*cos,from);
      this.color.setHex(scene.questHighContrast?0xfff2ab:scene.questResonance?0xb9e4df:0xd8b975);
      const tip=point(1.59,0),base=point(1.16,0);
      const left=point(1.34,-.145),right=point(1.34,.145);
      wSegment(base,left);wSegment(left,tip);wSegment(tip,right);wSegment(right,base);
    }
    if(active&&active.id===actingFieldUnit(e)?.id&&active.side===0&&!scene.cutscene&&!scene.storyFrozen){
      const at=center(active);
      if(scene.aimMode?.()&&e.usesWorldCombat){
        const base=e.actorWorld(active),heading=-(active.angle||0)*Math.PI/180;
        groundMark(base,.43,heading-.49,0xe1ca96,'segments');
        groundMark(base,.52,heading-Math.PI/8,0xf1dab0,'heading');
      }
      if(path.length){
        this.color.setHex(0xa4d8ae);
        let last=at;
        for(const p of path){
          if(count+1>=maxMarks)break;
          for(let i=0,n=Math.max(1,Math.ceil(Math.hypot(p.x-last.x,p.y-last.y)/34));i<n&&count+1<maxMarks;i++){
            const a=i/n,b=(i+.52)/n;
            point(last.x+(p.x-last.x)*a,last.y+(p.y-last.y)*a);
            point(last.x+(p.x-last.x)*b,last.y+(p.y-last.y)*b);
          }
          last=p;
        }
      }
    }
    g.setDrawRange(0,count);
    this.ink.visible=count>0;
    if(count)for(const attr of [xyz,colors]){
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,count*3);
      attr.needsUpdate=true;
    }
  }
}

// Non-flight signature art retains the vector painter. Spatial rays, impact
// effects and trajectory marks live in the Three scene and have a depth test.
function plane(scene,x,y,height=0,xyz){
  const at=xyz??scene.pointXYZ(x,y,height);
  const d=1/scene.lastEngine.combat3d.scale,p=scene.screenXYZ(at);
  if(p.depth<=.08)return null;
  const px=scene.screenXYZ({...at,x:at.x+d}),py=scene.screenXYZ({...at,y:at.y+d});
  const ax=px.x-p.x,ay=px.y-p.y,bx=py.x-p.x,by=py.y-p.y;
  return [ax,ay,bx,by,p.x-ax*x-bx*y,p.y-ay*x-by*y];
}
const hiddenEffect=[0,0,0,0,-100,-100];
export function worldAimPreview(scene,e,input,paused=false,presentedLaunch){
  const {skill,guidePower:targetPower,angle,elevation,aiming,charging}=input;
  const active=e.active,b=e.b;
  const field=controlledField(scene,e),requested=charging||aiming;
  if(!active||active.retreat||!skill||skill.passive||paused||scene.cutscene||scene.storyFrozen||!e.canAct()||
    (b.phase!=='aim'||b.side!==0)||
    (field?!scene.playerCanInput()||!requested:!requested&&(e.keyboardWalker===active||active.tvPath?.length))){
    scene.xyzPreview=null;
    return scene.pred=null;
  }
  const spec=e.castSpecification?.(active,skill,targetPower);
  // Compare exact primitives in reusable storage. Serializing every actor's
  // shape and velocity dominated repeated cache hits on a crowded field.
  const actors=scene.aimActors??=[];
  const mutable=scene.aimObjects??=[];
  let i=0,j=0,changed=false;
  function sample(value){
    if(actors[i]!==value){actors[i]=value;changed=true;}
    i++;
  }
  for(const u of b.units){
    sample(u.id);sample(u.x);sample(u.y);sample(u.h);sample(u.r);sample(u.hp);sample(u.shield);
    sample(u.dead);sample(u.side);sample(u.airborne);sample(u.groundedByPull);sample(u.honroVariant);
    sample(u.honroType);sample(u.enthrall);sample(u.bound);sample(u.summonKind);sample(u.summonFloating);
    sample(u.eaterCapturedBy);sample(u.honroMonsterState?.mergedInto);sample(u.honroMonsterState?.merge?.length);
    sample(u.facing);sample(u.tvHeading?.x);sample(u.tvHeading?.y);sample(u.focus);
    sample(u.spiritHidden);sample(u.manifested);sample(u.revealSpiritToParty);
    const body=u.hpx,pos=body?.position,v=body?.velocity,goal=body?.target;
    sample(pos?.x);sample(pos?.y);sample(pos?.z);sample(v?.x);sample(v?.y);sample(v?.z);
    sample(goal?.x);sample(goal?.y);sample(goal?.z);sample(body?.recoil);sample(body?.mergedMass);
    sample(u.tvCteActorScale);sample(u.tvCteActorRotation);sample(u.tvCteAirZ);
    mutable[j++]=u.existenceShift;mutable[j++]=u.slowed;mutable[j++]=u.summonXYZ;
    mutable[j++]=body?.pull;mutable[j++]=body?.shift;
    if(e.combat3d.cte)mutable[j++]=u.tvCteSupport;
  }
  if(i!==actors.length){changed=true;actors.length=i;}
  mutable.length=j;
  // Save time only when the simulator inputs are the same. Moving a cached
  // XY guide would place its XYZ contact on the wrong side of a ledge.
  const key=JSON.stringify([b.shot,b.round,b.active,b.rng,b.sceneVersion,b.wind,b.physics?.revision,b.honroState?.waterfallSight,b.honroJourney?.flags,e.simulationStep,
    mutable,b.hpxWinds,b.fields,b.drafts,b.stakes,b.zones,active.ranks,active.tune,active.equipmentIds,active.equipment,
    skill.id,skill.air,skill.air?.spin&&active.airSpin,angle,elevation,targetPower,spec,e.inspectWorldImpact,presentedLaunch?.xyz,presentedLaunch?.axis]);
  if(changed||scene.xyzPreview?.battle!==b||scene.xyzPreview.key!==key){
    const prediction=e.predict(active,skill,angle,targetPower,undefined,true,false,elevation,spec,presentedLaunch);
    const identifiable=id=>{const u=e.unit(id);return !u||e.playerSpiritVisible(u);};
    for(const key of ['affected','highlighted'])if(prediction[key])prediction[key]=prediction[key].filter(identifiable);
    if(prediction.unit&&!identifiable(prediction.unit))delete prediction.unit;
    prediction.insufficientFocus=!e.canAfford(skill,active,targetPower);
    prediction.castSpec=spec;
    let wind;
    if (skill.wind && prediction.spatialShape?.kind !== 'meleeSector') {
      const origin = prediction.points?.[0] ?? prediction;
      const input = {...origin,wind:skill.wind,gravityScale:skill.gravity??1,skill:skill.id,mode:skill.mode};
      const policy = e.worldLaunchModel(active,skill,true,spec).policy;
      const {acceleration} = e.worldForces(input,policy);
      const scale = e.combat3d.scale;
      wind = {x:acceleration.x*scale,y:acceleration.y*scale};
    }
    scene.xyzPreview={battle:b,key,prediction,power:targetPower,angle,elevation,wind};
  }
  return scene.pred=scene.xyzPreview.prediction;
}
// Read only the committed footprint. Moving the target, changing the camera,
// muting audio or skipping a render cannot move or acknowledge an attack.
function drawEffectWarnings(scene,e,ui,lens,occupied){
  const scale=e.combat3d.scale;
  for(const owner of e.b.units){
    const trap=owner.knotTrap;
    const c=owner.enemyEffectCast??owner.honroMonsterWindup??(trap&&{...trap,label:'남은 매듭',origin:trap.impact});
    const linked=c?.linked&&e.unit(c.linked);
    const at=c?.impact.xyz;
    if(!at||owner.dead)continue;
    const r=c.radius/scale,p=scene.encounterScreen(at),cover=scene.encounterCover();
    const wind=c.skill==='HWD02'||c.move==='push',lane=c.shape==='lane'&&c.origin.xyz;
    const color=c.shape==='repair'?'#a9e5ce':wind||lane?'#ffbc82':c.kind?'#ffd794':'#edb7ff';
    const dx=at.x-c.origin.xyz?.x,dy=at.y-c.origin.xyz?.y;
    const bearing=Number.isFinite(dx+dy)?Math.atan2(dy,dx):c.direction<0?Math.PI:0;
    const project=(angle,d,from=at)=>scene.screenXYZ({x:from.x+Math.cos(angle)*d,y:from.y+Math.sin(angle)*d,
      z:(from===lane?c.origin.footZ:c.impact.footZ)??from.z});
    ui.save();
    ui.beginPath();
    let prior;
    const steps=lane?34:32;
    for(let i=0;i<=steps;i++){
      const from=lane&&i>16&&i<34?lane:at;
      const arc=lane?bearing-Math.PI/2+(i>16?i-1:i)*Math.PI/16:i*Math.PI/16;
      const v=project(arc,r,from);
      if(v.depth>.1){
        if(prior?.depth>.1)ui.lineTo(v.x,v.y);else ui.moveTo(v.x,v.y);
      }
      prior=v;
    }
    if(c.move==='fall'){
      // Dust drifting towards the locked landing point, visible while muted.
      for(let i=0;i<5;i++){
        const angle=i*2.4,h=(i*.37+(e.b.hpxClock?.time??0)*.8)%1;
        const dust={x:at.x+Math.cos(angle)*r*.58,y:at.y+Math.sin(angle)*r*.58,z:at.z+.85-h};
        const a=scene.screenXYZ(dust),b=scene.screenXYZ({...dust,z:dust.z+.11});
        if(a.depth>.1&&b.depth>.1){ui.moveTo(a.x,a.y);ui.lineTo(b.x,b.y);}
      }
    }
    if(linked&&c.origin.xyz){
      const start=scene.screenXYZ(c.origin.xyz),end=scene.screenXYZ(e.worldEffectPoint(linked));
      if(start.depth>.1&&end.depth>.1){ui.moveTo(start.x,start.y);ui.lineTo(end.x,end.y);}
    }
    if(wind||lane){
      const a=lane?project(bearing,0,lane):project(bearing,-r),b=project(bearing,r);
      if(a.depth>.1&&b.depth>.1){
        ui.moveTo(a.x,a.y);ui.lineTo(b.x,b.y);
        for(const side of [-1,1]){
          const wing=project(bearing+.31*side,r*.56);
          if(wing.depth>.1){ui.moveTo(b.x,b.y);ui.lineTo(wing.x,wing.y);}
        }
      }
    }
    ui.strokeStyle='#271726';ui.lineWidth=4;ui.stroke();
    ui.strokeStyle=color;ui.lineWidth=2;ui.stroke();
    const on=p.depth>.1&&p.x>24&&p.x<lens.w-24&&p.y>70&&p.y<lens.h-30&&
      !cover.some(v=>p.x>=v.left&&p.x<=v.right&&p.y>=v.top&&p.y<=v.bottom);
    const edge=!on&&encounterCamera.encounterEdge(p,lens.w,lens.h,cover,occupied);
    const direction=['동','남동','남','남서','서','북서','북','북동'][(Math.round(bearing*4/Math.PI)+8)%8];
    const name=c.label??globalThis.HONRO_CORE.SKILLS[c.skill].name;
    const title=c.move==='repair'||c.move==='merge'?name+' · 연결 · 다음 적 턴':name+(wind||lane?' '+direction+'쪽'+(wind?' 밀기':''):'')+' · '+(lane?'폭 '+(2*r).toFixed(1):'반경 '+r.toFixed(1))+(trap&&c.label==='남은 매듭'?'m · 이번 턴':'m · 다음 적 턴');
    ui.font='bold 12px sans-serif';ui.textAlign='center';
    const half=Math.min(lens.w/2-14,Math.ceil(ui.measureText(title).width/2)+8);
    const x=Math.min(lens.w-half-10,Math.max(half+10,on?p.x:edge?.x??lens.w/2));
    const base=on?p.y-115:edge?.y??104;
    const valid=y=>y>30&&y<lens.h-26&&!cover.some(v=>x+half>v.left&&x-half<v.right&&y+23>v.top&&y-23<v.bottom)&&
      !occupied.some(v=>Math.abs(v.x-x)<half+(v.half??40)&&Math.abs(v.y-y)<48);
    const y=[base,base-50,base+50,base-100,base+100,106,156].find(valid)??106;
    occupied.push({x,y,half});
    ui.fillStyle='#211820d9';ui.fillRect(x-half,y-11,half*2,22);
    ui.fillStyle=color;ui.fillText(title,x,y+4,half*2-10);
    if(!on){
      const angle=edge?.angle??Math.atan2(p.depth>.1?p.y-lens.h/2:p.down,p.depth>.1?p.x-lens.w/2:p.right);
      ui.translate(x,y);ui.rotate(angle);
      const d=Math.min(half/Math.abs(Math.cos(angle)),11/Math.abs(Math.sin(angle)));
      ui.beginPath();ui.moveTo(d+9,0);ui.lineTo(d,-6);ui.lineTo(d,6);ui.fill();
    }
    ui.restore();
  }
}

export function drawWorldOverlay(scene,e,ui,lens,projection,actors,selected,power,charging,time,effectDt){
  const C=globalThis.HONRO_CORE,b=e.b,active=e.active,fx=scene.arcFx,skill=C.SKILLS[selected];
  if(e.flow)return;
  if(scene.pred?.insufficientFocus){
    ui.save();ui.font=globalThis.HonroTopview?.canvasFont?.('label','14px serif')??'14px serif';
    ui.textAlign='center';ui.fillStyle='#df9b91';ui.strokeStyle='#211a1a';ui.lineWidth=3;
    const y=Math.max(72,Math.min(lens.h*.64,(scene.uiMarkerBounds?.top??lens.h)-30));
    ui.strokeText('기력이 부족합니다',lens.w/2,y);ui.fillText('기력이 부족합니다',lens.w/2,y);ui.restore();
  }
  const life=scene.pred?.castSpec?.life;
  if(life&&!scene.pred.insufficientFocus&&(life.hp||life.substituteKi)){
    ui.save();ui.font=globalThis.HonroTopview?.canvasFont?.('label','12px serif')??'12px serif';
    ui.textAlign='center';ui.fillStyle='#e9b9ae';ui.strokeStyle='#251917';ui.lineWidth=3;
    const y=Math.max(115,Math.min(lens.h*.67,(scene.uiMarkerBounds?.top??lens.h)-34));
    const label='시전 비용 · 체력 '+life.hp+(life.substituteKi?' · 대납 기력 '+life.substituteKi:'');
    ui.strokeText(label,lens.w/2,y);ui.fillText(label,lens.w/2,y);ui.restore();
  }
  const cues=encounterCamera.encounterCues?.(scene,e,performance.now())??[],occupied=[];
  const labels={direction:'교전',contact:'접촉',terrain:'지형 충돌',end:'탄 종료',
    landing:'착지 충돌',death:'쓰러짐',fall:'추락',push:'밀려남'};
  for(const cue of cues){
    if(cue.u&&!e.playerSpiritVisible(cue.u))continue;
    const world=cue.u?{...cue.world,z:cue.world.z+.9}:cue.world;
    const p=scene.encounterScreen(world),cover=scene.encounterCover();
    const offscreen=p.depth<=.1||p.x<lens.w*.09||p.x>lens.w*.91||p.y<lens.h*.09||p.y>lens.h*.91||
      cover.some(r=>p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom);
    if(cue.kind!=='direction'&&!offscreen&&!cue.occluded)continue;
    const edge=encounterCamera.encounterEdge(p,lens.w,lens.h,cover,occupied);
    if(!edge)continue;
    occupied.push(edge);
    const name=labels[cue.outcome??cue.kind];
    const amount=cue.damage>0?String(Math.round(cue.damage)):'';
    const label=[name,amount].filter(Boolean).join(' ');
    if(!label)continue;
    const right=edge.x>lens.w/2;
    ui.save();ui.translate(edge.x,edge.y);
    ui.font='600 12px sans-serif';ui.textAlign=right?'right':'left';ui.lineWidth=3;
    ui.strokeStyle='#211a1a';ui.fillStyle=cue.kind==='direction'?'#eed7a1':'#ffc49d';
    ui.strokeText(label,right?-10:10,4);ui.fillText(label,right?-10:10,4);
    ui.rotate(edge.angle);ui.beginPath();
    ui.moveTo(7,0);ui.lineTo(-4,-4);ui.lineTo(-4,4);ui.closePath();
    ui.stroke();ui.fill();ui.restore();
    if(occupied.length>=4)break;
  }
  const acting=e.enemyGroup?.solo===false
    ? b.enemyTurn.actions.filter(action=>action.state!=='done').map(action=>e.unit(action.owner))
    : [actingFieldUnit(e)];
  if(!scene.cutscene&&!scene.storyFrozen){
    const liveCard=document.querySelector('#banter:not([hidden]) .story-bark-card');
    const notice=scene.questNotice?.hidden===false?scene.questNotice:null;
    const seal=lens.w<=620&&scene.questSeal?.hidden===false?scene.questSeal:null;
    const now=performance.now(),prior=scene.actingMarkerCover;
    if(!prior||prior.w!==lens.w||prior.h!==lens.h||prior.liveCard!==liveCard||prior.notice!==notice||prior.seal!==seal||now-prior.at>500){
      const base=scene.canvas.getBoundingClientRect();
      const nodes=[...document.querySelectorAll('.battle-head > *,.ui4-pad,.ui4-party,.ui4-turn,.training-tools,.minimap-dock,#equipment-acquired:not([hidden]),#equipment-pending-battle:not([hidden])')];
      if(liveCard)nodes.push(liveCard);
      if(notice)nodes.push(notice);
      if(seal)nodes.push(seal);
      const measured=nodes=>nodes.map(node=>node.getBoundingClientRect()).filter(r=>r.width&&r.height)
        .map(r=>({left:r.left-base.left,right:r.right-base.left,top:r.top-base.top,bottom:r.bottom-base.top}));
      const rects=measured(nodes).filter(r=>r.top<lens.h*.5||r.left<lens.w*.25);
      // Small pieces that only the words to a goal have to keep clear of.
      const small=measured([...document.querySelectorAll('.ui4-actions,.ui4-actions kbd,.ui4-pad kbd,.ui1-hint,.tv-wind,.tv-camera-reset,.status-trigger')]);
      // The cord of the turn's plate is painted below its box.
      const plate=document.querySelector('.ui4-turn'),cord=plate?parseFloat(getComputedStyle(plate,'::before').height):0;
      for(const {left,right,top} of cord>0?measured([plate]):[])small.push({left:(left+right)/2-12,right:(left+right)/2+12,top,bottom:top+cord});
      scene.actingMarkerCover={w:lens.w,h:lens.h,at:now,liveCard,notice,seal,rects,small};
    }
  }
  if(!scene.cutscene&&!scene.storyFrozen&&!['won','lost','transition'].includes(b.phase))for(const u of acting){
    const actingEntry=actors.get(u?.id);
    if(!actingEntry||u.dead||u.hp<=0||!e.playerSpiritVisible(u))continue;
    const {renderFoot:p,body}=actingEntry;
    const head=scene.screenXYZ({x:p.x,y:p.z,z:p.y+body.size/40+.3});
    const foot=scene.screenXYZ({x:p.x,y:p.z,z:p.y});
    const marker=actingMarkerAnchor(head,foot,lens.w,lens.h,scene.actingMarkerCover.rects);
    if(marker){
      ui.save();ui.translate(marker.x,marker.y);ui.globalAlpha=.76;
      ui.lineJoin='round';ui.lineWidth=4;ui.strokeStyle='#171b16';ui.fillStyle='#cbb589';
      ui.beginPath();ui.moveTo(-7,-30);ui.lineTo(7,-30);ui.lineTo(7,-18);
      ui.lineTo(14,-18);ui.lineTo(0,-2);ui.lineTo(-14,-18);ui.lineTo(-7,-18);ui.closePath();
      ui.stroke();ui.fill();ui.restore();
    }
  }
  const bark=document.querySelector('#banter[data-live-speaker]:not([hidden])');
  const speaker=!scene.cutscene?.composed&&actors.get(scene.cutscene?.speakerId??bark?.dataset.liveSpeaker);
  if(speaker){
    const {x,y,z}=speaker.renderFoot;
    const head=scene.screenXYZ({x,y:z,z:y+speaker.body.size/40+.3});
    if(head.depth>.1){
      ui.save();ui.translate(head.x,head.y);
      ui.beginPath();ui.moveTo(-7,-8);ui.lineTo(0,1);ui.lineTo(7,-8);ui.lineTo(0,-5);ui.closePath();
      ui.lineWidth=3;ui.strokeStyle='#28251e';ui.fillStyle='#eed7a1';ui.stroke();ui.fill();ui.restore();
    }
  }
  const healthAlpha=scene.hudEntryAt===undefined?1:THREE.MathUtils.clamp((performance.now()-scene.hudEntryAt)/500,0,1);
  ui.save();ui.globalAlpha*=healthAlpha;
  for(const entry of scene.cutscene?[]:actors.values()){
    const {u,body,renderFoot}=entry;
    if(u.dead||u.hp<=0||u.honroVisualOnly||u.honroSheltered||!e.playerSpiritVisible(u))continue;
    const head=scene.screenXYZ({x:renderFoot.x,y:renderFoot.z,z:renderFoot.y+(body.size+6)/40});
    if(head.depth<=.1||head.x<-35||head.x>lens.w+35||head.y<-10||head.y>lens.h)continue;
    if(!(scene.questActorVisibility?.get(u.id)??scene.actorVisible(entry)))continue;
    const w=Math.max(15,30*Math.min(1.65,head.scale));
    // A dark keyline keeps the bar readable over bright ground and water.
    ui.fillStyle='#0f1512e8';ui.fillRect(head.x-w/2-1,head.y-1,w+2,6);
    const strikeCount=scene.pred?.spatialHits?.[u.id]??0;
    if(strikeCount>0&&scene.pred?.spatialShape?.kind==='ricochet'){
      ui.save();ui.fillStyle='#e5d7b3';ui.textAlign='center';ui.font=globalThis.HonroTopview?.canvasFont?.('micro','11px serif')??'11px serif';
      ui.fillText(strikeCount+'×',head.x,head.y-4);ui.restore();
    }
    // Companions green, allies amber, enemies a saturated red: three hues
    // that stay apart at a glance and for common colour-vision differences.
    ui.fillStyle=u.side===0?'#7fd06a':u.side===2||u.honroAlly?'#f0c23c':'#e0403a';
    ui.fillRect(head.x-w/2,head.y,w*Math.max(0,u.hp/u.maxHp),4);
  }
  ui.restore();
  if(!scene.cutscene)drawAttention(scene,e,ui,ui,lens,projection,time,true);
  if(!scene.cutscene)drawQuestTargets(scene,ui,lens,charging||scene.aimMode?.(),occupied);
  if(!scene.cutscene)drawEffectWarnings(scene,e,ui,lens,occupied);
  if(fx){
    fx.time=scene.time;
    fx.scale=scene.scale;
  }
  for(const stake of scene.cutscene?[]:b.stakes??[]){
    if((stake.expires??Infinity)<=b.round)continue;
    const point=stake.xyz??scene.pointXYZ(stake.x,stake.y);
    const p=scene.screenXYZ({...point,z:point.z+.87});
    if(p.depth<=.1||p.x<0||p.x>lens.w||p.y<0||p.y>lens.h)continue;
    const remaining=stake.expires!==undefined?` · ${stake.expires-b.round}턴`:'';
    ui.save();ui.font=globalThis.HonroTopview?.canvasFont?.('label','11px serif')??'11px serif';ui.fillStyle='#ddd2b0';ui.textAlign='center';
    ui.fillText(`${C.SKILLS[stake.skill]?.name??'진목'}${remaining}`,p.x,p.y);ui.restore();
  }
  const spatialWounds=scene.projectiles3d?.refined;
  if(active&&b.units.some(u=>u.bladeScreen||!spatialWounds&&u.salheun)){
    const foot=center(active),transform=plane(scene,foot.x,foot.y,bowPlane);
    if(transform){
      const passives=spatialWounds?{b:{units:b.units.filter(u=>u.bladeScreen).map(u=>({...u,salheun:undefined}))}}:e;
      ui.save();ui.transform(...transform);C.drawCombatPassives(ui,passives,time);ui.restore();
    }
  }
  const indicateAim=controlledField(scene,e)?aimingNow(scene,charging):e.canAct()&&!scene.storyFrozen;
  // The flat 2D aim mark lies on the caster's ground plane. From the eyes
  // (first person) that plane passes through the lens and the mark fills the
  // screen as broad streaks (Damheo's 동심파); the 3D guide already shows it.
  const fromEyes=scene.artilleryPose?.view==='focus';
  if(indicateAim&&!fromEyes&&skill&&scene.pred?.spatialShape?.kind!=='meleeSector'&&!e.aimElevation?.(active,skill)){
    const targetPower=charging?power:(active.lastPower??power);
    const origin=e.projectileOrigin(active,skill,active.angle,targetPower);
    const transform=plane(scene,origin.x,origin.y,bowPlane,origin.xyz);
    if(transform&&selected!=='S05'){
      ui.save();ui.transform(...transform);C.drawAimDirection(ui,e,active,skill,targetPower,charging,time,scene.scale);ui.restore();
    }
  }
  if(fx)fx.worldFx(ui,effectDt,false,effectDt,f=>{
    if(f.kind==='text'){
      const p=f.xyz?scene.screenXYZ({...f.xyz,z:f.xyz.z+f.age*.25}):scene.screenPoint(f.x,f.y,4);
      return {ctx:ui,fx:{...f,x:p.depth>.08?p.x:-1000,y:p.depth>.08?p.y:-1000}};
    }
    if(f.kind==='lightningBolt'){
      const p=scene.screenPoint(f.x,f.y,f.headHeight??bowPlane),k=40/112.5*p.scale;
      return {ctx:ui,transform:p.depth>.08?[k,0,0,k,p.x,p.y]:hiddenEffect,fx:{...f,x:0,y:-245,x2:0,y2:0}};
    }
    const height=['spark','slash','swordCut','meteor'].includes(f.kind)?bowPlane:0;
    return {ctx:ui,transform:plane(scene,f.x,f.y,height)??hiddenEffect,fx:f};
  });
  if(active&&scene.groundShapes.length){
    const foot=center(active);
    const transform=plane(scene,foot.x,foot.y);
    if(transform){ui.save();ui.transform(...transform);}
    for(const effect of scene.groundShapes){if(transform)C.drawInkGeometry(ui,effect.shape,effect.age/.9);effect.age+=effectDt;}
    if(transform)ui.restore();
    scene.groundShapes=scene.groundShapes.filter(f=>f.age<.9);
  }
  scene.drawDamageNumbers(e);
  // Older protected native chunks have no world-space level-up painter.
  scene.drawWorldLevelUps?.(e,effectDt);
}

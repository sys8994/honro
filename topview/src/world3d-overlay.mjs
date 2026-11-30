import {THREE} from '../characters/world-api.mjs';
import {bowPlane} from './body.mjs';
import {drawPhysicalShot} from './field-art.mjs';
import {drawAttention} from './field-signals.mjs';
import {center} from './terrain.mjs';

const maxMarks=512;
const shadowResolution=32;

function shadowMap(){
  const bytes=new Uint8Array(shadowResolution**2*4);
  for(let y=0;y<shadowResolution;y++)for(let x=0;x<shadowResolution;x++){
    const dist=Math.hypot((x+.5)/shadowResolution*2-1,(y+.5)/shadowResolution*2-1);
    const i=(y*shadowResolution+x)*4;
    bytes.set([255,255,255,Math.round(255*Math.max(0,1-dist)**2)],i);
  }
  const texture=new THREE.DataTexture(bytes,shadowResolution,shadowResolution);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export class WorldMarks {
  constructor(world,terrain){
    this.terrain=terrain;
    const geometry=new THREE.BufferGeometry();
    for(const key of ['position','color']){
      geometry.setAttribute(key,new THREE.BufferAttribute(new Float32Array(maxMarks*3),3).setUsage(THREE.DynamicDrawUsage));
    }
    this.ink=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({vertexColors:true,toneMapped:false}));
    this.ink.frustumCulled=false;
    this.color=new THREE.Color();
    this.pose=new THREE.Object3D();
    this.texture=shadowMap();
    const plane=new THREE.PlaneGeometry().rotateX(-Math.PI/2);
    this.shadows=new THREE.InstancedMesh(plane,new THREE.MeshBasicMaterial({color:0x1a211d,map:this.texture,
      transparent:true,opacity:.72,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}),64);
    this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shadows.frustumCulled=false;
    this.shadows.count=0;
    world.add(this.shadows,this.ink);
  }
  dispose(){
    for(const mesh of [this.shadows,this.ink]){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
    }
    this.texture.dispose();
  }
  update(scene,e,actors,time){
    let shadowCount=0;
    for(const {u,foot,body} of actors.values()){
      if(u.dead||!foot||shadowCount>=64)continue;
      const width=body.rx/40;
      this.pose.position.set(foot.x,foot.y+.018,foot.z);
      this.pose.scale.set(Math.max(.7,width*3.35),1,Math.max(.73,width*2.7));
      this.pose.updateMatrix();
      this.shadows.setMatrixAt(shadowCount++,this.pose.matrix);
    }
    this.shadows.count=shadowCount;
    this.shadows.instanceMatrix.needsUpdate=true;
    const g=this.ink.geometry,xyz=g.getAttribute('position'),colors=g.getAttribute('color'),terrain=this.terrain;
    let count=0;
    const point=(x,y)=>{
      const q=terrain.position(x,y,.035);
      xyz.setXYZ(count,q.x,q.y,q.z);
      colors.setXYZ(count++,this.color.r,this.color.g,this.color.b);
    };
    const ring=(m,r,color)=>{
      this.color.setHex(color);
      for(let i=0;i<4;i++)for(let j=0;j<5&&count+1<maxMarks;j++){
        const a=i*Math.PI/2+.18+j*.184, b=a+.184;
        point(m.x+r*Math.cos(a),m.y+r*Math.sin(a));
        point(m.x+r*Math.cos(b),m.y+r*Math.sin(b));
      }
    };
    const active=e.active,path=active?.tvPath??[];
    for(const m of scene.activeTargets??[])ring(m,43+Math.sin(time*2)*3,m.kind==='hostile'?0xd59b83:0xead097);
    if(active&&active.side===0&&!scene.storyFrozen){
      const at=center(active);
      ring(at,28,0xd7b77a);
      if(path.length){
        ring(path.at(-1),26,0xb1d3bf);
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
    xyz.needsUpdate=true;colors.needsUpdate=true;
  }
}

// Legacy particle and signature art uses a local tangent plane. Flight, contact
// and destination points use the perspective projection of their actual XY positions.
function plane(scene,x,y,height=0){
  const p=scene.screenPoint(x,y,height),d=scene.directionProjection({x,y,h:0},height);
  const a=d.forward(1,0),b=d.forward(0,1);
  return [a.x,a.y,b.x,b.y,p.x-a.x*x-b.x*y,p.y-a.y*x-b.y*y];
}
function screenPaths(C,ui,scene,sk,u,pred){
  const air=(p,h=bowPlane)=>scene.screenPoint(p.x,p.y,h),ground=p=>air(p,0);
  const color=C.CLASSES[u.cls].color, arc=pred.points??[];
  if(pred.lob)C.guideStroke(ui,arc.map(ground),1,color,.24,.85);
  C.guideStroke(ui,arc.map(p=>air(p,p.height??bowPlane)),1,color);
  for(const path of pred.paths??[])C.guideStroke(ui,path.map(p=>air(p)),1,color,.36);
  const at=pred.lob?ground(pred):air(pred);
  if(Number.isFinite(pred.radius)&&pred.radius>0){
    C.drawImpactGuide(ui,{...pred,...at},pred.radius*at.scale*40/112.5,color,1,sk.mode.startsWith('summon')||sk.mode==='spiritConverge');
  }
  if(pred.firstContact&&Math.hypot(pred.x-pred.firstContact.x,pred.y-pred.firstContact.y)>12){
    const p=pred.lob?ground(pred.firstContact):air(pred.firstContact);
    ui.save();ui.strokeStyle=color;ui.globalAlpha=.58;ui.setLineDash([4,7]);ui.beginPath();
    ui.arc(p.x,p.y,Math.max(5,p.scale*5),0,Math.PI*2);ui.stroke();ui.restore();
  }
}
function drawShots(scene,ui,C,shots,fx){
  for(const shot of shots){
    const arc=C.arcSample(shot,bowPlane);
    if(['skyWait','microWait','ironEmitter','microEmitter'].includes(shot.mode)){arc.height=0;arc.slope=0;}
    const p=scene.screenPoint(shot.x,shot.y,arc.height);
    if(p.depth<0)continue;
    const next=scene.screenPoint(shot.x+shot.vx*.008,shot.y+shot.vy*.008,arc.height+arc.slope*.008);
    const v={x:(next.x-p.x)*125,y:(next.y-p.y)*125};
    const kind=!shot.body&&shot.skill.startsWith('A')&&!shot.secondary&&shot.mode!=='ironEmitter'?'arrow':
      C.livePlan(shot)&&shot.mode.startsWith('gourd')?'gourd':C.livePlan(shot)&&shot.mode.startsWith('stake')?'stake':null;
    if(kind){
      ui.save();ui.translate(p.x,p.y);ui.scale(p.scale,p.scale);
      const painted=drawPhysicalShot(ui,kind,{x:0,y:0},v,shot.age,kind==='arrow'&&shot.skill!=='A01'?shot.color:undefined);
      ui.restore();
      if(painted)continue;
    }
    const trail=(shot.trail??[]).map(t=>scene.screenPoint(t.x,t.y,t.visualAltitude??bowPlane));
    const q={...shot,x:p.x,y:p.y,vx:v.x,vy:v.y,trail};
    if(shot.body){
      if(trail.length>1){
        ui.save();ui.strokeStyle='rgba(196,198,176,.38)';ui.lineWidth=2;
        ui.beginPath();trail.forEach((t,i)=>i?ui.lineTo(t.x,t.y):ui.moveTo(t.x,t.y));ui.lineTo(p.x,p.y);ui.stroke();ui.restore();
      }
    }else if(fx)fx.projectile(ui,q);
    else scene.projectile(ui,q);
  }
}
export function drawWorldOverlay(scene,e,ui,lens,projection,actors,selected,power,charging,time,effectDt){
  const C=globalThis.HONRO_CORE,b=e.b,active=e.active,fx=scene.arcFx,skill=C.SKILLS[selected];
  for(const {u,body} of actors.values()){
    if(u.dead||!(u.side===0||u.side===2||u.honroAlly||u.awake||u.hurt>0))continue;
    const foot=center(u),head=scene.screenPoint(foot.x,foot.y,body.size+body.lift+6);
    if(head.depth<=.1||head.x<-35||head.x>lens.w+35||head.y<-10||head.y>lens.h)continue;
    const w=Math.max(15,30*Math.min(1.65,head.scale));
    ui.fillStyle='#19211de0';ui.fillRect(head.x-w/2,head.y,w,3);
    ui.fillStyle=u.side===0?'#a5bd85':u.side===2||u.honroAlly?'#dfb952':'#bd806e';
    ui.fillRect(head.x-w/2,head.y,w*Math.max(0,u.hp/u.maxHp),3);
  }
  drawAttention(scene,e,ui,ui,lens,projection,time,true);
  if(fx){
    fx.time=scene.time;
    fx.scale=scene.scale;
    for(const field of b.fields){
      ui.save();ui.transform(...plane(scene,field.x,field.y));fx.field(ui,field);ui.restore();
    }
    for(const zone of b.zones){
      ui.save();ui.transform(...plane(scene,zone.x,zone.y));fx.worldZones(ui,[zone],true);ui.restore();
    }
  }
  if(b.stakes?.length){
    C.drawStakes(ui,e,time,scene.scale, (x,y)=>{
      ui.transform(...plane(scene,x,y));ui.translate(x,y);
    });
  }
  if(active&&b.units.some(u=>u.bladeScreen||u.salheun)){
    const foot=center(active);
    ui.save();ui.transform(...plane(scene,foot.x,foot.y,bowPlane));
    C.drawCombatPassives(ui,e,time);ui.restore();
  }
  if(e.canAct()&&skill&&!scene.storyFrozen){
    const targetPower=charging?power:(active.lastPower??power);
    scene.pred=C.guidePrediction(e,active,skill,targetPower);
    const origin=e.projectileOrigin(active,skill,active.angle);
    ui.save();ui.transform(...plane(scene,origin.x,origin.y,bowPlane));
    if(selected==='A09'&&scene.plannedTurn)C.drawPlannedArrow(ui,scene.plannedTurn,scene.scale);
    else C.drawAimDirection(ui,e,active,skill,targetPower,charging,time,scene.scale);
    ui.restore();
    if(scene.pred.goal&&!(selected==='A09'&&scene.plannedTurn))screenPaths(C,ui,scene,skill,active,scene.pred);
  }
  drawShots(scene,ui,C,b.projectiles,fx);
  if(fx)fx.worldFx(ui,effectDt,false,effectDt,f=>{
    if(f.kind==='text')return {ctx:ui,fx:{...f,...scene.screenPoint(f.x,f.y,4)}};
    if(f.kind==='lightningBolt'){
      const p=scene.screenPoint(f.x,f.y,f.headHeight??bowPlane),k=40/112.5*p.scale;
      return {ctx:ui,transform:[k,0,0,k,p.x,p.y],fx:{...f,x:0,y:-245,x2:0,y2:0}};
    }
    const height=['spark','slash','swordCut','meteor'].includes(f.kind)?bowPlane:0;
    return {ctx:ui,transform:plane(scene,f.x,f.y,height),fx:f};
  });
  if(active&&scene.groundShapes.length){
    const foot=center(active);
    ui.save();ui.transform(...plane(scene,foot.x,foot.y));
    for(const effect of scene.groundShapes){C.drawInkGeometry(ui,effect.shape,effect.age/.9);effect.age+=effectDt;}
    ui.restore();scene.groundShapes=scene.groundShapes.filter(f=>f.age<.9);
  }
  scene.drawDamageNumbers(e);
}

import {drawFlightGuide} from './flight.mjs';
import {drawTierFall} from './fall-flow.mjs';
import {followField} from './field-camera.mjs';
import {center} from './terrain.mjs';
import {fieldLandscape} from './landscape.mjs';
import {sceneryParts,drawScenery} from './canopy.mjs';
import {fieldLens,fieldZoom,perspectiveCamera,groundSheet,fieldStrength,inverseAt,transformAt,projectedBox} from './perspective.mjs';
import {activeTargets,drawAttention,drawFieldFx} from './field-signals.mjs';
import {actorBody,bowPlane} from './body.mjs';
import {fieldActors,fieldBreeze,drawPhysicalShot} from './field-art.mjs';

export function groundScene(Base, space, images, projection, field, grass, characters, liveWorld=false) {
  const {map,cell}=space;
  const props=liveWorld?[]:map.objects.map(o=>({...o,x:o.x*cell,y:o.y*cell}));
  const scenery=props.map(o=>{const at=projection.forward(o.x,o.y);return {o,at,parts:sceneryParts(o,at,images).filter(p=>!o.deck||p.part!=='base')};});
  const rails=(liveWorld?[]:map.decks||[]).filter(d=>d.dimetric&&!d.skin).flatMap(d=>{
    const [x,y]=d.start,[z,w]=d.end,L=Math.hypot(z-x,w-y),tx=(z-x)/L;
    const sign=Math.sign(tx)||1,ox=d.offset[0]*(1-4/d.width)*sign,oy=d.offset[1]*(1-4/d.width)*sign,spans=Math.ceil(L/68);
    return Array.from({length:spans},(_,i)=>{
      const a=i/spans,b=(i+1)/spans,ax=x+ox+(z-x)*a,ay=y+oy+(w-y)*a,bx=x+ox+(z-x)*b,by=y+oy+(w-y)*b;
      return {depth:(ay+by)/2,draw:c=>{
        c.beginPath();c.moveTo(ax,ay+2);c.lineTo(ax,ay-11);c.strokeStyle='#544637';c.lineWidth=3;c.stroke();
        c.beginPath();c.moveTo(ax,ay-10);c.lineTo(bx,by-10);c.strokeStyle='#88775c';c.lineWidth=2.2;c.stroke();
      }};
    });
  });
  const breeze=fieldBreeze(map), worldScale=projection.forward(1,1);
  return class TopviewScene extends Base {
    constructor(canvas){
      super(canvas);
      if(!liveWorld){
        this.landscape=fieldLandscape(canvas,map,field,grass);
        this.paintSheet=groundSheet(canvas);
        this.actorArt=fieldActors(images,projection,map.meta.stage>1,characters);
        this.departures=new Map();
      }
      this.zoomLevel=fieldZoom(canvas.clientWidth,canvas.clientHeight).normal;
      this.groundShapes=[];
      this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
    }
    recordActorMotion(ev){characters?.recordMotion(this,ev);}
    event(ev){
      if(ev.type==='topviewActorLaunch'){this.recordActorMotion(ev);return;}
      if(ev.type==='monsterPattern')this.recordActorMotion(ev);
      if(ev.type!=='fx'||ev.damage>0&&ev.targetId)return super.event(ev);
      if(ev.name==='skillGeometry'&&ev.text){this.groundShapes.push({shape:JSON.parse(ev.text),age:0});return;}
      // Preserve physical effect coordinates; the native effect painter selects
      // its plane when drawing, so an ongoing flash follows a panning camera.
      if(ev.name==='lightningBolt'&&ev.targetId){
        const u=this.lastEngine?.unit(ev.targetId);
        if(u){const foot=center(u),b=actorBody(u);ev={...ev,x:foot.x,y:foot.y,x2:foot.x,y2:foot.y};this.boltHeight=b.size+b.lift;}
      }
      super.event(ev);
      if(ev.name==='lightningBolt'){const f=this.arcFx?.fxs?.at(-1);if(f?.kind==='lightningBolt')f.headHeight=this.boltHeight??bowPlane;this.boltHeight=undefined;}
    }
    get strength(){
      return fieldStrength(globalThis.HonroApp?.profile?.settings,globalThis.HonroTopview.perspectiveStrength);
    }
    currentLens(){
      const {w,h}=this.viewport??this.size();
      const l=this.lens,strength=this.strength;
      if(l&&l.cx===this.cx&&l.cy===this.cy&&l.k===this.zoomLevel&&l.w===w&&l.h===h&&l.strength===strength)return l;
      return this.lens=fieldLens(this.cx,this.cy,this.zoomLevel,w,h,strength);
    }
    world(x,y,height=0){
      const l=this.currentLens(),p=l.ground(x,y),a=l.unlift(p.x,p.y,height);return projection.inverse(a.x,a.y);
    }
    screenPoint(x,y,height=0){
      const l=this.currentLens(),at=projection.forward(x,y),a=l.lifted(at.x,at.y,height);return l.screen(a.x,a.y);
    }
    directionProjection(u,height=0){
      const foot=center(u),p=this.screenPoint(foot.x,foot.y,height);
      const px=this.screenPoint(foot.x+1,foot.y,height),py=this.screenPoint(foot.x,foot.y+1,height);
      const a=px.x-p.x,b=py.x-p.x,d=py.y-p.y;
      return {forward:(x,y)=>({x:a*x+b*y,y:d*y}),inverse:(x,y)=>({x:(x-b*y/d)/a,y:y/d})};
    }
    sceneryMatrix(at,o,lens=this.currentLens()){
      return !o.deck&&o.height>24?lens.upright(at,o.height,0,.75):[1,0,0,1,0,0];
    }
    pickScreenUnit(point,padding=2,actors=this.visibleActors){
      if(!actors?.length)return null;
      const world=this.world(point.x,point.y),p=projection.forward(world.x,world.y);
      for(let i=actors.length-1;i>=0;i--){
        const {art,at,u,matrix}=actors[i],local=inverseAt(matrix,p);
        if(!u.dead&&!u.eaterCapturedBy&&this.actorArt.hit(art,local.x-at.x,local.y-at.y,padding/this.zoomLevel))return u;
      }
      return null;
    }
    damageNumberAnchor(u,ev){
      if(!u)return this.screenPoint(ev.x,ev.y,bowPlane);
      const b=actorBody(u),foot=center(u);return this.screenPoint(foot.x,foot.y,b.size+b.lift+4);
    }
    initializeFieldCamera(u){
      const p=u?projection.forward(u.x,center(u).y):{x:field.width/2,y:field.height/2},{w,h}=this.size();
      this.placeCamera(p.x,p.y-(u?actorBody(u).size*.51:0),fieldZoom(w,h).normal);
    }
    storyActorBounds(u){
      const {size,lift}=actorBody(u),p=center(u);
      const half=size*.42/worldScale.x,above=(size+lift+9)/worldScale.y;
      return {x:p.x-half,y:p.y-above,w:half*2,h:above+3/worldScale.y};
    }
    frameStorySubjects(box,rect,reinforcement,maxScale){
      const {w,h}=this.viewport??this.size();
      const a=projection.forward(box.x,box.y),b=projection.forward(box.right,box.bottom);
      const width=Math.max(b.x-a.x,reinforcement?1200*worldScale.x:1);
      const zoom=Math.min(maxScale/worldScale.x,rect.w/width,rect.h/Math.max(1,b.y-a.y));
      const strength=this.strength,tx=(a.x+b.x)/2,ty=(a.y+b.y)/2;
      const dx=rect.x+rect.w/2-w/2,dy=rect.y+rect.h/2-h/2;
      let v,cx,cy;
      for(let i=0;i<9;i++){
        const k=zoom*Math.pow(.96,i),factor=1+2*strength*dy/h;
        cy=ty-dy/(k*factor);cx=tx-dx/(k*factor);
        v=perspectiveCamera(field.width,field.height,w,h,k,cx,cy,strength,0);
        const l=fieldLens(v.x,v.y,v.zoom,w,h,strength);
        const corners=[l.screen(a.x,a.y),l.screen(b.x,a.y),l.screen(a.x,b.y),l.screen(b.x,b.y)];
        if(corners.every(p=>p.x>=rect.x&&p.x<=rect.x+rect.w&&p.y>=rect.y&&p.y<=rect.y+rect.h))break;
      }
      return {camera:{...projection.inverse(v.x,v.y),scale:v.zoom*worldScale.x},
        boundary:{overscanX:v.x!==cx,overscanY:v.y!==cy}};
    }
    cameraLimits(x,y,zoom=this.zoomLevel){
      const {w,h}=this.viewport??this.size();
      const cinema=this.storyFrame||this.storyTween?.released;
      return perspectiveCamera(field.width,field.height,w,h,zoom,x,y,this.strength,cinema?0:undefined);
    }
    placeCamera(x,y,zoom=this.zoomLevel){
      const v=this.cameraLimits(x,y,zoom);
      this.cx=v.x;this.cy=v.y;this.zoomLevel=v.zoom;
      const world=projection.inverse(v.x,v.y);this.x=world.x;this.y=world.y;this.scale=v.zoom*worldScale.x;
    }
    pan(x,y,gesture=false){globalThis.HonroReinforcementCamera.cancel(this,gesture);this.placeCamera(this.cx+x,this.cy+y);}
    centerAt(x,y,gesture=false){globalThis.HonroReinforcementCamera.cancel(this,gesture);const p=projection.forward(x,y);this.placeCamera(p.x,p.y);}
    zoom(f,x,y,gesture=false){const before=this.world(x,y);this.placeCamera(this.cx,this.cy,this.zoomLevel*f);
      const after=this.world(x,y),d=projection.forward(before.x-after.x,before.y-after.y);this.pan(d.x,d.y,gesture);}
    prepareFrame(e,dt,paused){
      this.lastEngine=e;
      const old=this.viewport,b=e.b,{w,h}=this.viewport=this.size(b);
      if(old&&(old.w!==w||old.h!==h)&&!this.storyFrame&&!this.storyTween){
        this.placeCamera(this.cx,this.cy,this.zoomLevel*fieldZoom(w,h).normal/fieldZoom(old.w,old.h).normal);
      }
      this.battle=b;this.settleHitFeedback?.(e,paused||this.storyFrozen);
      followField(this,e,dt,projection,w,h);
      return this.viewport;
    }
    render(e,dt,selected,power,charging,effectDt=dt,paused=false){
      const {w,h,d:dpr}=this.prepareFrame(e,dt,paused),k=this.zoomLevel,b=e.b,ui=this.ctx;
      const lens=this.currentLens(),view=lens.view,c=this.paintSheet(lens,dpr);
      this.landscape.place(this.cx,this.cy,k,w,h,lens);
      ui.setTransform(dpr,0,0,dpr,0,0);ui.clearRect(0,0,w,h);
      const time=this.reducedMotion.matches?0:this.time;
      breeze(c,time,view);
      const paintPoint=(v)=>projection.forward(v.x,v.y);
      const ring=(p,rx,color,fill)=>{c.beginPath();c.ellipse(p.x,p.y,rx,rx*.52,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}c.strokeStyle=color;c.lineWidth=1.25;c.stroke();};
      const line=(pts,color,width=1.5,dash=[])=>{if(!pts.length)return;c.beginPath();c.setLineDash(dash);pts.forEach((v,i)=>{const a=paintPoint(v);if(i)c.lineTo(a.x,a.y);else c.moveTo(a.x,a.y);});c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([]);};
      const drawables=[],visibleParts=[],actors=[];
      if(b.fields.length||b.zones.length){
        c.save();c.scale(worldScale.x,worldScale.y);this.arcFx.time=time;
        for(const f of b.fields)this.arcFx.field(c,f);
        this.arcFx.worldZones(c,b.zones,true);c.restore();
      }
      if(b.stakes?.length){
        c.save();c.scale(worldScale.x,worldScale.y);
        globalThis.HONRO_CORE.drawStakes(c,e,time,k*Math.sqrt(worldScale.x*worldScale.y),selected,(x,y)=>{
          const at=projection.forward(x,y),m=lens.upright(at,54*worldScale.x);
          c.translate(x,y);c.transform(m[0],0,m[2],m[3]*worldScale.x/worldScale.y,0,0);
        });c.restore();
      }
      for(const rail of rails)if(rail.depth>=view.y&&rail.depth<=view.bottom+12)drawables.push({depth:rail.depth,draw:()=>rail.draw(c)});
      for(const {o,at,parts} of scenery){
        if(at.x<view.x-o.width||at.x>view.right+o.width||at.y<view.y-o.height||at.y>view.bottom+o.height)continue;
        const matrix=this.sceneryMatrix(at,o,lens);
        for(const part of parts){part.matrix=matrix;part.bounds=projectedBox(matrix,part.x,part.y,part.width,part.height);visibleParts.push(part);drawables.push({depth:part.depth,draw(){
          c.save();c.transform(...matrix);drawScenery(c,part,time);c.restore();
        }});}
      }
      this.activeTargets=activeTargets(this,e);
      if(map.meta.stage>1){
        if(b.honroStage===9||b.honroStage===10){
          // Both sites remain visibly built after installation in chapter 9.
          // Chapter 10 inherits them, and lights the central binding when Sodan joins.
          for(const m of b.honroMarkers.filter(m=>m.type==='receiver'&&m.collected)){
            const p=paintPoint(m);ring(p,17,'#b6b391a8','#9e996e2e');
            for(let i=0;i<4;i++){const angle=i*Math.PI/2+.78,dx=15*Math.cos(angle),dy=7.5*Math.sin(angle);
              c.fillStyle='#d6ce9ba6';c.fillRect(p.x+dx-1,p.y+dy-2,2,4);}
          }
          if(b.honroStage===10&&b.honroState.sodanCoop&&!globalThis.HonroSodanWithdrawal.ready(b)){
            const s=e.unit('boss'),p=paintPoint(center(s));ring(p,25+Math.sin(time*1.7)*1.4,'#d7bd7ba6','#92845328');
          }
        }
        for(const fall of map.relief?.falls||[]){
          const open=fall.opening&&b.honroState[fall.opening]?1:0;
          this.fallOpening??=open;
          this.fallOpening=this.reducedMotion.matches?open:this.fallOpening+Math.sign(open-this.fallOpening)*Math.min(Math.abs(open-this.fallOpening),Math.max(0,dt)*3);
          const [[x,y],[z,w]]=fall.lip;
          if(z+50>=view.x&&x-50<=view.right&&Math.max(y,w)+fall.height+50>=view.y&&Math.min(y,w)-30<=view.bottom){
            const opening=fall.opening?this.fallOpening:0;
            if(fall.socket==='grotto')drawTierFall(c,images,fall,time,opening,true);
            drawables.push({depth:(y+w)/2+fall.height*.65,draw:()=>drawTierFall(c,images,fall,time,opening)});
          }
        }

      }
      const wind=!(map.meta.stage>1)&&space.point('crosswind');
      for(let i=0;wind&&i<5;i++){const a={x:wind.x+(i-2)*.54*cell,y:wind.y+(i%2)*50};
        line([a,{x:a.x-50,y:a.y+145}],'#b6e4c7a6',1.5,[4,3]);}
      const fieldHero=b.units.find(u=>!u.dead&&!u.side)??b.units[0];
      const units=characters.prepare(b,fieldHero,projection,view,this.zoomLevel,charging,this);
      this.actorArt.prune(units);
      for(const u of units){
        if(u.honroMonsterState?.mergedInto)continue;
        if(u.dead&&!this.departures.has(u.id))this.departures.set(u.id,this.time);
        if(!u.dead)this.departures.delete(u.id);
        const elapsed=u.dead?this.time-this.departures.get(u.id):0;if(elapsed>1.45)continue;
        const p=center(u),at=paintPoint(p);
        if(at.x<view.x-60||at.x>view.right+60||at.y<view.y-10||at.y>view.bottom+100)continue;
        const art=this.actorArt.frame(u,charging,b.active===u.id,time);
        if(!art)continue;
        const body=actorBody(u);
        body.size*=art.scale;
        const airborne=u.airborne&&b.projectiles.find(q=>q.body&&q.owner===u.id&&q.planar?.lob);
        const ground={...at},lift=airborne?globalThis.HONRO_CORE.arcSample(airborne).height:0;
        const matrix=lens.upright(ground,body.size+body.lift,lift);
        const visible=u.dead?Math.max(0,Math.min(1,(1.45-elapsed)/.6)):1;
        const hit=this.hitFlashVisible(u)?(this.reducedMotion.matches ? .38 : .24+.55*(.5+.5*Math.cos(u.hurt*23))):0;
        const entry={depth:ground.y,at,ground,body,u,art,matrix};
        if(!u.dead)actors.push(entry);
        drawables.push({depth:ground.y,draw:()=>{
          c.save();c.globalAlpha=visible;c.transform(...matrix);this.actorArt.actor(c,art,at,hit);c.restore();
        }});
      }
      this.visibleActors=actors.sort((a,b)=>a.depth-b.depth);
      this.hoverUnitId=this.mousePoint&&!this.uiBlocked?.()?this.pickScreenUnit(this.mousePoint,2,actors)?.id:null;
      const cursor=this.hoverUnitId?'pointer':'';if(this.canvas.style.cursor!==cursor)this.canvas.style.cursor=cursor;
      for(const item of actors)this.actorArt.shadow(c,item.art,item.ground,item.body);
      // Two short ground marks bracket the active companion's boots. Scenery
      // covers them at the same depth as the feet. Projectile targets use no ring.
      const active=actors.find(item=>item.u.id===b.active&&item.u.side===0);
      if(active&&!this.storyFrozen){
        const {at}=active;
        const aiming=this.aimMode?.();
        drawables.push({depth:at.y-.2,draw(){
          c.save();c.lineWidth=1.2;c.strokeStyle=aiming?'#ead39a':'#dfc584c4';
          for(const angle of aiming?[0,Math.PI/2,Math.PI,Math.PI*1.5]:[-.93,Math.PI-.93]){
            c.beginPath();c.ellipse(at.x,at.y,aiming?24:15,aiming?10:6,0,angle,angle+(aiming?1.04:1.86));c.stroke();
          }
          c.restore();
        }});
        if(this.moveMark?.until>performance.now()){
          const m=projection.forward(this.moveMark.point.x,this.moveMark.point.y);
          drawables.push({depth:m.y-.2,draw(){
            c.save();c.lineWidth=1.2;c.strokeStyle='#c6d1a5';c.beginPath();c.ellipse(m.x,m.y,15,6,0,0,Math.PI*2);c.stroke();c.restore();
          }});
        }
      }
      drawables.sort((a,b)=>a.depth-b.depth);for(const item of drawables)item.draw();
      this.landscape.grade(globalThis.HonroTimeOfDay?.grade(this,b)?.g);
      const app=globalThis.HonroApp,dialogue=app?.dialogue;
      const who=dialogue?.lines?.[dialogue.index]?.[0];
      const speaker=who?globalThis.HonroStoryDirection?.speaker(app,who)?.id:this.speakerUntil>performance.now()?this.speakerId:null;
      for(const {at,body,u,art,depth,matrix} of actors){
        const half=body.size*.58,actorBox=projectedBox(matrix,at.x-half,at.y-body.size-body.lift,2*half,body.size+body.lift);
        const near=visibleParts.filter(({depth:z,bounds:q})=>z>depth&&q.left<actorBox.right&&q.right>actorBox.left&&q.top<actorBox.bottom&&q.bottom>actorBox.top);
        c.save();c.transform(...matrix);this.actorArt.outline(c,art,at,body,near,u.side!==1,time,this.hoverUnitId===u.id||this.inspectUnitId===u.id||speaker===u.id,matrix);c.restore();
        if(u.side===0||u.side===2||u.honroAlly||u.awake||u.hurt>0){
          const top=transformAt(matrix,{x:at.x,y:at.y-body.size-body.lift-6}),head=lens.screen(top.x,top.y),width=Math.max(15,30*Math.min(2,head.scale));
          ui.fillStyle='#19211de0';ui.fillRect(head.x-width/2,head.y,width,3);
          ui.fillStyle=u.side===0?'#a5bd85':u.side===2||u.honroAlly?'#dfb952':'#bd806e';ui.fillRect(head.x-width/2,head.y,width*Math.max(0,u.hp/u.maxHp),3);
        }
      }
      if(b.units.some(u=>u.bladeScreen||u.salheun)){
        c.save();c.transform(...lens.planeTransform(worldScale,bowPlane));
        globalThis.HONRO_CORE.drawCombatPassives(c,e,time);c.restore();
      }
      drawAttention(this,e,c,ui,lens,projection,time);
      const u=e.active,sk=globalThis.HONRO_CORE.SKILLS[selected];
      if(e.canAct()&&sk&&!this.storyFrozen){
        const a=center(u),targetPower=charging?power:(u.lastPower??power);
        this.pred=globalThis.HONRO_CORE.guidePrediction(e,u,sk,targetPower);
        c.save();c.scale(worldScale.x,worldScale.y);
        this.arcFx.time=this.time;this.arcFx.scale=k*Math.sqrt(worldScale.x*worldScale.y);
        c.save();
        const plane=lens.upright({x:0,y:0},1,bowPlane,0);
        c.transform(plane[0],0,0,plane[3],plane[4]/worldScale.x,plane[5]/worldScale.y);
        if(selected==='A09'&&this.plannedTurn){globalThis.HONRO_CORE.drawPlannedArrow(c,this.plannedTurn,this.arcFx.scale);c.restore();}
        else if(this.pred.goal){
          const C=globalThis.HONRO_CORE;C.drawAimDirection(c,e,u,sk,targetPower,charging,this.time,this.arcFx.scale);
          c.restore();
          drawFlightGuide(c,C,e,u,sk,this.pred,this.arcFx.scale,(point,height)=>{
            const a=paintPoint(point),v=lens.lifted(a.x,a.y,height);
            return projection.inverse(v.x,v.y);
          });
        }else{this.arcFx.predictionGuide(c,e,u,selected,power,charging);c.restore();}
        c.restore();
        if(u.tvPath?.length)line([a,...u.tvPath],'#a4d8ae',1.2,[2,4]);
      }
      for(const shot of b.projectiles){
        const v=projection.forward(shot.vx,shot.vy),pos=paintPoint(shot);
        const plan=globalThis.HONRO_CORE.livePlan(shot),arc=globalThis.HONRO_CORE.arcSample(shot,bowPlane);
        if(plan?.lob&&!shot.body){
          c.save();c.fillStyle='#151914';c.globalAlpha=.38-.0012*arc.height;
          c.beginPath();c.ellipse(pos.x,pos.y,5+arc.height*.014,2.4+arc.height*.008,0,0,Math.PI*2);c.fill();c.restore();
        }
        const settled=['skyWait','microWait','ironEmitter','microEmitter'].includes(shot.mode);
        if(settled){arc.height=0;arc.slope=0;}
        const air=lens.lifted(pos.x,pos.y,arc.height),next=lens.lifted(pos.x+v.x*.002,pos.y+v.y*.002,arc.height+arc.slope*.002);
        v.x=(next.x-air.x)*500;v.y=(next.y-air.y)*500;Object.assign(pos,air);
        const kind=!shot.body&&shot.skill.startsWith('A')&&!shot.secondary&&shot.mode!=='ironEmitter'?'arrow':
          plan&&shot.mode.startsWith('gourd')?'gourd':plan&&shot.mode.startsWith('stake')?'stake':null;
        if(shot.mode==='seekChild'&&shot.trail.length>1){
          const tail=shot.trail.slice(-5).map(point=>{const a=paintPoint(point);return lens.lifted(a.x,a.y,bowPlane);});c.save();c.strokeStyle='#cbc198';c.globalAlpha=.63;c.lineWidth=1;
          c.beginPath();tail.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.lineTo(pos.x,pos.y);c.stroke();c.restore();
        }
        if(kind&&drawPhysicalShot(c,kind,pos,v,shot.age,kind==='arrow'&&shot.skill!=='A01'?shot.color:undefined))continue;
        const q={...shot,...pos,vx:v.x,vy:v.y,trail:(shot.trail||[]).map(point=>{const p=paintPoint(point);return lens.lifted(p.x,p.y,point.visualAltitude??bowPlane);})};
        if(this.arcFx){this.arcFx.time=this.time;this.arcFx.scale=k;if(q.body&&plan){
          const trail=q.trail.slice(-7);if(trail.length>1){c.save();c.strokeStyle='rgba(196,198,176,.38)';c.lineWidth=2;
            c.beginPath();trail.forEach((point,i)=>i?c.lineTo(point.x,point.y):c.moveTo(point.x,point.y));c.stroke();c.restore();}
        }else if(q.body)this.arcFx.bodyTrail(c,q);else this.arcFx.projectile(c,q);}
        else this.projectile(c,q);
      }
      if(this.arcFx)drawFieldFx(this.arcFx,c,ui,lens,projection,effectDt);
      else{for(const f of this.effects){f.life+=dt;this.effect(c,f);}this.effects=this.effects.filter(f=>f.life<(f.name==='text'?1.6:.9));}
      if(this.groundShapes.length){c.save();c.scale(worldScale.x,worldScale.y);
        for(const fx of this.groundShapes){globalThis.HONRO_CORE.drawInkGeometry(c,fx.shape,fx.age/.9);fx.age+=dt;}
        c.restore();this.groundShapes=this.groundShapes.filter(fx=>fx.age<.9);}
      this.drawDamageNumbers(e);
      this.time+=dt;
    }
  };
}

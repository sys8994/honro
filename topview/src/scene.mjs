import {drawFlightGuide} from './flight.mjs';
import {drawTierFall} from './fall-flow.mjs';
import {followField} from './field-camera.mjs';
import {center} from './terrain.mjs';
import {fieldLandscape} from './landscape.mjs';
import {sceneryParts,drawScenery} from './canopy.mjs';
import {cameraView,defaultZoom} from './space.mjs';
import {actorBody,bowPlane} from './body.mjs';
import {fieldActors,fieldBreeze,drawPhysicalShot} from './field-art.mjs';

export function groundScene(Base, space, images, projection, field) {
  const {map,cell}=space;
  const props=map.objects.map(o=>({...o,x:o.x*cell,y:o.y*cell}));
  const scenery=props.map(o=>{const at=projection.forward(o.x,o.y);return {o,at,parts:sceneryParts(o,at,images).filter(p=>!o.deck||p.part!=='base')};});
  const rails=(map.decks||[]).filter(d=>d.dimetric&&!d.skin).flatMap(d=>{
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
    constructor(canvas){super(canvas);this.landscape=fieldLandscape(canvas,map,field);this.zoomLevel=defaultZoom;this.departures=new Map();this.groundShapes=[];this.actorArt=fieldActors(images,projection,map.meta.stage>1);this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');}
    event(ev){
      if(ev.type!=='fx'||ev.damage>0&&ev.targetId)return super.event(ev);
      if(ev.name==='skillGeometry'&&ev.text){this.groundShapes.push({shape:JSON.parse(ev.text),age:0});return;}
      if(ev.name==='lightningBolt'&&ev.targetId){
        const target=this.lastEngine?.unit(ev.targetId);
        if(target){const q=projection.forward(target.x,center(target).y),body=actorBody(target),y=q.y-body.size-body.lift;
          return super.event({...ev,x:q.x,x2:q.x,y:y-100,y2:y,size:ev.size*.55});}
      }
      const p=projection.forward(ev.x,ev.y),end=Number.isFinite(ev.x2)?projection.forward(ev.x2,ev.y2):null;
      const projected={...ev,...p,y:p.y-bowPlane,size:ev.name==='text'?ev.size:ev.size*.45,...(end?{x2:end.x,y2:end.y-bowPlane}:{})};
      super.event(projected);
    }
    world(x,y){const {w:width,h:height}=this.viewport??this.size(),k=this.zoomLevel;
      return projection.inverse((x-width*.5)/k+this.cx,(y-height*.5)/k+this.cy);}
    screenPoint(x,y){const p=projection.forward(x,y),{w:width,h:height}=this.viewport??this.size();
      return {x:(p.x-this.cx)*this.zoomLevel+width*.5,y:(p.y-this.cy)*this.zoomLevel+height*.5};}
    pickScreenUnit(point,padding=2,actors=this.visibleActors){
      if(!actors?.length)return null;
      const world=this.world(point.x,point.y),p=projection.forward(world.x,world.y);
      for(let i=actors.length-1;i>=0;i--){
        const {art,at,u}=actors[i];
        if(!u.dead&&!u.eaterCapturedBy&&this.actorArt.hit(art,p.x-at.x,p.y-at.y,padding/this.zoomLevel))return u;
      }
      return null;
    }
    damageNumberAnchor(u,ev){
      if(!u){const p=this.screenPoint(ev.x,ev.y);return {x:p.x,y:p.y-bowPlane*this.zoomLevel};}
      const b=actorBody(u),foot=center(u),p=this.screenPoint(foot.x,foot.y);
      return {x:p.x,y:p.y-(b.size+b.lift+4)*this.zoomLevel};
    }
    initializeFieldCamera(u){
      const p=u?projection.forward(u.x,center(u).y):{x:field.width/2,y:field.height/2};
      this.placeCamera(p.x,p.y-(u?actorBody(u).size*.51:0),defaultZoom);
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
      const k=Math.max(zoom,w/field.width,h/field.height);
      const cx=(a.x+b.x)/2-(rect.x+rect.w/2-w/2)/k,cy=(a.y+b.y)/2-(rect.y+rect.h/2-h/2)/k;
      const v=cameraView(field.width,field.height,w,h,k,cx,cy,0);
      return {camera:{...projection.inverse(v.x,v.y),scale:v.zoom*worldScale.x},
        boundary:{overscanX:v.x!==cx,overscanY:v.y!==cy}};
    }
    placeCamera(x,y,zoom=this.zoomLevel){
      const {w,h}=this.viewport??this.size();
      const cinema=this.storyFrame||this.storyTween?.released;
      const v=cameraView(field.width,field.height,w,h,zoom,x,y,cinema?0:undefined);
      this.cx=v.x;this.cy=v.y;this.zoomLevel=v.zoom;
      const world=projection.inverse(v.x,v.y);this.x=world.x;this.y=world.y;this.scale=v.zoom*worldScale.x;
    }
    pan(x,y,gesture=false){globalThis.HonroReinforcementCamera.cancel(this,gesture);this.placeCamera(this.cx+x,this.cy+y);}
    centerAt(x,y,gesture=false){globalThis.HonroReinforcementCamera.cancel(this,gesture);const p=projection.forward(x,y);this.placeCamera(p.x,p.y);}
    zoom(f,x,y,gesture=false){const before=this.world(x,y);this.placeCamera(this.cx,this.cy,this.zoomLevel*f);
      const after=this.world(x,y),d=projection.forward(before.x-after.x,before.y-after.y);this.pan(d.x,d.y,gesture);}
    render(e,dt,selected,power,charging,effectDt=dt,paused=false){
      this.lastEngine=e;const c=this.ctx,b=e.b,{w,h,d:dpr}=this.viewport=this.size(b);
      this.battle=b;this.settleHitFeedback?.(e,paused||this.storyFrozen);
      followField(this,e,dt,projection,w,h);const k=this.zoomLevel;
      this.landscape.place(this.cx,this.cy,k,w,h);
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
      c.translate(w*.5-this.cx*k,h*.5-this.cy*k);c.scale(k,k);
      const time=this.reducedMotion.matches?0:this.time;
      const view={x:this.cx-w/(2*k),right:this.cx+w/(2*k),y:this.cy-h/(2*k),bottom:this.cy+h/(2*k)};
      breeze(c,time,view);
      const paintPoint=(v)=>projection.forward(v.x,v.y);
      const ring=(p,rx,color,fill)=>{c.beginPath();c.ellipse(p.x,p.y,rx,rx*.52,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}c.strokeStyle=color;c.lineWidth=1.25;c.stroke();};
      const label=(p,text,color)=>{c.font='600 10px sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#17221eef';c.strokeText(text,p.x,p.y);c.fillStyle=color;c.fillText(text,p.x,p.y);};
      const line=(pts,color,width=1.5,dash=[])=>{if(!pts.length)return;c.beginPath();c.setLineDash(dash);pts.forEach((v,i)=>{const a=paintPoint(v);if(i)c.lineTo(a.x,a.y);else c.moveTo(a.x,a.y);});c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([]);};
      const drawables=[],visibleParts=[],actors=[];
      if(b.stakes?.length){
        c.save();c.scale(worldScale.x,worldScale.y);
        globalThis.HONRO_CORE.drawStakes(c,e,time,k*Math.sqrt(worldScale.x*worldScale.y),selected);c.restore();
      }
      for(const rail of rails)if(rail.depth>=view.y&&rail.depth<=view.bottom+12)drawables.push({depth:rail.depth,draw:()=>rail.draw(c)});
      for(const {o,at,parts} of scenery){
        if(Math.abs(at.x-this.cx)>w/(2*k)+o.width||Math.abs(at.y-this.cy)>h/(2*k)+o.height)continue;
        for(const part of parts){visibleParts.push(part);drawables.push({depth:part.depth,draw(){drawScenery(c,part,time);}});}
      }
      for(const m of b.honroMarkers.filter(m=>m.type==='exit'||m.type==='rest'&&!m.collected)){
        const a=paintPoint(m);ring(a,m.type==='exit'?19:8,m.type==='exit'?'#eed38b':'#e3a35a','#d8b66628');
        if(m.type==='exit')label({x:a.x,y:a.y-9},m.label,'#f0d999');
      }
      if(map.meta.stage>1){
        for(const m of b.honroMarkers){
          if(m.collected||!m.action||m.action==='climbSite')continue;
          const target=m.target&&b.units.find(u=>u.id===m.target);if(target?.dead)continue;
          const a=paintPoint(target?center(target):m);
          ring(a,12,'#cbb67b','#b1964925');label({x:a.x,y:a.y+17},m.label||m.id,'#e0cda0');
        }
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
        if([2,6,10].includes(b.honroStage)){
          const a=paintPoint(space.point('exit'));ring(a,22,'#d2c090','#998b4724');
          label({x:a.x,y:a.y-12},({2:'나루로 가는 길',6:'북문 쉼터',10:'동쪽 외문'})[b.honroStage],'#dfc996');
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
      for(const u of b.units){
        if(u.dead&&!this.departures.has(u.id))this.departures.set(u.id,this.time);
        if(!u.dead)this.departures.delete(u.id);
        const elapsed=u.dead?this.time-this.departures.get(u.id):0;if(elapsed>1.45)continue;
        const p=center(u),at=paintPoint(p),body=actorBody(u);
        if(at.x<view.x-60||at.x>view.right+60||at.y<view.y-10||at.y>view.bottom+100)continue;
        const airborne=u.airborne&&b.projectiles.find(q=>q.body&&q.owner===u.id&&q.planar?.lob);
        const ground={...at};if(airborne)at.y-=globalThis.HONRO_CORE.arcSample(airborne).height;
        const art=this.actorArt.frame(u,charging,b.active===u.id,time);
        const visible=u.dead?Math.max(0,Math.min(1,(1.45-elapsed)/.6)):1;
        const hit=this.hitFlashVisible(u)?(this.reducedMotion.matches ? .38 : .24+.55*(.5+.5*Math.cos(u.hurt*23))):0;
        const entry={depth:ground.y,at,ground,body,u,art};
        if(!u.dead)actors.push(entry);
        drawables.push({depth:ground.y,draw:()=>{
          c.save();c.globalAlpha=visible;this.actorArt.actor(c,art,at,hit);c.restore();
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
        drawables.push({depth:at.y-.2,draw(){
          c.save();c.lineWidth=1.2;c.strokeStyle='#dfc584c4';
          for(const angle of [-.52,Math.PI-.52]){
            c.beginPath();c.ellipse(at.x,at.y,12,4.7,0,angle,angle+1.04);c.stroke();
          }
          c.restore();
        }});
      }
      drawables.sort((a,b)=>a.depth-b.depth);for(const item of drawables)item.draw();
      this.landscape.grade(globalThis.HonroTimeOfDay?.grade(this,b)?.g);
      for(const {at,body,u,art,depth} of actors){
        const near=visibleParts.filter(part=>part.depth>depth&&part.x<at.x+body.size*.58&&part.x+part.width>at.x-body.size*.58&&part.y<at.y&&part.y+part.height>at.y-body.size-body.lift);
        this.actorArt.outline(c,art,at,body,near,u.side!==1,time,this.hoverUnitId===u.id||this.inspectUnitId===u.id);
        if(u.side===0||u.side===2||u.honroAlly||u.awake||u.hurt>0){
          const y=at.y-body.size-body.lift-6;c.fillStyle='#19211de0';c.fillRect(at.x-15,y,30,3);
          c.fillStyle=u.side===0?'#a5bd85':u.side===2||u.honroAlly?'#dfb952':'#bd806e';c.fillRect(at.x-15,y,30*Math.max(0,u.hp/u.maxHp),3);
        }
      }
      const u=e.active,sk=globalThis.HONRO_CORE.SKILLS[selected];
      if(e.canAct()&&sk&&!this.storyFrozen){
        const a=center(u),targetPower=charging?power:(u.lastPower??power);
        this.pred=globalThis.HONRO_CORE.guidePrediction(e,u,sk,targetPower);
        c.save();c.translate(0,-bowPlane);c.scale(worldScale.x,worldScale.y);
        this.arcFx.time=this.time;this.arcFx.scale=k*Math.sqrt(worldScale.x*worldScale.y);
        if(selected==='A09'&&this.plannedTurn)globalThis.HONRO_CORE.drawPlannedArrow(c,this.plannedTurn,this.arcFx.scale);
        else if(this.pred.goal){
          const C=globalThis.HONRO_CORE;C.drawAimDirection(c,e,u,sk,targetPower,charging,this.time,this.arcFx.scale);
          drawFlightGuide(c,C,e,u,sk,this.pred,this.arcFx.scale,worldScale.y);
        }else this.arcFx.predictionGuide(c,e,u,selected,power,charging);
        c.restore();
        if(u.tvPath?.length)line([a,...u.tvPath],'#a4d8ae',1.2,[2,4]);
      }
      for(const shot of b.projectiles){
        const v=projection.forward(shot.vx,shot.vy),pos=paintPoint(shot);
        const plan=globalThis.HONRO_CORE.livePlan(shot),arc=globalThis.HONRO_CORE.arcSample(shot);
        if(plan?.lob&&!shot.body){
          c.save();c.fillStyle='#151914';c.globalAlpha=.38-.0012*arc.height;
          c.beginPath();c.ellipse(pos.x,pos.y,5+arc.height*.014,2.4+arc.height*.008,0,0,Math.PI*2);c.fill();c.restore();
        }
        pos.y-=bowPlane+arc.height;v.y-=arc.slope;
        const kind=!shot.body&&shot.skill.startsWith('A')&&!shot.secondary&&shot.mode!=='ironEmitter'?'arrow':
          plan&&shot.mode.startsWith('gourd')?'gourd':plan&&shot.mode.startsWith('stake')?'stake':null;
        if(shot.mode==='seekChild'&&shot.trail.length>1){
          const tail=shot.trail.slice(-5).map(paintPoint);c.save();c.strokeStyle='#cbc198';c.globalAlpha=.63;c.lineWidth=1;
          c.beginPath();tail.forEach((p,i)=>i?c.lineTo(p.x,p.y-bowPlane):c.moveTo(p.x,p.y-bowPlane));c.lineTo(pos.x,pos.y);c.stroke();c.restore();
        }
        if(kind&&drawPhysicalShot(c,kind,pos,v,shot.age,kind==='arrow'&&shot.skill!=='A01'?shot.color:undefined))continue;
        const q={...shot,...pos,vx:v.x,vy:v.y,trail:(shot.trail||[]).map(point=>{const p=paintPoint(point);p.y-=bowPlane+(point.visualLift||0);return p;})};
        if(this.arcFx){this.arcFx.time=this.time;this.arcFx.scale=k;if(q.body&&plan){
          const trail=q.trail.slice(-7);if(trail.length>1){c.save();c.strokeStyle='rgba(196,198,176,.38)';c.lineWidth=2;
            c.beginPath();trail.forEach((point,i)=>i?c.lineTo(point.x,point.y):c.moveTo(point.x,point.y));c.stroke();c.restore();}
        }else if(q.body)this.arcFx.bodyTrail(c,q);else this.arcFx.projectile(c,q);}
        else this.projectile(c,q);
      }
      if(this.arcFx)this.arcFx.worldFx(c,dt,false,dt);
      else{for(const f of this.effects){f.life+=dt;this.effect(c,f);}this.effects=this.effects.filter(f=>f.life<(f.name==='text'?1.6:.9));}
      if(this.groundShapes.length){c.save();c.translate(0,-bowPlane);c.scale(worldScale.x,worldScale.y);
        for(const fx of this.groundShapes){globalThis.HONRO_CORE.drawInkGeometry(c,fx.shape,fx.age/.9);fx.age+=dt;}
        c.restore();this.groundShapes=this.groundShapes.filter(fx=>fx.age<.9);}
      this.drawDamageNumbers(e);
      this.time+=dt;
    }
  };
}

import {center} from './terrain.mjs';
import {bowPlane} from './body.mjs';
import {questRoles} from './cte/quest-progress.mjs';

export function activeTargets(scene,e){
  const b=e.b,items=scene.storyFrame?.camera?.intent==='objective'&&scene.storyFrameReport?.boxes?.length
    ?scene.storyFrameReport.boxes.map(q=>({id:q.id,x:q.x+q.w/2,y:q.y+q.h/2,story:true}))
    :scene.goalFocus?[scene.goalFocus]:(scene.missionTargets||[]);
  if(b.phase==='won'||b.phase==='lost'||(scene.missionGuide&&globalThis.HonroApp?.dialogue&&!scene.storyFrame))return [];
  return items.filter(t=>!t.done&&Number.isFinite(t.x)&&Number.isFinite(t.y)).map(t=>{
    const u=e.unit(t.target||t.unitId||(t.questRole?null:t.id));
    return u?{...t,...center(u),inactive:u.dead||!e.playerSpiritVisible(u)}:t;
  }).filter(t=>!t.inactive);
}
export function drawAttention(scene,e,ground,ui,lens,projection,time,worldMarkers=false){
  const current=scene.activeTargets||[],destination=e.active?.tvPath?.at(-1);
  const marks=destination?[...current,{...destination,destination:true}]:current;
  const deck=worldMarkers&&scene.uiMarkerBounds;
  let arrow;
  for(const m of marks){
    if(worldMarkers&&m.questRole)continue;
    const p=projection.forward(m.x,m.y),at=lens.screen(p.x,p.y);
    const color=m.destination?'#b1d3bf':m.kind==='hostile'?'#d59b83':'#ead097';
    if(!worldMarkers){
      ground.save();ground.translate(p.x,p.y);ground.scale(1,.55);
      ground.strokeStyle=color;ground.lineWidth=1.6;ground.beginPath();
      const radius=m.destination?9:16+Math.sin(time*2)*1.2;
      for(let i=0;i<4;i++){const start=i*Math.PI/2+.18;ground.moveTo(radius*Math.cos(start),radius*Math.sin(start));ground.arc(0,0,radius,start,start+.92);}
      ground.stroke();ground.restore();
    }
    const covered=deck&&at.x>deck.left&&at.x<deck.right&&at.y>deck.top-14;
    if(!m.destination&&(!scene.missionGuide||m.primary)&&(at.x<18||at.x>lens.w-18||at.y<72||at.y>lens.h-18||covered)&&!arrow){
      arrow={at,color,label:m.label||'목표',floor:covered?deck.top-14:lens.h-22};
    }
  }
  if(arrow&&!scene.storyFrozen&&!globalThis.HonroApp?.dialogue){
    const dx=arrow.at.x-lens.w/2,dy=arrow.at.y-lens.h/2;
    const f=Math.min((lens.w/2-22)/Math.max(1,Math.abs(dx)),(lens.h/2-(dy<0?83:22))/Math.max(1,Math.abs(dy)));
    const x=lens.w/2+dx*f,y=Math.max(lens.w<500?108:85,Math.min(arrow.floor,lens.h/2+dy*f));
    ui.save();ui.translate(x,y);ui.rotate(Math.atan2(dy,dx));ui.fillStyle=arrow.color;ui.strokeStyle='#262c28';ui.lineWidth=2;
    ui.beginPath();ui.moveTo(7,0);ui.lineTo(-5,-5);ui.lineTo(-2,0);ui.lineTo(-5,5);ui.closePath();ui.stroke();ui.fill();ui.restore();
    ui.save();ui.textAlign=x>lens.w/2?"right":"left";ui.font=globalThis.HonroTopview?.canvasFont?.('label','600 11px sans-serif')??'600 11px sans-serif';ui.lineWidth=3;ui.strokeStyle="#18221e";ui.fillStyle=arrow.color;const tx=x+(x>lens.w/2?-10:10);ui.strokeText(arrow.label,tx,y+4);ui.fillText(arrow.label,tx,y+4);ui.restore();
  }
}

const inFrame=(p,w,h,pad=16)=>p.depth>.08&&p.x>=pad&&p.x<=w-pad&&p.y>=pad&&p.y<=h-pad;
const trim=(x,min,max)=>Math.max(min,Math.min(max,x));

export function questEdge(at,w,h,top,bottom){
  // Multiplying by depth recovers the camera-plane direction on either
  // side of the near plane, including off-axis camera shifts.
  const dx=at.bearingX??(at.x-w/2)*at.depth;
  let dy=at.bearingY??(at.y-h/2)*at.depth;
  if(Math.hypot(dx,dy)<1e-7)dy=at.depth>0?-1:1;
  const cy=trim(h/2,top,bottom),cx=w/2;
  const f=Math.min(dx?(cx-22)/Math.abs(dx):Infinity,
    dy?(dy<0?cy-top:bottom-cy)/Math.abs(dy):Infinity);
  return {x:cx+dx*f,y:cy+dy*f,angle:Math.atan2(dy,dx)};
}

// The field and the minimap use the same shapes as the world inscriptions.
export const questGlyphs={
  destination:[[0,-1],[1,0],[0,1],[-1,0],[0,-1]],
  witness:[[-1,-.72],[1,-.72],[1,.4],[0,.4],[-.55,1],[-.55,.4],[-1,.4],[-1,-.72]],
  object:[[-.8,-.92],[.65,-.92],[.82,.85],[-.8,.85],[-.8,-.92]],
  ritual:[[0,-1],[.26,-.26],[1,0],[.26,.26],[0,1],[-.26,.26],[-1,0],[-.26,-.26],[0,-1]],
  hostile:[[0,-1],[1,.55],[0,.25],[-1,.55],[0,-1]],
  destructible:[[-.85,-.85],[.85,-.85],[.85,.85],[-.85,.85],[-.85,-.85]],
  rescue:[[0,-1],[0,1],null,[-1,0],[1,0]],
  protect:[[-.85,-.8],[.85,-.8],[.68,.37],[0,1],[-.68,.37],[-.85,-.8]],
  blocker:[[-.65,-.65],[.65,.65],null,[-.65,.65],[.65,-.65]]
};
export function traceQuestGlyph(ctx,role,x,y,r){
  const glyph=questGlyphs[role]??questGlyphs.destination;
  ctx.beginPath();
  let start=true;
  for(const point of glyph){
    if(!point){start=true;continue;}
    const [u,v]=point;
    if(start)ctx.moveTo(x+u*r,y+v*r);
    else ctx.lineTo(x+u*r,y+v*r);
    start=false;
  }
}

export function prepareQuestTargets(scene,e,actors,lens,tactical,aiming){
  if(!scene.missionGuide&&!scene.questFrame)return;
  const rows=scene.questFrame??=[];
  const actorVisibility=scene.questActorVisibility??=new Map();
  actorVisibility.clear();
  rows.length=0;
  scene.questDirection=null;
  scene.questRenderGuide=scene.missionGuide;
  if(!scene.missionGuide||scene.storyFrozen||scene.cutscene||globalThis.HonroApp?.dialogue)return;
  let primary;
  for(const mark of scene.activeTargets){
    if(!mark.questRole)continue;
    const unit=mark.unitId&&e.unit(mark.unitId);
    const foot=unit?scene.presentedActorWorld(e,unit):Number.isFinite(mark.z)?
      {...e.combat3d.toWorldXY(mark.x,mark.y),z:mark.z,surfaceId:mark.surfaceId}:scene.pointXYZ(mark.x,mark.y);
    const entry=unit&&actors.get(unit.id);
    const head=entry?{x:entry.renderFoot.x,y:entry.renderFoot.z,z:entry.renderFoot.y+(entry.body.size+6)/40}:
      {x:foot.x,y:foot.y,z:foot.z+(unit?.h??25)/40};
    const at=scene.questProjection(head,lens);
    const inside=inFrame(at,lens.w,lens.h);
    const visible=inside&&(unit?!!entry&&scene.actorVisible(entry):scene.questSiteVisible(mark.id,head));
    if(unit&&inside&&entry)actorVisibility.set(unit.id,visible);
    const row={mark,foot,at,inside,visible};
    rows.push(row);
    if(mark.primary)primary=row;
  }
  if(!primary)return;
  const active=e.active,from=active&&e.actorWorld(active);
  if(!from)return;
  if(tactical&&!aiming&&inFrame(scene.screenXYZ(from),lens.w,lens.h,42)&&
    Math.hypot(primary.foot.x-from.x,primary.foot.y-from.y)>.9){
    scene.questDirection={from:{...from,surfaceId:from.surfaceId??active.tvCteSupport?.surfaceId},angle:Math.atan2(primary.foot.y-from.y,primary.foot.x-from.x)};
  }
  const rise=primary.foot.z-from.z;
  const distance=Math.round(Math.hypot(primary.foot.x-from.x,primary.foot.y-from.y,rise));
  primary.measure=distance+' m'+(Math.abs(rise)>=1.5?' · '+(rise>0?'↑':'↓')+Math.round(Math.abs(rise))+' m':'');
}

export function drawQuestTargets(scene,ui,lens,aiming){
  const rows=scene.questFrame;
  if(!rows?.length)return;
  const cover=scene.actingMarkerCover?.rects??[];
  const deck=scene.uiMarkerBounds;
  const narrow=lens.w<520;
  const occupied=(x,y,w=8)=>cover.some(r=>x+w>=r.left&&x-w<=r.right&&y+9>=r.top&&y-9<=r.bottom)||
    deck&&x+w>=deck.left&&x-w<=deck.right&&y+9>=deck.top;
  ui.save();
  ui.font=globalThis.HonroTopview.canvasFont?.('label','600 13px sans-serif')??'600 13px sans-serif';
  ui.textBaseline='middle';
  let blockers=0;
  for(const {mark,at,visible,inside,measure} of rows){
    const style=questRoles[mark.questRole];
    const steadyAim=aiming&&Math.abs(at.x-lens.w/2)<70&&Math.abs(at.y-lens.h/2)<68;
    const dot=mark.questRole==='blocker';
    const name=mark.label;
    const status=mark.status;
    if(visible&&!steadyAim){
      if(dot&&(blockers>=3||aiming))continue;
      const title=dot?'':name+(status&&!aiming?' · '+status:'');
      const width=title?Math.ceil(ui.measureText(title).width)+33:18;
      const x=trim(at.x,width/2+4,lens.w-width/2-4),y=at.y-17;
      if(!occupied(x,y,width/2)){
        const left=x-width/2;
        ui.fillStyle='#171c19f2';ui.fillRect(left,y-10,width,20);
        ui.strokeStyle=style.color;ui.lineWidth=1.65;
        traceQuestGlyph(ui,mark.questRole,left+(title?11:9),y,4.8);ui.stroke();
        if(title){ui.textAlign='left';ui.fillStyle='#eee4cc';ui.fillText(title,left+22,y);}
        if(dot)blockers++;
        continue;
      }
    }
    if(!mark.primary)continue;
    const hidden=inside&&!visible;
    const label=style.name+' · '+name+(hidden?' · 가림':'');
    const top=Math.min(lens.h*.48,Math.max(narrow?112:82,...cover.filter(r=>r.top<lens.h*.4).map(r=>r.bottom+16)));
    const bottom=Math.max(top+4,Math.min(lens.h-24,deck?.top-22||Infinity));
    const p=questEdge(at,lens.w,lens.h,top,bottom);
    const width=Math.min(lens.w-48,Math.ceil(Math.max(ui.measureText(label).width,ui.measureText(measure??'').width))+16);
    const align=p.x>lens.w/2?-1:1;
    const x=trim(p.x+(align===1?13:-width-13),5,lens.w-width-5);
    const y=trim(p.y-(measure?15:10),4,lens.h-(measure?35:24));
    ui.fillStyle='#171c19f2';ui.fillRect(x,y,width,measure?34:21);
    ui.save();ui.translate(p.x,p.y);ui.rotate(p.angle);
    ui.fillStyle=style.color;ui.strokeStyle='#171c19';ui.lineWidth=3;
    ui.beginPath();ui.moveTo(8,0);ui.lineTo(-5,-5);ui.lineTo(-5,5);ui.closePath();ui.stroke();ui.fill();ui.restore();
    ui.textAlign='left';ui.fillStyle=style.color;ui.fillText(label,x+8,y+10,width-16);
    if(measure){ui.fillStyle='#eee4cc';ui.fillText(measure,x+8,y+25,width-16);}
  }
  ui.restore();
}

// The native painter continues to own effect timing, particles and glyphs.
export function drawFieldFx(fx,ground,ui,lens,projection,dt){
  const axis=projection.forward(1,1);
  fx.worldFx(ground,dt,false,dt,f=>{
    const a=projection.forward(f.x,f.y);
    if(f.kind==='text'){
      const pos=lens.screen(a.x,a.y);return {ctx:ui,fx:{...f,...pos}};
    }
    if(f.kind==='lightningBolt'||f.kind==='meteor'||f.kind==='line'&&f.x2===undefined){
      const base=lens.lifted(a.x,a.y,f.headHeight??bowPlane),p=lens.screen(base.x,base.y);
      const unit=axis.x*p.scale;
      // A vertical bolt is anchored at the victim's head. Scale the entire
      // native effect, including its width and branches, at that depth.
      return {ctx:ui,transform:[unit,0,0,unit,p.x,p.y],fx:{...f,x:0,y:f.kind==='lightningBolt'?-100/axis.x:0,x2:f.x2===undefined?undefined:0,y2:0}};
    }
    if(f.kind==='spark'||f.kind==='slash'||f.kind==='swordCut'){
      // swordCut.x2 is a facing sign and y2 a cut variant, not coordinates.
      return {ctx:ground,transform:lens.planeTransform(axis,bowPlane),fx:f};
    }
    return {ctx:ground,transform:[axis.x,0,0,axis.y,0,0],fx:f};
  });
}

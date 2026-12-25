import {center} from './terrain.mjs';
import {bowPlane} from './body.mjs';
import {questRoles,questGlyphs} from './cte/quest-progress.mjs';
import {busyQuest} from './cte/quest-guidance.mjs';

export function activeTargets(scene,e){
  const b=e.b,items=scene.storyFrame?.camera?.intent==='objective'&&scene.storyFrameReport?.boxes?.length
    ?scene.storyFrameReport.boxes.map(q=>({id:q.id,x:q.x+q.w/2,y:q.y+q.h/2,story:true}))
    :scene.goalFocus?[scene.goalFocus]:(scene.missionTargets||[]);
  if(b.phase==='won'||b.phase==='lost'||(scene.missionGuide&&globalThis.HonroApp?.dialogue&&!scene.storyFrame))return [];
  const targets=[];
  for(const t of items){
    if(t.done||!Number.isFinite(t.x)||!Number.isFinite(t.y))continue;
    const id=t.target||t.unitId||(!t.questRole&&t.id);
    const unit=id&&e.unit(id);
    if(unit&&(unit.dead||!e.playerSpiritVisible(unit)))continue;
    targets.push(unit?{...t,...center(unit),unit}:t);
  }
  return targets;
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

// Where along a ray from `from` the band low..high is entered and left.
function band(from,way,low,high){
  if(!way)return low<from&&from<high?[-Infinity,Infinity]:[Infinity,-Infinity];
  const a=(low-from)/way,b=(high-from)/way;
  return a<b?[a,b]:[b,a];
}

// The way to a goal out of sight ends at the frame, or at the first panel of
// the HUD that stands on that way. left and right: how far the words reach
// from the arrow to either side.
export function questEdge(at,w,h,top,bottom,cover=[],left=8,right=8){
  // Multiplying by depth recovers the camera-plane direction on either
  // side of the near plane, including off-axis camera shifts.
  const dx=at.bearingX??(at.x-w/2)*at.depth;
  let dy=at.bearingY??(at.y-h/2)*at.depth;
  if(Math.hypot(dx,dy)<1e-7)dy=at.depth>0?-1:1;
  const cy=trim(h/2,top,bottom),cx=w/2;
  let f=Math.min(dx?Math.max(0,cx-Math.max(22,(dx>0?right:left)+5))/Math.abs(dx):Infinity,
    dy?(dy<0?cy-top:bottom-cy)/Math.abs(dy):Infinity);
  for(const r of cover){
    const across=band(cx,dx,r.left-right-2,r.right+left+2),down=band(cy,dy,r.top-21,r.bottom+16);
    const enter=Math.max(across[0],down[0]);
    if(enter>=0&&enter<Math.min(across[1],down[1],f))f=enter;
  }
  return {x:cx+dx*f,y:cy+dy*f,angle:Math.atan2(dy,dx)};
}

// The field and the minimap use the same shapes as the world inscriptions.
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
  scene.questBearing=null;
  scene.questPrimary=null;
  scene.questWalker=null;
  scene.questRenderGuide=scene.missionGuide;
  if(!scene.missionGuide||scene.storyFrozen||scene.cutscene||globalThis.HonroApp?.dialogue)return;
  let primary;
  for(const mark of scene.activeTargets){
    if(!mark.questRole)continue;
    const unit=mark.unitId&&(mark.unit??e.unit(mark.unitId));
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
  scene.questPrimary=primary;
  // The way there is for whoever may walk it now: not while an arrow flies,
  // its result is watched or the others move.
  const active=!busyQuest(e.b)&&e.active,from=active&&e.actorWorld(active);
  if(!from)return;
  const dx=primary.foot.x-from.x,dy=primary.foot.y-from.y;
  if((tactical||scene.questFeedback?.active?.kind==='recall'||scene.questFeedback?.requested)&&!aiming&&
    dx*dx+dy*dy>.81&&inFrame(scene.screenXYZ(from),lens.w,lens.h,42)){
    const direction={from:{...from,surfaceId:from.surfaceId??active.tvCteSupport?.surfaceId},angle:Math.atan2(dy,dx)};
    scene.questBearing=direction;
    if(tactical)scene.questDirection=direction;
  }
  const feet=scene.screenXYZ(from),head=scene.screenXYZ({...from,z:from.z+((actors.get(active.id)?.body.size??66)+6)/40});
  if(Math.min(feet.depth,head.depth)>.1){
    const half=Math.max(18,(feet.y-head.y)*.18);
    scene.questWalker={left:feet.x-half,right:feet.x+half,top:head.y-6,bottom:feet.y+4};
  }
  const rise=primary.foot.z-from.z;
  const distance=Math.round(Math.hypot(dx,dy,rise));
  primary.measure=distance+' m'+(Math.abs(rise)>=1.5?' · '+(rise>0?'↑':'↓')+Math.round(Math.abs(rise))+' m':'');
}

// The words hang from the arrow towards the middle of the view, or outwards
// where a panel leaves more room on that side. No panel and nobody who is to
// walk stands under them: they move along the rim to the nearest free place,
// and only the arrow keeps to the true way. Without one they wait.
export function questRim(at,{w,h},top,cover,width,walker){
  const bottom=h-24,reach=13+width,middle=trim(h/2,top,bottom);
  const angle=questEdge(at,w,h,top,bottom).angle,taken=walker?[...cover,walker]:cover;
  const place=way=>{
    const [left,right]=[[reach,8],[8,reach]].map(sides=>{
      const p=questEdge({depth:1,bearingX:Math.cos(way),bearingY:Math.sin(way)},w,h,top,bottom,cover,...sides);
      const x=sides[0]===reach?p.x-reach:p.x+13,y=p.y-15,from=Math.min(x,p.x-8),to=Math.max(x+width,p.x+8);
      return taken.some(r=>from<r.right&&to>r.left&&y<r.bottom&&y+34>r.top)?null:
        {p:{...p,angle},x,y,far:Math.hypot(p.x-w/2,p.y-middle)};
    });
    const [inward,outward]=Math.cos(way)>0?[left,right]:[right,left];
    return inward&&!(outward?.far>inward.far+1)?inward:outward;
  };
  let found=place(angle);
  for(let turn=4;!found&&turn<=72;turn+=4)for(const side of [1,-1])if(!found&&(found=place(angle+side*turn*Math.PI/180))){
    for(let step=2,near=turn-2;step>.05;step/=2){
      const closer=place(angle+side*near*Math.PI/180);
      if(closer)found=closer;
      near+=closer?-step/2:step/2;
    }
  }
  return found;
}

function questTextWidth(scene,ui,text){
  if(scene.questFont!==ui.font){
    scene.questFont=ui.font;
    scene.questTextWidths=new Map();
  }
  const cache=scene.questTextWidths;
  let width=cache.get(text);
  if(width===undefined){
    width=Math.ceil(ui.measureText(text).width);
    if(cache.size>=24)cache.clear();
    cache.set(text,width);
  }
  return width;
}

export function questDisplayColor(scene,role,primary){
  return scene.questHighContrast?'#fff5cf':primary&&scene.questResonance?'#b9e4df':questRoles[role]?.color??'#ffdf91';
}

export function drawQuestTargets(scene,ui,lens,aiming,labels){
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
    const status=mark.status,color=questDisplayColor(scene,mark.questRole,mark.primary);
    if(visible&&!steadyAim){
      if(dot&&(blockers>=3||aiming))continue;
      const title=dot?'':name+(status&&!aiming?' · '+status:'');
      const width=title?Math.min(lens.w-8,questTextWidth(scene,ui,title)+33):18;
      const x=trim(at.x,width/2+4,lens.w-width/2-4),y=at.y-17;
      if(!occupied(x,y,width/2)){
        const left=x-width/2;
        labels?.push({x,y,half:width/2});
        ui.fillStyle=scene.questHighContrast?'#090a09':'#171c19f2';ui.fillRect(left,y-10,width,20);
        ui.strokeStyle=color;ui.lineWidth=scene.questHighContrast||mark.primary&&scene.questResonance?2.2:1.65;
        traceQuestGlyph(ui,mark.questRole,left+(title?11:9),y,4.8);ui.stroke();
        if(title){ui.textAlign='left';ui.fillStyle=scene.questHighContrast?'#fff':'#eee4cc';ui.fillText(title,left+22,y,width-28);}
        if(dot)blockers++;
        continue;
      }
    }
    if(!mark.primary||!measure)continue;
    const hidden=inside&&!visible;
    const label=style.name+' · '+name+(hidden?' · 가림':'');
    const width=Math.min(lens.w/2-18,Math.max(questTextWidth(scene,ui,label),questTextWidth(scene,ui,measure))+16);
    const rim=questRim(at,lens,narrow?112:Math.min(82,lens.h*.17),
      [...scene.encounterCover(),...(scene.actingMarkerCover?.small??[])],width,scene.questWalker);
    if(!rim)continue;
    const {p,x,y}=rim;
    labels?.push({x:x+width/2,y:y+15,half:width/2});
    ui.fillStyle=scene.questHighContrast?'#090a09':'#171c19f2';ui.fillRect(x,y,width,34);
    ui.save();ui.translate(p.x,p.y);ui.rotate(p.angle);
    ui.fillStyle=color;ui.strokeStyle='#171c19';ui.lineWidth=3;
    ui.beginPath();ui.moveTo(8,0);ui.lineTo(-5,-5);ui.lineTo(-5,5);ui.closePath();ui.stroke();ui.fill();ui.restore();
    ui.textAlign='left';ui.fillStyle=color;ui.fillText(label,x+8,y+10,width-16);
    ui.fillStyle='#eee4cc';ui.fillText(measure,x+8,y+25,width-16);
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

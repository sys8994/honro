import {center} from './terrain.mjs';
import {bowPlane} from './body.mjs';

export function activeTargets(scene,e){
  const b=e.b,items=scene.storyFrame?.camera?.intent==='objective'&&scene.storyFrameReport?.boxes?.length
    ?scene.storyFrameReport.boxes.map(q=>({id:q.id,x:q.x+q.w/2,y:q.y+q.h/2,story:true}))
    :scene.goalFocus?[scene.goalFocus]:(scene.missionTargets||[]);
  if(b.phase==='won'||b.phase==='lost')return [];
  return items.filter(t=>!t.done&&Number.isFinite(t.x)&&Number.isFinite(t.y)).map(t=>{
    const u=e.unit(t.target||t.unitId||t.id);
    return u?{...t,...center(u),inactive:u.dead||!e.playerSpiritVisible(u)}:t;
  }).filter(t=>!t.inactive);
}
export function drawAttention(scene,e,ground,ui,lens,projection,time,worldMarkers=false){
  const current=scene.activeTargets||[],destination=e.active?.tvPath?.at(-1);
  const marks=destination?[...current,{...destination,destination:true}]:current;
  const deck=worldMarkers&&scene.uiMarkerBounds;
  let arrow;
  for(const m of marks){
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
    if(!m.destination&&(at.x<18||at.x>lens.w-18||at.y<72||at.y>lens.h-18||covered)&&!arrow){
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

const wardTints=new Set(['#b4d8d1','#b6d1c1','#b9c9c3']);
const restoreTints=new Set(['#b6c79f','#b8d2bc','#bfcbb6','#c8cebf']);

export function supportVisual(e,event){
  if(!e?.usesWorldCombat)return null;
  const {name,color,text,actorVisual}=event;
  if(actorVisual){
    const {targetId,kind,skill,rank}=actorVisual;
    if(!e.unit(targetId))return null;
    return {kind,color,receiver:targetId,skill,rank};
  }
  // Old emitters may still supply the base effect (without any rank). If
  // their planar origin is ambiguous, retain the original painter instead.
  const kind=name==='circulation'?'circulation':name==='ring'&&wardTints.has(color)?'ward':
    name==='ring'&&restoreTints.has(color)||name==='text'&&text==='회기'?'restore':
    name==='text'&&text==='합세'?'ward':null;
  if(!kind)return null;
  const receivers=e.b.units.filter(u=>!u.dead&&Math.abs(u.x-event.x)<.01&&
    event.y>=u.y-u.h-42&&event.y<=u.y+.01);
  if(receivers.length!==1)return null;
  return {kind,color,receiver:receivers[0].id};
}

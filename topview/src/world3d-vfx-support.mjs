const wardTints=new Set(['#b4d8d1','#b6d1c1','#b9c9c3']);
const restoreTints=new Set(['#b6c79f','#b8d2bc','#bfcbb6','#c8cebf']);

export function supportVisual(e,event){
  const {name,color,text}=event;
  const kind=name==='circulation'?'circulation':name==='ring'&&wardTints.has(color)?'ward':
    name==='ring'&&restoreTints.has(color)||name==='text'&&text==='회기'?'restore':
    name==='text'&&text==='합세'?'ward':null;
  if(!kind||!e?.usesWorldCombat)return null;
  const receiver=e.b.units.find(u=>!u.dead&&Math.abs(u.x-event.x)<.01&&
    event.y>=u.y-u.h-42&&event.y<=u.y+.01);
  if(!receiver)return null;
  return {kind,color,receiver:receiver.id};
}

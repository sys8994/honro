// The packs as they were laid out by editable/cte/act1-world/packs.mjs, and one body of
// each kind for the page to get ready before the road opens.
const file=new URL('../../data/openworld/packs.json',import.meta.url);
const laid=await fetch(file).then(r=>{if(!r.ok)throw Error('몬스터 배치를 읽지 못했습니다.');return r.json();});
export const packs=laid.packs.map(row=>({...row,who:row.who.map(([kind,level,x,y,z,elite,name,scale])=>
  ({kind:laid.kinds[kind],level,x,y,z,...(elite&&{elite:true}),...(name&&{name:laid.names[name-1]}),...(scale!==1&&{scale})}))}));
const standing={site:'start',level:1,role:'kinds'};
export const bestiary=Object.fromEntries(laid.kinds.map(kind=>['kinds/'+kind,{...standing,kind}]));

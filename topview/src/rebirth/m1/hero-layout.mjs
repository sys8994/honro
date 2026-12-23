// Where the pieces of the pass stand, as one composition round the anchors of
// PASS. The map compiler turns the solid ones into entities; the game draws
// any that a packet does not carry. Data only: no renderer here.
//
// `at`: metres from the anchor in its own frame, x right and y toward the
// viewer (south at yaw 0). `turn` adds to the anchor's yaw.
const place=(anchor,[x,y],yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [anchor[0]+c*x+s*y,anchor[1]+c*y-s*x];};
const round=v=>Math.round(v*1000)/1000;

const scenes={
  tree:[{id:'pass-dangsan',asset:'dangsan',at:[0,0]}],
  shrine:[
    {id:'pass-seonang',asset:'seonang_dol',at:[-2.35,.35],turn:.15},
    {id:'pass-dangjip',asset:'dangjip',at:[1.75,-.55],turn:-.12},
  ],
  camp:[
    {id:'pass-leanto',asset:'lean_to',at:[0,-.4]},
    {id:'pass-hearth',asset:'fire_ring',at:[.45,1.75],turn:.4,loose:true},
    {id:'pass-camp-rick',asset:'wood_rick_v2',at:[2.75,.35],turn:-1.25},
  ],
  cart:[{id:'pass-cart',asset:'cart_wreck',at:[0,0]}],
};
// The yard lies along the terrace beside the first chute; +y runs down it.
const yard=[
  {id:'pass-chop',asset:'chop_block',at:[3.0,-.35],turn:.6},
  {id:'pass-rick-a',asset:'wood_rick_v1',at:[-3.5,-.15],turn:.12},
  {id:'pass-rick-b',asset:'wood_rick_v2',at:[4.9,-.5],turn:-.30},
  {id:'pass-jige',asset:'jige',at:[3.3,-1.75],turn:-.5},
];
// Wayside cairns stand by the lanterns, on the hill side of the path.
const waymarks=[[1,'pass_cairn_v1',[-1.35,-.55]],[3,'pass_cairn_v2',[-1.15,-.60]],[0,'pass_cairn_v2',[1.35,-.45]]];

export function heroLayout(pass){
  const rows=[],put=(piece,anchor,yaw)=>{
    const [x,y]=place(anchor,piece.at,yaw);
    rows.push({id:piece.id,asset:piece.asset,x:round(x),y:round(y),rotation:round(yaw+(piece.turn??0)),scale:1,...(piece.loose?{loose:true}:null)});
  };
  for(const [name,pieces] of Object.entries(scenes))if(pass[name])for(const piece of pieces)put(piece,pass[name].xy,pass[name].yaw??0);
  const [chute]=pass.logs??[];
  if(chute)for(const piece of yard)put(piece,chute.xy,Math.atan2(chute.dir[0],chute.dir[1]));
  for(const [i,asset,at] of waymarks){const lamp=pass.lamps?.[i];if(lamp)put({id:'pass-cairn-'+i,asset,at,turn:i*1.7},lamp.xy,0);}
  return rows;
}
// Rows for the map compiler. Loose pieces have no body and stay with the view.
export const heroEntities=pass=>heroLayout(pass).filter(row=>!row.loose).map(row=>({kind:'doodad',...row}));
// Woods, stones and undergrowth keep out of the way of these. `room` is how far
// a far-wood tree stands off, `radius` how far the turf does.
const room={dangsan:[11,1.9],seonang_dol:[4,1.35],dangjip:[4.5,1.5],pass_cairn:[2,.6],chop_block:[3,.45],wood_rick:[3,.95],jige:[2.5,.4],lean_to:[4.5,1.7],fire_ring:[3,.75],cart_wreck:[5,1.5]};
export function withHero(packet,pass){
  const have=new Map((packet.placements??[]).map(p=>[p.id,p])),rows=heroLayout(pass),wide=row=>{const [far,near]=room[row.asset.replace(/_v\d+$/,'')];return {room:far,radius:near};};
  const fresh=rows.filter(r=>!have.has(r.id)).map(r=>({kind:'doodad',...r,...wide(r)}));
  return {...packet,placements:[...(packet.placements??[]).map(p=>room[p.asset?.replace(/_v\d+$/,'')]?{...p,...wide(p)}:p),...fresh]};
}
export const heroAssets=['dangsan','seonang_dol','dangjip','pass_cairn_v1','pass_cairn_v2','chop_block','wood_rick_v1','wood_rick_v2','jige','lean_to','cart_wreck'];

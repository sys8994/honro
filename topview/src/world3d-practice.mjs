// Practice uses the authored internal CTE field and its support sockets.
export function placePractice(b,space,spatial){
  if(!spatial.cte)throw Error('허공터 지도 판본이 일치하지 않습니다.');
  const used=new Map();
  for(const u of b.units){
    if(u.side===0)u.focus=u.maxFocus=9999;
    const station=u.honroTrainingStation;
    const slot=used.get(station)??0;
    used.set(station,slot+1);
    const anchor=spatial.placements.find(p=>station?p.practiceStation===station&&p.slot===slot:p.id==='p-archer');
    if(!anchor)throw Error('허공터 발점 누락 '+(station??u.id));
    // The map authors each slot for one kind of monster (a group that belongs there).
    if(station&&anchor.asset&&u.honroTrainingKind&&anchor.asset!==u.honroTrainingKind)
      throw Error('허공터 발점 종류 불일치 '+anchor.id+' '+anchor.asset+'≠'+u.honroTrainingKind);
    const foot=spatial.toLegacy(anchor,anchor);
    if(anchor.airborne)u.tvCteAirZ=anchor.z;
    else{
      if(!space.legal(foot,u.r))throw Error('허공터 발점이 지형을 벗어남 '+anchor.id);
      u.tvCteSupport=foot;
    }
    Object.assign(u,{x:foot.x,y:foot.y+u.h/2,spawnX:foot.x,spawnY:foot.y+u.h/2,
      vx:0,vy:0,angle:0,tvHeading:{x:u.side===0?1:-1,y:0}});
  }
  delete b.honroMap;
  delete b.honroEnvironment;
  b.honroEvents=[];
  b.honroMapAnchors={};
  b.honroActiveLimit=b.enemyLimit;
}

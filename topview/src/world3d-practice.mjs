const legacyStations={
  precision:[[7.1,17.8],[7.7,16.6]],
  elevation:[[24.6,4.8],[24,3.5],[23.3,5.6]],
  shelter:[[11.2,16.9],[11.7,15.2]],
  water:[[14.8,7.7],[15.7,7.9],[16.5,6.5]],
  mixed:[[19.5,15.4],[20.6,15.6],[21.6,15.7],[22.2,16.7]],
  air:[[8.2,17.2],[10.1,15.7],[24.1,3]],
  elite:[[21.8,13.2]]
};

const map3Stations={
  precision:[[4.7,20.4],[6.1,19.5]],
  elevation:[[22.8,8.6],[26.6,4.8],[21.7,12.6]],
  shelter:[[10.8,14],[11.7,12.5]],
  water:[[17.1,15.3],[19.2,14.9],[19.7,16.7]],
  mixed:[[25.3,17.7],[24.5,16.3],[26.4,17.1],[27,18.4]],
  air:[[6.8,20.2],[7.7,19.1],[26.8,5.4]],
  elite:[[28.2,20.9]]
};

// Stations are authored in the existing Yeonmok map cells. The collision
// packet supplies the actual height, including the Minor height on a shelf.
export function placePractice(b,space,spatial){
  const stations=space.map.meta.map3?map3Stations:legacyStations;
  const used=new Map(),placed=[];
  function supported(p){
    const q=spatial.toWorld(p.x,p.y),surface=spatial.support(q.x,q.y,q.z+.025);
    return surface?.landable&&Math.abs(q.z-surface.z)<.025;
  }
  for(const u of b.units){
    if(u.side===0)u.focus=u.maxFocus=9999;
    const station=u.honroTrainingStation;
    const n=used.get(station)??0;
    const cell=station&&stations[station]?.[n];
    if(station&&!cell)throw Error('허공터 수련 위치 누락 '+station);
    used.set(station,n+1);
    const anchor=spatial.cte&&spatial.placements.find(p=>station?p.practiceStation===station&&p.slot===n:p.id==='p-archer');
    if(spatial.cte&&!anchor)throw Error('CTE 시험장 발점 누락 '+(station??u.id));
    const {x,y}=anchor?spatial.toLegacy(anchor):cell?{x:cell[0]*space.cell,y:cell[1]*space.cell}:space.point('p-archer');
    const foot=anchor?{x,y}:space.free({x,y},u.r,false,placed,supported);
    if(!foot)throw Error('허공터 지지면 없음 '+(station??u.id));
    if(anchor?.airborne)u.tvCteAirZ=anchor.z;
    else if(anchor){
      const p=spatial.toLegacy(anchor,anchor);
      if(!space.legal(p,u.r))throw Error('CTE 시험장 발자국이 지형을 벗어남 '+anchor.id);
      u.tvCteSupport=p;
    }
    Object.assign(u,{x:foot.x,y:foot.y+u.h/2,spawnX:foot.x,spawnY:foot.y+u.h/2,
      vx:0,vy:0,angle:0,tvHeading:{x:u.side===0?1:-1,y:0}});
    placed.push(u);
  }
  delete b.honroMap;
  delete b.honroEnvironment;
  b.honroEvents=[];
  b.honroMapAnchors={};
  b.honroActiveLimit=b.enemyLimit;
}

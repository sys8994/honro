// 허공터의 무리가 설 자리. 지도가 구역의 한가운데를 적고, 여기서 실제 바닥과 공중을 찾아 세운다.
const golden=Math.PI*(3-Math.sqrt(5));
// 공중에 뜬 것들의 키 높이(m).
const lift={lantern:2.4,seaLamp:2.6,crow:4.4,bat:3.4};
/** 무리 하나를 펼칠 점들. 종대는 길을 따라, 나머지는 한가운데에서 나선으로 번진다. */
function* spots(anchors,turn){
  if(anchors.length>1){
    const length=[];let total=0;
    for(let i=1;i<anchors.length;i++){const d=Math.hypot(anchors[i].x-anchors[i-1].x,anchors[i].y-anchors[i-1].y);length.push(d);total+=d;}
    for(let s=turn*1.2;s<total;s+=.45){
      let i=0,left=s;while(left>length[i]){left-=length[i];i++;}
      const a=anchors[i],b=anchors[i+1],t=left/length[i],side=Math.sin(s*1.7+turn*6)*.35;
      yield {x:a.x+(b.x-a.x)*t-(b.y-a.y)/length[i]*side,y:a.y+(b.y-a.y)*t+(b.x-a.x)/length[i]*side,z:a.z+(b.z-a.z)*t};
    }
    return;
  }
  const [a]=anchors;
  for(let i=0;i<420;i++){const r=.55*Math.sqrt(i),w=turn*Math.PI*2+i*golden;yield {x:a.x+Math.cos(w)*r,y:a.y+Math.sin(w)*r,z:a.z};}
}
/**
 * units를 제 구역에 세운다. 이미 선 것과 겹치지 않고, 그 종류가 설 수 있는 바닥이나 빈 공중만 쓴다.
 * 자리가 모자라면 false를 돌려준다.
 */
export function placePractice(b,space,spatial,units=b.units){
  if(!spatial.cte)throw Error('허공터 지도 판본이 일치하지 않습니다.');
  const scale=spatial.scale,taken=b.units.filter(u=>!units.includes(u)&&!u.dead).map(u=>{const p=u.hpx?.position??u.tvCteSupport;return p&&{x:p.x,y:p.y,z:p.z??u.tvCteAirZ,r:u.r/scale};}).filter(Boolean);
  const stations=new Map();
  for(const row of spatial.placements)if(row.practiceZone)(stations.get(row.practiceZone)??stations.set(row.practiceZone,[]).get(row.practiceZone)).push(row);
  const lines=new Map();let whole=true;
  const ground=(p,r)=>{
    const floor=spatial.movement.surfaceAt(p.x,p.y,p.z===undefined?Infinity:p.z+2.4);
    if(!floor?.landable||spatial.movement.waterDepth?.(floor)>.05)return null;
    const foot=spatial.toLegacy({x:p.x,y:p.y,z:floor.z},floor);
    return space.legal(foot,r)?{...foot,x:foot.x,y:foot.y,floor:floor.z}:null;
  };
  // 한가운데에서 걸어서 닿는 자리만 쓴다. 바위 위나 개울 건너 외딴 턱에 갇히지 않게 한다.
  const walks=(a,p)=>{
    const from=spatial.movement.surfaceAt(a.x,a.y,a.z+1),to=spatial.movement.surfaceAt(p.x,p.y,a.z+2.4);
    return Math.hypot(p.x-a.x,p.y-a.y)<.1||spatial.movement.walk(from,to,.2).complete;
  };
  for(const u of units){
    const zone=u.honroTrainingZone,r=u.r/scale,air=!!u.honroTrainingAir;
    const anchors=zone?stations.get(zone):[spatial.placements.find(p=>p.id==='p-archer')];
    if(!anchors?.[0])throw Error('허공터 구역 누락 '+(zone??u.id));
    // 길은 암교 밑을 지난다. 앞 점의 높이에서 이어지는 바닥을 짚는다.
    if(!anchors[0].airborne)for(const [i,a] of anchors.entries())a.z??=spatial.movement.surfaceAt(a.x,a.y,i?anchors[i-1].z+3:Infinity)?.z;
    let line=lines.get(zone),at;
    if(!line)lines.set(zone,line=[...spots(anchors,u.honroTrainingTurn??0)]);
    for(const p of line){
      if(taken.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<Math.max(1.35,q.r+r+.75)))continue;
      if(air){
        const floor=spatial.movement.surfaceAt(p.x,p.y)?.z??0,foot=spatial.toLegacy(p,p);
        const z=Math.max(0,floor)+(lift[u.honroTrainingKind]??3)+.35*Math.sin(taken.length*2.4);
        if(!space.legal(foot,u.r,true)||Math.abs(floor-(anchors[0].floor??=spatial.movement.surfaceAt(anchors[0].x,anchors[0].y)?.z??0))>3)continue;
        at={foot,z,p};
      }else{
        const foot=ground(p,u.r);
        if(!foot||Math.abs(foot.floor-p.z)>1.5||zone&&anchors.length===1&&!walks(anchors[0],p))continue;
        at={foot,z:foot.floor,p};
      }
      break;
    }
    if(!at){whole=false;continue;}
    const {foot,z,p}=at;
    taken.push({x:p.x,y:p.y,z,r});
    delete foot.floor;
    if(air)u.tvCteAirZ=z;else u.tvCteSupport=foot;
    Object.assign(u,{x:foot.x,y:foot.y+u.h/2,spawnX:foot.x,spawnY:foot.y+u.h/2,vx:0,vy:0,angle:0,tvHeading:{x:u.side===0?1:-1,y:0}});
  }
  return whole;
}

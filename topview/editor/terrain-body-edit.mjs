// Whole-map commands own only empty terrain studies. X6 bodies can be
// edited individually on a mixed map with strict post-edit validation.
import {buildCtePacket,cteBounds,cteVolumeRegions} from '../src/cte/map.mjs';
import {terrainBodyCenter,meshTerrainBody} from '../src/cte/terrain-sculpt.mjs';
const require=(ok,msg)=>{if(!ok)throw Error('CTE-X4: '+msg);};
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const normalize=a=>((a%360)+360)%360;
export function terrainBodyEditable(source,body){
  if(body?.embed||body?.scenic)return true;
  return !cteVolumeRegions(source).length&&!source.hydrology&&(!source.campaign||Object.keys(source.campaign).every(k=>k==='stage'))&&!source.terrain.surfaceProfile&&
    !source.terrain.cliffEdges.length&&!source.terrain.splitVertices.length&&
    ['water','entities','structures','locations'].every(k=>!source[k].length);
}
export function terrainOnlyEditable(source){
  return Boolean(source.authoring?.terrainPreset)&&source.terrain.voidMask.every(Boolean)&&terrainBodyEditable(source);
}
function transform(body,offset=[0,0,0],yawDeg=0,scale=1){
  require(vec(offset)&&Number.isFinite(yawDeg)&&Number.isFinite(scale)&&scale>0,'잘못된 변환 값');
  const old=body.transform??{offset:[0,0,0],yawDeg:0,scale:1};
  return {...body,transform:{offset:old.offset.map((v,i)=>v+offset[i]),yawDeg:normalize(old.yawDeg+yawDeg),scale:old.scale*scale}};
}
function bbox(body){
  const lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
  for(const face of meshTerrainBody(body))for(const p of face)for(let i=0;i<2;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
  return [...lo,...hi];
}
function resizeVoid(source,grid,playBounds,cameraBounds){
  require(Number.isInteger(grid.width)&&Number.isInteger(grid.height)&&grid.width>0&&grid.height>0&&grid.width*grid.height<=65536,'격자 크기 오류');
  const n=grid.width*grid.height,terrain=source.terrain;
  source.grid=grid;source.playBounds=playBounds;
  if(cameraBounds)source.environment.cameraBounds=cameraBounds;
  terrain.heights=Array((grid.width+1)*(grid.height+1)).fill(source.authoring.initialHeight);
  terrain.materials=Array(n).fill(source.authoring.initialMaterial);
  terrain.voidMask=Array(n).fill(true);
  delete terrain.visualMaterials;
}
export function editTerrainBodies(source,command,catalog={}){
  const selected=command.action==='paste'?command.body:source.terrainBodies?.find(b=>b.id===command.id);
  require(['rotate-map','bounds'].includes(command.action)?terrainOnlyEditable(source):terrainBodyEditable(source,selected),'배치·수계·보호 영역과 결합된 지형체 또는 지원하지 않는 지도 전체 변환입니다.');
  const next=structuredClone(source),bodies=next.terrainBodies??(next.terrainBodies=[]);
  const {action,id,offset=[0,0,0],yawDeg=0,scale=1}=command;
  if(action==='rotate-map'){
    const g=next.grid,[x,y]=g.origin,h=g.height*g.cellMeters;
    const point=([px,py])=>[x+h-(py-y),y+px-x];
    const rectangle=b=>{const a=point(b.slice(0,2)),c=point(b.slice(2));return [Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[0],c[0]),Math.max(a[1],c[1])];};
    next.terrainBodies=bodies.map(b=>{const p=terrainBodyCenter(b),q=point(p);return transform(b,[q[0]-p[0],q[1]-p[1],0],90,1);});
    resizeVoid(next,{...g,width:g.height,height:g.width},rectangle(cteBounds(next).playBounds),next.environment.cameraBounds&&rectangle(next.environment.cameraBounds));
  }else if(action==='bounds'){
    const g=next.grid,{width,height,origin=g.origin}=command;
    require(Array.isArray(origin)&&origin.length===2&&origin.every(Number.isFinite),'새 원점 오류');
    const bounds=[...origin,origin[0]+width*g.cellMeters,origin[1]+height*g.cellMeters];
    const inside=b=>b[0]>=bounds[0]-1e-6&&b[1]>=bounds[1]-1e-6&&b[2]<=bounds[2]+1e-6&&b[3]<=bounds[3]+1e-6;
    const outside=b=>b[2]<bounds[0]||b[3]<bounds[1]||b[0]>bounds[2]||b[1]>bounds[3];
    next.terrainBodies=bodies.filter(body=>{const b=bbox(body);if(inside(b))return true;
      require(command.crop===true&&outside(b),'지형체가 새 경계를 벗어나거나 잘립니다. 경계를 바꾸거나 지형체를 먼저 이동/삭제하세요.');return false;});
    const oldPlay=cteBounds(next).playBounds;
    const play=[Math.max(oldPlay[0],bounds[0]),Math.max(oldPlay[1],bounds[1]),Math.min(oldPlay[2],bounds[2]),Math.min(oldPlay[3],bounds[3])];
    require(play[2]>play[0]&&play[3]>play[1],'기존 지도 영역과 새 경계가 겹치지 않습니다.');
    resizeVoid(next,{...g,width,height,origin},play,next.environment.cameraBounds);
  }else{
    const i=bodies.findIndex(b=>b.id===id);
    if(action==='paste'){
      require(command.body&&typeof command.body.id==='string','복사된 지형체가 없습니다.');
      let n=1,newId;do{newId=command.body.id+'-copy-'+n++;}while(bodies.some(b=>b.id===newId));
      bodies.push({...transform(command.body,offset,yawDeg,scale),id:newId});
    }else{
      require(i>=0,'선택한 지형체가 없습니다.');
      if(action==='delete')bodies.splice(i,1);
      else if(action==='transform'){
        const center=terrainBodyCenter(bodies[i]);
        bodies[i]=transform(bodies[i],offset,yawDeg,scale);
        // Carry only attached scenery. A unit or mission socket has a
        // separate campaign owner. It must be rebound deliberately.
        const angle=yawDeg*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
        for(const row of next.entities.filter(e=>e.surfaceId===id)){
          require(row.kind==='doodad'&&!row.terrainMount&&!row.airborne&&!row.attachment,'먼저 독립 부착물이나 유닛을 다른 지지면으로 이동하세요.');
          const dx=row.x-center[0],dy=row.y-center[1];
          row.x=center[0]+offset[0]+scale*(dx*c-dy*s);
          row.y=center[1]+offset[1]+scale*(dx*s+dy*c);
          if(row.ceiling!==undefined)row.ceiling=center[2]+offset[2]+scale*(row.ceiling-center[2]);
          row.rotation=(row.rotation??0)-angle;
        }
      }
      else if(action==='duplicate'){
        let n=1,newId;do{newId=id+'-copy-'+n++;}while(bodies.some(b=>b.id===newId));
        bodies.push({...transform(bodies[i],offset,yawDeg,scale),id:newId});
      }else throw Error('CTE-X4: 알 수 없는 지형 편집 명령');
    }
  }
  // Commit only compiled and valid results. No seed/route search.
  buildCtePacket(next,catalog);
  return next;
}

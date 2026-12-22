// The existing terrain body/Boolean-region geometry is the only source of
// volume bounds. These zones are strictly appearance metadata, not HPX.
export const ENVIRONMENT_ZONES=[['none','기본 환경'],['cave','동굴'],['mountain','산지'],['abyss-dark','심연 · 암흑'],['abyss-blue','심연 · 회청 안개'],['abyss-red','심연 · 암홍 안개']];
export const ZONE_LIMIT=8;
export function environmentZones(parts,surfaces){
  const active=parts.filter(p=>p.environmentZone!==undefined);
  if(active.length>ZONE_LIMIT)throw Error('환경 영역은 최대 8개입니다.');
  if(!active.length)return [];
  const faces=Array.from(surfaces);
  return active.map(p=>{
    if(!ENVIRONMENT_ZONES.slice(1).some(([id])=>id===p.environmentZone))throw Error('Invalid environment zone: '+p.id);
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(const s of faces)if(s.kind==='terrainBody'&&s.id===p.id){
      for(let i=0;i<s.points.length;i++){const k=i%3,v=s.points[i];min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);}
    }
    if(!min.every(Number.isFinite)||min.some((v,i)=>max[i]-v<.01))throw Error('환경 영역에 유효한 실제 XYZ 지형이 없습니다: '+p.id);
    return {id:p.id,preset:p.environmentZone,min,max};
  });
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function zoneWeight(zone,[x,y,z]){
  const p=[x,y,z],outside=Math.hypot(...p.map((v,i)=>Math.max(zone.min[i]-v,v-zone.max[i],0)));
  return 1-smooth(outside/3);
}
export function localCaveWeight(zones,point,initial=0){
  let cave=initial,mountain=0;
  for(const z of zones??[]){const w=zoneWeight(z,point);if(z.preset==='mountain')mountain=Math.max(mountain,w);else cave=Math.max(cave,w);}
  return cave*(1-mountain);
}

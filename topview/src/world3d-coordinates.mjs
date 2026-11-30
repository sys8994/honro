// Coordinates in the terrain packet are meters, with Y-up at the Three boundary.
export function inWorldRing(x,y,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,ay]=ring[j],[bx,by]=ring[i];
    if(Math.abs((x-ax)*(by-ay)-(y-ay)*(bx-ax))<1e-6&&
       x>=Math.min(ax,bx)-1e-6&&x<=Math.max(ax,bx)+1e-6&&y>=Math.min(ay,by)-1e-6&&y<=Math.max(ay,by)+1e-6)return true;
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

function along([a,b,,c],x,y){
  const sx=b[0]-a[0],sy=b[1]-a[1],dx=c[0]-a[0],dy=c[1]-a[1];
  return Math.max(0,Math.min(1,((x-a[0])*sy-(y-a[1])*sx)/(dx*sy-dy*sx)));
}

export function worldCoordinates(map,packet){
  const scale=map.cell/packet.metersPerCell,rise=map.relief.rise,stepHeight=packet.metersPerLevel;
  const atlasX=map.tileWidth/map.cell,atlasY=map.tileHeight/map.cell;
  const xPerMeter=scale*atlasX,yPerMeter=scale*atlasY;
  const tiers=Object.entries(map.relief.levels).map(([n,regions])=>[Number(n),regions]).sort((a,b)=>b[0]-a[0]);
  const links=[...packet.connectors,...packet.bridges].map(link=>{
    const [[a,b],[c,d]]=link.sides,[lo,hi]=link.levels;
    return {...link,flatRing:[a,b,d,c],atlasRing:[[a[0],a[1]-rise*lo],[b[0],b[1]-rise*lo],[d[0],d[1]-rise*hi],[c[0],c[1]-rise*hi]]};
  });
  const covers=(x,y,regions)=>regions.some(([outline,...holes])=>inWorldRing(x,y,outline)&&!holes.some(h=>inWorldRing(x,y,h)));
  function supportAtlas(x,y){
    const link=links.find(q=>inWorldRing(x,y,q.atlasRing));
    if(link){
      const [lo,hi]=link.levels,t=along(link.atlasRing,x,y);
      const step=link.steps>1?Math.min(link.steps-1,Math.floor(t*link.steps))/(link.steps-1):t;
      return {level:lo+(hi-lo)*t,height:(lo+(hi-lo)*step)*stepHeight};
    }
    const level=tiers.find(([,regions])=>covers(x,y,regions))?.[0]??0;
    return {level,height:level*stepHeight};
  }
  function toWorld(x,y,extra=0){
    const {level,height}=supportAtlas(x*atlasX,y*atlasY);
    return {x:x/scale,y:y/scale+level*rise/yPerMeter,z:height+extra};
  }
  function toLegacy(p,exactSurface=false){
    const x=p.x*xPerMeter,y=p.y*yPerMeter;
    const link=links.find(q=>inWorldRing(x,y,q.flatRing));
    let level=exactSurface?Math.round(p.z/stepHeight):tiers.find(([n,r])=>covers(x,y-n*rise,r))?.[0]??0;
    if(link){
      const t=along(link.flatRing,x,y);
      level=link.levels[0]+(link.levels[1]-link.levels[0])*t;
    }
    return {x:p.x*scale,y:(p.y-level*rise/yPerMeter)*scale};
  }
  return {scale,stepHeight,rise,yPerMeter,toWorld,toLegacy,
    levelAt:(x,y)=>supportAtlas(x*atlasX,y*atlasY).level};
}

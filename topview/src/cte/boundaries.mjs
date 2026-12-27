// CTE world metres (XY on the ground, Z up). The same stations feed HPX and the static mesh.
export const FENCES=Object.freeze({
  brush:{label:'싸리울',width:.14,height:.94,material:'wood'},
  fieldstone:{label:'자연석 돌담',width:.54,height:.78,material:'stone'},
  drystone:{label:'돌담',width:.60,height:1.24,material:'stone'},
  stockade:{label:'방어용 목책',width:.26,height:1.86,material:'wood'}
});
export const BRIDGES=Object.freeze({
  timber:{label:'목교',width:2.8},seop:{label:'섶다리',width:2.2},granite:{label:'풍화 석교',width:3.1}
});
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function fencePath(row){
  let {points,curve=false,gaps=[]}=row;
  const error=message=>{throw Error(row.id+' · '+message);};
  if(!Object.hasOwn(FENCES,row.style)||typeof curve!=='boolean'||!Array.isArray(points)||points.length<2||
    points.some((p,i)=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||i&&distance(points[i-1],p)<.01))
    error('울타리 종류와 경로를 확인하세요.');
  // Corner cutting keeps both endpoints fixed, stays within the control polygon.
  if(curve&&points.length>2)for(let pass=0;pass<2;pass++){
    points=[points[0],...points.slice(1).flatMap((b,i)=>[mix(points[i],b,.25),mix(points[i],b,.75)]),points.at(-1)];
  }
  const sums=[0];
  for(let i=1;i<points.length;i++)sums.push(sums.at(-1)+distance(points[i-1],points[i]));
  const length=sums.at(-1);
  if(!Array.isArray(gaps)||gaps.some((gap,i)=>!Array.isArray(gap)||gap.length!==2||!gap.every(Number.isFinite)||
    gap[0]<0||gap[0]>=gap[1]||gap[1]>length||i&&gaps[i-1][1]>gap[0]))
    error('빈 구간을 시작점부터 거리(m) 순서로 입력하세요. 총 '+length.toFixed(2)+' m');
  const runs=[];
  let start=0;
  for(const [stop,next] of [...gaps,[length,length]]){
    if(stop-start>.01)runs.push([start,stop]);
    start=next;
  }
  if(!runs.length)error('경로 전체가 비어 있습니다.');
  return {points,sums,length,runs};
}

export function fitFence(row,collision){
  const {points,sums,length,runs}=fencePath(row),definition=FENCES[row.style],segments=[];
  const {width,height}=definition;
  const [left,top,right,bottom]=collision.bounds;
  if(points.some(([x,y])=>x<left||x>right||y<top||y>bottom)||
    row.ceiling!==undefined&&!Number.isFinite(row.ceiling))
    throw Error(row.id+' · 지형 범위와 지지면 높이를 확인하세요.');
  const point=(p,dx,dy)=>{
    const at=(x,y)=>collision.support(x,y,row.ceiling??Infinity,f=>f.landable&&
      (row.surfaceId?f.surfaceId===row.surfaceId:['ground','terrainBody','deck','ramp','stairs'].includes(f.kind)));
    const foot=at(...p),sides=[-1,1].map(k=>at(p[0]-k*dy*width/2,p[1]+k*dx*width/2));
    if(!foot||foot.normal.z<.59||sides.some(s=>!s||Math.abs(s.z-foot.z)>.28)||
      (collision.support(...p,Infinity,f=>f.kind==='water')?.z??-Infinity)>foot.z+.03)
      throw Error(row.id+' · 지지면 단절 또는 침수 '+p.map(n=>n.toFixed(2)).join(', '));
    return [...p,foot.z,Math.min(foot.z,...sides.map(s=>s.z))-.065];
  };
  for(const [r,[lo,hi]] of runs.entries()){
    let last;
    for(let i=1;i<points.length;i++){
      const from=Math.max(lo,sums[i-1]),to=Math.min(hi,sums[i]);
      if(to-from<.0001)continue;
      const a=points[i-1],b=points[i],span=sums[i]-sums[i-1];
      const dx=(b[0]-a[0])/span,dy=(b[1]-a[1])/span;
      const at=t=>point(mix(a,b,(t-sums[i-1])/span),dx,dy);
      const n=Math.ceil((to-from)/.58);
      let p=at(from);
      for(let j=1;j<=n;j++){
        const q=at(from+(to-from)*j/n);
        if(Math.abs(q[2]-p[2])>.08+distance(p,q)*.92)throw Error(row.id+' · 급단차에 빈 구간을 두세요.');
        const id=row.id+'/span/'+r+'-'+i+'-'+j;
        const segment={id,a:p,b:q,height,style:row.style,first:!last};
        segments.push(segment);last=segment;p=q;
      }
    }
    if(last)last.last=true;
  }
  return {id:row.id,style:row.style,length,segments};
}

export function fenceHull({a,b,height,style}){
  const w=FENCES[style].width/2,d=distance(a,b),dx=(b[0]-a[0])/d,dy=(b[1]-a[1])/d;
  const end=(p,side,cap,top)=>[p[0]+cap*dx-side*dy,p[1]+cap*dy+side*dx,top?p[2]+height:p[3]];
  return [false,true].map(top=>[end(a,-w,-.008,top),end(b,-w,.008,top),end(b,w,.008,top),end(a,w,-.008,top)]);
}

// Structural members only. The renderer dresses these with split ends, pegs and stone caps.
export function spanMembers(link,ground){
  const {style,width,length,dir,across,start,endZ,strength=.55}=link;
  const stone=style==='granite',brush=style==='seop',members=[];
  const beam=(kind,t,u,z,l,w,h)=>members.push({kind,t,u,z,l,w,h});
  const count=Math.max(1,Math.ceil(length/(stone?4.8:brush?2.45:3.9)));
  for(const side of [-1,1]){
    const edge=side*(width/2-.1);
    beam('beam',0,side*width*.34,stone?-.39:-.32,length,stone?.32:.18,stone?.23:.16);
    if(stone||!brush&&strength>.58){
      const n=Math.ceil(length/(stone?2.55:2.05)),inset=Math.min(.26,length*.24);
      const size=Math.min(inset,stone?.215:.125);
      for(let i=0;i<=n;i++){
        const t=inset+(length-2*inset)*i/n;
        beam('post',t-size/2,edge,0,size,size,stone?.83:.88);
        if(i===n)break;
        const l=(length-2*inset)/n;
        beam('rail',t,edge,stone?.54:.66,l,stone?.16:.09,stone?.17:.105);
        if(stone)beam('sill',t,edge,0,l,.18,.17);
      }
    }
  }
  for(let i=1;i<count;i++){
    const t=length*i/count,deck=endZ[0]+(endZ[1]-endZ[0])*i/count;
    const depth=u=>deck-ground(start[0]+dir[0]*t+across[0]*u,start[1]+dir[1]*t+across[1]*u)?.z;
    const cap=stone?.64:.46;
    for(const u of [-width*.31,width*.31]){
      const d=depth(u);
      if(d>cap&&Number.isFinite(d)){
        const size=stone?.56:brush?.14:.21;
        beam('pier',t-size/2,u,-d-.13,size,size,d+.13-cap);
      }
    }
    beam('cross',t-.14,0,-cap,.28,width*.92,cap-(stone?.39:.32));
  }
  return members;
}
export function bridgeRing(link,member,top){
  const {start,dir,across,endZ,length}=link,{t,u,z,l,w,h}=member;
  return [[t,u-w/2],[t+l,u-w/2],[t+l,u+w/2],[t,u+w/2]].map(([s,v])=>
    [start[0]+dir[0]*s+across[0]*v,start[1]+dir[1]*s+across[1]*v,endZ[0]+(endZ[1]-endZ[0])*s/length+z+(top?h:0)]);
}

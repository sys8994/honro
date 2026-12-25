// These styles use the same two supported endpoints and walking surface as the
// existing CTE connector. All dimensions below are in world metres.
export const CAVE_BRIDGE_STYLES=Object.freeze({
  'cave-timber':{label:'동굴 고소 목교',regionTags:['cave','village'],width:3.1,rails:'wood'},
  'cave-stone':{label:'동굴 석교',regionTags:['cave','temple'],width:3.0,rails:'stone'},
  'cave-slab':{label:'통돌 다리',regionTags:['cave','mountain'],width:1.9,stone:true},
  'cave-platform':{label:'암단 목재 발판',regionTags:['cave','village'],width:2.2},
});

export function caveBridgeTrim(style,length,width,datum,quad){
  if(style.stone)return slabTrim(length,width,datum,quad);
  const stone=style.rails==='stone';
  const deck=stone?'caveDeckStone':'caveDeckTimber';
  const trim=stone?'caveTrimStone':'caveTrimTimber';
  const half=width/2;
  const prism=(id,t0,t1,u0,u1,lo,hi,material)=>{
    const ring=h=>[datum(t0,u0,h),datum(t1,u0,h),datum(t1,u1,h),datum(t0,u1,h)];
    const b=ring(lo),a=ring(hi);
    quad(id,a,material);quad(id,b.toReversed(),material);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(id,[a[j],a[i],b[i],b[j]],material);
    }
  };
  const footing=Math.min(.67,length*.20);
  for(const [i,t0,t1] of [[0,0,footing],[1,length-footing,length]]){
    prism('abutment-'+i,t0,t1,-half,half,-.49,-.16,'caveTrimStone');
  }
  if(!stone){
    for(const side of [-1,1]){
      const centre=side*half*.72;
      prism('stringer-'+side,footing,length-footing,centre-.08,centre+.08,-.34,-.16,trim);
    }
  }
  if(!style.rails)return;
  const trimWidth=stone?.16:.085;
  const outset=stone?.10:.07;
  const low=Math.min(.24,length*.15),high=length-low;
  for(const side of [-1,1]){
    const u=side*(half-outset),u0=u-trimWidth/2,u1=u+trimWidth/2;
    if(stone){
      prism('parapet-'+side,low,high,u0,u1,-.04,.68,trim);
      prism('coping-'+side,low,high,u0-.025,u1+.025,.68,.77,deck);
      continue;
    }
    for(const [i,y] of [[0,.49],[1,.85]])prism('rail-'+side+'-'+i,low,high,u0,u1,y,y+.095,trim);
    const count=Math.ceil((high-low)/1.62);
    for(let i=0;i<=count;i++){
      const t=low+(high-low)*i/count,cap=Math.min(.061,length*.05);
      prism('post-'+side+'-'+i,t-cap,t+cap,u0-.03,u1+.03,-.04,1.00,trim);
    }
  }
}

// One long rock let down across a gap: ragged edges, a belly, no rail. The
// drawn edge is never narrower than the deck people stand on.
function slabTrim(length,width,datum,quad){
  const half=width/2,n=Math.max(6,Math.ceil(length/.62)),wave=(t,k)=>Math.sin(t*1.31+k*2.1)*.55+Math.sin(t*3.17+k*4.7)*.3+Math.sin(t*6.3+k)*.15;
  const row=i=>{
    const t=length*i/n,mid=Math.sin(Math.PI*i/n),a=-half-.10-.09*wave(t,1),b=half+.10+.09*wave(t,2);
    return [datum(t,a+.05,-.012),datum(t,a-.05,-.17-.04*wave(t,3)),datum(t,a+.20,-.40-.10*mid-.05*wave(t,4)),
      datum(t,.1*wave(t,5),-.52-.16*mid-.06*wave(t,6)),
      datum(t,b-.20,-.38-.10*mid-.05*wave(t,7)),datum(t,b+.05,-.16-.04*wave(t,8)),datum(t,b-.05,-.012)];
  };
  let last=row(0);
  for(let i=1;i<=n;i++){
    const now=row(i);
    for(let j=0;j<6;j++)quad('slab-'+i+'-'+j,[last[j],now[j],now[j+1],last[j+1]].toReversed(),'caveTrimStone');
    // The top beyond the deck, so its edge is stone and not a drawn line.
    quad('lip-a-'+i,[last[0],datum(length*(i-1)/n,-half+.04,-.004),datum(length*i/n,-half+.04,-.004),now[0]],'caveDeckStone');
    quad('lip-b-'+i,[datum(length*(i-1)/n,half-.04,-.004),last[6],now[6],datum(length*i/n,half-.04,-.004)],'caveDeckStone');
    last=now;
  }
}

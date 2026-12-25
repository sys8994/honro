// Granite that breaks through the turf. A plan names single masses, or asks for
// a run of them along a wall so a cliff reads as one bed of stone.
import {hash,curve} from './land.mjs';

const seedOf=text=>{let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
// {id,at:[x,y],half:[x,y,z],kind:'wall'|'shelf'|'spire',lean,yaw,rise,step,z}: `rise` lifts the middle of the
// mass above the ground under it, in half heights; `z` sets it outright.
// `form` names a shape that was chosen by eye; without it the id decides.
export function crag(land,chapter,{id,form,at:[x,y],half:[hx,hy,hz],kind='wall',lean=0,yaw=0,rise=-.1,step,z}){
  const center=[x,y,+(z??land.at(x,y)+hz*rise).toFixed(2)],half=[hx,hy,hz],pad=[hx*.42+1.1,hy*.42+1.1,hz*.24+1.1],seed=seedOf(form??chapter+'-'+id);
  return {version:1,id:'crag-'+id,step:step??Math.max(.5,Math.min(1.4,Math.cbrt(hx*hy*hz)*.19)),embed:true,ops:[],
    domain:[-1,1].map(s=>center.map((v,i)=>+(v+s*(half[i]+pad[i]+.017)).toFixed(3))),
    base:{shape:'island',center,half,seed,variation:.85,outcrop:{kind,lean}},
    surfaceProfile:{version:2,kind:'granite-fractured',seed},transform:{offset:[0,0,0],scale:1,yawDeg:+yaw.toFixed(1)}};
}
// Masses of stone set along a line, turned with it: {id,line,every,half,lean,rise,skip}.
export function band({id,line,every=7,half:[hx,hy,hz],lean=.1,rise=-.12,kind='wall',vary=.28,offset=0,skip=[],step}){
  const l=curve(line,.5),rows=[];let run=every*.45,n=0;
  for(let i=1;i<l.length;i++){
    const d=[l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]],len=Math.hypot(...d);run+=len;
    if(run<every)continue;run=0;n++;if(skip.includes(n))continue;
    const s=hash(n,id.length,7),t=hash(n,id.charCodeAt(0),8),k=1+(s-.5)*2*vary,yaw=Math.atan2(d[1],d[0])*57.29578+(t-.5)*16;
    rows.push({id:id+'-'+n,at:[l[i][0]-d[1]/len*offset+(t-.5)*1.2,l[i][1]+d[0]/len*offset+(s-.5)*1.2],half:[hx*k,hy*(1+(t-.5)*vary),hz*(1+(s-.5)*vary)],kind,lean,yaw:((yaw+90)%180+180)%180-90,rise,step});
  }
  return rows;
}

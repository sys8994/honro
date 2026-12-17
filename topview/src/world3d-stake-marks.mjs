// Each stake art's colour: the planted stake, its ground mark and the marks
// cut into the stake in Damheo's hand (world3d-tool-vfx.mjs).
export const stakeColors=Object.freeze({M07:0xce9878,M08:0xb4a4c8,M09:0x90bacb,M10:0x91bd9a,M99:0xc9b173});
const full=Math.PI*2;
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const arc=(r,a,b,n=9)=>Array.from({length:n+1},(_,i)=>polar(r,a+(b-a)*i/n));
const diamond=(x,y,r)=>[[x+r,y],[x,y+r],[x-r,y],[x,y-r],[x+r,y]];
const ribbon=(radius,width,n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i)).map(([r,a])=>polar(radius*r,a+width));
const turns=count=>Array.from({length:count},(_,i)=>i*full/count);

export function stakeStrokes(skill,r,t){
  const boundary=turns(skill==='M99'?8:6).map(a=>arc(r,a+.08,a+full/(skill==='M99'?8:6)-.13,7));
  const trigger=turns(4).map(a=>arc(t,a+.12,a+full/4-.18,5));
  let mark;
  if(skill==='M07'){
    mark=turns(6).map(a=>ribbon(r,a,5,(v,i)=>[.18+v*.72,(i%2?.12:-.05)*v]));
    mark.push(diamond(0,0,Math.min(.22,t*.62)));
  }else if(skill==='M08'){
    mark=turns(4).map(a=>ribbon(r,a,11,v=>[.12+.70*v,v*1.03-.15]));
    mark.push(arc(t*.69,.48,5.45,17));
  }else if(skill==='M09'){
    mark=[[-.8,-.22],[.22,.8]].map(([a,b])=>[[a*r,0],[a*r,r*.47],[b*r,r*.47],
      [b*r,-r*.47],[a*r,-r*.47],[a*r,0]]);
    mark.push([[-r*.63,0],[r*.63,0]]);
  }else if(skill==='M10'){
    mark=turns(4).map(a=>ribbon(r,a,13,v=>[.11+.73*Math.sin(Math.PI*v),.67*(v-.5)]));
    mark.push(diamond(0,0,r*.22));
  }else{
    mark=[diamond(0,0,t*.65),...turns(4).flatMap(a=>{
      const center=polar(r*.61,a);
      return [diamond(center[0],center[1],r*.10),
        ribbon(r,a,5,(v,i)=>[.20+v*.72,i%2?.026:0])];
    })];
  }
  return {boundary,trigger:Math.abs(t-r)>.015?trigger:[],mark};
}

export function groundStakeMark(spatial,at,skill,radius,trigger){
  const source=spatial.support(at.x,at.y,at.z+.12,s=>s.landable);
  if(!source)return null;
  const project=([dx,dy])=>{
    const x=at.x+dx,y=at.y+dy,s=spatial.support(x,y,at.z+.68,s=>s.landable);
    if(!s||Math.abs(s.z-at.z)>.65||source.level!==undefined&&s.level!==undefined&&s.level!==source.level)return null;
    return {x,y,z:s.z+.043};
  };
  const rows=stakeStrokes(skill,radius,trigger),result={};
  for(const [layer,paths] of Object.entries(rows)){
    result[layer]=[];
    for(const path of paths){
      const points=path.map(project);
      let group=[];
      for(const p of points){
        if(!p||group.length&&Math.abs(p.z-group.at(-1).z)>.38){
          if(group.length>1)result[layer].push(group);
          group=[];
        }
        if(p)group.push(p);
      }
      if(group.length>1)result[layer].push(group);
    }
  }
  if(skill==='M99'){
    result.rim=arc(radius,0,full,30).map(([x,y])=>({x:at.x+x,y:at.y+y,z:at.z+3.5}));
    result.posts=turns(8).map(a=>project(polar(radius,a))).filter(Boolean).map(foot=>[foot,{...foot,z:at.z+3.5}]);
  }
  return {...result,normal:source.normal};
}

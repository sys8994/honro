// The stage 5 water ritual exposes a real recess in the cataract. Cut the
// same volume from collision and display triangles, retaining their attributes.
const epsilon=1e-7;
const planes=([x0,y0,z0,x1,y1,z1])=>[[0,x0,1],[1,y0,1],[2,z0,1],[0,x1,-1],[1,y1,-1],[2,z1,-1]];
const interpolate=(a,b,t)=>a.map((value,i)=>value+(b[i]-value)*t);

function splitPolygon(polygon,[axis,edge,sign]){
  const inside=[],outside=[];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length];
    const da=sign*(a[axis]-edge),db=sign*(b[axis]-edge);
    const keep=da>=-epsilon,next=db>=-epsilon;
    (keep?inside:outside).push(a);
    if(keep!==next){
      const contact=interpolate(a,b,da/(da-db));
      contact[axis]=edge;inside.push(contact);outside.push(contact);
    }
  }
  return [inside,outside];
}

function triangulate(polygon){
  return polygon.slice(2).map((p,i)=>[polygon[0],polygon[i+1],p]);
}

export function ritualGrotto(layout){
  const {bounds,mouth,fallId,target}=layout;
  if(!Array.isArray(bounds)||bounds.length!==6||!bounds.every(Number.isFinite)||
    bounds.slice(0,3).some((min,i)=>min>=bounds[i+3])||
    !Array.isArray(target)||target.length!==3||!target.every((at,i)=>Number.isFinite(at)&&at>bounds[i]&&at<bounds[i+3])||
    !Array.isArray(mouth)||mouth.length!==2||!mouth.every(x=>Number.isFinite(x)&&x>bounds[0]&&x<=bounds[3])||
    typeof fallId!=='string'||!fallId)throw Error('CTE 5장 굴의 실제 지리 및 폭포 ID를 확인하세요.');
  const cutPlanes=planes(bounds);
  const cut=vertices=>{
    // Fast path keeps all terrain outside the authored recess byte-identical.
    if(cutPlanes.some(([axis,edge,sign])=>vertices.every(p=>(p[axis]-edge)*sign< -epsilon)))
      return {outside:[vertices],inside:[]};
    let inner=vertices;
    const outside=[];
    for(const plane of cutPlanes){
      const [keep,rest]=splitPolygon(inner,plane);
      outside.push(...triangulate(rest));inner=keep;
      if(inner.length<3)return {outside:[vertices],inside:[]};
    }
    return {outside,inside:triangulate(inner)};
  };
  function walls(mesh){
    const [x0,y0,z0,,y1,z1]=bounds,[front0,front1]=mouth;
    const foot=[[x0,y0,z0],[front0,y0,z0],[front1,y1,z0],[x0,y1,z0]];
    const roof=foot.map(([x,y])=>[x,y,z1]);
    const wall=points=>mesh.quad('cliff','ritual-grotto','ritual-grotto',false,points,'cliff');
    wall(foot);wall(roof.toReversed());
    for(const [a,b] of [[0,1],[2,3],[3,0]])wall([foot[b],foot[a],roof[a],roof[b]]);
  }

  function waterfall(fall){
    const always={...fall,curtain:[],uv:[]},closed={id:'waterfall-window',auto:true,ritualWindow:true,curtain:[],uv:[],impacts:[]};
    for(let i=0;i<fall.curtain.length;i+=9){
      const original=[0,1,2].map(j=>{
        const k=i+j*3,u=k/3*2;
        return [fall.curtain[k],fall.curtain[k+2],fall.curtain[k+1],fall.uv[u],fall.uv[u+1]];
      });
      const {outside,inside}=cut(original);
      for(const [body,triangles] of [[always,outside],[closed,inside]])for(const vertices of triangles)for(const [x,y,z,u,v] of vertices){
        body.curtain.push(x,z,y);body.uv.push(u,v);
      }
    }
    if(!closed.curtain.length)throw Error('CTE 5장 물길진 개구가 실제 낙수와 만나지 않습니다.');
    const [x,y,z]=target;
    always.target={x,y,z};
    return [always,closed];
  }
  return {cut,walls,waterfall,fallId,bounds,target};
}

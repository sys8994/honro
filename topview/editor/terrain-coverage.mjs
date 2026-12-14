// Clip the overlay, never the physical mesh. A free triangle may contribute
// to multiple editable cells. Source halves with a moved cliff keep their ID.
export function* coveredGround(face,triangleId,{width,height,origin:[ox,oy],cellMeters:m}){
  const fields=triangleId.split('/');
  if(fields.at(-3)==='cell'){
    yield [Number(fields.at(-2)),face];
    return;
  }
  const xs=face.map(p=>(p.x-ox)/m),ys=face.map(p=>(p.y-oy)/m);
  const x0=Math.max(0,Math.floor(Math.min(...xs))),x1=Math.min(width,Math.ceil(Math.max(...xs)));
  const y0=Math.max(0,Math.floor(Math.min(...ys))),y1=Math.min(height,Math.ceil(Math.max(...ys)));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    let polygon=face;
    for(const [axis,value,sign] of [['x',ox+x*m,1],['x',ox+(x+1)*m,-1],['y',oy+y*m,1],['y',oy+(y+1)*m,-1]]){
      const out=[];
      for(const [i,a] of polygon.entries()){
        const b=polygon[(i+1)%polygon.length],da=(a[axis]-value)*sign,db=(b[axis]-value)*sign;
        if(da>=0)out.push(a);
        if(da*db<0){
          const t=da/(da-db);
          out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,[axis]:value});
        }
      }
      polygon=out;
      if(polygon.length<3)break;
    }
    for(let i=2;i<polygon.length;i++){
      const [a,b,c]=[polygon[0],polygon[i-1],polygon[i]];
      if(Math.abs((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))>1e-9)yield [y*width+x,[a,b,c]];
    }
  }
}

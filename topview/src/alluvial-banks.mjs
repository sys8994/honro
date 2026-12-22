// The outer lip, exposed cut face and submerged gravel bar all follow the
// movement shoreline. Only the narrow wet shelf is painted inside the river.
export function paintAlluvialBanks(c,map,materials,shore,rand){
  const style=map.relief?.waterStyle||({2:'ford',5:'basin'})[map.meta.stage];
  if(!style)return;
  const loops=[];
  for(const group of map.river)for(const ring of group){
    const area=ring.reduce((s,[x,y],i)=>{const p=ring[(i+1)%ring.length];return s+x*p[1]-p[0]*y;},0);
    const side=area>0?1:-1;
    const row=ring.map(([x,y],i)=>{
      const p=ring[(i+ring.length-1)%ring.length],z=ring[(i+1)%ring.length];
      const dx=z[0]-p[0],dy=z[1]-p[1],l=Math.hypot(dx,dy)||1;
      const nx=-dy/l*side,ny=dx/l*side;
      const bend=.5+.5*Math.sin(x*.006+y*.011+(style==='ford'?.4:1.4));
      const wet=(style==='ford'?6:4)+bend*bend*(style==='ford'?42:23);
      return {x,y,nx,ny,wet,cut:3+(1-bend)*(ny>.2?14:6)};
    });
    loops.push(row);
  }
  const offset=(q,d)=>[q.x+q.nx*d,q.y+q.ny*d];
  function band(row,start,end){
    c.beginPath();
    for(const [i,q] of row.entries()){const v=offset(q,start(q));if(i)c.lineTo(...v);else c.moveTo(...v);}
    c.closePath();
    for(let i=row.length-1;i>=0;i--){const v=offset(row[i],end(row[i]));if(i===row.length-1)c.moveTo(...v);else c.lineTo(...v);}
    c.closePath();c.fill('evenodd');
  }
  c.save();
  for(const row of loops){
    c.save();c.clip(shore,'evenodd');
    // Translucent shelves show moving water above the stone bed. Fade the
    // sediment in thin steps to keep the inner bend free of a hard contour.
    for(let k=0;k<8;k++){
      c.globalAlpha=.61*Math.pow(1-(k+.5)/8,1.3);c.fillStyle=materials.gravel;
      band(row,q=>q.wet*k/8-.3,q=>q.wet*(k+1)/8+.3);
    }
    c.restore();c.globalAlpha=.75;c.fillStyle=materials.rock;
    band(row,q=>-q.cut,q=>1);
    c.globalAlpha=.53;c.fillStyle='#343e30';band(row,q=>-q.cut*.55,q=>1);
    c.globalAlpha=.4;c.fillStyle=materials.grass;band(row,q=>-q.cut-3,q=>-q.cut*.66);
    c.globalAlpha=1;
    for(const [i,q] of row.entries()){
      const p=row[(i+1)%row.length],len=Math.hypot(p.x-q.x,p.y-q.y);
      for(let d=rand()*7;d<len;d+=2.3+rand()*5.8){
        const t=d/len,x=q.x+(p.x-q.x)*t,y=q.y+(p.y-q.y)*t;
        const f=rand(),sz=1+rand()*2.9;
        const wet=rand()>.24,off=wet?q.wet*f:-q.cut*(.1+.9*rand()),px=x+q.nx*off,py=y+q.ny*off;
        c.globalAlpha=wet?.25+.45*(1-f):.65;
        c.fillStyle=rand()>.52?'#9b9980':'#565e51';c.beginPath();c.ellipse(px,py,sz,sz*.46,-.28,0,Math.PI*2);c.fill();
        if(!wet&&q.ny>.3&&rand()>.64){
          c.globalAlpha=.7;c.strokeStyle='#514938';c.lineWidth=1;c.beginPath();c.moveTo(px-1,py-q.cut*.47);c.quadraticCurveTo(px+1,py-1,px-2,py+3);c.stroke();
        }
      }
    }
  }
  c.restore();
}

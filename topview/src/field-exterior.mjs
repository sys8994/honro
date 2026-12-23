import {strengths} from './perspective.mjs';

// Intersect the Tiled water/void rings with an inward probe. Pair crossings
// with even-odd fill, including authored holes and multiple channels.
function crossings(rings,x){
  const values=[];
  for(const ring of rings)for(let i=0;i<ring.length;i++){
    const [ax,ay]=ring[i],[bx,by]=ring[(i+1)%ring.length];
    if((ax>x)!==(bx>x))values.push(ay+(x-ax)/(bx-ax)*(by-ay));
  }
  return values.sort((a,b)=>a-b);
}
function shorelines(rings,edge,sign,reach,height){
  const boundary=crossings(rings,edge-sign*.01),inside=crossings(rings,edge-sign*16);
  const curves=[];
  for(let i=0;i<boundary.length;i+=2){
    const [top,bottom]=boundary.slice(i,i+2),depth=bottom-top;
    if(depth<.5)continue;
    const bend=(y,j)=>{
      if(y<.02||y>height-.02||inside.length!==boundary.length)return y;
      const delta=Math.max(-depth*.28,Math.min(depth*.28,(y-inside[j])*3));
      return Math.max(0,Math.min(height,y+delta));
    };
    const start=edge-sign*2,end=edge+sign*reach;
    const crest=bend(top,i),bed=bend(bottom,i+1);
    const handle=edge+sign*reach*.24,turn=edge+sign*reach*.58;
    curves.push([[start,top],[handle,top],[turn,crest],[end,crest],
      [end,bed],[turn,bed],[handle,bottom],[start,bottom]]);
  }
  return curves;
}
export function exteriorPath(curves,scale=1,reverse=false){
  const point=([x,y])=>x*scale+' '+y*scale;
  return curves.map(curve=>{
    const [a,b,c,d,e,f,g,h]=reverse?[...curve].reverse():curve;
    return `M${point(a)}C${point(b)} ${point(c)} ${point(d)}L${point(e)}C${point(f)} ${point(g)} ${point(h)}Z`;
  }).join('');
}
function forestFloor(image){
  const tile=document.createElement('canvas');
  tile.width=image.width*2;tile.height=image.height*2;
  const c=tile.getContext('2d');
  for(const x of [1,-1])for(const y of [1,-1]){
    c.setTransform(x,0,0,y,x<0?tile.width:0,y<0?tile.height:0);
    c.drawImage(image,0,0);
  }
  return tile;
}
export function fieldExterior(plane,map,field,grass){
  const {width,height,density}=field;
  // At a pan stop the near corner touches the map. The far corner extends
  // by w/k * strength/(1-strength²); min zoom bounds this over every aspect.
  const maxStrength=strengths.strong;
  const reach=Math.ceil(width*maxStrength/(1+maxStrength))+3;
  const sides=[-1,1].map(sign=>{
    const edge=sign<0?0:width;
    const water=shorelines(map.river.flat(),edge,sign,reach,height);
    const valleys=(map.relief?.void||[]).map(rings=>shorelines(rings,edge,sign,reach,height));
    return {edge,sign,water,valleys,node:null};
  });
  let floor;
  function mount(side){
    const left=side.sign<0?-reach:width-1,tile=document.createElement('canvas');
    tile.className='tv-field-exterior';
    tile.dataset.edge=side.sign<0?'west':'east';
    tile.width=reach+1;tile.height=height;
    Object.assign(tile.style,{position:'absolute',left:left*density+'px',top:'0',
      width:tile.width*density+'px',height:height*density+'px'});
    const c=tile.getContext('2d');
    c.setTransform(1,0,0,1,-left,0);
    const material=c.createPattern(floor??=forestFloor(grass),'repeat');
    material.setTransform(new DOMMatrix([.77,.385,-.77,.385,0,0]));
    c.fillStyle=material;c.fillRect(left,0,tile.width,height);
    const shade=c.createLinearGradient(side.edge,0,side.edge+side.sign*reach,0);
    shade.addColorStop(0,'transparent');shade.addColorStop(1,'#101e2070');
    c.fillStyle=shade;c.fillRect(left,0,tile.width,height);
    for(const [a,b,upperTurn,d,e,f,g,h] of side.water){
      const bank=new Path2D();
      bank.moveTo(...a);bank.bezierCurveTo(...b,...upperTurn,...d);
      bank.moveTo(...e);bank.bezierCurveTo(...f,...g,...h);
      c.strokeStyle='#837c624b';c.lineWidth=8;c.stroke(bank);
    }
    for(const curves of [side.water,side.valleys.flat()]){
      if(!curves.length)continue;
      const hole=new Path2D(exteriorPath(curves));
      c.save();
      c.globalCompositeOperation='destination-out';
      c.fillStyle='#000';c.fill(hole);
      c.restore();
    }
    plane.insertBefore(tile,plane.querySelector('.tv-bank-tile'));
    side.node=tile;
  }
  return {sides,reach,place(view){
    for(const side of sides){
      const visible=side.sign<0?view.x<0:view.right>width;
      if(visible&&!side.node)mount(side);
      if(side.node&&side.node.hidden===visible)side.node.hidden=!visible;
    }
  }};
}

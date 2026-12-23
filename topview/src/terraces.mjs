// Geometry is already projected. The identical face footprints block ground travel.
const outline=ring=>{
  const p=new Path2D();ring.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;
};
function region(groups){
  const path=new Path2D();for(const rings of groups)for(const r of rings)path.addPath(outline(r));return path;
}
export function paintTerraces(c,map,images){
  const r=map.relief;
  const w=map.width*map.tileWidth,h=map.height*map.tileHeight;
  if(r.void.length){
    c.save();c.clip(region(r.void),'evenodd');c.clearRect(0,0,w,h);c.restore();
  }
  // Crop a stratified patch from the vertical face of the authored ridge.
  // Mirror the second repeat to avoid a vertical splice at stone boundaries.
  const ridge=images.get('granite-ridge'),chip=document.createElement('canvas');
  chip.width=156;chip.height=142;const g=chip.getContext('2d');
  for(const flip of [false,true]){
    g.save();if(flip){g.translate(156,0);g.scale(-1,1);}
    g.drawImage(ridge,108,266,122,206,0,0,78,142);g.restore();
  }
  for(const [level,lands] of Object.entries(r.levels)){
    if(+level<=0)continue;
    c.save();c.clip(region(lands),'evenodd');const dry=new Path2D();dry.rect(0,0,w,h);dry.addPath(region(map.river));c.clip(dry,'evenodd');
    const moss=c.createPattern(images.get('gravel'),'repeat');moss.setTransform(new DOMMatrix([.55,.15,-.12,.35,0,0]));
    c.globalAlpha=.18+Math.min(3,+level)*.055;c.fillStyle=moss;c.fillRect(0,0,w,h);c.restore();
  }
  const stone=c.createPattern(chip,'repeat');
  stone.setTransform(new DOMMatrix([.94,.16,-.08,.93,0,0]));
  // Unfold the painted ridge along its native diagonal. Keep the cap, broken
  // face and talus in separate bands; a six-tier escarpment gains courses.
  const strip=document.createElement('canvas');strip.width=340;strip.height=500;
  const ink=strip.getContext('2d');ink.setTransform(1,-.76,0,1,-72,14);ink.drawImage(ridge,0,0);
  c.save();const outside=new Path2D();outside.rect(0,0,w,h);outside.addPath(region(r.openings));c.clip(outside,'evenodd');
  for(const f of r.faces){
    const [[x,y],[u,v]]=f.line,drop=(f.high-f.low)*r.rise,path=region(f.face),length=u-x;
    if(length<=.01||!f.face.length){
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=2;c.strokeStyle='#353f3488';c.stroke();continue;
    }
    c.fillStyle='#4b5048';c.fill(path,'evenodd');c.fillStyle=stone;c.fill(path,'evenodd');
    c.save();c.clip(path,'evenodd');c.transform(1,(v-y)/length,0,1,x,y);
    for(let pos=0;pos<length && Math.abs(v-y)<length*2.1;){
      const span=104+30*(.5+.5*Math.sin((x+pos)*.073));
      const offset=18+Math.abs(Math.sin((x+pos)*.019))*98,sw=185;
      let row=0;
      while(row<drop){
        const dh=Math.min(drop-row,91+34*(.5+.5*Math.cos(pos*.15+row*.017)));
        c.drawImage(strip,offset,row===0?96:141,sw,Math.min(209,dh*1.8),pos,row,span+1,dh+1);row+=dh;
      }
      c.drawImage(strip,offset,310,sw,99,pos,drop-16,span+1,19);pos+=span;
    }
    const shadow=c.createLinearGradient(0,0,0,drop);
    shadow.addColorStop(0,'#29312412');shadow.addColorStop(.65,'#20303822');shadow.addColorStop(1,'#18292768');
    c.fillStyle=shadow;c.fillRect(-1,0,length+2,drop);c.restore();
    c.save();
    // Lay cap stones along the contour in screen space. Steep banks retain the
    // same grain size as level banks, including at a change of face direction.
    const run=Math.hypot(length,v-y),tx=length/run,ty=(v-y)/run;
    for(let pos=0;pos<run;){
      const fraction=pos/run,px=x+length*fraction,py=y+(v-y)*fraction;
      const cell=Math.min(run-pos,25+12*Math.sin(px*.047+py*.039));
      pos+=cell;
      if(r.falls.some(f=>px>f.lip[0][0]-25&&px<f.lip[1][0]+25&&Math.abs(py-f.lip[0][1]-(px-f.lip[0][0])*(f.lip[1][1]-f.lip[0][1])/(f.lip[1][0]-f.lip[0][0]))<12))continue;
      const off=22+Math.abs(Math.sin(px*.047+py*.033))*124;
      c.save();c.translate(px,py);c.rotate(Math.atan2(ty,tx));
      const crown=8+3*Math.sin(px*.031+py*.061);
      c.drawImage(strip,off,12,85,88,0,-crown*.43,cell+.9,crown);
      c.restore();
    }
    c.restore();
  }
  c.restore();
  for(const j of r.connectors){
    const [[x,y],[z,w]]=j.axis,dx=z-x,dy=w-y,L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L;
    // The authored full-width opening includes approach landings. Place the
    // masonry where the axis actually meets the escarpment; the remaining
    // part of the walking corridor is compacted soil, like the adjoining road.
    const at=(d,l)=>[x+dx*d/L+nx*l,y+dy*d/L+ny*l];
    const half=j.width/2,outer=region(j.footprint);
    c.save();c.clip(outer);
    const dirt=c.createPattern(images.get('path'),'repeat');
    dirt.setTransform(new DOMMatrix([.62,.23,-.56,.29,0,0]));
    const apron=[];
    for(const side of [-1,1]){
      for(let i=0;i<=20;i++){
        const t=(side<0?i:20-i)/20,blend=Math.min(1,t*8,(1-t)*8);
        const edge=(half-2.5+1.7*Math.sin(t*L*.097+x))*(.52+.48*blend);
        apron.push(at(t*L,side*edge));
      }
    }
    const lane=outline(apron);c.save();c.globalAlpha=.54;c.fillStyle=dirt;
    c.filter='blur(2px)';c.fill(lane);c.restore();
    if(j.kind==='stairs'){
      const high=Math.max(...j.levels),low=Math.min(...j.levels);
      let crest=L*.5;
      for(const face of r.faces){
        if(face.high!==high||face.low!==low)continue;
        const [[a,b],[e,f]]=face.line,ex=e-a,ey=f-b,det=dx*ey-dy*ex;
        if(Math.abs(det)<1e-6)continue;
        const t=((a-x)*ey-(b-y)*ex)/det,u=((a-x)*dy-(b-y)*dx)/det;
        if(t>=0&&t<=1&&u>=0&&u<=1){crest=t*L;break;}
      }
      const up=j.levels[1]>j.levels[0]?1:-1;
      const lowerRun=Math.min(L*.63,Math.max(43,(high-low)*r.rise*1.37));
      const a=Math.max(0,Math.min(crest-up*lowerRun,crest+up*13));
      const b=Math.min(L,Math.max(crest-up*lowerRun,crest+up*13));
      const courses=Math.max(4,Math.round((b-a)/12)),stone=c.createPattern(images.get('rock'),'repeat');
      stone.setTransform(new DOMMatrix([.38,.065,-.08,.24,x*.3,y*.3]));
      for(let i=0;i<courses;i++){
        const first=a+(b-a)*i/courses,last=a+(b-a)*(i+1)/courses;
        const mid=half*.46*Math.sin(i*2.2+x),l=-half+1.9+2*Math.cos(i*1.8),h=half-1.7-1.8*Math.sin(i*2.7);
        for(const [left,right] of [[l,mid-.6],[mid+.6,h]]){
          const lip=up>0?first:last;
          const slab=outline([at(first+.9,left+2),at(first,right-1),at(first+1.5,right),
            at(last-1,right-.6),at(last,right-2),at(last-.4,left),at(last-1.8,left-1)]);
          c.fillStyle=stone;c.fill(slab);c.fillStyle=i%3===0?'#a0926e38':'#817f6221';c.fill(slab);
          const line=(d,color,width)=>{c.beginPath();c.moveTo(...at(d,left+1));c.lineTo(...at(d+.7,right-2));c.strokeStyle=color;c.lineWidth=width;c.stroke();};
          line(lip,'#272a228a',2);line(lip+up*1.4,'#c6b8946b',1);
        }
      }
    }
    c.restore();
  }
}

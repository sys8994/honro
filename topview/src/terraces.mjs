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
    const p=region(j.footprint);c.save();c.clip(p);c.fillStyle=c.createPattern(images.get(j.kind==='stairs'?'gravel':'path'),'repeat');c.fill(p);
    const edgeShade=c.createLinearGradient(x-nx*j.width/2,y-ny*j.width/2,x+nx*j.width/2,y+ny*j.width/2);
    edgeShade.addColorStop(0,'#292c2680');edgeShade.addColorStop(.18,'#92816824');edgeShade.addColorStop(.78,'#a99e7730');edgeShade.addColorStop(1,'#282d2b8a');
    c.fillStyle=edgeShade;c.fill(p);
    if(j.kind==='stairs'){
      // Split each course into two or three staggered slabs. Faint joints
      // and a shaded riser follow the authored bank, even for oblique stairs.
      const courses=Math.max(4,Math.ceil(L/15)),ascending=j.levels[1]>j.levels[0]?1:-1;
      const base=images.get('rock'),blot=c.createPattern(base,'repeat');
      blot.setTransform(new DOMMatrix([.32,.03,-.04,.23,0,0]));
      const at=(t,l)=>[x+dx*t+nx*l,y+dy*t+ny*l];
      for(let i=0;i<courses;i++){
        const first=i/courses,last=(i+1)/courses;
        const split=j.width*(.22*Math.sin(i*1.9+x*.023));
        for(const [left,right] of [[-j.width,split],[split+.8,j.width]]){
          const slab=outline([at(first,left),at(first,right),at(last,right),at(last,left)]);
          c.fillStyle=blot;c.fill(slab);
          c.fillStyle=i%3===0?'#9d947731':'#73796927';c.fill(slab);
          const toe=ascending>0?first:last,cap=toe+ascending*1.2/(courses*12);
          const line=(t,color,width)=>{c.beginPath();c.moveTo(...at(t,left));c.lineTo(...at(t,right));c.strokeStyle=color;c.lineWidth=width;c.stroke();};
          line(toe,'#20282294',2.6);line(cap,'#c8bca378',1);
        }
      }
    }
    c.restore();
  }
}

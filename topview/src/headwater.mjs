// Cross-sections of the elevated stream, in projected map pixels. The last
// section lies on the diagonal crest; the waterfall itself drops vertically.
export function streamSections(stations){
  let sections=stations;
  for(let pass=0;pass<3;pass++){
    const next=[sections[0]];
    for(let i=1;i<sections.length;i++)for(const t of [.25,.75])
      next.push(sections[i].map((v,k)=>sections[i-1][k]*(1-t)+v*t));
    sections=[...next,sections.at(-1)];
  }
  let s=0;
  return sections.map(([x,y,width],i)=>{
    const a=sections[Math.max(0,i-1)],b=sections[Math.min(i+1,sections.length-1)];
    if(i)s+=Math.hypot(x-a[0],y-a[1]);
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
    // Side vector has a positive screen x at the foot of the stream.
    const nx=dy/length,ny=-dx/length;
    const t=Math.min(1,(sections.length-1-i)/10);
    const cross=[nx*t+(1-t)*Math.SQRT1_2,ny*t+(1-t)*Math.SQRT1_2];
    return {x,y,dx:dx/length,dy:dy/length,nx:cross[0],ny:cross[1],
      l:width*(1+.074*Math.sin(s*.048)+.058*Math.sin(s*.017+.7))*((1-t)*.92+t),
      r:width*(1+.061*Math.sin(s*.069+.6)+.091*Math.sin(s*.026))*((1-t)*.92+t),s};
  });
}
function bank(q,factor){const offset=factor*(factor<0?q.l:q.r);return [q.x+q.nx*offset,q.y+q.ny*offset];}
function strip(c,sections,left,right){
  c.beginPath();const pts=sections.map(q=>bank(q,left)).concat(sections.map(q=>bank(q,right)).reverse());
  pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
}
export function paintHeadwater(c,stations,images,rand){
  const gravel=images.get('gravel');
  const sections=streamSections(stations);
  const bed=c.createPattern(gravel,'repeat');bed.setTransform(new DOMMatrix([.36,.12,-.27,.15,61,17]));
  c.save();
  strip(c,sections,-1.16,1.18);c.fillStyle=bed;c.fill();
  strip(c,sections,-1,1);c.clip();
  c.fillStyle='#375354';c.fill();
  const current=c.createPattern(images.get('mountain-water'),'repeat');
  current.setTransform(new DOMMatrix([.47,-.13,.10,.24,15,29]));
  c.fillStyle=current;c.globalAlpha=.42;c.fill();c.globalAlpha=1;
  c.globalAlpha=.28;c.fillStyle=bed;c.fill();c.globalAlpha=1;
  // The deep tongue follows the thalweg while light stones emerge on the inside bends.
  for(const [a,b,color] of [[-.88,.78,'#34535438'],[-.63,.57,'#24494e52'],[-.26,.31,'#294c5233']]){
    strip(c,sections,a,b);c.fillStyle=color;c.fill();
  }
  for(let i=1;i<sections.length;i++){
    const q=sections[i],prev=sections[i-1],ds=q.s-prev.s;
    for(let j=0;j<ds*.85;j++){
      const f=rand()*2-1,[x,y]=bank(q,f),len=3+rand()*14;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+q.dx*len*.5+q.nx*.85,y+q.dy*len*.5+q.ny*.85,x+q.dx*len,y+q.dy*len);
      c.lineWidth=.45+rand();c.strokeStyle=rand()<.60?'#acc7bc44':'#162f3470';c.stroke();
      if(Math.abs(f)>.69&&rand()<.38){
        c.fillStyle=rand()>.45?'#939681':'#58665c';c.beginPath();
        c.ellipse(x,y,1.3+rand()*3.9,.6+rand()*1.5,.2,0,Math.PI*2);c.fill();
      }
    }
  }
  // Rocky constrictions leave darker pools on the sheltered side and white
  // wakes on the downstream side. Leave the lip itself clear of a sill.
  for(let i=7;i<sections.length-4;i+=7){
    const q=sections[i],sign=i%2?1:-1,[x,y]=bank(q,sign*(.62+.27*rand()));
    const boulder=images.get(i%3?'washstones':'bedrock'),w=14+rand()*19,h=w*boulder.height/boulder.width;
    c.globalAlpha=.83;c.drawImage(boulder,x-w*.5,y-h*.72,w,h);
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(x+q.nx*(j-1)*3,y+q.ny*(j-1)*3);
      c.quadraticCurveTo(x+q.dx*13+q.nx*(j-1)*4,y+q.dy*13+q.ny*(j-1)*4,x+q.dx*(21+j*3),y+q.dy*(21+j*3));
      c.lineWidth=1.05;c.strokeStyle='#b5ccc09a';c.stroke();
    }
  }
  c.restore();
}

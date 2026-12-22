// The artist registered the cave at (43.7%,55.3%) of a dry rock plate.
// Water moves over the stone in screen-vertical gravity and both side arms
// continue to discharge while the binding is exposed.
const span=480, anchor=[.437,.553];
const crest=x=>-174+.845*x+2.8*Math.sin(x*.058);
const impact=x=>126+.88*x+5.5*Math.sin(x*.041+.4);
const outer=[[-132,-124,.55],[-124,-103,.93],[-103,-77,.80],[-74,-67,.58],[68,74,.66],[78,94,.81],[94,117,.99],[120,125,.54]];
const tiles=new WeakMap();
function flowTile(source){
  if(tiles.has(source))return tiles.get(source);
  const tile=document.createElement('canvas');tile.width=256;tile.height=176;
  const c=tile.getContext('2d'),w=source.width,h=source.height;
  for(const flip of [false,true]){
    c.save();if(flip){c.translate(0,176);c.scale(1,-1);}
    c.drawImage(source,w*.12,h*.22,w*.72,h*.44,0,0,256,88);c.restore();
  }
  tiles.set(source,tile);return tile;
}
function halo(){
  const im=document.createElement('canvas');im.width=96;im.height=48;
  const g=im.getContext('2d');g.scale(48,24);
  const p=g.createRadialGradient(1,1,0,1,1,1);
  p.addColorStop(0,'#d0e0d1cb');p.addColorStop(.35,'#bfd9cda8');p.addColorStop(.7,'#a8c5bf65');p.addColorStop(1,'#a4c4bb00');
  g.fillStyle=p;g.fillRect(0,0,2,2);return im;
}
let mist;
function sheet(c,tile,time,a,b,strength,order){
  const w=b-a;if(w<.8)return;
  const start=crest(a),slope=(crest(b)-start)/w;
  const h0=impact(a)-start,h1=impact(b)-crest(b);
  c.save();c.translate(a,start);c.transform(1,slope,0,1,0,0);
  c.beginPath();c.moveTo(0,-1);c.lineTo(w,-1);c.lineTo(w,h1);c.lineTo(.73*w,(h0*.27+h1*.73)+3);c.lineTo(0,h0);c.closePath();c.clip();
  // Two advecting scales travel at different speeds. The overlap masks the
  // texture's wrap and breaks the uniform vertical bars in the painted veil.
  // Water thickens and aerates as it drops. The translucent blue-grey body
  // covers the binding before the ritual and dissolves into spray at its toe.
  const body=c.createLinearGradient(0,0,0,Math.max(h0,h1));
  body.addColorStop(0,'#c0c9bb');body.addColorStop(.08,'#a0b1a8');body.addColorStop(.42,'#8ba09e');
  body.addColorStop(.81,'#8fa7a7');body.addColorStop(1,'#c9d9cc');
  c.globalAlpha=.63*strength;c.fillStyle=body;c.fillRect(0,0,w,Math.max(h0,h1)+3);
  const sx=(order*29)%159,tw=64,ht=114+order%3*16;
  const phase=(time*(91+order%4*14)+order*19)%ht;
  c.globalAlpha=.71*strength;
  for(let y=phase-ht;y<Math.max(h0,h1)+3;y+=ht)
    c.drawImage(tile,sx,0,tw,tile.height,0,y,w+.15,ht+.3);
  c.globalAlpha=.27*strength;
  const short=72,q=(time*(159+order%3*12)+order*11)%short;
  for(let y=q-short;y<Math.max(h0,h1)+2;y+=short)
    c.drawImage(tile,(sx+57)%168,10,53,tile.height-12,w*.19,y,w*.76,short+.4);
  c.strokeStyle='#e2e8d8';c.globalAlpha=.61*strength;c.lineWidth=.9;c.beginPath();
  for(let k=0;k<Math.ceil(w/3.1);k++){
    const f=(k+.35)/(Math.ceil(w/3.1)+.2),x=w*f,h=h0+(h1-h0)*f;
    const s=(time*(.49+(k%5)*.037)+k*.618+order*.31)%1;
    const y=h*(.15*s+.85*s*s);
    c.moveTo(x,y);c.lineTo(x+.27*Math.sin(k),y+3+14*s);
  }
  c.stroke();c.restore();
  // Impact boils originate under each live thread, then expand away from
  // the face onto the pool surface. Waterfall gravity and ground ellipses differ.
  mist??=halo();const n=Math.max(1,Math.ceil(w/13));
  for(let j=0;j<n;j++){
    const x=a+w*(j+.5)/n,y=impact(x),s=(time*.7+j*.61+order*.24)%1;
    c.globalAlpha=strength*(.63+.12*Math.sin(time*5+j));c.drawImage(mist,x-17,y-9,34,16);
    c.globalAlpha=strength*(1-s)*.62;c.drawImage(mist,x-13-12*s,y-14-12*s,26+17*s,17+10*s);
    c.lineWidth=1.5-s*.7;c.strokeStyle='#d1dfd2';c.beginPath();c.ellipse(x-s*16,y+2+8*s,5+19*s,2.6+7.2*s,-.16,.23,2.8);c.stroke();
  }
  c.globalAlpha=1;
}
// A heavy central tongue, two broken chutes and lighter flank ribbons. Widths
// are authored separately from their lip heights; falling strands stay plumb.
const chutes=[
  [-126,28,2,0],[-103,55,0,0],[-78,26,1,0],
  [-57,53,1,1],[-30,66,0,1],[-2,56,0,1],[23,44,1,1],[49,54,0,1],[68,33,2,1],
  [82,29,2,0],[101,57,0,0],[124,28,1,0]
];
function drawChutes(c,art,time,opening){
  for(const [home,span,kind,middle] of chutes){
    const q=middle?1-opening:1;if(q<.01)continue;
    const x=middle?home*(1-opening)+Math.sign(home||1)*88*opening:home;
    const width=span*(middle?.34+.66*q:1+.08*opening);
    const rate=23+(Math.abs(home)%7),frame=Math.floor(time*rate+home*home)%18;
    const h=impact(x)-crest(x)+4*Math.sin(home),slope=.845;
    c.save();c.translate(x,crest(x));c.transform(1,slope,0,1,0,0);
    c.globalAlpha=(middle?.94:.91)*q;
    c.drawImage(art,112*(kind*6+frame%6),288*Math.floor(frame/6),112,288,-width/2,-2,width,h+5);
    c.restore();
  }
}
export function drawWaterfall(c,at,images,time,opening,curtain=false){
  c.save();c.translate(at.x,at.y);
  if(!curtain){
    const cliff=images.get('fall_gate'),height=span*cliff.height/cliff.width;
    c.drawImage(cliff,-span*anchor[0],-height*anchor[1],span,height);
  }else{
    const tile=flowTile(images.get('fall_veil')),foam=images.get('plunge-foam');
    outer.forEach(([a,b,weight],i)=>sheet(c,tile,time,a,b,(weight+.09*opening)*.36,i+1));
    const gap=opening*78;
    for(let j=0;j<6;j++){
      const a=-78+j*26,b=a+26;
      if(a<0)sheet(c,tile,time,a,Math.min(-gap,b+.3),.36,8+j);
      else sheet(c,tile,time,Math.max(a,gap),b+.3,.36,8+j);
    }
    drawChutes(c,images.get('fall-braids'),time,opening);
    // Individual rolling breakers sit beyond the rocky toe and spread
    // downstream. Their phases and widths follow the discharge of each arm.
    for(const [x,q,spread,skew] of [[-112,1,67,.18],[-84,.87,63,-.13],[-52,1-opening,78,.14],[-11,1-opening,89,-.09],[24,1-opening,57,.20],[55,1-opening,59,-.16],[93,.95,86,.09],[116,.8,57,-.17]]){
      if(q<.015)continue;
      const phase=time*(1.6+.3*skew)+x*.41;
      const sw=spread*(.80+.07*Math.sin(phase)),h=sw*(.38+skew*.24);
      c.save();c.translate(x-5+2*Math.cos(phase),impact(x)+6+2.5*Math.sin(phase+.5));
      c.transform(1,.38+skew*.58,skew,1,0,0);
      c.globalAlpha=(.69+.10*Math.sin(phase-.6))*q;
      c.drawImage(foam,-sw*.67,-h*.32,sw*1.10,h*1.27);c.restore();
    }
    // Detached foam rafts travel out from the base and fade into the deep pool.
    for(const [x,width,speed] of [[-104,46,.24],[-51,38,.28],[-21,54,.20],[29,37,.25],[82,41,.23],[113,32,.26]]){
      const s=(time*speed+(x+115)*.071)%1,discharge=Math.abs(x)<66?1-opening:1;
      if(discharge<.02)continue;
      c.globalAlpha=discharge*(1-s)*.55;
      c.drawImage(foam,x-14-s*(36+width*.26),impact(x)+8+s*(22+width*.17),width*(.68+s*.64),width*(.19+.14*s));
    }
  }
  c.restore();
}

// The painted braids have 23–29 poses per second. Composite their moving
// layers at 30 Hz in local artwork coordinates. Panning, actor occlusion and
// transitions still draw on each game frame. The veil and spray fit this
// rectangle in the grotto's own coordinate system, before its socket transform.
const grottoFrames=new WeakMap();
function paintGrottoWater(c,images,fall,time,opening){
  let frame=grottoFrames.get(fall);
  const x=-198,y=-296,w=374,h=584,density=1.25;
  if(!frame){
    const layer=document.createElement('canvas');
    layer.width=Math.ceil(w*density);layer.height=Math.ceil(h*density);
    frame={layer,g:layer.getContext('2d'),tick:-1,opening:-1};
    grottoFrames.set(fall,frame);
  }
  const tick=Math.floor(time*30);
  if(tick!==frame.tick||opening!==frame.opening){
    const g=frame.g;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,frame.layer.width,frame.layer.height);
    g.setTransform(density,0,0,density,-x*density,-y*density);
    drawWaterfall(g,{x:0,y:0},images,time,opening,true);
    frame.tick=tick;frame.opening=opening;
  }
  c.drawImage(frame.layer,x,y,w,h);
}

// Lip, repeating strands and the plunge are registered independently. Raising
// the host terrace adds falling distance at constant strand speed and scale.
export function drawTierFall(c,images,fall,time,opening,backdrop=false){
  const [[x,y],[z,w]]=fall.lip,span=z-x,drop=fall.height,lean=(w-y)/span;
  // A carved recess is a registered face socket. Its painted proportions stay
  // fixed while the surrounding rock courses and free-falling water scale.
  if(fall.socket==='grotto'){
    const origin={x:(x+z)/2,y:(y+w)/2+drop*.56};
    const unit=span/252,sy=unit;
    c.save();c.translate(origin.x,origin.y);
    c.transform(unit,lean*unit-.845*sy,0,sy,0,0);
    if(drop>=245&&drop<=355){
      // This authored six-tier assembly includes individual 18-frame braids.
      // Register its lip and toe to both sockets; all other heights use courses.
      const stretch=drop/(300*sy);
      c.transform(1,.845*(1-stretch),0,stretch,0,174*(stretch-1)-(drop*.56/sy-174));
      if(backdrop)drawWaterfall(c,{x:0,y:0},images,time,opening,false);
      else paintGrottoWater(c,images,fall,time,opening);
      c.restore();return;
    }
    const plate=images.get('fall_gate');if(backdrop)c.drawImage(plate,plate.width*.25,plate.height*.39,plate.width*.43,plate.height*.27,-65,-52,130,95);
    c.restore();
  }
  if(backdrop)return;
  const tile=flowTile(images.get('fall_veil')),foam=images.get('plunge-foam');
  c.save();c.translate(x,y);
  const n=Math.ceil(span/12);
  for(let i=0;i<n;i++){
    const f=(i+.5)/n,at=f*span,lip=at*lean,mid=Math.abs(f-.5)*2;
    const q=Math.min(1,Math.max(0,(mid-opening*.55)*14+1-opening));
    if(q<=.01)continue;
    const strand=span/n+1,phase=(time*(103+i%5*7)+i*41)%83;
    c.save();c.translate(at,lip);c.transform(1,lean,0,1,0,0);
    c.beginPath();c.rect(-strand*.5,-2,strand,drop+4);c.clip();
    c.fillStyle='rgba(151,175,173,'+((.30+.14*Math.sin(i*2.1))*q)+')';c.fillRect(-strand*.5,0,strand,drop);
    c.globalAlpha=q*(.64+.11*Math.sin(i*1.9));
    for(let dy=phase-83;dy<drop;dy+=83)c.drawImage(tile,i*17%174,0,42,176,-strand*.5,dy,strand,84);
    c.fillStyle='#d9e6d5';c.globalAlpha=.85*q;c.fillRect(-strand*.5,-1.5,strand,3);
    c.restore();
    // The painted impact sheet has translucent shoulders and gaps. Stack
    // short overlapping animated braids between lip and spray at native density.
    const art=images.get('fall-braids'),kind=i%3,frame=Math.floor(time*(22+i%5)+i*11)%18;
    const sw=112,sh=288,breadth=strand*(1.65+.32*Math.sin(i*1.9));
    c.save();c.translate(at,lip);c.transform(1,lean,0,1,0,0);c.globalAlpha=.93*q;
    const layers=Math.max(1,Math.ceil(drop/162)),step=drop/layers;
    for(let band=0;band<layers;band++){
      const t=(frame+band*7)%18;
      c.drawImage(art,sw*(kind*6+t%6),sh*Math.floor(t/6),sw,sh,-breadth/2,band*step-(band?8:2),breadth,step+(band?13:8));
    }
    c.restore();
    if(i%2===0){
      const pulse=1+.12*Math.sin(time*4+i);c.globalAlpha=.78*q;
      c.drawImage(foam,at-31,lip+drop-11,64*pulse,25*pulse);c.globalAlpha=1;
    }
  }
  c.restore();
}

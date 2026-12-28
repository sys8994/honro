// The drawn map: a round of it in the corner, and the whole valley on M. Nothing on it
// points the way but the one thing the story asks for and what has been seen on foot.
import {regions,rests,sights} from './lands.mjs';

const WORLD=[648,448],AROUND=64,SEEN=34;
const picture=new Image();picture.src=new URL('../../data/openworld/map.webp',import.meta.url);
const veilCell=16;

export class Places {
  constructor(app,field){
    Object.assign(this,{app,field});
    this.w=Math.ceil(WORLD[0]/veilCell);this.h=Math.ceil(WORLD[1]/veilCell);
    this.walked=new Uint8Array(this.w*this.h);this.found=new Set();this.lit=new Set(['inn']);this.region=null;
  }
  keep(){return {walked:btoa(String.fromCharCode(...this.walked)),found:[...this.found],lit:[...this.lit]};}
  restore(row){
    if(!row)return;
    const bytes=atob(row.walked);for(let i=0;i<this.walked.length;i++)this.walked[i]=bytes.charCodeAt(i)||0;
    this.found=new Set(row.found);this.lit=new Set(row.lit);
  }
  tick(){
    const {x,y}=this.field.at,ci=x/veilCell,cj=y/veilCell;
    for(let j=Math.floor(cj-3);j<=cj+3;j++)for(let i=Math.floor(ci-3);i<=ci+3;i++)
      if(i>=0&&j>=0&&i<this.w&&j<this.h&&Math.hypot(i+.5-ci,j+.5-cj)<3.1)this.walked[j*this.w+i]=1;
    for(const s of sights)if(!this.found.has(s.id)&&Math.hypot(s.x-x,s.y-y)<SEEN*.5){this.found.add(s.id);this.field.onSight?.(s);}
  }
}

const quest=app=>{
  const out=[];
  for(const t of app.scene?.activeTargets??[]){
    const p=t.unit?app.engine.actorWorld(t.unit):globalThis.HonroTopview.spatial.toWorldXY(t.x,t.y);
    out.push({x:p.x,y:p.y,primary:t.primary});
  }
  return out;
};
const diamond=(c,x,y,r)=>{c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.72,y);c.lineTo(x,y+r);c.lineTo(x-r*.72,y);c.closePath();};
const lamp=(c,x,y,r,on)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=on?'#f2d493':'#5b554a';c.fill();c.lineWidth=1.4;c.strokeStyle='#1c1a16';c.stroke();};

export function drawRound(app){
  const field=app.realtime,cv=document.getElementById('minimap');
  if(!field?.places||!cv||!app.minimapVisible||!app.scene)return;
  const size=Math.round(Math.min(148*(app.ui1?.scale??1),innerHeight*.24)),dpr=Math.min(2,devicePixelRatio||1);
  if(cv.width!==size*dpr||cv.height!==size*dpr){
    cv.width=cv.height=size*dpr;
    // The frame of the turn battle's map is square and says so twice; this one is round.
    const on=(node,rules)=>{for(const [key,value] of Object.entries(rules))node.style.setProperty(key,value,'important');};
    on(cv,{width:size+'px',height:size+'px','max-width':'none','max-height':'none','border-radius':'50%',background:'none','box-shadow':'0 0 0 1px #d8cba466,0 0 0 4px #0c1214a8,0 2px 14px #0008'});
    on(cv.parentElement,{border:0,'border-image':'none',background:'none','box-shadow':'none',padding:'4px'});
  }
  const c=cv.getContext('2d'),{x,y}=field.at,k=size/2/AROUND,e=app.engine,yaw=(app.engine.active.angle)*Math.PI/180;
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,size,size);c.save();c.beginPath();c.arc(size/2,size/2,size/2-1,0,7);c.clip();
  c.fillStyle='#8d8468';c.fillRect(0,0,size,size);
  if(picture.complete&&picture.naturalWidth){const s=picture.naturalWidth/WORLD[0];c.drawImage(picture,(x-AROUND)*s,(y-AROUND)*s,AROUND*2*s,AROUND*2*s,0,0,size,size);}
  c.fillStyle='#1116';c.fillRect(0,0,size,size);
  const at=(px,py)=>[size/2+(px-x)*k,size/2+(py-y)*k];
  for(const r of rests)if(Math.hypot(r.x-x,r.y-y)<AROUND)lamp(c,...at(r.x,r.y),3.6,field.places.lit.has(r.id));
  for(const u of e.b.units){
    if(u.dead||u.hp<=0||u.eaterCapturedBy||u===e.active||!e.playerSpiritVisible(u))continue;
    const p=e.actorWorld(u),d=Math.hypot(p.x-x,p.y-y);
    if(d>AROUND||u.side===1&&!u.awake&&d>30)continue;
    const [a,b]=at(p.x,p.y);
    c.fillStyle=u.side===1?(u.awake?'#f08a78':'#b28d80'):u.honroCivilian||u.side===2?'#ecd08f':'#9fc3b4';
    c.beginPath();c.arc(a,b,u.elite?3:2.1,0,7);c.fill();
  }
  for(const t of quest(app)){
    let dx=(t.x-x)*k,dy=(t.y-y)*k;const l=Math.hypot(dx,dy),edge=size/2-9;
    if(l>edge){dx*=edge/l;dy*=edge/l;}
    diamond(c,size/2+dx,size/2+dy,t.primary?6:4.4);c.fillStyle='#f0cf7e';c.strokeStyle='#1c1812';c.lineWidth=2;c.fill();c.stroke();
  }
  c.translate(size/2,size/2);c.rotate(-yaw+Math.PI/2);c.beginPath();c.moveTo(0,-7);c.lineTo(4.4,5);c.lineTo(0,2.6);c.lineTo(-4.4,5);c.closePath();c.fillStyle='#fff3cf';c.strokeStyle='#15130f';c.lineWidth=1.4;c.stroke();c.fill();
  c.restore();
}

/** The whole valley. `travel`: standing at a lamp, the hero may walk to any other lit one. */
export function openMap(app,field,{travel,onTravel}={}){
  const box=document.createElement('section');box.className='world-map';box.tabIndex=-1;box.setAttribute('aria-label','골짜기 지도');
  box.innerHTML=`<div class="sheet"><canvas></canvas><div class="names"></div></div><p>${travel?'불을 켜 둔 곳을 고르면 그리로 걸어갑니다.':'M 또는 Esc로 접습니다.'}</p>`;
  const cv=box.querySelector('canvas'),names=box.querySelector('.names'),{places}=field;
  app.root.append(box);
  const fit=()=>{
    const w=Math.min(innerWidth*.94,(innerHeight-70)*WORLD[0]/WORLD[1]),h=w*WORLD[1]/WORLD[0],dpr=Math.min(2,devicePixelRatio||1);
    cv.width=w*dpr;cv.height=h*dpr;cv.style.width=names.style.width=w+'px';cv.style.height=names.style.height=h+'px';
    const c=cv.getContext('2d');c.scale(dpr,dpr);const k=w/WORLD[0];
    if(picture.complete&&picture.naturalWidth)c.drawImage(picture,0,0,w,h);
    // Unwalked country is only paper.
    const veil=document.createElement('canvas');veil.width=places.w+2;veil.height=places.h+2;const v=veil.getContext('2d');
    v.fillStyle='#c9bb97';v.fillRect(0,0,veil.width,veil.height);
    for(let j=0;j<places.h;j++)for(let i=0;i<places.w;i++)if(places.walked[j*places.w+i])v.clearRect(i+1,j+1,1,1);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.globalAlpha=.86;c.filter='blur(5px)';
    c.drawImage(veil,-veilCell*k,-veilCell*k,veil.width*veilCell*k,veil.height*veilCell*k);c.filter='none';c.globalAlpha=1;
    names.replaceChildren();
    const label=(text,x,y,cls,attr={})=>{const n=document.createElement(attr.go?'button':'span');n.className=cls;n.textContent=text;n.style.left=x*k+'px';n.style.top=y*k+'px';if(attr.go)n.dataset.go=attr.go;names.append(n);};
    for(const [,name,x,y] of regions)if(places.walked[Math.floor(y/veilCell)*places.w+Math.floor(x/veilCell)])label(name,x,y-9,'land');
    for(const s of sights)if(places.found.has(s.id)){c.beginPath();c.arc(s.x*k,s.y*k,2.4,0,7);c.fillStyle='#37332b';c.fill();label(s.name,s.x,s.y+4,'sight');}
    for(const r of rests)if(places.lit.has(r.id)){lamp(c,r.x*k,r.y*k,5.4,true);label(r.name,r.x,r.y+5,'lamp',travel&&r.id!==travel?{go:r.id}:{});}
    for(const t of quest(app)){diamond(c,t.x*k,t.y*k,t.primary?9:6);c.fillStyle='#c8553d';c.strokeStyle='#f4e6c1';c.lineWidth=2;c.fill();c.stroke();}
    const {x,y}=field.at,a=-app.engine.active.angle*Math.PI/180+Math.PI/2;
    c.save();c.translate(x*k,y*k);c.rotate(a);c.beginPath();c.moveTo(0,-10);c.lineTo(6.4,7);c.lineTo(0,3.6);c.lineTo(-6.4,7);c.closePath();c.fillStyle='#1f1d19';c.strokeStyle='#fff6da';c.lineWidth=2;c.stroke();c.fill();c.restore();
  };
  if(picture.complete)fit();else picture.onload=fit;
  addEventListener('resize',fit);
  const close=()=>{box.remove();removeEventListener('resize',fit);};
  box.addEventListener('click',ev=>{const go=ev.target.closest('[data-go]');if(go)onTravel?.(go.dataset.go);});
  box.focus();
  return close;
}

import {cheonroeLightningPaths} from './lightningGeometry';
export {cheonroeLightningPaths,cheonroeVisualSeed} from './lightningGeometry';
import type {Unit,Skill} from './types';
import type {Engine} from './engine';
import {geometryPaths,type SkillGeometry} from './skillMechanics';
type C=CanvasRenderingContext2D;
export const SKILL_FX_SECONDS={swordCut:.34,circulation:.6,skillGeometry:.9,inkImpact:.8,lightningBolt:.9,qiBurst:.55,fireBloom:.85};
export function drawSkillGeometry(c:C,g:SkillGeometry,thick=false,zoom=1){
 c.save();c.strokeStyle='#d3ddd2';c.lineWidth=thick?g.thickness:1.2/zoom;c.lineCap='round';c.lineJoin='round';
 for(const ps of geometryPaths(g)){c.beginPath();ps.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();}c.restore();
}
export const ARROW_STYLES={distance:{width:1.25,length:48,head:2.6,color:'#d5d7c9'},drop:{width:2,length:39,head:4,color:'#b7cdca'},speed:{width:3.7,length:37,head:6.7,color:'#c7b38c'},basic:{width:1.8,length:39,head:3.5,color:'#b5b6a4'}};
/** A softly zoom-scaled signature marks direction, independently of the ballistic prediction. */
export function drawAimDirection(c:C,e:Engine,u:Unit,s:Skill,power:number,charging:boolean,time:number,zoom=1){
 if(s.passive||u.dead||u.retreat||u.search||s.mode==='prepare')return false;
 zoom=Math.max(.12,zoom);power=Math.max(0,Math.min(1,power));
 const melee=!!s.martial&&(s.branch==='sword'||s.mode==='bladeScreen'),angle=s.mode==='bladeScreen'?(Math.cos(u.angle*Math.PI/180)<0?Math.PI:0):u.angle*Math.PI/180;
 const origin=melee?{x:u.x,y:u.y-u.h*.5}:e.projectileOrigin(u,s,u.angle);
 // A muzzle blocked by nearby rock is represented by the contact mark instead
 // of a decorative direction arrow extending through the same solid face.
 if(!melee&&!s.martial){const raw=e.origin(u,u.angle);if(Math.hypot(raw.x-origin.x,raw.y-origin.y)>.1)return false;}
 const length=96+(charging?power*24:0),alpha=charging?.9:.54,ink={archer:'#e3cca1',mage:'#e7ecda',knight:'#d1e1df',occultist:'#d7bddf'}[u.cls];
 c.save();c.translate(origin.x,origin.y);c.rotate(-angle);const size=1/Math.sqrt(zoom);c.scale(size,size);c.setLineDash([]);c.lineCap='round';c.lineJoin='round';
 // A fine, uninterrupted centre makes the selected direction unambiguous against scenery.
 c.beginPath();c.moveTo(5,0);c.lineTo(length-5,0);c.strokeStyle='#10242a';c.globalAlpha=.6;c.lineWidth=3.5;c.stroke();
 const gradient=c.createLinearGradient(0,0,length,0);gradient.addColorStop(0,ink+'30');gradient.addColorStop(.55,ink);gradient.addColorStop(1,ink+'b0');
 c.strokeStyle=gradient;c.globalAlpha=alpha;c.lineWidth=1.35;c.stroke();c.strokeStyle=ink;c.fillStyle=ink;
 if(u.cls==='archer'){
  // A taut bow and paired feather barbs; bright flecks travel toward the arrow point.
  c.lineWidth=1.5;c.beginPath();c.moveTo(20,-18);c.quadraticCurveTo(-1,0,20,18);c.stroke();c.globalAlpha=alpha*.55;c.lineWidth=.85;c.beginPath();c.moveTo(20,-18);c.lineTo(6,0);c.lineTo(20,18);c.stroke();
  for(const x of [43,51]){c.globalAlpha=alpha*.75;c.lineWidth=1.2;c.beginPath();c.moveTo(x-7,-6);c.lineTo(x,0);c.lineTo(x-7,6);c.stroke();}
  for(let i=0;i<3;i++){const phase=(time*(charging?1.1:.5)+i/3)%1,x=28+phase*(length-36);c.globalAlpha=alpha*Math.sin(phase*Math.PI)*.65;c.beginPath();c.ellipse(x,0,3,.9,0,0,Math.PI*2);c.fill();}
  c.globalAlpha=alpha;c.beginPath();c.moveTo(length,0);c.lineTo(length-11,-4);c.lineTo(length-8,0);c.lineTo(length-11,4);c.closePath();c.fill();
 }else if(u.cls==='mage'){
  // White brush fibres and a loose, opening breath of qi, with no solid prediction ring.
  for(const side of [-1,1])for(let i=0;i<2;i++){const wave=Math.sin(time*3+i+side)*3;c.globalAlpha=alpha*(i?.26:.58);c.lineWidth=i?.7:1.7;c.beginPath();c.moveTo(9+i*5,side*7);c.bezierCurveTo(31,side*(17+wave),length*.62,side*(3+i*3),length-8,side*1.5);c.stroke();}
  c.globalAlpha=alpha*.7;c.lineWidth=1.2;c.beginPath();c.arc(14,0,12,time*.3+.5,time*.3+2.5);c.stroke();c.beginPath();c.arc(14,0,12,time*.3+3.4,time*.3+5.4);c.stroke();
  for(let i=0;i<5;i++){const phase=(time*.55+i/5)%1,x=22+phase*(length-28),y=Math.sin(phase*Math.PI)*Math.sin(time*2+i*2)*7;c.globalAlpha=alpha*Math.sin(phase*Math.PI)*.65;c.beginPath();c.ellipse(x,y,2.5,.85,-.3,0,Math.PI*2);c.fill();}
  c.globalAlpha=alpha;c.beginPath();c.moveTo(length,0);c.quadraticCurveTo(length-13,-7,length-10,0);c.quadraticCurveTo(length-13,7,length,0);c.fill();
 }else if(u.cls==='knight'){
  // A drawn edge and crossguard. Rush adds forward gusts; blade skills add a crescent edge.
  c.globalAlpha=alpha*.15;c.beginPath();c.moveTo(18,-4);c.lineTo(length,0);c.lineTo(18,4);c.closePath();c.fill();c.globalAlpha=alpha*.8;c.lineWidth=1;c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(16,-9);c.lineTo(16,9);c.stroke();
  for(const side of [-1,1]){const wave=Math.sin(time*6+side)*3;c.globalAlpha=alpha*.42;c.lineWidth=1;c.beginPath();c.moveTo(27,side*(10+wave));c.quadraticCurveTo(length*.62,side*(14-wave),length-6,side*3);c.stroke();}
  if(s.branch==='rush'){for(let i=0;i<2;i++){const phase=(time*.9+i*.5)%1,x=32+phase*(length-48);c.globalAlpha=alpha*Math.sin(phase*Math.PI)*.7;c.beginPath();c.moveTo(x-5,-6);c.lineTo(x,0);c.lineTo(x-5,6);c.stroke();}}
  else if(s.branch==='blade'){c.globalAlpha=alpha*.65;c.beginPath();c.moveTo(length-16,-9);c.quadraticCurveTo(length+1,0,length-16,9);c.stroke();}
  else {const phase=(time*.7)%1;c.globalAlpha=alpha*Math.sin(phase*Math.PI);c.beginPath();c.ellipse(24+phase*(length-30),0,3,.9,0,0,Math.PI*2);c.fill();}
 }else{
  // Sodan's knotted soul threads and little will-o'-the-wisps stay distinct from white qi.
  for(const side of [-1,1]){const wave=Math.sin(time*4+side)*4;c.globalAlpha=alpha*.55;c.lineWidth=1.1;c.beginPath();c.moveTo(6,side*6);c.bezierCurveTo(29,side*(16+wave),length*.6,-side*12,length-6,0);c.stroke();}
  c.globalAlpha=alpha*.7;c.beginPath();c.moveTo(18,-8);c.lineTo(24,0);c.lineTo(18,8);c.lineTo(12,0);c.closePath();c.stroke();
  for(let i=0;i<3;i++){const phase=(time*.45+i/3)%1,x=30+phase*(length-40),y=Math.sin(phase*Math.PI)*Math.sin(time*2+i*2)*9;c.globalAlpha=alpha*(1-phase)*.85;c.beginPath();c.moveTo(x+5,y);c.quadraticCurveTo(x-6,y-7,x-3,y);c.quadraticCurveTo(x-7,y+6,x+5,y);c.fill();}
  c.globalAlpha=alpha;c.beginPath();c.moveTo(length,0);c.lineTo(length-7,-3);c.lineTo(length-11,0);c.lineTo(length-7,3);c.closePath();c.fill();
 }
 c.restore();return true;
}
const noise=(n:number)=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const envelope=(t:number)=>Math.min(1,t/.055)*Math.pow(Math.max(0,1-t),.65);
function densify(ps:{x:number;y:number}[]){const out=[ps[0]];for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/14));for(let j=1;j<=n;j++)out.push({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n});}return out;}
/** An opening brushstroke, a luminous ink wash and drifting fibres live for .9 wall-clock seconds. */
export function drawInkGeometry(c:C,g:SkillGeometry,t:number){
 if(t>=1)return;const life=envelope(t),reveal=Math.min(1,.15+t*7),paths=geometryPaths(g).map(densify),origin=g.impact||g;
 c.save();c.setLineDash([]);c.lineCap='round';c.lineJoin='round';
 const strokes=(width:number,alpha:number,color:string,offset=0)=>{
  c.lineWidth=width;c.globalAlpha=life*alpha;c.strokeStyle=color;
  for(const [j,ps] of paths.entries()){c.beginPath();const count=Math.max(2,Math.ceil(ps.length*reveal));for(let i=0;i<count;i++){const p=ps[i],a=ps[Math.max(0,i-1)],b=ps[Math.min(ps.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,off=offset+Math.sin(i*.84+j*3)*.65;i?c.lineTo(p.x-dy/len*off,p.y+dx/len*off):c.moveTo(p.x-dy/len*off,p.y+dx/len*off);}c.stroke();}
 };
 // Broad low-opacity wash under the opaque, broken white brush core.
 strokes(Math.min(36,g.thickness+8),.16,'#c5dcd5');strokes(13,.24,'#d9e6df');strokes(5.4*(1-t*.5),.95,'#f4f4e9');strokes(1.25,.65,'#ffffff',-3.8);strokes(.85,.38,'#d4e3d5',4.8);
 // A second wave peels away from the exact damage boundary.
 c.save();const scale=1.01+t*.09;c.translate(origin.x,origin.y);c.scale(scale,scale);c.translate(-origin.x,-origin.y);strokes(1.7,.25*(1-t),'#e1ebdf');c.restore();
 // Detached, tapered brush flecks move away from the boundary, never consume battle RNG.
 c.fillStyle='#eef0df';c.strokeStyle='#e6ecdf';
 for(let k=0;k<48;k++){const ps=paths[k%paths.length];if(!ps?.length)continue;const p=ps[Math.floor(noise(k+g.x)*ps.length)],a=Math.atan2(p.y-origin.y,p.x-origin.x)+(.5-noise(k+3))*.7,d=(10+noise(k+17)*35)*t,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;
  c.globalAlpha=life*(.18+.45*noise(k+2));c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.ellipse(0,0,(2+noise(k+8)*7)*(1-t*.5),.6+noise(k+9)*1.8,0,0,Math.PI*2);c.fill();c.restore();
 }
 if(g.kind==='bagua'){
  // Eight trigram seals illuminate in the spaces between the eight spokes.
  c.strokeStyle='#f1f0db';c.lineWidth=2.6;c.globalAlpha=life*.78;
  for(let i=0;i<8;i++){const a=g.angle+(i+.5)*Math.PI/4;c.save();c.translate(g.x+Math.cos(a)*g.radius*.77,g.y+Math.sin(a)*g.radius*.77);c.rotate(a+Math.PI/2);for(let j=0;j<3;j++){const yy=(j-1)*6;c.beginPath();if(i&(1<<j)){c.moveTo(-10,yy);c.lineTo(-3,yy);c.moveTo(3,yy);c.lineTo(10,yy);}else{c.moveTo(-10,yy);c.lineTo(10,yy);}c.stroke();}c.restore();}
 }
 // The contact has a short white bloom while the outer calligraphy lingers.
 if(g.kind!=='ring'){const radius=26+35*t,gr=c.createRadialGradient(origin.x,origin.y,0,origin.x,origin.y,radius);gr.addColorStop(0,'#edf5e8');gr.addColorStop(.25,'#c9dcd590');gr.addColorStop(1,'#bdd6d000');c.globalAlpha=life*.5*(1-t);c.fillStyle=gr;c.beginPath();c.arc(origin.x,origin.y,radius,0,Math.PI*2);c.fill();}
 c.restore();
}
export function drawInkImpact(c:C,x:number,y:number,size:number,t:number){
 if(t>=1)return;const life=envelope(t);c.save();c.translate(x,y);c.rotate(Math.sin(x+y)*2);c.setLineDash([]);c.lineCap='round';
 const bloom=c.createRadialGradient(0,0,0,0,0,size*(.7+t*.5));bloom.addColorStop(0,'#f1f7e8b0');bloom.addColorStop(.25,'#d7e9e340');bloom.addColorStop(1,'#c3dacf00');c.fillStyle=bloom;c.globalAlpha=life*.75;c.fillRect(-size*1.2,-size*1.2,size*2.4,size*2.4);
 c.strokeStyle='#f2f3e8';c.fillStyle='#dde7d8';
 for(let i=0;i<14;i++){const a=i*Math.PI/7+Math.sin(i*4)*.2,r=size*(.22+.95*Math.pow(t,.6)),tail=r*(.22+.22*noise(i));c.globalAlpha=life*(.45+.4*noise(i+8));c.lineWidth=(4-i%3*.8)*(1-t*.55);c.beginPath();c.moveTo(Math.cos(a)*tail,Math.sin(a)*tail);c.quadraticCurveTo(Math.cos(a+.20)*r*.65,Math.sin(a+.20)*r*.65,Math.cos(a)*r,Math.sin(a)*r);c.stroke();c.globalAlpha=life*.55;c.beginPath();c.ellipse(Math.cos(a)*r*1.22,Math.sin(a)*r*1.22,1.5,3.5,a,0,Math.PI*2);c.fill();}
 c.restore();
}
/** Jagged trunk and forks share exact endpoints with the damage event. */
export function lightningPaths(x:number,y:number,x2:number,y2:number,phase=0){
 const dx=x2-x,dy=y2-y,len=Math.hypot(dx,dy)||1,n=Math.max(8,Math.min(64,Math.ceil(len/28))),nx=-dy/len,ny=dx/len,seed=x*.17+y*.13+x2*.07+phase*11,amp=Math.min(48,Math.max(11,len*.075));
 const trunk=Array.from({length:n+1},(_,i)=>{const q=i/n,off=i===0||i===n?0:(noise(seed+i*1.8)*2-1)*amp*Math.sin(Math.PI*q);return{x:x+dx*q+nx*off,y:y+dy*q+ny*off};});
 const forks:{x:number;y:number}[][]=[];
 for(let i=0;i<6;i++){const at=trunk[Math.floor(n*(.18+i*.115))],side=i%2?1:-1,reach=Math.min(155,len*.24)*( .5+noise(seed+i+44)),ex=at.x+dx/len*reach*.4+nx*reach*side,ey=at.y+dy/len*reach*.4+ny*reach*side;
  forks.push(Array.from({length:6},(_,j)=>{const q=j/5,off=j===0||j===5?0:(noise(seed+i*9+j)*2-1)*reach*.17;return{x:at.x+(ex-at.x)*q+nx*off,y:at.y+(ey-at.y)*q+ny*off};}));
 }
 return {trunk,forks};
}
export function drawLightningBolt(c:C,x:number,y:number,x2:number,y2:number,size:number,t:number,lightningSeed?:number){
 if(t>=1)return;const life=envelope(t),phase=Math.min(2,Math.floor(t*7)),seeded=lightningSeed===undefined?null:cheonroeLightningPaths(x,y,x2,y2,phase,lightningSeed),{trunk,forks}=seeded||lightningPaths(x,y,x2,y2,phase);
 c.save();c.setLineDash([]);c.lineCap='round';c.lineJoin='round';c.globalCompositeOperation='lighter';
 const stroke=(ps:{x:number;y:number}[],width:number,alpha:number,color:string)=>{c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=life*alpha;c.beginPath();ps.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();};
 if(seeded){
  for(const [width,alpha,col] of [[size*7,.10,'#548fe9'],[size*3,.30,'#91c3ff'],[size,.95,'#e2f3ff'],[Math.max(.8,size*.35),1,'#ffffff']] as [number,number,string][])stroke(trunk,width*1.3,alpha,col);
  // Batch thin/subdued branches by style; dense targets need no per-fork canvas or filter.
  const branches=(paths:{x:number;y:number}[][],width:number,alpha:number,color:string)=>{c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=life*alpha;c.beginPath();for(const ps of paths)ps.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();};
  branches(forks,size*.9,.10,'#72adff');branches(forks,Math.max(.5,size*.36),.48,'#d2ebff');
  branches(seeded.twigs,size*.6,.06,'#72adff');branches(seeded.twigs,Math.max(.4,size*.22),.32,'#d2ebff');
 }else{
 for(const [width,alpha,col] of [[size*7,.10,'#548fe9'],[size*3,.30,'#91c3ff'],[size,.95,'#e2f3ff'],[Math.max(.8,size*.35),1,'#ffffff']] as [number,number,string][]){stroke(trunk,width,alpha,col);for(const [i,ps] of forks.entries())stroke(ps,width*.42,alpha*(.45+i*.055),col);}
 }
 const r=34+size*8+t*55,glow=c.createRadialGradient(x2,y2,0,x2,y2,r);glow.addColorStop(0,'#e7f8ff');glow.addColorStop(.12,'#86bdffa0');glow.addColorStop(1,'#659cef00');c.globalAlpha=life*.65;c.fillStyle=glow;c.beginPath();c.arc(x2,y2,r,0,Math.PI*2);c.fill();
 // Branching discharge fans out from the contact like splintered white roots.
 for(let i=0;i<9;i++){const a=-Math.PI+i*Math.PI/8,d=(22+noise(i+x2)*35)*(1+t*.6);stroke([{x:x2,y:y2},{x:x2+Math.cos(a+.18)*d*.5,y:y2+Math.sin(a+.18)*d*.5},{x:x2+Math.cos(a)*d,y:y2+Math.sin(a)*d}],1.1, .55,'#cce8ff');}
 c.restore();
}
export function drawQiBurst(c:C,x:number,y:number,size:number,t:number){
 if(t>=1)return;c.save();c.translate(x,y);c.setLineDash([]);const life=envelope(t),r=size*(.2+.8*Math.pow(t,.45));
 c.strokeStyle='#e4edde';c.globalAlpha=life*.72;c.lineWidth=2.2*(1-t)+.6;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
 c.globalAlpha=life*.12;c.fillStyle='#e0eadc';c.beginPath();c.arc(0,0,r*.88,0,Math.PI*2);c.fill();
 for(let i=0;i<6;i++){const a=i*Math.PI/3+.2;c.globalAlpha=life*.5;c.lineWidth=1;c.beginPath();c.moveTo(Math.cos(a)*r*.9,Math.sin(a)*r*.9);c.lineTo(Math.cos(a)*r*1.13,Math.sin(a)*r*1.13);c.stroke();}c.restore();
}
export function drawFireBloom(c:C,x:number,y:number,size:number,t:number){
 if(t>=1)return;const life=envelope(t),r=size*(.24+.8*Math.pow(t,.45));c.save();c.translate(x,y);c.setLineDash([]);
 const glow=c.createRadialGradient(0,-r*.1,0,0,-r*.1,r*1.2);glow.addColorStop(0,'#fff0baba');glow.addColorStop(.25,'#ffca7280');glow.addColorStop(.6,'#cc57383c');glow.addColorStop(1,'#a7452900');c.globalAlpha=life;c.fillStyle=glow;c.fillRect(-r*1.3,-r*1.4,r*2.6,r*2.6);
 for(let i=0;i<12;i++){const a=i*Math.PI/6+.1,reach=r*(.7+.3*noise(i+x)),xx=Math.cos(a)*reach,yy=Math.sin(a)*reach-t*size*.18;
  c.globalAlpha=life*(.5+.35*noise(i+8));c.fillStyle=i%3===0?'#f5d096':i%2?'#dc935b':'#b8573d';c.beginPath();c.moveTo(Math.cos(a-.25)*r*.3,Math.sin(a-.25)*r*.3);c.quadraticCurveTo(xx*.9,yy*.65,xx,yy);c.quadraticCurveTo(xx*.65,yy*.85,Math.cos(a+.25)*r*.25,Math.sin(a+.25)*r*.25);c.fill();
  c.fillStyle='#f3cb87';c.globalAlpha=life*.75;c.beginPath();c.ellipse(xx*1.15,yy*1.15,1.7,3.5,a,0,Math.PI*2);c.fill();
 }
 c.restore();
}
// Canvas retains the projected centreline when a path is built. Stroke it in
// isotropic pixels so a foreshortened view keeps the same native dash grammar.
function uniformGuideScale(c:C){
 if(typeof c.getTransform!=='function')return;
 const t=c.getTransform(),x=Math.hypot(t.a,t.b),y=Math.hypot(t.c,t.d);
 if(x>0&&y>0&&Math.abs(x-y)>.00001){const k=Math.sqrt(x*y);c.scale(k/x,k/y);}
}
/** Pixel-sized dashes retain contrast at every camera zoom. */
export function guideStroke(c:C,path:{x:number;y:number}[],zoom:number,color='#d9e1d2',alpha=.64,width=1.35){
 if(path.length<2)return;zoom=Math.max(.12,zoom);c.save();c.lineCap='round';c.lineJoin='round';c.setLineDash([4/zoom,7/zoom]);c.beginPath();path.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));uniformGuideScale(c);c.strokeStyle='#10242a';c.lineWidth=(width+1.95)/zoom;c.globalAlpha=.45;c.stroke();c.strokeStyle=color;c.lineWidth=width/zoom;c.globalAlpha=alpha;c.stroke();c.restore();
}

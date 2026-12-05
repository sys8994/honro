import type {Engine} from './engine';
type C=CanvasRenderingContext2D;
export function drawSwordCut(c:C,x:number,y:number,size:number,t:number,facing=1,variant=0,color='#dce3de',geometry?:string){
 if(geometry){const g=JSON.parse(geometry);c.save();c.translate(x,y);c.rotate(g.angle);c.strokeStyle=color;c.lineWidth=3*(1-t)+.6;c.beginPath();c.arc(0,0,size,-g.span/2,g.span/2);c.stroke();c.globalAlpha*=.22*(1-t);c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.arc(0,0,size,-g.span/2,g.span/2);c.closePath();c.fill();c.restore();return;}
 c.save();c.translate(x,y);c.scale(facing,1);c.strokeStyle=color;c.lineCap='round';
 if(variant===2){c.lineWidth=2.5*(1-t)+.5;c.beginPath();c.moveTo(8,14);c.lineTo(size*Math.min(1,t*7),-14);c.stroke();c.globalAlpha*=.35;c.strokeStyle='#a96358';c.beginPath();c.moveTo(10,18);c.lineTo(size*.92,-9);c.stroke();}
 else {const direction=variant===1?-1:1,progress=Math.min(1,t*4);c.lineWidth=2.8*(1-t)+.6;c.beginPath();c.ellipse(5,0,size*.86,size*.43,direction*.12,-1.2,-1.2+2.4*progress);c.stroke();for(let i=0;i<3;i++){c.globalAlpha=.20*(1-t);c.lineWidth=.7;c.beginPath();c.ellipse(5,0,size*(.76+i*.025),size*.37,direction*.12,-1.08,-1.08+2.25*progress);c.stroke();}}
 c.restore();
}
export function drawCirculation(c:C,x:number,y:number,size:number,t:number){c.save();c.strokeStyle='#d8e2da';c.lineWidth=1.5;c.globalAlpha*=Math.sin(Math.PI*t);const a=t*Math.PI*2;c.beginPath();c.ellipse(x,y,size*.6,size,0,a-1.5,a+.4);c.stroke();c.restore();}
export function drawCombatPassives(c:C,e:Engine,time:number){
 for(const u of e.b.units){if(u.dead||u.eaterCapturedBy)continue;
  if(u.bladeScreen&&u.bladeScreen.round>=e.b.round){const a=u.bladeScreen.facing<0?Math.PI:0;c.save();c.strokeStyle='#c4d3cb';c.lineWidth=1.4;c.globalAlpha=.38;for(let i=0;i<3;i++){c.beginPath();c.ellipse(u.x,u.y-u.h*.5,171+i*3,168-i*8,0,a-Math.PI*.5+i*.025,a+Math.PI*.5-i*.025);c.stroke();}c.restore();}
  if(u.salheun){const entries=Object.entries(u.salheun).flatMap(([owner,h])=>h.entries.map(v=>({...v,age:(e.unit(owner)?.arrowTurn||v.turn)-v.turn}))).sort((a,b)=>a.age-b.age).slice(0,3);c.save();for(let i=0;i<entries.length;i++){const x=u.x+(i-1)*7,y=u.y-u.h*(.44+i*.10),wiggle=(u.salheunFlash||0)>0?Math.sin(time*75)*2:0;c.globalAlpha=Math.max(.3,.8-entries[i].age*.13);c.strokeStyle='#c0b491';c.lineWidth=1.2;c.beginPath();c.moveTo(x-15,y-8+wiggle);c.lineTo(x+2,y+wiggle);c.moveTo(x-13,y-7+wiggle);c.lineTo(x-15,y-12+wiggle);c.stroke();}c.restore();}
 }
}

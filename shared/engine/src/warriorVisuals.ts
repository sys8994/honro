type C=CanvasRenderingContext2D;
export function drawSwordCut(c:C,x:number,y:number,size:number,t:number,facing=1,variant=0,color='#dce3de',geometry?:string){
 if(geometry){const g=JSON.parse(geometry);c.save();c.translate(x,y);c.rotate(g.angle);c.strokeStyle=color;c.lineWidth=3*(1-t)+.6;c.beginPath();c.arc(0,0,size,-g.span/2,g.span/2);c.stroke();c.globalAlpha*=.22*(1-t);c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.arc(0,0,size,-g.span/2,g.span/2);c.closePath();c.fill();c.restore();return;}
 c.save();c.translate(x,y);c.scale(facing,1);c.strokeStyle=color;c.lineCap='round';
 if(variant===2){c.lineWidth=2.5*(1-t)+.5;c.beginPath();c.moveTo(8,14);c.lineTo(size*Math.min(1,t*7),-14);c.stroke();c.globalAlpha*=.35;c.strokeStyle='#a96358';c.beginPath();c.moveTo(10,18);c.lineTo(size*.92,-9);c.stroke();}
 else {const direction=variant===1?-1:1,progress=Math.min(1,t*4);c.lineWidth=2.8*(1-t)+.6;c.beginPath();c.ellipse(5,0,size*.86,size*.43,direction*.12,-1.2,-1.2+2.4*progress);c.stroke();for(let i=0;i<3;i++){c.globalAlpha=.20*(1-t);c.lineWidth=.7;c.beginPath();c.ellipse(5,0,size*(.76+i*.025),size*.37,direction*.12,-1.08,-1.08+2.25*progress);c.stroke();}}
 c.restore();
}
export function drawCirculation(c:C,x:number,y:number,size:number,t:number){c.save();c.strokeStyle='#d8e2da';c.lineWidth=1.5;c.globalAlpha*=Math.sin(Math.PI*t);const a=t*Math.PI*2;c.beginPath();c.ellipse(x,y,size*.6,size,0,a-1.5,a+.4);c.stroke();c.restore();}

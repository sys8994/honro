// Presentation-only peripheral veil. Draw before canvas labels; the central
// aiming region stays clear, and the overlay never participates in picking.
export function drawSpiritSight(ctx,w,h,time){
  if(w<=0||h<=0)return;
  ctx.save();
  const cx=w*.5,cy=h*.48,r=Math.hypot(w,h)*.51;
  const veil=ctx.createRadialGradient(cx,cy,Math.min(w,h)*.22,cx,cy,r);
  veil.addColorStop(0,'rgba(30,8,24,0)');
  veil.addColorStop(.52,'rgba(45,9,32,0.035)');
  veil.addColorStop(1,'rgba(20,4,18,0.44)');
  ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
  const n=7;
  for(const side of [-1,1]){
    const edge=side<0?0:w;
    for(let i=0;i<n;i++){
      const t=time*.29+i*1.8;
      const y=h*(i+.45)/n;
      const bend=Math.min(w,h)*(.035+.026*(1+Math.sin(t)));
      ctx.beginPath();
      ctx.moveTo(edge,y-h*.16);
      ctx.bezierCurveTo(edge-side*bend,y-h*.07,edge-side*bend*.25,y+h*.03,edge,y+h*.24);
      ctx.strokeStyle=i%3===0?'rgba(188,91,100,0.12)':'rgba(38,10,42,0.19)';
      ctx.lineWidth=Math.max(1,Math.min(w,h)*(.002+i%3*.001));
      ctx.stroke();
    }
  }
  ctx.restore();
}

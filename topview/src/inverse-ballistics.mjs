// Exact response to constant acceleration and linear drag in XYZ metres.
export function flightTerms(time,drag){
  if(!drag)return {f:time,g:time*time*.5};
  const x=drag*time,f=-Math.expm1(-x)/drag;
  const g=Math.abs(x)<.01
    ? time*time*(.5+x*(-1/6+x*(1/24+x*(-1/120+x/720))))
    : (time-f)/drag;
  return {f,g};
}

export function integrateWorld(a,v,acceleration,drag,dt){
  const dec=Math.exp(-drag*dt);
  const {f:age,g:gain}=flightTerms(dt,drag);
  const vGain=age;
  return {x:a.x+v.x*age+acceleration.x*gain,y:a.y+v.y*age+acceleration.y*gain,
    z:a.z+v.z*age+acceleration.z*gain,vx:v.x*dec+acceleration.x*vGain,
    vy:v.y*dec+acceleration.y*vGain,vz:v.z*dec+acceleration.z*vGain};
}


// With fixed elevation, multiplying V by F cancels its common denominator.
// Solve the squared direction constraint in G, then check the unsquared
// constraint and invert the monotone G(t). Squaring alone picks the wrong arc.
export function inverseBallistics(d,a,drag,altitude,minSpeed,maxSpeed,maxTime){
  const solutions=[];
  let evaluations=0;
  if(![d.x,d.y,d.z,a.x,a.y,a.z,drag,altitude,minSpeed,maxSpeed,maxTime].every(Number.isFinite)
      ||drag<0||minSpeed<=0||maxSpeed<minSpeed||maxTime<=0||Math.abs(Math.cos(altitude))<1e-5)
    return {solutions,evaluations};
  const tangent=Math.tan(altitude),squared=tangent*tangent;
  const initial=Math.hypot(d.x,d.y);
  if(initial<1e-5)return {solutions,evaluations};
  const qa=a.z*a.z-squared*(a.x*a.x+a.y*a.y);
  const qb=-2*(d.z*a.z-squared*(d.x*a.x+d.y*a.y));
  const qc=d.z*d.z-squared*initial*initial;
  const limit=flightTerms(maxTime,drag).g;
  if(drag)evaluations++;
  if(!(limit>0)||!Number.isFinite(limit))return {solutions,evaluations};
  // Scale by the time window before classifying near-degenerate coefficients.
  const A=qa*limit*limit,B=qb*limit,C=qc,epsilon=1e-12*Math.max(1,Math.abs(A),Math.abs(B),Math.abs(C));
  let roots=[];
  if(Math.abs(A)<=epsilon){
    if(Math.abs(B)>epsilon)roots=[-C/B];
    else if(Math.abs(C)<=epsilon&&Math.hypot(a.x,a.y,a.z)<1e-9){
      const f=Math.hypot(initial,d.z)/((minSpeed+maxSpeed)*.5);
      const time=drag?(-Math.log1p(-drag*f)/drag):f;
      if(time<=maxTime)roots=[flightTerms(time,drag).g/limit];
    }
  }else{
    const disc=B*B-4*A*C;
    if(disc>=-epsilon*epsilon){
      const q=-.5*(B+(B<0?-1:1)*Math.sqrt(Math.max(0,disc)));
      roots=q?[q/A,C/q]:[-B/(2*A)];
    }
  }
  for(const root of roots){
    if(!(root>0&&root<=1+1e-10))continue;
    const g=root*limit,x=d.x-a.x*g,y=d.y-a.y*g,z=d.z-a.z*g,r=Math.hypot(x,y);
    if(r<1e-6||Math.abs(z-r*tangent)>1e-6*Math.max(1,r,Math.abs(z)))continue;
    let time=Math.min(Math.sqrt(2*g),maxTime),f=time;
    if(drag){
      let low=0,high=maxTime,error;
      for(let i=0;i<11;i++){
        const terms=flightTerms(time,drag);
        evaluations++;
        f=terms.f;
        error=terms.g-g;
        if(Math.abs(error)<=1e-9*Math.max(1,g))break;
        if(error>0)high=time;else low=time;
        const next=time-error/f;
        if(i<10)time=next>low&&next<high?next:(low+high)*.5;
      }
      if(Math.abs(error)>1e-6*Math.max(1,g))continue;
    }
    const speed=Math.hypot(r,z)/f;
    if(time<1e-5||!Number.isFinite(speed)||speed<minSpeed-1e-7||speed>maxSpeed+1e-7)continue;
    if(!solutions.some(v=>Math.abs(v.time-time)<1e-6))solutions.push({heading:Math.atan2(y,x),speed,time});
  }
  return {solutions:solutions.sort((a,b)=>a.time-b.time),evaluations};
}

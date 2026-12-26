// A cave's ceiling, measured from the ground under it. It is never level and
// never runs along the floor: tight at the necks, heavy ribs of rock across the
// halls, here and there a dome. Shells climb about eleven metres at their very
// highest, so what hangs four to nine metres up is part of every shot.
//   roof:{neck,hall,rise,curtain,ribs,thick,domes:[[x,y,r,height]],press:[{line|[x,y,r]…,clear,half}],skylights,open,columns,teeth,pillars}
import {clamp,lerp,smooth,fbm,ridged,curve,nearest} from './form.mjs';

const step=1.5;
/** How high people stand around a place: leans to the upper levels where floors lie over each other. */
export function floorLevel(cave,land,plan,box){
  const [x0,y0,x1,y1]=box,w=Math.ceil((x1-x0)/step)+1,h=Math.ceil((y1-y0)/step)+1,n=w*h,sum=new Float64Array(n),mass=new Float64Array(n),top=new Float64Array(n).fill(-99);
  const put=(x,y,z,weight=1)=>{const i=Math.round((x-x0)/step),j=Math.round((y-y0)/step);if(i<0||j<0||i>=w||j>=h)return;const k=j*w+i,m=weight*Math.exp(clamp((z-cave.floor)*.16,-2,3));sum[k]+=z*m;mass[k]+=m;top[k]=Math.max(top[k],z);};
  // The ways by their own line (between close walls the grid would read the walls), the rest by what lies there.
  for(const t of land.trails)for(const [x,y,z,half] of t.line)if(cave.edge(x,y)<1.5)for(const o of [-.7,0,.7])for(const q of [-.7,0,.7])if(Math.hypot(o,q)*half<=half*.99)put(x+o*half,y+q*half,z,.4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+i*step,y=y0+j*step,z=land.at(x,y);if(cave.edge(x,y)>1.5||z<cave.floor-8)continue; // the roof does not follow a gulf down
    if(land.sample(land.way,x,y)<.2&&land.slopeAt(x,y)<38)put(x,y,z);else if(cave.plan(x,y)<-2&&land.slopeAt(x,y)<42&&land.sample(land.deep,x,y)>1)put(x,y,z,.04);}
  for(const b of plan.bridges){const L=Math.hypot(b.end[0]-b.start[0],b.end[1]-b.start[1]);for(let m=0;m<=L;m+=step*.7){const t=m/L;put(lerp(b.start[0],b.end[0],t),lerp(b.start[1],b.end[1],t),lerp(b.z[0],b.z[1],t));}}
  for(const g of plan.galleries)for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+i*step,y=y0+j*step;if(g.edge?.(x,y)<0)put(x,y,g.z);}
  const blur=(src,r)=>{let a=Float64Array.from(src);for(let pass=0;pass<3;pass++)for(const [d,len,other] of [[1,w,h],[w,h,w]]){const b=new Float64Array(n);
    for(let o=0;o<other;o++){const s=d===1?o*w:o;let acc=0;for(let q=-r;q<=r;q++)acc+=q>=0&&q<len?a[s+q*d]:0;for(let q=0;q<len;q++){b[s+q*d]=acc/(2*r+1);const out=q-r,into=q+r+1;if(out>=0)acc-=a[s+out*d];if(into<len)acc+=a[s+into*d];}}a=b;}return a;};
  const near=[blur(sum,2),blur(mass,2)],wide=[blur(sum,8),blur(mass,8)],level=new Float64Array(n),high=new Float64Array(n);
  for(let k=0;k<n;k++){const m=near[1][k]+wide[1][k]*.22+1e-7;level[k]=(near[0][k]+wide[0][k]*.22+cave.floor*1e-7)/m;}
  // The highest standing place within a step or two.
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){let m=-99;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const u=i+a,v=j+b;if(u>=0&&v>=0&&u<w&&v<h&&a*a+b*b<=5)m=Math.max(m,top[v*w+u]);}high[j*w+i]=m;}
  const at=(f,x,y)=>{const u=clamp((x-x0)/step,0,w-1.001),v=clamp((y-y0)/step,0,h-1.001),i=u|0,j=v|0,p=u-i,q=v-j,k=j*w+i;return lerp(lerp(f[k],f[k+1],p),lerp(f[k+w],f[k+w+1],p),q);};
  return {level:(x,y)=>at(level,x,y),high:(x,y)=>at(high,x,y)};
}
/** (x,y) -> height of the rock overhead, before skylights and teeth. */
export function vaultOf(cave,land,plan,box,s0){
  const tall=plan.tall??[],near=(x,y)=>{let m=-Infinity;for(const [a,b,r,top] of tall){const d=Math.hypot(a-x,b-y)-r;if(d<5)m=Math.max(m,top-Math.max(0,d-.4)*2.2);}return m;};
  const o=cave.roof,ground=floorLevel(cave,land,plan,box);
  const presses=(o.press??[]).map(p=>{const line=p.line?curve(p.line.map(([x,y,r=p.half??2.4])=>[x,y,r]),1):null;return {clear:p.clear??4,d:line?(x,y)=>{const q=nearest(line,x,y);return q.d/q.row[2];}:(x,y)=>Math.hypot(x-p.at[0],y-p.at[1])/p.r};});
  const under=(x,y)=>{
    const e=-cave.edge(x,y),inner=-cave.plan(x,y),base=ground.level(x,y),stand=ground.high(x,y);
    const hall=smooth(inner,2,12),big=fbm(x*.040+3,y*.040,3,s0+11),apron=smooth(-inner,-2.5,1.5); // the shelf the lens hangs over
    let c=lerp(o.neck,o.hall,hall)*(.72+.62*big),open=0;
    for(const [dx,dy,r,height] of o.domes??[]){const t=1-smooth(Math.hypot(x-dx,y-dy)*(1+.3*(fbm(x*.09,y*.09,2,s0+31)-.5)*2),r*.35,r);c=lerp(c,height,t);open=Math.max(open,t);}
    // Ribs of rock let down across the hall, and folds between them.
    const u=x+(fbm(x*.05,y*.05,2,s0+33)-.5)*16,v=y+(fbm(x*.05+7,y*.05,2,s0+35)-.5)*16,rib=smooth(ridged(u*.034,v*.030,2,s0+13),.66,.95)*hall*(1-open*.85)*(1-apron);
    c-=rib*Math.max(0,c-o.neck-.5)*o.curtain;
    for(const p of presses){const d=p.d(x,y);if(d<1.6)c=lerp(p.clear,c,smooth(d,.55,1.6));}
    c=lerp(c,Math.max(c,o.apron),apron);
    const grow=smooth(e,.4,5);
    c+=grow*(-(ridged(x*.105,y*.12,3,s0+15)**3)*o.ribs*1.1-(ridged(x*.25,y*.22,2,s0+17)**2)*o.ribs*.5+(fbm(x*.31,y*.31,2,s0+19)-.5)*1.3+o.ribs*.55);
    // It bends down to meet the wall.
    const t=clamp(e/o.arc);c*=lerp(.62,1,Math.sqrt(1-(1-t)**2));if(e<0)c=o.neck*.62+Math.max(-6,e*1.5);
    let z=base+c;
    const k=(z+x*.06-y*.04+fbm(x*.05,y*.05,2,s0+23)*4)/1.9,ledge=(Math.floor(k)+smooth(k-Math.floor(k),.3,.7)-k)*1.9;z+=grow*ledge*.7;
    // Where a wall or a spur stands higher than that, it simply runs into the ceiling.
    const g=land.at(x,y);
    return Math.max(near(x,y),e<0?z:Math.max(z,stand+3.3+.8*big,g+(inner>1?2.2:.8)*(1-smooth(g-base,3,5.5))-90*smooth(g-base,3,5.5)));
  };
  return {under,ground};
}

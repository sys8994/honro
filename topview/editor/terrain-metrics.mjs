// Quantitative floor gates (G1–G8) for composed maps. They are lower bounds that catch
// flat / straight / sparse terrain; passing them is NOT art acceptance (the user judges art).
const deg=r=>r*180/Math.PI;
const pct=(arr,q)=>{const s=[...arr].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.max(0,Math.round(q*(s.length-1))))];};
const median=a=>pct(a,.5);

export const GATE_DEFAULTS={mountain:{relief:12,window:3,flat:.45,blob:.12,faces:3,facesInPlay:1,waterSin:1.15,routeSin:1.10,axis:2,routes:3,routeSpread:4,clark:.8},
  village:{relief:6,window:2,flat:.55,blob:.16,faces:2,facesInPlay:1,waterSin:1.15,routeSin:1.08,axis:2,routes:3,routeSpread:3,clark:.85}};

export function terrainMetrics(map,{routes=[],water=[],profile='mountain',flatMask}={}){
  const {width,height,cellMeters:m,origin:[ox,oy]}=map.grid,W=width+1,h=map.terrain.heights;
  const [l,t,r,b]=map.playBounds;
  const inPlay=(x,y)=>x>=l&&x<=r&&y>=t&&y<=b;
  const zs=[],slopes=[],cells=[];
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=ox+(i+.5)*m,y=oy+(j+.5)*m;if(!inPlay(x,y))continue;
    const k=j*W+i,a=h[k],bb=h[k+1],c=h[k+W],d=h[k+W+1];
    const gx=((bb-a)+(d-c))/(2*m),gy=((c-a)+(d-bb))/(2*m);
    const slope=deg(Math.atan(Math.hypot(gx,gy)));
    zs.push((a+bb+c+d)/4);slopes.push(slope);cells.push({i,j,x,y,slope,gx,gy,z:(a+bb+c+d)/4});
  }
  const relief=pct(zs,.95)-pct(zs,.05);
  // 10 m windows on a lightly low-passed field (removes <2 m short-wave bumps).
  const win=Math.round(10/m),stepW=Math.max(1,Math.round(5/m)),lp=(i,j)=>{let s=0,n=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const a=i+di,c=j+dj;if(a<0||c<0||a>width||c>height)continue;s+=h[c*W+a];n++;}return s/n;};
  const windows=[];
  for(let j=0;j+win<=height;j+=stepW)for(let i=0;i+win<=width;i+=stepW){
    const cx=ox+(i+win/2)*m,cy=oy+(j+win/2)*m;if(!inPlay(cx,cy))continue;
    let lo=Infinity,hi=-Infinity;
    for(let dj=0;dj<=win;dj+=1)for(let di=0;di<=win;di+=1){const z=lp(i+di,j+dj);lo=Math.min(lo,z);hi=Math.max(hi,z);}
    windows.push(hi-lo);
  }
  const masked=flatMask?cells.filter(c=>!flatMask(c.x,c.y)):cells;
  const flat=masked.filter(c=>c.slope<10).length/Math.max(1,masked.length);
  // Largest connected <5° blob share.
  const flatSet=new Set(cells.filter(c=>c.slope<5).map(c=>c.j*width+c.i)),seen=new Set();let blob=0;
  for(const start of flatSet){if(seen.has(start))continue;let n=0;const q=[start];seen.add(start);
    while(q.length){const k=q.pop();n++;const i=k%width,j=Math.floor(k/width);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const nk=(j+dj)*width+i+di;if(i+di<0||i+di>=width||!flatSet.has(nk)||seen.has(nk))continue;seen.add(nk);q.push(nk);}}
    blob=Math.max(blob,n);}
  // Faces: connected steep (≥50°) cells whose vertical span is ≥4 m, plus terrain bodies.
  const steep=new Map();
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const k=j*W+i,a=h[k],bb=h[k+1],c=h[k+W],d=h[k+W+1];
    const s=deg(Math.atan(Math.hypot(((bb-a)+(d-c))/(2*m),((c-a)+(d-bb))/(2*m))));
    if(s>=50)steep.set(j*width+i,{lo:Math.min(a,bb,c,d),hi:Math.max(a,bb,c,d),x:ox+(i+.5)*m,y:oy+(j+.5)*m});
  }
  const faceSeen=new Set(),faces=[];
  for(const [start] of steep){if(faceSeen.has(start))continue;let lo=Infinity,hi=-Infinity,play=false;const q=[start];faceSeen.add(start);
    while(q.length){const k=q.pop(),f=steep.get(k);lo=Math.min(lo,f.lo);hi=Math.max(hi,f.hi);play||=inPlay(f.x,f.y);
      const i=k%width,j=Math.floor(k/width);
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const nk=(j+dj)*width+i+di;if(i+di<0||i+di>=width||!steep.has(nk)||faceSeen.has(nk))continue;faceSeen.add(nk);q.push(nk);}}
    if(hi-lo>=4)faces.push({span:Math.round((hi-lo)*10)/10,play});}
  const bodies=(map.terrainBodies??[]).length;
  // Axis alignment of strong gradients vs an isotropic baseline (±5° of an axis = 2/9 ≈ 0.111).
  const strong=cells.filter(c=>c.slope>=25);
  const near=strong.filter(c=>{const a=Math.abs(deg(Math.atan2(c.gy,c.gx)))%90;return a<5||a>85;}).length;
  const axis=strong.length?near/strong.length/(10/90):0;
  // Routes and water.
  const routeZ=routes.map(r=>r.points.reduce((s,p)=>s+p.z,0)/r.points.length);
  const veg=(map.entities??[]).filter(e=>e.generatedBy&&inPlay(e.x,e.y));
  let clark=null;
  if(veg.length>4){
    let sum=0;for(const a of veg){let best=Infinity;for(const c of veg)if(c!==a)best=Math.min(best,(a.x-c.x)**2+(a.y-c.y)**2);sum+=Math.sqrt(best);}
    const area=(r-l)*(b-t),expected=.5/Math.sqrt(veg.length/area);clark=Math.round(sum/veg.length/expected*100)/100;
  }
  const species={};for(const v of veg)species[v.asset]=(species[v.asset]??0)+1;
  const main=veg.length?Math.max(...Object.values(species))/veg.length:0;
  const g=GATE_DEFAULTS[profile];
  const values={
    G1:{relief:Math.round(relief*10)/10,pass:relief>=g.relief},
    G2:{windowMedian:Math.round(median(windows)*10)/10,pass:median(windows)>=g.window},
    G3:{flatShare:Math.round(flat*100)/100,largestFlatBlob:Math.round(blob/Math.max(1,cells.length)*100)/100,pass:flat<=g.flat&&blob/Math.max(1,cells.length)<=g.blob},
    G4:{faces:faces.length,facesInPlay:faces.filter(f=>f.play).length,bodies,pass:faces.length+bodies>=g.faces&&faces.filter(f=>f.play).length>=g.facesInPlay},
    G5:{water:water.map(w=>w.sinuosity),routes:routes.map(r=>r.sinuosity),pass:water.every(w=>w.sinuosity>=g.waterSin)&&routes.filter(r=>r.gate!==false).every(r=>(r.sinuosity??0)>=g.routeSin)},
    G6:{axisRatio:Math.round(axis*100)/100,pass:axis<=g.axis},
    G7:{routes:routes.length,spread:routeZ.length?Math.round((Math.max(...routeZ)-Math.min(...routeZ))*10)/10:0,pass:routes.length>=g.routes&&(Math.max(...routeZ)-Math.min(...routeZ))>=g.routeSpread},
    G8:{clarkEvans:clark,mainSpeciesShare:Math.round(main*100)/100,pass:clark!==null&&clark<=g.clark&&main>=.3}
  };
  return {profile,slopeUnder10:Math.round(slopes.filter(s=>s<10).length/slopes.length*100)/100,
    gates:values,pass:Object.values(values).every(v=>v.pass)};
}

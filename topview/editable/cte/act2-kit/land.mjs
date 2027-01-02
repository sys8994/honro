// Plan -> one height field. Large masses first, then walls, weather, water,
// and last the ground people walk on.
import {clamp,lerp,smooth,round,noise,fbm,ridged,smin,curve,nearest,plate,footprint} from './form.mjs';

export function sculpt(plan){
  const {grid:{cell,width:w,height:h,origin:[ox,oy]},seed}=plan,nx=w+1,ny=h+1,n=nx*ny;
  const X=i=>ox+i*cell,Y=j=>oy+j*cell,notes=[];
  const fill=f=>{const a=new Float64Array(n);for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++)a[k]=f(X(i),Y(j),k);return a;};
  const each=(box,pad,f)=>{ // vertices near a box of points
    const i0=Math.max(0,Math.floor((box[0]-pad-ox)/cell)),i1=Math.min(w,Math.ceil((box[2]+pad-ox)/cell)),j0=Math.max(0,Math.floor((box[1]-pad-oy)/cell)),j1=Math.min(h,Math.ceil((box[3]+pad-oy)/cell));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)f(X(i),Y(j),j*nx+i);};
  const boxOf=rows=>[Math.min(...rows.map(p=>p[0])),Math.min(...rows.map(p=>p[1])),Math.max(...rows.map(p=>p[0])),Math.max(...rows.map(p=>p[1]))];

  const trails=plan.trails.map(t=>({...t,line:curve(t.points.map(([x,y,z,half=t.half])=>[x,y,z,half]),.75)}));
  const shelves=plan.shelves.map(s=>({...s,edge:s.shape?footprint(s.shape,s.soft??3):null}));
  const shelfEdge=(s,x,y)=>(s.edge?s.edge(x,y):s.half?Math.max(Math.abs(x-s.at[0])-s.half[0],Math.abs(y-s.at[1])-s.half[1]):Math.hypot(x-s.at[0],y-s.at[1])-s.r);
  for(const t of trails){
    const {line}=t,pinned=line.map((p,i)=>i===0||i===line.length-1),limit=Math.tan(27/57.3);
    for(const s of shelves)line.forEach((p,i)=>{if(Math.abs(s.at[2]-p[2])<4&&shelfEdge(s,p[0],p[1])<.4){p[2]=s.at[2];pinned[i]=true;}});
    for(const b of plan.bridges)for(const [e,ez] of [[b.start,b.z[0]],[b.end,b.z[1]]])line.forEach((p,i)=>{if(Math.hypot(p[0]-e[0],p[1]-e[1])<2.6){p[2]=ez;pinned[i]=true;}});
    for(const {at:[px,py],r} of plan.pads){const q=nearest(line,px,py);if(q.d>t.half+.4)continue;const by=shelves.find(s=>shelfEdge(s,px,py)<r+2.4&&Math.abs(s.at[2]-q.row[2])<3),level=by?.at[2]??q.row[2];
      line.forEach((p,i)=>{if(!pinned[i]&&Math.hypot(p[0]-px,p[1]-py)<r+.7){p[2]=level;pinned[i]=true;}});}
    const runs=line.map((p,i)=>i?Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0);
    for(let pass=0;pass<600;pass++){
      const soft=new Set();
      for(let i=1;i<line.length;i++)if(Math.abs(line[i][2]-line[i-1][2])>limit*runs[i])for(let q=-5;q<5;q++)soft.add(i+q);
      if(!soft.size)break;
      for(const i of soft)if(i>0&&i<line.length-1&&!pinned[i])line[i][2]=(line[i-1][2]*runs[i+1]+line[i+1][2]*runs[i])/(runs[i]+runs[i+1]);
    }
  }
  const shelfBox=s=>s.half?[s.at[0]-s.half[0],s.at[1]-s.half[1],s.at[0]+s.half[0],s.at[1]+s.half[1]]:s.r?[s.at[0]-s.r,s.at[1]-s.r,s.at[0]+s.r,s.at[1]+s.r]:[ox,oy,X(w),Y(h)];

  // Distance to the nearest walked ground; 0 at its edge, negative on it.
  const way=new Float64Array(n).fill(60);
  for(const t of trails)each(boxOf(t.line),30,(x,y,k)=>{const q=nearest(t.line,x,y);way[k]=Math.min(way[k],q.d-q.row[3]);});
  for(const s of shelves)each(shelfBox(s),30,(x,y,k)=>{way[k]=Math.min(way[k],shelfEdge(s,x,y));});

  const anchors=[...plan.masses,...trails.flatMap(t=>t.points.filter(p=>!t.free).map(p=>p.slice(0,3))),...shelves.filter(s=>!s.free).map(s=>s.at)];
  const seen=new Set(),body=plate(anchors.filter(([x,y])=>{const k=Math.round(x*2)+','+Math.round(y*2);return !seen.has(k)&&seen.add(k);}));
  const z=fill(body),body0=Float64Array.from(z),land={wall:null,cave:null};
  const context={clamp,lerp,smooth,noise,fbm,ridged,curve,nearest};

  // Caves: a floor plan, walls that close round it, and to the south the shelf
  // the lens hangs over.
  if(plan.caves.length){
    // Wherever people walk there is room, unless the way is a tunnel or `outside`.
    const walked=new Float64Array(n).fill(60);
    for(const t of trails)if(!t.lid&&!t.outside)each(boxOf(t.line),16,(x,y,k)=>{const q=nearest(t.line,x,y);walked[k]=Math.min(walked[k],q.d-q.row[3]);});
    for(const s of shelves)if(!s.outside)each(shelfBox(s),16,(x,y,k)=>{walked[k]=Math.min(walked[k],shelfEdge(s,x,y));});
    const inside=new Float64Array(n).fill(99),room=new Float64Array(n).fill(99),floor=Float64Array.from(z);
    for(const c of plan.caves){
      const plain=footprint(c.shape,c.soft),d=fill((x,y,k)=>smin(plain(x,y)+(fbm(x*.055,y*.055,3,seed+31)-.5)*c.rough*2+(ridged(x*.13,y*.13,2,seed+37)-.5)*c.rough*.7-smooth(ridged(x*.041+9,y*.041,2,seed+39),.62,.95)*c.niches,walked[k]-c.margin,4));
      const back=Math.max(0,Math.round(c.lens/cell)),swept=Float64Array.from(d);
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let m=99;for(let s=0;s<=back&&j-s>=0;s++)m=Math.min(m,d[(j-s)*nx+i]);swept[j*nx+i]=m;}
      for(let k=0;k<n;k++){inside[k]=Math.min(inside[k],d[k]);room[k]=Math.min(room[k],swept[k]);}
      c.edge=(x,y)=>at(swept,x,y);c.plan=(x,y)=>at(d,x,y);
    }
    const c=plan.caves[0];
    for(let k=0;k<n;k++){
      const x=X(k%nx),y=Y((k/nx)|0),d=inside[k],r=room[k];
      if(d<=-1.5)continue;
      const open=smooth(way[k],.3,3.2); // a way through the wall keeps its mouth
      // Toe, face, shoulder. Beds step the face back unevenly.
      const bed=.30+.45*fbm(x*.045,y*.045,2,seed+40),face=t=>c.wall*(.10*smooth(t,-.12,.22)+bed*.9*smooth(t,.08,.40)+(.9-bed*.9)*smooth(t,.46+.2*bed,1.12));
      const run=c.run*(.7+.8*fbm(x*.07,y*.07,2,seed+41));
      const ledge=c.ledge*(smooth(d,-.6,1.7)*(.55+.45*fbm(x*.12,y*.12,2,seed+43)*2))+Math.max(0,d-1.5)*.20;
      const full=face(r/run),low=Math.max(ledge,full);
      z[k]=floor[k]+(r<run*1.4?low:full)*open;
    }
    land.cave=inside;land.room=room;
  }
  for(const f of plan.forms){
    if(f.kind==='form')for(let k=0;k<n;k++)z[k]=f.shape(X(k%nx),Y((k/nx)|0),z[k],{...context,way:way[k]});
    if(f.kind==='bluff'){
      const line=curve(f.line,.8);
      each(boxOf(line),f.reach+f.wander+3,(x,y,k)=>{
        const q=nearest(line,x,y);if(q.d>f.reach+f.wander+2)return;
        const [dx,dy]=q.dir,l=Math.hypot(dx,dy)||1;
        let s=((x-q.row[0])*dy-(y-q.row[1])*dx)/l; // positive to the left of travel (y runs down)
        const end=Math.min(q.m,q.total-q.m),over=q.d-Math.abs(s),lift=q.row[2]??f.lift;
        const fade=smooth(end,-.5,f.taper)*(1-smooth(over,.2,2.4))*smooth(way[k],.6,2.6)*(1-f.uneven*.5+f.uneven*fbm(x*.085,y*.085,2,seed+55));
        // Buttresses stand forward, clefts run back.
        s+=(ridged(x*.062,y*.062,2,seed+57)-.55)*f.wander*2+(fbm(x*.42,y*.42,3,seed+53)-.5)*2+(ridged(x*.16,y*.16,2,seed+59)-.5)*1.8;
        z[k]+=lift*fade*(smooth(s,-f.soft,f.soft)-smooth(s,-f.reach,f.reach));
      });
    }
    if(f.kind==='ridge'){
      const line=curve(f.line,1);
      each(boxOf(line),f.foot+Math.max(...line.map(p=>p[3]??f.half)),(x,y,k)=>{
        const q=nearest(line,x,y),half=q.row[3]??f.half,d=q.d+(fbm(x*.13,y*.13,3,seed+61)-.5)*3.2,crest=1+(ridged(q.m*.11,2.7,2,seed+67)-.5)*f.broken;
        z[k]+=q.row[2]*crest*(1-smooth(d,half,half+f.foot))*(1-smooth(q.m,q.total-1e-3,q.total));
      });
    }
  }
  const slopeOf=(f,k)=>{const i=k%nx,j=(k/nx)|0,a=Math.max(0,i-1),b=Math.min(w,i+1),c=Math.max(0,j-1),d=Math.min(h,j+1);
    return Math.hypot((f[j*nx+b]-f[j*nx+a])/((b-a)*cell),(f[d*nx+i]-f[c*nx+i])/((d-c)*cell));};
  // Weather: swells on open ground, ribs and beds where the rock stands up.
  // First the mountain: spurs and gullies that grow with distance and height.
  const {relief,swell,rib,bed,layer,dip}=plan.grain;
  if(relief)for(let k=0;k<n;k++){
    const x=X(k%nx),y=Y((k/nx)|0),far=smooth(way[k],5,24);if(!far)continue;
    const lean=smooth(slopeOf(body0,k),.12,.55),u=x+(fbm(x*.03,y*.03,2,seed+25)-.5)*22,v=y+(fbm(x*.03+7,y*.03,2,seed+27)-.5)*22;
    z[k]+=far*relief*((.25+.75*lean)*(ridged(u*.030,v*.030,2,seed+1)*2-1.25)+.38*lean*(ridged(u*.075,v*.075,2,seed+3)*2-1.2));
  }
  const base=Float64Array.from(z);
  for(let k=0;k<n;k++){
    const x=X(k%nx),y=Y((k/nx)|0),steep=smooth(slopeOf(base,k),.62,1.15),far=smooth(way[k],.5,9),near=smooth(way[k],.2,2.2);
    z[k]+=far*(1-.45*steep)*swell*((fbm(x*.075,y*.075,4,seed+5)-.5)*1+(fbm(x*.23,y*.23,3,seed+9)-.5)*.34);
    z[k]+=near*steep*rib*((ridged(x*.12+3,y*.075-2,3,seed+13)*2.6-1.4)*.8+(ridged(x*.31,y*.24,2,seed+17)-.5)*.7);
    // Beds show in places and die out along the strike, never as even stairs.
    const thick=layer*(.7+.8*fbm(x*.021,y*.021,2,seed+23)),tilt=x*dip[0]+y*dip[1],u=(z[k]+tilt+fbm(x*.06,y*.06,3,seed+21)*7)/thick,step=(Math.floor(u)+smooth(u-Math.floor(u),.28,.72)-u)*thick;
    z[k]+=near*smooth(slopeOf(base,k),.85,1.5)*step*bed*smooth(fbm(x*.07,y*.07,2,seed+24),.36,.6);
  }
  // Whole-field forms: water that runs over all of it (landform/relief.mjs).
  for(const f of plan.fields??[])f(z,{nx,ny,cell,X,Y,way,seed,cave:land.cave});
  const raw=Float64Array.from(z);
  // The way itself: level across, worn into the slope.
  const tread=new Float64Array(n);
  {
    const sum=new Float64Array(n),total=new Float64Array(n);
    const add=(k,v,q)=>{if(q>0){sum[k]+=v*q*q;total[k]+=q*q;tread[k]=Math.max(tread[k],q);}};
    for(const t of trails)each(boxOf(t.line),9,(x,y,k)=>{const q=nearest(t.line,x,y);add(k,q.row[2],1-smooth(q.d,q.row[3]*.95,q.row[3]+t.shoulder));});
    // Past its own edge a shelf gives way to the trail that climbs out of it.
    const trod=Float64Array.from(tread);
    for(const s of shelves)each(shelfBox(s),9,(x,y,k)=>{
      const d=shelfEdge(s,x,y),tall=s.exact?0:smooth(Math.abs(s.at[2]-z[k]),1.4,4.5);
      let q=1-smooth(d+(s.exact?0:(fbm(x*.3,y*.3,2,seed+41)-.5)*1.2)+tall*((ridged(x*.15,y*.15,2,seed+43)-.62)*2.4+(fbm(x*.5,y*.5,2,seed+44)-.5)*1.3),s.exact?.4:-.6,s.lip);
      // A high edge is rock: it breaks back in one or two uneven steps.
      if(tall){const u=q*(1.6+1.3*fbm(x*.07,y*.07,2,seed+46))+fbm(x*.05,y*.05,2,seed+47),step=(Math.floor(u)+smooth(u-Math.floor(u),.3,.7)-u)/2.2;q=clamp(q+tall*step*4*q*(1-q));}
      add(k,s.at[2],d<=.2?q:q*(1-trod[k]));});
    for(let k=0;k<n;k++)if(total[k])z[k]=lerp(z[k],sum[k]/total[k],tread[k]);
  }
  for(const t of trails)for(let i=1;i<t.line.length;i++){
    const a=t.line[i-1],b=t.line[i],grade=Math.atan2(Math.abs(b[2]-a[2]),Math.hypot(b[0]-a[0],b[1]-a[1]))*57.3;
    if(grade>31){notes.push(`길 ${t.id} 경사 ${grade.toFixed(0)}도 (${b[0].toFixed(1)}, ${b[1].toFixed(1)})`);break;}
  }
  // A cave floor was never levelled by anyone: roof falls lie on it as tilted
  // slabs, water has left rims and hollows, and paths only pick their way over.
  if(plan.caves.length&&plan.grain.broken){
    const g=plan.grain.broken,src=Float64Array.from(z);
    const calm=(x,y)=>{let c=1;for(const s of shelves)if(s.exact)c=Math.min(c,smooth(shelfEdge(s,x,y),.6,3));
      for(const p of plan.calm)c=Math.min(c,smooth(Math.hypot(x-p[0],y-p[1]),p[2],p[2]+2));
      for(const b of plan.bridges)for(const e of [b.start,b.end])c=Math.min(c,smooth(Math.hypot(x-e[0],y-e[1]),2,4.5));return c;};
    for(let k=0;k<n;k++){
      if(land.cave[k]>1.5)continue;
      const x=X(k%nx),y=Y((k/nx)|0),c=calm(x,y);if(!c)continue;
      const off=Math.max(smooth(way[k],-.2,2.6),.5*smooth(-way[k],2.6,7)),lean=1-smooth(slopeOf(src,k),.22,.5)*(1-off)*.75,rim=1-smooth(land.cave[k],-1.5,1.5);
      // The nearest slab and how close its neighbour is.
      const u=x/4.3+(fbm(x*.09,y*.09,2,seed+91)-.5)*1.6,v=y/3.7+(fbm(x*.09+5,y*.09,2,seed+92)-.5)*1.6;let d1=9,d2=9,id=0,ox1=0,oy1=0;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=Math.floor(u)+i,b=Math.floor(v)+j,px=a+noise(a*7.3+.5,b*3.1+.5,seed+93),py=b+noise(a*2.9+.5,b*8.7+.5,seed+94),d=Math.hypot(px-u,py-v);if(d<d1){d2=d1;d1=d;id=a*131+b*17;ox1=u-px;oy1=v-py;}else if(d<d2)d2=d;}
      const face=q=>noise(id*.731+q*9.1,q*3.7+.3,seed+95)-.5,slab=(face(1)*1.05+(ox1*face(2)+oy1*face(3))*1.5)*smooth(d2-d1,.02,lerp(.62,.22,off)),crack=-.22*(1-smooth(d2-d1,.0,.13));
      const roll=(fbm(x*.095,y*.095,3,seed+96)-.5)*2.3+(fbm(x*.26,y*.26,2,seed+97)-.5)*.7;
      // Off the way it heaps up and falls away: lumps to hide behind, hollows to drop into.
      const heap=smooth(ridged(x*.085,y*.085,3,seed+98),.60,.95)*2.4-smooth(fbm(x*.10,y*.10,2,seed+99),.60,.80)*1.3;
      const t=(src[k]+roll*.5+x*.02)/.52,rimstone=(Math.floor(t)+smooth(t-Math.floor(t),.62,.95)-t)*.52*smooth(fbm(x*.05,y*.05,2,seed+100),.50,.62);
      z[k]+=g*c*lean*rim*(roll*lerp(.62,1,off)+slab*lerp(.42,1.05,off)+crack*off+heap*off+rimstone*lerp(.5,1,off));
    }
  }
  for(const [mx,my,r,rise] of plan.mounds)each([mx,my,mx,my],r*2.6,(x,y,k)=>{const d=Math.hypot(x-mx,y-my)+(fbm(x*.6,y*.6,2,seed+45)-.5)*r*.9;z[k]+=rise*(1-smooth(d,r*.7,r*2.3))*smooth(way[k],-.2,1.2);});
  // Ground under a set object: one small level place at the height the hill has there.
  for(const {at:[px,py],r} of plan.pads){
    let sum=0,c=0;const near=[];
    each([px,py,px,py],r+1.8,(x,y,k)=>{const d=Math.hypot(x-px,y-py);if(d>r+1.7)return;near.push([k,d]);if(d<=r+cell*.4){sum+=z[k];c++;}});
    if(c)for(const [k,d] of near)z[k]=lerp(sum/c,z[k],smooth(d,r+cell*.5,r+1.7));
  }
  // Water cuts.
  const wet=new Float64Array(n).fill(60);
  const streams=plan.streams.map(s=>({...s,line:curve(s.points,.7)}));
  for(const s of streams)each(boxOf(s.line),14,(x,y,k)=>{
    const q=nearest(s.line,x+(fbm(x*.35,y*.35,3,seed+51)-.5)*1.3,y+(fbm(x*.35+5,y*.35,3,seed+53)-.5)*1.3),[,,floor,half,reach]=q.row,d=q.d;
    wet[k]=Math.min(wet[k],nearest(s.line,x,y).d-half);
    if(d>half+reach)return;
    const t=clamp((d-half)/reach),bottom=floor+.3*Math.min(1,(d/half)**2)+(fbm(x*.9,y*.9,2,seed+57)-.5)*.08,rise=t<=0?0:smooth(Math.pow(t,.86),0,1);
    if(bottom<z[k])z[k]=lerp(bottom,z[k],rise);
  });
  for(const p of plan.ponds){
    const edge=footprint(p.shape,3);
    p.edge=(x,y)=>edge(x,y)+(fbm(x*.28,y*.28,3,seed+71)-.5)*1.1;
    for(let k=0;k<n;k++){
      const x=X(k%nx),y=Y((k/nx)|0),d=p.edge(x,y);wet[k]=Math.min(wet[k],d);
      if(d<0)z[k]=Math.min(z[k],p.level-p.depth*smooth(-d,-.2,p.shore)+(d>-.8?.04:0));
      else if(d<2.4)z[k]=Math.max(z[k],p.level+.12+.1*d);
    }
  }
  // The deep: walls that go on falling out of sight.
  const deep=new Float64Array(n).fill(99),held=new Uint8Array(n);
  for(const a of plan.chasms){
    // `except`: what stands in the middle of the drop.
    const outer=footprint(a.shape,a.soft),stands=a.except&&footprint(a.except,3),edge=stands?(x,y)=>Math.max(outer(x,y),-stands(x,y)):outer;
    a.edge=(x,y)=>edge(x,y)+(fbm(x*.10,y*.10,3,seed+81)-.5)*a.rough*2+(ridged(x*.27,y*.27,2,seed+83)-.5)*a.rough*.55;
    for(let k=0;k<n;k++){
      const x=X(k%nx),y=Y((k/nx)|0),guard=tread[k]>.35?smooth(way[k],-.2,1.2):1,d=a.edge(x,y);deep[k]=Math.min(deep[k],d);
      if(d>=0)continue;
      if(guard<.9)held[k]=1; // a shelf or a trail stands over the drop
      const t=-d/a.run,beds=(fbm(x*.07,y*.07,2,seed+85)-.5)*.3,s=clamp(t+beds*smooth(t,.1,.5));
      z[k]-=guard*a.fall*(.16*smooth(s,0,.10)+.30*smooth(s,.14,.42)+.54*smooth(s,.5,1));
    }
  }
  // Where a ledge of rock carries the way on, the ground slips under it.
  for(const g of plan.galleries){
    g.edge=footprint(g.shape,g.soft??2);
    for(let k=0;k<n;k++){const d=g.edge(X(k%nx),Y((k/nx)|0));if(d<2.2&&d>-3.2&&Math.abs(z[k]-g.z)<1.4)z[k]=lerp(g.z+.055*(d+1),z[k],smooth(d,1,2.2));}
  }
  // Bridge heads need one level sill the full width of the deck.
  for(const b of plan.bridges){
    const L=Math.hypot(b.end[0]-b.start[0],b.end[1]-b.start[1]),u=[(b.end[0]-b.start[0])/L,(b.end[1]-b.start[1])/L],box=boxOf([b.start,b.end]);
    for(const [e,sgn,ez] of [[b.start,-1,b.z[0]],[b.end,1,b.z[1]]])each([...e,...e],9,(x,y,k)=>{
      const dx=x-e[0],dy=y-e[1],a=(dx*u[0]+dy*u[1])*sgn,c=Math.abs(dx*-u[1]+dy*u[0]);
      // Under a deck that slopes away the sill slopes with it.
      const far=sgn<0?b.z[1]:b.z[0],dip=far<ez?(ez-far)*Math.max(0,.3-a)/L+(a<.3?.03:0):0;
      if(a>-1.7&&a<2.6&&c<b.width/2+1.7){z[k]=ez-dip;tread[k]=1;return;}
      const d=Math.hypot(Math.max(0,a-2.6),Math.max(0,c-b.width/2-1.7));
      if(a>.2&&d<4.6&&Math.abs(z[k]-ez)<2.4)z[k]=lerp(ez,z[k],smooth(d,-.8,4.6));
    });
    each(box,b.width+3,(x,y,k)=>{
      const dx=x-b.start[0],dy=y-b.start[1],a=dx*u[0]+dy*u[1],c=Math.abs(dx*-u[1]+dy*u[0]);
      if(a>1.7&&a<L-1.7&&c<b.width/2+1.3)z[k]=Math.min(z[k],lerp(b.z[0],b.z[1],a/L)-.46-.55*Math.min(1,Math.min(a-1.7,L-1.7-a)));
    });
  }
  // Every pool of a stream holds its own level: a rim all round, one low sill downstream.
  const pools={},keep=new Uint8Array(n);
  for(const p of plan.pools){
    const stream=streams.find(s=>s.id===p.stream)?.line??streams[0]?.line;
    if(!stream)throw Error('물길이 없는 소: '+p.id);
    const end=nearest(stream,...p.sill),first=nearest(stream,...p.at),stop=end.m,from=first.m,near=new Map();
    const part=k=>{let q=near.get(k);if(!q)near.set(k,q=nearest(stream,X(k%nx),Y((k/nx)|0)));return q;};
    // A sill stands across its own stream; the bed of another one beside it stays open.
    const others=streams.filter(s=>s.line!==stream).map(s=>s.line),foreign=k=>others.some(line=>{const o=nearest(line,X(k%nx),Y((k/nx)|0));return o.d<o.row[3]+.4;});
    const reach=[];
    each(boxOf(stream),12,(x,y,k)=>{if(wet[k]>9)return;const q=part(k);if(q.m>from-30&&q.m<stop+5)reach.push(k);});
    for(const k of reach){const q=part(k),m=q.m-stop,half=q.row[3];
      if(m>-2.2&&m<=-.7&&q.d<half)z[k]=Math.min(z[k],p.level-.16);
      else if(Math.abs(m)<=.7&&!(q.d>half&&foreign(k)))z[k]=q.d<half*.72?p.level-.035:Math.max(z[k],p.level+.10);
      else if(m>.7&&m<4&&q.d<half+1.6)z[k]=Math.min(z[k],p.level-.18-.16*(m-.7));}
    const start=reach.reduce((b,k)=>Math.hypot(X(k%nx)-p.at[0],Y((k/nx)|0)-p.at[1])<Math.hypot(X(b%nx)-p.at[0],Y((b/nx)|0)-p.at[1])?k:b);
    const allowed=new Set(reach),queue=[start],pool=new Set([start]);
    while(queue.length){const k=queue.pop();
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const q=k+b*nx+a;
        if(pool.has(q)||!allowed.has(q)||z[q]>=p.level-.02||part(q).m>stop-.7||part(q).d>part(q).row[3]+3.2)continue;pool.add(q);queue.push(q);}}
    for(const k of pool)for(const a of [-1,0,1])for(const b of [-1,0,1]){const q=k+b*nx+a,i=k%nx+a,j=((k/nx)|0)+b;
      if(i<0||j<0||i>=nx||j>=ny)continue; // past the edge is the far side of the map
      if(!pool.has(q)&&!(Math.abs(part(q).m-stop)<=.7&&part(q).d<part(q).row[3]*.72))z[q]=Math.max(z[q],p.level+.10);keep[q]=1;}
    const cells=new Set();
    for(const k of pool)for(const [a,b] of [[0,0],[-1,0],[0,-1],[-1,-1]]){const i=k%nx+a,j=((k/nx)|0)+b;if(i>=0&&j>=0&&i<w&&j<h)cells.add(j*w+i);}
    const corner=new Set();for(const c of cells){const i=c%w,j=(c/w)|0;for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])corner.add((j+b)*nx+i+a);}
    for(const k of reach){const q=part(k),m=q.m-stop;if(pool.has(k)||m<-.9||m>4.5)continue;
      if(corner.has(k))z[k]=q.d<q.row[3]*.8?p.level-.035:Math.max(z[k],p.level+.10);
      else if(q.d<q.row[3]+1.6)z[k]=Math.min(z[k],p.level-.22-.16*Math.max(0,m));}
    pools[p.id]=[...cells].sort((a,b)=>a-b).map(c=>[c%w,(c/w)|0]);
  }
  for(const f of plan.touches)for(let k=0;k<n;k++)z[k]=f(X(k%nx),Y((k/nx)|0),z[k],{...context,way:way[k],wet:wet[k],deep:deep[k]});
  // The shore is where the highest tide stands; nothing is planted under it.
  if(plan.sea){const top=Math.max(...Object.values(plan.sea.levels));for(let k=0;k<n;k++)if(!plan.sea.dry?.some(([a,b,r])=>Math.hypot(X(k%nx)-a,Y((k/nx)|0)-b)<r))wet[k]=Math.min(wet[k],(z[k]-top)*2.4);}
  // Single-cell spikes read as noise, never as rock.
  for(let pass=0;pass<2;pass++){const src=Float64Array.from(z);
    for(let j=1;j<h;j++)for(let i=1;i<w;i++){const k=j*nx+i;if(tread[k]>.05||wet[k]<1.2||keep[k])continue;
      const m=(src[k-1]+src[k+1]+src[k-nx]+src[k+nx])/4,e=src[k]-m,cap=.6*cell/.8;if(Math.abs(e)>cap)z[k]=src[k]-(e-Math.sign(e)*cap)*.8;}}
  // Under a field wall the ground is made level across, as whoever built it would have done.
  for(const row of plan.berms??[]){
    const line=[];for(const [i,b] of row.entries()){if(!i)continue;const a=row[i-1],m=Math.hypot(b[0]-a[0],b[1]-a[1]),c=Math.max(1,Math.ceil(m/.5));for(let j=i===1?0:1;j<=c;j++)line.push([lerp(a[0],b[0],j/c),lerp(a[1],b[1],j/c)]);}
    const sums=new Map(),level=(x,y)=>{const u=clamp((x-ox)/cell,0,w-1e-6),v=clamp((y-oy)/cell,0,h-1e-6),i=u|0,j=v|0,f=u-i,g=v-j,k=j*nx+i;return lerp(lerp(z[k],z[k+1],f),lerp(z[k+nx],z[k+nx+1],f),g);};
    let tall=line.map(([x,y])=>level(x,y));for(let pass=0;pass<6;pass++)tall=tall.map((v,i)=>(tall[Math.max(0,i-1)]+v*2+tall[Math.min(tall.length-1,i+1)])/4);
    line.forEach(([x,y],q)=>each([x,y,x,y],2.4,(a,b,k)=>{const d=Math.hypot(a-x,b-y);if(d>2.2||keep[k]||tread[k]>.05&&way[k]>-.5&&Math.abs(tall[q]-z[k])<.12)return;const old=sums.get(k);if(!old||d<old[0])sums.set(k,[d,tall[q]]);}));
    for(const [k,[d,t]] of sums)z[k]=lerp(t,z[k],smooth(d,1.05,2.2));
  }
  for(let k=0;k<n;k++)z[k]=round(z[k]);

  function at(field,x,y){const u=clamp((x-ox)/cell,0,w-1e-6),v=clamp((y-oy)/cell,0,h-1e-6),i=u|0,j=v|0,f=u-i,g=v-j,k=j*nx+i;
    return lerp(lerp(field[k],field[k+1],f),lerp(field[k+nx],field[k+nx+1],f),g);}
  const height=(x,y)=>at(z,x,y);
  // Cells whose four corners have fallen far enough are open air.
  const voids=Array(w*h).fill(false);
  if(plan.chasms.length)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=X(i+.5),y=Y(j+.5);
    const k=j*nx+i;if(held[k]||held[k+1]||held[k+nx]||held[k+nx+1])continue;
    voids[j*w+i]=plan.chasms.some(a=>a.open&&a.edge(x,y)<-a.run-cell*.5);
  }
  return Object.assign(land,{z,raw,way,wet,deep,tread,voids,pools,trails,shelves,streams,nx,ny,X,Y,cell,w,h,ox,oy,notes,at:height,sample:at,
    slopeAt:(x,y)=>Math.atan(Math.hypot(height(x+.5,y)-height(x-.5,y),height(x,y+.5)-height(x,y-.5)))*57.3});
}

// Tools for the chapters beyond the pass. A plan (plans/NN.mjs) shapes one
// height field with these, in the order a landscape is made: the lie of the
// hills, walls and gorges, weather, then what people levelled, then water.
import {clamp,lerp,smooth,noise,fbm,curve,nearest,plate} from '../map-m1/sculpt.mjs';

export {clamp,lerp,smooth,noise,fbm,curve,nearest,plate};
export {hash} from '../map-m1/sculpt.mjs';

// Signed distance to a closed outline, positive inside.
export function within(poly,x,y){
  let d=Infinity,inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,ay]=poly[j],[bx,by]=poly[i],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1));
    d=Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t));
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside?d:-d;
}
export const rounded=(a,b,k)=>{const d=Math.abs(a-b);return Math.max(a,b)+(d<k?(k-d)**2/(4*k):0);};

export function createLand({grid,seed=1}){
  const {cell,width:w,height:h,origin:[ox,oy]}=grid,nx=w+1,ny=h+1,z=new Float64Array(nx*ny);
  const X=i=>ox+i*cell,Y=j=>oy+j*cell;
  const each=f=>{for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++)f(X(i),Y(j),k,i,j);};
  const at=(x,y,f=z)=>{const u=clamp((x-ox)/cell,0,w-1e-6),v=clamp((y-oy)/cell,0,h-1e-6),i=u|0,j=v|0,a=u-i,b=v-j,k=j*nx+i;
    return lerp(lerp(f[k],f[k+1],a),lerp(f[k+nx],f[k+nx+1],a),b);};
  const slope=(f,i,j)=>{const a=Math.max(0,i-1),b=Math.min(nx-1,i+1),c=Math.max(0,j-1),d=Math.min(ny-1,j+1);return Math.hypot((f[j*nx+b]-f[j*nx+a])/((b-a)*cell),(f[d*nx+i]-f[c*nx+i])/((d-c)*cell));};
  const trails=[],flats=[],streams=[],bridges=[],pools={},kept=[],fields=[];
  const trail=new Float32Array(nx*ny).fill(99),wet=new Float32Array(nx*ny).fill(99);
  const steep=(x,y)=>Math.hypot(at(x+.5,y)-at(x-.5,y),at(x,y+.5)-at(x,y-.5));
  const guard=(x,y)=>kept.reduce((k,q)=>Math.max(k,q.hold(x,y)),0);
  const land={
    grid,cell,w,h,nx,ny,X,Y,z,at,trails,flats,streams,bridges,pools,trail,wet,fields,slopeAt:steep,degrees:(x,y)=>Math.atan(steep(x,y))*57.29578,
    // Start from a function of place, or from the points a surface has to pass.
    set(f){each((x,y,k)=>{z[k]=f(x,y,z[k]);});return land;},
    plate(points){const f=plate(points);return land.set((x,y)=>f(x,y));},
    // Ground that belongs to something already made there: `hold` is 1 where it stays.
    keep(sample,hold){kept.push({sample,hold});return land;},
    // A rise along a line: crest height and half width at each point, then a fall of `run` metres per metre.
    ridge(line,{run=1.6,soft=2.5,step=.8}={}){
      const l=curve(line,step);
      each((x,y,k)=>{const q=nearest(l,x,y),[,,crest,half]=q.row;z[k]=rounded(z[k],crest-Math.max(0,q.d-half)/run,soft);});return land;
    },
    // A cut along a line: [x,y,floor,half width,reach of the walls].
    gorge(line,{power=.86,rough=1.3}={}){
      const l=curve(line,.7);
      each((x,y,k)=>{const q=nearest(l,x+(fbm(x*.3,y*.3,3,seed+51)-.5)*rough,y+(fbm(x*.3+5,y*.3,3,seed+53)-.5)*rough),[,,floor,half,reach]=q.row;
        if(q.d>half+reach)return;const t=clamp((q.d-half)/reach);if(floor<z[k])z[k]=lerp(floor,z[k],t<=0?0:smooth(Math.pow(t,power),0,1));});return land;
    },
    // Level ground inside an outline, reached over `soft` metres.
    level(poly,to,{soft=2,ragged=1}={}){
      each((x,y,k)=>{const d=within(poly,x,y)+(fbm(x*.22,y*.22,3,seed+61)-.5)*2*ragged;if(d>-soft)z[k]=lerp(z[k],typeof to==='function'?to(x,y,z[k]):to,smooth(d,-soft,soft));});return land;
    },
    // A band of stone: the ground left of the direction of travel gains `lift` over it.
    wall(line,{lift,soft=1.3,reach=6,ragged=2,clear=2.8}){
      const l=curve(line,.8);
      each((x,y,k)=>{
        const q=nearest(l,x,y);if(q.d>reach+2)return;
        const [dx,dy]=q.dir,n=Math.hypot(dx,dy)||1;let s=((x-q.row[0])*dy-(y-q.row[1])*dx)/n;
        const end=Math.min(q.s,l.length-1-q.s)*.8,over=q.d-Math.abs(s),fade=smooth(end,-.5,3.2)*(1-smooth(over,.2,2.4))*smooth(trail[k],.9,clear);
        s+=(fbm(x*.42,y*.42,3,seed+31)-.5)*ragged;
        z[k]+=lift*fade*(smooth(s,-soft,soft)-smooth(s,-reach,reach));
      });return land;
    },
    // Fields cut into a hillside: the slope becomes steps of `rise`, their edges following the hill.
    terraces(poly,{rise=1.3,lip=.55,wander=.8,tilt=.04}={}){
      const before=Float64Array.from(z);fields.push({poly,rise});
      each((x,y,k)=>{
        const d=within(poly,x,y);if(d<-1.5)return;
        const u=(before[k]+(fbm(x*.07,y*.07,3,seed+71)-.5)*wander)/rise,f=u-Math.floor(u),s=Math.max(.2,slope(before,Math.round((x-ox)/cell),Math.round((y-oy)/cell)));
        const face=clamp(lip*s/rise,.10,.42),step=(Math.floor(u)+smooth(f,1-face,1)+f*tilt)*rise;
        z[k]=lerp(before[k],step,smooth(d,-1.5,1.2)*smooth(trail[k],1.2,2.6));
      });return land;
    },
    // Where people walk. Registered first, so the hills are weathered around it, then trodden level by `tread`.
    way(points,{name,flat=true,cart=false,quiet=false}={}){
      const line=curve(points.map(p=>[p[0],p[1],p[2],p[3]??1.4]),.75);line.name=name;line.flat=flat;line.cart=cart;line.quiet=quiet;trails.push(line);
      each((x,y,k)=>{trail[k]=Math.min(trail[k],nearest(line,x,y).d);});return land;
    },
    clearing(x,y,level,r,{firm=.72}={}){flats.push([x,y,level,r,firm]);each((a,b,k)=>{trail[k]=Math.min(trail[k],Math.max(0,Math.hypot(a-x,b-y)-r*.8));});return land;},
    // Swells on the turf, ribs and bedding where the hill is steep.
    weather({swell=1,rib=1,bed=1,height=3.1,hold=13,mask}={}){
      const base=Float64Array.from(z);
      each((x,y,k,i,j)=>{
        const d=trail[k],s=slope(base,i,j),cliff=smooth(s,.62,1.15);
        const far=(mask?mask(x,y):1)*Math.min(1,smooth(d,1.5,hold));if(far<=0)return;
        const waves=(fbm(x*.075,y*.075,4,seed+5)-.5)*3.6+(fbm(x*.23,y*.23,3,seed+9)-.5)*1.1,ribs=(1-Math.abs(2*fbm(x*.12+3,y*.05-2,3,seed+13)-1))*2.6-1.4;
        z[k]+=far*(swell*waves*(1-.45*cliff)+rib*ribs*cliff*1.25);
        const u=(z[k]+fbm(x*.06,y*.06,3,seed+21)*5)/height;z[k]+=far*cliff*bed*(Math.floor(u)+smooth(u-Math.floor(u),.30,.70)-u)*height*.62;
      });return land;
    },
    tread({shoulder=2.6}={}){
      each((x,y,k)=>{
        let sum=0,total=0,most=0;const add=(v,q)=>{if(q>0){sum+=v*q*q;total+=q*q;most=Math.max(most,q);}};
        for(const line of trails){const q=nearest(line,x,y);if(line.flat)add(q.row[2],1-smooth(q.d,q.row[3]*.92,q.row[3]+shoulder));}
        for(const [fx,fy,fz,r,firm] of flats)add(fz,1-smooth(Math.hypot(x-fx,y-fy)+(fbm(x*.3,y*.3,2,seed+41)-.5)*1.6,r*firm,r*1.18));
        if(total)z[k]=lerp(z[k],sum/total,most);
      });return land;
    },
    // A small level shelf at the height the hill already has there.
    shelf(x0,y0,r){
      let sum=0,n=0;const near=[];
      each((x,y,k)=>{const d=Math.hypot(x-x0,y-y0);if(d>r+1.7)return;near.push([k,d]);if(d<r){sum+=z[k];n++;}});
      const mean=n?sum/n:at(x0,y0);for(const [k,d] of near)z[k]=lerp(mean,z[k],smooth(d,r+.25,r+1.7));return land;
    },
    // Running water: [x,y,bed,half width,reach of the banks].
    stream(points,{rough=1.3,bowl=.3,power=.86,reach=0}={}){
      const line=curve(points,.7);streams.push(line);
      each((x,y,k)=>{
        wet[k]=Math.min(wet[k],nearest(line,x,y).d-nearest(line,x,y).row[3]);
        const q=nearest(line,x+(fbm(x*.35,y*.35,3,seed+51)-.5)*rough,y+(fbm(x*.35+5,y*.35,3,seed+53)-.5)*rough),[,,bed,half,run]=q.row,d=q.d;
        if(d>half+run+reach)return;
        const t=clamp((d-half)/(run+reach)),floor=bed+bowl*Math.min(1,(d/half)**2)+(fbm(x*.9,y*.9,2,seed+57)-.5)*.08;
        if(floor<z[k])z[k]=lerp(floor,z[k],t<=0?0:smooth(Math.pow(t,power),0,1));
      });return land;
    },
    // Gravel left on the inside of a bend, dry and level: [x,y,z,half width].
    bar(points,{soft=1.6}={}){
      const line=curve(points,.7);
      each((x,y,k)=>{const q=nearest(line,x,y);if(q.d>q.row[3]+soft)return;z[k]=lerp(z[k],q.row[2]+(fbm(x*.8,y*.8,2,seed+59)-.5)*.12,1-smooth(q.d,q.row[3]*.55,q.row[3]+soft));});return land;
    },
    ease(limit=.55){
      for(let pass=0;pass<2;pass++){const src=Float64Array.from(z);
        for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(trail[k]<1.2)continue;
          const m=(src[k-1]+src[k+1]+src[k-nx]+src[k+nx])/4,e=src[k]-m;if(Math.abs(e)>limit)z[k]=src[k]-(e-Math.sign(e)*limit)*.8;}}
      return land.footing();
    },
    // The game judges a step by the triangle under it (35 degrees at most). Along a
    // trodden line no triangle a foot can touch may be steeper than `most`: what is too
    // steep is handed on to its neighbours until the whole line can be climbed. Bridge
    // heads, shores and ground that was kept from elsewhere stay as they are.
    footing({most=.61,foot=.5,passes=900}={}){
      const reach=cell*.71,hold=[],fast=new Uint8Array(nx*ny);
      for(const {start,end,width} of bridges){
        const L=Math.hypot(end[0]-start[0],end[1]-start[1]),u=[(end[0]-start[0])/L,(end[1]-start[1])/L];
        for(const [e,sgn] of [[start,-1],[end,1]])each((x,y,k)=>{const dx=x-e[0],dy=y-e[1],a=(dx*u[0]+dy*u[1])*sgn;if(a>-1.2&&a<1.4&&Math.abs(dx*-u[1]+dy*u[0])<width/2+.9)fast[k]=1;});
      }
      for(const p of Object.values(pools))for(const [i,j] of p.cells)for(const k of [0,1,nx,nx+1])fast[j*nx+i+k]=1;
      if(kept.length)each((x,y,k)=>{if(trail[k]<4&&guard(x,y)>.02)fast[k]=1;});
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=ox+(i+.5)*cell,y=oy+(j+.5)*cell;if(at(x,y,trail)>4)continue;
        if(trails.some(l=>{const q=nearest(l,x,y);return q.d<Math.max(foot,q.row[3]*.6)+reach;}))hold.push(j*nx+i);
      }
      // Every corner of a cell with the two beside it: whichever way the cell is split, both halves are among them.
      const corners=[[0,1,nx],[1,-1,nx],[nx,1,-nx],[nx+1,-1,-nx]],give=(k,a,b)=>{
        const da=z[k+a]-z[k],db=z[k+b]-z[k],s=Math.hypot(da,db);if(s<=most*cell)return 0;
        const g=[-(da+db)/s,da/s,db/s],free=[k,k+a,k+b].map(v=>fast[v]?0:1),sum=free.reduce((t,f,i)=>t+f*g[i]**2,0);if(!sum)return 0;
        // Beside a corner that may not move the last one free would be thrown about: it goes by small steps.
        const c=Math.min(.25,(s-most*cell*.9995)/(sum+(sum<1.5?.12:0)));[k,k+a,k+b].forEach((v,i)=>{z[v]-=free[i]*g[i]*c;});return s-most*cell;};
      for(let pass=0;pass<passes;pass++){let over=0;if(!(pass&1))hold.reverse();for(const k of hold)for(const [c,a,b] of corners)over=Math.max(over,give(k+c,a,b));if(over<.008)break;}
      return land;
    },
    // Both heads of a bridge on level sills, nothing rising into its deck.
    bridge({id,start,end,width,z:level,style='timber',strength,lift=.025,ramp=4.6,low=.42,skirt:banked=true}){
      const L=Math.hypot(end[0]-start[0],end[1]-start[1]),u=[(end[0]-start[0])/L,(end[1]-start[1])/L];bridges.push({id,start,end,width,style,strength,deckLift:lift});
      for(const [e,sgn] of [[start,-1],[end,1]])each((x,y,k)=>{
        const dx=x-e[0],dy=y-e[1],a=(dx*u[0]+dy*u[1])*sgn,c=Math.abs(dx*-u[1]+dy*u[0]);
        const d=Math.hypot(Math.max(0,a-2.6,-1.1-a),Math.max(0,c-width/2-1.1));
        if(!d){z[k]=level;return;}
        if(!banked)return; // a deck between two cliffs has no bank under its heads
        // The bank runs down from the sill into the water; no wall stands there.
        const skirt=level-d*1.05+(fbm(x*.7,y*.7,2,seed+81)-.5)*.5;
        if(z[k]<skirt)z[k]=skirt;
        else if(a>.2&&d<ramp&&z[k]-level<1.9)z[k]=lerp(level,z[k],smooth(d,-.8,ramp));
      });
      each((x,y,k)=>{const dx=x-start[0],dy=y-start[1],a=dx*u[0]+dy*u[1],c=Math.abs(dx*-u[1]+dy*u[0]);
        if(a>1.7&&a<L-1.7&&c<width/2+1.3)z[k]=Math.min(z[k],level-low-.55*Math.min(1,Math.min(a-1.7,L-1.7-a)));});return land;
    },
    // A pool holds its own level: a rim all round and one low sill downstream, over which it runs.
    pool({id,level,at:point,sill,flow=[0,0],on=0,span=60}){
      const stream=streams[on],end=nearest(stream,...sill),first=nearest(stream,...point);
      const long=[0];for(let i=1;i<stream.length;i++)long.push(long[i-1]+Math.hypot(stream[i][0]-stream[i-1][0],stream[i][1]-stream[i-1][1]));
      const metre=n=>lerp(long[n.i-1],long[n.i],n.t),stop=metre(end),from=metre(first),near=new Map(),wetted=new Set();
      const part=k=>{let n=near.get(k);if(!n){n=nearest(stream,X(k%nx),Y((k/nx)|0));n.m=metre(n);near.set(k,n);}return n;};
      const reach=[];
      each((x,y,k)=>{if(wet[k]>9)return;const n=part(k);if(n.m>from-span&&n.m<stop+5)reach.push(k);});
      for(const k of reach){const n=part(k),m=n.m-stop,half=n.row[3];
        if(m>-2.2&&m<=-.7&&n.d<half)z[k]=Math.min(z[k],level-.16);
        else if(Math.abs(m)<=.7)z[k]=n.d<half*.72?level-.035:Math.max(z[k],level+.10);
        else if(m>.7&&m<4&&n.d<half+1.6)z[k]=Math.min(z[k],level-.18-.16*(m-.7));}
      const start=reach.reduce((b,k)=>Math.hypot(X(k%nx)-point[0],Y((k/nx)|0)-point[1])<Math.hypot(X(b%nx)-point[0],Y((b/nx)|0)-point[1])?k:b);
      const allowed=new Set(reach),queue=[start];wetted.add(start);
      while(queue.length){const k=queue.pop();
        for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const q=k+b*nx+a;
          if(wetted.has(q)||!allowed.has(q)||z[q]>=level-.02||part(q).m>stop-.7||part(q).d>part(q).row[3]+4.2)continue;wetted.add(q);queue.push(q);}}
      for(const k of wetted)for(const a of [-1,0,1])for(const b of [-1,0,1]){const q=k+b*nx+a,i=k%nx+a,j=((k/nx)|0)+b;
        if(i<0||j<0||i>=nx||j>=ny)continue;
        if(!wetted.has(q)&&!(Math.abs(part(q).m-stop)<=.7&&part(q).d<part(q).row[3]*.72))z[q]=Math.max(z[q],level+.10);}
      const cells=new Set();
      for(const k of wetted)for(const [a,b] of [[0,0],[-1,0],[0,-1],[-1,-1]]){const i=k%nx+a,j=((k/nx)|0)+b;if(i>=0&&j>=0&&i<w&&j<h)cells.add(j*w+i);}
      const corner=new Set();for(const c of cells){const i=c%w,j=(c/w)|0;for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])corner.add((j+b)*nx+i+a);}
      for(const k of reach){const n=part(k),m=n.m-stop;if(wetted.has(k)||m<-.9||m>4.5)continue;
        if(corner.has(k))z[k]=n.d<n.row[3]*.8?level-.035:Math.max(z[k],level+.10);
        else if(n.d<n.row[3]+1.6)z[k]=Math.min(z[k],level-.22-.16*Math.max(0,m));}
      pools[id]={id,level,flow,seed:{x:point[0],y:point[1]},cells:[...cells].sort((a,b)=>a-b).map(k=>[k%w,(k/w)|0])};
      return land;
    },
    // Still water in a hollow of its own: everything below `level` that `point` can reach.
    pond({id,level,at:point,flow=[0,0],reach=40}){
      const i0=Math.round((point[0]-ox)/cell),j0=Math.round((point[1]-oy)/cell),start=j0*nx+i0,wetted=new Set([start]),queue=[start];
      z[start]=Math.min(z[start],level-.3);
      while(queue.length){const k=queue.pop(),i=k%nx,j=(k/nx)|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b,q=v*nx+u;
        if(u<0||v<0||u>=nx||v>=ny||wetted.has(q)||z[q]>=level-.02||Math.hypot(X(u)-point[0],Y(v)-point[1])>reach)continue;wetted.add(q);queue.push(q);}}
      for(const k of wetted)for(const a of [-1,0,1])for(const b of [-1,0,1]){const i=k%nx+a,j=((k/nx)|0)+b,q=j*nx+i;if(i<0||j<0||i>=nx||j>=ny||wetted.has(q))continue;z[q]=Math.max(z[q],level+.10);}
      const cells=new Set();
      for(const k of wetted)for(const [a,b] of [[0,0],[-1,0],[0,-1],[-1,-1]]){const i=k%nx+a,j=((k/nx)|0)+b;if(i>=0&&j>=0&&i<w&&j<h)cells.add(j*w+i);}
      each((x,y,k)=>{if(wetted.has(k))wet[k]=Math.min(wet[k],-1);else if(wet[k]>9){let d=9;for(const q of wetted){d=Math.min(d,Math.hypot(X(q%nx)-x,Y((q/nx)|0)-y));if(d<cell)break;}wet[k]=Math.min(wet[k],d);}});
      pools[id]={id,level,flow,seed:{x:point[0],y:point[1]},cells:[...cells].sort((a,b)=>a-b).map(k=>[k%w,(k/w)|0])};return land;
    },
    // What was here before and stays has the last word.
    settle(){each((x,y,k)=>{for(const {sample,hold} of kept){const q=hold(x,y);if(q>0)z[k]=lerp(z[k],sample(x,y),q);}});return land.footing();},
    held:guard,
    // Metres to the nearest walked line and to open water.
    wayAt:(x,y)=>trails.reduce((b,l)=>{const n=nearest(l,x,y);return n.d<b.d?n:b;},{d:Infinity}),
    waterAt:(x,y)=>at(x,y,wet),
  };
  return land;
}

// Reads back what keep.mjs saved: height and ground at a place.
export function kept({cell,origin:[ox,oy],nx,ny,z,ground}){
  const kinds=['grass','path','dirt','rock'];
  return {at:(x,y)=>{const u=clamp((x-ox)/cell,0,nx-1.0001),v=clamp((y-oy)/cell,0,ny-1.0001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*nx+i;return lerp(lerp(z[k],z[k+1],a),lerp(z[k+nx],z[k+nx+1],a),b);},
    ground:(x,y)=>{const i=Math.floor((x-ox)/cell),j=Math.floor((y-oy)/cell);return i<0||j<0||i>=nx-1||j>=ny-1?null:kinds[+ground[j*(nx-1)+i]];}};
}

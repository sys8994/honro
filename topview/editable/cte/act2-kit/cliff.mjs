// Cliffs the land asks for. Wherever the finished height field stands up steeply
// the rock is built in front of it in real blocks: beds of one stratigraphy that
// runs through the whole map, hard courses standing out over soft ones, joints
// that split them into columns, gullies, a notch the sea has cut, a broken crown,
// and at the foot what has already come down.
import {clamp,lerp,smooth,hash,seedOf,noise,fbm} from './form.mjs';
import {meshTerrainBody} from '../../../src/cte/terrain-sculpt.mjs';

const cm=v=>Math.round(v*100);
/** Beds of the whole map, bottom to top. `out` is how far a course stands out of the face. */
export function strataOf({bed=.8,soft=.3,seed=1,from=-30,to=90}){
  const rows=[];let z=from,pack=0,left=0;
  for(let i=0;z<to;i++){
    if(left<=0){pack++;left=2+Math.floor(hash(pack,5,seed)*4.6);}
    left--;
    const thick=bed*(.55+1.35*hash(i,1,seed)**1.6),thin=bed*soft*(.5+hash(i,2,seed));
    rows.push({a:z,b:z+thick,out:(hash(i,3,seed)-.45)*.5,pack,i:i*2});z+=thick;
    rows.push({a:z,b:z+thin,out:-.22-.38*hash(i,4,seed)**1.6,pack,i:i*2+1,soft:true});z+=thin;
  }
  return rows;
}

/** Contours of the land at one height, chained into lines, metres. */
function contours(land,level){
  const {nx,ny,z,w,h}=land,key=(a,b)=>a<b?a*nx*ny+b:b*nx*ny+a,at=new Map(),links=new Map();
  const cross=(a,b)=>{const k=key(a,b);if(!at.has(k)){const t=(level-z[a])/(z[b]-z[a]);at.set(k,[lerp(land.X(a%nx),land.X(b%nx),t),lerp(land.Y((a/nx)|0),land.Y((b/nx)|0),t)]);}return k;};
  const link=(p,q)=>{for(const [a,b] of [[p,q],[q,p]])(links.get(a)??links.set(a,[]).get(a)).push(b);};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=j*nx+i;for(const [p,q,r] of [[a,a+1,a+nx+1],[a,a+nx+1,a+nx]]){
      const cut=[[p,q],[q,r],[r,p]].filter(([m,n])=>(z[m]>=level)!==(z[n]>=level)).map(([m,n])=>cross(m,n));
      if(cut.length===2)link(...cut);}
  }
  const used=new Set(),lines=[];
  const run=start=>{const out=[start];used.add(start);for(let k=start;;){const next=links.get(k).find(q=>!used.has(q));if(next===undefined)break;used.add(next);out.push(next);k=next;}return out;};
  for(const [k,q] of links)if(q.length===1&&!used.has(k))lines.push({points:run(k).map(k=>at.get(k))});
  for(const k of links.keys())if(!used.has(k)){const l=run(k);lines.push({points:l.map(k=>at.get(k)),loop:l.length>8&&links.get(k).includes(l.at(-1))});}
  return lines;
}
function even(points,step,loop){
  const src=loop?[...points,points[0]]:points,out=[src[0]];let left=step;
  for(let i=1;i<src.length;i++){let [ax,ay]=src[i-1],[bx,by]=src[i],l=Math.hypot(bx-ax,by-ay);while(l>=left&&l>1e-6){const t=left/l;ax+=(bx-ax)*t;ay+=(by-ay)*t;out.push([ax,ay]);l-=left;left=step;}left-=l;}
  if(loop&&out.length>4&&Math.hypot(out.at(-1)[0]-out[0][0],out.at(-1)[1]-out[0][1])<step*.6)out.pop();
  // A contour of triangles jitters; the cliff does not.
  for(let p=0;p<4;p++){const old=out.map(v=>v.slice()),n=old.length;for(let i=0;i<n;i++){if(!loop&&(!i||i===n-1))continue;const a=old[(i-1+n)%n],b=old[(i+1)%n];out[i]=[(a[0]+2*old[i][0]+b[0])/4,(a[1]+2*old[i][1]+b[1])/4];}}
  return out;
}

/**
 * o: {levels:[z..] contours to look for walls on; min height, steep degrees;
 *     bed, soft, dip:[per m east, per m south], joint spacing, bold (relief, 1 = as the coast is),
 *     notch:[from,to,deep] heights the sea has eaten, crown (m of broken top), talus (0..1), where(x,y,z)->0..1, only/skip}
 */
export function cliffsOf(o,land,held,hard,seed,log){
  const s0=(seed+seedOf(o.id))%99991,{joint=3.4,bold=1,min=3.6,steep=47,crown=1,talus=.6,notch,dip=[.05,-.03],cell=1}=o;
  const beds=strataOf({bed:o.bed,soft:o.soft,seed:o.strata??seed}),lean=(x,y)=>x*dip[0]+y*dip[1]+(fbm(x*.018,y*.018,2,seed+91)-.5)*(o.fold??2.4);
  const at=land.at,parts=[],rocks=[],ledges=[],feet=[],done=new Uint8Array(land.w*land.h);
  const cellOf=(x,y)=>{const i=Math.floor((x-land.ox)/land.cell),j=Math.floor((y-land.oy)/land.cell);return i<0||j<0||i>=land.w||j>=land.h?-1:j*land.w+i;};
  const inside=(x,y,m=2.2)=>x>land.ox+m&&y>land.oy+m&&x<land.ox+land.w*land.cell-m&&y<land.oy+land.h*land.cell-m;
  const grad=(x,y,d=1.6)=>{const a=at(x-d,y)-at(x+d,y),b=at(x,y-d)-at(x,y+d),l=Math.hypot(a,b)||1;return [a/l,b/l,l/(2*d)];};
  let total=0;
  for(const level of o.levels)for(const {points,loop} of contours(land,level)){
    if(points.length<6)continue;
    const line=even(points,1,loop),n=line.length;if(n<5)continue;
    // Downhill, smoothed along the line: a face turns in planes, not at every pebble.
    let normal=line.map(([x,y])=>grad(x,y,2));
    for(let p=0;p<3;p++)normal=normal.map((v,i)=>{let a=0,b=0;for(let q=-2;q<=2;q++){const j=loop?(i+q+n)%n:clamp(i+q,0,n-1);a+=normal[j][0];b+=normal[j][1];}const l=Math.hypot(a,b)||1;return [a/l,b/l,v[2]];});
    const span=line.map(([x,y],i)=>{
      const [u,v]=normal[i],h=s=>at(x+u*s,y+v*s);
      let f=0,t=0;while(f<13&&h(f)-h(f+1.5)>.95&&inside(x+u*(f+2),y+v*(f+2)))f+=.4;while(t<13&&h(-t-1.5)-h(-t)>.95&&inside(x-u*(t+2),y-v*(t+2)))t+=.4;
      const foot=h(f),top=h(-t),run=f+t,c=cellOf(x,y);
      const good=inside(x,y,3)&&inside(x+u*(f+2.5),y+v*(f+2.5),2.6)&&top-foot>min&&Math.atan2(top-foot,Math.max(.4,run))*57.3>steep&&!(c>=0&&done[c])&&(!o.where||o.where(x,y,level)>.5);
      return {x,y,u,v,f,t,foot,top,good};
    });
    // Unbroken stretches of real wall.
    const pieces=[];
    if(loop&&span.every(p=>p.good))pieces.push({rows:span,loop:true});
    else{const from=loop?span.findIndex(p=>!p.good):0;let run=[];for(let i=0;i<=n;i++){const p=i<n&&span[(from+i)%n];if(p&&p.good)run.push(p);else{if(run.length>=5)pieces.push({rows:run});run=[];}}}
    for(const piece of pieces){
      const part=wall(piece);if(part)parts.push(part);
      for(const p of piece.rows)for(let s=-p.t-1;s<=p.f+1;s+=.5){const c=cellOf(p.x+p.u*s,p.y+p.v*s);if(c>=0)for(const q of [0,1,-1,land.w,-land.w])if(c+q>=0&&c+q<done.length)done[c+q]=1;}
    }
  }
  // Needles and stumps standing free: rock with no hill behind it.
  for(const {at:[x,y],r,top,long=1,yaw=0,lean:tip=.12,foot} of o.needles??[]){
    const n=Math.max(8,Math.round(r*6.283*(1+long)/2)),a0=yaw*Math.PI/180,z=foot??Math.min(at(x,y),at(x+r,y),at(x-r,y),at(x,y+r),at(x,y-r));
    const rows=Array.from({length:n},(_,i)=>{const a=i/n*6.283,k=r*(.82+.36*noise(Math.cos(a)*1.4+x,Math.sin(a)*1.4+y,s0)),ex=Math.cos(a)*k*long,ey=Math.sin(a)*k,u=Math.cos(a),v=Math.sin(a)*long,l=Math.hypot(u,v);
      return {x:x+ex*Math.cos(a0)-ey*Math.sin(a0),y:y+ex*Math.sin(a0)+ey*Math.cos(a0),u:(u*Math.cos(a0)-v*Math.sin(a0))/l,v:(u*Math.sin(a0)+v*Math.cos(a0))/l,f:.5,t:r*.6,foot:z,top};});
    const part=wall({rows,loop:true,core:q=>-Math.max(0,q-z)*tip-.5,at:[x,y],r});if(part)parts.push(part);
  }
  function wall({rows,loop,core,at:middle,r:girth}){
    const id=total++,n=rows.length,S=(i,q)=>hash(i,q,s0+id*131);
    // Joints: blocks of very uneven width. Every few of them the rock steps back or forward as a buttress.
    const blocks=[];let m=0;
    while(m<n-(loop?0:1)){let l=Math.max(1,Math.round(joint*(.38+1.25*S(blocks.length,1)**1.3)/1));if(m+l>n-(loop?1:2)-1)l=(loop?n:n-1)-m;blocks.push({a:m,b:m+l});m+=l;}
    if(blocks.length<(loop?3:1))return null;
    const row=i=>rows[loop?(i+n)%n:clamp(i,0,n-1)];
    blocks.forEach((b,i)=>{
      const seen=[];for(let q=b.a;q<=b.b;q++)seen.push(row(q));
      b.seen=seen;b.foot=Math.min(...seen.map(p=>p.foot));b.top=seen.reduce((s,p)=>s+p.top,0)/seen.length;
      const mid=row((b.a+b.b)>>1),l=Math.hypot(...[0,1].map(k=>seen.reduce((s,p)=>s+(k?p.v:p.u),0)))||1;b.u=seen.reduce((s,p)=>s+p.u,0)/l;b.v=seen.reduce((s,p)=>s+p.v,0)/l;b.mid=mid;
      const tall=b.top-b.foot,big=noise(mid.x*.062+3,mid.y*.062,s0+7),lobe=noise(mid.x*.17,mid.y*.17+5,s0+9);
      // Great buttresses, lesser ones on them, and gullies let in between.
      b.lobe=smooth(big*.62+lobe*.42,.26,.70)*smooth(tall,3,12);b.out=core?bold*(S(i,2)-.3)*girth*.45:bold*(b.lobe*3.6+(S(i,2)-.35)*1.1*smooth(tall,2,8));b.pull=0;
      // The crown is never one line: what is left of it stands in stumps.
      b.rise=crown*smooth(tall,4,10)*((S(i,3)-.5)*1.5+(S(i,4)>.8&&b.lobe>.45?1.4+1.4*S(i,10):0)-(S(i,5)>.66?(1.4+4.2*S(i,6))*(.35+.65*b.lobe):0));
      b.sink=!loop&&(i===0||i===blocks.length-1)||!!o.gaps?.some(([x,y,r])=>seen.some(p=>Math.hypot(p.x+b.u*p.f*.6-x,p.y+b.v*p.f*.6-y)<r));
      b.crack=.4+.9*S(i,7)**1.5*bold+(S(i,8)>.78?1.9*bold*smooth(tall,6,13):0);
      b.tilt=(S(i,9)-.5)*.34;
    });
    const low=Math.min(...blocks.map(b=>b.foot))-1.8,high=Math.max(...blocks.map(b=>b.top+Math.max(0,b.rise)))+.5;
    const shift=p=>lean(p.x,p.y),lo=Math.min(...rows.map(shift)),hi=Math.max(...rows.map(shift));
    const courses=beds.filter(b=>b.b+hi>low&&b.a+lo<high);
    // Where the hill itself stands at height z, measured out along the normal.
    const face=(b,z)=>{let s=-9;for(const p of b.seen){let t=Math.max(p.f,.5)+1.2;while(t>-p.t-1.5&&at(p.x+b.u*t,p.y+b.v*t)<z)t-=.35;s=Math.max(s,t);}return s;};
    for(const b of blocks){
      const memo=new Map(),pack=new Map(),c=lean(b.mid.x,b.mid.y);
      b.at=core??(z=>{const k=Math.round(z*2);if(!memo.has(k))memo.set(k,face(b,Math.max(z,b.foot+.7)));return memo.get(k);});
      // A pack of beds goes up as one plumb face and ends in a ledge.
      for(const r of courses)if(!pack.has(r.pack))pack.set(r.pack,b.at(Math.max(r.a+c,b.foot+.7)));
      b.pack=pack;
    }
    const offset=(b,bi,r,z,where)=>{ // metres out of the line for one course of one block
      const hill=b.at(z),base=lerp(hill,b.pack.get(r.pack)??hill,.86),t=clamp((z-b.foot)/Math.max(1,b.top-b.foot));
      // Each pack of beds is set back from the one below it, never by the same step.
      const step=(hash(r.pack,61,s0)-.5+(noise(b.mid.x*.13+r.pack*7,b.mid.y*.13,s0+31)-.5)*1.5)*(core?Math.min(1,girth*.22):1);
      let out=.45+b.out*lerp(1.12,.36+.3*b.lobe,smooth(t,.08,1))+step*.85*bold+r.out*bold*(.75+.5*S(bi*41+r.i,12))+(S(bi*17+r.i,13)-.5)*.16*bold;
      if(S(bi*23+(r.i>>2),14)>.88)out-=.9*bold;                         // some blocks have gone already
      if(!r.soft&&S(bi*29+r.i,15)>.94)out+=.45*bold;                    // and one is about to
      out+=(where-.5)*(b.b-b.a)*b.tilt-Math.pow(Math.abs(where*2-1),5)*(.16+.3*S(bi*19+(r.i>>1),18)); // corners weather first
      if(notch){const k=smooth(z,notch[0]-.5,notch[0]+.4)*(1-smooth(z,notch[1]-.7,notch[1]));out-=k*notch[2]*(.55+.9*noise(b.mid.x*.16,b.mid.y*.16,s0+21));}
      return Math.max(hill+.12,base+Math.max(.1,out)-b.pull);
    };
    const build=()=>{
      const columns=[],owner=[];
      const column=(p,b,bi,where,crack)=>{
        const c=shift(p),ring=[],top=Math.max(b.foot+.5,b.top+b.rise),put=(s,z)=>ring.push([p.x+b.u*s,p.y+b.v*s,z]);
        if(b.sink&&!core){const x=p.x-b.u*(b.mid.t+1.2),y=p.y-b.v*(b.mid.t+1.2),z=Math.min(b.foot,at(x,y))-3;for(let i=0;i<courses.length*2+5;i++)ring.push([x,y,z]);columns.push(ring);owner.push(bi);return;}
        const bottom=b.foot-1.5;let last=0;
        put(offset(b,bi,courses[0],b.foot+.2,where)-.2,bottom);
        for(const r of courses){
          const a=clamp(r.a+c,bottom,top),z=clamp(r.b+c,bottom,top),mid=(r.a+r.b)/2+c;
          const s=mid>=top?last:offset(b,bi,r,clamp(mid,b.foot+.2,top),where)-(crack?crack*(r.soft?.5:.35+.9*S(bi*31+r.i,16)):0),round=r.soft?0:.10+.12*S(bi*37+r.i,17);
          put(s-round*.4,a);put(s-round,z);last=s-round;
        }
        // Over the crown and down behind the edge of the hill.
        if(core){const [cx,cy]=middle,to=(t,z)=>{const q=ring.at(-1);ring.push([lerp(q[0],cx,t),lerp(q[1],cy,t),z]);};
          to(.38,top+(noise(p.x*.6,p.y*.6,s0)-.35)*.8);to(.55,b.top+(noise(p.x*.5+9,p.y*.5,s0)-.5)*1.1);ring.push([cx,cy,b.top+.1]);ring.push([cx,cy,b.top-.6]);ring.push([cx,cy,bottom]);columns.push(ring);owner.push(bi);return;}
        const back=Math.min(last-1,-b.mid.t);
        put(lerp(last,back,.45),top+(noise(p.x*.6,p.y*.6,s0)-.5)*.5-(crack?.3:0));put(back-.6,Math.min(top,at(p.x+b.u*(back-.6),p.y+b.v*(back-.6)))-.35);put(back-2,b.top-2.2);put(back-2,bottom);
        columns.push(ring);owner.push(bi);
      };
      blocks.forEach((b,bi)=>{
        const next=blocks[(bi+1)%blocks.length],len=b.b-b.a,along=t=>{const q=b.a+t*len,i=Math.floor(q),f=q-i,A=row(i),B=row(i+1);return {x:lerp(A.x,B.x,f),y:lerp(A.y,B.y,f)};};
        const e=Math.min(.16/len,.12),cuts=len<1.6?[e,1-e]:len<3.6?[e,.25+S(bi,21)*.12,.65+S(bi,22)*.12,1-e]:[e,.18+S(bi,21)*.08,.5+(S(bi,23)-.5)*.2,.74+S(bi,22)*.08,1-e];
        if(!bi&&!loop)column(along(0),b,bi,0,.2);
        for(const t of cuts)column(along(t),b,bi,t,0);
        if(bi<blocks.length-1||loop){const low=b.sink||!next.sink&&b.top<=next.top;column(along(1),low?b:next,low?bi:(bi+1)%blocks.length,.5,Math.max(b.crack,.3));}
        else column(along(1),b,bi,1,.2);
      });
      const ring=columns[0].length;
      return {ring,count:columns.length,...(loop&&{wrap:true}),points:columns.flat(2).map(cm),owner};
    };
    // Whoever walks below or above keeps the ground; the rock steps back for them.
    for(let tries=0;tries<26;tries++){
      const {owner,...part}=build(),bad=new Map(),cells=new Map();
      const hit=(u,crown)=>{for(const i of [owner[u],owner[(u+1)%part.count]]){const e=bad.get(i)??bad.set(i,[0,0]).get(i);e[crown?1:0]++;}};
      for(let u=0;u<(loop?part.count:part.count-1);u++)for(let r=0;r<part.ring;r++){
        const q=[[u,r],[(u+1)%part.count,r],[u,(r+1)%part.ring],[(u+1)%part.count,(r+1)%part.ring]].map(([a,b])=>{const i=(a*part.ring+b)*3;return [part.points[i]/100,part.points[i+1]/100,part.points[i+2]/100];});
        const xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),zs=q.map(p=>p[2]),crown=r>=part.ring-5;
        for(let j=Math.floor((Math.min(...ys)-land.oy-1e-6)/land.cell);j<=(Math.max(...ys)-land.oy+1e-6)/land.cell;j++)for(let i=Math.floor((Math.min(...xs)-land.ox-1e-6)/land.cell);i<=(Math.max(...xs)-land.ox+1e-6)/land.cell;i++){
          if(i<0||j<0||i>=land.w||j>=land.h){hit(u,crown);continue;}
          const k=j*land.w+i;if(!held[k])continue;const c=cells.get(k)??cells.set(k,{lo:1e9,hi:-1e9,us:new Map()}).get(k);
          c.lo=Math.min(c.lo,...zs);c.hi=Math.max(c.hi,...zs);c.us.set(u,(c.us.get(u)??true)&&crown);
        }
      }
      for(const [k,c] of cells){const j=(k/land.w)|0,g=[k+j,k+j+1,k+j+land.nx,k+j+land.nx+1].map(v=>land.z[v]);
        if(!hard[k]&&Math.max(...g)-Math.min(...g)>1.3)continue; // nobody walks on that
        if(c.hi<(hard[k]?Math.min(...g)-.05:Math.max(...g)+.08)||c.lo>Math.max(...g)+2.3)continue;for(const [u,crown] of c.us){hit(u,crown);if(process.env.WALL)blocks[owner[u]].why=`${(land.ox+(k%land.w+.5)*land.cell).toFixed(0)},${(land.oy+(j+.5)*land.cell).toFixed(0)} 땅 ${Math.min(...g).toFixed(1)}~${Math.max(...g).toFixed(1)} 바위 ${c.lo.toFixed(1)}~${c.hi.toFixed(1)} ${crown?'마루':'면'}${hard[k]?' 굳음':''}`;}}
      if(!bad.size){
        blocks.forEach((b,bi)=>{if(b.sink)return;const p=b.mid,s=b.at(b.foot+.7);feet.push({x:p.x+b.u*(s+1),y:p.y+b.v*(s+1),u:b.u,v:b.v,z:b.foot,tall:b.top-b.foot});});
        const kept=blocks.filter(b=>!b.sink).length;if(kept<blocks.length*.6&&n>12)log(`바위벽 ${o.id} (${rows[0].x.toFixed(0)}, ${rows[0].y.toFixed(0)}) ${n} m: ${blocks.length}덩이 가운데 ${kept}만 섰습니다`+(process.env.WALL?blocks.filter(b=>b.sink&&b.why).map(b=>'\n   '+b.why).join(''):''));
        return kept?part:null;
      }
      for(const [i,[face,crown]] of bad){const b=blocks[i];if(face){b.pull+=.4;b.faced=(b.faced??0)+1;}if(crown){b.rise=Math.min(b.rise,.3)-.45;b.crowned=(b.crowned??0)+1;}if((b.faced??0)>8||(b.crowned??0)>9)b.sink=true;}
    }
    log(`! ${o.id}: (${rows[0].x.toFixed(0)}, ${rows[0].y.toFixed(0)}) ${n} m 벽이 지킬 바닥과 부딪힙니다`);return null;
  }
  // What has come down lies below, big ones farthest.
  const lie=[];
  if(talus)for(const [i,f] of feet.entries()){
    const many=Math.round(talus*(1.2+3.4*hash(i,31,s0)**2)*smooth(f.tall,3,14)+.2);
    for(let q=0;q<many;q++){
      const far=.2+3.8*hash(i*7+q,32,s0),side=(hash(i*7+q,33,s0)-.5)*5,x=f.x+f.u*far-f.v*side,y=f.y+f.v*far+f.u*side,r=(.35+1.05*hash(i*7+q,34,s0)**2.2)*(1+.16*far)*(o.rubble??1);
      if(!inside(x,y,3)||land.sample(land.way,x,y)<r+1.1||land.slopeAt(x,y)>38||lie.some(p=>Math.hypot(p[0]-x,p[1]-y)<(p[2]+r)*.72))continue;
      let blocked=false;for(let a=-r-1;a<=r+1;a+=land.cell)for(let b=-r-1;b<=r+1;b+=land.cell){const k=cellOf(x+a,y+b);if(k<0||held[k])blocked=true;}
      if(blocked)continue;lie.push([x,y,r]);rocks.push(blockOf(x,y,at(x,y),r,s0+i*7+q));
    }
  }
  if(!parts.length)log(`! ${o.id}: 이 높이에 선 벽이 없습니다.`);
  const bodies=[];const pack=(id,list,extra)=>{for(let i=0;i<list.length;i+=400)bodies.push(skin(id+(i?'-'+i/400:''),list.slice(i,i+400),extra));};
  if(parts.length)pack(o.id,parts,o.material&&{visualMaterial:o.material});if(rocks.length)pack(o.id+'-talus',rocks,o.material&&{visualMaterial:o.material});
  return {bodies,feet,rocks:lie};
}
/** Beds that come up through a planed floor: long low scarps, all of one strike, one side broken, the other sloping back into the ground. */
export function reefsOf({id,strike=20,gap=3.4,size=[.25,.8],where=()=>1,sweep=.35,keep=1.0},land,held,seed){
  const s0=(seed+seedOf(id))%99991,a=strike*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux,parts=[],R=Math.hypot(land.w,land.h)*land.cell/2,mx=land.ox+land.w*land.cell/2,my=land.oy+land.h*land.cell/2;
  const cellAt=(x,y)=>{const i=Math.floor((x-land.ox)/land.cell),j=Math.floor((y-land.oy)/land.cell);return i<2||j<2||i>=land.w-2||j>=land.h-2?-1:j*land.w+i;};
  const clear=k=>{for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(held[k+j*land.w+i]!==0)return false;return true;};
  for(let row=-Math.ceil(R/gap);row<=R/gap;row++){
    let run=[];const flush=()=>{if(run.length>3)parts.push(slab(run,row));run=[];};
    const side=row*gap+(hash(row,1,s0)-.5)*gap*.7;
    for(let q=-R;q<=R;q+=.9){
      const bend=(fbm(q*.03+row*.05,row*.11,2,s0)-.5)*2*sweep*14,x=mx+ux*q+vx*(side+bend),y=my+uy*q+vy*(side+bend),k=cellAt(x,y);
      const mass=noise(q*.11,row*1.7,s0+3)*.7+noise(q*.41,row*2.3,s0+5)*.3,high=lerp(...size,smooth(mass,.42,.85))*(.7+.6*hash(row,2,s0));
      const good=k>=0&&clear(k)&&mass>.40&&land.slopeAt(x,y)<26&&land.sample(land.way,x,y)>keep&&hash(row*7+Math.floor(q/7),3,s0)<where(x,y,land.at(x,y));
      if(good&&hash(Math.round(q*10),row,s0+9)>.05)run.push([x,y,land.at(x,y),high]);else flush();
    }
    flush();
  }
  function slab(run,row){
    const points=[],n=run.length;let set=0;
    run.forEach(([x,y,z,high],i)=>{
      const end=Math.min(i,n-1-i),h=high*smooth(end,-.6,1.6)+.02;if(hash(i,row,s0+13)>.62)set=(hash(i,row,s0+15)-.5)*.55;
      const wide=high*(2.2+1.6*hash(row,4,s0)),jag=set+(hash(i,row,s0+17)-.5)*.22,put=(s,up)=>{const px=x+vx*s,py=y+vy*s;points.push(cm(px),cm(py),cm(up));};
      const back=z+Math.min(0,land.at(x-vx*wide,y-vy*wide)-z);
      put(jag+.10,z-.55);put(jag+.05,z+h*.35);put(jag+.12*h,z+h*.42);put(jag-.02,z+h);put(jag-wide*.45,z+h*.66);put(jag-wide,back-.12);put(jag-wide,back-.55);
    });
    return {ring:7,count:n,points};
  }
  return parts;
}
/** One fallen block: a leaning six-sided slab with its corners knocked off. */
export function blockOf(x,y,z,r,seed,{tall=.8,deep=.35}={}){
  const h=(q,s=0)=>hash(q,s,seed),yaw=h(1)*6.283,lx=(h(2)-.5)*.7,ly=(h(3)-.5)*.7,flat=.55+.5*h(4),rows=[[-deep*r-.2,.86],[.08*r,1.04],[r*tall*(.62+.3*h(5)),.94],[r*tall*(.9+.35*h(6)),.62]],points=[];
  for(let q=0;q<6;q++)for(const row of [...rows,null]){
    if(!row){const t=rows[3];points.push(cm(x),cm(y),cm(z+t[0]+.02));continue;}
    const [up,wide]=row,a=yaw+(q+(h(10+q)-.5)*.6)*1.0472,k=wide*r*(.82+.36*h(20+q)),px=Math.cos(a)*k,py=Math.sin(a)*k*flat;
    points.push(cm(x+px+lx*up*.5),cm(y+py+ly*up*.5),cm(z+up+(up>.1?px*lx*.5+py*ly*.5:0)));
  }
  // The ring runs up the outside and closes down the middle axis.
  const out=[];for(let q=0;q<6;q++){for(let k=0;k<5;k++)out.push(...points.slice((q*5+k)*3,(q*5+k)*3+3));out.push(cm(x),cm(y),cm(z-deep*r-.2));}
  return {ring:6,count:6,wrap:true,points:out};
}
export function skin(id,parts,extra={}){
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(const {points} of parts)for(let i=0;i<points.length;i++){lo[i%3]=Math.min(lo[i%3],points[i]/100);hi[i%3]=Math.max(hi[i%3],points[i]/100);}
  const r2=v=>Math.round(v*100)/100,center=lo.map((v,i)=>r2((v+hi[i])/2)),half=hi.map((v,i)=>r2((v-lo[i])/2));
  return {version:1,id,step:.5,embed:true,ops:[],domain:[lo.map(v=>r2(v-1)),hi.map(v=>r2(v+1))],base:{shape:'skin',center,half,parts},...extra};
}
export const facesOf=body=>meshTerrainBody(body).length;

// What the dead and the spirits are given: bier, banners, guardian posts,
// bound wood, altar, bells and the small lights beside them.
import {add,clamp,cross,curve,dot,fbm,frame,len,lerp,mix,mul,Model,noise,Rays,rng,round,smooth,square,sub,sweep,TAU,unit} from '../../map-m1/hero/kit.mjs';
import {dress,granite,rock} from '../../map-m1/hero/stones.mjs';
import {MeshoptSimplifier,log,old,plank,pole,reduce,rings,rope,tone} from '../../map-m1/hero/timber.mjs';
import {largest,meshField,smax,smin} from '../../map-m1/hero/sdf.mjs';
import {strip} from '../../map-m1/hero/tree-dress.mjs';
import {heap} from '../../map-m1/hero/shrine.mjs';

// ------------------------------------------------------------ brush writing
// Strokes on a 100 x 100 sheet, y down. h level, v upright, p falls left to a
// point, n falls right and swells, d dot, k ends in a hook.
export const signs={
  天:'h20,16 80,13|h8,46 92,42|p49,16 48,46 34,74 8,95|n50,46 66,74 94,93',
  下:'h6,16 94,12|v48,14 48,97|d56,38 76,56',
  大:'h8,38 92,34|p50,6 49,40 34,70 8,94|n50,38 66,70 94,92',
  將:'v10,14 10,42 34,41|h4,60 34,58|p14,60 13,78 4,94|v36,5 36,97|p62,3 56,20 45,35|p58,16 88,13 75,38 49,55|d60,25 68,32|d56,35 65,42|h44,62 98,58|k80,46 80,94 67,85|d54,71 64,82',
  軍:'d10,9 7,28|k10,12 93,9 83,28|h27,28 74,26|v24,38 26,68|v24,38 78,36 75,68|h27,52 74,51|h27,67 74,66|h5,81 96,78|v50,16 50,99',
  地:'h3,38 38,34|v21,11 21,74|h3,80 41,65|k43,47 87,33 84,68 71,61|v63,9 63,74|k51,26 50,82 62,90 93,87 95,68',
  女:'n42,5 25,52 80,94|p69,30 54,66 12,95|h3,42 97,36',
  空:'d47,1 55,12|d12,16 8,32|k12,19 92,16 82,32|p38,24 32,36 16,46|n60,22 63,37 86,41|h23,57 79,54|v50,57 50,90|h7,93 95,90',
  手:'p75,3 52,12 23,16|h17,34 83,31|h5,56 97,52|k50,12 54,54 51,95 35,84',
  來:'h14,21 86,18|p32,25 26,40 11,54|d30,37 43,51|p73,23 66,38 56,50|d70,37 88,52|v50,3 50,99|p47,53 32,76 3,93|n53,53 70,76 97,91',
  去:'h21,24 81,21|v50,3 50,47|h5,49 97,45|p46,51 21,84|h21,84 74,80|d63,64 86,95',
  靑:'h23,14 79,12|h28,27 74,25|v50,2 50,40|h5,41 97,38|p28,50 28,76 17,98|k28,50 77,48 76,95 63,88|h30,64 74,63|h30,78 74,77',
  山:'v50,5 50,87|v14,42 14,89|h14,88 87,86|v87,40 87,94',
  白:'p57,1 48,13 35,25|v21,26 24,96|v21,27 81,24 78,96|h25,58 77,56|h25,91 77,89',
  雲:'h23,6 79,4|d10,16 6,31|k10,18 95,15 84,31|v50,6 50,43|d24,25 37,30|d22,36 36,41|d64,24 78,29|d63,35 79,40|h23,55 77,53|h5,69 97,66|p46,70 25,91|h25,91 77,87|d65,76 87,97',
  人:'p53,7 50,38 36,66 6,93|n50,35 62,62 95,91',
  學:'v12,7 13,40|h13,17 28,16|h13,29 28,28|v88,7 87,40|h72,16 87,17|h72,28 87,29|p61,3 39,20|d40,5 61,20|p61,21 37,39|d39,22 63,39|d8,44 4,58|k8,46 95,44 85,58|p28,61 73,59 52,73|k50,71 55,84 50,98 35,92|h7,82 95,79',
  生:'p31,5 24,26 7,43|h24,27 85,24|h19,57 83,54|v52,4 52,92|h3,95 98,92',
  府:'d47,1 56,11|h15,16 95,13|p18,16 17,58 3,97|p41,27 34,44 21,61|v32,47 32,97|h46,47 97,44|k79,25 79,93 64,84|d51,60 63,75',
  君:'v21,12 77,9 74,43|h3,28 97,24|h22,44 74,42|p46,10 38,46 7,89|v32,62 34,96|v32,62 81,60 78,95|h34,91 77,89',
  之:'d43,3 57,14|p17,32 77,28 46,58 11,84|n13,80 42,83 96,94',
  柩:'h3,32 43,29|v24,5 24,97|p23,34 15,56 2,73|d26,43 40,59|h48,14 96,12|p69,23 63,37 53,48|p66,33 87,31 73,60 53,80|n70,53 80,68 93,79|v49,13 49,92|h49,91 97,89',
};
const weight={h:[.90,.62,.60,.66,1.0,.55],v:[1.0,.80,.74,.76,.84,.55],p:[1.0,.86,.76,.56,.32,.06],n:[.34,.58,.82,1.12,1.34,.12],d:[.26,.80,1.16,1.24,.90,.24],k:[.95,.74,.72,.80,1.02,.08]};
// One list of quads per stroke, each corner in 0..1 across and down the sheet.
export function brush(sign,{pen=.078,step=.17}={}){
  return signs[sign].split('|').map(s=>{
    const w=weight[s[0]],pts=s.slice(1).split(' ').map(p=>[...p.split(',').map(v=>v/100),0]),line=s[0]==='h'||s[0]==='v'?pts.flatMap((p,i)=>i&&i<pts.length-1?[mix(pts[i-1],p,.93),mix(p,pts[i+1],.07)]:[p]):pts,long=pts.reduce((l,p,i)=>i?l+len(sub(p,pts[i-1])):0,0),path=curve(line,Math.min(step,long/(3*(pts.length-1)))),n=path.length-1;
    const rail=path.map((p,i)=>{const d=unit(sub(path[Math.min(n,i+1)],path[Math.max(0,i-1)])),t=i/n*5,k=Math.min(4,t|0),r=pen/2*lerp(w[k],w[k+1],t-k);return [[p[0]+d[1]*r,p[1]-d[0]*r],[p[0]-d[1]*r,p[1]+d[0]*r]];});
    return rail.slice(1).map((b,i)=>[rail[i][0],rail[i][1],b[1],b[0]]);
  });
}

// ------------------------------------------------------------ cloth and cord
// Rows of the crockery atlas (HR_onggi), v from the top of the picture.
const ware={jar:[.03,.46],lid:[.506,.572],white:[.582,.628],iron:[.637,.683],brass:[.691,.708],gourd:[.715,.761],wax:[.968,.985]};
const sway=m=>{const p=m.part('HR_strip');p.extra._SWAY??={data:[],type:'VEC3'};return p.extra._SWAY.data;};
// Wide cloth: a grid in rest, `rows` lists metres below the knot, `at(u,s)` its
// place. Gives back a point on the finished grid, so that writing lies on it.
export function sheet(m,at,{cols=4,rows,dye,phase=0,twist=.05,slack=.5,share=u=>1,trim=u=>1}){
  const data=sway(m),grid=rows.map(s=>Array.from({length:cols+1},(_,i)=>at(i/cols,s*trim(i/cols)))),ids=grid.map((row,j)=>row.map((p,i)=>{
    const e=(a,b)=>grid[clamp(a,0,rows.length-1)][clamp(b,0,cols)],n=unit(cross(sub(e(j+1,i),e(j-1,i)),sub(e(j,i+1),e(j,i-1))));
    const l=rows[j]*trim(i/cols);data.push(l,phase+twist*i/cols,slack*share(i/cols));return m.vertex('HR_strip',p,n,[(p[0]+p[2])/.55+phase,l/.55],dye(i/cols,l));}));
  for(let j=1;j<rows.length;j++)for(let i=0;i<cols;i++)m.face('HR_strip',ids[j-1][i],ids[j][i],ids[j][i+1],ids[j-1][i+1]);
  return (u,s)=>{let j=0;while(j<rows.length-2&&s>rows[j+1])j++;const i=Math.min(cols-1,Math.max(0,u*cols|0)),a=u*cols-i,b=(s-rows[j])/(rows[j+1]-rows[j]),f=k=>mix(grid[k][i],grid[k][i+1],a);
    return {p:mix(f(j),f(j+1),b),n:unit(cross(sub(grid[j+1][i],grid[j][i]),sub(grid[j][i+1],grid[j][i]))),sway:[s,phase+twist*u,slack*share(u)]};};
}
// A column of brush writing on such a cloth, seen from both sides.
function write(m,on,text,{from,to,width,height,colour,through=.6,ground,lift=.0028,q}){
  const data=sway(m),pitch=(to-from)/text.length,put=(u,s,o,c)=>{const {p,n,sway:w}=on(u,s);data.push(...w);return m.vertex('HR_strip',add(p,n,o*lift),mul(n,o),[p[0]*3,s*3],c);};
  [...text].forEach((sign,i)=>{
    const lean=q.in(-.05,.05),dx=q.in(-.03,.03),dy=q.in(-.02,.02),w=width*q.in(.94,1.05);
    for(const [k,quads] of brush(sign,{pen:.088}).entries()){const wet=lerp(1,.62,noise(k*1.7,i*3.1,4)**2);
      for(const f of quads)for(const o of [1,-1]){const c=mix(ground,colour,(o>0?1:through)*wet),ids=f.map(([a,b])=>put(.5+dx+(a-.5+lean*(b-.5))*w,from+(i+.5+dy+(b-.5)*height/pitch)*pitch,o,c));m.face('HR_strip',...(o>0?ids:ids.toReversed()));}}
  });
}
// Twisted cord, cheap: `sides` corners, no strands.
const cord=(m,pts,r,{name='HR_weave',sides=4,step=.05,tint=[.8,.74,.62],caps=null}={})=>{const seed=pts[0][0]*7+pts[0][1]*3;return sweep(m,name,curve(pts,step),{ring:round(sides),soft:true,size:()=>r,uv:name==='HR_weave'?(u,l)=>[l*1.25+seed,.004+u*.117]:(u,l)=>[u*.05+seed,l*1.8],tint:t=>tint.map(c=>c*(.84+.3*noise(t*20,seed,2))),caps});};
// Turns of cord round anything that `radius(angle)` describes, about the axis d at p.
function lash(m,p,d,radius,r,turns,{pitch=r*1.9,cross:lean=0,from=0,steps=8,...o}={}){
  const [x,y,z]=frame(d),n=Math.ceil(turns*steps),pts=Array.from({length:n+1},(_,i)=>{const a=from+i/steps*TAU,k=radius(a)+r*.7;return add(add(add(p,x,Math.cos(a)*k),z,Math.sin(a)*k),y,(i/n-.5)*pitch*turns+lean*Math.sin(a));});
  return cord(m,pts,r,{step:9,...o});
}

// Rope thrown crosswise over a lower pole along z and an upper one along x; p is where they touch.
function hitch(m,p,low,up,r,o={}){
  for(const s of [-1,1]){const e=[Math.SQRT1_2,0,s*Math.SQRT1_2],a=low*1.41+r,b=up*1.41+r;
    cord(m,[[-a*.5,-2*low-r],[a*.5,-2*low-r],[a,-low],[lerp(a,b,.6),0],[b*.95,up*1.2],[b*.4,2*up+r],[-b*.4,2*up+r],[-b*.95,up*1.2],[-lerp(a,b,.6),0],[-a,-low],[-a*.5,-2*low-r]].map(([u,v])=>add(add(p,e,u),[0,v+s*r*.4,0])),r,{sides:3,step:9,...o});}
}
// Still cloth on a grid, up is du cross dv; `keep` leaves out what has torn away.
function drape(m,at,[nu,nv],{tint,keep=null,name='HR_hemp'}){
  const P=Array.from({length:nv+1},(_,j)=>Array.from({length:nu+1},(_,i)=>at(i/nu,j/nv,i,j))),e=(j,i)=>P[clamp(j,0,nv)][clamp(i,0,nu)],run=l=>{let k=0;return l.map((p,i)=>k+=i?len(sub(p,l[i-1])):0);},U=run(P[nv>>1]),V=run(P.map(r=>r[nu>>1])),ids=new Map();
  const id=(i,j)=>{const k=i*999+j;if(!ids.has(k))ids.set(k,m.vertex(name,P[j][i],unit(cross(sub(e(j+1,i),e(j-1,i)),sub(e(j,i+1),e(j,i-1)))),[U[i]/.55,V[j]/.55],tint(i/nu,j/nv,P[j][i])));return ids.get(k);};
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)for(const [f,a,b] of (i+j)%2?[[[[i,j],[i,j+1],[i+1,j]],.33,.33],[[[i+1,j],[i,j+1],[i+1,j+1]],.67,.67]]:[[[[i,j],[i,j+1],[i+1,j+1]],.33,.67],[[[i,j],[i+1,j+1],[i+1,j]],.67,.33]])if(!keep||keep((i+a)/nu,(j+b)/nv))m.face(name,...f.map(c=>id(...c)));
}
// Dirt over finished colours: f(point, normal) gives [colour, share].
const soil=(m,f)=>{for(const p of m.parts.values())for(let i=0;i<p.position.length;i+=3){const r=f(p.position.slice(i,i+3),p.normal.slice(i,i+3));if(r)mix(p.color.slice(i,i+3),r[0],r[1]).forEach((v,k)=>{p.color[i+k]=v;});}return m;};
const facet=(m,name,a,b,c,uv,tint,up=null)=>{let n=unit(cross(sub(b,a),sub(c,a)));const flip=up&&dot(n,up)<0;if(flip)n=mul(n,-1);const ids=[a,b,c].map((p,i)=>m.vertex(name,p,n,uv[i],Array.isArray(tint[0])?tint[i]:tint));m.face(name,...(flip?ids.toReversed():ids));};
// Three or four narrow blades from one joint of bamboo.
function blades(m,p,d,q,n=4){
  for(let i=0;i<n;i++){const b=unit([d[0]+q.in(-.7,.7),d[1]+q.in(-.5,.35),d[2]+q.in(-.7,.7)]),L=q.in(.13,.21),x=unit(cross(b,[0,1,0])),v=q.in(.62,.95),c=[.50*v,.56*v,.24*v],at=(t,w)=>add(add(add(p,b,t*L),x,w*.013),[0,-t*t*L*.45+Math.abs(w)*.004,0]),g=[at(0,0),at(.35,-1),at(.35,1),at(.7,-.72),at(.7,.72),at(1,0)];
    for(const f of [[0,1,2],[1,3,2],[2,3,4],[3,5,4]])facet(m,'HR_hemp',...f.map(k=>g[k]),f.map(k=>[g[k][0]*2,g[k][2]*2]),f.map(k=>k===5?[.52*v,.44*v,.24*v]:c),[0,1,0]);}
}

// --------------------------------------------------------- funeral banners
// Bamboo cut that morning; `bow` is where the wind has pushed its tip.
function bamboo(m,q,{height,foot=.3,bow,r0=.024,r1=.010,tint=[.80,.84,.50]}){
  const at=y=>{const t=clamp((y+foot)/(height+foot));return [bow[0]*t**2.3+.012*Math.sin(t*9+bow[0]*20),y,bow[1]*t**2.3];},pts=[],size=[],ring=[];
  let y=-foot,k=0;pts.push(at(y));size.push(r0);ring.push(0);
  while(y<height-.10){const l=lerp(.20,.33,smooth(y,0,1.6))*q.in(.9,1.1)*(y>height*.7?.86:1);y=Math.min(height,y+l);const r=lerp(r0,r1,clamp((y+foot)/(height+foot)));
    if(y>=height-.02)break;pts.push(at(y-.013),at(y),at(y+.011));size.push(r*.985,r*1.17,r*.97);ring.push(0,1,0);}
  pts.push(at(height));size.push(r1);ring.push(0);const n=pts.length-1,u0=q();
  sweep(m,'HR_onggi',pts,{ring:round(6),size:t=>size[Math.round(t*n)],uv:(u,l)=>[u0+l*.8,lerp(...ware.gourd,u)],tint:(t,j)=>{const i=Math.round(t*n),v=.80+.34*noise(i*.9,j,3);return mix(mul(tint,v),mul([.50,.42,.28],v),ring[i]*.75+.35*smooth(pts[i][1],.5,0));},caps:{cell:[.5,.74,.02,.004],tint:[.42,.36,.25]}});
  return at;
}
function banner({seed,height,bow,width,length,text,dye,fade,ink,slack=.5,pale=false}){
  const m=new Model(),cloth=new Model(),q=rng(seed),at=bamboo(m,q,{height,bow}),knot=at(height-.13),half=width/2+.05,droop=q.in(-.018,.018),z=.036;
  // The stick is tied across the tip and slung from it by a bridle.
  const stick=u=>[knot[0]+u*half,knot[1]+droop*u-.010*u*u,knot[2]+z];
  pole(m,[stick(-1),stick(0),stick(1)],.0105,.0095,{q,name:'HR_heart',sides:6,step:.3,dark:.8});
  for(const s of [-1,1])cord(m,[at(height-.035),mix(at(height-.035),stick(s*.86),.5),stick(s*.86)].map((p,i)=>add(p,[0,i===1?-.012:0,i?.004:.012])),.0032,{sides:3,step:.2});
  lash(m,add(at(height-.13),[0,0,z*.42]),[0,1,0],a=>.014+.022*Math.abs(Math.sin(a)),.0042,3,{lean:.018,steps:7,sides:3});lash(m,at(height-.035),[0,1,0],()=>.012,.0038,2.5,{steps:6,sides:3});
  // Leaves nobody bothered to strip.
  if(!pale)for(const h of [0,.01,.05,.36,.62,1.05]){const a=q()*TAU;blades(m,at(height-h),unit([Math.cos(a)+bow[0]*2,.25,Math.sin(a)+bow[1]*2]),q,h>.3?3:4);}
  // The top hem is sewn round the stick.
  const wind=q()*TAU,top=u=>stick((u*2-1)*width/(2*half)),shade=(u,s)=>{const w=fbm(u*2.3+seed,s*1.4,seed,3);return mix(dye,fade,clamp(.95*smooth(w,.42,.72)+.25*smooth(s,length-.25,length))).map(c=>c*(.86+.26*noise(u*5,s*2.6,seed)));};
  sweep(m,'HR_hemp',[0,.33,.67,1].map(u=>top(u)),{up:[0,1,0],ring:round(6),size:()=>.0175,uv:(u,l)=>[l/.55,u*.2],tint:t=>shade(t,0).map(c=>c*.86),caps:{cell:[.5,.5,.02,.02]}});
  const rows=Array.from({length:21},(_,i)=>i?.012+(length-.012)*(i/20)**.86:0);
  const on=sheet(cloth,(u,s)=>{const p=top(u),t=s/length,hem=s>length-1e-6?.022*(noise(u*9,seed,1)-.5):0;return [p[0]+(p[0]-knot[0])*-.05*t+.012*Math.sin(t*4+wind),p[1]-s+hem,p[2]+.011*Math.sin(u*TAU*1.1+wind+t*2)*smooth(t,0,.25)+.018*Math.sin(t*5+wind)*t];},{rows,dye:shade,phase:q(),slack});
  write(cloth,on,text,{from:.10,to:length-.12,width:.80,height:Math.min((length-.22)/text.length*.90,width*.92),colour:ink,ground:dye,through:pale?.75:.55,q});
  return {body:m,cloth};
}
const manjang={
  poor:()=>banner({seed:31,height:4.86,bow:[.20,.26],width:.46,length:2.62,text:'空手來空手去',dye:[.86,.95,1.0],fade:[.80,.76,.66],ink:[.050,.048,.052],slack:.50}),
  hills:()=>banner({seed:44,height:4.62,bow:[-.14,.30],width:.43,length:2.42,text:'靑山白雲人',dye:[.90,.92,.88],fade:[.74,.66,.52],ink:[.062,.055,.052],slack:.55}),
  name:()=>banner({seed:57,height:5.26,bow:[.12,.34],width:.54,length:2.96,text:'學生府君之柩',dye:[.46,.070,.052],fade:[.50,.150,.105],ink:[.96,.92,.80],slack:.45,pale:true}),
};

// ------------------------------------------------------------- carved wood
// A meshed field becomes parts: hard edges where the tool turned, and one
// picture for every face. `kind`, `uv`, `tint` look at the place itself.
function skin(m,{position:P,index:I},{kind,uv,tint,paint=()=>0,crease=.74}){
  const p=i=>[P[i*3],P[i*3+1],P[i*3+2]],faces=[],at=new Map(),ids=new Map();
  for(let i=0;i<I.length;i+=3){
    const f=[I[i],I[i+1],I[i+2]],v=f.map(p),n=cross(sub(v[1],v[0]),sub(v[2],v[0]));if(len(n)<1e-11)continue;
    const t={f,v,n,u:unit(n)};for(const k of f)(at.get(k)??at.set(k,[]).get(k)).push(t);faces.push(t);
  }
  for(const t of faces){
    const c=mul(add(add(t.v[0],t.v[1]),t.v[2]),1/3),name=kind(c,t.u),hue=paint(c,t.u);
    m.face(name,...t.f.map((k,j)=>{
      let n=[0,0,0];for(const o of at.get(k))if(dot(o.u,t.u)>crease)n=add(n,o.n);n=unit(n);
      const w=uv(name,t.v[j],t.u,c),key=[k,name,hue,...n.map(v=>Math.round(v*40)),...w.map(v=>Math.round(v*400))].join();
      if(!ids.has(key))ids.set(key,m.vertex(name,t.v[j],n,w,tint(name,t.v[j],n,hue)));return ids.get(key);
    }));
  }
  return m;
}
// Fewer triangles, each zone with its own share: [inside(centre), count, error].
function thin({position,index},zones){
  const lists=zones.map(()=>[]);
  for(let i=0;i<index.length;i+=3){const c=[0,1,2].map(k=>(position[index[i]*3+k]+position[index[i+1]*3+k]+position[index[i+2]*3+k])/3);lists[zones.findIndex(z=>z[0](c))].push(index[i],index[i+1],index[i+2]);}
  const out=lists.flatMap((l,i)=>[...MeshoptSimplifier.simplify(Uint32Array.from(l),position,3,zones[i][1]*3,zones[i][2],['LockBorder','ErrorAbsolute'])[0]]);
  return {position,index:Uint32Array.from(out)};
}
const egg=(x,y,z,a,b,c)=>{const k=Math.hypot(x/a,y/b,z/c),g=Math.hypot(x/a/a,y/b/b,z/c/c);return g?k*(k-1)/g:-Math.min(a,b,c);};
const rod=(x,y,z,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],t=clamp(((x-a[0])*u+(y-a[1])*v+(z-a[2])*w)/(u*u+v*v+w*w));return Math.hypot(x-a[0]-u*t,y-a[1]-v*t,z-a[2]-w*t)-lerp(a[3],b[3],t);};
const block=(x,y,z,a,b,c,r)=>{const u=Math.abs(x)-a+r,v=Math.abs(y)-b+r,w=Math.abs(z)-c+r;return Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-r;};
// Smooth line through rows [y, ...values].
const along=rows=>{const n=rows.length-1;return y=>{let i=0;while(i<n-1&&y>rows[i+1][0])i++;const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(n,i+2)],t=clamp((y-b[0])/(c[0]-b[0]));
  return b.slice(1).map((v,k)=>{const h=c[0]-b[0],m0=(c[k+1]-a[k+1])/(c[0]-a[0])*h,m1=(d[k+1]-v)/(d[0]-b[0])*h,u=t*t,w=u*t;return (2*w-3*u+1)*v+(w-2*u+t)*m0+(3*u-2*w)*c[k+1]+(w-u)*m1;});};};

// A village guardian: one crooked pine trunk. The front is hewn, the back
// keeps its bark. Everything of the face hangs from the eye line.
function jangseung({seed,axis,top,eye,hat=null,brow,eyes,nose,mouth,cheek=0,folds=[],roots=[],split=null,splinter=0,text='',wood='HR_wood',age=0,shade=1,sleep=false,knots=[]}){
  const q=rng(seed),line=along(axis),step=.01,y0=-.34,table=Array.from({length:Math.ceil((top+.2-y0)/step)+2},(_,i)=>line(y0+i*step));
  const at=y=>{const u=clamp((y-y0)/step,0,table.length-1.001),i=u|0,t=u-i,a=table[i],b=table[i+1];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];};
  const chin=eye-.385,cap=hat?eye+.150:9,[ox,oz,OR]=at(eye),edge=(a,y)=>lerp(1.62,2.05,smooth(y,chin-.12,chin+.05))+.34*(noise(y*3.1+seed,a>0?1:7,2)-.5)-1.9*smooth(y,.34,.12)+(hat?2*smooth(y,cap-.06,cap):0);
  const depth=X=>Math.sqrt(Math.max(.0001,((OR-.013)*.985)**2-X*X))*.94,zE=depth(eyes.gap),mid=depth(0),pupil=s=>[eyes.look[0]-s*(eyes.cross??0),eyes.look[1]+s*(eyes.wall??0)];
  const lips=X=>{const x=X-mouth.x;return {x,m:-mouth.y+mouth.curl*x*x+(mouth.skew??0)*x,h:mouth.h*Math.sqrt(Math.max(0,1-(x/mouth.w)**2*.62))};};
  const field=(x,y,z)=>{
    const [cx,cz,R]=at(y),X=x-cx,Z=z-cz,a=Math.atan2(X,Z),r=Math.hypot(X,Z),Y=y-eye,front=Math.abs(a)<edge(a,y),lump=.010*Math.sin(a*2+seed)+.007*Math.sin(a*3+seed*2+y*2.2);
    let d;
    if(!front)d=r-R-lump-.011*(noise(a*4.2+seed,y*5.5,3)-.5)-.007*(noise(a*11,y*13,seed)-.5);
    else{
      // Body: one flat panel, run out above the foot and stopped under the chin.
      d=smax(r-(R-.013)-lump*.6,Z-lerp(R*1.2,R*.70,smooth(y,.14,.40)*smooth(y,chin+.02,chin-.03)),.03);if(y>chin-.05)d=smax(d,Z-R*.93,.05);
      const u=(y+.021*Math.sin(a*5))/.083,v=u-Math.floor(u);d+=.0042*(noise(Math.floor(u)*3.7,Math.floor(a*3.2)*1.9,seed)-.5)+.0026*(1-(2*v-1)**2); // the adze
    }
    for(const [ka,ky,kr,kl] of knots){const c=Math.sin(ka),e=Math.cos(ka);d=smin(d,Math.max(rod(X,y,Z,[c*R*.6,ky-.02,e*R*.6,kr*1.25],[c*(R+kl),ky+kl*.4,e*(R+kl),kr]),X*c+Z*e-(R+kl)),.02);}
    if(y>chin-.16&&Z>-.08&&y<cap+.02){
      d=smin(d,egg(X-mouth.x*.6,Y+.352,Z-mid+.052,.098,.050,.064),.025);
      if(cheek)for(const s of [-1,1])d=smin(d,egg(X-s*.104,Y+.140,Z-depth(.104)+.030,.050,.046,.046)-cheek*.010,.018);
      for(const f of folds)for(const s of [-1,1])for(let i=1;i<f.length;i++)d=smax(d,.0065-rod(X,Y,Z,[s*f[i-1][0],f[i-1][1],depth(f[i-1][0])+.004,0],[s*f[i][0],f[i][1],depth(f[i][0])+.004,0]),.006);
      for(const s of [1,-1]){
        const ex=X-s*eyes.gap,ey=Y-(eyes.dy??0)*s,R1=eyes.r*(s>0?1:eyes.odd??.94),zz=Z-zE+R1*.24+.10*s*ex;
        if(Math.hypot(ex,ey)>R1+.05)continue;
        d=smax(d,-egg(ex,ey,zz-.030,R1+.026,R1+.022,.034),.014);
        const ball=Math.hypot(ex,ey,zz)-R1;
        if(sleep){// The lid has come down over the ball and left one slit.
          const slit=ey+R1*.40-ex*ex*3.4;d=smin(d,ball+.004,.003);d=smin(d,Math.max(ball-.007,-slit),.003);
          d=smax(d,.0045-Math.max(Math.abs(slit+.003),ball-.02),.002);
        }else{
          const [px,py]=pupil(s);d=smin(d,smax(ball,Math.min(eyes.pupil-Math.hypot(ex-px,ey-py),R1*.74-zz),.003),.004);
          d=smin(d,Math.hypot(Math.hypot(ex,ey*1.03)-R1-.003,zz-.020)-(ey>0?.0145:.0095),.007);
        }
      }
      for(const s of [-1,1]){const b=brow.map(([u,v,w,k])=>[s*u,v+(s>0?0:brow.odd??-.006),depth(u)+w,k]);for(let i=1;i<b.length;i++)d=smin(d,rod(X,Y,Z,b[i-1],b[i]),.014);}
      const nx=X-nose.x*(-Y*6),tip=nose.drop;
      d=smin(d,rod(nx,Y,Z,[0,.036,mid-.012,.024],[0,-tip*.55,mid+.018,.030]),.018);d=smin(d,rod(nx,Y,Z,[0,-tip*.5,mid+.014,.030],[0,-tip,mid+nose.out,nose.r]),.014);
      for(const s of [-1,1]){d=smin(d,egg(nx-s*nose.wing,Y+tip+.012,Z-mid-.010,.036,.031,.036),.012);d=smax(d,.0145-Math.hypot(nx-s*nose.wing*.60,(Y+tip+nose.r*.80)*.9,Z-mid-nose.out*.62),.006);}
      // Mouth: a rim of lip, a dark cut, square teeth standing in it.
      const {x:mx,m:m0,h}=lips(X),e=Math.max(Math.abs(Y-m0)-h,(Math.abs(mx)-mouth.w)*.9),zM=depth(X)-.004;
      if(e<.06){
        d=smin(d,Math.hypot(Math.max(0,Math.abs(e-.007)-.004),Math.max(0,Z-zM-.012))-.0085+Math.max(0,zM-.05-Z),.006);d=smax(d,-Math.max(e,zM-.042-Z),.004);
        for(const [tx,tw,up,tl] of mouth.teeth){const l=tl*h;d=Math.min(d,Math.max(block(mx-tx,Y-m0-(up?h-l*.5:l*.5-h),Z-zM+.024,tw,l*.62,.026,.006),e-.004));}
      }
    }
    if(Math.abs(Z)<.12&&Math.abs(Y+.02)<.12)for(const s of [-1,1]){d=smin(d,egg(X-s*(R-.004),Y+.025,Z-.005,.026,.062,.036),.010);d=smax(d,-egg(X-s*(R+.024),Y+.020,Z-.014,.014,.036,.019),.006);}
    if(hat){
      // The cap of an office: a band, a low crown that widens upward, a second step behind, stumps of the two wings.
      const c=Math.cos(hat.tilt),s=Math.sin(hat.tilt),X1=X-hat.x,hx=X1*c-(y-cap)*s,hy=X1*s+(y-cap)*c+(hat.nod??0)*Z,H=hat.h,flare=R-.010+.036*smooth(hy,.03,H);
      let crown=smax(Math.hypot(hx,Z*1.03)-R-.012,Math.abs(hy-.020)-.030,.014);
      crown=smin(crown,smax(Math.hypot(Math.max(0,Math.abs(hx)-.07),Math.max(0,Math.abs(Z-.004)-.06))-(flare-.066),Math.abs(hy-H*.5)-H*.5,.016),.006);
      crown=smin(crown,block(hx,hy-H*.62,Z+.085,flare-.040,H*.62+.018,.072,.024),.010);
      for(const s of [-1,1])crown=smin(crown,block(hx-s*(R+.012),hy-.040,Z+.070,.034,.015,.020,.007),.004);
      d=Math.min(smax(d,hy-.02,.004),crown);
    }else{
      d=smax(d,splinter?(y-top+splinter*smooth(X,.15,-.01)-.30*splinter*(noise(X*13+2,Z*11,seed)-.5)-.75*splinter*(noise(X*46,Z*40,seed)-.62))*.55:(y-top)-.16*X+.10*Z+.012*(noise(x*30,1,z*30)-.5),.008);
      for(const [ra,ry,l,up,k] of roots){
        const c=Math.sin(ra),e=Math.cos(ra),a0=[cx+c*R*.35,ry,cz+e*R*.35,k*1.7],a1=[cx+c*R*.86,ry+l*up*.45,cz+e*R*.86,k*1.2],a2=[cx+c*(R*.86+l*.55),ry+l*up,cz+e*(R*.86+l*.55),k];
        d=smin(d,Math.max(Math.min(rod(x,y,z,a0,a1),rod(x,y,z,a1,a2)),(x-a2[0])*c*.6+(z-a2[2])*e*.6+(y-a2[1])*.8),.030);
      }
    }
    return split?smax(d,split(X,y,Z),.003):d;
  };
  const gone=v=>{if(!split)return -1;const [cx,cz]=at(v[1]);return split(v[0]-cx,v[1],v[2]-cz);};
  const raw=largest(meshField(field,()=>[0],[[-.27,-.30,-.26],[.27,top+.17,.36]],.009),1),mesh=thin(raw,[[c=>c[1]>chin-.10,3700,.0032],[()=>true,900,.007]]),m=new Model(),shift=[q(),q()];
  skin(m,mesh,{crease:.48,
    kind:(c,n)=>{const [cx,cz]=at(c[1]);return Math.abs(Math.atan2(c[0]-cx,c[2]-cz))>edge(c[0]-cx,c[1])-.02&&(hat?c[1]<cap-.03:c[1]<top-.03||Math.abs(n[1])<.7)&&gone(c)<-.012?'HR_pine':n[1]>.72&&c[1]>top-.12?'HR_old':wood;},
    uv:(name,v,n,c)=>{
      const [cx,cz,R]=at(v[1]);
      if(name==='HR_pine'){let a=Math.atan2(v[0]-cx,cz-v[2]);const o=Math.atan2(c[0]-cx,cz-c[2]);if(a-o>Math.PI)a-=TAU;if(o-a>Math.PI)a+=TAU;return [a/TAU*2+shift[0],-v[1]/.75+shift[1]];}
      if(name==='HR_old')return [old[seed%3][0]+(v[0]-cx)/R*.095,old[seed%3][1]+(v[2]-cz)/R*.095];
      const k=wood==='HR_wood'?1/1.35:1/1.05,l=n.map(Math.abs);return l[1]>.86?[v[0]*k+shift[0],v[2]*k+shift[1]]:l[2]>=l[0]*.5?[v[0]*k+shift[0],-v[1]*k+shift[1]]:[v[2]*k+shift[0]+.37,-v[1]*k+shift[1]];
    },
    tint:(name,v,n)=>{
      const [cx,cz]=at(v[1]),X=v[0]-cx,Y=v[1]-eye,w=fbm(v[0]*5+seed,v[1]*2.2,v[2]*5,3),low=smooth(v[1]+(w-.5)*.3,.02,.42),s=X>0?1:-1,open=gone(v);
      let t=name==='HR_pine'?mul([.80,.74,.68],.72+.5*w):name==='HR_old'?tone(.80):mix(mul([.98,.92,.86],.70+.52*w),mul([.80,.82,.84],.78+.45*w),age);
      t=mul(mix(mul([.44,.44,.30],.7+.5*w),t,low),shade);
      if(name==='HR_pine')return t;
      if(age>.6)t=mix(t,mul([.40,.47,.24],.7+.5*w),.70*smooth(fbm(v[0]*7,v[1]*3.2,v[2]*7+4,3)+.10*smooth(n[1],.1,.7)+(open>-.03?.07:0),.53,.66));
      // What rain left of the ink and the red.
      const rain=.55+.45*fbm(v[0]*21,v[1]*9,seed,2),ink=k=>{t=mix(t,[.060,.056,.055],clamp(k*rain*1.25));};
      if(hat&&v[1]>cap-.004)ink(.74);
      if(name!==wood)return t;
      if(v[2]-cz>.05&&open<-.014&&v[1]<cap){
        const [px,py]=pupil(s),{x:mx,m:m0,h}=lips(X),e=Math.max(Math.abs(Y-m0)-h,Math.abs(mx)-mouth.w),hair=Math.min(...brow.map(([a,b,,k],i)=>i?rod(Math.abs(X),Y,0,[brow[i-1][0],brow[i-1][1],0,brow[i-1][3]],[a,b,0,k]):9));
        if(!sleep)ink(1.2*smooth(Math.hypot(X-s*eyes.gap-px,Y-(eyes.dy??0)*s-py),eyes.pupil+.013,eyes.pupil+.002));
        ink(.80*smooth(hair,.012,-.004));
        t=mix(t,t.map((c,i)=>c*[1.0,.52,.40][i]),.75*rain*smooth(e,.024,.012)*smooth(e,-.006,.003));
      }
      return open>-.012?mix(mix([.40,.30,.22],[.66,.53,.40],w).map(c=>c*shade),t,.45*smooth(fbm(v[0]*7,v[1]*3.2,v[2]*7+4,3),.52,.66)):t;
    }});
  if(text){
    // The office of the post, written down the panel; rain has washed the foot of the column.
    const rays=new Rays([m]),size=(chin-.05-.40)/text.length;
    [...text].forEach((sign,i)=>{for(const quads of brush(sign,{pen:.105,step:.34}))for(const f of quads)m.face(wood,...f.map(([u,v])=>{
      const y=chin-.055-(i+v*.90)*size,[cx]=at(y),x=cx+(u-.5)*size*.88,z=.5-rays.hit([x,y,.5],[0,0,-1],.8);
      return m.vertex(wood,[x,y,z+.0026],[0,0,1],[x+shift[0],-y+shift[1]],mix([.42,.38,.34],[.085,.075,.070],smooth(y,.42,.80)*(.75+.25*noise(x*30,y*20,seed))));}));});
  }
  return m;
}
// ---------------------------------------------------------------- the bier
// Folded paper: three whorls of blunt petals, white side out. Paper is the plain cell of HR_relic.
const paper=(a,b)=>[.5625+.052*clamp(a,-1,1),.905+.052*clamp(b,-1,1)];
function flower(m,at,d,r,dye,q,crush=0){
  const [x,y,z]=frame(d),k=q()*9;
  for(const [n,R,h0,h1,spin,v] of [[6,1,-.04,.20,0,1.5],[5,.70,.10,.50,.5,1.75],[3,.40,.22,.72,.2,1.6]])for(let i=0;i<n;i++){
    const a=(i+spin)/n*TAU+k,w=Math.PI/n*1.04,c=1-crush*noise(i*3+n,k,1),big=.88+.24*noise(i*2.3,n,k),P=(o,e,h)=>add(add(add(at,x,Math.cos(a+e)*o*R*r*big),z,Math.sin(a+e)*o*R*r*big),y,h*r*c);
    const g=[P(0,0,h0),P(.74,-w,h1*.62),P(1,-w*.42,h1),P(1.02,w*.42,h1*1.04),P(.74,w,h1*.62)],nor=unit(cross(sub(g[3],g[1]),sub(g[4],g[2]))),up=dot(nor,y)<0?mul(nor,-1):nor,tint=[.50,.86,1,1,.86].map(t=>mul(dye,v*t*(.92+.14*noise(i,n,k))));
    for(const f of R===1?[1,-1]:[1]){const ids=g.map((p,j)=>m.vertex('HR_relic',f>0?p:add(p,up,-.0012),mul(up,f),paper((j?Math.cos(a+[0,-w,-w*.4,w*.4,w][j]):0)*.8*R,(j?Math.sin(a+[0,-w,-w*.4,w*.4,w][j]):0)*.8*R),tint[j]));const flat=dot(cross(sub(g[1],g[0]),sub(g[2],g[0])),up)>0;m.face('HR_relic',...(flat===(f>0)?ids:ids.toReversed()));}
  }
}
// Kkokdu: wooden company for the road, a hand high, their paint nearly gone.
function kkokdu(kind){
  const woman=kind==='woman',limb=(x,y,z,l)=>Math.min(...l.map(([a,b])=>rod(x,y,z,a,b))),ax=v=>Math.abs(v);
  const field=woman?(x,y,z)=>{
    const a=Math.atan2(x,z),t=clamp(y/.125);let d=Math.max((Math.hypot(x,z*1.08)-lerp(.064,.022,t**.75)-.0022*Math.sin(a*9)*(1-t))*.9,-y,y-.128);
    d=smin(d,egg(x,y-.142,z,.036,.030,.029),.007);d=smin(d,rod(ax(x),y,z,[.034,.154,-.002,.014],[.010,.122,.040,.014]),.005);
    d=smin(d,rod(x,y,z,[0,.160,0,.011],[0,.185,0,.012]),.004);d=smin(d,egg(x,y-.206,z-.002,.0265,.0325,.028),.004);
    d=smin(d,egg(x,y-.216,z+.007,.0285,.029,.028),.002);d=Math.min(d,egg(x,y-.196,z+.034,.018,.014,.013),rod(x,y,z,[-.030,.197,-.036,.0032],[.030,.193,-.036,.0032]));
    return Math.min(smin(d,rod(x,y,z,[0,.210,.024,.0035],[0,.199,.029,.0052]),.004),block(x,y+.010,z,.052,.011,.050,.003));
  }:(x,y,z)=>{
    let d=rod(x,y,z,[0,.092,-.052,.031],[0,.096,.044,.031]);d=smin(d,limb(ax(x),y,z,[[[.020,.080,-.056,.014],[.024,.002,-.062,.0115]],[[.020,.080,.046,.014],[.023,.002,.056,.0115]]]),.010);
    d=smin(d,rod(x,y,z,[0,.110,.050,.026],[0,.166,.084,.018]),.012);d=smin(d,rod(x,y,z,[0,.168,.084,.018],[0,.142,.122,.0125]),.006);d=Math.min(d,rod(ax(x),y,z,[.009,.180,.078,.006],[.013,.196,.074,.003]),rod(x,y,z,[0,.104,-.078,.010],[0,.046,-.098,.0075]));
    d=Math.min(d,rod(ax(x),y,z,[.016,.124,-.006,.016],[.040,.076,.012,.0125]));d=Math.min(d,smin(rod(x,y,z,[0,.128,-.010,.026],[0,.172,-.008,.028]),rod(ax(x),y,z,[.031,.176,-.006,.0125],[.013,.146,.044,.011]),.006));
    d=smin(d,egg(x,y-.216,z+.004,.024,.029,.026),.004);d=smin(d,rod(x,y,z,[0,.220,.016,.0035],[0,.210,.023,.0048]),.004);
    return Math.min(d,egg(x,y-.238,z+.004,.046,.0085,.046),rod(x,y,z,[0,.238,-.004,.020],[0,.258,-.005,.013]),block(x,y+.010,z+.004,.048,.011,.096,.003));
  };
  const m=new Model(),mesh=thin(largest(meshField(field,()=>[0],woman?[[-.07,-.026,-.07],[.07,.25,.07]]:[[-.066,-.026,-.12],[.066,.285,.145]],.0056),1),[[()=>true,woman?500:640,.0022]]);
  // Paint: bare wood, coat, skirt or horse, black.
  const hues=woman?[[.92,.80,.62],[.66,.54,.30],[.30,.36,.40],[.085,.078,.075]]:[[.92,.80,.62],[.34,.40,.29],[.74,.68,.58],[.085,.078,.075]];
  const paint=woman?([x,y,z])=>y<0?0:y<.126?2:y<.168&&Math.hypot(x,z)>.013?1:y>.183&&(z<-.006||y>.222+z*.12)?3:0:([x,y,z])=>y<0?0:y>.233?3:z<-.079?3:y>.190&&ax(x)<.05&&z<.04?0:(y>.126&&z<.050&&(z<.026||y<.160)&&Math.hypot(x,z+.006)<.062)||(ax(x)>.029&&y>.066&&z>-.02&&z<.034)?1:y>.118&&z>.03&&z<.080&&ax(x)<.012?3:2;
  skin(m,mesh,{kind:()=>'HR_heart',paint,uv:(_,v,n)=>Math.abs(n[0])>Math.abs(n[2])?[v[2]*2.2,v[1]*2.2]:[v[0]*2.2+.4,v[1]*2.2],tint:(_,v,n,hue)=>mix(hues[hue],hues[0],hue===3?.10:.42*smooth(fbm(v[0]*46,v[1]*40,v[2]*46+hue,2),.46,.70)).map(c=>c*(1.05+.3*noise(v[1]*60,v[0]*60,1))),crease:.6});
  const [ex,ey,ez]=woman?[.0098,.2095,.0268]:[.0092,.2215,.0212];
  for(const s of [-1,1])m.face('HR_heart',...[[-1,-.6],[1,-.6],[1,.6],[-1,.6]].map(([a,b])=>m.vertex('HR_heart',[s*ex+a*.0036,ey+b*.0032,ez+.0016-a*s*.0014],unit([s*.3,0,1]),[.5,.5],[.05,.045,.042])));
  return m;
}
// Raw pine sawn yesterday: the riven faces of HR_weave, turned back on themselves along the board.
const deal=(m,a,b,w,h,up,{q,tint=[.90,.94,1],taper=1}={})=>{const n=Math.max(1,Math.round(len(sub(b,a))/.95)),flip=q()<.5?0:1,v=q.in(.92,1.04),low=q()<.5?.757:.882;sweep(m,'HR_weave',Array.from({length:n+1},(_,i)=>mix(a,b,i/n)),{up,ring:square(.10),soft:false,size:t=>[w/2*lerp(1,taper,t),h/2],uv:(p,l,t)=>[(Math.round(t*n)+flip)%2?.640:.985,low+.108*Math.abs(((p*2+.12)%1)*2-1)],tint:(t,j)=>tint.map(c=>c*v*(.90+.18*noise(t*5,j*.7,w*40))),caps:{name:'HR_log',cell:[.667,.255,.10,.10*h/w],tint:tint.map(c=>c*1.5)}});};

function bier(walked=false){
  const m=new Model(),cloth=new Model(),q=rng(202),o=rng(61),by=.324,bx=.46,ty=1.655,S=[-1,1],white=[.88,.96,1.0],pw=.50,pz=1.12,foot=walked?-.01:.05;
  const straw={tint:[.86,.78,.60]};
  // Two young pines carry everything; four lighter poles are roped across them.
  for(const s of S)pole(m,[[s*(bx+.016),by+.014,-1.84],[s*(bx-.008),by-.008,-.95],[s*(bx+.008),by,.05],[s*(bx-.006),by+.004,.95],[s*(bx+.012),by+.026,1.84]],.053,.045,{q,name:'HR_wood',sides:8,step:.5,dark:1.05});
  for(const z of [-1.24,-.44,.40,1.25]){const e=q.in(.57,.62),f=q.in(.57,.62),d=q.in(-.02,.02);pole(m,[[-e,.401,z-d],[0,.399,z+.008],[f,.401,z+d]],.029,.026,{q,name:'HR_heart',sides:6,step:.6,dark:.84});for(const s of S)hitch(m,[s*bx,.374,z],.05,.028,.0075,straw);}
  for(const [i,x] of [-.30,-.10,.10,.30].entries()){const off=walked&&i===2?.045:0,cut=walked&&i===3?.24:0;plank(m,[x+off*1.2,.441,-1.10+q.in(-.03,.03)],[x-off*.6,.441,1.06-cut+q.in(-.03,.03)],.188,.021,{q,name:'HR_heart',dark:.94,warp:.0012,segments:3});}
  for(const s of S)for(const z of [-.84,.84])pole(m,[[s*bx,by-.02,z],[s*(bx+.022),foot,z*1.03]],.036,.031,{q,name:'HR_wood',sides:6,step:.6,dark:.9});
  // Posts stand in holes in the beams. After a day alone, the right front one has snapped.
  const post=(sx,sz)=>[[sx*bx,by+.02,sz*(pz-.02)],[sx*(bx+.012),.95,sz*(pz-.008)],[sx*pw,1.692,sz*pz]],broken=(sx,sz)=>walked&&sx>0&&sz>0,stub=[bx+.012,.925,pz-.008];
  for(const sx of S)for(const sz of S){
    if(!broken(sx,sz)){pole(m,post(sx,sz),.022,.017,{q,name:'HR_heart',sides:6,step:.4,dark:1.02});lash(m,[sx*(pw+.008),1.655,sz*(pz+.008)],[0,1,0],()=>.036,.0055,3,{steps:7,sides:3,lean:.012,...straw});continue;}
    pole(m,[post(1,1)[0],stub],.022,.020,{q,name:'HR_heart',sides:6,step:.4,dark:1.02});q();
    for(let i=0;i<4;i++){const a=i*1.7+.4,b=[Math.cos(a)*.011,0,Math.sin(a)*.011],l=[.13,.05,.09,.04][i];sweep(m,'HR_wood',[add(stub,b,1).map((v,k)=>k===1?v-.02:v),add(add(stub,b,1.5),[.012*(i-1),l,.010*(i-1)])],{ring:round(3),size:t=>lerp(.012,.0015,t),uv:(u,k)=>[u*.05+i*.2,k],tint:()=>[1.05,.95,.76]});}
  }
  // Rails: ends below, sides above, and one long bowed stick down the middle that also carries the two lights.
  const rail=(a,b,r=.0145)=>pole(m,[a,mix(a,b,.5).map((v,k)=>k===1?v-.008:v),b],r,r*.88,{q,name:'HR_heart',sides:5,step:.6,dark:.96}),low=walked?.965:ty,mid=walked?(ty+low)/2+.03:1.669;
  rail([-pw-.07,1.640,-pz-.033],[pw+.06,1.642,-pz-.033]);rail([-pw-.033,1.669,-pz-.07],[-pw-.033,1.667,pz+.06]);
  rail([-pw-.06,walked?1.700:1.640,pz+.033],[pw+.07,low-(walked?.045:.013),pz+.033]);rail([pw+.033,walked?1.690:1.668,-pz-.06],[pw+.033,low+(walked?-.02:.014),pz+.07]);
  if(walked)lash(m,add(stub,[.010,.035,.016]),[0,1,0],()=>.040,.0055,3.5,{steps:7,sides:3,lean:.02,...straw});
  const ridge=[[0,1.700,-1.37],[.004,1.669,-pz-.03],[-.012,walked?1.60:1.735,0],[.006,mid,pz+.03],[0,mid+(walked?-.02:.032),1.37]],hook=S.map(s=>s<0?[0,1.704,-1.335]:[0,mid+(walked?-.008:.034),1.335]);
  pole(m,ridge,.0155,.0125,{q,name:'HR_wood',sides:6,step:.34,dark:1.0});
  for(const [i,s] of S.entries()){const p=hook[i];pole(m,[add(p,[0,-.012,-s*.045]),add(p,[0,.020,-s*.012]),add(p,[0,.066,s*.004])],.0095,.006,{q,name:'HR_wood',sides:5,step:.2});lash(m,[0,s<0?1.655:mid-.014,s*(pz+.032)],[0,0,1],()=>.030,.005,2.5,{steps:6,sides:3,...straw});}
  // The canopy lies on the sides and the bowed stick, and bellies between.
  const roof=(u,v)=>{const x=u*2-1,z=v*2-1,k=Math.abs(x),up=1.698+.064*(1-z*z),e=1.692+.014*smooth(k*Math.abs(z),.75,1);return [x*(pw+.050+.012*Math.sin(v*9)),lerp(up,e,k**1.3)-.060*Math.sin(Math.PI*k)*(.62+.38*Math.cos(z*1.5))+.016*(noise(x*2.6+3,z*4.4,2)-.5),z*(pz+.052)];};
  const linen=(u,s,p=[0,0,0])=>mul(mix(white,[.74,.69,.58],walked?.35+.5*smooth(fbm(u*4,s*3,p[2]*2,2),.4,.7):.28*smooth(fbm(u*3+p[2],s*4,3,2),.45,.7)),.90+.2*noise(u*9,s*7,p[2]*3));
  const edge=(at,L,cols,phase,slack=1.7)=>{const trim=u=>1+.30*(noise(u*4.3,phase*9,1)-.5)+.05*(noise(u*17,phase*9,2)-.5);sheet(cloth,(u,s)=>{const [p,out]=at(u);return add(add(p,out,.010*smooth(s,0,.04)+.030*Math.sin(u*cols*1.05+phase*7)*(s/L)**1.2),[0,-s,0]);},{cols,rows:[0,.05,L*.55,L],dye:(u,s)=>linen(u+phase,s),phase,twist:.6,slack,trim});};
  if(!walked){
    drape(m,roof,[12,14],{tint:(u,v,p)=>linen(u*2,v*3,p)});
    edge(u=>[roof(0,u),[-1,0,0]],.24,12,.1);edge(u=>[roof(1,1-u),[1,0,0]],.23,12,.43);edge(u=>[roof(u,1),[0,0,1]],.22,6,.71);edge(u=>[roof(1-u,0),[0,0,-1]],.24,6,.87);
    // The coffin, its hemp, and the ropes that hold both down to the beams.
    const w=t=>lerp(.226,.204,t),wood={q:o};
    for(const [y,h] of [[.527,.150],[.683,.158]]){
      for(const s of S)deal(m,[s*(w(0)+(y>.6?.001:-.001)),y,-.95],[s*(w(1)+(y>.6?-.001:.001)),y,.93],h,.030,[1,0,0],wood);
      for(const [z,t] of [[-.928,0],[.908,1]])deal(m,[-w(t)+.014,y,z],[w(t)-.014,y,z],h,.028,[0,0,1],wood);
    }
    for(const s of S)deal(m,[s*.1235,.781+.002*s,-.970-.008*s],[s*.1125,.779+.002*s,.950+.006*s],.243,.036,[0,1,0],{...wood,taper:.91});
    const ties=[-.54,.03,.56],rows=[-.80,-.70,-.60,-.54,-.48,-.32,-.14,-.03,.03,.09,.24,.40,.50,.56,.62,.70,.78],W=.262,cross_=[[-W-.030,.552],[-W-.020,.63],[-W-.012,.715],[-W-.004,.782],[-W+.008,.8075],[-W+.07,.811],[-.10,.811],[.02,.811],[.12,.811],[W-.07,.811],[W-.008,.8075],[W+.004,.782],[W+.012,.715],[W+.020,.63],[W+.030,.552]];
    drape(m,(u,v,i,j)=>{const z=rows[j],[x,y]=cross_[i],side=smooth(Math.abs(x),W-.02,W+.03),loose=1-.85*Math.max(...ties.map(t=>Math.exp(-(((z-t)/.05)**2)))),t=(z+.95)/1.88,k=(w(t)+.036)/W;return [x*k+Math.sign(x)*side*loose*(.018*Math.sin(z*15+x*4)+.014),y+loose*.008*(noise(z*9,x*8,2))-(i%14?0:.055*(noise(z*5,x*3,4)-.4))*1,z+(j%16?0:.05*(noise(x*9,z,3)-.5))];},[14,16],{tint:(u,v,p)=>mul([.84,.74,.56],.86+.26*noise(p[0]*7,p[1]*7,p[2]*5))});
    for(const z of ties){const k=w((z+.95)/1.88)+.036;cord(m,[[-bx+.01,.262,z],[-bx-.055,by+.01,z+.012],[-k-.085,.52,z+.004],[-k-.012,.778,z],[-k+.026,.822,z],[0,.825,z-.006],[k-.026,.822,z],[k+.012,.778,z],[k+.085,.52,z-.006],[bx+.055,by+.01,z-.012],[bx-.01,.262,z]],.0085,{sides:4,step:9,...straw});}
    flower(m,[.030,.822,.30],[.10,1,.16],.066,white,o);
  }else{
    // Torn loose on the right; the rest has slid over the left side and hangs there.
    drape(m,(u,v)=>{const far=.52*lerp(1,.12,smooth(v,.05,1))*(1+.55*(noise(v*8,2,3)-.5)),[x,y,z]=roof(u*far,v*.52);return [x,y-.07*Math.sin(Math.PI*u)*smooth(v,.1,.6)-.16*u*u*smooth(v,.05,.5),z+.05*u*(noise(v*11,1,1)-.5)];},[6,11],{tint:(u,v,p)=>linen(u*2,v*3,p)});
    const L=.98,at=u=>lerp(-pz-.06,.52,u);
    sheet(cloth,(u,s)=>[-pw-.052-.020*smooth(s,0,.1)-(.030+.028*Math.sin(u*13)+.012*Math.sin(u*29+1))*smooth(s,.03,.5),1.688-s-.02*Math.sin(u*TAU)*s,at(u)+(.10*(u-.4)*-s)+.02*Math.sin(s*7+u*5)],{cols:16,rows:[0,.05,.16,.30,.45,.61,.79,L],dye:(u,s)=>mix(linen(u*3,s*2,[0,0,u]),[.40,.32,.23],.55*smooth(s+.3*noise(u*6,1,2),.62,1.05)),phase:.2,twist:.5,slack:.85,trim:u=>lerp(1,.42,smooth(u,.45,1))*(.82+.36*noise(u*5.5,3,1))+.10*(noise(u*21,1,1)-.5)});
    for(const [x,z,l,w,p] of [[-pw-.05,.80,.34,.050,.3],[pw+.045,-.78,.46,.062,.6],[.30,-pz-.05,.30,.045,.8],[pw+.045,.34,.22,.036,.1]])strip(cloth,[x,(x>.4?lerp(1.690,low,(z+pz)/(2*pz)):1.66)-.010,z],{yaw:Math.abs(x)>.4?Math.PI/2:0,width:w,length:l,dye:linen(p,1),phase:p,q:o,slack:1.1,worn:.3});
    // What held the coffin was cut, or let go.
    for(const [s,z,l] of [[-1,-.54,.30],[1,.03,.34],[1,.58,.24]])cord(m,[[s*(bx-.05),by+.03,z],[s*bx,by+.060,z],[s*(bx+.058),by,z+.01],[s*(bx+.066),by-l*.45,z+.02],[s*(bx+.075),Math.max(.012,by-l),z+.05],...(l>.3?[[s*(bx+.115),.010,z+.13]]:[])],.0085,{sides:4,step:.12,...straw,caps:{cell:[.0625,.94,.03,.03]}});
  }
  // Loops for the bearers' shoulders.
  for(const s of S)for(const [i,z] of [-1.50,-.10,1.52].entries()){
    const b=by+(Math.abs(z)>1?.012:0),x=s*bx,g=.056;if(walked&&(i+(s>0))%3===1)continue;
    cord(m,[[x-s*g*.9,b-.01,z-.16],[x-s*.02,b+g,z-.158],[x+s*g,b+.012,z-.150],[x+s*(g+.004),b-.08,z-.125],[x+s*(g+.010),b-.185,z-.045],[x+s*(g+.010),b-.19,z+.045],[x+s*(g+.004),b-.08,z+.125],[x+s*g,b+.012,z+.150],[x-s*.02,b+g,z+.158],[x-s*g*.9,b-.01,z+.16]],.0095,{sides:3,step:.12,tint:[.80,.74,.60]});
  }
  // Company at the front.
  deal(m,[-.40,.441,1.252],[.40,.441,1.252],.205,.022,[0,1,0],{q:o,tint:[.72,.68,.62]});
  m.stand(kkokdu('woman'),{at:[.20,.473,1.262],yaw:-.10,scale:1.02});if(!walked)m.stand(kkokdu('rider'),{at:[-.19,.473,1.250],yaw:.08,scale:1.02});
  // Paper flowers, folded by whoever could sit still that night.
  const red=walked?[.31,.105,.085]:[.37,.080,.066],bloom=walked?[[-1,1,red,.070,.35],[-1,-1,white,.060,.8]]:[[-1,1,red,.078,0],[1,1,white,.076,0],[-1,-1,white,.074,0],[1,-1,white,.078,0]];
  for(const [sx,sz,dye,r,c] of bloom)flower(m,[sx*(pw+.012),1.706,sz*(pz+.012)],unit([sx*.42,1,sz*.42]),r,dye,o,c);
  for(const [x,z,r,dx,dz] of walked?[[-pw-.045,-.30,.050,-1,0]]:[[-pw-.052,-.44,.060,-1,0],[-pw-.052,.46,.064,-1,0],[pw+.052,-.36,.062,1,0],[pw+.052,.42,.058,1,0],[.26,pz+.054,.056,0,1],[-.24,-pz-.054,.058,0,-1]])flower(m,[x,1.688,z],unit([dx*.9,.55,dz*.9]),r,white,o,walked?.7:0);
  if(walked){
    // Clods round the beams and feet, splashes above them.
    for(const [s,z,l] of [[-1,-1.45,.34],[-1,.62,.42],[1,-.72,.30],[1,1.38,.36],[1,.12,.24],[-1,1.62,.20]]){const y=by+(Math.abs(z)>1.2?.010:0);sweep(m,'HR_mud',[0,.2,.5,.8,1].map(t=>[s*(bx+.004),y-.006-.010*Math.sin(t*3),z+(t-.5)*l]),{ring:round(7),soft:true,size:t=>.034+.026*Math.sin(Math.PI*clamp(t*.9+.05))**.5,jitter:(t,j)=>1+.42*(noise(t*7,j*1.9,z+s)-.5),uv:(u,k)=>[u*.5+z,k/.8],tint:t=>mul([.66,.64,.62],.8+.4*noise(t*6,z,1))});}
    soil(m,(p)=>{const w=fbm(p[0]*7,p[1]*5,p[2]*4,3),k=smooth(.62-p[1]+.5*(w-.5),.10,.36);return k>0?[[.30,.225,.160],.80*k]:null;});
  }else soil(m,p=>{const k=smooth(.24-p[1],.02,.18);return k>0?[[.34,.27,.20],.5*k]:null;});
  return {body:m,cloth};
}

// -------------------------------------------------------- turned and thrown
// Profile [radius, height] from the foot over the lip and back inside.
function turned(m,name,prof,{at=[0,0,0],sides=12,uv,tint=()=>[1,1,1],wob=0,seed=0,axes=[[1,0,0],[0,1,0],[0,0,1]]}={}){
  const n=prof.length,to=(c,y,s)=>add(add(mul(axes[0],c),axes[1],y),axes[2],s),rows=prof.map(([r,y],j)=>{const a=prof[Math.max(0,j-1)],b=prof[Math.min(n-1,j+1)],dr=b[0]-a[0],dy=b[1]-a[1];
    return Array.from({length:sides+1},(_,i)=>{const t=i%sides/sides*TAU,c=Math.cos(t),s=Math.sin(t),k=r*(1+wob*2*(noise(c*1.3+seed,s*1.3+9,y*9)-.5));return m.vertex(name,add(at,to(c*k,y,s*k)),unit(to(c*dy,-dr,s*dy)),uv(i/sides,j/(n-1),y,r),tint(y,t,r));});});
  for(let j=0;j<n-1;j++)for(let i=0;i<sides;i++){if(prof[j+1][0]>0)m.face(name,rows[j][i],rows[j+1][i],rows[j+1][i+1]);if(prof[j][0]>0)m.face(name,rows[j][i],rows[j+1][i+1],rows[j][i+1]);}
}
const glaze=(row,k=1)=>(u,v)=>[u*k+.13,lerp(ware[row][1],ware[row][0],v)];
const flame=(m,at,top,r=.0135)=>{const h=top-at[1];turned(m,'HR_flame',[[0,0],[r*.72,h*.12],[r,h*.30],[r*.66,h*.60],[0,h]],{at,sides:6,uv:()=>[.5,.5]});};
const tallow=(y0,y1,r,q)=>[[r*1.75,y0],[r*1.25,y0+.010],[r*q.in(1.0,1.1),y0+.026],[r*q.in(.94,1.02),lerp(y0,y1,.6)],[r*.95,y1],[r*.70,y1-.006],[0,y1-.010]];
function stub(m,at,h,r,q,{lit=null,drips=2}={}){
  turned(m,'HR_onggi',tallow(0,h,r,q),{at,sides:9,wob:.07,seed:q()*20,uv:glaze('wax'),tint:y=>mul(lit?mix([.86,.66,.38],[1,.90,.66],smooth(y,h*.35,h)):[.80,.72,.55],.9+.2*noise(y*60,h*30,1))});
  for(let i=0;i<drips;i++){const a=q()*TAU,l=h*q.in(.35,.7),d=[Math.cos(a),0,Math.sin(a)];sweep(m,'HR_onggi',[add(at,[d[0]*r*.86,h-.002,d[2]*r*.86]),add(at,[d[0]*r*1.02,h-l*.4,d[2]*r*1.02]),add(at,[d[0]*r*1.10,h-l,d[2]*r*1.10])],{ring:round(4),size:t=>lerp(.004,.0062,t),uv:(u,k)=>[u*.1,lerp(...ware.wax,clamp(k*8))],tint:()=>lit?[.96,.80,.52]:[.84,.76,.58]});}
  sweep(m,'HR_char',[add(at,[0,h-.012,0]),add(at,[.002,h+.004,.001]),add(at,[.004,h+.010,.002])],{ring:round(3),size:()=>.0018,uv:()=>[.2,.1],tint:()=>[.5,.5,.5]});
}

// ------------------------------------------------------------- bound wood
// A stem laid out so that thread can lie on it: `on(s,j)` is a point of the
// finished mesh, s metres along and j corners round. Bands are bitten in.
function stem(m,name,points,{r,sides=10,bands=[],bite=.010,lump=.10,seed=0,uv,tint,caps=null,top=0,hewn=false}){
  const path=curve(points,.05),run=[0];for(let i=1;i<path.length;i++)run.push(run[i-1]+len(sub(path[i],path[i-1])));const L=run.at(-1),spot=s=>{let i=0;while(i<run.length-2&&s>run[i+1])i++;return mix(path[i],path[i+1],clamp((s-run[i])/(run[i+1]-run[i])));};
  let marks=[0,L];for(const [a,b] of bands)marks.push(a-.030,a-.004,a+.006,...(b-a>.05?[(a+b)/2]:[]),b-.006,b+.004,b+.030);if(top)marks.push(L-.045,L-.018);marks=marks.filter(s=>s>=0&&s<=L).sort((a,b)=>a-b);
  const S=[];for(const s of marks){while(S.length&&s-S.at(-1)>.17)S.push(S.at(-1)+(s-S.at(-1))/Math.ceil((s-S.at(-1))/.17));if(!S.length||s-S.at(-1)>.004)S.push(s);}
  let side=null;const rows=S.map(s=>{const c=spot(s),d=unit(sub(spot(Math.min(L,s+.03)),spot(Math.max(0,s-.03)))),x=unit(sub(side??frame(d)[0],mul(d,dot(side??frame(d)[0],d)))),z=cross(x,d);side=x;const t=s/L;let base=lerp(r[0],r[1],t);
    for(const [a,b] of bands)base+=-bite*smooth(s,a-.008,a+.006)*smooth(s,b+.008,b-.006)+bite*.55*(Math.exp(-(((s-a+.022)/.016)**2))+Math.exp(-(((s-b-.022)/.016)**2)));
    if(top)base+=top*smooth(s,L-.05,L-.012)*1;
    return {s,ring:Array.from({length:sides},(_,j)=>{const a=j/sides*TAU,o=add(mul(x,Math.cos(a)),z,Math.sin(a)),k=base*(1+2*lump*(noise(j*1.31+seed,s*4.1,seed)-.5));return {p:add(c,o,k),o};}),c,d};});
  const put=(i,j,n)=>{const {p,o}=rows[i].ring[j%sides];return m.vertex(name,p,n??o,uv(j/sides,rows[i].s),tint(p,rows[i].s,j%sides));};
  if(hewn)for(let j=0;j<sides;j++){const e=i=>{const a=rows[Math.max(0,i-1)].ring,b=rows[Math.min(rows.length-1,i+1)].ring,c=rows[i].ring;return unit(cross(sub(b[j].p,a[j].p),sub(c[(j+1)%sides].p,c[j].p)));},l=rows.map((_,i)=>{let n=e(i);if(dot(n,rows[i].ring[j].o)<0)n=mul(n,-1);return [put(i,j,n),put(i,j+1,n)];});for(let i=1;i<rows.length;i++)m.face(name,l[i-1][1],l[i-1][0],l[i][0],l[i][1]);}
  else{const ids=rows.map((_,i)=>Array.from({length:sides+1},(_,j)=>put(i,j)));for(let i=1;i<rows.length;i++)for(let j=0;j<sides;j++)m.face(name,ids[i-1][j+1],ids[i-1][j],ids[i][j],ids[i][j+1]);}
  if(caps){const e=rows.at(-1),[u,v,ru,rv]=caps.cell;const loop=e.ring.map(({p},j)=>m.vertex(caps.name,p,e.d,[u+Math.cos(j/sides*TAU)*ru,v+Math.sin(j/sides*TAU)*rv],caps.tint));m.face(caps.name,...loop.toReversed());}
  return {length:L,sides,spot,on(s,j){let i=0;while(i<rows.length-2&&s>rows[i+1].s)i++;const a=rows[i].ring[(j%sides+sides)%sides],b=rows[i+1].ring[(j%sides+sides)%sides],t=clamp((s-rows[i].s)/(rows[i+1].s-rows[i].s));return {p:mix(a.p,b.p,t),o:unit(mix(a.o,b.o,t))};}};
}
// One thread as a low ridge: lit along the top, dark where it touches.
const scarlet=[1.0,.085,.060];
function thread(m,l,{w=.0078,h=.0040,dye=mul(scarlet,2.1),seed=0}={}){
  const n=l.length-1,rows=l.map(({p,o},i)=>{const t=unit(sub(l[Math.min(n,i+1)].p,l[Math.max(0,i-1)].p)),b=unit(cross(t,o)),v=.78+.44*noise(i*.31+seed,p[1]*37,seed);return [[w/2,.55],[0,1.15],[-w/2,.55]].map(([k,c],j)=>m.vertex('HR_hemp',add(add(p,b,k),o,j===1?h:.0004),unit(add(o,b,Math.sign(k)*.8)),[i*.021+seed,j*.010],mul(dye,v*c)));});
  for(let i=1;i<=n;i++)for(const j of [0,1])m.face('HR_hemp',rows[i-1][j],rows[i-1][j+1],rows[i][j+1],rows[i][j]);
}
// `turns` rounds of thread between two heights of a stem, a little uneven.
function wrap(m,stem_,from,to,{pitch=.0086,turns=null,j0=0,q,dir=1,...o}){
  const n=Math.max(3,Math.round((turns??Math.abs(to-from)/pitch)*stem_.sides)),seed=q()*30;
  thread(m,Array.from({length:n+1},(_,i)=>stem_.on(lerp(from,to,i/n)+.0022*Math.sin(i*.61+seed)+.0016*Math.sin(i*1.7),j0+i*dir)),{seed,...o});
}
// A loose thread end for the wind: two crossed hairs, seen from anywhere.
function tail(cloth,at,length,{w=.0062,dye=scarlet,phase,slack=1.1,curl=.03}){
  const data=sway(cloth),n=Math.max(3,Math.ceil(length/.085));
  for(const yaw of [0,Math.PI/2]){let last=null;const c=[Math.cos(yaw+phase*9),0,Math.sin(yaw+phase*9)],nor=[-c[2],0,c[0]];
    for(let i=0;i<=n;i++){const s=i/n*length,p=add(at,[curl*Math.sin(s*11+phase*20)*s/length,-s,curl*Math.cos(s*9+phase*31)*s/length-curl*s/length*.5]),row=[-1,1].map(k=>{data.push(s,phase,slack);return cloth.vertex('HR_strip',add(p,c,k*w/2*(i===n?.5:1)),nor,[k*.01,s*3],mul(dye,.75+.45*noise(s*30,phase*9,2)));});if(i)cloth.face('HR_strip',last[0],row[0],row[1],last[1]);last=row;}}
}
// A paper slip that does not move: written cell or plain, both faces. `rail(t)` is the wood behind it.
function slip(m,rail,l,w,cell=null){
  const rows=[0,.2,.45,.72,1].map(t=>{const {p,o}=rail(t*l),f=unit([o[0],0,o[2]]),x=unit(cross([0,-1,0],f));return [-1,1].map(k=>({p:add(add(p,x,k*w/2),f,.0075+.034*t*t+.007*k*Math.sin(t*5)),f,uv:cell?[lerp(cell[0],cell[2],.5+k*.5),lerp(cell[1],cell[3],t)]:paper(k*.8,t*1.6-.8)}));});
  for(const d of [1,-1]){const ids=rows.map(r=>r.map(({p,f,uv})=>m.vertex('HR_relic',add(p,f,d*.0006),mul(f,d),uv,mul(cell?[1.9,1.85,1.7]:[1.6,1.56,1.46],d>0?1:.8))));for(let i=1;i<rows.length;i++)m.face('HR_relic',...(d<0?[ids[i-1][0],ids[i][0],ids[i][1],ids[i-1][1]]:[ids[i-1][1],ids[i][1],ids[i][0],ids[i-1][0]]));}
}
// The same slip where the wind has it: tied by its narrow end.
const flutter=(cloth,at,yaw,w,l,phase,slack=.9)=>{const c=Math.cos(yaw),e=Math.sin(yaw);sheet(cloth,(u,s)=>{const k=(u-.5)*w*lerp(.45,1,smooth(s,0,.03)),b=.012*Math.sin(s*14+phase*9)*s/l;return [at[0]+c*k-e*b,at[1]-s,at[2]+e*k+c*b];},{cols:1,rows:[0,.028,l*.4,l*.7,l],dye:(u,s)=>mul([.94,.97,.95],lerp(.66,1,smooth(s,0,.04))*(.88+.16*noise(s*22,phase*9,1))),phase,twist:.08,slack});};
// A ribbon tied by its middle: two tails, uneven, frayed square.
const ribbon=(cloth,at,yaw,w,l,phase,dye,slack=1.1)=>{const c=Math.cos(yaw),e=Math.sin(yaw);for(const [k,f] of [[0,1],[1,.72]]){const n=Math.max(4,Math.ceil(l*f/.085));sheet(cloth,(u,s)=>{const t=s/l,x=(u-.5)*w*lerp(.5,1,smooth(s,0,.05))*Math.cos(1.5*s+k*2+phase*5)+(k-.5)*w*.5*smooth(s,0,.12),b=.014*Math.sin(s*12+phase*9+k*2)*t+(k?.010:0)+(u-.5)*w*Math.sin(1.5*s+k*2+phase*5);return [at[0]+c*x-e*b,at[1]-s+(s>l*f-.001?.008*(u-.5)*(k?1:-1):0),at[2]+e*x+c*b];},{cols:1,rows:Array.from({length:n+1},(_,i)=>i/n*l*f),dye:(u,s)=>mul(mix(dye,[.62,.52,.42],.30*smooth(s/l,.5,1)*noise(s*9,phase*9,k)),lerp(.6,1,smooth(s,0,.04))*(.84+.26*noise(s*14,phase*9+k,1))),phase:phase+k*.13,twist:.06,slack});}};
const talisman=[.757,.380,.806,.496],plain=[.664,.852,.712,.900];
const spike=(m,a,d,l,r)=>{sweep(m,'HR_iron',[add(a,d,-.03),add(a,d,l)],{ring:square(.2),soft:false,size:()=>r,uv:(u,k)=>[.52+u*.08,.978+k*.12],tint:()=>[.80,.70,.62]});sweep(m,'HR_iron',[add(a,d,l-.001),add(a,d,l+.006)],{ring:square(.4),soft:false,size:()=>[r*2.5,r*2.1],uv:(u,k)=>[.52+u*.08,.980+k*.12],tint:()=>[.80,.70,.62],caps:{cell:[.56,.985,.02,.006],tint:[1,.86,.76]}});};

function bindingPost(){
  const m=new Model(),cloth=new Model(),q=rng(77),bands=[[.500,.560],[.815,.965],[1.180,1.225],[1.300,1.470]];
  const wet=(s,j)=>Math.max(...bands.map(([a,b])=>smooth(s,a-.17*noise(j*1.7,a*9,3),a)*smooth(s,b+.02,b)));
  const post=stem(m,'HR_wood',[[.030,-.27,.012],[-.014,.30,.012],[.016,.80,-.010],[.0,1.385,.004]],{r:[.068,.058],bands,bite:.012,lump:.20,seed:5,top:.007,hewn:true,uv:(u,s)=>[u*.55+.2,-s/1.2],tint:(p,s,j)=>mix(mul([1.22,1.12,.96],.72+.5*noise(j*.9,s*3,5)),[.16,.075,.055],.75*wet(s,j)),caps:{name:'HR_log',cell:[.667,.255,.115,.165],tint:[.95,.88,.76]}});
  for(const [a,b] of bands)wrap(m,post,a,b,{q});
  // Slanting turns between the bands, there and back.
  for(const [a,b,t,j0,dir] of [[.558,.817,1.3,0,1],[.558,.817,1.2,4,-1],[.963,1.182,1.1,2,1],[.963,1.182,1.0,7,-1],[1.223,1.302,.8,5,-1],[.10,.502,1.4,3,1]])wrap(m,post,a,b,{q,turns:t,j0,dir});
  const at=(s,j)=>{const {p,o}=post.on(s,j);return [p,o];};
  {const [p,o]=at(1.530,8),d=unit(add(o,[0,.28,0]));spike(m,p,d,.050,.0058);const k=add(p,d,.036);thread(m,[post.on(1.468,6),{p:add(post.on(1.500,7).p,o,.004),o},{p:add(k,[0,.004,0]),o:[0,1,0]},{p:add(k,[0,-.006,.0]),o}],{w:.006});tail(cloth,add(k,[0,-.004,0]),.46,{phase:.2});tail(cloth,add(k,[.004,-.004,.003]),.30,{phase:.7});}
  for(const [s,j,l,c] of [[1.318,2,.170,talisman],[.835,9,.150,plain]])slip(m,t=>post.on(s-t,j),l,.064,c);
  tail(cloth,add(...at(.82,4),.006),.34,{phase:.45});tail(cloth,add(...at(.50,1),.006),.22,{phase:.9});
  return {body:m,cloth};
}

function bindingWood(){
  const m=new Model(),cloth=new Model(),q=rng(404);
  // The rock it was driven into, split by it.
  dress(m,'HR_rock',rock(31,[.285,.225,.235],{level:3,planes:12,round:.06,rough:.05,flat:.3}),{at:([x,y,z])=>[x+.01,y-.02-(Math.abs(x-.02+z*.18)<.03&&y>.05?.05:0),z],scale:.7,shift:[.3,.1],tint:granite(rng(8),{moss:.55,dark:.92})});
  const lo=[[.50,.60],[.84,1.02]],ra=[[1.52,1.60],[1.93,2.04]],la=[[.34,.42],[.66,.78]],stain=l=>(s,j)=>Math.max(...l.map(([a,b])=>smooth(s,a-.22*noise(j*1.7,a*9,3)**1.3,a)*smooth(s,b+.02,b)));
  const bark=(seed,l)=>{const w=stain(l);return {uv:(u,s)=>[u*Math.round(1)+seed*.3,-s/.75],tint:(p,s,j)=>mix(mix(mul([.92,.84,.76],.75+.45*noise(j*.8+seed,s*3,seed)),[1.0,.74,.56],.5*smooth(p[1],1.2,2.1)),[.085,.040,.032],.85*w(s,j)),caps:{name:'HR_log',cell:[.667,.255,.135,.195],tint:[1,.96,.88]}};};
  const right=stem(m,'HR_pine',[[-.030,-.06,0],[.012,.38,.018],[-.018,.78,.0],[.030,1.14,-.012],[.128,1.46,.004],[.250,1.82,.030],[.345,2.215,.016]],{r:[.088,.038],bands:[...lo,...ra],bite:.014,lump:.12,seed:3,...bark(3,[...lo,...ra])});
  const left=stem(m,'HR_pine',[[.018,1.02,.0],[-.060,1.27,-.010],[-.145,1.56,-.034],[-.222,1.905,-.020]],{r:[.058,.034],bands:la,bite:.011,lump:.12,seed:9,...bark(9,la)});
  for(const [a,b] of [...lo,...ra])wrap(m,right,a,b,{q});for(const [a,b] of la)wrap(m,left,a,b,{q});
  for(const [st,a,b,t,j0,dir] of [[right,.598,.842,1.2,0,1],[right,.598,.842,1.1,5,-1],[right,1.018,1.522,1.5,2,1],[right,1.02,1.30,.9,7,-1],[right,1.598,1.932,1.3,1,-1],[left,.418,.662,1.2,4,1],[left,.16,.342,.8,0,-1]])wrap(m,st,a,b,{q,turns:t,j0,dir});
  // Round both arms where they part: each turn is the tight outline of the two.
  const level=(st,h)=>Array.from({length:st.sides},(_,j)=>{let a=0,b=st.length;for(let k=0;k<18;k++){const c=(a+b)/2;if(st.on(c,j).p[1]<h)a=c;else b=c;}return st.on(a,j).p;}),turnOf=(o,a,b)=>(a[0]-o[0])*(b[2]-o[2])-(a[2]-o[2])*(b[0]-o[0]);
  for(let i=0;i<11;i++){
    const h=1.205+i*.0092,l=[...level(right,h),...level(left,h)].sort((a,b)=>a[0]-b[0]||a[2]-b[2]),half=l=>{const o=[];for(const p of l){while(o.length>1&&turnOf(o.at(-2),o.at(-1),p)<=0)o.pop();o.push(p);}o.pop();return o;},hull=[...half(l),...half(l.toReversed())],c=mul(hull.reduce((a,p)=>add(a,p),[0,0,0]),1/hull.length);
    thread(m,[...hull,hull[0]].map(p=>({p:add(p,[0,.016*Math.sin((p[0]-c[0])*14+i*.5),0]),o:unit([p[0]-c[0],0,p[2]-c[2]])})),{seed:i*3.1});
  }
  // Drawn tight from arm to arm; paper hangs where they cross.
  const lines=[[.38,1.55,0,5],[.40,1.60,3,6],[.68,1.95,1,5],[.72,1.58,0,4],[.74,2.0,2,6],[.76,1.98,0,5],[.36,1.97,1,5]].map(([a,b,i,j],k)=>{const p=left.on(a,i).p,e=right.on(b,j).p;cord(m,[p,mix(p,e,.5).map((v,c)=>c===1?v-.006:v),e],.0036,{name:'HR_hemp',sides:3,step:9,tint:mul(scarlet,.95)});return u=>mix(p,e,u);});
  for(const [k,u,l,w,p] of [[0,.55,.20,.050,.1],[2,.45,.23,.054,.5],[4,.70,.19,.048,.8],[5,.30,.21,.050,.3]])flutter(cloth,add(lines[k](u),[0,.003,0]),q.in(-.5,.5),w,l,p);
  for(const [st,s,j,l,p] of [[left,.72,6,.62,.15],[left,.39,7,.40,.6],[right,2.0,1,.84,.35],[right,1.97,8,.52,.75],[right,1.56,2,.44,.05],[right,.94,3,.38,.9],[right,.55,8,.26,.5],[left,.74,3,.34,.25]]){const {p:c,o}=st.on(s,j);tail(cloth,add(c,o,.007),l,{phase:p,slack:1.2,curl:.045});}
  // Sap where it bites, gone black.
  for(const [st,s,j,l] of [[right,.838,2,.17],[right,.838,6,.11],[right,.498,4,.13],[right,1.518,7,.12],[left,.656,8,.13],[left,.338,3,.10]]){const rows=[0,.5,.85,1].map((t,i)=>{const {p,o}=st.on(s-t*l,j),b=unit(cross([0,1,0],o)),w=[.010,.005,.0075,.002][i];return [1,-1].map(k=>m.vertex('HR_onggi',add(add(p,b,k*w),o,.0022),o,[.2+k*.01,lerp(...ware.jar,.3+t*.1)],[.30,.13,.09]));});for(let i=1;i<4;i++)m.face('HR_onggi',rows[i-1][0],rows[i][0],rows[i][1],rows[i-1][1]);}
  // Cut side shoots; one still has its green.
  {const {p,o}=right.on(1.80,3),d=unit(add(o,[0,.9,0]));pole(m,[add(p,d,-.02),add(p,d,.07),add(add(p,d,.15),[0,.02,0])],.011,.006,{q,name:'HR_pine',sides:5,step:.2,dark:.8});for(const [k,yaw,cell] of [[.13,.3,[.02,.40,.235,.665]],[.15,1.9,[.51,.44,.735,.665]],[.08,3.4,[.02,.40,.235,.665]],[.15,4.6,[.755,.40,.98,.665]]])tuft(m,add(p,d,k),unit([d[0]+Math.cos(yaw)*.9,d[1]*.8,d[2]+Math.sin(yaw)*.9]),.17,q,cell);}
  for(const [st,s,j,l,r] of [[right,.70,1,.060,.022],[right,1.78,4,.075,.016],[left,.55,7,.055,.015]]){const {p,o}=st.on(s,j),d=unit(add(o,[0,.75,0]));sweep(m,'HR_pine',[add(p,d,-.03),add(p,d,l)],{ring:round(6),size:t=>r*(1-.12*t),uv:(u,k)=>[u,k/.75+s],tint:()=>[.86,.78,.70],caps:{name:'HR_log',cell:[.667,.255,.135,.195],tint:[1,.96,.88]}});}
  return {body:m,cloth};
}

// A tuft of live needles on a bent card.
function tuft(m,at,d,size,q,[u0,v0,u1,v1]){
  const x=unit(cross(d,[q.in(-.3,.3),1,q.in(-.3,.3)])),n=unit(cross(x,d)),rows=[0,.5,1].map(t=>[-1,0,1].map(k=>m.vertex('HR_needle',add(add(add(at,d,t*size),x,k*size*.46),n,-Math.abs(k)*size*.12-t*t*size*.12),unit(add(n,mul(x,k*.4))),[lerp(u0,u1,.5+k*.5),lerp(v1,v0,t)],[.60+.36*t,t*.4,.3])));
  for(const j of [0,1])for(const i of [0,1])m.face('HR_needle',rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]);
}

// ------------------------------------------------------------- small things
const ground=(m,name,seed,half,at,tint,o={})=>dress(m,name,rock(seed,half,{level:2,planes:11,round:.07,rough:.05,...o}),{at:p=>add(at,p),scale:.72,shift:[seed*.37,seed*.61],tint});

function stretcher(){
  const m=new Model(),cloth=new Model(),q=rng(909),S=[-1,1],y=.300,px=.395;
  for(const s of S)pole(m,[[s*(px+.02),y+.012,-1.63],[s*(px-.006),y-.004,-.6],[s*(px+.008),y,.5],[s*(px+.026),y+.020,1.63]],.029,.024,{q,name:'HR_heart',sides:7,step:.6,dark:.95});
  for(const z of [-1.0,1.0]){pole(m,[[-.475,y+.050,z-.02],[0,y+.046,z],[.47,y+.050,z+.025]],.021,.018,{q,name:'HR_wood',sides:6,step:.6});for(const s of S){hitch(m,[s*px,y+.028,z],.028,.020,.006,{tint:[.86,.78,.60]});pole(m,[[s*(px-.005),y+.02,z*.93],[s*(px+.018),-.015,z*.97]],.022,.017,{q,name:'HR_wood',sides:6,step:.6,dark:.9});}}
  // Bed: straw rope across, turned round both poles, others threaded along.
  const sag=(x,z)=>.075*(1-(x/px)**2)*(1-.55*Math.abs(z/.9)**3),nz=16,zs=Array.from({length:nz},(_,i)=>lerp(-.88,.88,i/(nz-1))),xs=[-.27,-.135,0,.135,.27];
  for(const [i,z] of zs.entries()){const w=q.in(-.012,.012);cord(m,[[-px+.02,y-.034,z],[-px-.036,y-.004,z+.004],[-px+.008,y+.036,z],...xs.map((x,k)=>[x,y+.026-sag(x,z)+((i+k)%2?.009:-.009),z+w*Math.sin(k*2)]),[px-.008,y+.036,z+.004],[px+.036,y-.004,z],[px-.02,y-.034,z+.004]],.0088,{sides:3,step:9,tint:[.94,.85,.64]});}
  for(const [k,x] of xs.entries())cord(m,[[x,y+.052,-1.0],...zs.filter((_,i)=>i%2===k%2).map(z=>[x+q.in(-.012,.012),y+.026-sag(x,z)+.006,z]),[x,y+.052,1.0]],.0088,{sides:3,step:9,tint:[.88,.78,.56]});
  // A quilt folded in three, lying in the hollow of the bed, its white collar on top; and a rolled mat for the head.
  for(const [k,dx,dz,w,l] of [[0,.004,.004,.290,.232],[1,-.012,.010,.282,.226],[2,.008,-.006,.287,.230]]){
    const arc=t=>Math.sqrt(Math.max(0,1-Math.abs(t*2-1)**3.4)),side=t=>.5-.5*Math.cos(Math.PI*clamp(t))*(1+.18*Math.sin(Math.PI*clamp(t))**2),puff=(x,z)=>.016*(noise(x*6+k*5,z*7,3)-.5)+.006*Math.sin(x*19+z*11+k);
    drape(m,(u,v)=>{const a=side(u),b=side(v),x=(a*2-1)*w*(1+.03*(noise(b*4,k,1)-.5))+dx,z=(b*2-1)*l*(1+.05*(noise(a*4,k,2)-.5))+dz-.50,e=arc(a)*arc(b);return [x,y+.026-sag(x,z)*.88+k*.038+e*.050+puff(x,z)*e,z];},[10,9],{tint:(u,v)=>mul(k===2&&v>.70?[.92,.95,.94]:mix([.17,.25,.46],[.34,.38,.50],.55*smooth(noise(u*4+k,v*4,4),.45,.8)),.84+.26*noise(u*9,v*9,k))});
  }
  {const c=y+.068,z=.70;sweep(m,'HR_weave',[[-.275,c,z-.01],[-.26,c,z-.01],[0,c-.014,z],[.26,c,z+.012],[.275,c,z+.012]],{ring:round(9),soft:true,size:t=>t<.01||t>.99?.058:.076+.004*Math.sin(t*20),up:[0,1,0],uv:(u,l)=>[l*1.25,lerp(.63,.745,Math.abs(u*2-1))],tint:(t,j)=>tone(.82+.2*noise(t*6,j,2)),caps:{name:'HR_weave',cell:[.5,.69,.05,.05],tint:[.55,.50,.40]}});for(const x of [-.16,.17])lash(m,[x,c-.008,z],[1,0,0],()=>.079,.006,1.6,{steps:9,sides:3,pitch:.012,tint:[.84,.76,.58]});}
  // Bandage left tied to a handle.
  {const [x,z]=[px+.018,1.40];for(const [o,w] of [[0,.030],[.034,.026]])sweep(m,'HR_hemp',[-1,-.4,.4,1].map(t=>[x+t*.002,y+.015,z+o+t*w*.5]),{ring:round(7),soft:true,size:t=>.0285+.004*Math.sin(Math.PI*t),uv:(u,l)=>[u*.3,l/.55+o*9],tint:(t,j)=>mix([1,.98,.94],[.42,.12,.08],.45*smooth(noise(j*.8,o*30,4),.62,.8))});strip(cloth,[x+.012,y-.016,z+.012],{yaw:.3,width:.042,length:.265,dye:[.92,.95,.95],phase:.3,q,slack:1.2,worn:.1});strip(cloth,[x-.010,y-.014,z+.024],{yaw:1.2,width:.038,length:.19,dye:[.92,.95,.95],phase:.72,q,slack:1.2,worn:.1});}
  return {body:m,cloth};
}

function offeringAltar(){
  const m=new Model(),q=rng(515);
  ground(m,'HR_rock',12,[.190,.215,.340],[-.47,.055,.02],granite(rng(4),{moss:.6,dark:.88}),{flat:.5});ground(m,'HR_rock',17,[.205,.205,.310],[.465,.060,-.03],granite(rng(9),{moss:.6,dark:.95}),{flat:.5});
  // The slab: split from the bed, its rim worn by hands and rain, one corner gone.
  const field=(x,y,z)=>{const w=noise(x*2.2+3,z*2.2,1)-.5,a=block(x+.02*Math.sin(z*5),y-.314+.010*x,z+.03*Math.sin(x*2.6+1),.715+.03*w,.062+.012*(noise(x*3,z*3,7)-.5),.435+.035*(noise(x*2.6,1,5)-.5),.040),chip=((x-.66)*.72+(z-.36)*.62+(y-.36)*.30)+.05*(noise(x*9,y*9,z*9)-.5);return smax(smax(a,-(Math.hypot(x+.06,(y-.62)*1.0,(z-.05)*1.15)-.245),.02),chip,.012)+.006*(noise(x*17,y*17,z*17)-.5)+(y<.30?.014*(noise(x*8,y*5,z*8)-.5):0);};
  const mesh=thin(largest(meshField(field,()=>[0],[[-.80,.20,-.52],[.80,.42,.52]],.019),1),[[()=>true,980,.0045]]),g=granite(rng(21),{moss:0,dark:1.06}),k=.72;
  skin(m,mesh,{kind:()=>'HR_rock',crease:.62,uv:(_,v,n)=>{const a=n.map(Math.abs);return a[1]>=a[0]&&a[1]>=a[2]?[v[0]*k,v[2]*k]:a[0]>a[2]?[v[2]*k+.3,-v[1]*k]:[v[0]*k+.6,-v[1]*k];},tint:(_,v,n)=>{const t=g(v,n),rim=smooth(Math.max(Math.abs(v[0])/.72,Math.abs(v[2])/.44),.72,1),w=fbm(v[0]*4,v[2]*4,v[1]*4,3),moss=smooth(w+rim*.18-(n[1]>.6?0:.10),.60,.74)*(n[1]>-.3?1:0);return mix(mul(t,lerp(.86,1.12,smooth(n[1],.2,.9)*(1-.5*rim))),[.33,.40,.20],.62*moss);}});
  const top=.374;
  // Clear water in a brass bowl, changed every dawn.
  {const at=[-.075,top-.012,.045],r=.092;turned(m,'HR_onggi',[[r*.44,0],[r*.50,.007],[r*.72,.018],[r*.93,.042],[r,.074],[r*1.03,.078],[r*.96,.077],[r*.93,.062]],{at,sides:16,uv:glaze('brass',2),tint:(y,t)=>mul([.92,.84,.72],.80+.35*noise(Math.cos(t)*3,Math.sin(t)*3,y*30))});turned(m,'HR_onggi',[[r*.94,.0625],[r*.5,.0628],[0,.0628]],{at,sides:16,uv:(u,v)=>[.2+u*.02,.592+v*.02],tint:(y,t,k)=>mix([.62,.76,.86],[.52,.46,.32],smooth(k,r*.62,r*.94))});}
  {const at=[.225,top-.004,.150],r=.066;turned(m,'HR_onggi',[[r*.45,0],[r*.52,.006],[r*.96,.020],[r,.024],[r*.93,.022],[r*.5,.011],[0,.010]],{at,sides:12,uv:glaze('white'),tint:()=>[.86,.84,.78]});for(const [x,z,s] of [[-.020,.008,1],[.016,-.012,.9],[.012,.022,1.05]])turned(m,'HR_onggi',[[0,0],[.010*s,.004],[.013*s,.012],[.008*s,.021],[0,.024]],{at:add(at,[x,.011,z]),sides:6,wob:.08,uv:()=>[.3,.956],tint:()=>[.40,.27,.23]});}
  stub(m,[-.405,top-.004,-.075],.056,.0185,q,{drips:2});stub(m,[-.345,top-.006,-.120],.030,.0175,q,{drips:1});stub(m,[.430,top-.006,-.070],.042,.0190,q,{drips:2});
  // Needles off the pine above.
  for(const [x,z,a,s] of [[.10,-.20,.4,.17],[-.24,.23,2.2,.15],[.52,.18,1.2,.14],[-.58,.10,3.9,.15]]){const c=Math.cos(a),e=Math.sin(a),u0=[.012,.132][+(x>0)];m.face('HR_fringe',...[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>m.vertex('HR_fringe',[x+(u*c-v*e*.6)*s*.5,top+.003,z+(u*e+v*c*.6)*s*.5],[0,1,0],[u0+.055+u*.05,.875+v*.11],[.80,.62,.40])));}
  return m;
}

function bellRack(){
  const m=new Model(),cloth=new Model(),q=rng(616),S=[-1,1],bar=x=>[x,1.020+.020*(x/.7)**2+.004*Math.sin(x*7),.010*Math.sin(x*3)];
  for(const s of S){pole(m,[[s*.618,-.27,.01],[s*.594,.30,-.012],[s*.606,.985,0]],.040,.034,{q,name:'HR_wood',sides:8,step:.4});for(const z of S)pole(m,[[s*.606,.955,z*.008],[s*.606,1.035,z*.036],[s*(.606+.004*z),1.108,z*.052]],.021,.013,{q,name:'HR_wood',sides:6,step:.2});}
  pole(m,[-.725,-.35,0,.35,.725].map(bar),.0205,.0175,{q,name:'HR_heart',sides:7,step:.4,dark:.92});
  for(const s of S)lash(m,bar(s*.606),[1,0,0],a=>.024+.020*Math.abs(Math.sin(a)),.0055,3,{steps:7,sides:3,lean:.01,tint:[.84,.76,.58]});
  const rope_=[.90,.90,.84];
  for(const [i,[x,l,r,white]] of [[-.445,.27,.036,1],[-.315,.40,.040,0],[-.165,.22,.034,0],[-.015,.46,.043,1],[.130,.30,.037,0],[.275,.19,.034,1],[.420,.37,.040,0]].entries()){
    const p=bar(x),dye=white?rope_:mul(scarlet,.86),d=q.in(-.012,.012),e=[x+d,p[1]-l,p[2]+q.in(-.006,.010)];
    lash(m,p,[1,0,0],()=>.021,.0045,2,{name:'HR_hemp',steps:7,sides:3,tint:dye});cord(m,[add(p,[0,-.020,.004]),mix(p,e,.5).map((v,k)=>v+(k?0:.004)),e],.0045,{name:'HR_hemp',sides:4,step:.2,tint:dye});
    // A round bell with a slit mouth, polished where the hand takes it.
    const c=[e[0],e[1]-r-.008,e[2]],a=q()*TAU,ax=[[Math.cos(a),0,Math.sin(a)],unit([q.in(-.12,.12),1,q.in(-.12,.12)]),[-Math.sin(a),0,Math.cos(a)]];
    turned(m,'HR_onggi',[[0,-r],[r*.52,-r*.86],[r*.88,-r*.47],[r*1.0,-r*.07],[r*1.09,0],[r*1.0,r*.07],[r*.86,r*.50],[r*.48,r*.87],[r*.16,r*.99],[r*.15,r*1.22],[0,r*1.24]],{at:c,axes:ax,sides:10,uv:glaze('brass',1.5),tint:(y,t)=>mul(mix([.62,.50,.36],[.96,.86,.70],noise(Math.cos(t)*2+i,y*40,Math.sin(t)*2)),.95)});
    const mouth=(u,v,k)=>add(add(add(c,ax[0],u),ax[2],v),ax[1],-Math.sqrt(Math.max(0,r*r-u*u-v*v))*k);
    for(let j=0;j<4;j++){const u=k=>lerp(-r*.74,r*.74,k/4),w=k=>k===0||k===4?r*.10:r*.055;m.face('HR_iron',...[[u(j),-w(j)],[u(j+1),-w(j+1)],[u(j+1),w(j+1)],[u(j),w(j)]].map(([a1,b1])=>m.vertex('HR_iron',mouth(a1,b1,1.025),mul(ax[1],-1),[.93,.9],[.035,.03,.028])));}
  }
  for(const [x,l,w,p,white] of [[-.515,.42,.034,.1,0],[-.235,.52,.030,.35,1],[.055,.36,.032,.6,0],[.350,.55,.034,.8,1],[.505,.33,.030,.25,0]]){const c=bar(x);sweep(m,'HR_hemp',[-1,1].map(s=>add(c,[s*w*.42,0,0])),{ring:round(7),soft:true,size:()=>.0225,uv:(u,k)=>[u*.3,k/.55],tint:()=>white?[.84,.88,.86]:mul(scarlet,.52)});ribbon(cloth,add(c,[0,-.016,.016]),q.in(-.35,.35),w,l,p,white?[.88,.92,.90]:[.50,.058,.045]);}
  return {body:m,cloth};
}

function candle(){
  const m=new Model(),q=rng(14),g=granite(rng(6),{moss:.45,dark:.95});
  const o={sides:13,wob:.13,seed:3,tint:(y,t,r)=>mul(g([Math.cos(t)*r,y,Math.sin(t)*r],[0,y>.11?.5:.1,0]),r<.08?.8:1)};turned(m,'HR_rock',[[.092,-.02],[.124,.030],[.130,.078],[.118,.114]],{...o,uv:(u,v,y)=>[u*.62,-y*.9]});turned(m,'HR_rock',[[.118,.114],[.092,.128],[.064,.114],[0,.104]],{...o,uv:(u,v,y,r)=>[.4+Math.cos(u*TAU)*r*.9,.3+Math.sin(u*TAU)*r*.9]});
  stub(m,[.006,.104,-.004],.186,.033,q,{lit:true,drips:3});flame(m,[.010,.294,-.002],.370);
  return m;
}
function oilLamp(){
  const m=new Model(),wood=y=>mul([.92,.80,.68],.72+.36*noise(y*30,2,4)),o={sides:14,wob:.02,tint:wood},post={...o,uv:(u,v,y)=>[u*.10+.31,-y/1.35+.4]},flat={...o,uv:(u,v,y,r)=>[.62+Math.cos(u*TAU)*r/1.35,.2+Math.sin(u*TAU)*r/1.35]};
  turned(m,'HR_wood',[[.112,-.01],[.129,.006],[.127,.022]],{...o,uv:(u,v,y)=>[u*.6,.7+y]});turned(m,'HR_wood',[[.127,.022],[.090,.035],[.036,.046]],flat);
  turned(m,'HR_wood',[[.036,.046],[.022,.070],[.026,.120],[.036,.134],[.024,.150],[.018,.230],[.026,.288],[.060,.302]],post);turned(m,'HR_wood',[[.060,.302],[.066,.309],[0,.311]],flat);
  // The saucer, its oil, the wick lying over the lip.
  turned(m,'HR_onggi',[[.034,.311],[.050,.316],[.070,.336],[.073,.342],[.067,.340],[.048,.325]],{sides:14,wob:.03,uv:glaze('jar',.4),tint:()=>[1.25,1.05,.86]});
  turned(m,'HR_onggi',[[.057,.331],[0,.3312]],{sides:14,uv:()=>[.21,.12],tint:()=>[.50,.36,.18]});
  sweep(m,'HR_hemp',[[.010,.331,.006],[.040,.336,.018],[.066,.347,.028]],{ring:round(4),size:()=>.0038,uv:(u,l)=>[u*.05,l*2],tint:t=>mix([.62,.52,.36],[.07,.06,.05],smooth(t,.55,.95))});
  flame(m,[.066,.346,.028],.385,.0088);
  return m;
}

function pineTorch(){
  const m=new Model(),q=rng(88),fork=[0,1.0,0];
  pole(m,[[.030,-.28,0],[-.012,.32,.012],[.010,.72,-.006],fork],.047,.040,{q,name:'HR_wood',sides:8,step:.35,dark:.95});
  for(const s of [-1,1])pole(m,[[s*.004,.93,0],[s*.052,1.05,.004*s],[s*.078,1.205,.010*s]],.031,.021,{q,name:'HR_wood',sides:7,step:.2,dark:.98});
  // Split pine, fat with resin, burnt down once already.
  const a=[-.012,.80,.052],b=[.040,1.655,-.030],d=unit(sub(b,a)),[x,,z]=frame(d),L=len(sub(b,a));
  for(const [i,[r,w]] of [[0,.026],[.040,.022],[.040,.024],[.040,.020],[.040,.023],[.040,.021],[.040,.022]].entries()){
    const t=i/6*TAU+.3,o=add(mul(x,Math.cos(t)*r),z,Math.sin(t)*r),up=q.in(-.045,.02),low=q.in(-.03,.05),splay=1+.35*q(),p=k=>add(add(a,o,lerp(1,splay,k)),d,lerp(low,L+up,k)),u0=q()*.02;
    sweep(m,'HR_char',[0,.30,.62,.78,.90,1].map(p),{ring:round(4),soft:false,roll:q()*3,size:k=>w*(k>.95?.55:k>.85?.86:1),jitter:(k,j)=>1+.35*(noise(k*4+i,j*2,i)-.5),uv:(u,l)=>[.380+u0+.095*Math.abs(((u*2)%1)*2-1),lerp(.985,.03,clamp(l/L)**1.15)],tint:k=>mul([1.7,1.55,1.35],lerp(1,.62,smooth(k,.6,.85))),caps:{name:'HR_char',cell:[.625,.625,.08,.08],tint:[.55,.53,.52]}});
  }
  // Bound to the fork: straw rope below, a twist of vine above.
  lash(m,[-.002,.875,.026],[0,1,0],t=>.052+.034*Math.abs(Math.sin(t)),.0095,4,{steps:8,sides:4,tint:[.84,.74,.54]});lash(m,add(a,d,L*.44),d,()=>.064,.0075,3,{steps:8,sides:3,tint:[.50,.42,.30]});lash(m,add(a,d,L*.70),d,()=>.066,.0065,2,{steps:8,sides:3,tint:[.34,.28,.21]});
  return m;
}

function spiritCairn(){
  const q=rng(27),cloth=new Model(),m=heap(23,{radius:.45,height:.47,count:44,big:.160,small:.066,fill:.78,moss:.30,keep:.112});
  // Stones set one on another by people who asked for something.
  const pile=(x,z,y,l,lean)=>{let h=y;for(const [i,[a,b]] of l.entries()){const g=new Model(),c=[x+lean*i*.012+q.in(-.012,.012),h+b*.86,z+q.in(-.012,.012)];ground(g,'HR_rock',60+i+Math.round(x*40)+40,[a,b,a*q.in(.78,.95)],c,granite(q,{moss:.12,dark:q.in(.92,1.14)}),{flat:.8});m.add(reduce(MeshoptSimplifier,g,a>.09?.42:.34,.05));h+=b*1.72;}return h;};
  const top=pile(.03,-.02,m.lift(.03,-.02)-.02,[[.128,.052],[.100,.043],[.106,.034],[.070,.034],[.052,.026],[.031,.022]],1),side=pile(-.30,.16,m.lift(-.30,.16)-.015,[[.074,.030],[.054,.026],[.036,.020]],-1);
  for(const [a,y,l,w,p] of [[.75,.40,.20,.054,.2],[2.35,.30,.17,.050,.55],[-1.10,.34,.18,.052,.85]]){
    const c=Math.cos(a),s=Math.sin(a);let r=.55;while(r>.05&&m.lift(c*r,s*r)<y)r-=.01;const phase=p;
    sheet(cloth,(u,t)=>{const k=t<.02?0:t-.02;let e=r+.012+k*.62;const h=y-.005-k*.78;while(e<.62&&m.lift(c*e,s*e)>h-.012)e+=.008;return [c*e-s*(u-.5)*w,Math.max(.012,h),s*e+c*(u-.5)*w];},{cols:1,rows:[0,.03,l*.45,l*.75,l],dye:(u,t)=>mul([.92,.94,.90],.72+.30*smooth(t,0,.06)),phase,slack:.9});
  }
  return {body:m,cloth};
}

const posts={
  stern:()=>jangseung({seed:3,top:2.0,eye:1.655,text:'天下大將軍',hat:{tilt:-.03,x:0,h:.185},axis:[[-.34,.035,-.02,.176],[.3,.014,-.022,.170],[.8,-.024,-.018,.166],[1.25,-.018,-.006,.172],[1.65,.006,.0,.178],[2.2,.012,.0,.172]],
    brow:[[.022,.050,.020,.024],[.072,.078,.022,.026],[.142,.122,-.002,.015]],eyes:{gap:.080,r:.054,look:[0,-.006],pupil:.0175,odd:.94,dy:.003},nose:{x:0,drop:.155,out:.046,r:.046,wing:.050},folds:[[[.060,-.165],[.112,-.205],[.138,-.275]]],
    mouth:{x:0,y:.268,w:.112,h:.031,curl:-1.9,teeth:[[-.080,.0135,1,1.15],[-.046,.0165,1,1.25],[-.010,.0165,1,1.3],[.027,.0165,1,1.25],[.066,.0165,1,1.2],[-.060,.0150,0,.8],[-.026,.0150,0,.8],[.044,.0160,0,.8]]},knots:[[2.4,.72,.026,.022],[-2.0,1.12,.022,.020]]}),
  laugh:()=>jangseung({seed:11,top:2.0,eye:1.640,text:'地下女將軍',wood:'HR_heart',axis:[[-.34,-.022,.0,.182],[.3,.010,-.012,.172],[.75,.040,-.016,.164],[1.2,.028,-.006,.170],[1.6,.004,.004,.180],[2.2,-.006,.0,.178]],
    brow:[[.026,.076,.014,.020],[.080,.106,.014,.023],[.146,.078,-.006,.014]],eyes:{gap:.080,r:.055,look:[.004,.004],cross:.010,pupil:.0165,odd:1.06},nose:{x:.05,drop:.130,out:.050,r:.054,wing:.056},cheek:1.3,folds:[[[.074,-.150],[.128,-.190],[.146,-.250]]],
    mouth:{x:.004,y:.292,w:.122,h:.046,curl:3.4,skew:.05,teeth:[[-.074,.0165,1,.80],[-.036,.0175,1,.85],[.040,.0180,1,.85],[.078,.0150,1,.75],[-.016,.0170,0,.72],[.060,.0160,0,.66]]},
    roots:[[.5,1.90,.12,.75,.024],[1.5,1.88,.11,.95,.027],[2.6,1.92,.10,.9,.026],[-.6,1.91,.12,1.1,.022],[-1.6,1.87,.12,.70,.028],[-2.5,1.90,.12,1.0,.024]],knots:[[2.9,1.30,.024,.022]]}),
  split:()=>jangseung({seed:7,top:2.10,splinter:.24,eye:1.660,wood:'HR_heart',age:.85,shade:.92,axis:[[-.34,.0,-.012,.188],[.3,.012,-.016,.178],[.8,.030,-.022,.168],[1.25,.018,-.012,.170],[1.65,-.012,.0,.176],[2.2,-.040,.006,.166]],
    brow:[[.026,.066,.016,.024],[.078,.094,.014,.024],[.142,.086,-.004,.015]],eyes:{gap:.080,r:.056,look:[.002,-.002],pupil:.0185},nose:{x:0,drop:.150,out:.044,r:.050,wing:.052},folds:[[[.064,-.165],[.116,-.210],[.138,-.280]]],
    mouth:{x:0,y:.275,w:.116,h:.040,curl:-.4,teeth:[[.030,.0175,1,1.0],[.076,.0150,1,.8],[.050,.0165,0,.8]]},knots:[[2.2,.86,.028,.030],[1.9,1.44,.020,.016]],
    split:(X,y,Z)=>{const x0=-.004+.060*(noise(Z*8+3,y*1.5,4)-.5)+.022*(noise(Z*34,y*2.6,9)-.5),yb=1.165+.15*(noise(X*16,Z*14,5)-.35)+.07*(noise(X*52,Z*46,6)-.5),w=.030*smooth(y,.52,1.25);return Math.max(Math.min(x0-X,y-yb),Math.min(w-Math.abs(X+.020+.012*Math.sin(y*9)),Z-.02));}}),
  asleep:()=>jangseung({seed:19,top:1.98,eye:1.600,age:.35,shade:.88,sleep:true,hat:{tilt:.13,x:.012,h:.160,nod:.10},axis:[[-.34,-.056,.0,.180],[.3,-.044,-.014,.170],[.8,-.034,-.022,.164],[1.25,-.004,-.014,.170],[1.62,.004,.004,.178],[2.2,.004,.022,.172]],
    brow:[[.030,.074,.012,.020],[.084,.084,.012,.022],[.146,.052,-.008,.014]],eyes:{gap:.080,r:.054,look:[0,0],pupil:.016},nose:{x:-.04,drop:.168,out:.040,r:.047,wing:.046},cheek:.7,folds:[],
    mouth:{x:.012,y:.285,w:.078,h:.023,curl:-1.0,skew:-.12,teeth:[[-.022,.0150,1,1.0],[.028,.0160,1,.9]]},knots:[[-2.6,.95,.026,.026],[2.0,.50,.024,.020]]}),
};
export const models={
  stretcher:[stretcher,{reach:.30,floor:.14,mid:.38,far:.12}],
  offering_altar:[offeringAltar,{reach:.22,floor:.16,mid:.42,far:.14,error:.02}],
  binding_post:[bindingPost,{reach:.16,floor:.40,mid:.40,far:.14,error:.012}],
  binding_wood:[bindingWood,{reach:.18,floor:.38,mid:.40,far:.14,error:.012}],
  bell_rack:[bellRack,{reach:.16,floor:.20,mid:.42,far:.16,error:.02}],
  candle:[candle,{reach:.12,floor:.24,mid:.5,far:.22,error:.03}],
  oil_lamp:[oilLamp,{reach:.12,floor:.24,mid:.5,far:.22,error:.03}],
  pine_torch:[pineTorch,{reach:.20,floor:.16,mid:.45,far:.18,error:.02}],
  spirit_cairn:[spiritCairn,{reach:.30,floor:.12,mid:.42,far:.14}],
  bier:[()=>bier(),{reach:.45,floor:.12,mid:.36,far:.10,error:.03}],
  bier_empty:[()=>bier(true),{reach:.45,floor:.12,mid:.36,far:.10,error:.03}],
  manjang_v1:[manjang.poor,{reach:.12,mid:.45,far:.16}],
  manjang_v2:[manjang.hills,{reach:.12,mid:.45,far:.16}],
  manjang_v3:[manjang.name,{reach:.12,mid:.45,far:.16}],
  jangseung_v1:[posts.stern,{reach:.30,floor:.10,mid:.34,far:.09,error:.05}],
  jangseung_v2:[posts.laugh,{reach:.30,floor:.10,mid:.34,far:.09,error:.05}],
  jangseung_v3:[posts.split,{reach:.30,floor:.10,mid:.34,far:.09,error:.05}],
  jangseung_v4:[posts.asleep,{reach:.30,floor:.10,mid:.34,far:.09,error:.05}],
};

import {floors,mastFoot,mastScale,scales,sidesOf} from './pagoda-plan.mjs';
import {THREE} from '../../../characters/world-api.mjs';

// Still pieces in one material, drawn as one: same corners, same light, one call.
const gather=(name,parts)=>{
  let corners=0,sides=0;for(const {geometry:g} of parts){const n=g.attributes.position.count;corners+=n;sides+=g.index?.count??n;}
  const at=new Float32Array(corners*3),facing=new Int16Array(corners*4),tint=new Uint8Array(corners*4).fill(255),index=new Uint32Array(sides),v=new THREE.Vector3(),turn=new THREE.Matrix3();let base=0,k=0;
  for(const {geometry:g,matrixWorld} of parts){
    const {position,normal,color}=g.attributes,n=position.count;turn.getNormalMatrix(matrixWorld);
    for(let i=0,a=base*3,b=base*4;i<n;i++,a+=3,b+=4){
      v.fromBufferAttribute(position,i).applyMatrix4(matrixWorld);at[a]=v.x;at[a+1]=v.y;at[a+2]=v.z;
      v.fromBufferAttribute(normal,i).applyNormalMatrix(turn);facing[b]=Math.round(v.x*32767);facing[b+1]=Math.round(v.y*32767);facing[b+2]=Math.round(v.z*32767);
      if(color){tint[b]=Math.round(color.getX(i)*255);tint[b+1]=Math.round(color.getY(i)*255);tint[b+2]=Math.round(color.getZ(i)*255);}
    }
    for(let i=0,m=g.index?.count??n;i<m;i++)index[k++]=base+(g.index?g.index.getX(i):i);
    base+=n;
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(at,3));g.setAttribute('normal',new THREE.BufferAttribute(facing,4,true));g.setAttribute('color',new THREE.BufferAttribute(tint,4,true));g.setIndex(new THREE.BufferAttribute(index,1));
  const mesh=new THREE.Mesh(g,parts[0].material);mesh.name=name;mesh.castShadow=mesh.receiveShadow=false;return mesh;
};

// What every coast chapter shares: the tower on its cape, gulls, and things that float.
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const wave=(x,y,s)=>Math.sin(x*1.7+s)*Math.sin(y*1.3-s*.7)+.5*Math.sin(x*3.9-y*2.7+s*2.1)+.25*Math.sin(x*8.3+y*7.1+s);

/** 망해탑, far off: a cape with the tower on it. `at` its foot, `height` of the cape,
 * `size` of the tower against the real one (a lens sees 200 m at most: far means small), `lamp` 0..1. */
export function farTower(ctx,{at,size=.4,height=9,long=34,wide=13,yaw=0,lamp=()=>0,rock=[.060,.063,.064],green=[.040,.050,.038],level=2}){
  height*=1.5;size*=.62; // a wall of rock first, and the tower on the edge of it
  const group=new THREE.Group();group.name='far cape';group.position.set(at[0],0,at[1]);group.rotation.y=yaw;ctx.still.add(group);
  // Walls in beds, split by joints, broken into buttresses; a back of grass running down landward.
  const na=132,nh=26,nt=9,p=[],c=[],ix=[],roll=(i,k=0)=>{const v=Math.sin(i*127.1+k*311.7+at[0])*43758.5453;return v-Math.floor(v);};
  const crest=u=>-5+(height+5)*Math.pow(1-.66*smooth(u,-.25,.7),.62)*(1-.94*smooth(u,.55,1));
  const col=[...Array(na)].map((_,i)=>{const a=i/na*6.2832,k=Math.floor(i/4.4+roll(Math.floor(i/11),5)),r=1+.15*wave(Math.cos(a)*3,Math.sin(a)*3,at[1]*.1)+.30*(roll(k,1)-.5)-(roll(k,8)<.24?.17:0);return {a,k,r};});
  const put=(x,y,z,k,g)=>{p.push(x,y,z);for(let q=0;q<3;q++)c.push((rock[q]*(1-k)+green[q]*k)*g);};
  for(let j=0;j<=nh+nt;j++)for(const {a,k,r} of col){
    const cu=Math.cos(a),sv=Math.sin(a),se=Math.sign(cu)*Math.pow(Math.abs(cu),.75),sh=Math.sign(sv)*Math.pow(Math.abs(sv),.8);
    if(j<=nh){const t=j/nh,top=crest(se*.96),y=-5+(top+5)*t*(1-.05*roll(k,2)),bed=Math.floor((y+se*1.2)*1.7),proud=(roll(Math.floor(bed/3),3)-.5)*.045+(roll(k*7+bed,4)-.5)*.07-(t>.55+.3*roll(k,9)?.07*roll(k,11):0),inn=1-.14*Math.pow(t,1.5)+proud;
      put(se*r*inn*long*.5,y,sh*r*inn*wide*.5,0,(.62+.62*roll(bed,6))*(.72+.4*t)*(roll(k,8)<.22?.42:1));
    }else{const t=(j-nh)/nt,inn=(1-.14)*(1-t),x=se*r*inn,zz=sh*r*inn,y=crest(x)+.25*wave(x*9,zz*7,3)-(1-t)*.25;put(x*long*.5,y,zz*wide*.5,smooth(t,0,.12),.78+.3*wave(x*21,zz*13,2)*.5);}
  }
  for(let j=0;j<nh+nt;j++)for(let i=0;i<na;i++){const a=j*na+i,b=j*na+(i+1)%na;ix.push(a,a+na,b,b,a+na,b+na);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
  const land=new THREE.Mesh(ctx.own(g),ctx.materials.rock);group.add(land);
  // The tower stands back from the point, on the highest of the cape, and turns the same face to every chapter.
  const u=-long*.25,t=pagoda(ctx,{at:[at[0]+u*Math.cos(yaw),at[1]-u*Math.sin(yaw)],z:crest(-.50)-1.2*size,size,yaw:.42,lit:lamp,level});
  return {group,tower:t,update(){t.update();},dispose(){t.dispose();}};
}

/** Gulls turning over a place. `centres`: [[x,y,z,radius],…]. They beat, glide, and lean into the turn. */
export function gulls(ctx,{count=12,centres,size=.5,speed=1,tint=[.86,.88,.88]}){
  // body, two inner wings, two outer wings: one small bird, folded in the shader by `aWing`.
  const p=[],w=[],c=[],tri=(a,b,d,ka,kb,kd,col)=>{for(const [q,k] of [[a,ka],[b,kb],[d,kd]]){p.push(...q);w.push(k);c.push(...col);}},white=[1,1,1],grey=[.52,.56,.60],dark=[.09,.09,.10];
  tri([0,.02,-.42],[.07,0,.05],[-.07,0,.05],0,0,0,white);tri([.07,0,.05],[0,.01,.44],[-.07,0,.05],0,0,0,white);tri([0,-.06,.0],[.07,0,.05],[0,.02,-.42],0,0,0,grey);
  for(const s of [-1,1]){tri([s*.05,0,-.13],[s*.05,0,.13],[s*.55,0,-.02],0,0,s*1,grey);tri([s*.55,0,-.20],[s*.05,0,-.13],[s*.55,0,-.02],s*1,0,s*1,white);tri([s*.55,0,-.20],[s*.55,0,-.02],[s*1.08,0,.06],s*1,s*1,s*2,grey);tri([s*.92,0,-.06],[s*.92,0,.02],[s*1.08,0,.06],s*1.7,s*1.7,s*2,dark);}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aWing',new THREE.Float32BufferAttribute(w,1));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  const a=new Float32Array(count*4),b=new Float32Array(count*4);
  for(let i=0;i<count;i++){const [x,y,z,r]=centres[i%centres.length];a.set([x+(ctx.rng(i,1)-.5)*r*.7,z+(ctx.rng(i,2)-.3)*r*.35,y+(ctx.rng(i,3)-.5)*r*.7,r*(.45+.7*ctx.rng(i,4))],i*4);b.set([ctx.rng(i,5)*6.283,(ctx.rng(i,6)<.7?1:-1)*(.75+.5*ctx.rng(i,7)),ctx.rng(i,8)*9,.85+.35*ctx.rng(i,9)],i*4);}
  g.setAttribute('aRing',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aRun',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=count;
  const time={value:0},m=ctx.own(new THREE.MeshBasicMaterial({color:new THREE.Color(...tint),vertexColors:true,side:THREE.DoubleSide}));
  m.onBeforeCompile=s=>{s.uniforms.gT=time;s.uniforms.gS={value:size};s.vertexShader=('attribute float aWing;attribute vec4 aRing,aRun;uniform float gT,gS;\n'+s.vertexShader).replace('#include <begin_vertex>',`
    float v=3.6/aRing.w*aRun.y,an=aRun.x+gT*v,beat=smoothstep(.1,.8,sin(gT*.33+aRun.z)),flap=sin(gT*7.5*aRun.w+aRun.z)*beat;
    vec3 q=position;float k=abs(aWing);q.y+=k*(.10+.20*flap)*min(k,1.)+max(0.,k-1.)*(-.10+.16*sin(gT*7.5*aRun.w+aRun.z-.9)*beat);
    float lean=-.45*sign(aRun.y)*clamp(9./aRing.w,.3,1.2);q.xy=mat2(cos(lean),sin(lean),-sin(lean),cos(lean))*q.xy;
    float h=an+(aRun.y>0.?0.:3.14159);q.xz=mat2(cos(h),sin(h),-sin(h),cos(h))*q.xz;
    vec3 transformed=q*gS*aRun.w+vec3(aRing.x+cos(an)*aRing.w,aRing.y+sin(gT*.4+aRun.z)*1.1,aRing.z+sin(an)*aRing.w*.72);`);};
  const mesh=new THREE.Mesh(ctx.own(g),m);mesh.name='gulls';mesh.frustumCulled=false;mesh.raycast=()=>{};ctx.group.add(mesh);
  return {mesh,update(){time.value=ctx.time*speed;}};
}

/** Boats that ride the surface. Name them in `traits.moving` too. */
export function afloat(ctx,rows){
  const boats=rows.map(([id,o={}])=>{const root=ctx.moving(id);return root&&{root,id,phase:root.position.x*.7,yaw:root.rotation.y,z:root.position.y,draft:.16,...o};}).filter(Boolean);
  return {boats,update(){const t=ctx.time;for(const b of boats){if(b.held?.())continue;const s=b.sway??1,h=ctx.sea?.height(b.root.position.x,b.root.position.z)??b.z;
    b.root.position.y=Math.max(b.floor??-9,h-b.draft);const lying=b.root.position.y>h-b.draft+.02?0:1;b.root.rotation.set(s*lying*.022*Math.sin(t*.83+b.phase),b.yaw+s*lying*.02*Math.sin(t*.31+b.phase),s*lying*.034*Math.sin(t*1.07+b.phase*1.3)+(lying?0:b.list??0));}}};
}

/** Where the swell meets rock it stands up white. `points`: [[x,z,reach,phase],…]; reach is how high it is thrown.
 * Drops keep depth (the sea is drawn over whatever does not), so a burst is many small torn dabs. */
export function spray(ctx,{points,each=54,seconds=7,tint=[.80,.86,.86],away=[0,1]}){
  const n=points.length*each,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const at=new Float32Array(n*4),go=new Float32Array(n*4);let i=0;
  for(const [k,[x,z,reach,phase=k*.37]] of points.entries())for(let j=0;j<each;j++,i++){const r=s=>ctx.rng(i,s+20),side=r(1)*2-1;at.set([x+side*1.5,ctx.sea?.level??0,z+(r(2)-.5)*.8,phase+r(3)*.05],i*4);
    go.set([side*1.5+away[0]*(.4+r(4)),reach*(.35+.65*r(5)*r(5)),(r(6)-.3)*1.2+away[1]*(.5+r(7)*1.2),.05+.17*r(8)*r(8)],i*4);}
  g.setAttribute('aAt',new THREE.InstancedBufferAttribute(at,4));g.setAttribute('aGo',new THREE.InstancedBufferAttribute(go,4));g.instanceCount=n;
  const time={value:0},level={value:0},m=ctx.own(new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{t:time,level,tint:{value:new THREE.Color(...tint)}},
    vertexShader:`attribute vec4 aAt,aGo;uniform float t,level;varying vec2 q;varying float k;
      void main(){float p=fract(t/${seconds.toFixed(1)}+aAt.w)*4.2;k=clamp(1.-p/1.75,0.,1.);q=position.xy;
        vec3 w=vec3(aAt.x+aGo.x*p,level-.12+aGo.y*(2.6*p-1.62*p*p),aAt.z+aGo.z*p);
        vec4 v=viewMatrix*vec4(w,1.);v.xy+=position.xy*aGo.w*(.6+1.5*p)*step(.001,k)*vec2(1.,1.25);gl_Position=projectionMatrix*v;if(k<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:`uniform vec3 tint;varying vec2 q;varying float k;
      void main(){float d=length(q),h=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(d>1.||h>(1.-d*d)*(.25+1.1*k))discard;gl_FragColor=vec4(tint*(.62+.38*k),1.);}`}));
  const mesh=new THREE.Mesh(ctx.own(g),m);mesh.name='spray';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.castShadow=false;ctx.group.add(mesh);
  return {mesh,update(){time.value=ctx.time;level.value=ctx.sea?.level??0;}};
}

/** Ropes that hang between points: rows of [[x,y,z],[x,y,z],sag,radius]; and nets hung from them: `nets` rows of
 * {a:[x,y,z],b:[x,y,z],drop,sag,mesh}. The wind moves them a little; a net at rest never lies flat. */
export function rigging(ctx,{ropes=[],nets=[],tint=[.115,.095,.070],sway=.10}){
  const g=[],mat=ctx.own(new THREE.MeshStandardMaterial({color:new THREE.Color(...tint),roughness:.95})),time={value:0};
  mat.onBeforeCompile=s=>{s.uniforms.rT=time;s.vertexShader=('attribute float aLoose;uniform float rT;\n'+s.vertexShader).replace('#include <begin_vertex>',`vec3 transformed=position;float b=position.x*.21+position.z*.17;transformed+=aLoose*${sway.toFixed(3)}*vec3(sin(rT*.9+b),.35*sin(rT*1.3+b*1.7),cos(rT*.7+b));`);};
  const tube=(points,loose,r,sides=5)=>{const P=points.map(([x,y,z])=>new THREE.Vector3(x,z,y)),n=P.length,p=[],q=[],l=[],ix=[],up=new THREE.Vector3(0,1,0);
    for(let i=0;i<n;i++){const d=P[Math.min(n-1,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize(),e=new THREE.Vector3().crossVectors(Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):up,d).normalize(),f=new THREE.Vector3().crossVectors(d,e);
      for(let k=0;k<sides;k++){const a=k/sides*6.2832,o=e.clone().multiplyScalar(Math.cos(a)).addScaledVector(f,Math.sin(a));p.push(P[i].x+o.x*r,P[i].y+o.y*r,P[i].z+o.z*r);q.push(o.x,o.y,o.z);l.push(loose[i]);}}
    for(let i=0;i<n-1;i++)for(let k=0;k<sides;k++){const a=i*sides+k,b=i*sides+(k+1)%sides;ix.push(a,b,a+sides,b,b+sides,a+sides);}
    g.push({p,q,l,ix});};
  const at=(a,b,t,sag)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-4*sag*t*(1-t)];
  for(const [a,b,sag=1,r=.09] of ropes){const n=14;tube([...Array(n+1)].map((_,i)=>at(a,b,i/n,sag)),[...Array(n+1)].map((_,i)=>4*(i/n)*(1-i/n)),r);}
  for(const [ni,{a,b,drop=5,sag=1,cell=.62,r=.022}] of nets.entries()){
    const w=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=Math.max(4,Math.round(w/cell)),ny=Math.max(3,Math.round(drop/cell)),side=[-(b[1]-a[1])/w,(b[0]-a[0])/w];
    const node=(i,j)=>{const t=i/nx,v=j/ny,q=at(a,b,t,sag),bag=Math.sin(v*3.0)*(.5+.4*Math.sin(t*5.1+ni*2))*drop*.12,ragged=1-.36*Math.max(0,Math.sin(t*9.1+ni*3.3))*v;return [q[0]+side[0]*bag,q[1]+side[1]*bag,q[2]-v*drop*ragged*(1-.12*Math.sin(t*7+ni))];};
    for(let i=0;i<=nx;i++)for(const s of [-1,1]){const pts=[],loose=[];for(let j=0;j<=ny;j++){const k=i+s*(j%2?.5:0)*(1);if(k<0||k>nx)break;pts.push(node(k,j));loose.push(j/ny);}if(pts.length>2)tube(pts,loose,r,3);}
  }
  let count=0;for(const x of g)count+=x.l.length;
  const p=new Float32Array(count*3),q=new Float32Array(count*3),l=new Float32Array(count),ix=[];let o=0;
  for(const x of g){p.set(x.p,o*3);q.set(x.q,o*3);l.set(x.l,o);for(const i of x.ix)ix.push(i+o);o+=x.l.length;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));geo.setAttribute('normal',new THREE.BufferAttribute(q,3));geo.setAttribute('aLoose',new THREE.BufferAttribute(l,1));geo.setIndex(ix);
  const mesh=ctx.mesh(geo,mat,{role:'none'});mesh.name='rigging';mesh.castShadow=true;mesh.frustumCulled=false;return {mesh,update(){time.value=ctx.time;}};
}

/** Rain driven by the wind, round the lens. `amount` 0..1. */
export function rain(ctx,{count=2600,slant=[.34,.16],amount=()=>1,tint=[.42,.52,.60]}={}){
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const at=new Float32Array(count*4);for(let i=0;i<count;i++)at.set([ctx.rng(i,1),ctx.rng(i,2),ctx.rng(i,3),ctx.rng(i,4)],i*4);g.setAttribute('aAt',new THREE.InstancedBufferAttribute(at,4));g.instanceCount=count;
  const u={rT:{value:0},rA:{value:1},rC:{value:new THREE.Color(...tint)}},m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:u,
    vertexShader:`attribute vec4 aAt;uniform float rT,rA;varying float k;
      void main(){vec3 box=vec3(34.,20.,34.),run=vec3(${slant[0].toFixed(3)},-1.,${slant[1].toFixed(3)}),c=cameraPosition+vec3(0.,-6.,0.);float v=17.+7.*aAt.w;
        vec3 p=aAt.xyz*box+run*rT*v;p=mod(p-c+box*.5,box)-box*.5+c;vec3 d=normalize(run),side=normalize(cross(d,cameraPosition-p));float far=length(cameraPosition-p);
        p+=side*position.x*(.0035+.0007*far)-d*position.y*(.55+.5*aAt.w);k=step(aAt.w,rA)*smoothstep(1.2,4.,far)*(1.-smoothstep(13.,18.,far))*(.35+.65*position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:'uniform vec3 rC;varying float k;void main(){gl_FragColor=vec4(rC*k*.34,1.);}'}));
  const mesh=new THREE.Mesh(ctx.own(g),m);mesh.name='rain';mesh.frustumCulled=false;mesh.raycast=()=>{};ctx.group.add(mesh);
  return {mesh,update(){u.rT.value=ctx.time%600;u.rA.value=amount();mesh.visible=u.rA.value>.01;}};
}

/** 망해탑 on the horizon: always up the picture, always the same tower. at:[x,y] on the map, z its foot,
    size against the real one, lit(ctx):0..1 how much of it has fire, from the lamp floor up and down. */
export function pagoda(ctx,{at,z=0,size=1,yaw=0,lit=()=>0,rock=null,level=2,glow=2.4}){
  const group=new THREE.Group();group.name='망해탑';group.position.set(at[0],z,at[1]);group.scale.setScalar(size);group.rotation.y=yaw;ctx.still.add(group);
  const panes=[],sorts=new Map(),frame=new THREE.Group();let gone=false;
  // So far off the whole tower is one thing: every storey's wood, stone and tiles go together, its paper by storeys, as each has its own fire.
  const part=(root,y,s,i,turn=0)=>{const lods=root.children.filter(o=>/^lod\d$/.test(o.name)).sort((a,b)=>a.name<b.name?-1:1),o=(lods[Math.min(level,lods.length-1)]??root).clone(true);o.visible=true;o.position.y=y;o.rotation.y=turn;o.scale.setScalar(s);frame.add(o);
    o.traverse(m=>{if(!m.isMesh)return;const paper=/paper/i.test(m.material.name),key=m.material.name+(paper?i:'');if(!sorts.has(key))sorts.set(key,{paper,i,parts:[]});sorts.get(key).parts.push(m);});};
  const build=()=>{frame.updateMatrixWorld(true);
    for(const [name,{paper,i,parts}] of sorts){
      const mesh=gather(name,parts),m=mesh.material=ctx.own(mesh.material.clone());ctx.own(mesh.geometry);group.add(mesh);
      if(paper&&i!==undefined){m.emissive?.setRGB(1,.48,.17);m.emissiveIntensity=0;panes.push({m,i});}else if(!paper)m.color?.setRGB(.30,.31,.34);
    }group.updateMatrixWorld(true);sorts.clear();frame.clear();};
  Promise.all(['pg-side','pg-wall','pg-gate','pg-open','pg-cap','mast'].map(n=>ctx.loadProp('places/'+n+'.glb','far'))).then(([side,wall,gate,open,cap,mast])=>{if(gone||!side||!wall||!gate||!open||!cap||!mast)return;const kinds={side,wall,gate,open};
    for(let n=1;n<=9;n++)for(const [q,k] of sidesOf(n).entries())part(kinds[k],floors[n-1],scales[n-1],n-1,q*Math.PI/2);part(cap,floors[8],scales[8]);part(mast,mastFoot,mastScale);build();}).catch(()=>{});
  if(rock)rock(group);
  return {group,update(){const v=lit(ctx);for(const {m,i} of panes)m.emissiveIntensity=glow*THREE.MathUtils.clamp(v*9-Math.abs(i-5)*1.5,0,1)*(.86+.14*Math.sin(ctx.time*2.3+i*1.7));},dispose(){gone=true;}};
}

/** Boats under sail, coming in. rows: [[from x,y],[to x,y]]; each slows as it nears and is where it was after a while. */
export function sails(ctx,{rows,seconds=140,model='places/fisher-sail.glb'}){
  const group=new THREE.Group();group.name='sails';ctx.group.add(group);const boats=[];let gone=false;
  ctx.loadProp(model,'far').then(root=>{if(!root||gone)return;const lods=root.children.filter(o=>/^lod\d$/.test(o.name)).sort((a,b)=>a.name<b.name?-1:1),base=lods[Math.min(1,lods.length-1)]??root;
    for(const [i,[a,b]] of rows.entries()){const o=new THREE.Group(),h=base.clone(true);h.visible=true;h.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=false;});o.add(h);o.scale.setScalar(1.25);group.add(o);boats.push({o,a,b,k:i*.13,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])});}
  }).catch(()=>{});
  return {group,update(){const t=ctx.time;for(const {o,a,b,k,yaw} of boats){const u=Math.min(1,k*.6+t/seconds),e=1-Math.pow(1-u,1.7),x=a[0]+(b[0]-a[0])*e,y=a[1]+(b[1]-a[1])*e;o.position.set(x,(ctx.sea?.height(x,y)??0)-.12,y);o.rotation.set(.03*Math.sin(t*.8+k*9),yaw,.05*Math.sin(t*.6+k*7));}},dispose(){gone=true;}};
}

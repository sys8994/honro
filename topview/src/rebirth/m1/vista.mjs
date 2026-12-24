import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';
import {fogGLSL} from '../pipeline.mjs';
import {PASS} from './pass.mjs';

// What is seen beyond the play field, painted in ranks like a folding screen:
// wooded spurs with mist lying at their feet, and north of the crest a river
// that winds away under the moon while a line of small lights walks its bank.
// Every rank is a tall card at its true place, so it still slides against the
// next when the lens moves. The crowns are the pines of the pass itself, baked
// side-on into sky/crowns.webp (RG normal, B leaf shade, A cover; 64 m by 8 m).
const {smoothstep,lerp}=THREE.MathUtils;
const seeded=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);};
const rad=Math.PI/180;

const exit=PASS.route.at(-1);

// --- Ground outside the compiled map ---------------------------------------
// The real slope runs on for a few steps past the crest; then the painting
// takes over. South and east the hills do the same behind their first woods.
const edge=-66,brow=-101;
export const beyondPainted=(x,y)=>y<brow||y>126||x<-108||x>122;
// Nothing may grow in the gap that opens on the river.
export const inView=(x,y)=>y<exit[1]-2&&Math.abs(x-exit[0]-1)<4.5+(exit[1]-y)*.44;
export function farGround(x,y,hill,rough){
  if(y>=edge)return hill;
  return lerp(hill,-9+rough*5+Math.max(0,Math.abs(x-16)-34)*.34,smoothstep(edge-y,0,33));
}

// --- The painting ------------------------------------------------------------
// Everything is composed from where 설오 stands on the crest: compass bearing
// (0 north, 90 east), distance, and the height of a ridge above eye level in
// degrees. `size` shrinks the trees, `air` is how much evening lies in front.
const stand=[exit[0]-.1,exit[1]+2.6],eye=28.6;
const north=[
  {r:188,size:.20,air:.56,foot:9,line:[[-66,2.2],[-50,2.6],[-38,1.0],[-27,.9],[-16,-1.2],[-6,-2.6],[4,-4.4],[9,-6.0]]},
  {r:180,size:.23,air:.46,foot:9,line:[[-7,-6.2],[0,-4.4],[9,-3.5],[17,-1.4],[27,-.9],[37,1.6],[50,.9],[68,2.6]]},
  {floor:true},
  {r:163,size:.30,air:.33,foot:9,line:[[-66,.2],[-52,-.2],[-41,-2.2],[-31,-2.6],[-22,-4.9],[-13,-6.7],[-6,-8.6],[-1,-10.4]]},
  {r:143,size:.36,air:.23,foot:9,line:[[9,-13.4],[13,-11.2],[20,-7.9],[28,-6.3],[38,-3.1],[48,-2.2],[58,-.2],[68,.6]]},
  {r:116,size:.52,air:.12,foot:10,line:[[-68,-1.8],[-54,-3.8],[-43,-5.8],[-34,-9.2],[-27,-12.4],[-21,-16.8],[-17,-20.4]]},
  {r:94,size:.68,air:.06,foot:10,line:[[26,-23.4],[31,-17.6],[37,-13.0],[45,-9.0],[55,-6.2],[68,-3.6]]},
];
// Behind the inn: the far side of its valley, then range after range. Toward
// the setting sun they come down to the valley floor one behind the other.
const south=[
  {ring:140,size:.42,air:.46,foot:15,line:[[104,-1.0],[118,.9],[131,-.6],[143,1.4],[156,.1],[168,-1.6],[179,.3],[191,1.7],[204,-.1],[218,1.0],[231,-.2],[241,-1.4],[251,-5.6],[262,-14]]},
  {ring:127,size:.60,air:.28,foot:14,line:[[104,-3.2],[119,-2.4],[133,-4.1],[147,-2.7],[159,-4.4],[171,-5.6],[183,-4.0],[196,-2.6],[210,-3.9],[224,-2.7],[236,-4.4],[246,-8.4],[256,-16]]},
  {ring:113,size:.86,air:.13,foot:13,line:[[104,-5.8],[120,-6.4],[134,-7.0],[149,-6.1],[161,-7.6],[174,-8.6],[187,-7.4],[201,-6.2],[215,-7.0],[229,-6.0],[240,-8.2],[250,-13],[258,-19]]},
];
const spline=(line,a)=>{
  if(a<=line[0][0])return line[0][1];
  for(let i=1;i<line.length;i++)if(a<=line[i][0]){
    const p=line[Math.max(0,i-2)],q=line[i-1],s=line[i],u=line[Math.min(line.length-1,i+1)],t=(a-q[0])/(s[0]-q[0]),w=s[0]-q[0];
    const m=(s[1]-p[1])/(s[0]-p[0])*w,n=(u[1]-q[1])/(u[0]-q[0])*w,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*q[1]+(t3-2*t2+t)*m+(3*t2-2*t3)*s[1]+(t3-t2)*n;
  }
  return line.at(-1)[1];
};
// Old folded hills: long backs broken by shoulders, never an even wave.
const ragged=(a,k)=>{const f=(w,p)=>{const t=a/w+p,i=Math.floor(t),u=t-i;return lerp(seeded(i,k),seeded(i+1,k),u*u*(3-2*u))-.5;},c=(w,p)=>1-Math.abs(2*(a/w+p-Math.floor(a/w+p))-1);
  return f(6.1,k)*1.5+f(2.7,k*2)*.8+c(9.7,k*.37)*.9*seeded(Math.floor(a/9.7+k*.37),k+9)-.3+f(1.1,k)*.22;};

// The valley floor climbs a little with distance: two kilometres of it fold
// into the last hundred metres the lens can reach.
const floorAt=r=>-5.2+9.5*((r-60)/122)**2;
const polar=(bearing,r)=>[stand[0]+Math.sin(bearing*rad)*r,stand[1]-Math.cos(bearing*rad)*r];
// Bearing, distance, breadth.
const river=[[-46,64,15],[-33,70,14.5],[-17,79,14],[-1,90,13],[11,103,12.2],[16.5,117,11.4],[13,129,10.4],[3.5,137.5,9.4],[-6.5,144.5,8.6],[-10,152.5,7.8],[-4.5,160,7],[4,166,6.2],[10,171.5,5.4],[11.5,177,4.6],[8,181,3.8]];
const course=(()=>{
  const at=river.map(([a,r])=>polar(a,r)),curve=new THREE.CatmullRomCurve3(at.map(([x,y])=>new THREE.Vector3(x,0,y)),false,'centripetal');
  const n=96,rows=[];let long=0,last=null;
  for(let i=0;i<=n;i++){
    const t=i/n,p=curve.getPoint(t),d=curve.getTangent(t),k=t*(river.length-1),j=Math.min(river.length-2,k|0),r=Math.hypot(p.x-stand[0],p.z-stand[1]);
    if(last)long+=p.distanceTo(last);last=p;
    rows.push({x:p.x,y:p.z,z:floorAt(r),nx:-d.z,ny:d.x,half:lerp(river[j][2],river[j+1][2],k-j)/2,long});
  }
  return rows;
})();

const lightGLSL=`
  uniform vec3 ridgeSun,ridgeSky,rim;uniform sampler2D cloudMap;uniform vec4 rbWind;uniform float moonlight;uniform vec3 moonAt;
  ${fogGLSL}
  vec3 eveningAir(vec3 d,float far_){return mix(fogRadiance(d),mix(fogRadiance(d),rim,.55),far_);}
`;
function paint(uniforms){
  return new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`
    attribute vec4 rank;attribute vec4 look;varying vec4 vRank,vLook;varying vec3 vAt;
    void main(){vRank=rank;vLook=look;vAt=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`
    varying vec4 vRank,vLook;varying vec3 vAt;uniform sampler2D crownMap;
    ${lightGLSL}
    void main(){
      vec3 d=normalize(vAt-cameraPosition);
      vec2 toward=vec2(d.x,d.z)/max(1e-4,length(d.xz));
      if(vLook.w>.5){
        // Meadow and river woods under drifting mist.
        vec2 q=vAt.xz;
        float drift=rbWind.z*.006,broad=texture2D(cloudMap,q*.0062+vec2(drift,.2)).g,fine=texture2D(cloudMap,q*vec2(.021,.034)-vec2(drift*1.6,0.)).g;
        float wood=smoothstep(.40,.62,texture2D(cloudMap,q*.017+.43).r);
        vec3 land=mix(vec3(.050,.056,.046),vec3(.018,.024,.023),wood)*(ridgeSky*1.25+ridgeSun*.42);
        float lie=smoothstep(.34,.70,broad*.62+fine*.38);
        float mist=clamp(vLook.x+lie*vLook.y,0.,.97);
        gl_FragColor=vec4(mix(land,eveningAir(d,vLook.x)*(1.+.35*lie),mist),vLook.z);
        return;
      }
      float u=vRank.x,v=vRank.y,seed=vRank.z,size=vRank.w,air=vLook.x,foot=vLook.y;
      vec2 span=vec2(64.*size,8.*size),dx=vec2(dFdx(u),dFdx(v))/span,dy=vec2(dFdy(u),dFdy(v))/span;
      float step_=2.1*size,front=floor((span.y-v)/step_);
      // Rows of crowns down the slope, the nearest first.
      vec3 tone=vec3(0.);float cover=0.;
      vec3 back=vec3(toward.x,0.,toward.y),right=vec3(-toward.y,0.,toward.x);
      for(int i=0;i<4;i++){
        float k=front-float(i);
        if(k<0.||cover>.97)break;
        float ground=-k*step_,h=(v-ground)/span.y;
        if(h<0.)break;
        float roll=fract(sin(k*12.9898+seed*78.233)*43758.5453);
        vec2 at=vec2(u/span.x+roll,1.-h);
        vec4 t=textureGrad(crownMap,at,vec2(dx.x,-dx.y),vec2(dy.x,-dy.y));
        float a=smoothstep(.18,.62,t.a)*step(h,1.);
        if(a<=0.)continue;
        vec2 n=t.rg*2.-1.;
        vec3 normal=normalize(right*n.x+vec3(0.,1.,0.)*n.y-back*sqrt(max(.04,1.-dot(n,n))));
        float lit=max(0.,(dot(normal,sunDir)+.22)/1.22)*(.55+.75*h),open_=.30+.70*h;
        vec3 c=mix(vec3(.040,.050,.040),vec3(.058,.060,.040),roll)*t.b*(ridgeSky*1.45*open_*(.55+.45*n.y)+ridgeSun*.85*lit);
        tone+=(1.-cover)*a*c;cover+=(1.-cover)*a;
      }
      // Deep in the wood there is only shade between them.
      float solid=smoothstep(.35*size,-.55*size,v);
      tone+=(1.-cover)*solid*vec3(.018,.023,.020)*ridgeSky;cover+=(1.-cover)*solid;
      if(cover<.02)discard;
      tone/=cover;
      // Mist stands in the hollows: thick at the foot, torn along its top.
      float cloud=texture2D(cloudMap,vec2(u*.0105/sqrt(size)+seed*.37+rbWind.z*.0011,seed*.61+v*.010)).g;
      float deep=clamp((-v/size-foot*(.35+1.5*cloud))/(foot*1.25),0.,1.);
      float haze=1.-(1.-air)*(1.-.96*deep*deep*(3.-2.*deep));
      vec3 mistLight=eveningAir(d,air);
      gl_FragColor=vec4(mix(tone,mistLight*(1.+.25*deep*(1.-air)),haze),cover*vLook.z);
    }`});
}

function build(ranks,place){
  const at=[],rank=[],look=[],index=[];
  const push=(p,a,b)=>{at.push(p[0],p[2],p[1]);rank.push(...a);look.push(...b);return at.length/3-1;};
  ranks.forEach((row,k)=>{
    if(row.floor){
      const rows=[58,66,76,88,102,118,134,150,164,176,186],from=-72,to=72,n=24;
      for(const [j,r] of rows.entries())for(let i=0;i<=n;i++){
        const b=from+(to-from)*i/n,[x,y]=polar(b,r),t=(r-58)/128;
        const c=push([x,y,floorAt(r)],[0,0,0,1],[.03+.52*Math.pow(t,1.5),.40,smoothstep(r,58,74)*(1-smoothstep(r,177,186)),1]);
        if(i&&j)index.push(c-n-2,c-n-1,c,c-n-2,c,c-1);
      }
      return;
    }
    const {line,size,air,foot}=row,from=line[0][0],to=line.at(-1)[0],n=Math.ceil((to-from)/1.5);
    let long=0,last=null;
    for(let i=0;i<=n;i++){
      const b=from+(to-from)*i/n,[x,y]=place(row,b),far=Math.hypot(x-stand[0],y-stand[1]);
      if(last)long+=Math.hypot(x-last[0],y-last[1]);last=[x,y];
      const top=eye+far*Math.tan((spline(line,b)+ragged(b,k)*Math.min(1,.55+size*.3))*rad),deep=foot*4.2*size;
      // A spur that ends in the valley runs out under the mist.
      const tip=e=>Math.min(1,Math.abs(b-e)/5),fade=(from>-60&&from<100?tip(from):1)*(to<60||row.ring?tip(to):1);
      const rows=[[-deep,0],[-deep*.72,1],[0,1],[8.2*size,1]].map(([v,a])=>push([x,y,top+v],[long,v,k*.713+.31,size],[air,foot,a*fade*fade*(3-2*fade),0]));
      if(i)for(let j=0;j<3;j++){const c=rows[j],e=c-4;index.push(e,c,c+1,e,c+1,e+1);}
    }
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setAttribute('rank',new THREE.Float32BufferAttribute(rank,4));
  g.setAttribute('look',new THREE.Float32BufferAttribute(look,4));g.setIndex(index);g.computeBoundingSphere();
  return g;
}

export function createVista(ground,look,crowns,home=[]){
  const group=new THREE.Group(),owned=[],own=o=>{owned.push(o);return o;};group.name='REBIRTH far river';
  const crownMap=own(new THREE.Texture(crowns));
  crownMap.wrapS=THREE.RepeatWrapping;crownMap.wrapT=THREE.ClampToEdgeWrapping;crownMap.colorSpace=THREE.NoColorSpace;
  crownMap.minFilter=THREE.LinearMipmapLinearFilter;crownMap.magFilter=THREE.LinearFilter;crownMap.flipY=false;crownMap.anisotropy=4;crownMap.needsUpdate=true;
  const {ridgeSun,ridgeSky,rim,cloudMap,moonlight,moonAt}=look.sky;
  const uniforms={...wind,...look.fog,ridgeSun,ridgeSky,rim,cloudMap,moonlight,moonAt,crownMap:{value:crownMap}};
  const material=own(paint(uniforms));material.name='REBIRTH far ranks';
  // The rings behind the inn follow the outline of the map.
  const rings=(row,b)=>{const a=b*rad;return [7+Math.sin(a)*(row.ring-4),14-Math.cos(a)*row.ring];};
  const cards=[['north',build(north,(row,b)=>polar(b,row.r))],['south',build(south,rings)]];
  for(const [name,g] of cards){
    const mesh=new THREE.Mesh(own(g),material);mesh.name='far ranks '+name;mesh.renderOrder=-20;group.add(mesh);
  }
  {
    // The river: a mirror for the low sky, and a road of broken silver under the moon.
    const at=[],side=[],index=[];
    course.forEach((p,i)=>{for(const s of [-1,1]){const w=p.half*1.35;at.push(p.x+p.nx*w*s,p.z+.05,p.y+p.ny*w*s);side.push(s*1.35,p.long,p.half,i/(course.length-1));}
      if(i){const k=i*2;index.push(k-2,k-1,k,k,k-1,k+1);}});
    const g=own(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setAttribute('side',new THREE.Float32BufferAttribute(side,4));g.setIndex(index);
    const m=own(new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`
      attribute vec4 side;varying vec4 vSide;varying vec3 vAt;void main(){vSide=side;vAt=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec4 vSide;varying vec3 vAt;
      ${lightGLSL}
      void main(){
        vec3 d=normalize(vAt-cameraPosition);float t=rbWind.z;
        float wander=texture2D(cloudMap,vec2(vSide.y*.0085,vSide.x*.03+.3)).g-.5,bars=texture2D(cloudMap,vec2(vSide.y*.021,vSide.x*.11)).r;
        float bank=abs(vSide.x+wander*.75)+.42*smoothstep(.50,.72,bars);
        float a=1.-smoothstep(.70,1.02,bank);
        // Ripples lie across the line of sight whichever way the water runs.
        vec2 q=vec2(dot(vAt.xz,vec2(-d.z,d.x)),length(vAt.xz-cameraPosition.xz));
        float slow=texture2D(cloudMap,q*vec2(.011,.050)+vec2(t*.0016,-t*.0030)).g,grain=texture2D(cloudMap,q*vec2(.034,.21)-vec2(t*.004,t*.006)).g;
        // Low sky in the water, black where the wooded bank leans over it.
        vec3 mirror=mix(rim,eveningAir(vec3(d.x,abs(d.y),d.z),0.),.4)*mix(.80,1.35,smoothstep(.36,.66,slow));
        mirror*=mix(.30,1.,smoothstep(.02,.50,1.-bank));
        float under=max(0.,dot(normalize(d.xz),normalize(moonAt.xz)));
        float road=pow(under,5.)*.45+pow(under,40.)*1.0,spark=smoothstep(.36,.76,grain*.5+slow*.5);
        mirror+=moonlight*vec3(.30,.38,.52)*(.10+road*(.34+1.0*spark*spark))*smoothstep(.0,.35,1.-bank);
        float air=.05+.50*vSide.w*vSide.w;
        gl_FragColor=vec4(mix(mirror,eveningAir(d,vSide.w),air),a*smoothstep(1.,.90,vSide.w));
      }`}));m.name='REBIRTH far river';
    const mesh=new THREE.Mesh(g,m);mesh.name='far river';mesh.renderOrder=-19;group.add(mesh);
  }
  {
    // The procession on the far bank: bearers' lanterns two by two, the bier
    // among them, and the light each one lays on the water.
    const way=[],from=Math.round(course.length*.375),to=Math.round(course.length*.665),points=15;
    for(let i=0;i<points;i++){
      const p=course[Math.round(lerp(from,to,i/(points-1)))],s=Math.sign((p.x+p.nx-stand[0])**2+(p.y+p.ny-stand[1])**2-(p.x-p.nx-stand[0])**2-(p.y-p.ny-stand[1])**2);
      way.push(new THREE.Vector4(p.x+p.nx*s*(p.half+1.7),p.z+1.1,p.y+p.ny*s*(p.half+1.7),0));
    }
    let long=0;for(let i=1;i<points;i++){const a=way[i],b=way[i-1];long+=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);a.w=long;}
    // They fill the whole bank, so the line has neither head nor tail to watch.
    const rows=[],pairs=Math.floor(long/1.7),gap=long/pairs;
    for(let i=0;i<pairs;i++)for(const s of [-1,1])if(seeded(i*2+s,5)>.30&&i%7!==5)rows.push([(i+.95*seeded(i*2+s,7))*gap,s*.75,seeded(i*3+s,9),1]);
    for(const [x,y] of [[-.9,-.5],[-.3,.5],[.3,-.5],[.9,.5]])rows.push([long*.42+x,y,.5+x*.3,2]);
    const count=rows.length,g=own(new THREE.InstancedBufferGeometry());
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(rows.flat()),4));g.instanceCount=count;
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(way[7].x,way[7].y,way[7].z),42);
    for(const glint of [true,false]){
      const m=own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...wind,way:{value:way}},vertexShader:`
        uniform vec4 rbWind,way[${points}];attribute vec4 seed;varying vec2 vAt;varying vec2 vGain;
        void main(){
          float t=rbWind.z,s=mod(seed.x+t*.11,${long.toFixed(2)});
          vec3 at=way[0].xyz,on=vec3(0.);
          for(int i=1;i<${points};i++)if(s<=way[i].w){on=way[i].xyz-way[i-1].xyz;at=way[i-1].xyz+on*(s-way[i-1].w)/(way[i].w-way[i-1].w);break;}
          vec3 aside=normalize(vec3(at.x-cameraPosition.x,0.,at.z-cameraPosition.z));
          at+=aside*seed.y;at.y+=.09*sin(t*2.1+seed.z*30.)+(seed.w>1.5?.55:0.);
          float ends=smoothstep(0.,4.,s)*smoothstep(0.,4.,${long.toFixed(2)}-s);
          ${glint?`at-=aside*(4.4+seed.y);at.y-=1.6;`:''}
          vec4 v=viewMatrix*vec4(at,1.);
          vAt=position.xy;vGain=vec2((.84+.16*sin(t*(4.+seed.z*3.)+seed.z*40.))*ends*(seed.w>1.5?1.:.35+.65*seed.z),seed.w);
          v.xy+=position.xy*${glint?'vec2(.30,1.9)':'(seed.w>1.5?1.5:1.05)'};gl_Position=projectionMatrix*v;
        }`,fragmentShader:`varying vec2 vAt;varying vec2 vGain;
        void main(){float r=length(vAt);if(r>1.)discard;
          ${glint?`float a=(1.-r)*(1.-r)*(.6+.4*sin(vAt.y*17.+vGain.x*9.));gl_FragColor=vec4(vec3(1.10,.46,.15)*a*vGain.x,1.);`
          :`float core=smoothstep(.30,.10,r),halo=pow(1.-r,3.);vec3 c=vGain.y>1.5?vec3(1.,.78,.52):vec3(1.,.55,.23);
          gl_FragColor=vec4((c*core*5.5+vec3(1.,.42,.14)*halo*.60)*vGain.x,1.);`}}`}));
      const lights=new THREE.Mesh(g,m);lights.name=glint?'far lights on water':'far lights';lights.renderOrder=-18;group.add(lights);
    }
  }
  group.traverse(o=>{o.raycast=()=>{};o.matrixAutoUpdate=false;});
  // Lit lamps and the inn from far across the valley. By then each is smaller
  // than a pixel and stands behind a hundred boughs, yet a flame carries: the
  // light is drawn a few steps from the lens, so only what is close can hide
  // it, and the shape of the ground decides whether it is seen at all.
  const mid=home.reduce((v,p)=>v.add(p),new THREE.Vector3()).divideScalar(home.length||1);
  const lights=[...home.map(p=>({at:p,kind:1})),...(home.length?[{at:mid,kind:2}]:[]),...PASS.lamps.map(()=>({at:new THREE.Vector3(),kind:3}))];
  for(const l of lights)Object.assign(l,{open:0,seen:0,power:l.kind===3?0:1});
  const beacon=own(new THREE.InstancedBufferGeometry()),spot=new THREE.InstancedBufferAttribute(new Float32Array(lights.length*4),4),kind=new THREE.InstancedBufferAttribute(new Float32Array(lights.map(l=>l.kind)),1);
  beacon.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));beacon.setIndex([0,1,2,0,2,3]);
  beacon.setAttribute('spot',spot);beacon.setAttribute('kind',kind);beacon.instanceCount=lights.length;spot.setUsage(THREE.DynamicDrawUsage);
  const far=new THREE.Mesh(beacon,own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:wind,vertexShader:`
    uniform vec4 rbWind;attribute vec4 spot;attribute float kind;varying vec2 vAt;varying vec2 vGain;
    void main(){vec4 v=viewMatrix*vec4(spot.xyz,1.);float far=length(v.xyz),t=rbWind.z;
      vAt=position.xy;vGain=vec2(spot.w*(.92+.05*sin(t*5.1+spot.x)+.03*sin(t*11.7+spot.z)),kind);
      vec2 size=kind>2.5?vec2(max(1.6,far*.042)):kind>1.5?vec2(9.,4.2):vec2(far*.012);
      float near_=min(15.,far*.4)/far;v.xyz*=near_;v.xy+=position.xy*size*near_;
      gl_Position=projectionMatrix*v;if(spot.w<=.002)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec2 vAt;varying vec2 vGain;
    void main(){float r=length(vAt);if(r>1.)discard;float f=1.-r,a;vec3 c=vec3(1.,.50,.17);
      if(vGain.y>2.5)a=f*f*(.20+.80*exp(-r*r*14.))+3.4*exp(-r*r*210.);
      else if(vGain.y>1.5)a=f*f*.27;
      else a=f*f*.34+smoothstep(.36,.10,r)*1.9;
      gl_FragColor=vec4(c*a*vGain.x,1.);}`})));
  far.name='REBIRTH far lamps';far.renderOrder=6;far.frustumCulled=false;far.raycast=()=>{};far.visible=false;far.userData.overAir=true;
  const lens=new THREE.Vector3(Infinity,0,0);let turn=0,last=0;
  // `lit`: the pass lamps that burn now, with their flames.
  function update(time,camera,lit=[]){
    const eye=camera.position,dt=Math.min(.1,Math.max(0,time-last));last=time;
    if(lens.distanceToSquared(eye)>400){lens.copy(eye);for(const l of lights)l.jump=true;} // a cut, not a walk
    else lens.copy(eye);
    lights.forEach((l,i)=>{
      if(l.kind===3){const now=lit[i-lights.length+PASS.lamps.length];l.power=now?now.light.intensity/24:0;if(now&&!l.at.equals(now.at)){l.at.copy(now.at);l.jump=true;}}
      const away=l.at.distanceTo(eye),on=l.power>0?smoothstep(away,l.kind===3?30:42,l.kind===3?58:72):0;
      if(on>0&&(l.jump||i===turn%lights.length)){
        let clear=9;
        for(let k=1;k<30;k++){const t=k/30*.97,x=lerp(eye.x,l.at.x,t),y=lerp(eye.z,l.at.z,t);clear=Math.min(clear,lerp(eye.y,l.at.y,t)-ground.height(x,y));}
        l.open=smoothstep(clear,-.5,.5);
      }
      l.seen=l.jump?l.open:l.seen+Math.max(-dt*2.5,Math.min(dt*2.5,l.open-l.seen));if(on>0)l.jump=false;
      spot.setXYZW(i,l.at.x,l.at.y,l.at.z,on*l.seen*l.power);
    });
    turn++;spot.needsUpdate=true;far.visible=spot.array.some((v,i)=>i%4===3&&v>.002);
  }
  return {group,far,update,dispose(){for(const o of owned)o.dispose();}};
}

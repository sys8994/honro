import {THREE} from '../../../characters/world-api.mjs';
import {beam,beamGLSL} from './beam.mjs';
import {layerGLSL,layerVertex} from '../ground.mjs';
import {filterEnvironmentShadow} from '../shadow-filter.mjs';

// Rock seen by lamp light: large weathered masses, bedding, joints and stains
// first, the photographed grain last. One material covers floor, wall and roof,
// so a hall is one body of stone. Everything is read from world space.

// Under a mountain there is no day beyond the reach of the shadow map. The sign
// of the filter radius carries that; a positive one reads as it always did.
{
  const chunk=THREE.ShaderChunk,from=chunk.shadowmap_pars_fragment;
  chunk.shadowmap_pars_fragment=beamGLSL+from.replace('float shadow = 1.0;','float shadow = shadowRadius < 0.0 ? rbBeamAt( shadowCoord.xy / shadowCoord.w ) : 1.0;');
  if(chunk.shadowmap_pars_fragment===beamGLSL+from)throw Error('closed halls: shadow filter not found');
  for(const name of ['standard','physical','lambert','phong','toon','shadow'])THREE.ShaderLib[name].uniforms.rbBeam={value:beam.value};
}

// Colours are linear albedo. `bed`: thickness in metres, dip along x and z,
// relief in metres. `joint`: relief, block size. `sheen`: how much water sits on it.
const c=(...v)=>v;
export const stones={
  granite:{pale:c(.215,.205,.190),deep:c(.066,.066,.070),seam:c(.185,.125,.075),stain:c(.030,.033,.034),silt:c(.150,.128,.100),
    bed:[3.6,.16,-.10,.05],joint:[.20,3.1],mass:.95,streak:.55,sheen:.35,moss:0},
  limestone:{pale:c(.300,.285,.248),deep:c(.082,.084,.086),seam:c(.255,.170,.092),stain:c(.040,.043,.043),silt:c(.215,.198,.170),
    bed:[1.45,.10,.06,.17],joint:[.09,4.6],mass:.75,streak:.70,sheen:.45,moss:0},
  wet:{pale:c(.190,.215,.205),deep:c(.040,.052,.054),seam:c(.150,.140,.098),stain:c(.016,.024,.025),silt:c(.105,.108,.090),
    bed:[2.1,-.07,.12,.12],joint:[.11,3.9],mass:1.0,streak:1,sheen:1,moss:0},
  // Smoke of a hundred years of forges.
  soot:{pale:c(.165,.140,.122),deep:c(.034,.031,.031),seam:c(.190,.092,.050),stain:c(.012,.011,.011),silt:c(.105,.082,.064),
    bed:[2.6,.12,.16,.11],joint:[.19,2.7],mass:1.05,streak:.8,sheen:.25,moss:0},
  // Bronze has bled into the stone.
  verdigris:{pale:c(.180,.205,.180),deep:c(.040,.052,.050),seam:c(.075,.165,.130),stain:c(.020,.040,.036),silt:c(.112,.112,.092),
    bed:[2.4,.05,-.09,.13],joint:[.13,4.2],mass:1.05,streak:.9,sheen:.7,moss:0},
};

// One tile of rock noise: R broad forms, G distance to the nearest joint,
// B a second field, A the tone of that block. Built once a page; every map uploads its own copy.
const N=64;let volume;
export function rockVolume(){
  if(volume)return volume;
  const data=new Uint8Array(N*N*N*4),random=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  const fields=[[4,4,11],[6,3,29]].map(([base,octaves,salt])=>{
    const sum=new Float32Array(N*N*N);let total=0;
    for(let o=0,a=1,n=base;o<octaves;o++,a*=.5,n*=2){
      if(n>N)break;
      const next=random(salt*7919+o*104729),lattice=Float32Array.from({length:n*n*n},next);
      const cell=Array.from({length:N},(_,i)=>{const x=i*n/N,k=Math.floor(x),f=x-k;return [k%n,(k+1)%n,f*f*f*(f*(f*6-15)+10)];});
      total+=a;
      for(let z=0,at=0;z<N;z++){const [z0,z1,w]=cell[z];
        for(let y=0;y<N;y++){const [y0,y1,v]=cell[y],p=(z0*n+y0)*n,q=(z0*n+y1)*n,r=(z1*n+y0)*n,s=(z1*n+y1)*n;
          for(let x=0;x<N;x++,at++){const [x0,x1,u]=cell[x];
            const e=lattice[p+x0]+(lattice[p+x1]-lattice[p+x0])*u,f=lattice[q+x0]+(lattice[q+x1]-lattice[q+x0])*u;
            const g=lattice[r+x0]+(lattice[r+x1]-lattice[r+x0])*u,h=lattice[s+x0]+(lattice[s+x1]-lattice[s+x0])*u;
            const i=e+(f-e)*v,j=g+(h-g)*v;sum[at]+=(i+(j-i)*w)*a;
          }
        }
      }
    }
    // Stretch the middle of the bell curve over the byte.
    for(let i=0;i<sum.length;i++)sum[i]=(sum[i]/total-.5)*1.9+.5;
    return sum;
  });
  const cells=5,next=random(90001),seeds=Array.from({length:cells**3},()=>[next(),next(),next()]);
  for(let z=0,at=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,at++){
    const px=x*cells/N,py=y*cells/N,pz=z*cells/N,cx=px|0,cy=py|0,cz=pz|0;let a=9,b=9,own=0;
    for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){
      const id=(((cz+k+cells)%cells)*cells+(cy+j+cells)%cells)*cells+(cx+i+cells)%cells,s=seeds[id];
      const d=(cx+i+s[0]-px)**2+(cy+j+s[1]-py)**2+(cz+k+s[2]-pz)**2;
      if(d<a){b=a;a=d;own=id;}else if(d<b)b=d;
    }
    const o=at*4,byte=v=>Math.max(0,Math.min(255,v*255));
    data[o]=byte(fields[0][at]);data[o+1]=byte((Math.sqrt(b)-Math.sqrt(a))*1.25);data[o+2]=byte(fields[1][at]);data[o+3]=byte(own*37%125/124);
  }
  return volume=data;
}

// The height of the floors people walk on, whatever they are made of. Walls
// find their own foot in it, floors their own edge.
export function floorField(packet,step=.4){
  const {origin:[ox,oy],width,height,cellMeters:cell}=packet.cte.grid,W=width*cell,H=height*cell,nx=Math.round(W/step)+1,ny=Math.round(H/step)+1;
  const top=new Float32Array(nx*ny).fill(-Infinity);let low=Infinity;
  for(const {landable,points} of packet.collision?.surfaces??[]){
    if(!landable)continue;
    for(let i=0;i<points.length;i+=9){
      const p=points,ax=(p[i]-ox)/step,ay=(p[i+1]-oy)/step,bx=(p[i+3]-ox)/step,by=(p[i+4]-oy)/step,cx=(p[i+6]-ox)/step,cy=(p[i+7]-oy)/step;
      const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(det)<1e-9)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-1e-4)),x1=Math.min(nx-1,Math.floor(Math.max(ax,bx,cx)+1e-4)),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-1e-4)),y1=Math.min(ny-1,Math.floor(Math.max(ay,by,cy)+1e-4));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/det,v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/det;
        if(u<-1e-3||v<-1e-3||u+v>1.001)continue;
        const h=p[i+2]+u*(p[i+5]-p[i+2])+v*(p[i+8]-p[i+2]),k=y*nx+x;
        if(h>top[k])top[k]=h;
        if(h<low)low=h;
      }
    }
  }
  if(low===Infinity)low=0;
  const half=new Uint16Array(top.length);
  for(let i=0;i<top.length;i++){if(top[i]===-Infinity)top[i]=low-24;half[i]=THREE.DataUtils.toHalfFloat(top[i]);}
  const texture=new THREE.DataTexture(half,nx,ny,THREE.RedFormat,THREE.HalfFloatType);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
  const height_=(x,y)=>{
    const i=Math.round((x-ox)/step),j=Math.round((y-oy)/step);
    return i<0||j<0||i>=nx||j>=ny?low-24:top[j*nx+i];
  };
  return {texture,low,height:height_,area:new THREE.Vector4(ox,oy,1/((nx-1)*step),1/((ny-1)*step))};
}

/** [x,y] of an anchor of campaign.json, or the point itself. */
export function placeOf(packet,at){
  const {anchors={}}=packet.campaign?.manifest??{};
  for(let i=0;typeof at==='string'&&i<6;i++)at=anchors[at];
  return Array.isArray(at)?at:at?.xy??null;
}

export function createStone(ground,packet,traits){
  const preset=stones[traits.rock]??stones[traits.rock?.from]??stones.granite,s={...preset,...(typeof traits.rock==='object'?traits.rock:null)};
  const field=floorField(packet);
  const tile=new THREE.Data3DTexture(rockVolume(),N,N,N);
  tile.format=THREE.RGBAFormat;tile.type=THREE.UnsignedByteType;tile.wrapS=tile.wrapT=tile.wrapR=THREE.RepeatWrapping;
  tile.minFilter=THREE.LinearMipmapLinearFilter;tile.magFilter=THREE.LinearFilter;tile.generateMipmaps=true;tile.unpackAlignment=1;tile.needsUpdate=true;
  const v3=a=>({value:new THREE.Vector3(...a)}),v4=(...a)=>({value:new THREE.Vector4(...a)});
  const uniforms={...ground.uniforms,rbVolume:{value:tile},rbFoot:{value:field.texture},rbFootArea:{value:field.area},
    rbPale:v3(s.pale),rbDeep:v3(s.deep),rbSeam:v3(s.seam),rbStain:v3(s.stain),rbSilt:v3(s.silt),
    rbBed:v4(...s.bed),rbJoint:v4(s.joint[0],1/(5*s.joint[1]),s.mass,s.streak),
    // Absolute height below which every wall sweats, how softly, and the film everywhere.
    rbDamp:v4(traits.damp?.[0]??-1e3,1/(traits.damp?.[1]??3),s.sheen,Number(!!traits.underground)),
    // Rock above these heights was cut open for the lens: it fades into the dark.
    rbShell:v4(traits.shell?.[0]??1e4,traits.shell?.[1]??1.1e4,0,0),rbVoid:v3(traits.dark??[.004,.006,.009]),
    // Height over the floor where the walls begin to leave the light, where they have left it, how far.
    rbGloom:v4(...(traits.gloom??(traits.underground?[4,17,.72]:[0,1,0]))),
    // Where daylight falls things grow: centre x, y, radius, softness.
    rbGreen:v4(...(traits.green??[0,0,0,1])),rbMoss:v4(...(s.mossColor??[.040,.054,.022]),s.moss)};
  // A place under the open sky in the same map: `day:{at:anchor or [x,y],radius,soft,rock,earth}`.
  // There the stone is dry and pale, and green wherever it lies flat.
  const day=traits.day,spot=day&&placeOf(packet,day.at),dry=stones[day?.rock]??stones.granite;
  Object.assign(uniforms,{rbDay:v4(spot?.[0]??0,spot?.[1]??0,spot?day.radius:-1e4,1/(day?.soft??6)),
    rbDryPale:v3(day?.pale??dry.pale),rbDryDeep:v3(day?.deep??dry.deep),rbDrySilt:v3(day?.silt??dry.silt),rbTurf:v4(...(day?.turf??[0,0,0]),day?.turf?1:0),rbEarth:{value:day?.earth??0}});
  const outdoor=!traits.underground;
  // `laid`: silt lies where the floor is low and bare rock where it stands up or falls away, and cells
  // painted as rock or slate (slate-weathered) are flagstones. Without it the floor is what it always was.
  // `moving`: read from the thing itself, so its veins travel with it.
  const material=({moving=false}={})=>{
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,side:THREE.DoubleSide});
    m.name='REBIRTH stone';if(!moving)m.userData.rbSolid=true;
    m.customProgramCacheKey=()=>'rebirth-stone-'+outdoor+moving+(traits.laid?'-laid':'');
    m.onBeforeCompile=shader=>{
      filterEnvironmentShadow(shader);
      stoneShader(shader,uniforms,outdoor,moving,!!traits.laid&&!moving);
    };
    return m;
  };
  // `body` differs from the earth only in what the sight window may open.
  return {material,shared:material(),body:material(),uniforms,field,textures:[tile,field.texture],dispose(){tile.dispose();field.texture.dispose();}};
}

function stoneShader(shader,uniforms,outdoor,moving,laid=false){
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=layerVertex(shader.vertexShader);
  if(moving)shader.vertexShader='varying mat3 vRbTurn;\n'+shader.vertexShader
    .replace('vRbWorld=(modelMatrix*vec4(transformed,1.)).xyz;','vRbWorld=transformed;vRbTurn=mat3(viewMatrix*modelMatrix);')
    .replace('vRbNormal=normalize(mat3(modelMatrix)*objectNormal);','vRbNormal=normalize(objectNormal);');
  shader.fragmentShader=`${moving?'varying mat3 vRbTurn;':''}${layerGLSL}
    uniform mediump sampler3D rbVolume;uniform sampler2D rbFoot;
    uniform vec4 rbFootArea,rbBed,rbJoint,rbDamp,rbShell,rbGreen,rbMoss,rbGloom,rbDay,rbTurf;
    uniform vec3 rbDryPale,rbDryDeep,rbDrySilt;uniform float rbEarth;
    uniform vec3 rbPale,rbDeep,rbSeam,rbStain,rbSilt,rbVoid;
    float rbSteep,rbBlock,rbLean;
    float rbFloorOf(vec2 p){return ${moving?'-99.':'texture2D(rbFoot,(p-rbFootArea.xy)*rbFootArea.zw).r'};}
    // How far the stone stands out here, in metres; its hardness and its joints.
    float rbRelief(vec3 p,out float hard,out float joint){
      vec4 slow=texture(rbVolume,p*.0205+.13);
      vec4 stir=texture(rbVolume,p*.105+.6);
      vec3 q=p+(vec3(slow.r,slow.b,slow.r*.6+slow.b*.4)-.5)*3.4+(vec3(stir.b,stir.r,1.-stir.b)-.5)*.75;
      // The edges crumble: the tile's own grid must not show in them.
      vec4 crumb=texture(rbVolume,p*.39+.2);q+=(vec3(crumb.b,crumb.r,1.-crumb.b)-.5)*.42;
      float s=(q.y+q.x*rbBed.y+q.z*rbBed.z)/rbBed.x;
      float bed=texture(rbVolume,vec3(q.x*.0045+.31,s/6.,q.z*.0045+.77)).b,thin=texture(rbVolume,vec3(q.x*.011+.6,s*.61,q.z*.011)).b;
      hard=smoothstep(.34,.60,bed)*.74+smoothstep(.30,.70,thin)*.26;
      vec4 block=texture(rbVolume,(q+q.yzx*.21)*rbJoint.y*vec3(1.22,.62,.70)+.41),mass=texture(rbVolume,p*vec3(.058,.046,.058)+.07);
      // Cracks close and open again along their length.
      joint=mix(1.,smoothstep(.015,.135,block.g),mix(.62*smoothstep(.42,.66,stir.r*.5+slow.b*.5),1.,rbSteep));
      rbBlock=block.a;
      // Every block has settled a little its own way: faces, not dunes.
      vec3 lean=vec3(block.a-.5,0.,abs(block.a-.5)*1.8-.42);
      rbLean=dot(q,lean)*.11*(1.-rbSteep)*joint;
      return rbLean+(hard-.5)*rbBed.w*rbSteep+((joint-1.)*.7+(smoothstep(0.,.75,block.g)-.5)*mix(.35,1.,rbSteep))*rbJoint.x+((mass.r-.5)*1.05+(block.b-.5)*.32)*rbJoint.z*mix(.30,1.,rbSteep);
    }
  `+shader.fragmentShader
    .replace('#include <map_fragment>',`
    float rbWet=0.,rbShade=1.,rbHigh=1.;
    {
      rbN=normalize(vRbNormal)*(gl_FrontFacing?1.:-1.);
      rbDx=dFdx(vRbWorld);rbDy=dFdy(vRbWorld);
      // At a sharp lip the smoothed normal points neither up nor out: there the cut itself says which way the stone lies.
      vec3 rbCut=cross(rbDx,rbDy);if(dot(rbCut,rbCut)>0.){rbCut=abs(normalize(rbCut));vec3 lean=abs(rbN);rbFacing=mix(lean,rbCut,smoothstep(.04,.16,1.-dot(lean,rbCut)));}
      vec3 at=vRbWorld;float eye=${moving?'length(vViewPosition)':'length(at-cameraPosition)'},far_=smoothstep(5.,26.,eye);
      rbSteep=1.-smoothstep(.62,.94,abs(rbN.y));
      vec2 inMap=(at.xz-rbArea.xy)*rbArea.zw;
      vec4 mask=${moving?'vec4(0.)':'texture2D(rbMask,inMap)*step(max(abs(inMap.x-.5),abs(inMap.y-.5)),.5)'};

      float sky_=1.-smoothstep(0.,1.,(distance(at.xz,rbDay.xy)-rbDay.z)*rbDay.w);
      vec3 pale=mix(rbPale,rbDryPale,sky_),deep=mix(rbDeep,rbDryDeep,sky_),silt_=mix(rbSilt,rbDrySilt,sky_);

      // Form.
      float hard,joint,a,b,e=.16+.010*eye;
      // The lean of a block shapes its face; it says nothing of how high the block lies.
      float relief=rbRelief(at,hard,joint),own=rbBlock,lies_=relief-rbLean;
      vec3 slope;
      if(rbDetail==0){
        slope=vec3(rbRelief(at+vec3(e,0.,0.),a,b),rbRelief(at+vec3(0.,e,0.),a,b),rbRelief(at+vec3(0.,0.,e),a,b));
        slope=(slope-relief)/e;
      }else{
        // Surface gradient on the original rock triangle. Three extra
        // evaluations of the complete volume are unnecessary for a diffuse
        // impression of the bedding. Fade singular, edge-on derivatives.
        vec3 v=cross(rbDy,rbN),u=cross(rbN,rbDx);
        float det=dot(rbDx,v);
        slope=(v*dFdx(relief)+u*dFdy(relief))*sign(det)/max(abs(det),1e-7);
        slope*=rbDetail==1?.65:.42;
      }
      slope-=rbN*dot(slope,rbN);
      slope/=1.+.55*length(slope);
      vec4 broad=texture(rbVolume,at*.0305+.5),fine=texture(rbVolume,at*.21);
      vec4 run=texture(rbVolume,vec3(at.x*.15,at.y*.011,at.z*.15)+.2);

      // Grain of the photographed stone, as a ratio to its own mean.
      // Two scales take turns, so no crack of the photograph comes back in rows.
      Patch grain=rbSides(4.,.36,1.),other=rbSides(4.,.213,1.),large=rbSides(4.,.047,.8);
      float turn_=smoothstep(.38,.60,texture(rbVolume,at*.043+.27).b);
      grain.c=mix(grain.c,other.c,turn_);grain.n=mix(grain.n,other.n,turn_);
      vec3 rub=mix(vec3(1.),clamp(grain.c.rgb*6.1,.50,1.7),.60)*mix(vec3(1.),clamp(large.c.rgb*6.1,.55,1.6),.34);

      float hollow_=smoothstep(-.62,.34,lies_/(.35+rbJoint.z*.5));
      float value=clamp(.06+hard*.34*rbSteep+.17*(1.-rbSteep)+(broad.r-.32)*1.05+(hollow_-.5)*.42+(own-.5)*mix(.12,.26,rbSteep),0.,1.);
      vec3 tone=mix(deep,pale,value);
      // Iron and ochre follow a few beds, never the whole wall.
      tone=mix(tone,rbSeam*mix(.5,1.15,value),smoothstep(.56,.74,broad.b*.62+(1.-hard)*.30*rbSteep+fine.r*.12)*.55);
      // Water has run down the same lines for ages.
      float streak=rbSteep*rbJoint.w*smoothstep(.50,.72,run.b*.7+run.b*.2+fine.b*.14);
      tone=mix(tone,rbStain,streak*mix(.72,.40,sky_));
      tone=mix(tone,pale*1.16,rbSteep*rbJoint.w*.42*smoothstep(.60,.76,run.r*.72+fine.r*.26)*(1.-streak));
      tone*=mix(.42,1.,joint)*mix(.62,1.10,hollow_);
      rbStack=vec4(tone*rub,grain.c.a);rbTilt=grain.n*.62+large.n*.45;rbRough=.90-.10*streak;

      // Floors: what fell and what the water left, worn where feet go.
      float flat_=smoothstep(.62,.88,rbN.y+(fine.r-.5)*.16);
      float high=rbFloorOf(at.xz),lowly=0.;
      if(flat_>.01){
        float still=smoothstep(.36,.74,broad.b*.66+(1.-hollow_)*.30+mask.r*.30+(fine.b-.5)*.40+(grain.c.a-.5)*-.26+(1.-joint)*.22-(own-.5)*.07);${laid?`
        // How low this place lies among its neighbours, near and wide.
        float near_=0.,wide_=0.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);
          near_+=clamp(rbFloorOf(at.xz+o*1.1)-high,-.8,.8)*.25;wide_+=clamp(rbFloorOf(at.xz+o.yx*3.1+o*.9)-high,-1.4,1.4)*.25;}
        lowly=clamp(near_*1.5+wide_*.45,-.3,.3);
        float tilt_=1.-smoothstep(.80,.965,abs(normalize(vRbNormal).y));
        still=smoothstep(.34,.66,.60+near_*1.9+wide_*.55-tilt_*.62+(fine.b-.5)*.34+(broad.b-.5)*.30-(own-.5)*.10+(1.-joint)*.12);
        tone=mix(tone,mix(deep,pale,.46+(own-.5)*.22+(hollow_-.5)*.25)*mix(.62,1.,joint),.72);`:''}
        // Woodland: soil over all of it, the stone only in the steep places.
        float soil=rbEarth*sky_*smoothstep(.12,.40,fine.b*.4+broad.b*.5+mask.r*.4);still=max(still,soil);slope*=1.-.85*soil*flat_;
        Patch silt=rbTop(3.,.34,.55,far_*.5),grit=rbTop(6.,.44,1.,far_*.4);
        vec3 bare=mix(tone,pale,.18)*rub*mix(.92,1.20,mask.r);
        vec3 fill=silt_*mix(.66,1.18,smoothstep(.25,.75,broad.r*.6+fine.r*.4));
        vec4 ground_=mix(vec4(fill*mix(vec3(1.),grit.c.rgb*8.,.7),grit.c.a),vec4(fill*mix(vec3(1.),silt.c.rgb*4.2,.55),silt.c.a),smoothstep(.36,.62,fine.b*.5+mask.r*.6));
        vec3 lean=mix(grit.n,silt.n,.5);
        rbStack=mix(rbStack,mix(vec4(bare,grain.c.a),ground_,still),flat_);
        rbTilt=mix(rbTilt,mix(grain.n*.5,lean,still),flat_);
        rbRough=mix(rbRough,.93,flat_);${laid?`
        float laid_=flat_*smoothstep(.36,.60,mask.g+(fine.b-.5)*.34);
        if(laid_>.01){
          // Flags of all sizes, set by hand: the nearest stone, and how close the next one is.
          vec2 fp=at.xz*vec2(.80,1.02)+(vec2(fine.r,fine.b)-.5)*.34,fc=floor(fp),foff=vec2(0.),fid=vec2(0.);float f1=9.,f2=9.;
          for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=fc+vec2(float(i),float(j)),h=fract(sin(vec2(dot(g,vec2(127.1,311.7)),dot(g,vec2(269.5,183.3))))*43758.5453),d=g+.5+(h-.5)*.72-fp;float l=max(abs(d.x),abs(d.y))*.55+length(d)*.45;if(l<f1){f2=f1;f1=l;fid=h;foff=d;}else if(l<f2)f2=l;}
          float gap_=smoothstep(.015,.085,f2-f1),lost=step(.93,fid.x);
          vec3 flag=mix(rbSilt*1.25,pale*.86,.55+.45*fid.y)*mix(.80,1.16,fid.x)*mix(vec3(1.),rub,.85);
          vec3 fl=mix(rbStack.rgb*mix(.50,.80,fine.r),flag,gap_*(1.-lost));
          rbStack.rgb=mix(rbStack.rgb,fl,laid_);rbTilt=mix(rbTilt,grain.n*.45+vec3((fid.x-.5)*.10,0.,(fid.y-.5)*.10)+vec3(foff.x,0.,foff.y)*-.55*(1.-smoothstep(.02,.20,f2-f1)),laid_);slope*=1.-.85*laid_;
        }`:''}
        // Under an open sky soil has gathered between the stones, and grass holds it.
        float sod=rbTurf.w*sky_*flat_*smoothstep(.30,.52,broad.r*.55+broad.b*.35+(fine.b-.5)*.30+.16)*(1.-smoothstep(.36,.62,mask.r+(fine.r-.5)*.30));
        if(sod>.01){rbStack.rgb=mix(rbStack.rgb,rbTurf.rgb*mix(.55,1.45,fine.r)*mix(vec3(1.),silt.c.rgb*4.2,.5),sod);rbTilt=mix(rbTilt,silt.n*.8,sod);slope*=1.-.7*sod;}
        // The brink is worn pale: the end of a floor must be read before a foot finds it.
        float d=.50,drop=max(max(high-rbFloorOf(at.xz+vec2(d,0.)),high-rbFloorOf(at.xz-vec2(d,0.))),max(high-rbFloorOf(at.xz+vec2(0.,d)),high-rbFloorOf(at.xz-vec2(0.,d))));
        float brink=smoothstep(.55,2.1,drop+(fine.r-.5)*.8)*flat_*step(abs(at.y-high),1.2);
        rbStack.rgb=mix(rbStack.rgb,pale*mix(.80,1.35,fine.r)*rub,brink*.62);
      }
      // The same worn lip, seen from below.
      float above_=rbFloorOf(at.xz-rbN.xz*.75)-at.y;
      float lip=rbSteep*(1.-smoothstep(.05,.75,abs(above_)+(fine.r-.5)*.3));
      rbStack.rgb=mix(rbStack.rgb,pale*mix(.8,1.3,fine.r)*rub,lip*.5);

      // Damp: at the foot of every wall, below the water line, along the runs.
      float foot=at.y-rbFloorOf(at.xz+rbN.xz*.9),rag=(fine.b-.5)*1.5+(run.b-.5)*2.2;
      float low=foot<-.6?0.:(1.-smoothstep(.15,2.7,foot+rag))*rbSteep;
      float sweat=1.-smoothstep(0.,1.,(at.y-rbDamp.x)*rbDamp.y+rag*.22);
      // Seep gathers where the floor truly lies low and thins out over the grain: no block may cut its edge.
      float pit=flat_*smoothstep(.44,.88,.10+(1.-hollow_)*.14+broad.b*.50+(fine.b-.4)*.42+(.5-grain.c.a)*.20+lowly);
      float film=clamp(max(max(low*.85,sweat*.9),max(streak*.8,pit*.86))*(.35+.65*rbDamp.z)+rbDamp.z*.20*smoothstep(.4,.7,broad.b),0.,1.)*(1.-.88*sky_);
      film=max(film,mask.b*.95);
      rbWet=film;
      rbStack.rgb*=mix(1.,.50,film);
      rbRough=mix(rbRough,mix(.44,.30,rbDamp.z),film*smoothstep(.18,.62,film+(grain.c.a-.5)*.5));
      float pool=(1.-sky_)*pit*smoothstep(.66,1.,pit)*rbDamp.z*smoothstep(.955,.995,rbN.y);
      rbRough=mix(rbRough,.09,pool);rbStack.rgb*=1.-.55*pool;rbTilt*=1.-.92*pool;slope*=1.-.9*pool*flat_;
      // Dirt lies in the crease between wall and floor.
      rbShade=mix(1.,.58,rbSteep*(1.-smoothstep(0.,.55,abs(foot)+(fine.r-.5)*.3)));

      // The lamps are low: overhead the walls and the roof go back into the dark.
      rbHigh=1.-(1.-sky_)*rbGloom.z*smoothstep(rbGloom.x,rbGloom.y,at.y-max(high,rbFloorOf(at.xz+rbN.xz*2.2)));
      // What light there is comes back off the wet floor onto the rock just above it.
      rbHigh*=1.+(1.-sky_)*1.7*smoothstep(.15,.85,-rbN.y)*(1.-smoothstep(5.,15.,at.y-rbFloorOf(at.xz)));

      // Green only where the day reaches.
      float day=${outdoor?'1.':'max(sky_,1.*step(.5,rbGreen.z))*max(sky_,1.-smoothstep(rbGreen.z-rbGreen.w,rbGreen.z+rbGreen.w,distance(at.xz,rbGreen.xy)+(broad.r-.5)*4.))'};
      float moss=day*max(rbMoss.w,${outdoor?'0.':'.8'})*(1.-.45*rbTurf.w)*(1.-rbEarth*smoothstep(.2,.5,mask.r))*smoothstep(.44,.68,rbN.y*.34-.05*rbTurf.w+broad.r*.34+(1.-hollow_)*.26+(1.-joint)*.24+fine.b*.14+rbWet*.10+(.5-own)*.12-.045*sky_);
      if(moss>.02){
        Patch cushion=rbSides(5.,.27,.9),mat_=rbSides(5.,.113,.8);
        cushion.c=mix(cushion.c,mat_.c,turn_*.8);cushion.n=mix(cushion.n,mat_.n,turn_*.8);
        float tuft=smoothstep(.2,.8,moss+(cushion.c.a-.5)*.5);
        rbStack=mix(rbStack,vec4(rbMoss.rgb*mix(vec3(1.),vec3(1.7,1.75,1.3),rbTurf.w)*mix(.55,1.5,cushion.c.a),cushion.c.a),tuft*.9);rbTilt=mix(rbTilt,cushion.n,tuft);rbRough=mix(rbRough,.95,tuft);
        slope*=1.-.45*tuft;
      }
      rbTilt-=slope*1.05;
      rbOpen=mix(.55,1.,hollow_)*mix(.72,1.,joint)*rbShade;
      rbTide(vRbWorld,rbN.y);
      diffuseColor.rgb*=rbStack.rgb;
    }`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rbRough+(.5-rbStack.a)*.10*(1.-rbWet),.05,1.);')
    .replace('#include <normal_fragment_maps>',`
      normal=normalize(${moving?'vRbTurn':'mat3(viewMatrix)'}*normalize(rbN+rbTilt));`)
    .replace('#include <aomap_fragment>',`
      float rbCavity=mix(.55,1.,smoothstep(.0,.55,rbStack.a))*mix(.40,1.,rbOpen);
      reflectedLight.indirectDiffuse*=rbCavity*rbHigh;
      reflectedLight.indirectSpecular*=rbCavity;
      reflectedLight.directDiffuse*=mix(.72,1.,rbShade);
      float rbGlint=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));
      reflectedLight.directSpecular/=1.+rbGlint*1.6;`)
    .replace('#include <dithering_fragment>',`
      float rbCut=${moving?'0.':'smoothstep(rbShell.x,rbShell.y,vRbWorld.y+(texture(rbVolume,vRbWorld*.05).r-.5)*3.)'};
      gl_FragColor=vec4(mix(gl_FragColor.rgb,rbVoid,rbCut),mix(.7,0.,rbCut));`);
}

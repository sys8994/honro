import {THREE} from '../../../characters/world-api.mjs';
import {seeded} from '../ground.mjs';
import {foliageMaterial,TREADS} from '../foliage.mjs';

// What people have sown (where: sown.mjs). Standing crops are real blades close by (streamed with the grass of cover.mjs)
// and one rough coat over the field from where a blade is thinner than a pixel.
const {clamp,lerp,smoothstep}=THREE.MathUtils;
export const cropKinds=['rice','stubble','buckwheat','reed','samphire','sasa'];
export const isCrop=name=>cropKinds.includes(name);
const tall={rice:.60,stubble:.09,buckwheat:.52,reed:1.22,samphire:.30,sasa:.62};

// Blades of one patch, .40 m square, four hills each. Colour: R depth in the
// stand, G sway, B what the piece is (rice: leaf 0 → ear 1; buckwheat: stem 0,
// leaf .5, flower 1).
export function cropPatch(kind,level,variant){
  let k=0;
  const r=()=>seeded(variant*131+level*17,k++,cropKinds.indexOf(kind)*53+19);
  const p=[],n=[],c=[],index=[],high=tall[kind];
  // A blade that rises, then bows over by `droop` in its upper part.
  function blade(x,z,{h,width,heading,lean,droop,steps,hue,from=.45,fat=0}){
    const dx=Math.cos(heading),dz=Math.sin(heading),sx=-dz,sz=dx,start=p.length/3,seg=h/steps;
    let px=x,py=-.015,pz=z,angle=lean;
    for(let s=0;s<=steps;s++){
      const t=s/steps,over=Math.max(0,(t-from)/(1-from)),half=(width*(1-t*.55)+fat*Math.sin(Math.PI*Math.min(1,over*1.04)))*.5*(s===steps?.15:1);
      const up=Math.max(.35,Math.cos(angle)*.4+.62),ny=up,nx=-Math.sin(angle)*dx*.3,nz=-Math.sin(angle)*dz*.3;
      const deep=clamp(.22+.95*py/high,.18,1),tone=typeof hue==='function'?hue(t):hue;
      for(const side of [1,-1]){
        const l=Math.hypot(nx+sx*side*.35,ny,nz+sz*side*.35);
        p.push(px+sx*half*side,py,pz+sz*half*side);n.push((nx+sx*side*.35)/l,ny/l,(nz+sz*side*.35)/l);c.push(deep,t*t*py/.5,tone);
      }
      if(s<steps){const o=start+s*2;index.push(o,o+1,o+2,o+1,o+3,o+2);}
      angle=lean+droop*over*over*1.15+droop*.12*t;
      px+=dx*Math.sin(angle)*seg;pz+=dz*Math.sin(angle)*seg;py+=Math.cos(angle)*seg;
    }
  }
  // A small flat piece: a leaf or a cluster of flowers.
  function scale(x,y,z,size,tone,flat=.5){
    const a=r()*6.283,b=(r()-.5)*1.7,start=p.length/3,ux=Math.cos(a),uz=Math.sin(a),vx=-uz*Math.cos(b),vy=Math.sin(b)*flat,vz=ux*Math.cos(b),deep=clamp(.25+.85*y/high,.2,1);
    for(const [i,j] of [[1,0],[0,.8],[-1,0],[0,-.8]]){p.push(x+(ux*i+vx*j)*size,y+vy*j*size,z+(uz*i+vz*j)*size);n.push(vx*.12,.97,vz*.12);c.push(deep,y/.5,tone);}
    index.push(start,start+1,start+2,start,start+2,start+3);
  }
  for(const [hx,hz] of [[-.1,-.1],[.1,-.1],[-.1,.1],[.1,.1]]){
    const ox=hx+(r()-.5)*.05,oz=hz+(r()-.5)*.05;
    if(kind==='rice'){
      const leaves=level?1:6,ears=level?3:6,wide=level?2.6:1;
      for(let i=0;i<leaves;i++)blade(ox+(r()-.5)*.04,oz+(r()-.5)*.04,{h:high*(.62+.36*r()),width:.0095*wide,heading:r()*6.283,lean:.08+.28*r(),droop:.5+.9*r(),steps:level?2:4,hue:t=>.10+.34*t*r(),from:.3});
      for(let i=0;i<ears;i++)blade(ox+(r()-.5)*.045,oz+(r()-.5)*.045,{h:high*(1.12+.22*r()),width:.0042*wide,heading:r()*6.283,lean:.03+.14*r(),droop:1.7+.75*r(),steps:level?4:7,hue:t=>t>.56?.82+.18*r():.30+.2*t,from:.56,fat:.0135*(level?2.1:1)});
    }else if(kind==='reed'){
      // A cane with long leaves off one side, and the plume that the wind combs over.
      const h=high*(.82+.38*r()),head=r()*6.283,lean=.04+.12*r();
      if(!level||r()<.8)blade(ox,oz,{h,width:level?.018:.008,heading:head,lean,droop:.10,steps:level?2:3,hue:0});
      for(let i=0;i<(level?1:4);i++)blade(ox+(r()-.5)*.03,oz+(r()-.5)*.03,{h:h*(.55+.4*r()),width:level?.050:.021,heading:r()*6.283,lean:.10+.30*r(),droop:.9+.9*r(),steps:level?2:4,hue:.30+.25*r(),from:.3});
      if(r()<(level?.75:.62))blade(ox+(r()-.5)*.03,oz,{h:h*1.22,width:level?.012:.004,heading:head+(r()-.5)*.7,lean,droop:.95+.5*r(),steps:level?4:6,hue:t=>t>.72?.84+.16*r():.05,from:.68,fat:level?.060:.040});
    }else if(kind==='sasa'){
      // 조릿대: thin canes with a few broad blades at the top, each with a dry pale rim.
      const h=high*(.6+.65*r()),head=r()*6.283;
      if(!level)blade(ox,oz,{h:h*.8,width:.005,heading:head,lean:.08+.2*r(),droop:.1,steps:2,hue:0});
      for(let i=0;i<(level?3:6);i++)blade(ox+(r()-.5)*.05,oz+(r()-.5)*.05,{h:h*(.72+.5*r()),width:level?.040:.024,heading:head+i*1.3+r()*.8,lean:.18+.5*r(),droop:.9+.9*r(),steps:level?2:4,hue:.3+.7*r(),from:.42,fat:level?.052:.034});
    }else if(kind==='samphire'){
      // 칠면초: fleshy, jointed, no taller than a hand, and red to the root by autumn.
      const n=level?4:7,head=r()*6.283,h=high*(.7+.6*r());
      for(let i=0;i<n;i++)blade(ox+(r()-.5)*.03,oz+(r()-.5)*.03,{h:h*(.6+.45*r()),width:level?.030:.0135,heading:head+i*2.4+r(),lean:.10+.42*r(),droop:-.3+.3*r(),steps:2,hue:.2+.7*r(),from:.6});
    }else if(kind==='stubble'){
      for(let i=0;i<(level?3:9);i++)blade(ox+(r()-.5)*.05,oz+(r()-.5)*.05,{h:high*(.65+.6*r()),width:level?.011:.0048,heading:r()*6.283,lean:r()*.22,droop:.1,steps:1,hue:.55+.45*r()});
      if(!level&&r()<.4)blade(ox,oz+.05,{h:.28,width:.006,heading:r()*6.283,lean:1.48,droop:.06,steps:2,hue:.85});
    }else{
      const lean=(r()-.5)*.24,h=high*(.80+.34*r()),head=r()*6.283;
      blade(ox,oz,{h,width:level?.012:.0065,heading:head,lean:Math.abs(lean),droop:.12,steps:2,hue:0});
      for(let i=0;i<(level?2:6);i++){const y=h*(.24+.55*r()),d=.02+.085*r(),a=r()*6.283;scale(ox+Math.cos(a)*d,y,oz+Math.sin(a)*d,(level?.052:.034)*(1.25-.6*y/h),.5);}
      for(let i=0;i<(level?5:15);i++){const a=r()*6.283,d=.10*Math.sqrt(r()),y=h*(.80+.28*r());scale(ox+Math.cos(a)*d,y,oz+Math.sin(a)*d,(level?.030:.0135)*(.8+.5*r()),1,.8);}
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setIndex(index);
  return g;
}

// `d` = depth in the stand, `b` = the piece, `ripe` = ripeness over the field.
const coats={
  rice:`vec3 leaf=mix(vec3(.052,.052,.014),mix(vec3(.170,.152,.040),vec3(.225,.165,.052),ripe),d);
    vec3 ear=mix(vec3(.118,.070,.018),mix(vec3(.345,.232,.066),vec3(.430,.262,.074),ripe),d);
    vec3 crop=mix(leaf,ear,smoothstep(.2,.85,b));`,
  stubble:`vec3 crop=mix(vec3(.080,.058,.026),mix(vec3(.265,.195,.098),vec3(.330,.250,.140),b),d);`,
  reed:`vec3 leaf=mix(vec3(.026,.030,.012),mix(vec3(.165,.150,.060),vec3(.235,.185,.082),ripe),d),cane=mix(vec3(.050,.042,.018),vec3(.225,.165,.070),d);
    vec3 plume=mix(vec3(.14,.098,.066),mix(vec3(.300,.222,.150),vec3(.41,.315,.215),ripe),d);
    vec3 crop=mix(mix(cane,leaf,smoothstep(.12,.3,b)),plume,smoothstep(.62,.84,b));`,
  sasa:`vec3 crop=mix(vec3(.012,.020,.008),mix(vec3(.060,.092,.030),mix(vec3(.100,.135,.046),vec3(.215,.200,.105),smoothstep(.78,.98,b)),.4+.6*b),d);`,
  samphire:`vec3 crop=mix(vec3(.050,.010,.012),mix(vec3(.170,.024,.028),mix(vec3(.270,.046,.034),vec3(.220,.085,.040),b),ripe),d);`,
  buckwheat:`vec3 stem=vec3(.120,.030,.026),leaf=mix(vec3(.020,.036,.013),vec3(.070,.104,.034),d);
    vec3 crop=b<.25?stem*(.5+.5*d):b<.75?leaf:mix(vec3(.40,.37,.35),vec3(.74,.71,.68),d)*(.90+.10*ripe);`,
};
// Where the walkers are: [x, south, reach, weight]. The stand parts round them.
const treads={rbTread:{value:Array.from({length:TREADS},()=>new THREE.Vector4())}};
// `also`: feet no unit stands on, [east, south, reach].
export function treadCrops(engine,camera,also=[]){
  const rows=treads.rbTread.value,eye=camera?.position,near=[];
  if(eye)for(const u of engine?.b?.units??[]){
    if(u.summonDismissed||u.tvIndoors)continue;
    const at=engine.actorWorld?.(u);
    if(at)near.push([Math.hypot(at.x-eye.x,at.y-eye.z),at,u.dead?.62:.46]);
  }
  if(eye)for(const [x,y,reach] of also)near.push([Math.hypot(x-eye.x,y-eye.z),{x,y},reach]);
  near.sort((a,b)=>a[0]-b[0]);
  rows.forEach((row,i)=>near[i]?row.set(near[i][1].x,near[i][1].y,near[i][2],1):row.set(0,0,1,0));
}
export function cropMaterial(kind,fade){
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.72,metalness:0});
  material.name='REBIRTH '+kind;
  return foliageMaterial(material,{sway:kind==='stubble'?.01:kind==='reed'?.20:kind==='rice'?.13:.09,fade,key:'crop-'+kind,thin:kind==='buckwheat'?[.9,.95,.9]:[1.5,1.1,.42],blade:true,
    uniforms:treads,parting:true,
    coat:`float d=vRbLeaf.r,b=vRbLeaf.b,ripe=clamp(.5+.5*sin(f.x*.23+sin(f.y*.19+1.3)*1.7)*sin(f.y*.21-sin(f.x*.15)*1.4)+(vRbShade-.5)*.35,0.,1.);${coats[kind]}diffuseColor.rgb=crop*rbTint;`});
}

// The field from afar: a coat laid over the tops, with the edge of the stand
// hanging down to the soil. It takes over where the blades end.
export function createFields(crops,ground,fade){
  const group=new THREE.Group();group.name='REBIRTH fields';
  if(!crops?.length)return {group,dispose(){}};
  const step=.8,made=[];
  for(const kind of cropKinds){
    if(kind==='stubble')continue;
    const rows=crops.filter(r=>r.kind===kind);
    if(!rows.length)continue;
    const p=[],c=[],index=[],ids=new Map(),high=tall[kind]*.86;
    const x0=Math.min(...rows.flatMap(r=>r.poly.map(q=>q[0]))),y0=Math.min(...rows.flatMap(r=>r.poly.map(q=>q[1]))),x1=Math.max(...rows.flatMap(r=>r.poly.map(q=>q[0]))),y1=Math.max(...rows.flatMap(r=>r.poly.map(q=>q[1])));
    const stands=(x,y)=>{const row=ground.crop(x,y);return row?.kind===kind&&ground.road(x,y)>(row.way??.55)&&slopeAt(x,y)<.5;};
    const slopeAt=(x,y)=>{const e=.32;return Math.hypot(ground.height(x+e,y)-ground.height(x-e,y),ground.height(x,y+e)-ground.height(x,y-e))/(2*e);};
    const nx=Math.ceil((x1-x0)/step),ny=Math.ceil((y1-y0)/step),full=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&stands(x0+(i+.5)*step,y0+(j+.5)*step);
    // Reeds stand in tufts with air between them: far off each tuft is a few strokes and their plumes.
    const tufts=kind==='reed'||kind==='sasa';
    if(tufts)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      if(!full(i,j))continue;
      for(let k=0;k<5;k++){
        const x=x0+(i+seeded(i,j,221+k))*step,y=y0+(j+seeded(i,j,231+k))*step,z=ground.height(x,y)-.05,a=seeded(i,j,241+k)*3.14,h=tall[kind]*(ground.crop(x,y)?.high??1)*(.80+.42*seeded(i,j,251+k)),w=(kind==='sasa'?1.9:1)*(.10+.09*seeded(i,j,261+k)),lean=(seeded(i,j,271+k)-.3)*.34;
        const cx=Math.cos(a)*w,cy=Math.sin(a)*w,o=p.length/3,lx=lean*.82,ly=lean*.57;
        p.push(x-cx,z,y-cy, x+cx,z,y+cy, x+cx*.7+lx*.6,z+h*.72,y+cy*.7+ly*.6, x-cx*.7+lx*.6,z+h*.72,y-cy*.7+ly*.6, x+lx*.75,z+h*.70,y+ly*.75, x+cx*.42+lx,z+h*.96,y+cy*.42+ly, x+lx*1.7,z+h*1.16,y+ly*1.7, x-cx*.42+lx,z+h*.96,y-cy*.42+ly);
        c.push(.14,0,.35,.14,0,.35,.8,0,.45,.8,0,.45,.7,0,.9,.85,0,1,1,0,1,.85,0,1);index.push(o,o+1,o+2,o,o+2,o+3,o+4,o+5,o+6,o+4,o+6,o+7);
      }
    }
    const centre=(i,j)=>ground.height(x0+(i+.5)*step,y0+(j+.5)*step),near=(a,b)=>Math.abs(centre(...a)-centre(...b))<.45,joins=new Map();
    // On a slope the stand is one coat; only a terrace wall parts it.
    const joined=(i,j)=>{const key=i+','+j;let is=joins.get(key);if(is===undefined){const q=[[i-1,j-1],[i,j-1],[i,j],[i-1,j]];joins.set(key,is=q.every(c=>full(...c))&&q.every((c,k)=>near(c,q[(k+1)%4])));}return is;};
    const vertex=(i,j,top,cx,cy)=>{
      const one=top&&joined(i,j),key=one?i+','+j:[i,j,top,cx,cy].join();let id=ids.get(key);
      if(id===undefined){
        // Elsewhere a corner belongs to its own terrace: the height is taken from inside the cell.
        const x=x0+i*step,y=y0+j*step,h=one?ground.height(x,y):ground.height(lerp(x,cx,.35),lerp(y,cy,.35)),rough=(seeded(i,j,211)-.5)*.16;
        ids.set(key,id=p.length/3);p.push(x+(seeded(i,j,212)-.5)*.2,h+(top?high*(1+rough):-.05),y+(seeded(i,j,213)-.5)*.2);c.push(top?1:.12,0,.92);
      }
      return id;
    };
    if(!tufts)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      if(!full(i,j))continue;
      const cx=x0+(i+.5)*step,cy=y0+(j+.5)*step,here=ground.height(cx,cy);
      const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>vertex(a,b,true,cx,cy));
      index.push(q[0],q[3],q[2],q[0],q[2],q[1]);
      for(const [di,dj,a,b] of [[0,-1,[i,j],[i+1,j]],[1,0,[i+1,j],[i+1,j+1]],[0,1,[i+1,j+1],[i,j+1]],[-1,0,[i,j+1],[i,j]]]){
        if(full(i+di,j+dj)&&Math.abs(ground.height(cx+di*step,cy+dj*step)-here)<.45)continue;
        const t0=vertex(...a,true,cx,cy),t1=vertex(...b,true,cx,cy),b0=vertex(...a,false,cx,cy),b1=vertex(...b,false,cx,cy);
        index.push(t0,t1,b1,t0,b1,b0);
      }
    }
    if(!index.length)continue;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(index);g.computeVertexNormals();if(tufts){const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,n.getX(i)*.25,.95,n.getZ(i)*.25);}
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,metalness:0,side:THREE.DoubleSide});
    m.name='REBIRTH field '+kind;m.userData.rbDressed=true;
    m.customProgramCacheKey=()=>'rb-field-'+kind;
    m.onBeforeCompile=shader=>{
      shader.uniforms.rbFade={value:fade};
      shader.vertexShader='attribute vec3 color;varying vec3 vRbLeaf;varying vec3 vRbAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRbLeaf=color;vRbAt=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader=`varying vec3 vRbLeaf;varying vec3 vRbAt;uniform float rbFade;
        float rbSeed(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        float rbSoft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rbSeed(i),rbSeed(i+vec2(1,0)),f.x),mix(rbSeed(i+vec2(0,1)),rbSeed(i+vec2(1,1)),f.x),f.y);}
        `+shader.fragmentShader.replace('#include <map_fragment>',`
        {
          float away=distance(vRbAt,cameraPosition),dither=rbSeed(floor(gl_FragCoord.xy));
          if(smoothstep(rbFade*.70,rbFade*.96,away)<=dither)discard;
          vec2 f=vRbAt.xz;${kind==='samphire'?'if(rbSoft(f*1.7)*.6+rbSoft(f*4.3)*.4<.40)discard;':''}
          float tuft=rbSoft(f*vec2(4.6,3.1))*.55+rbSoft(f*11.)*.45,d=clamp(vRbLeaf.r*(.52+.62*tuft),0.,1.),b=${kind==='buckwheat'?'.5':tufts?'vRbLeaf.b':'.70+.3*tuft'};
          float ripe=clamp(.5+.5*sin(f.x*.23+sin(f.y*.19+1.3)*1.7)*sin(f.y*.21-sin(f.x*.15)*1.4)+(tuft-.5)*.4,0.,1.);
          ${coats[kind]}${kind==='buckwheat'?'crop=mix(crop,vec3(.62,.59,.56),.16+.44*smoothstep(.22,.80,tuft));':''}diffuseColor.rgb=crop*${kind==='reed'||kind==='samphire'?kind==='reed'?'mix(.72,1.05,tuft)':'mix(.55,.95,tuft)':'mix(.46,.70,tuft)'};
        }`);
      if(tufts)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
    };
    const mesh=new THREE.Mesh(g,m);mesh.name='REBIRTH field '+kind;mesh.receiveShadow=true;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;
    group.add(mesh);made.push(mesh);
  }
  return {group,dispose(){for(const mesh of made){mesh.geometry.dispose();mesh.material.dispose();}}};
}

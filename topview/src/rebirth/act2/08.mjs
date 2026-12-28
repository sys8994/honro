import {THREE} from '../../../characters/world-api.mjs';
import {cavern,polar} from './palettes.mjs';
import {bell,pit,bench,worn,rings,pull,along,pan,run} from './08-ground.mjs';
import {createSkylight} from './skylight.mjs';
const c=(...v)=>v;

// The bell, the drum over it and the ropes between are one motion: a turn of the
// drum is a rope's length, and a rope's length is how far the bell is off its seat.
const axle=14.55,drum=1.035,rise=3,hook=11.55;
let play,tread;
const broken=(b,id)=>!!b?.sceneryDamage?.some(d=>d.id===id);
// Let down again only when the story has said so: the line after the stone is out.
function height(ctx,b,app){
  if(ctx.flag('bell')!=='raised')return 0;
  if(!b?.honroJourney?.steps?.done?.chock&&!ctx.flag('chock'))return 1;
  const talk=app?.dialogue;return talk&&talk.index<6?1:0;
}
function createBell(ctx){
  const bell=ctx.moving('bell'),wheel=ctx.moving('frame-axle'),ropes=ctx.moving('frame-ropes'),at=ctx.placement('frame-axle');
  const pivot=new THREE.Group();pivot.position.y=axle;while(wheel?.children.length){const m=wheel.children[0];m.position.y-=axle;pivot.add(m);}wheel?.add(pivot);
  // Ropes are modelled hanging at their longest. They shorten from the drum.
  const falls=new THREE.Group();falls.position.y=axle;while(ropes?.children.length){const m=ropes.children[0];m.position.y-=axle;falls.add(m);}ropes?.add(falls);
  const base=bell?.position.y??0;
  // Black cord, drawn tight from each stake to the bell's loop.
  const black=ctx.own(new THREE.MeshStandardMaterial({color:0x1a171b,roughness:.38,metalness:.1})),cords=[];
  // Close before the lens a cord thins out; where it is tied it stays.
  black.onBeforeCompile=s=>{s.vertexShader='varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=position.y;');s.fragmentShader='varying float vUp;\n'+s.fragmentShader.replace('#include <map_fragment>','if(max(smoothstep(6.,13.,length(vViewPosition)),1.-smoothstep(.08,.14,vUp))<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;');};
  const loop=new THREE.Vector3(at.x,at.z+1.15+9.3,at.y);
  for(const id of ['cord-west','cord-east','cord-north']){
    const p=ctx.placement(id);if(!p)continue;
    const foot=new THREE.Vector3(p.x,p.z+1.05,p.y),mesh=ctx.mesh(new THREE.CylinderGeometry(.095,.095,1,7,1).translate(0,.5,0),black,{role:'surface'});
    mesh.name=id;cords.push({id,foot,mesh});mesh.frustumCulled=false;
  }
  const up=new THREE.Vector3(0,1,0),way=new THREE.Vector3(),top=new THREE.Vector3();
  return b=>{
    const h=ctx.follow('bell',height(ctx,b,ctx.app),3.4),lift=h*h*(3-2*h)*rise,ring=ctx.flag('ringing')?1:0,sway=ctx.follow('ring',ring,2)*Math.sin(ctx.time*2.1)*.012*h;
    if(bell){bell.position.y=base+lift;bell.rotation.x=sway;}
    pivot.rotation.x=-lift/drum;falls.scale.y=(axle-hook-lift)/(axle-hook);
    top.copy(loop);top.y+=lift;
    for(const {id,foot,mesh} of cords){
      mesh.visible=!broken(b,id)&&!lift;if(!mesh.visible)continue;
      way.copy(top).sub(foot);mesh.position.copy(foot);mesh.scale.set(1,way.length(),1);mesh.quaternion.setFromUnitVectors(up,way.normalize());
    }
  };
}

// What has been done to this floor, drawn on the ground itself: lime along the rims the water went over, clay burnt
// by the pour, soot and wet, and the tread of feet. One sheet over the hall, 9 cm to a point; it changes colour only.
const at0=[14,14],span=94,side=1024,sm=(v,p,q)=>{const t=Math.max(0,Math.min(1,(v-p)/(q-p)));return t*t*(3-2*t);};
const swell=(x,y)=>Math.sin(x*1.9+Math.sin(y*1.3)*1.2)*.5+Math.sin(y*2.3+x*.7+1)*.3+Math.sin(x*4.1-y*3.3)*.2;
const roads=[[[19,68,.95],[19.6,56],[24,43],[33.6,32.6],[47,26.6],[61,24.6],[69,25.6],[75,27.4],[84,31.6],[91.6,37],[95.8,44],[96.4,52],[93.6,60],[87,66]],
  [[23.4,41,.5],[19.4,34.6],[22,27.6],[28.4,22.6],[36,20.2],[46,18.8],[57.4,17.8],[65,17.2],[72.4,18.4],[79,21.6],[82.8,26],[83.6,31]],
  [[15.4,74,.6],[15.8,80],[19.8,86.2],[24.6,91.4],[28.6,96.6],[34.4,100],[40.4,98]],[[92.4,37.4,.45],[95.6,33.8],[98.8,30.2],[102,27]]];
function sheet(){
  const data=new Uint8Array(side*side*4),cell=span/side;
  const paint=(x0,y0,x1,y1,f)=>{const i0=Math.max(0,Math.floor((x0-at0[0])/cell)),i1=Math.min(side-1,Math.ceil((x1-at0[0])/cell)),j0=Math.max(0,Math.floor((y0-at0[1])/cell)),j1=Math.min(side-1,Math.ceil((y1-at0[1])/cell)),out=[0,0,0,0];
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=at0[0]+(i+.5)*cell,y=at0[1]+(j+.5)*cell;out.fill(0);f(x,y,out);const q=(j*side+i)*4;for(let c=0;c<4;c++)if(out[c]>0)data[q+c]=Math.max(data[q+c],Math.min(255,out[c]*255));}};
  // Pans: a thin rim of unequal width, broken here and there; under it the drip; silt on the floor.
  paint(74,36,98,63,(x,y,o)=>{const p=pan(x,y);if(p.da>1.3)return;const w=swell(x,y),wide=.045+.07*Math.max(0,w+.2),whole=.25+.75*sm(w+Math.sin(x*.6+y*.45),-.9,.1);
    const outer=Math.abs(p.da-.12),rim=p.t<1.6&&p.da<.3?Math.min(p.t,outer):outer;
    o[0]=(1-sm(rim,wide*.5,wide+.05))*whole*.85;
    if(p.up)o[0]=Math.max(o[0],(1-sm(p.t,.15,1.15))*(.26+.34*Math.sin(x*7+w)*Math.sin(x*2.3+1)));
    else if(p.da>.12)o[0]=Math.max(o[0],(1-sm(p.da,.1,1.1))*(.3+.3*Math.sin(x*8.3+w)));
    o[2]=.55*sm(-p.da,.15,.7)*sm(p.t,p.up?1:.25,p.up?1.7:.7);});
  paint(88,20,107,44,(x,y,o)=>{const q=along(run,x,y);if(q.d>2)return;const w=swell(x*.8,y*.8),d=Math.abs(q.d+w*.12),half=.42+.16*w;
    const thin=.14+.30*sm(Math.sin(q.m*.7)+w*.8,-.6,1.2);o[0]=(1-sm(d,thin*.2,thin))*(.56+.12*Math.sin(q.m*2.7+w*3)+.18*Math.sin(d*26));o[2]=.34*(1-sm(d,thin,thin+.8));});
  // The pit.
  paint(54,76,80,102,(x,y,o)=>{const r=Math.hypot(x-pit[0],y-pit[1]),w=swell(x*.7,y*.7),rr=r+w*.35;
    o[1]=(1-sm(rr,8.9,10.3))*(.55+.45*sm(rr,4,7))*(.8+.2*sm(Math.sin(Math.atan2(y-pit[1],x-pit[0])*5+w*2),-.6,.4));
    for(const [at] of rings)o[2]=Math.max(o[2],.8*(1-sm(Math.abs(r-at+.42),.12,.42)));
    o[2]=Math.max(o[2],.72*(1-sm(rr,3.9,5))*sm(rr,1.7,2.5));});
  // The trough, scraped along its length.
  paint(54,65,75,87,(x,y,o)=>{const q=along(pull,x,y),s=Math.sign(q.side)*q.d,groove=Math.sin(s*8.5+Math.sin(q.m*.7)*.6)*.5+Math.sin(s*19+q.m*.3)*.25;
    if(q.d<3.4){o[3]=(1-sm(q.d,1.95,2.3))*(.62+.35*groove);o[2]=.6*(1-sm(Math.abs(q.d-2.25),.1,.36))+(q.d<2?.34*Math.max(0,-groove):0);}});
  // The benches: trodden above, dark at the foot of every step; two ways up worn through all of them.
  paint(34,28,82,48,(x,y,o)=>{const dx=x-bell[0],dy=y-bell[1],r=Math.hypot(dx,dy),a=Math.atan2(dy,dx)*180/Math.PI,w=swell(x,y);if(r<14||r>30||a>-54||a<-125)return;
    const lane=Math.min(...worn.map(m=>Math.abs(a-m)*r*Math.PI/180)),out=sm(lane,.8,1.5);
    for(const [at,,from,to] of bench){const inn=sm(a,from-1,from+2)*(1-sm(a,to-2,to+1));o[2]=Math.max(o[2],inn*out*(1-sm(Math.abs(r-at+.3),.16,.5)));o[3]=Math.max(o[3],inn*.44*sm(r,at+.75,at+1.05)*(1-sm(r,at+1.7+w*.25,at+2.15)));}
    o[3]=Math.max(o[3],(1-sm(lane+w*.14,.75,1.1))*.62*sm(r,14.5,17)*(1-sm(r,27.5,29.5)));});
  for(const line of roads){const half=line[0][2],reach=half+.6;let m=0;for(let i=0;i+1<line.length;i++){const a=line[i],b=line[i+1],part=[a,b],from=m,n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3);m+=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let s=0;s<n;s++){const at=v=>[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v],[x0,y0]=at(s/n),[x1,y1]=at((s+1)/n);
      paint(Math.min(x0,x1)-reach,Math.min(y0,y1)-reach,Math.max(x0,x1)+reach,Math.max(y0,y1)+reach,(x,y,o)=>{const q=along(part,x,y);if(q.d<reach){const w=from+q.m;o[3]=(1-sm(q.d+swell(x*.9,y*.9)*.28,half*.45,half+.35))*(.30+.14*Math.sin(w*1.7)*Math.sin(w*.53));}});}}}
  // The ledge of the west cord is wet to its edge; two knees have been worn before the wall.
  paint(28,42,44,58,(x,y,o)=>{const d=Math.hypot(x-36.2,y-50)+swell(x,y)*.35;o[2]=.45*sm(d,2.9,3.5)*(1-sm(d,3.7,5));o[3]=.55*(1-sm(Math.hypot(x-36,y-50.2)+swell(x*.9,y)*.3,1,2.1));});
  paint(25,91,31,97,(x,y,o)=>{for(const [kx,ky] of [[28.35,93.75],[28.95,94.1]])o[2]=Math.max(o[2],.8*(1-sm(Math.hypot((x-kx)*1.3,y-ky),.14,.30)));o[3]=.8*(1-sm(Math.hypot(x-28.5,(y-94)*1.1)+swell(x,y)*.2,.7,1.5));});
  const map=new THREE.DataTexture(data,side,side,THREE.RGBAFormat);map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;return {map,data};
}
// Higher than any ground that carries colour at that place: the roof shares its material and must stay as it is.
const roofed=(x,y)=>y>64&&x>50?3.6:x>74&&y>36&&y<64?5:y<30&&x<84?18:x<34?16.5:x<52&&y<34?18:x>90&&y<40?8.4:8;
function createTread(ctx){
  const {map,data}=sheet(),m=ctx.own(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));ctx.own(map);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tread:{value:map},hollows:{value:[new THREE.Vector4(29.15,5.92,92.05,.60),new THREE.Vector4(28.3,6.3,91.7,.38)]}});
    s.vertexShader='varying vec3 vTread;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTread=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`uniform sampler2D tread;uniform vec4 hollows[2];varying vec3 vTread;
      float tH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float tN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tH(i),tH(i+vec2(1,0)),f.x),mix(tH(i+vec2(0,1)),tH(i+vec2(1,1)),f.x),f.y);}
      `+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 facet=normalize(cross(dFdx(vTread),dFdy(vTread)));float up=abs(facet.y),flat_=smoothstep(.50,.80,up);vec2 p=mix(vec2(abs(facet.x)>abs(facet.z)?vTread.z:vTread.x,vTread.y),vTread.xz,step(.6,up));float fine=tN(p*9.),mid=tN(p*2.6),big=tN(p*.8+5.);
      vec4 k=texture2D(tread,(vTread.xz-vec2(${at0.map(v=>v.toFixed(1)).join()}))/${span.toFixed(1)});
      float palm=0.;for(int i=0;i<2;i++)palm=max(palm,1.-smoothstep(.62,1.12,length((vTread-hollows[i].xyz)*vec3(.8,1.15,.8))/hollows[i].w+(tN(p*5.)-.5)*.35));
      vec4 a=smoothstep(vec4(.10),vec4(.62),k+((mid-.5)*.26+(fine-.5)*.16+(big-.5)*.24)*step(.02,k))*vec4(.80,.80*smoothstep(.0,.55,k.g),.60*mix(.45,1.,flat_),.50*flat_);
      vec3 feet=mix(vec3(.112,.086,.058),vec3(.205,.163,.112),mid*.6+fine*.4),clay=mix(vec3(.105,.046,.028),vec3(.315,.142,.068),clamp(mid*.55+big*.6-.1,0.,1.))*(.78+.4*fine),
        ink=mix(vec3(.010,.011,.010),vec3(.040,.032,.022),big*.6+fine*.4),lime=mix(vec3(.30,.285,.235),vec3(.50,.48,.41),fine);
      vec3 col=feet;float w=a.a;col=mix(col,clay,a.g);w=max(w,a.g);col=mix(col,ink,a.b);w=max(w,a.b);col=mix(col,lime,a.r);w=max(w,a.r);
      col=mix(col,vec3(.215,.185,.135)*(.75+.5*fine),palm);w=max(w,palm*.72);
      diffuseColor.rgb=col;diffuseColor.a=w;`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.97,a.b);roughnessFactor=mix(roughnessFactor,.55,max(a.r,palm)*.6);');
  };
  const v=new THREE.Vector3(),used=(x,y,z)=>{if(z>roofed(x,y))return false;const i=Math.floor((x-at0[0])/span*side),j=Math.floor((y-at0[1])/span*side);
    for(let b=-10;b<=10;b+=5)for(let a=-10;a<=10;a+=5){const q=((j+b)*side+i+a)*4;if(i+a>=0&&j+b>=0&&i+a<side&&j+b<side&&data[q]+data[q+1]+data[q+2]+data[q+3]>8)return true;}return false;};
  let group,from=[];
  const lay=()=>{const found=[];let root=ctx.group;while(root.parent)root=root.parent;
    root.traverse(o=>{if(o.isMesh&&(o.material===ctx.stone?.shared||o.material===ctx.stone?.body)&&o.geometry?.attributes.position)found.push(o);});if(!found.length)return false;
    group?.removeFromParent();group=new THREE.Group();group.name='tread';from=[];
    for(const o of found){o.updateWorldMatrix(true,false);const g0=o.geometry,p=g0.attributes.position,n=g0.index,on=new Uint8Array(p.count),index=[];
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);on[i]=used(v.x,v.z,v.y)?1:0;}
      for(let i=0,c=n?n.count:p.count;i<c;i+=3){const q=n?[n.getX(i),n.getX(i+1),n.getX(i+2)]:[i,i+1,i+2];if(on[q[0]]||on[q[1]]||on[q[2]])index.push(...q);}
      from.push([o,g0]);if(!index.length)continue;
      const g=new THREE.BufferGeometry();g.setAttribute('position',p);if(g0.attributes.normal)g.setAttribute('normal',g0.attributes.normal);else g.computeVertexNormals();g.setIndex(index);
      const mesh=ctx.mesh(g,ctx.over(m,o.material),{role:'surface',parent:group});mesh.matrixAutoUpdate=false;mesh.matrix.copy(o.matrixWorld);mesh.castShadow=false;mesh.renderOrder=-1;}
    ctx.group.add(group);return true;};
  // Laid once, and again where a shot has given the ground a new shape.
  return ()=>{if(!from.length||from.some(([o,g])=>o.geometry!==g||!o.parent))lay();};
}

// 18장. 묵종. Green bronze in a half-spiral of dark; when the bell has risen the
// hall stops holding its breath.
const hung={...cavern,
  sun:c(.56,.86,.80),strength:2.6,direction:polar(-128,58),skySun:polar(-128,58),
  sky:c(.22,.34,.345),ground:c(.15,.145,.125),fill:1.7,environment:1.6,
  zenith:c(.002,.004,.004),middle:c(.005,.010,.010),rim:c(.008,.016,.016),glow:c(.012,.022,.021),ember:c(.020,.018,.009),earth:c(.018,.026,.022),
  fogColor:c(.008,.018,.018),fogGlow:c(.045,.080,.060),fogShape:[.0075,.07,0,.0024],hollow:[-6,9,.04,2],
  shadowsTint:c(-.006,.006,.004),outline:c(1.4,2.0,1.7)};
export default {
  profile:'act2-08',
  palette:[hung,{...hung,
    sun:c(.94,.92,.80),strength:4.4,sky:c(.36,.44,.42),ground:c(.25,.21,.15),fill:1.5,environment:1.8,
    fogColor:c(.018,.026,.023),fogGlow:c(.13,.11,.075),
    exposure:1.66,shadowsTint:c(-.003,.004,.004),lightsTint:c(.012,.004,-.008)}],
  blend:(b,app,ctx)=>ctx.flag('bell',b)==='raised'?1:0,
  traits:{underground:true,laid:true,rock:{from:'verdigris',pale:[.222,.226,.196],silt:[.172,.153,.118],mass:.8},damp:[0,5],
    sun:true,lamp:{power:2.2,reach:1.8},moving:['bell','frame-axle','frame-ropes']},
  dress(ctx){play=createBell(ctx);
    tread=createTread(ctx);
    createSkylight(ctx,{at:'skylight'});createSkylight(ctx,{at:'skylight-2',motes:50});
    // Day comes in over the ledge and finds the shoulder of the bronze; behind it, what the wet wall gives back.
    ctx.light({at:ctx.at(48.6,73.4,10.4),color:0xb9d8cb,intensity:380,reach:34,flicker:0,halo:0});
    ctx.light({at:ctx.at(71,49.6,11.6),color:0x7fa79c,intensity:120,reach:24,flicker:0,halo:0});
    // A thread of it more in the north east, on what the water left; and a breath over the benches, so that the posts stand before something.
    ctx.light({at:ctx.at(98.6,31.4,9.4),color:0xb9d8cb,intensity:75,reach:20,flicker:0,halo:0});
    ctx.light({at:ctx.at(60.4,30.4,12.6),color:0x7fa79c,intensity:130,reach:19,flicker:0,halo:0});
    // Bronze that ran over has bled into the bottom of the pit.
    ctx.light({at:ctx.at(66.6,90.6,3.4),color:0x93bdaa,intensity:38,reach:11,flicker:0,halo:0});},
  update(ctx,b){play?.(b);tread?.();},
  dispose(){play=tread=null;},
};

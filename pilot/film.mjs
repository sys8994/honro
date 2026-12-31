import {poseSeoloAim,restoreSeoloAim} from "../topview/src/seolo-archery.mjs";
import {humanSurfaces,humanClock} from "../topview/src/rebirth/human.mjs";
import {readMotionPack} from '../topview/src/motion-pack.mjs'
import {valley} from './valley.mjs'
import {THREE as T,GLTFLoader,MeshoptDecoder} from '../topview/characters/world-api.mjs';
export async function init(w){
const h=Math.round(w/2.4), r=new T.WebGLRenderer({preserveDrawingBuffer:true,premultipliedAlpha:false}),scene=new T.Scene(),cam=new T.PerspectiveCamera(32,w/h,.035,180);
r.setSize(w,h);
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),get=name=>loader.loadAsync('../topview/'+name);
const {sin,cos,PI}=Math,V=T.Vector3,cl=x=>Math.min(1,Math.max(0,x)),S=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const v=valley(scene),{glow,group,mesh,stick,box,rock,rand,bell,rope}=v;
scene.background=new T.Color(0x7796a0);scene.fog=new T.FogExp2(0x7796a0,.058);
const key=new T.DirectionalLight(0xbfeaff,3.5),fill=new T.DirectionalLight(0xffad68,1.18),hemi=new T.HemisphereLight(0xc7e3ff,0x6f5758,1.05);
key.position.set(-4,5,-5);fill.position.set(4,1,2);scene.add(key,fill,hemi);
async function actor(name,pack=true){
 let data=await get(name==='seolo'?'assets/rebirth/characters/seolo-human.glb':'assets/characters3d/'+name+'.glb'),o=data.scene;
 let clips=pack?readMotionPack(await (await fetch('../topview/assets/characters3d/'+name+'.motion.bin')).arrayBuffer()).clips:data.animations;
 scene.add(o);o.visible=false;
 let mixer=new T.AnimationMixer(o),actions={};for(let c of clips){let a=mixer.clipAction(c);a.paused=true;actions[c.name]=a}
 const shade=glow(scene,0,0,0,0x030609,2,1,.93,false);
 shade.visible=false;
 let foot=mesh(scene,new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x020609,map:shade.material.map,transparent:true,opacity:.93,depthWrite:false}),0,.04,0,1.4,.77,1);foot.rotation.x=-PI/2;
 const node=n=>o.getObjectByName(n),pos=n=>node(n).getWorldPosition(new V()).toArray()
 function pose(x,y,z,rot,...list){
 o.visible=foot.visible=true;foot.position.set(x,.044,z);o.position.set(x,y,z);o.rotation.y=rot;
 for(let a of Object.values(actions))a.weight=0;
 for(let [n,t,p=1,loop=false] of list){let a=actions[n];a.play();a.weight=p;a.time=(loop?t%a.getClip().duration:Math.min(t,a.getClip().duration-.00001))}
 mixer.update(0);o.updateMatrixWorld(true);
 }
 return {o,node,pos,pose,actions,off:()=>o.visible=foot.visible=false}
}
const [A,B,C,D,E]=await Promise.all([actor('seolo'),actor('chilbok',false),actor('shade',false),actor('hwigyeom'),actor('damheo')]);
const cast=[A,B,C,D,E];
const archer={rig:A.o,root:A.o};
humanSurfaces(A.o);
A.o.traverse(o=>{if(o.material?.name==="HM_skin"){let m=o.material,original=m.onBeforeCompile;m.onBeforeCompile=function(s,r){original.call(this,s,r);s.fragmentShader=s.fragmentShader.replace(/gl_FragColor.a=mix[^;]+;/g,"gl_FragColor.a=1.;")}}});
const threads=group(scene),web=[],flames=[];
for(let i=0;i<10;i++){
 let g=new T.BufferGeometry(),p=new Float32Array(81*3);g.setAttribute('position',new T.BufferAttribute(p,3));let m=new T.LineBasicMaterial({color:i%2?0xff5740:0xc22024,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 let l=new T.Line(g,m);threads.add(l);l.frustumCulled=false;web.push(l);
 flames.push(glow(threads,0,0,0,0xff210a,.44,.44,.84))}
let aura=glow(threads,0,.99,-2.35,0xee1a04,2.6,2.7,.4);
const arrow=group(scene);
stick(arrow,[0,0,-.77],[0,0,-.065],.009,0xc28e4e);
stick(arrow,[0,0,-.102],[0,0,0],.027,0xb9bdb9,.001);
for(let k=0;k<3;k++){
 let g=group(arrow);g.rotation.z=2*PI*k/3;
 box(g,0xcec2a3,0,.016,-.68,.003,.027,.135).rotation.x=.055;
}
const spark=glow(arrow,0,0,-.055,0xffcd7c,.28,.28,.84);
function victim(t,p=0){
 B.pose(0,-.612,-2,0,['Idle',t,1,true]);
 for(let k of ['L','R']){B.node('thigh'+k).rotation.set(-1.36,0,k==='L'?.21:-.21);B.node('shin'+k).rotation.x=2.87}
 B.node('core').rotation.x=.36+.035*sin(4*t)-.27*p;
 B.node('head').rotation.x=.31+.04*sin(3*t)-.69*p;
 B.node('armL').rotation.x=-.28;B.node('armR').rotation.x=-.24;
 B.node('foreR').rotation.x=-.63;B.node('foreL').rotation.x=-.62;
}
function haunt(t,p=0){
 threads.visible=true;
 C.pose(.43,-.05+.13*sin(t*2)-p*2,-3.7,0,['Idle',t*.6,1,true]);C.o.scale.setScalar(1.45);
 for(let j=0;j<10;j++){
 let l=web[j],a=l.geometry.attributes.position;
 for(let i=0;i<=80;i++){
 let q=i/80,r=.4+.085*sin(q*8+t*2+j)+p*2.6,angle=j*.63+q*8+t*(j%2?1:-1);
 let k=S((q-.45)*2),x=r*cos(angle)+k*.42,y=.26+q*1.68+.135*sin(j+q*7+t*3)+p,z=-2+r*sin(angle)-k*1.73;
 a.setXYZ(i,x,y,z);
 if(i===Math.floor((t*23+8*j)%80))flames[j].position.set(x,y,z)
 }
 a.needsUpdate=true;l.material.opacity=(.59+.32*sin(t*3+j))*(1-p)
 }
}
const burst=group(scene),bits=[];
for(let i=0;i<105;i++){
 let o=mesh(burst,rock,i%4?0x80512d:new T.MeshBasicMaterial({color:0xffdc87}),0,0,0,.008+rand()*.022,.02+rand()*.116,.012);
 bits.push({o,x:rand()*2-1,y:rand()*2,z:rand()*2-1})
}
let waves=Array.from({length:4},(_,i)=>{let o=mesh(scene,new T.TorusGeometry(1,.009,4,144),new T.MeshBasicMaterial({color:0xffe3a0,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));o.rotation.x=PI/2;return o});
const flash=new T.PointLight(0xffab62,0,14);scene.add(flash);
const arc=group(scene),bolt=group(scene);
for(let i=0;i<25;i++){
 let o=mesh(arc,new T.TorusGeometry(1+i*.014,.009,4,48,1.9),new T.MeshBasicMaterial({color:i%3?0xe6e8ff:0xffecb9,blending:T.AdditiveBlending,transparent:true,opacity:.7-i*.022}));
 o.rotation.z=-.45+i*.026;o.position.z=.002*i
}
for(let i=0;i<5;i++){
 let p=[0,0,0];
 for(let j=1;j<=21;j++){let q=[-2*j/21+(rand()-.5)*.33,-.5*j/21+(rand()-.5)*.43,-3*j/21+(rand()-.5)*.56];
 stick(bolt,p,q,.009+rand()*.013,new T.MeshBasicMaterial({color:i?0x6eafff:0xffffff,transparent:true,opacity:i?.55:1,blending:T.AdditiveBlending}));p=q}
}
const beam=glow(scene,0,0,0,0xffcd81,6,6,.9);
// Two-bone reach. Resolve the elbow on the outside of the arm.
function aimBone(root,end,to,w=1){
 const a=root.getWorldPosition(new V()),dir=end.getWorldPosition(new V()).sub(a).normalize();
 const change=new T.Quaternion().setFromUnitVectors(dir,to.clone().sub(a).normalize());
 let parent=root.parent.getWorldQuaternion(new T.Quaternion()),local=parent.clone().invert().multiply(change).multiply(parent).multiply(root.quaternion);
 root.quaternion.slerp(local,w);root.updateWorldMatrix(false,true)
}
function offer(t,f){
 let a=A.node('upperarm_r'),b=A.node('lowerarm_r'),c=A.node('hand_r'),s=a.getWorldPosition(new V()),e=b.getWorldPosition(new V()),p=c.getWorldPosition(new V()),l=e.distanceTo(s),m=p.distanceTo(e);
 let target=new V(.208,.647,-1.361),delta=target.clone().sub(s),d=Math.min(delta.length(),l+m-.0002);
 delta.normalize();let outside=new V(.33,-.9,0);outside.addScaledVector(delta,-outside.dot(delta)).normalize();
 let h=(d*d+l*l-m*m)/(2*d),joint=s.clone().addScaledVector(delta,h).addScaledVector(outside,Math.sqrt(Math.max(0,l*l-h*h)));
 aimBone(a,b,joint,f);aimBone(b,c,target,f);
 const finger=A.node('middle_01_r');aimBone(c,finger,new V(.15,.69,-1.56),f);
 for(let name of ['middle','pinky','ring','index'])for(let n=1;n<=3;n++){let q=A.node(name+'_0'+n+'_r');q.quaternion.slerp(new T.Quaternion(),.9*f)}
}
function drop(t){
 let fall=cl((t-50.4)/2.24),after=Math.max(0,t-52.64),hit=t-48;
 rope.scale.y=Math.max(.08,1-S(hit*2));bell.rotation.z=.025*sin(t*2)+fall*.18*cos(after*12)*Math.exp(-after*2);
 bell.position.y=2.28-1.52*fall*fall+.23*Math.abs(sin(after*10))*Math.exp(-after*3);
 bell.position.x=.15*fall;
 burst.visible=hit>=0&&hit<4;
 bits.forEach(({o,x,y,z})=>{
 let u=hit*.42;o.position.set(x*u,3.46+y*u-2.9*u*u,-10+z*u);o.rotation.set(x*hit*7,y*hit*4,z*hit*4)
 });
 if(after>0&&after<3.7){
 let u=after;
 flash.position.set(0,1.1,-9);flash.intensity=126*Math.exp(-u*2.6);
 beam.visible=true;beam.position.set(.15,.7,-9.3);beam.material.opacity=1.6*Math.exp(-u*1.53);
 waves.forEach((o,i)=>{let rad=(u-.2*i)*5.1;o.visible=rad>.01;o.scale.setScalar(rad);o.position.set(0,.15+i*.19,-10);o.material.opacity=.8*cl(1-rad/13)})
 }
}
return t=>{
restoreSeoloAim(archer);
cast.forEach(a=>a.off());v.update(t);
burst.visible=arc.visible=bolt.visible=beam.visible=false;waves.forEach(o=>o.visible=false);flash.intensity=0;
threads.visible=arrow.visible=false;
function shot(eye,at,f=28){cam.position.set(...eye);cam.lookAt(...at);cam.fov=f;cam.updateProjectionMatrix()}
if(t<5){shot([-3+t*.5,6.7-t*.57,7-t],[0,3,-11],32)}
else if(t<9){let u=t-5;shot([2.44-u*.38,.13+u*.09,4-u*1.16],[-.1,1.3,-9],32)}
else if(t<13){let u=t-9;shot([-1.65+u*.47,1.72,-7.6-u*.17],[0,2.52,-10],38-u*2);bell.rotation.z=.032*sin(t*2)}
else {
humanClock.hmTime.value=t;
threads.visible=arrow.visible=false;
let lift=S((t-20)/2.1)-S((t-35)/2.5);
if(t<41){victim(t,lift);haunt(t)}
if(t<18){
 let u=t-13,z=7-.84*u;
 A.pose(0,0,z,PI,['Walk',u*.79,1,true]);
 shot([-1.1-.12*u,.17+.23*u,z+.82+.2*u],[0,.39+u*.18,z-.55],32)
}else if(t<23){
 let u=t-18;shot([1.85-u*.38,.7+u*.064,2.54-u*.55],[0,.65,-2],23)
}else if(t<27){
 let u=t-23;shot([-1.3+u*.37,1.48+u*.19,-2.3],[.44,2.02+u*.026,-3.7],38)
}else if(t<35 || t>=38&&t<41.35){
 let f=S((t-27.3)/6),d=cl((t-28)/5.4);
 let anim=t<28?['Idle',t%2]:t<33.4?['Draw',d*.582]:t<41?['Hold',t*.6,1,true]:['Release',t-41];
 A.pose(-.14,0,2.8,PI,[...anim,f],['Idle',t%2,1-f]);
 if(t>=29&&t<41.35)poseSeoloAim(archer,{axis:new V(.01,.022+.21*S((t-38)/2.6),-1).normalize(),weight:S((t-29)/2),pull:S((t-30)/3.4),release:t<41?null:cl((t-41)*3),showArrow:t<41,carry:d<.53});
 if(t>=31&&t<41){
   A.node("SeoloArrow").visible=false;
   arrow.visible=true;arrow.position.set(...A.pos("SeoloDrawContact"));
   arrow.lookAt(new V(...A.pos("SeoloBowShelf")));arrow.translateZ(.766);
   spark.material.opacity=.22;
 }
 if(t<31){let u=t-27;shot([.5+u*.32,1.22,-1.12+u*.34],[-.12,1.18+u*.038,2.8],26)}
 else if(t<35){let u=t-31;shot([-1.5+u*.19,1.38,2.19-u*.1],[-.03,1.43,2.64],27-u*1.3)}
 else{let u=t-38;shot([-.61+u*.042,1.51,1.52+u*.12],[0,1.553,2.73],18-u*1.35)}
}else if(t<38){
 let u=t-35;shot([-.74+u*.13,.97,-.82-u*.05],[0,.825,-1.88],22)
}
}
if(t>=41.35){
 drop(t);
 if(t<52.64){
 let u=cl((t-41.35)/6.65),z=2.08-12.08*u,y=1.52+1.94*u+.97*u*(1-u),x=-.18*(1-u);
 arrow.visible=t<48.3;arrow.position.set(x,y,z);arrow.lookAt(x+.18,y+2.91-1.94*u,z-12.08);
 spark.material.opacity=.8;
 if(t<46){victim(t);haunt(t)}
 if(t>=42.5&&t<44.35){let h=t-42.5;shot([-2.83+.28*h,1.35+.42*h,-.35-h*.92],[0,1.43+.15*h,-1.39-h*.73],43);cam.rotateZ(.055)}
 else if(t<44.35){shot([x-.8,y-.21,z-.71],[x,y-.075,z+.29],23);cam.rotateZ(.12*sin(PI*u*2))}
 else if(t<46.7){shot([x+.28,y+.16,z+1.35],[x,y-.04,z-.76],28);cam.rotateZ(-.12)}
 else if(t<49.65){
 let a=t-46.7;
 shot([1.55-a*.23,3.25+a*.12,-9.44],[0,3.44,-9.88],22);
 if(t>=48){flash.position.set(0,3.4,-9.7);flash.intensity=8*Math.exp(-(t-48)*12)}
 }else{let a=t-49.65;shot([-1.55+.49*a,.19,-6.6-a*.34],[0,1.92-.42*a,-10],44)}
 }else if(t<56.5){
 let u=t-52.64;victim(t,.62);haunt(t);
 shot([1.17+.56*u,.32+.39*u,-7.1+2.14*u],[0,1.12,-10],39);cam.rotateZ(.028*sin(u*35)*Math.exp(-u))
 }else if(t<60.5){
 let u=t-56.5,k=S((u-1.06)/1.37),a=cl((u-.88)/1.8);
 victim(t,.37);haunt(t,.29*k);
 D.pose(-2.42+2.32*S(u/2),.02,-3.02,-2.33,[u<1?'Rush':'Slash',u<1?u*.6:a*.58]);
 arc.visible=u>1.47&&u<2.57;arc.position.set(.03,1.19,-3.42);arc.rotation.set(-1.12,.31,1.6-4*k);
 flash.position.set(.13,1.51,-3.65);flash.intensity=13*Math.exp(-Math.abs(u-2.03)*6);
 shot([-2.45+.19*u,.47+.18*u,-5.74],[-.4+.08*u,1.24,-3.25],35);cam.rotateZ(.12-.07*u)
 }else if(t<65){
 let u=t-60.5,p=S((u-2.25)/2.06);
 victim(t,.3);haunt(t,.29+.71*p);
 E.pose(1.96,0,-.68,-2.56,['Cast',cl(u/3.2)]);
 if(u>1.98&&u<3.74){
 bolt.visible=true;bolt.position.set(2.19,1.82,-.7);bolt.scale.y=sin(52*t)*.32+1;
 flash.color.set(0x77ccff);flash.position.set(.72,1.42,-2.8);flash.intensity=(28+22*sin(t*35))*(1-p);
 beam.visible=true;beam.material.color.set(0x73cfff);beam.position.set(.41,1.47,-3.51);beam.material.opacity=1-p
 }
 if(u<2.1)shot([.48+.26*u,1,-2.57],[1.85,1.22,-.69],35);
 else shot([-2.5,.63+u*.28,-.7+u*.68],[.76,1.1,-2.42],31)
 }else {
 let u=t-65,p=.3+.7*S((u-2.6)/3.1);
 victim(t,p);
 if(u<3){shot([-.9+u*.15,.33,-.8],[0,.67,-1.91],31)}
 else{
 let f=S((u-3)/2.5),reach=S((u-5)/2.45);
 A.pose(.21,-.51*f,-.91,-2.94,['Idle',t,1,true]);
 A.node('spine_01').rotation.x+=.42*f;
 A.node('head').rotation.x+=.21*f-.12*S((u-8.48)/1.3);
 offer(t,S((u-3.9)/2.7));
 B.node('armL').rotation.x=-.38-1.05*reach;
 B.node('foreL').rotation.x=-.4;
 A.o.updateMatrixWorld(true);B.o.updateMatrixWorld(true);
 if(u<6)shot([-1.98+.16*(u-3),.79,-2.04],[.16,1.00,-1.26],34);
 else if(u<8.3)shot([-1.26+.055*(u-6),.58,-1.58],[.15,.73,-1.395],25);else shot([-.7+.08*(u-8),.84,-2.14],[.22,1.061,-1.08],21);
 }
 }
}
r.render(scene,cam);return r.domElement.toDataURL('image/jpeg',.955)}
}

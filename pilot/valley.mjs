import {THREE as T} from '../topview/characters/world-api.mjs';
const {sin,cos,PI}=Math,V=T.Vector3;
let seed=347,rand=()=> (seed=seed*16807%2147483647)/2147483647;
export function valley(scene){
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group;p.add(g);g.position.set(x,y,z);return g}, land=group(scene),cube=new T.BoxGeometry,rock=new T.DodecahedronGeometry(1),mats=new Map;
function mesh(p,g,c,x=0,y=0,z=0,w=1,h=1,d=1){
 if(!mats.has(c))mats.set(c,c.isMaterial?c:new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));
 let o=new T.Mesh(g,mats.get(c));p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o}
const box=(p,...a)=>mesh(p,cube,...a),wood=0x452421,ink=0x152329,tile=0x243138,brass=0xb1834b;
function stick(p,a,b,r,c,end=r){const A=new V(...a),B=new V(...b),v=B.clone().sub(A),o=mesh(p,new T.CylinderGeometry(end,r,v.length(),7),c,...A.lerp(B,.5).toArray());o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o}
function haze(){
let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=12;i++)g.addColorStop(i/12,'rgba(255,255,255,'+Math.pow(1-i/12,3)+')');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)}
const tex=haze(),lumes=[];
function glow(p,x,y,z,color,w,h,opacity,add=true){
 let o=new T.Sprite(new T.SpriteMaterial({map:tex,color,transparent:true,opacity,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,fog:false}));p.add(o);o.position.set(x,y,z);o.scale.set(w,h,1);return o}
const lampMat=new T.MeshBasicMaterial({color:0xffb65d});
function lamp(p,x,y,z){
 box(p,lampMat,x,y,z,.22,.39,.22);
 for(let f of [-1,1]){box(p,ink,x,y+f*.2,z,.28,.055,.28);for(let k of [-1,1])box(p,wood,x+.108*f,y,z+.108*k,.017,.4,.017)}
 stick(p,[x,y+.2,z],[x,y+.57,z],.01,wood);lumes.push(glow(p,x,y,z+.12,0xff7326,2.7,2.7,.68));glow(p,x,y,z+.115,0xff991d,.82,.95,.75)}
function roof(p,y,w,d){
 for(let f of [-1,1]){
 function point(u,v){return [u*w*(.68+.32*v),y+w*(.36*(1-v)**1.6+.16*u**6*(.35+.65*v)),f*d*v]}
 for(let j=0;j<16;j++){
 let u=j/8-1;
 for(let i=0;i<5;i++){
 let a=point(u,i/5),b=point(u,(i+1)/5),c=point(u+.125,(i+1)/5),e=point(u+.125,i/5);
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...e,...c],3));g.computeVertexNormals();mesh(p,g,tile); stick(p,a,b,.038,ink)
 }
 stick(p,point(u,1),point(u+.125,1),.08,wood)
 }
 for(let k of [-1,1])stick(p,point(k,0),point(k,1),.075,ink)
 }
 for(let k of [-1,1]){stick(p,[0,y+.36*w,0],[k*w*.7,y+.4*w,0],.115,ink);stick(p,[k*w*.7,y+.4*w,0],[k*w*.75,y+.46*w,0],.1,ink,.045)}
}
function house(x,z,turn,s,open=false){
 let p=group(land,x,0,z);p.rotation.y=turn;p.scale.setScalar(s);
 for(let f of [-1,1])for(let k of [-1,1]){
 box(p,wood,f*1.9,1.68,k*1.18,.24,3.36,.24);box(p,0x555455,f*1.9,.19,k*1.18,.46,.4,.46);
 box(p,0x34605a,f*1.9,3.13,k*1.18,.68,.25,.68)}
 box(p,wood,0,3.18,0,4.9,.37,3.4);box(p,0x386559,0,3.33,0,5.65,.12,3.72);
 if(!open){
 box(p,0x837561,0,1.45,0,3.79,2.9,2.26);
 for(let j=-1;j<=1;j++){
 box(p,wood,j*1.2,1.4,1.14,1.18,2.8,.1);
 box(p,rand()<.22?lampMat:0x74695d,j*1.2,1.69,1.21,1,1.37,.04);
 for(let l=-3;l<=3;l++){box(p,wood,j*1.2+l*.15,1.69,1.24,.028,1.4,.03);box(p,wood,j*1.2,1.69+l*.21,1.24,1,.032,.03)}
 }box(p,ink,0,.22,0,4.7,.44,3.1)}
 roof(p,3.42,3.2,2.23);lamp(p,1.8,2.54,1.6);if(open)lamp(p,-1.8,2.54,1.6)
}
house(0,-10,0,1.22,true);
for(let f of [-1,1])for(let j=0;j<6;j++)house(f*(6+rand()),9-j*7,-f*1.38,1+rand()*.22);
for(let j=0;j<5;j++)house(j*6-12,-18,0,1.08);
for(let i=0;i<46;i++){
 let a=i*2.4,x=sin(a)*(14+rand()*18),z=cos(a)*(19+rand()*18);
 let p=group(land,x,0,z);p.scale.setScalar(.67+rand()*1.4);
 stick(p,[0,0,0],[1,8,0],.34,ink,.04);
 for(let j=0;j<9;j++){let X=1.9*cos(j*4),Z=1.9*sin(j*4),Y=4+j*.52;stick(p,[Y/8,Y-1,0],[X,Y,Z],.12,ink,.035);mesh(p,rock,0x1c302f,X,Y,Z,1.9,.56,1.62).rotation.y=j}
 mesh(land,rock,0x344954,x*2.2,-4,z*2.2,8,10+rand()*26,10).rotation.z=rand()-.5
}
box(land,0x3a4245,0,-.21,0,100,.39,100)
for(let j=0;j<950;j++){
 let z=rand()*26-15,x=rand()*10-5,s=rand()**3;
 mesh(land,rock,[0x343836,0x4b4640,0x555557][j%3],x,-.04,z,.09+.48*s,.045+s*(Math.abs(x)>3?.28:.035),.07+.31*s).rotation.y=j
}
for(let j=0;j<500;j++){
 let x=(j%2?1:-1)*(2.6+rand()*2),z=rand()*20-12;
 stick(land,[x,0,z],[x+.14,.1+rand()*.48,z],.024,0x655637,.001)}
// Bake the set by material and street section.
land.updateMatrixWorld(true);let sets=new Map;
land.traverse(o=>{if(!o.isMesh)return;let k=o.material.id+'_'+Math.floor(o.matrixWorld.elements[14]/7)+'_'+Math.floor(o.matrixWorld.elements[12]/6);if(!sets.has(k))sets.set(k,{p:[],n:[],m:o.material});let b=sets.get(k),g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);b.p.push(...g.attributes.position.array);b.n.push(...g.attributes.normal.array)});
for(let {p,n,m} of sets.values()){let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));scene.add(new T.Mesh(g,m))}
let sprites=[];land.traverse(o=>{if(o.isSprite)sprites.push(o)});sprites.forEach(o=>scene.attach(o));scene.remove(land);
let mists=Array.from({length:11},(_,i)=>glow(scene,rand()*36-18,rand()*2-.25,rand()*36-20,0x9bbac3,18,1.5+rand()*4,.16,false));
let dust=new T.BufferGeometry(),pos=new Float32Array(1800);for(let i=0;i<pos.length;i+=3){pos[i]=rand()*18-9;pos[i+1]=rand()*9;pos[i+2]=rand()*28-16}
dust.setAttribute('position',new T.BufferAttribute(pos,3));let ash=new T.Points(dust,new T.PointsMaterial({size:.024,color:0xffdeb3,opacity:.59,transparent:true,depthWrite:false}));scene.add(ash)
let bell=group(scene,0,2.28,-10), bronze=new T.MeshStandardMaterial({color:0x897243,metalness:.32,roughness:.43,side:T.DoubleSide});
mesh(bell,new T.LatheGeometry([[.02,.87],[.37,.83],[.55,.73],[.61,.55],[.68,-.36],[.77,-.64],[.76,-.7],[.68,-.7],[.58,-.27],[.54,.56],[.37,.72],[0,.76]].map(v=>new T.Vector2(...v)),64),bronze);
for(let [y,r] of [[-.64,.76],[-.49,.716],[.42,.629],[.5,.625],[.69,.576]])mesh(bell,new T.TorusGeometry(r,.026,6,56),brass,0,y,0).rotation.x=PI/2;
for(let i=0;i<32;i++)for(let y of [-.56,.29,.17,.05]){let R=y<0?.74:.657;mesh(bell,rock,brass,R*sin(i*PI/16),y,R*cos(i*PI/16),.041,.041,.041)}
mesh(bell,new T.TorusGeometry(.17,.058,8,24),bronze,0,.96,0);
let rope=group(scene,0,3.79,-10);
for(let f of [-1,1])stick(rope,[f*.08,-.55,0],[f*.07,0,0],.051,0x977250);
for(let j=0;j<9;j++)mesh(rope,new T.TorusGeometry(.127,.024,6,16),0xb78b57,0,-.18-j*.035,0).rotation.x=1.5;
return {glow,group,mesh,box,stick,bell,rope,rock,rand,update(t){
 lumes.forEach((o,i)=>o.material.opacity=.69+.045*sin(i+t*5)+.046*sin(13*t+i));
 mists.forEach((o,i)=>o.position.x=12*cos(t*.098+i*52));
 ash.position.set(2*sin(.24*t),.67*cos(t*.47),.4*sin(t))
}}}

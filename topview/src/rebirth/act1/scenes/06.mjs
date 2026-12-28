// The bridge whose legs walked away. Its first span lies in the notch beside the
// one pier that is rock; the rest still stands. A red line comes along the rim,
// goes over the gap and on across the span, and one strand of it has been let down
// to the gravel: what gathers under the pier looks at that and at nothing else.
// Halfway down a tread leaves the path along the wall. It goes to where people left
// their old shoes before they crossed, for longer than there has been a bridge.
import {THREE} from '../../../../characters/world-api.mjs';
import {clothMaterial} from '../../m1/hero-tree.mjs';
import {createThreads,ties} from '../threads.mjs';
import {createKeepsake} from '../keepsakes.mjs';
import {createShoes} from '../shoes.mjs';
import {createRill} from '../rills.mjs';
import {stake} from '../finds.mjs';
import {add,board,lerp,log,Model,raise,rng,rope,round,sweep} from '../spans.mjs';

// The deck as it once ran: [east, south] at the west head, along the bridge, and its boards.
const HEAD=[40.75,40.47],ALONG=[.998,-.063],ACROSS=[.063,.998],WIDE=2.3,EDGE=2.45;
const on=(t,u,z)=>[HEAD[0]+ALONG[0]*t+ACROSS[0]*u,z,HEAD[1]+ALONG[1]*t+ACROSS[1]*u];
const flat=(x,y,z)=>[x,z,y];

function wreck(height){
  const m=new Model(),q=rng(6061);
  // The rim's side: three pines let into the bank, snapped where the props had held them.
  for(const [i,[u,r,out,drop]] of [[-.77,.215,3.35,.16],[.05,.245,3.62,.34],[.78,.205,2.98,.07]].entries())
    log(m,on(-.7,u,15-.10-r),on(out,u*1.02,15-.10-r-drop),r,i+3,{torn:[false,true]});
  let t=.02;
  for(let k=0;t<EDGE+.35;k++){
    const w=q.in(.20,.31),short=k===6||k===9;
    if(k!==4)board(m,on(t+w/2,-WIDE/2-q.in(.02,.15),15.045+q.in(-.012,.008)-(t>EDGE?.05:0)),on(t+w/2+q.in(-.05,.05),short?q.in(.1,.5):WIDE/2+q.in(.02,.15),15.04+q.in(-.02,.008)-(t>EDGE?.09:0)),[0,1,0],k+20,{half:w/2-.008,torn:short});
    t+=w;
  }
  // The pier's side: the same three pines, torn off short of the edge.
  for(const [i,[u,r,out]] of [[-.77,.205,4.70],[.05,.235,4.48],[.78,.20,4.86]].entries())log(m,on(out,u,14.6-.09-r-.05),on(8.7,u,14.6-.10-r),r,i+9,{torn:[true,false]});
  t=5.12;
  for(let k=0;t<8.8;k++){
    const w=q.in(.20,.31);
    if(![1,5,6,9].includes(k))board(m,on(t+w/2,-WIDE/2-q.in(0,.12),14.64+q.in(-.012,.006)),on(t+w/2+q.in(-.05,.05),WIDE/2+q.in(0,.12),14.64+q.in(-.012,.006)),[0,1,0],k+50,{half:w/2-.008});
    t+=w;
  }
  // Stumps of the hand rail, the last of them holding a rope that leads nowhere.
  for(const [i,[T,u,z,top,lean]] of [[2.28,-1.22,15,.78,.10],[2.30,1.24,15,.46,.02],[5.30,1.20,14.6,.92,-.12],[5.27,-1.22,14.6,.34,0]].entries()){
    const foot=on(T,u,z-.4),head=on(T+lean,u,z+top);
    sweep(m,'HR_heart',[foot,add(foot,[head[0]-foot[0],head[1]-foot[1],head[2]-foot[2]],.55),head],{ring:round(8),up:[ALONG[0],0,ALONG[1]],size:e=>lerp(.074,.060,e),uv:(w,l)=>[w*.5+i,l*.9],tint:()=>[.78,.75,.70],caps:{name:'HR_old',cell:[.875,.375,.112,.112]}});
  }
  rope(m,[on(2.36,-1.20,15.66),on(2.72,-1.24,15.30),on(3.05,-1.30,14.2),on(3.14,-1.22,12.6),on(3.02,-1.12,11.2),on(3.10,-1.05,10.4)]);
  rope(m,[on(5.19,1.18,15.40),on(4.86,1.24,14.8),on(4.62,1.34,13.4),on(4.68,1.30,12.0),on(4.56,1.22,10.9)]);
  // What fell: jammed in the notch, leaning on the pier, and strewn over the gravel.
  const lies=(x0,y0,z0,x1,y1,z1,r,s,torn)=>log(m,flat(x0,y0,z0),flat(x1,y1,z1),r,s,{torn});
  lies(44.35,43.4,2.9,45.05,40.9,9.4,.21,14,[false,true]);lies(44.6,37.4,3.0,43.75,39.7,8.8,.20,15,[true,false]);
  lies(46.3,45.3,height(46.3,45.3)-.05,47.15,42.65,7.2,.20,16,[false,true]);lies(51.9,44.6,height(51.9,44.6)+.12,48.8,45.4,height(48.8,45.4)+.15,.17,17,[true,false]);
  for(const [i,[x,y,a,long,z,tip]] of [[44.5,41.9,1.2,2.2,7.4,.9],[44.4,41.2,.5,1.7,8.6,-.5],[44.4,38.7,1.0,2.0,6.2,.6],[46.2,43.9,.4,1.7,3.6,1.0]].entries()){
    const c=Math.cos(a)*long/2,s=Math.sin(a)*long/2;board(m,flat(x-c,y-s,z-tip*.6),flat(x+c,y+s,z+tip*.6),[.4,.9,.2],i+80,{half:.13,torn:i%2===0});}
  for(const [i,[x,y,a,long]] of [[46.0,45.9,.5,1.9],[48.3,44.75,2.1,1.5],[50.6,45.3,1.2,2.1],[51.9,46.4,2.7,1.3],[47.0,44.95,2.9,2.0]].entries()){
    const c=Math.cos(a)*long/2,s=Math.sin(a)*long/2;board(m,flat(x-c,y-s,height(x-c,y-s)+.045),flat(x+c,y+s,height(x+c,y+s)+.05),[.04,1,.06],i+90,{half:q.in(.10,.14),torn:i%2===1});}
  return m;
}
// Boards still lashed to each other hang from the torn end like a ladder.
function ladder(){
  const m=new Model(),q=rng(6062),rows=10,step=.335,wide=.92;
  for(let i=0;i<rows;i++){
    const y=-.10-i*step,last=i===rows-1,a=q.in(-.05,.05),z=q.in(-.03,.03);
    if(i===6)continue;
    board(m,[z,y-(last?.62:a),-wide-q.in(.10,.22)],[z+q.in(-.03,.03),y+(last?.0:a),wide+q.in(.10,.22)],[1,.05,0],i+110,{half:.115,deep:.07,torn:i===4});
  }
  for(const s of [-1,1])rope(m,Array.from({length:9},(_,k)=>[.045*(k%2?1:-1),.12-k*(rows-(s>0?1:.4))*step/8,s*wide+.02*Math.sin(k*2.1)]),.016,.74);
  return m;
}
// Torn hemp on a stick, waved until an arm gave out and then wedged between stones.
function bandage(binder){
  const at=[],normal=[],uv=[],tint=[],sway=[],index=[],strip=(x,y,wide,long,phase,slack)=>{
    const from=at.length/3,n=12;
    for(let i=0;i<=n;i++)for(const s of [-1,1]){const l=long*i/n,k=s*wide*.5*Math.min(1,.25+i*.4)*(1-.18*Math.sin(i*1.7));at.push(x+k*.55,y-l+k*.62,-k*.55);normal.push(.62,.25,.74);uv.push(.2+s*wide*.6,.1+l*.8);const v=1.35-.18*l;tint.push(v,v*.985,v*.95);sway.push(l,phase,slack);}
    for(let i=0;i<n;i++)index.push(from+i*2,from+i*2+1,from+i*2+3,from+i*2,from+i*2+3,from+i*2+2);
  };
  // Knotted slantwise, it shows its face hanging as well as flying.
  strip(.05,2.62,.46,1.75,.1,1.35);strip(0,2.56,.18,1.30,.6,1.8);
  const g=new THREE.BufferGeometry();
  for(const [name,data,size] of [['position',at,3],['normal',normal,3],['uv',uv,2],['color',tint,3],['_sway',sway,3]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
  g.setIndex(index);
  const material=clothMaterial(binder),cloth=new THREE.Mesh(g,material);cloth.castShadow=cloth.receiveShadow=true;cloth.raycast=()=>{};cloth.frustumCulled=false;
  const m=new Model();sweep(m,'HR_heart',[[-.16,-.2,0],[-.04,1.3,.03],[.02,2.74,0]],{ring:round(6),size:t=>.027-.010*t,uv:(w,l)=>[w*.3,l],tint:()=>[.8,.74,.66]});
  const pole=raise(m,binder,'bandage pole');pole.group.add(cloth);
  return {group:pole.group,dispose(){pole.dispose();g.dispose();material.dispose();}};
}
// She stood here for a while, and then she did not.
function prints(){
  const at=[],index=[],step=(t,u,turn,k)=>{
    for(const [dx,a,b] of [[.055,.052,.036],[-.062,.034,.026]]){
      const from=at.length/3,c=Math.cos(turn),s=Math.sin(turn),p=on(t+dx*c,u+dx*s,15.106);at.push(...p);
      for(let i=0;i<10;i++){const w=i*Math.PI/5,x=Math.cos(w)*a*k,y=Math.sin(w)*b*k,o=on(t+(dx+x)*c-y*s,u+(dx+x)*s+y*c,15.106);at.push(...o);}
      for(let i=0;i<10;i++)index.push(from,from+1+(i+1)%10,from+1+i);
    }};
  step(1.62,.34,.06,1);step(1.64,.49,-.08,1);step(2.05,.36,.03,1);step(2.62,.44,0,1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setIndex(index);g.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({color:new THREE.Color(.030,.021,.014),roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});material.userData.rbDressed=true;
  const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=true;mesh.raycast=()=>{};
  return {mesh,dispose(){mesh.removeFromParent();g.dispose();material.dispose();}};
}

// A board cut into the sheet of rock above the quiet water, and a game nobody came
// back to. Its stones are what the stream had: quartz and dark schist.
const BOARD={at:[62.6,84.6],z:4.98,turn:.34,step:.062};
function game(){
  const {at:[x,y],z,turn,step}=BOARD,c=Math.cos(turn),s=Math.sin(turn),put=(u,v,h=0)=>[x+u*c-v*s,z+h,y+u*s+v*c],half=9*step,at=[],index=[],group=new THREE.Group();
  const cut=(a,b,d,e)=>{const from=at.length/3;for(const [u,v] of [[a,b],[d,b],[d,e],[a,e]])at.push(...put(u,v,.012));index.push(from,from+2,from+1,from,from+3,from+2);};
  for(let i=0;i<19;i++){const p=-half+i*step,w=i%18?.0055:.009;cut(-half,p-w,half,p+w);cut(p-w,-half,p+w,half);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setIndex(index);g.computeVertexNormals();
  const groove=new THREE.MeshStandardMaterial({color:new THREE.Color(.020,.019,.017),roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});groove.userData.rbDressed=true;
  const lines=new THREE.Mesh(g,groove);lines.receiveShadow=true;
  // Black took the corner, white the side; the next stone lies off the board.
  const rows=['3,3,b 2,5,w 5,2,b 9,2,w 3,9,w 2,3,b 4,5,b 4,6,w 5,5,b 5,6,w 6,5,b 6,6,w 7,4,w 7,5,b 15,3,w 13,2,b 16,5,b 15,5,w 14,4,b 15,15,b 13,15,w 15,12,w 16,13,b 14,13,b 14,12,w 13,13,w 12,16,b 3,15,w 5,15,b 2,13,b 3,13,w 4,13,b 9,9,b 10,8,w 8,10,w 9,15,b 10,12,w 21,10,b 21,11.2,w'].join(' ').split(' ').map(r=>r.split(',')),pebble=new THREE.SphereGeometry(1,9,6),stones=[];
  for(const [side,color] of [['b',[.030,.033,.037]],['w',[.56,.54,.49]]]){
    const mine=rows.filter(r=>r[2]===side),m=new THREE.MeshStandardMaterial({color:new THREE.Color(...color),roughness:.62});m.userData.rbDressed=true;
    const mesh=new THREE.InstancedMesh(pebble,m,mine.length),o=new THREE.Object3D(),q=rng(side==='b'?6063:6064);
    mine.forEach(([i,j],k)=>{o.position.set(...put(-half+i*step+q.in(-.004,.004),-half+j*step+q.in(-.004,.004),.018));o.rotation.set(0,q.in(0,3),0);o.scale.set(step*.45*q.in(.92,1.05),step*.21,step*.43*q.in(.9,1.05));o.updateMatrix();mesh.setMatrixAt(k,o.matrix);});
    mesh.castShadow=mesh.receiveShadow=true;stones.push(mesh);
  }
  group.add(lines,...stones);for(const mesh of group.children)mesh.raycast=()=>{};
  return {group,dispose(){group.removeFromParent();g.dispose();groove.dispose();pebble.dispose();for(const mesh of stones){mesh.material.dispose();mesh.dispose();}}};
}

const GIVEN='06-2',FROM=8,EATEN=12;
const SHOES={
  lines:[
    // By the path: a stake, and one pair on it.
    {a:[44.16,64.30,9.02],b:[44.36,64.30,9.02],sag:0,pairs:1},
    {a:[40.7,79.4,10.7],b:[48.0,79.7,9.9],sag:.26,pairs:15,small:[4]},{a:[40.6,80.4,10.9],b:[47.6,80.5,10.5],sag:.30,pairs:16,small:[11]},{a:[40.5,81.3,10.6],b:[47.3,81.4,10.0],sag:.22,pairs:17,small:[9,10]},
    {a:[40.5,82.2,11.0],b:[47.3,82.2,10.5],sag:.34,pairs:16},{a:[40.4,83.1,10.7],b:[48.0,82.9,9.9],sag:.26,pairs:18,small:[2,13]},{a:[40.5,84.1,10.9],b:[48.7,83.5,9.8],sag:.34,pairs:17,small:[7]},
  ],
  floor:[[45.55,80.6,1.5],[45.6,81.05,1.7],[45.5,81.55,1.45,.62],[45.62,82.0,1.6],[45.5,82.5,1.8],[45.6,83.0,1.5],[45.55,83.6,1.62],[45.4,84.1,1.9,.62],[42.65,80.4,-1.5],[42.6,80.9,-1.4],[42.7,81.5,-1.7],[42.6,82.6,-1.6],[42.75,83.2,-1.5],[44.1,84.75,.05,.6]]
    .map(([x,y,turn,size=1],i)=>({at:[x,y],turn,size,age:(i*.37)%1})),
};
// What the hemp water has over, across the first road and off the rim; and the whole stream where the last sill lets go of it.
const RILLS=[{line:[[16.2,78.6,.62],[17.6,79.2,.62],[20.2,80.5,.55],[23.4,80.3,.58],[26.2,79.4,.60],[28.7,80.5,.66],[31.2,82.0,.55],[33.4,83.2,.48],[35.4,84.6,.42],[37.2,86.4,.40]],leaves:7},
  {line:[[53.8,10.0,.8],[53.8,8.4,.7],[53.9,6.6,.62],[54.1,4.6,.66],[54.2,2.6,.8]],leaves:0}];
export function createScene({packet,ground,kit}){
  const tie=ties(packet),binder=kit?.binder,feet=prints(),board=game();
  let down=null,rungs=null,flag=null,shoes=null,post=null;
  const west=tie.local('west-post-b',0,2.02,.12),east=tie.local('east-post-b',0,1.96,.12),PIER=[48.9,41.72,15.72],HANG=[49.05,43.25,3.35];
  const cords=createThreads([
    {a:[3,52,24],b:[33.4,42.2,18.0],sag:1.6,group:1,knots:[.4,.8]},{a:[33.4,42.2,18.0],b:west,sag:.34,group:1,knots:[.5]},
    {a:west,b:PIER,sag:.12,group:2,knots:[.22,.5,.78]},{a:PIER,b:[61.2,41.75,15.6],sag:.20,group:2,knots:[.3,.7],bells:[.5]},{a:[61.2,41.75,15.6],b:east,sag:.26,group:2,knots:[.4]},
    {a:east,b:[106,37,27],sag:1.7,group:4,knots:[.1,.5]},
    // The strand she let down.
    {a:PIER,b:[49.0,42.55,14.5],sag:-.05,group:5},{a:[49.0,42.55,14.5],b:HANG,sag:0,group:3,knots:[.18,.42,.66,.9,.99]},
  ]);
  const meal=createKeepsake('riceball',{at:[0,0,0]}),hand=new THREE.Vector3(),gust=new THREE.Vector3();
  meal.mesh.visible=false;
  let clock=0,freed=null,rills=[];
  return {
    // Only now is the ground what it will be.
    mount(world){
      world.add(cords.mesh,feet.mesh,meal.mesh,board.group);
      for(const r of rills)r.dispose();rills=RILLS.map(r=>createRill(r.line,ground,{leaves:r.leaves}));world.add(...rills.map(r=>r.group));
      if(down||!binder?.material('HR_pine')||!binder.material('HR_thatch'))return;
      const height=(x,y)=>ground.height(x,y),peg=new Model();
      shoes=createShoes(SHOES,ground,kit);post=raise(stake(peg,[44.26,64.30,height(44.26,64.30)],{height:.98,thick:.035,lean:[.03,.02]}),binder,'shoe stake');world.add(shoes.group,post.group);
      down=raise(wreck(height),binder,'fallen span');rungs=raise(ladder(),binder,'hanging boards');flag=bandage(binder);
      rungs.group.position.set(...on(3.42,.02,14.62));flag.group.position.set(51.35,height(51.35,46.6),46.6);
      world.add(down.group,rungs.group,flag.group);
    },
    update(battle,dt,camera,app,paused){
      if(!paused)clock+=dt;
      shoes?.update(clock,camera,1.9);
      const state=battle?.honroState,blow=.55+.45*Math.sin(clock*.31)*Math.sin(clock*.83+1);
      if(rungs){rungs.group.rotation.z=.05+.075*blow*Math.sin(clock*1.35)+.02*Math.sin(clock*3.1);rungs.group.rotation.x=.03*Math.sin(clock*.9);}
      if(flag)flag.group.visible=!state?.rescued;
      gust.set(.34+.30*blow*Math.sin(clock*.95),.05,.10+.12*Math.sin(clock*.7));
      cords.pull(1,{shiver:.003});cords.pull(2,{shiver:.010+.006*blow});cords.pull(3,{shiver:.004,drift:gust});cords.pull(4,{shiver:.004});cords.pull(5,{shiver:.003});
      cords.update(camera,app?.scene?.view?.renderer?.domElement?.height??720);
      for(const r of rills)r.update(clock);
      // One of three was kept for him.
      const scene=app?.scene?.cutscene,shown=scene?.card.id===GIVEN&&scene.index>=FROM&&scene.index<EATEN,root=shown&&app.scene.actors3d?.entries.get('p-knight')?.root;
      if(root&&freed!==root){freed=root;root.traverse(o=>{if(/hand_?l$/i.test(o.name))root.userData.rbPalm=o;});}
      const palm=root&&root.userData.rbPalm;meal.mesh.visible=!!palm;
      if(palm){palm.getWorldPosition(hand);meal.mesh.position.copy(hand);}
    },
    dispose(){for(const o of [...rills,down,rungs,flag,feet,meal,shoes,post,board])o?.dispose();cords.mesh.removeFromParent();cords.dispose();},
  };
}

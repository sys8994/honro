// 돌당골 at harvest. Half the rice still stands and nobody is there to cut it.
// The mill goes on by itself, one chimney smokes, and from every eave a red cord
// runs up to the tree behind the shrine. Three of the cords' ends are tied to
// people: they asked for it.
// Every man of straw has turned round to the chimney but one, no taller than a
// child, who looks over the bank on the west side of the high road.
import {THREE} from '../../../../characters/world-api.mjs';
import {createPlume} from '../../fire.mjs';
import {createPackBell} from '../../m1/pack-bell.mjs';
import {createTree,loadTree} from '../../m1/hero-tree.mjs';
import {createCompany} from '../company.mjs';
import {treadCrops} from '../crops.mjs';
import {handsAt,handsTo} from '../folk.mjs';
import {scratch,swing} from '../finds.mjs';
import {createGlow,flicker} from '../glow.mjs';
import {createKeepsake} from '../keepsakes.mjs';
import {createShoes} from '../shoes.mjs';
import {palms,poseSeized,wrists} from '../seized.mjs';
import {Model,raise} from '../spans.mjs';
import {createThreads,ties} from '../threads.mjs';

let wood=null;
export async function prepare(){wood=await loadTree();}

const {smoothstep:smooth,lerp,clamp}=THREE.MathUtils,NEIGHBOURS=['resident-1','resident-2','resident-3'];
// Red against the pines and the gold, and the reason for the name of the rock above it.
const TREE={at:[40.2,16.4],yaw:.55,scale:.82,tone:[1.15,.82,.70],share:.85,foot:18.41};
// Where the children are when they are looked for: a tree with one limb as if made
// for it, and the evening before one's feet. The game was left at its fourth throw.
const PLAY={tree:[5.5,42.2],scale:.56,yaw:-1.449,limb:[3.22,3.98],squares:[8.0,49.0]};
// The last talk, by its rows: her hand, the mat, his hands, the bowl, and what is to be carried on.
const HOME='07-5',ROWS={hand:3,lift:5,hide:7,bowl:9,gift:15,taken:17};
// Who has hold of which cord: the neighbour, and which arm of theirs.
const GNAWING={'site-7-patrol-0-1':['resident-1',1],'site-7-patrol-0-3':['resident-1',0],'site-7-patrol-3-1':['resident-2',0],'site-7-patrol-3-2':['resident-2',1]};

// 거적: a straw mat hung in the kitchen's opening, for want of a better door.
function mat(){
  const m=new Model(),name='HR_weave',W=.40,L=1.62,nu=6,nv=12,grid=[];
  for(const back of [0,1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const u=i/nu,v=j/nv,x=lerp(-W,W,u),y=-L*v,z=.018*Math.sin(u*9+v*3)*v+.05*v*v-(back?.012:0),k=(.78+.22*Math.sin(v*37)*Math.sin(u*11))*(1-.20*v);
    grid.push(m.vertex(name,[x,y,z],[0,0,back?-1:1],[x*1.6,lerp(.636,.740,Math.abs((v*4.6)%2-1))],[.80*k,.70*k,.50*k]));
  }
  const row=nu+1,one=row*(nv+1);
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*row+i;m.face(name,grid[a],grid[a+row],grid[a+row+1],grid[a+1]);m.face(name,grid[one+a],grid[one+a+1],grid[one+a+row+1],grid[one+a+row]);}
  return m;
}

export function createScene({packet,props,look,ground,kit}){
  const {eave,local}=ties(packet),binder=kit?.binder,sites=packet.campaign?.manifest?.actorSites??{},anchors=packet.campaign?.manifest?.anchors??{};
  const owned=[],own=r=>{owned.push(r);return r;},group=new THREE.Group();group.name='REBIRTH 돌당골';
  const put=(object,at,yaw=0,into=group)=>{object.position.set(at[0],at[2],at[1]);object.rotation.y=yaw;into.add(object);return object;};
  const turnOf=id=>packet.placements.find(p=>p.id===id)?.rotation??0;
  const smoke=createPlume(own,look,{width:2.3,height:9,strength:.62,speed:.30,lean:.95}),lamp=createGlow({size:[1.9,1.9],core:.04,power:.42,intensity:9});
  put(smoke.mesh,local('neighbour-house',1.34,1.16,-1.63));
  const bell=createPackBell(),inside=local('neighbour-house',-1.24,.95,.95);
  if(wood&&kit)props.hidden.add('dangsan');
  const lantern=props.tiers('eave_lantern')?.[0],papers=[];if(lantern)props.hidden.add('home-lantern');
  let tree=null,cords=null,wheel=null,beam=null,door=null,built=false,ends=[],people=null,shelter=null;
  let clock=0,seen=0,strain=0,stroke=0,struck=0,open=0,row=-1,rowAt=0,renderer=null,gnawed=null,bites=[],palm=null,lit=0;
  const bowl=createKeepsake('bowl',{at:[0,0,0]}),gift=createKeepsake('skewer',{at:[0,0,0]}),steam=createPlume(own,look,{width:.16,height:.42,strength:.42,speed:.55,lean:.35});
  for(const o of [bowl,gift]){owned.push(o);o.mesh.visible=false;group.add(o.mesh);}
  steam.mesh.visible=false;group.add(steam.mesh);
  const hers=new THREE.Vector3(),his=new THREE.Vector3(),hand=new THREE.Vector3(),mouth=new THREE.Vector3(),other=new THREE.Vector3();

  // What the three are tied to: their own eaves, or whatever stands behind them.
  const held={
    'resident-1':[eave('deoksu-house',.84),eave('deoksu-house',-.80)],
    'resident-2':[eave('wol-house',.90),local('middle-well',.55,1.72,0)],
    'resident-3':[eave('chil-house',.70),null],
  };
  const trunk=(angle,h)=>[TREE.at[0]+Math.cos(angle)*.80,TREE.at[1]+Math.sin(angle)*.80,TREE.foot+h];
  held['resident-3'][1]=trunk(1.2,2.0);
  function tieUp(){
    const rows=[],run=(a,b,sag,group,knots=[],bells=[])=>rows.push({a,b,sag,group,knots,bells});
    for(const id of ['deoksu-house','wol-house','neighbour-house','chil-house','east-house','ridge-house'])run(eave(id,-.90),eave(id,.90),.26,0,[.18,.46,.72],id==='neighbour-house'?[.6]:[]);
    run(eave('deoksu-house',.95),local('deoksu-shop',-2.0,2.02,1.30),.20,0,[.5]);run(eave('wol-house',.95),eave('neighbour-house',-.95),.62,0,[.3,.7]);
    run(eave('neighbour-house',.95),local('middle-shed',1.9,2.0,1.25),.34,0,[.5]);run(eave('east-house',.95),local('east-shed',-1.9,2.0,1.25),.26,0,[.4]);
    // House to house over the fields and over the cleft, and all of it up to the tree.
    const tower=local('field-tower',0,2.62,0),post=[28.8,30.0,17.6];
    run(eave('deoksu-house',-.3,-1),tower,1.5,1,[.2,.6]);run(tower,post,1.1,1,[.4,.8]);run(post,eave('shrine',-.6),.4,1,[.5]);run(eave('shrine',.6,-1),trunk(2.6,2.3),.22,1,[.5],[.8]);
    run(eave('ridge-house',.9),post,.3,1,[.5]);
    run(eave('wol-house',-.2,-1),eave('east-house',-.6),.7,1,[.4]);run(eave('east-house',.1,-1),eave('chil-house',.95),2.7,1,[.12,.45,.8]);run(eave('chil-house',-.4,-1),trunk(.7,2.5),.4,1,[.4],[.75]);
    ends=NEIGHBOURS.flatMap((id,n)=>{
      const [x,y]=sites[id].site,to=sites[id].look??[x,y+1],d=Math.hypot(to[0]-x,to[1]-y),f=[(to[0]-x)/d,(to[1]-y)/d],z=ground.height(x,y);
      // Facing f on the map, the left hand is at (f.y,-f.x).
      return [1,-1].map((side,i)=>{const b=[x+f[0]*.30+f[1]*.2*side,y+f[1]*.30-f[0]*.2*side,z+1.15],group=2+n*2+i;run(held[id][i],b,.05,group,[.90]);return {id,i,group,tie:held[id][i],wrist:new THREE.Vector3(b[0],b[2],b[1]),drift:new THREE.Vector3(),floor:z,let:0};});
    });
    return createThreads(rows);
  }
  // The dogs have the same cords in their teeth.
  function bite(){
    const rows=[];
    for(const [id,[whose,i]] of Object.entries(GNAWING)){
      const site=sites[id],end=ends.find(e=>e.id===whose&&e.i===i);if(!site||!end)continue;
      const [x,y]=site.site,to=site.look??[x,y+1],d=Math.hypot(to[0]-x,to[1]-y)||1,b=[x+(to[0]-x)/d*.6,y+(to[1]-y)/d*.6,ground.height(x,y)+.3],w=[end.wrist.x,end.wrist.z,end.wrist.y];
      let t=.4,best=1e9;for(let k=.4;k<=.93;k+=.05){const l=Math.hypot(...b.map((q,j)=>lerp(end.tie[j],w[j],k)-q));if(l<best){best=l;t=k;}}
      const group=bites.length,a=end.tie.map((q,j)=>lerp(q,w[j],t));
      rows.push({a,b,sag:.05,group,knots:[.12]});bites.push({id,group,b:new THREE.Vector3(b[0],b[2],b[1]),fall:new THREE.Vector3(a[0]+.15,ground.height(a[0],a[1])+.03,a[1]+.2),last:new THREE.Vector3(b[0],b[2],b[1]),let:0,drift:new THREE.Vector3()});
    }
    return createThreads(rows,{radius:.0052});
  }
  // The bodies of the last scene: who waited behind that mat, and who comes out after them.
  const yard=(x,z,y=0)=>local('neighbour-house',x,y,z),face=turnOf('neighbour-house'),BEHIND=[-1.22,1.02],SILL=[-1.27,1.30],PORCH=[-.30,2.05],BESIDE=[.72,2.78];
  const spot=p=>yard(...p),HUSBAND=[1.25,3.45],three=([x,y,z])=>[x,z,y],grip=[.088,.225,.27],walk=(a,b,t)=>yard(lerp(a[0],b[0],t),lerp(a[1],b[1],t));
  // The child finds her hand; the bowl goes from two hands into two hands.
  const closing=()=>createCompany([
    {id:'boy',kind:'folk-boy',at:spot(BEHIND),turn:face,scale:.66,shown:false,pose(entry){
      if(row>=ROWS.gift&&row<=ROWS.taken){const w=row===ROWS.gift?smooth(clock-rowAt,.5,1.3):1;handsTo(entry,null,[-.05,.34,.33],w);hand.copy(palms(entry)[1]??hand);}
      else if(row>=ROWS.lift&&row<ROWS.hide){handsAt(entry,mouth.set(...three(yard(-1.22,1.78,.98))),other.set(...three(yard(-1.33,1.80,.96))),row===ROWS.lift?smooth(clock-rowAt,1.1,2.1):1);}
    }},
    {id:'wife',kind:'folk-wife',at:spot(PORCH),turn:face,scale:.97,shown:false,pose(entry){
      const given=row>ROWS.bowl?1:row===ROWS.bowl?smooth(clock-rowAt,1.9,2.7):0;
      handsTo(entry,grip,[-grip[0],grip[1],grip[2]],1-given);const w=palms(entry);hers.copy(w[0]).lerp(w[1],.5);
    }},
  ]);
  // The people of the north gate, round their own fire at the shelter.
  const fire=[-8.2,69.6],round=(a,r)=>[fire[0]+Math.sin(a)*r,fire[1]+Math.cos(a)*r];
  const around=()=>createCompany([['mother','folk-mother',.35,1.5,'safe'],['child','folk-child',.95,1.42,'safe',.68],['grandmother','folk-grandmother',-.55,1.55,'safe'],['grandfather','folk-grandfather',-1.45,1.6,'safe'],['hurt','folk-carried',2.2,1.7,'safe'],['aunt','folk-aunt',3.0,1.9,undefined]]
    .map(([id,kind,a,r,state,scale=1])=>{const [x,y]=round(a,r);return {id,kind,at:[x,y,ground.height(x,y)],turn:Math.atan2(fire[0]-x,fire[1]-y),state,scale};}));

  // 사방치기: seven squares and a sky, a stone in the fourth.
  let play=[],oak=null,rope=null;
  function playground(){
    const [x,y]=PLAY.tree,h=(a,b)=>ground.height(a,b),game=new Model(),[sx,sy]=PLAY.squares,a=2.72,q=(u,v)=>[sx+Math.cos(a)*u-Math.sin(a)*v,sy+Math.sin(a)*u*-1-Math.cos(a)*v];
    oak=createTree(wood,{binder,look,ground,at:PLAY.tree,yaw:PLAY.yaw,scale:PLAY.scale,tone:[1.02,.74,.60],share:.62,plain:true});
    const [reach,up]=PLAY.limb,top=[x,y+reach,h(x,y)+up];
    rope=swing(kit,raise,{top,spread:.54,down:top[2]-h(x,y+reach)-.50,limb:.27,rise:.16});
    const w=.44,l=.52,rows=[1,1,2,1,2],lines=[];let v=0;
    for(const n of rows){lines.push([q(-w*n/2,v),q(w*n/2,v),q(w*n/2,v+l),q(-w*n/2,v+l),q(-w*n/2,v)]);if(n>1)lines.push([q(0,v),q(0,v+l)]);v+=l+.012;}
    lines.push(Array.from({length:13},(_,i)=>{const t=i/12*Math.PI;return q(-w*Math.cos(t),v+.46*Math.sin(t));}));
    scratch(game,lines,ground);
    const drawn=raise(game,binder,'game on the ground'),shoes=createShoes({floor:[{at:[x+.95,y+1.35],turn:2.4,size:.62,age:.7}]},ground,kit);
    drawn.group.traverse(o=>{o.castShadow=false;});
    const boy=kit.body('scarecrow_v2')??kit.body('scarecrow_v1');if(boy){boy.scale.setScalar(.56);put(boy,[13.35,52.75,h(13.35,52.75)-.04],Math.atan2(-6,-5));}
    play=[oak,rope,drawn,shoes];group.add(drawn.group,shoes.group,...rope.group);
  }
  function build(){
    built=true;
    cords=tieUp();gnawed=bite();group.add(cords.mesh,gnawed.mesh,lamp.mesh);
    if(!kit)return;
    if(wood){tree=createTree(wood,{binder,look,ground,at:TREE.at,yaw:TREE.yaw,scale:TREE.scale,tone:TREE.tone,share:TREE.share});playground();}
    const mill=turnOf('mill');
    wheel=kit.body('mill_wheel');beam=kit.body('mill_beam');
    if(wheel)put(wheel,local('mill',2.3,.735,0),mill);if(beam)put(beam,local('mill',.14,.60,.18),mill);
    for(const [id,x,z] of [['deoksu-house',.95,1.62],['wol-house',1.0,1.60],['neighbour-house',.62,1.66],['chil-house',-.95,1.58]]){const row=kit.body('gotgam');if(row)put(row,local(id,x,2.0,z),turnOf(id));}
    // Where each of them hung until tonight.
    for(const site of Object.values(sites))if(/^straw-/.test(site.body??'')){
      const post=kit.body('straw_post'),[x,y]=site.site,to=site.look??[x,y+1];
      if(post)put(post,[x,y,ground.height(x,y)-.02],Math.atan2(to[0]-x,to[1]-y));
    }
    // One lantern, and it is dark until everybody is home.
    const hook=packet.placements.find(p=>p.id==='home-lantern');
    if(lantern&&hook)for(const {model,material} of lantern){
      const paper=material.name==='Warm hanji paper',skin=paper?own(material.clone()):material;
      if(paper){skin.emissive.setRGB(1,.47,.16);skin.emissiveMap??=skin.map;papers.push(skin);}
      const part=new THREE.Mesh(model.geometry,skin);part.receiveShadow=true;put(part,[hook.x,hook.y,hook.z],hook.rotation);
    }
    if(binder.material('HR_weave')){door=raise(mat(),binder,'straw mat');put(door.group,local('neighbour-house',-1.24,1.80,1.50),face);}
    for(const left of [createKeepsake('persimmons',{at:local('shrine',-.35,.30,1.02),turn:.4}),createKeepsake('top',{at:local('deoksu-stump',-.13,.552,.13),turn:.9})]){owned.push(left);group.add(left.mesh);}
  }
  // Straw does not fold like cloth: pushed from one side it bends as a whole and stays bent.
  let hung=null,bent=-1;
  function aside(k){
    if(k===bent||!door)return;
    bent=k;
    const part=door.group.children[0],p=part.geometry.attributes.position;hung??=p.array.slice();
    for(let i=0;i<p.count;i++){
      const x=hung[i*3],y=hung[i*3+1],z=hung[i*3+2],s=-y/1.62,u=(.40-x)/.80,w=k*smooth(s,.02,.62);
      p.setXYZ(i,lerp(x,.20*(1-u)-.47,.88*w),y*(1-.05*w)+.10*w*s,z+w*(.10+.075*Math.sin(u*7.2+.6)+.10*s*(1-s)*4*(1-u)));
    }
    p.needsUpdate=true;part.geometry.computeVertexNormals();
  }
  // Those who are units: her hand held out to the mat; his behind his back, and then round the bowl.
  function atHome(entry,id,since){
    if(id==='resident-2'){
      const w=row>ROWS.hand&&row<ROWS.hide?1:row===ROWS.hand?smooth(since,2.0,2.9):0;if(!w)return;
      entry.rig.getObjectByName('core').rotateX(.17*w);handsAt(entry,null,mouth.set(...three(yard(-1.30,1.86,1.0))),w);
    }else if(id==='resident-1'&&row>=ROWS.hide){
      const t=row>ROWS.bowl?1:row===ROWS.bowl?smooth(since,.2,1.2):0,shy=row===ROWS.hide?smooth(since,.2,.9):1,round=.20*Math.sin(t*Math.PI);
      if(row>=ROWS.gift)return;
      const at=side=>[side*(lerp(.045,grip[0],t)+round),lerp(.07,grip[1],t),lerp(-.185,grip[2],t)];
      // And when it comes he looks at nothing but the bowl.
      entry.rig.getObjectByName('head').rotateX(.34*smooth(since,.1,.8)*(row===ROWS.bowl?1:0)+(row>ROWS.bowl?.10:0));
      handsTo(entry,at(1),at(-1),shy);const w=palms(entry);his.copy(w[0]).lerp(w[1],.5);
    }
  }
  return {
    // Only now is the ground what it will be.
    mount(world,by){
      renderer=by;if(!built)build();
      world.add(group);if(tree)world.add(tree.group,tree.carpet);if(oak)world.add(oak.group,oak.carpet);
      group.updateMatrixWorld(true);tree?.shadowsReady();oak?.shadowsReady();
    },
    campers:()=>[...new Set(['folk-mother','folk-child','folk-grandmother','folk-grandfather','folk-carried','folk-aunt'])],
    gather(actors,resting){
      if(resting){shelter=around();return shelter.gather(actors);}
      people=closing();return people.gather(actors);
    },
    update(battle,dt,camera,app,paused){
      if(!paused)clock+=dt;
      const scene=app?.scene,actors=scene?.actors3d,state=battle?.honroState,card=scene?.cutscene,home=card?.card.id===HOME?card.index:-1;
      if(home!==row){row=home;rowAt=clock;}
      lit=home>=0||battle?.phase==='won'?.62:0;
      for(const paper of papers)paper.emissiveIntensity=lit?6.2*lit*flicker(clock,3):0;
      const since=clock-rowAt;
      treadCrops(app?.engine,camera);
      // The pestle of the mill falls into an empty mortar.
      if(stroke>.80&&struck<=.80){const [x,y,z]=local('mill',-1.2,.4,.9);if(Math.hypot(camera.position.x-x,camera.position.z-y)<48)bell.ring(app,'pestle',{x,y:z,z:y},camera.position,camera,.8);}
      struck=stroke;
      // Each time one of them is let go, whoever holds the other end feels it.
      const freed=state?.rescuedCount??0;
      if(freed>seen){seen=freed;strain=1;bell.ring(app,'tug',{x:33,y:27,z:-6},camera.position,camera,1.25);}
      strain=Math.max(0,strain-dt/2.6);
      cords?.pull(0,{shiver:.003});cords?.pull(1,{shiver:.004+.034*strain*strain,slack:-.10*strain});
      // Those who are tied.
      for(const [n,id] of NEIGHBOURS.entries()){
        const entry=actors?.entries.get(id),done=!!battle?.honroMarkers?.find(m=>m.action==='rescue'&&m.target===id)?.collected,over=battle?.phase==='won'||home>=0;
        const pair=ends.filter(e=>e.id===id);
        if(entry){
          let near=null,best=1e9;
          for(const hero of ['p-archer','p-mage','p-knight']){const p=actors.entries.get(hero)?.root.position,d=p?p.distanceTo(entry.root.position):1e9;if(d<best){best=d;near=p;}}
          entry.seat=done&&!over?'safe':undefined;
          let palms=done?(entry.freedAt??=clock,over?0:smooth(clock-entry.freedAt,1.2,2.4)*(1-smooth(clock-entry.freedAt,9,13))):0;
          if(id==='resident-2'&&home===ROWS.hand)palms=smooth(since,.2,.9)*(1-smooth(since,1.6,2.2));
          poseSeized(entry,{hold:done||over?0:1,toward:best<12?near:null,seconds:clock,still:!!scene?.reducedMotion?.matches,look:palms});
          if(home>=0)atHome(entry,id,since);
          const now=wrists(entry);
          for(const e of pair){
            e.let=done?Math.min(1,e.let+dt/.9):0;
            // Let go, the cord falls back to where it is tied.
            const p=now[e.i];if(!p)continue;
            e.drift.copy(p).sub(e.wrist);
            if(e.let>0){const k=smooth(e.let,0,1);e.drift.x=lerp(e.drift.x,e.tie[0]+.12*(e.i?-1:1)-e.wrist.x,k);e.drift.z=lerp(e.drift.z,e.tie[1]+.10-e.wrist.z,k);e.drift.y=lerp(e.drift.y,Math.max(e.floor+.04,e.tie[2]-2.3)-e.wrist.y,k*k);}
            cords?.pull(e.group,{shiver:done?.002:.007+.012*Math.abs(Math.sin(clock*1.3+n*2+e.i)),slack:done?.10*smooth(e.let,0,1):0,drift:e.drift});
          }
        }
      }
      // Whatever has a cord in its teeth wrenches at it; once it looks up, the cord drops.
      for(const e of bites){
        const u=app?.engine?.unit?.(e.id),beast=actors?.entries.get(e.id)?.beast,busy=!!beast?.head&&!!u&&!u.awake&&!u.dead;
        e.let=busy?Math.max(0,e.let-dt*2):Math.min(1,e.let+dt/.7);
        if(busy)e.last.copy(beast.head.localToWorld(mouth.copy(beast.muzzle)));
        e.drift.copy(e.last).lerp(e.fall,smooth(e.let,0,1)).sub(e.b);
        gnawed.pull(e.group,{drift:e.drift,shiver:busy?.006:.0015,slack:.04+.10*e.let});
      }
      const pixels=renderer?.domElement.height??720;
      gnawed?.update(camera,pixels);cords?.update(camera,pixels);
      // The mat, the hand, and who is behind them.
      open=clamp(open+(home>=ROWS.lift?dt/1.3:home>=0?-dt:-1),0,1);
      const boy=people?.people.get('boy'),wife=people?.people.get('wife');
      if(boy){
        // In the last picture of the doorway the lens stands where he does.
        boy.shown=home>=0&&home<ROWS.taken;wife.shown=home>=ROWS.hide;
        // He comes as far as the sill and no farther; she brings the bowl across the yard.
        const out=home>ROWS.lift?1:home===ROWS.lift?smooth(since,.5,1.6):0,t=home>ROWS.hide?1:home===ROWS.hide?clamp((since-.4)/2.0,0,1):0;
        boy.at=walk(BEHIND,SILL,out);
        const a=spot(PORCH),b=spot(BESIDE),going=t>0&&t<1,man=spot(HUSBAND);
        people.set('wife',{at:walk(PORCH,BESIDE,t),clip:going?'Walk':'Idle',turn:t<1?Math.atan2(b[0]-a[0],b[1]-a[1]):Math.atan2(man[0]-b[0],man[1]-b[1])},clock);
      }
      people?.update(clock);
      // From her hands into his.
      const full=home>=ROWS.hide&&home<ROWS.gift,passed=home>ROWS.bowl?1:home===ROWS.bowl?smooth(since,1.0,1.9):0;
      bowl.mesh.visible=steam.mesh.visible=full;
      if(full){bowl.mesh.position.copy(hers).lerp(his,passed);bowl.mesh.position.y-=.018;steam.mesh.position.copy(bowl.mesh.position).y+=.06;steam.update(clock);}
      gift.mesh.visible=home>=ROWS.gift&&home<=ROWS.taken;
      if(home===ROWS.taken){const root=actors?.entries.get('p-archer')?.root;palm??=root?.getObjectByName('hand_l')??root?.getObjectByName('hand_L');if(palm)palm.getWorldPosition(hand);else gift.mesh.visible=false;}
      if(gift.mesh.visible){gift.mesh.position.copy(hand);gift.mesh.position.y+=.02;gift.mesh.rotation.set(0,face-1.15,.55,'YXZ');}
      if(door){door.group.rotation.set(.04+.012*Math.sin(clock*1.1),face,0);aside(smooth(open,0,1));}
      lamp.show(inside,(.55+.45*open)*flicker(clock));
    },
    view(time,camera,above){
      tree?.update(time,camera,above);oak?.update(time,camera,above);rope?.update(time);smoke.update(time);shelter?.update(time);
      // Water turns the wheel, the wheel lifts the beam, the beam falls. Nobody has put rice in the mortar.
      const turn=time*.62,phase=(turn/Math.PI)%1,rise=phase<.78?smooth(phase,.10,.78):Math.max(0,1-((phase-.78)/.09)**2);
      if(wheel)wheel.children.forEach(part=>{part.rotation.x=turn;});
      if(beam){beam.children.forEach(part=>{part.quaternion.setFromAxisAngle(PIN,.30*rise);});}
      stroke=phase;
    },
    // Dark until they are all under one roof.
    level:id=>id==='home-lantern'?lit:undefined,
    air:()=>lamp.air(),
    hush(){bell.still();},
    dispose(){
      bell.dispose();oak?.group.removeFromParent();oak?.carpet.removeFromParent();for(const o of [cords,gnawed,door,lamp,tree,...play])o?.dispose();group.removeFromParent();tree?.group.removeFromParent();tree?.carpet.removeFromParent();
      for(const o of owned)o.dispose();
    },
  };
}
const PIN=new THREE.Vector3(.24,0,.44).normalize();

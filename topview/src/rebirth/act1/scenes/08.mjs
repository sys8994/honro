// 돌아선 장승골. Every carved guardian of the valley has its back to the people it
// was made for and its face to one small hole, and twelve of them are on a rope.
// The battle owns where the door stands (cte/gate.mjs); this draws it, the seals
// that go with it, the rope from knot to last shoulder, and 소단's thin red line
// that leaves the valley the other way.
import {THREE} from '../../../../characters/world-api.mjs';
import {gateState} from '../../../cte/gate.mjs';
import {createDust} from '../../m1/dust.mjs';
import {createPackBell} from '../../m1/pack-bell.mjs';
import {createPassSound} from '../../m1/pass-sound.mjs';
import {createSealedDoor,SETTLED,trestle,windlass} from '../sealed-door.mjs';
import {createTether} from '../threads.mjs';
import {SHOULDER} from '../walking-post.mjs';

const {smoothstep:smooth,lerp,clamp,damp}=THREE.MathUtils,STRAW=[.34,.225,.105];
// The cards, by their rows: where the great nail gives, and when they begin to walk.
const OPENING='08-1',ROWS={voice:[6,9],bolt:7,brace:12,haul:13},CLOSING='08-2',LAST={down:0,leap:1,bell:2};
const PULLED=7.2,HEAVES=3;
// From the jamb up the west wall, along the back of the hill and out to where the upper yard lies.
const AWAY=[[57.0,-20.5],[53.4,-22.6],[47.6,-20.6],[40.4,-16.0],[34.6,-7.0],[30.2,4.0],[26.4,13.0],[20.4,21.0],[13.6,27.4],[6.0,30.0]];

// A cord drawn tight over whatever stands in its way: the upper hull of the ground between its ends.
function drawn(rows,sag){
  const last=rows.length-1,z=i=>rows[i][3],hull=[];
  for(let i=0;i<=last;i++){
    while(hull.length>1){const [a,b]=hull.slice(-2);if((z(b)-z(a))*(rows[i][0]-rows[a][0])>(z(i)-z(a))*(rows[b][0]-rows[a][0]))break;hull.pop();}
    hull.push(i);
  }
  const out=[];
  for(let h=1;h<hull.length;h++){const a=hull[h-1],b=hull[h],long=rows[b][0]-rows[a][0]||1;for(let i=a;i<b;i++){const t=(rows[i][0]-rows[a][0])/long;out.push(Math.max(z(i),lerp(z(a),z(b),t)-sag*long*4*t*(1-t)));}}
  out.push(z(last));return out;
}
// Points along a rope through its supports, each span hanging by its own weight: [east, south, height].
function spans(knots,sag,step=.45){
  const out=[];
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1],b=knots[i],long=Math.hypot(...a.map((v,k)=>b[k]-v)),n=Math.max(2,Math.min(14,Math.ceil(long/step)));
    for(let k=i>1?1:0;k<=n;k++){const t=k/n,p=a.map((v,j)=>lerp(v,b[j],t));p[2]-=4*t*(1-t)*sag*long;out.push(p);}
  }
  return out;
}

export function createScene({packet,kit,ground,look,props}){
  const manifest=packet.campaign?.manifest??{},gate=manifest.gate,spot=id=>manifest.anchors[id],group=new THREE.Group();group.name='REBIRTH 돌아선 장승골';
  const [cx,front]=spot(gate.door),cy=front-gate.inset,wheelAt=spot(gate.wheel),trestleAt=spot(gate.rope);let sill=0,bench=0; // the ground has its shape only once it is mounted
  // How far south the living rock comes at a height: the brow and its flanks, felt from in front.
  const from=new THREE.Vector3();let rock=[];
  const box=new THREE.Box3(),tri=new THREE.Triangle();
  function near(o){
    const p=o.geometry?.attributes.position,index=o.geometry?.index;if(!p)return;
    for(let i=0,n=index?.count??p.count;i<n;i+=3){
      [tri.a,tri.b,tri.c].forEach((v,k)=>v.fromBufferAttribute(p,index?index.getX(i+k):i+k).applyMatrix4(o.matrixWorld));
      if(box.intersectsTriangle(tri))rock.push([tri.a.x,tri.a.y,tri.a.z,tri.b.x,tri.b.y,tri.b.z,tri.c.x,tri.c.y,tri.c.z]);
    }
  }
  const face=(x,z)=>{
    let best=-1e9;
    for(const [ax,ay,az,bx,by,bz,ux,uy,uz] of rock){
      const d=(by-uy)*(ax-ux)+(ux-bx)*(ay-uy);if(Math.abs(d)<1e-9)continue;
      const u=((by-uy)*(x-ux)+(ux-bx)*(z-uy))/d,v=((uy-ay)*(x-ux)+(ax-ux)*(z-uy))/d;
      if(u>=0&&v>=0&&u+v<=1)best=Math.max(best,u*az+v*bz+(1-u-v)*uz);
    }
    return best;
  };
  const sound=createPassSound(),bell=createPackBell(),dust=createDust(look),red=createTether(112,{radius:.030,color:[.72,.016,.014]});
  const lift=createTether(40,{radius:.060,color:STRAW}),line=createTether(150,{radius:.060,color:STRAW}),traces=[];
  const wheel=windlass(kit.binder),stand=trestle(kit.binder),thread=[];
  let door=null,clock=0,row='',since=0,torn=-1,bent=0,draft=0,shown=0,last=null,wheelDown=-1,ropeDown=-1,leap=99,pixels=720,renderer=null,jolt=0,breath=0;
  props.hidden.add('gate-slab');
  const at=new THREE.Vector3(),mid=new THREE.Vector3();

  function build(world){
    world.updateMatrixWorld(true);rock=[];sill=ground.height(cx,front+.3);bench=ground.height(...wheelAt);
    box.min.set(cx-9,sill-1,cy-5);box.max.set(cx+9,bench+3,cy+6);
    world.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.material?.userData?.rbSolid)near(o);});
    door=createSealedDoor({binder:kit.binder,ground},{at:[cx,cy],sill,bench,face});group.add(door.group);rock=[];
    wheel.group.position.set(wheelAt[0],bench,wheelAt[1]);stand.group.position.set(trestleAt[0],ground.height(...trestleAt),trestleAt[1]);
    group.add(wheel.group,stand.group,lift.mesh,line.mesh,red.mesh);
    const harness=new THREE.CylinderGeometry(.030,.030,1,6);harness.translate(0,.5,0);harness.setAttribute('color',new THREE.BufferAttribute(new Float32Array(harness.attributes.position.count*3).map((_,i)=>[.62,.46,.26][i%3]),3));
    const twine=kit.binder.material('HR_fibre');
    for(const id of gate.crew){const mesh=new THREE.Mesh(harness,twine);mesh.castShadow=true;mesh.visible=false;mesh.raycast=()=>{};traces.push({id,mesh});group.add(mesh);}
    let run=0;
    for(let i=1;i<AWAY.length;i++){const a=AWAY[i-1],b=AWAY[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.75);for(let k=i>1?1:0;k<=n;k++){const x=lerp(a[0],b[0],k/n),y=lerp(a[1],b[1],k/n);if(thread.length)run+=Math.hypot(x-thread.at(-1)[1],y-thread.at(-1)[2]);thread.push([run,x,y,ground.height(x,y)+.10]);}}
    thread[0][3]=sill+3.5;
    const h=drawn(thread,.002);red.lay(thread.slice(0,112).map((r,i)=>[r[1],r[2],h[i]]));
  }

  // The rope from the knot on the slab to the last one who has hold of it.
  function draw(up,crew,pulling){
    const top=door.top(up),beam=door.beam,drum=[wheelAt[0],wheelAt[1],bench+1.24+.33],[tx,ty]=trestleAt,knot=[tx,ty,ground.height(tx,ty)+2.14];
    const flat=(x,y)=>[x,y,ground.height(x,y)+.06],way=(t,a,b)=>a.map((v,i)=>lerp(v,b[i],t));
    const gone=smooth(Math.max(wheelDown,ropeDown<0?-1:ropeDown),0,.7),w=smooth(wheelDown,0,.55);
    lift.lay(spans([[top[0],top[2],top[1]],[beam[0],beam[2],beam[1]],way(w,drum,[beam[0]+.3,beam[2]+.5,Math.max(sill+1,beam[1]-4.2)])],lerp(.004,.02,gone)));
    const rows=[];
    for(let i=0;i<crew.length;i+=2){
      const pair=crew.slice(i,i+2).filter(Boolean);
      if(!pair.length)continue;
      mid.set(0,0,0);for(const p of pair)mid.add(p.at);mid.divideScalar(pair.length);
      if(pair.length===1)mid.x=lerp(mid.x,60,.75);
      rows.push([mid.x,mid.z,mid.y+SHOULDER*.86]);
    }
    rows.sort((a,b)=>a[1]-b[1]);
    const tail=rows.length?[rows.at(-1)[0]+.2,rows.at(-1)[1]+1.5]:[tx,ty+18];
    const loose=rows.length?0:1;
    let points=[[beam[0]+.34,beam[2],beam[1]-.02],knot,...rows,flat(...tail),flat(tail[0]+.7,tail[1]+1.1)];
    // From the drum forward again over the beam; then the long slope of it down into the bowl.
    points.unshift([drum[0]+.3,drum[1],drum[2]]);
    const path=spans(points,lerp(.008+.035*(1-pulling),.05,loose));
    const limp=Math.max(gone,loose*.9);
    if(limp>0)for(const p of path){
      const g=ground.height(p[0],p[1])+.06,held=ropeDown<0&&wheelDown<0?smooth(Math.abs(p[1]-knot[1]),0,2.6):1;
      if(p[1]>cy+.6)p[2]=lerp(p[2],g,limp*held);else if(wheelDown>=0)p[2]=lerp(p[2],Math.max(bench+.1,p[2]-3.5),w);
    }
    line.lay(path);
  }

  return {
    mount(world,by){renderer=by;if(!door)build(world);world.add(group);world.add(dust.mesh);},
    update(battle,dt,camera,app,paused){
      if(!door||!battle)return;
      const step=paused?0:dt,cut=app?.scene?.cutscene,card=cut?.card.id,index=card?cut.index:-1,entries=app?.scene?.actors3d?.entries;
      clock+=step;sound.prepare(app);bell.prepare(app);
      const key=card+':'+index,fresh=battle!==last;
      if(key!==row){
        if(card===CLOSING&&index===LAST.leap&&row){leap=0;}
        if(card===CLOSING&&index===LAST.bell&&row){bell.ring(app,'tug',{x:8,y:ground.height(8,29)+2,z:29},camera.position,camera,1.5);jolt=.55;}
        row=key;since=0;
      }
      since+=step;leap+=step;
      if(jolt>0&&(jolt-=step)<=0)bell.ring(app,'tug',{x:8,y:ground.height(8,29)+2,z:29},camera.position,camera,1.3);
      const state=gateState(battle),open=state?.open??gate.ajar,alive=id=>battle.units?.find(u=>u.id===id&&!u.dead&&u.hp>0);
      // Before they begin nothing has moved yet; the card shows the first hand's breadth.
      const telling=card===OPENING&&index<=ROWS.haul,k=telling?index<ROWS.haul?0:clamp((since-1.1)/(PULLED-1.1),0,1):1;
      const beat=Math.min(HEAVES,k*HEAVES),whole=Math.floor(beat),heave=(whole+(beat<HEAVES?smooth(beat-whole,0,.62):0))/HEAVES;
      const goal=telling?open*heave:open,before=shown;
      shown=fresh||telling?goal:damp(shown,goal,state?.falling?60:18,step);if(Math.abs(shown-goal)<.0005)shown=goal;
      const up=shown*gate.lift,moved=step>0?Math.abs(shown-before)*gate.lift/step:0;
      const where=at.set(cx,sill+up+1.6,cy+.4);
      // The seals hold until the stone has gone a finger's breadth; then all of them go in one breath.
      if(telling&&index<ROWS.haul||fresh&&telling)torn=-1;
      else if(torn<0&&shown>.006){torn=telling?0:SETTLED;if(torn===0){sound.snap(app,camera,where);sound.boom(app,camera,where);for(let i=0;i<22;i++)dust.puff(cx+(i/21-.5)*6,sill+(i%5)*1.1,cy+.7,.7,.34,i*.173);}}
      if(torn>=0)torn=Math.min(SETTLED+4,torn+step);
      if(!telling&&fresh&&torn>=0)torn=SETTLED+4;
      if(telling&&index===ROWS.brace&&since>1.3&&since-step<=1.3){sound.knock(app,camera,mid.set(60,sill,-6),1,.8);for(const id of gate.crew){const e=entries?.get(id);if(e)for(let n=0;n<3;n++)dust.puff(e.root.position.x+(n-1)*.16,e.root.position.y+.05,e.root.position.z+.12,.34,.34,n*.31);}}
      const gives=card===OPENING&&index===ROWS.bolt;
      const aim=card===OPENING&&index<ROWS.bolt?0:1;if(gives&&bent<.02&&since>.5&&since<.7){sound.knock(app,camera,where,1,2);}
      bent=gives?smooth(since,.5,1.5)*.86+.05*Math.sin(since*31)*smooth(since,.4,.6)*(1-smooth(since,1.5,2.2)):aim;
      const voice=card===OPENING&&ROWS.voice.includes(index);
      draft=damp(draft,telling&&index===ROWS.haul?smooth(since,.9,1.3)*(1-.6*smooth(since,3,6)):voice?.55:gives?.8:shown>.02?.22+.3*shown:.02,4,step);
      // It lands.
      if(!fresh&&before>.02&&shown<=.001){
        sound.thud(app,camera,where,1.4);sound.boom(app,camera,where);
        for(let i=0;i<46;i++){const a=i/45*Math.PI,r=1.4+(i%4)*.55;dust.puff(cx+Math.cos(a)*(2.6+r*.5),sill+.05,cy+.5+Math.sin(a)*r*1.1,.62+.25*(i%3),.46,i*.137);}
      }
      sound.rumble(app,camera,where,paused?0:Math.min(1,moved*(state?.falling?.5:1.5)+(telling&&index===ROWS.haul&&k<1&&since>1?.25:0)));
      if(moved>.05&&!state?.falling&&step>0&&Math.random()<step*9)dust.puff(cx+(Math.random()-.5)*5.8,sill+.05,cy+.55,.30,.26,Math.random());
      // Cold comes out under it for as long as it is off the ground, and lies along the sill.
      if(shown>.02&&(breath-=step)<=0){breath=.16;const q=Math.random();dust.puff(cx+(q-.5)*4.6,sill+.02,cy+.5+Math.random()*1.5,.75+.5*q,.16+.10*Math.min(1,shown*3),q);}
      dust.update(step,fresh);
      // What has been broken comes apart once; what was broken before we came lies there.
      const fall=(t,id)=>alive(id)?-1:t<0?fresh?30:0:t+step;
      wheelDown=fall(fresh?-1:wheelDown,gate.wheel);ropeDown=fall(fresh?-1:ropeDown,gate.rope);
      wheel.wreck(wheelDown);stand.wreck(ropeDown);if(wheelDown<0)wheel.turns.rotation.x=-up/.33;
      if(ropeDown>=0&&ropeDown<step*1.5&&!fresh)sound.snap(app,camera,stand.group.position);if(wheelDown>=0&&wheelDown<step*1.5&&!fresh)sound.snap(app,camera,wheel.group.position);
      for(const id of [gate.wheel,gate.rope]){const e=entries?.get(id);if(e)e.root.visible=false;}
      // The file. In the first card they still stand where they were planted.
      const strain=telling&&index===ROWS.brace?smooth(since,1.1,2.0):telling&&index<ROWS.brace?0:1;
      const a=spot(gate.from),z=spot(gate.to),back=(Math.hypot(z[0]-a[0],z[1]-a[1])-(Math.ceil(gate.crew.length/2)-1)*1.75)*gate.ajar,work=!card&&!!state&&!state.falling&&shown>before+1e-5||telling&&index===ROWS.haul&&k>0&&k<1;
      const able=wheelDown<0&&ropeDown<0&&open>.001&&!state?.falling,crew=gate.crew.map(id=>{
        const e=entries?.get(id),unit=alive(id);if(!e)return null;
        if(telling)e.root.position.z-=back*(1-heave)+.42*(1-strain)*(1-heave);
        e.haul=!unit||!able&&!telling?0:work?.72+.28*Math.sin(Math.min(1,beat%1)*Math.PI):telling&&index<ROWS.haul?.85*strain:.30;
        return unit&&(able||telling)&&!(unit.stun>0)&&Math.abs(e.root.position.x-60)<2.4?{id,at:e.root.position}:null;
      });
      draw(up,crew,work?1:telling&&index<ROWS.haul?.9*strain:.6);
      for(const {id,mesh} of traces){
        const c=crew.find(v=>v?.id===id);mesh.visible=!!c;if(!c)continue;
        mesh.position.set(c.at.x,c.at.y+SHOULDER*.96,c.at.z);mid.set(60-(c.at.x-60)*.02,c.at.y+SHOULDER*.84,c.at.z-.42).sub(mesh.position);
        mesh.scale.y=mid.length();mesh.quaternion.setFromUnitVectors(from.set(0,1,0),mid.normalize());
      }
      const leaps=leap<4?Math.exp(-leap*.9):0;
      red.pull({slack:-.02-.55*leaps*Math.abs(Math.sin(leap*9)),shiver:.004+.12*leaps});
      lift.pull({shiver:work?.012:.002});line.pull({shiver:work?.016:.002});
      pixels=renderer?.domElement.height??720;for(const cord of [red,lift,line])cord.update(camera,pixels);
      door.pose({up,torn,bent,draft});
      last=battle;
    },
    // Where the hole breathes nothing else does: no wind, no cricket, all through the bowl.
    stir:()=>.18,
    hush(){bell.still();sound.rumble();},
    dispose(){bell.dispose();sound.dispose();dust.dispose();door?.dispose();wheel.dispose();stand.dispose();for(const c of [red,lift,line])c.dispose();traces[0]?.mesh.geometry.dispose();group.removeFromParent();},
  };
}

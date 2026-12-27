// The two larger discoveries (the turned jangseung and the pass cairn) are
// solids in land.mjs. These small objects use the same skins and ground.
import {THREE as T} from '../../characters/world-api.mjs';
import {placeWrist} from '../cutscene-poses.mjs';
import {carrySeoloWrist} from '../seolo-hands.mjs';
import {Model,round,sweep} from '../rebirth/m1/hero-mesh.mjs';
import {hat,oar,rope,saucer,shavings,sotdae,strawBoat} from '../rebirth/act1/finds.mjs';
import {log,raise} from '../rebirth/act1/spans.mjs';
import {createShoes} from '../rebirth/act1/shoes.mjs';
import {createKeepsake} from '../rebirth/act1/keepsakes.mjs';
import {handsAt,handsTo} from '../rebirth/act1/folk.mjs';
import {createHold} from '../rebirth/act1/hold.mjs';
import {palms,poseSeized,wrists} from '../rebirth/act1/seized.mjs';
import {createTether} from '../rebirth/act1/threads.mjs';
import {dist,sites} from './atlas.mjs';
import {height} from './land.mjs';
import {spot} from './events.mjs';
import {normalAt} from './land-surface.mjs';
import {secrets} from './tale.mjs';

function firewood(m,x,l,r){
  for(let k=0;k<3;k++)for(let i=0;i<4-k;i++){
    const a=x+(i-1.5+k*.5)*r*1.86,h=(.82+k*1.61)*r;
    log(m,[a,h,-l*.5-.025*Math.sin(i*4+k)],[a+.015,h,l*.5+.025*Math.cos(i+k)],r,9*k+5*i);
  }
  for(const side of [-1,1]){
    const z=l*side*.29;
    rope(m,[[x-r*3.9,z,r*.6],[x-r*1.1,z,r*5.1],[x+r,z,r*5.1],[x+r*3.9,z,r*.8],[x+r*2.8,z,0],[x-r*3,z,0],[x-r*3.9,z,r*.6]],{thick:.012});
  }
}

// A small, level surface for the drink and the carpenter's work, even on
// steep ground. The submerged lower end seats it in the bank.
function ledge(m,stone){
  sweep(m,stone?'HR_rock':'HR_log',[[0,-.4,0],[0,.27,0],[0,.35,0]],{
    ring:round(stone?9:16),size:t=>.3-.06*t,
    jitter:(_,i)=>1+(stone?.1:.04)*Math.sin(i*5),
    tint:t=>[.54+.22*t,.51+.21*t,.48+.19*t],
    caps:{name:stone?'HR_rock':'HR_heart',cell:[.5,.5,.23,.23]},
  });
}

// A single pair of socks and one skewer follow the hands that carry them.
// Derive the holder from the saved line, so resuming halfway through a
// conversation works even when this actor is the selected player.
function parcels(scene,kit,owned){
  const bank=spot(4,1.6,-1.1),pass=spot(9,-2.9,3.4);
  function stone(pos){
    const m=new Model();ledge(m,true);
    const art=raise(m,kit.binder,'너럭바위');
    owned.push(art);art.group.position.copy(pos);scene.add(art.group);
    return art.group;
  }
  const drying=stone(bank),supper=stone(pass);
  function parcel(name,scale=1){
    const item=createKeepsake(name,{at:[0,0,0],scale});
    owned.push(item);scene.add(item.mesh);item.mesh.visible=false;
    return item.mesh;
  }
  const socks=parcel('socks',1.08),gift=parcel('skewer',1.14),rice=parcel('riceball',1.18),left=parcel('persimmons');
  const hand=new T.Vector3(),from=new T.Vector3(),target=new T.Vector3(),pole=new T.Vector3();
  const orientation=new T.Quaternion();
  left.position.copy(pass);left.position.y+=.38;left.rotation.y=.45;
  let since=0,previous,holder,row,began=0;
  function update(s,time,cast,people){
    const d=s.dialogue,{part,i,line}=d??{};
    const finish=part==='finish',camp=part==='camp',end=part==='ending';
    if(previous!==d){previous=d;holder=null;}
    if(row!==line){row=line;began=time;}
    drying.visible=drying.position.distanceToSquared(s.p)<28*28;
    supper.visible=supper.position.distanceToSquared(s.p)<28*28;
    socks.visible=drying.visible&&(s.progress<=4||finish&&i===4&&line<4);
    if(socks.visible){
      socks.rotation.set(0,-.42,0);
      socks.position.copy(bank);socks.position.y+=.355;socks.position.x-=.055;
    }
    left.visible=supper.visible&&s.ended&&(!end||line>=13);
    gift.visible=rice.visible=false;
    if(!d||!cast||!people)return;
    function offer(mesh,kind){
      const person=people.find(u=>u.kind===kind),actor=person&&cast.entry(person.id);
      if(!actor?.root.visible)return;
      if(holder!==actor){holder=actor;since=time;}
      const lift=T.MathUtils.smoothstep(time-since,0,.45);
      if(kind==='folk-boy'){
        handsTo(actor,null,[-.05,.34,.33],lift);
        const grasp=palms(actor)[1];if(!grasp)return;
        hand.copy(grasp);
      }else{
        // The bow, bell and scabbard are all in the other hand. Lift the
        // free forearm from the sampled pose with its own wrist rotation.
        const [arm,elbow,wrist]=actor.parcelRig??=['upperarm_r','lowerarm_r','hand_r'].map(n=>actor.rig.getObjectByName(n));
        if(!arm||!elbow||!wrist)return;
        wrist.getWorldPosition(hand);wrist.getWorldQuaternion(orientation);
        from.subVectors(hand,elbow.getWorldPosition(from)).normalize();
        arm.getWorldPosition(target);
        target.y-=.19;
        target.x+=.40*Math.sin(person.yaw);target.z-=.40*Math.cos(person.yaw);
        pole.set(-.6,-.8,-.21).applyQuaternion(actor.root.quaternion);
        placeWrist(arm,elbow,wrist,hand.lerp(target,lift),pole);
        carrySeoloWrist(wrist,from,orientation);
        wrist.getWorldPosition(hand);
        hand.addScaledVector(from.subVectors(hand,elbow.getWorldPosition(from)).normalize(),.075);
      }
      mesh.visible=true;mesh.position.copy(hand);
      mesh.position.y+=mesh===rice?.048:mesh===socks?.018:0;
      mesh.rotation.set(mesh===socks?.95:0,-person.yaw+Math.PI/2,mesh===gift?.58:0,'YXZ');
    }
    if(finish){
      if(i===4&&line>=4)offer(socks,'seolo');
      if(i===6&&line>=2&&line<5){
        const mother=cast.entry('localhome1'),son=cast.entry('localhost');
        if(mother?.root.visible&&son?.root.visible&&mother.kind==='folk-woli'&&son.kind==='folk-boy'){
          const a=son.root.position,b=mother.root.position,t=time-began;
          if(dist(a,b)<.95){
            pole.set(-.14,0,0).applyQuaternion(son.root.quaternion);
            hand.lerpVectors(a,b,.53).add(pole);hand.y+=.78;
            target.lerpVectors(a,b,.38).add(pole);target.y+=.78;
            const reach=T.MathUtils.smoothstep(t,.06,.54);
            handsAt(mother,hand,null,line===2?reach:1);
            handsAt(son,null,target,line===2?0:line===3?reach:1);
          }
        }
      }
      if(i===6&&line>=8)offer(gift,line<10?'folk-boy':'seolo');
      if(i===8&&line>=5&&line<=8)offer(gift,'seolo');
    }else if(camp){
      if(i===3||i===4)offer(rice,'seolo');
      if(i===5&&line<=2)offer(rice,line===0?'seolo':'hwigyeom');
      if(i===6)offer(gift,line<2?'seolo':'hwigyeom');
    }else if(end){
      if(line>=1&&line<=4)offer(socks,line<2?'seolo':'sodan');
      if(line===12)offer(gift,'seolo');
    }
  }
  return update;
}

// Follow the posed wrists, including while someone else is speaking. The
// final strand remains taut until Sodan herself lets go, even after wave 3.
function bindings(scene,owned){
  const post=spot(0,9,-17),ankle=new T.Vector3();
  const cords=Array.from({length:3},()=>{
    const cord=createTether(32,{radius:.012});
    owned.push(cord);cord.mesh.visible=false;scene.add(cord.mesh);
    return cord;
  });
  // Low boughs S2, S5, SE4, SW2 of the same tree used by land-art.
  const base=height(-125,-171);
  const branches=createHold([[-124.04,-163.35,base+4.5],[-121.76,-158.14,base+6.25],
    [-116.79,-163.70,base+7.51],[-130,-165.67,base+5.25]],height);
  owned.push(branches);scene.add(branches.group);
  branches.group.visible=false;
  const ring=(a,r)=>Array.from({length:12},(_,k)=>{
    const v=k*Math.PI*2/10;
    return [a.x+r*Math.cos(v),a.z+r*Math.sin(v),a.y+.018*k/11];
  });
  let release;
  return function update(s,time,cast,people,camera){
    if(!cast||!people||!camera)return;
    const pixels=globalThis.innerHeight??720,stage=s.progress;
    for(const cord of cords)cord.mesh.visible=false;
    function bind(index,path){
      const cord=cords[index];
      cord.mesh.visible=true;cord.lay(path);cord.update(camera,pixels);
    }
    if(stage===0&&s.quest.flags[1]){
      const wood=cast.entry('localwood');
      if(wood?.root.visible){
        const foot=wood.rig.getObjectByName('bootL');
        if(foot)foot.getWorldPosition(ankle);
        else ankle.copy(wood.root.position);
        ankle.y+=.065;
        const path=ring(ankle,.074);
        for(let j=1;j<=20;j++){
          const t=j/20,x=ankle.x+(post.x-ankle.x)*t,z=ankle.z+(post.z-ankle.z)*t;
          const y=ankle.y+(post.y+1.01-ankle.y)*t-.6*t*(1-t);
          path.push([x,z,Math.max(height(x,z)+.032,y)]);
        }
        bind(0,path);
      }
    }
    if(stage===6&&dist(s.p,sites[6])<47){
      for(let k=0;k<3;k++){
        const actor=cast.entry('localhome'+k);
        if(!actor?.root.visible)continue;
        const bound=!s.quest.flags[k];
        poseSeized(actor,{hold:bound?1:0,toward:s.p,seconds:time,look:bound?0:.7});
        if(!bound)continue;
        const [a,b]=wrists(actor);
        if(!a||!b)continue;
        const path=ring(a,.051);
        for(let j=1;j<=8;j++){
          const t=j/9;
          path.push([a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,a.y+(b.y-a.y)*t-.14*t*(1-t)]);
        }
        bind(k,path.concat(ring(b,.051)));
      }
    }
    if(stage<10)release=undefined;
    else release??=s.dialogue?.part==='finish'&&s.dialogue.i===9?time:time-2;
    branches.group.visible=stage>=8&&dist(s.p,sites[8])<36;
    if(!branches.group.visible)return;
    const sodan=people.find(u=>u.kind==='sodan');
    const held=sodan&&dist(sodan,sites[8])<=14?cast.entry(sodan.id):null;
    branches.update(held,{clock:time,camera,pixels,strain:stage===8?.6:.2,
      loose:k=>stage===10?k===3?(time-release)/.92:1:
        stage===9&&k<3?(s.quest.route-8-10*k)/1.7:0});
  };
}

export async function placeSecrets(scene,spots,kit){
  const roots=[],owned=[];
  const flat={height:()=>0},up=new T.Vector3(0,1,0);
  for(const [i,{x,y,z}] of spots.entries()){
    if(i===7||i===9)continue;
    const name=secrets[i].name,root=new T.LOD(),group=new T.Group(),m=new Model();
    root.name=name;root.position.set(x,y,z);
    root.addLevel(group,0);root.addLevel(new T.Group(),i===3?64:32);
    if(![3,4,6].includes(i))group.quaternion.setFromUnitVectors(up,normalAt(x,z,new T.Vector3()));
    const keep=(kind,at,scale=1,turn=0)=>{
      const item=createKeepsake(kind,{at,scale,turn});group.add(item.mesh);owned.push(item);
    };
    switch(i){
      case 0:
        firewood(m,-.15,.76,.064);firewood(m,.3,.48,.038);break;
      case 1:
        oar(m,[-1.26,-.42,.025],[1.32,.36,.026]);
        hat(m,[.03,0,.043],{size:.44,turn:-.3,dip:.11});break;
      case 2:
        strawBoat(m,[0,0,.04],{turn:.42,scale:1.3,doll:true,tone:1,seed:7});
        saucer(m,[.03,-.05,.118]);break;
      case 3:
        sotdae(m,[0,0,0],{height:3.3,birds:2,face:2.6,lean:[.1,-.05],seed:31});
        // One bird has just been replaced.
        for(const part of m.parts.values())for(let j=0;j<part.position.length;j+=3){
          if(part.position[j+1]<3.38||part.position[j]<0)continue;
          part.color[j]*=1.55;part.color[j+1]*=1.3;
        }
        break;
      case 4:
        ledge(m,true);
        keep('bowl',[0,0,.35],1.55);
        sweep(m,'HR_hemp',[[.105,.37,0],[.12,.452,0],[.101,.46,0],[.09,.44,0]],{
          up:[0,0,1],size:()=>[.004,.032],ring:round(8),tint:()=>[.65,.58,.43]});
        break;
      case 5:{
        const shoes=createShoes({floor:[{at:[-.17,-.06],turn:.18,size:1.25,age:1},{at:[.15,-.04],size:.86,turn:-.17,age:.92}]},flat,kit);
        group.add(shoes.group);owned.push(shoes);
        for(const a of [-.17,.15])rope(m,[[a,-.04,.044],[a+.05,-.14,.016],[a-.02,-.19,.011],[a-.1,-.18,.012]],{thick:.007});
        break;
      }
      case 6:
        ledge(m,false);
        keep('top',[0,0,.35],1.6,.3);
        shavings(m,[0,0],{height:()=>.35},{count:21,spread:.205});break;
      case 8:
        sweep(m,'HR_weave',[[0,0,-.59],[0,.035,-.4],[0,.05,.34],[0,.03,.6]],{
          up:[0,1,0],ring:[[-1,-1],[1,-1],[1,1],[-1,1]],size:()=>[.375,.021],
          tint:()=>[.7,.57,.44],caps:{cell:[.5,.5,.33,.025]}});
        for(const a of [-.15,.15])keep('bowl',[a,.1,.067],a>0?1.2:1.65);
        break;
    }
    const art=raise(m,kit.binder,name);group.add(art.group);owned.push(art);
    roots.push(root);scene.add(root);
  }
  const carry=parcels(scene,kit,owned),bind=bindings(scene,owned);
  return {
    update(s,time,cast,people,camera){carry(s,time,cast,people);bind(s,time,cast,people,camera);},
    dispose(){for(const root of roots)root.removeFromParent();for(const item of owned)item.dispose();}
  };
}

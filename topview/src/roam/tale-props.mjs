// The two larger discoveries (the turned jangseung and the pass cairn) are
// solids in land.mjs. These small objects use the same skins and ground.
import {THREE as T} from '../../characters/world-api.mjs';
import {Model,round,sweep} from '../rebirth/m1/hero-mesh.mjs';
import {hat,oar,rope,saucer,shavings,sotdae,strawBoat} from '../rebirth/act1/finds.mjs';
import {log,raise} from '../rebirth/act1/spans.mjs';
import {createShoes} from '../rebirth/act1/shoes.mjs';
import {createKeepsake} from '../rebirth/act1/keepsakes.mjs';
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
  return {dispose(){for(const root of roots)root.removeFromParent();for(const item of owned)item.dispose();}};
}

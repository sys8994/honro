import {THREE} from '../../../characters/world-api.mjs';
import {bluehour} from './palettes.mjs';
import {farTower} from './coast.mjs';
import {createBank} from './fogbank.mjs';

// 36장. Twelve doorsteps, twelve dishes with a wick left in them. The village is as dark as whoever walks
// through it leaves it. The big door hangs on straw, and goes down when it is pushed.
const LAMPS=Array.from({length:12},(_,i)=>'lamp-'+(i+1)),axis=new THREE.Vector3(1,0,0),turn=new THREE.Quaternion();
let lamps,door;
let far,bank;
export default {
  profile:'act4-06',sight:300,land:()=>import('./lands/06.mjs').then(m=>m.default),palette:[{...bluehour}],
  traits:{village:true,rock:{from:'granite',moss:.4},ring:true,woods:true,cover:true,leaves:true,sun:false,lamp:{power:1.5,reach:1.2},moving:['gate-door'],water:{shallow:[.026,.036,.034],deep:[.007,.013,.014],open:.10}},
  dress(ctx){far=farTower(ctx,{at:[-4.5,-.9],size:.86,height:6,long:50,wide:30,yaw:.4});bank=createBank(ctx,{top:17,ragged:.6,dense:.044,reach:24,tone:[1,1,1.02],lift:.25,level:4});
    const flame=new THREE.SphereGeometry(.055,8,6);flame.scale(1,1.9,1);const lit=ctx.own(new THREE.MeshBasicMaterial({color:new THREE.Color(9,4.6,1.5)}));
    lamps=LAMPS.map(id=>{const p=ctx.placement('dish-'+id);if(!p)return null;const fire=ctx.mesh(flame,lit,{role:'none'});fire.position.set(p.x,p.z+.20,p.y);fire.visible=false;return {id,fire,light:ctx.light({at:[p.x,p.y,p.z+.75],color:0xffa04e,intensity:0,reach:11,flicker:.5,halo:.9})};}).filter(Boolean);
    const root=ctx.moving('gate-door');door=root&&{root,rest:root.quaternion.clone()};
  },
  update(ctx){far?.update();bank?.update();
    for(const l of lamps??[]){const on=ctx.follow(l.id,ctx.flag(l.id),1.6);l.light.intensity=13*on;l.fire.visible=on>.02;l.fire.scale.setScalar(.4+.6*on);}
    if(door){const p=ctx.follow('door',ctx.flag('door-down'),1.1),a=1.49*p**2.6;turn.setFromAxisAngle(axis,-a);door.root.quaternion.copy(door.rest).multiply(turn);}
  },
  dispose(){far=bank=lamps=door=null;},
};

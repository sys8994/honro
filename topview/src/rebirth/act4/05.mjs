import {THREE} from '../../../characters/world-api.mjs';
import {thicket} from './palettes.mjs';
import {farTower} from './coast.mjs';
import {createBank} from './fogbank.mjs';

// 35장. Sixteen stools of cane stand among the clearings. One hard knock lays a stool down, away from it.
const canes=Array.from({length:16},(_,i)=>'cane-'+i),up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3(),turn=new THREE.Quaternion();
let rows;
let far,bank;
export default {
  profile:'act4-05',sight:300,land:()=>import('./lands/05.mjs').then(m=>m.default),palette:[{...thicket}],
  traits:{village:true,rock:{from:'granite',moss:.6},ring:true,woods:false,cover:true,leaves:true,sun:true,moving:canes,water:{shallow:[.016,.030,.026],deep:[.004,.013,.014],open:.3}},
  dress(ctx){far=farTower(ctx,{at:[72.7,-74],size:.60,height:12,long:84,wide:38,yaw:.4});bank=createBank(ctx,{top:17,ragged:.6,dense:.040,reach:26,tone:[1,1.02,1],lift:.30,level:4});rows=canes.map(id=>{const root=ctx.moving(id);return root&&{id,root,rest:root.quaternion.clone(),fell:null};}).filter(Boolean);},
  update(ctx){far?.update();bank?.update();
    const damage=ctx.battle?.sceneryDamage??[];
    for(const row of rows??[]){
      const hit=damage.find(d=>d.id===row.id);
      if(!hit){if(row.fell!==null){row.fell=null;row.root.quaternion.copy(row.rest);}continue;}
      if(row.fell===null)row.fell=ctx.time;
      // It bends, holds, and goes; the crown bounces once.
      const t=Math.max(0,ctx.time-row.fell),p=Math.min(1,(t/1.25)**2.4),a=1.47*p+(t>1.25?-.07*Math.exp(-(t-1.25)*3.4)*Math.abs(Math.sin((t-1.25)*7)):0);
      axis.set(Math.cos(hit.yaw),0,Math.sin(hit.yaw)).cross(up).negate().normalize();turn.setFromAxisAngle(axis,a);row.root.quaternion.copy(turn).multiply(row.rest);
    }
  },
  dispose(){far=bank=rows=null;},
};

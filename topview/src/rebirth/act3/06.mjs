import {THREE} from '../../../characters/world-api.mjs';
import {firstSnow} from './palettes.mjs';
import {createFalling,createFires} from './burning.mjs';

// 26장. Ash first, then snow; a forge nobody put out; and past the hill the town's lamps.
let snow,ash,fires,beam;
export default {
  profile:'act3-06',
  land:()=>import('./lands/06.mjs').then(m=>m.default),
  palette:[{...firstSnow}],
  traits:{rock:{from:'granite',moss:.15},ring:true,woods:false,frost:[.42,.52,.56,.64],cover:true,leaves:false,sun:false,lamp:{power:2.8,reach:2.1},water:{open:.4}},
  dress(ctx){
    snow=createFalling(ctx,{count:1100,color:0xdfe7f4,fall:.85,drift:[.45,.16]});
    ash=createFalling(ctx,{count:260,color:0x2a2624,fall:.5,drift:[-.5,.2],size:.042});
    fires=createFires(ctx,[{at:[81,74.6,3.6],size:.7},{at:[25.6,72,4],size:.55},{at:[93.4,75.4,3.7],size:.6,smoke:[5,11,.5]},{at:[36,72.6,4],size:.4,flame:false,smoke:[4,10,.45]},
      // The office, over the roofs to the north-east.
      {at:[118,-6,8],size:2.6,smoke:[12,26,.9],on:c=>c.follow('office',c.flag('smoke'),6)},{at:[127,-9,8],size:2.1,smoke:[10,22,.8],on:c=>c.follow('office2',c.flag('smoke'),9)}]);
    // The ridge beam over the porch: one end still hangs in the eaves.
    const p=ctx.anchor('beam');
    beam=ctx.mesh(new THREE.BoxGeometry(5.2,.34,.30),ctx.own(new THREE.MeshStandardMaterial({color:0x17130f,roughness:.95})),{role:'surface'});beam.userData.at=p;
  },
  update(ctx){if(beam){const p=beam.userData.at,f=ctx.follow('beam',ctx.flag('fell'),.5),k=f*f;beam.position.set(p.x+.2,p.z+3.1*(1-k)+.18,p.y+.1);beam.rotation.set(0,.14+.3*k,(1-k)*.30-.02*k);}
    snow?.update();ash?.update();fires?.update();},
  dispose(){snow=ash=fires=beam=null;},
};

import {THREE} from '../../../characters/world-api.mjs';
import {firstSnow,redSnow} from './palettes.mjs';
import {createFalling,createFires} from './burning.mjs';

// 26장. Ash first, then snow; a forge nobody put out; and past the hill the town's lamps, lit early.
let snow,ash,fires,beam;
export default {
  profile:'act3-06',
  land:()=>import('./lands/06.mjs').then(m=>m.default),
  palette:[{...firstSnow},{...redSnow}],
  // Night does not come down on this street; it comes up from behind the office roofs.
  blend:(b,app,ctx)=>ctx.follow('red',ctx.flag('smoke',b),22),
  traits:{rock:{from:'granite',moss:.15},ring:true,woods:false,frost:[.56,.52,.56,.64],cover:true,leaves:false,sun:false,lamp:{power:2.3,reach:2},water:{open:.4}},
  dress(ctx){
    snow=createFalling(ctx,{count:1100,color:0xdfe7f4,fall:.85,drift:[.45,.16]});
    ash=createFalling(ctx,{count:260,color:0x2a2624,fall:.5,drift:[-.5,.2],size:.042});
    fires=createFires(ctx,[{at:[79.6,76.4,4],size:.7},{at:[26,71.4,4.6],size:.55},{at:[95.4,76.8,3.8],size:.6,smoke:[5,11,.5]},{at:[39.6,69.4,4.8],size:.4,flame:false,smoke:[4,10,.45]},
      // What still burns under a roof: the kiln, and the last house over the brook.
      {at:[20.4,56,9.2],size:.5,flame:false,smoke:[4,12,.5]},{at:[119.4,89.6,7],size:.4,flame:false,smoke:[3,11,.5]},
      // The office, over the roofs to the north-east.
      {at:[103,-9,10.4],size:3,smoke:[12,26,.9],on:c=>c.follow('office',c.flag('smoke'),1.4)},{at:[112,-11,10.4],size:2.4,smoke:[10,22,.8],on:c=>c.follow('office2',c.flag('smoke'),2.2)}]);
    // The ridge beam over the porch: one end still hangs in the eaves.
    const p=ctx.anchor('beam');
    const log=new THREE.CylinderGeometry(.17,.14,5.2,9,26).rotateZ(Math.PI/2),q=log.attributes.position,tint=[];
    // Hewn, burnt through at one end, and still showing its grain where the fire missed.
    for(let i=0;i<q.count;i++){const x=q.getX(i),a=Math.atan2(q.getZ(i),q.getY(i)),end=Math.max(0,(x-1.5)/1.1),n=ctx.rng(Math.round(x*5),Math.round(a*3)),s=1+.16*(n-.5)-.55*end*(.5+n*.5);q.setXYZ(i,x+(x>2.5?(n-.6)*.5:0),q.getY(i)*s+.05*Math.sin(x*1.3),q.getZ(i)*s);const c=.016+.05*Math.max(0,.75-end-(x+2.6)*.12)*(.4+n);tint.push(c*1.1,c*.94,c*.8);}
    log.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));log.computeVertexNormals();
    beam=ctx.mesh(log,ctx.own(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96})),{role:'surface'});beam.userData.at=p;
  },
  update(ctx){if(beam){const p=beam.userData.at,f=ctx.follow('beam',ctx.flag('fell'),.5),k=f*f;beam.position.set(p.x+.2,p.z+3.1*(1-k)+.18,p.y+.1);beam.rotation.set(0,.14+.3*k,(1-k)*.30-.02*k);}
    snow?.update();ash?.update();fires?.update();},
  dispose(){snow=ash=fires=beam=null;},
};

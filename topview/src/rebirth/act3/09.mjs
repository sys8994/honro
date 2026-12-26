import {goldCrack} from './palettes.mjs';
import {createFalls} from './falls.mjs';
import {THREE} from '../../../characters/world-api.mjs';

// 29장. The gate lets the river down, the camp stands in its smoke, and the sun is
// a line on the hills. On the post up on the dam, for one line, the print of a hand.
let hand;
const saying=app=>app?.dialogue?.lines?.[app.dialogue.index]?.[2]?.rowId?.startsWith?.('29.beats.mark')&&app.dialogue.index===1;
function createHand(ctx,[x,y,z]){
  const group=new THREE.Group(),shape=new THREE.CircleGeometry(1,18),dots=[[-.085,.07,.017,.028],[-.040,.120,.016,.034],[.002,.135,.016,.036],[.042,.120,.015,.033],[.088,.020,.019,.028],[0,0,.052,.058]].map(([u,v,a,b],i)=>{
    const m=ctx.own(new THREE.MeshBasicMaterial({color:0xbfe4dc,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})),o=ctx.mesh(shape,m,{role:'none',parent:group});o.position.set(u,v,0);o.scale.set(a,b,1);o.raycast=()=>{};return {m,i};});
  group.position.set(x,z,y);group.name='hand';ctx.group.add(group);return {group,dots,at:-1};
}
export default {
  profile:'act3-09',land:()=>import('./lands/09.mjs').then(m=>m.default),palette:[{...goldCrack}],
  traits:{rock:{from:'granite',moss:.25},ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.7,reach:1.5},water:{open:.5}},
  dress(ctx){
    createFalls(ctx,[-8,-4,0,4,8].map(x=>({x:66+x,half:1.36,from:39.4,y:[45.6,50.4],z:[8.42,2.95]})));
    const p=ctx.placement?.('stake-mark')??{x:95.6,y:41.2,z:12.6};hand=createHand(ctx,[p.x,p.y+.24,(p.z??12.6)+1.12]);
  },
  update(ctx){
    if(!hand)return;const on=saying(ctx.app);if(!on){hand.at=-1;hand.group.visible=false;return;}
    if(hand.at<0)hand.at=ctx.time;hand.group.visible=true;const t=ctx.time-hand.at;
    // Finger by finger down, the palm last; then lifted the same way.
    for(const {m,i} of hand.dots)m.opacity=.85*THREE.MathUtils.smoothstep(t,.5+i*.22,1.0+i*.22)*(1-THREE.MathUtils.smoothstep(t,3+i*.24,3.9+i*.24));
  },
  dispose(){hand=null;},
};

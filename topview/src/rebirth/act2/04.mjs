import {cavern,polar} from './palettes.mjs';
import {THREE} from '../../../characters/world-api.mjs';
import {createSinter} from './sinter.mjs';
const c=(...v)=>v;
let sinter,pans,panGroup;

// 14장. 등잔 마을. Houses stacked up a hollow mountain; people keep the light.
export default {
  profile:'act2-04',
  palette:[{...cavern,
    sun:c(.52,.70,1),strength:1.35,direction:polar(-70,58),skySun:polar(-70,58),
    sky:c(.30,.38,.50),ground:c(.30,.19,.12),fill:1.0,environment:1.2,
    ember:c(.17,.080,.030),middle:c(.015,.020,.028),rim:c(.040,.044,.048),
    fogColor:c(.030,.033,.040),fogGlow:c(.10,.062,.038),fogShape:[.009,.07,0,.0036],
    halo:1.3,exposure:1.70,lightsTint:c(.015,.004,-.010)}],
  traits:{underground:true,laid:true,rock:'limestone',lamp:{power:2.3,reach:1.9}},
  dress(ctx){
    // The water is hard: it has whitened the wall between the two halves of the village, the basin above and the pans.
    sinter=createSinter(ctx,{soft:1,keep:()=>1.2,runs:[[[53.4,30.6,1.6],[53.4,35,2],[53.4,40,2.2]],[[57.8,30.6,1.4],[58,35,2.2],[57.6,40.4,2.2]],[[63.4,15.6,1.2],[65,17,1.6]],[[83.4,50,1.6],[87,53,3],[90.6,55,3]]]});
    // The pans themselves are a body of rock of their own.
    const own=new THREE.Group();ctx.group.add(own);
    pans=createSinter(Object.create(ctx,{group:{value:own},stone:{get:()=>({shared:ctx.stone?.body})}}),{soft:1,keep:()=>1.1,runs:[[[82.6,50.4,2.2],[86.6,52.4,4.6],[90.4,54,4.8]]]});
    panGroup=own;
    ctx.light({at:[51.8,43.4,8.2],color:0xffb46a,intensity:9,reach:11,flicker:0,halo:0});
    ctx.light({at:[49.4,92,-1.8],color:0xffa050,intensity:12,reach:11,flicker:.2,halo:0});
  },
  update(){
    if(sinter?.())sinter=null;
    // The roof over the pans is in the same mesh and is not wetted by them.
    if(pans?.()){pans=null;panGroup.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,n=o.geometry.index.array,v=new THREE.Vector3(),low=[];
      const under=i=>v.fromBufferAttribute(p,i).applyMatrix4(o.matrix).y<7.5;for(let i=0;i<n.length;i+=3)if(under(n[i])&&under(n[i+1])&&under(n[i+2]))low.push(n[i],n[i+1],n[i+2]);o.geometry.setIndex(low);});}
  },
  dispose(){sinter=pans=panGroup=null;},
};

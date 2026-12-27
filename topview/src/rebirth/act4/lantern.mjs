import {THREE} from '../../../characters/world-api.mjs';

// The fire inside 망해탑, storey by storey: the paper of each floor is lit on its own.
const parents=o=>{let n='';for(let p=o;p;p=p.parent)n+=p.name+' ';return n;};
/** update(v): 0 dark, 1 every floor lit. The sixth, where the lamp is, comes first, then down and up from it. */
export function towerLight(ctx,{at:[x,y],z,floors,scales,power=1.05}){
  let panes=[];
  for(const [i,s] of scales.entries())ctx.loadProp('places/'+(i?'storey':'storey-foot')+'.glb','far').then(root=>root?.traverse(o=>{
    if(!panes||!o.isMesh||!/paper/i.test(o.material.name)||!/lod0/.test(parents(o)))return;
    const m=ctx.own(o.material.clone()),g=o.clone();g.material=m;m.emissive.setRGB(1,.46,.15);m.emissiveIntensity=0;m.polygonOffset=true;m.polygonOffsetFactor=-2;
    g.castShadow=false;g.position.set(x,z+floors[i],y);g.scale.setScalar(s);g.visible=false;ctx.group.add(g);panes.push({g,m,i});
  })).catch(()=>{});
  const inner=[2,3,4].map(i=>ctx.light({at:[x,y+9*scales[i]+1.4,z+floors[i]+3.2],color:0xffa04c,intensity:0,reach:15,flicker:.2,halo:0}));
  return {update(v){const t=ctx.time;
    for(const {g,m,i} of panes??[]){const on=THREE.MathUtils.clamp(v*7-Math.abs(i-5)*1.2,0,1);g.visible=on>.01;m.emissiveIntensity=power*on*(.88+.12*Math.sin(t*2.1+i*1.9));}
    for(const [k,l] of inner.entries())if(l)l.intensity=8.6*power*THREE.MathUtils.clamp(v*7-(3-k)*1.2,0,1);},dispose(){panes=null;}};
}

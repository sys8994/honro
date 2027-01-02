// What the woods of the chapters have in common. Each plan says for itself which trees belong to its hill, where people or
// water or wind keep the ground open, and how the floor looks; none of it is asked by the eye of a lens or the line of a shot.
import {hash,fbm,smooth} from './land.mjs';

/** One of `table` ({asset: weight}), by u. Weights under zero count as none. */
export function pick(table,u){
  const rows=Object.entries(table).filter(([,w])=>w>0),all=rows.reduce((s,[,w])=>s+w,0);if(!all)return null;
  let left=u*all;for(const [asset,w] of rows)if((left-=w)<=0)return asset;return rows.at(-1)[0];
}
export const oaks=w=>({'act1-oak-a':w*.55,'act1-oak-b':w*.45}),pines=w=>({pine_a:w*.54,pine_b:w*.46}),firs=w=>({'act1-fir':w*.55,'act1-fir-b':w*.45}),
  birches=w=>({'act1-birch':w*.5,'act1-birch-b':w*.5}),hornbeams=w=>({'act1-hornbeam':w*.5,'act1-hornbeam-b':w*.5});

// Roots lie bare where a slope drains: down the hill from old pines, more of them beside a trodden way.
export const roots=(share=1)=>stems=>stems.flatMap((t,i)=>{
  const u=hash(i,t.x*10|0,311);if(!/^pine/.test(t.asset)||t.scale<.95||u>((t.slope>13?.72:.34)+(t.way<4?.25:0))*share||t.slope>40)return [];
  const [fx,fy]=t.fall,turn=Math.atan2(fx,fy)+(hash(i,7,313)-.5)*.5,v=u/((t.slope>13?.72:.34)*share);
  return [{asset:'act1-pine-foot-'+(v<.34?'a':v<.67?'b':'c'),id:'roots',x:t.x,y:t.y,scale:Math.min(1.1,t.scale*(.68+.24*hash(i,9,317))),rotation:turn,extra:{part:t.id}}];
});
/** Loose stone: more where the slope is steep, on brows, and round rock that shows. */
export const stones=({base=.08,steep=.34,brow=.22,bare=()=>0,none=()=>false}={})=>(x,y,here)=>none(x,y)?0:Math.min(.75,base+steep*smooth(here.slope,16,34)+brow*smooth(here.brow,.35,1.3)+.24*smooth(bare(x,y),.02,.3));

/** The floor under it. Every share is 0..1 of what the ground there could carry.
 *  fern: where it stays damp · sasa: beds of low bamboo on shoulders · brush: bare shrubs at the edge of the light ·
 *  grass: where no crown closes · fallen: what storms brought down · none: ground that carries nothing wild */
export const floor=({fern=.4,sasa=0,brush=.10,grass=.22,fallen=.012,seed=0,none=()=>false,open=()=>1}={})=>(x,y,here,u,v)=>{
  if(none(x,y,here))return null;const k=open(x,y,here),{slope,wet,shade,brow,damp}=here;
  const bed=fbm(x*.075+11+seed,y*.075-4,3,331+seed),fernery=smooth(6-wet,0,4.5)*.5+smooth(-brow,.05,.8)*.5+smooth(damp,.48,.64)*.25,cane=sasa*smooth(bed,.50,.58)*smooth(shade,.05,.5)*(1-smooth(-brow,.5,1.2)*.6);
  if(v>1-fallen&&shade>.2&&slope<30)return u<.8?'deadfall':'stump';
  if(cane>.25&&v<cane*.8)return u<.62?'act1-sasa-a':'act1-sasa-b';
  if(v<k*(.05+fern*fernery)&&shade>.10)return u<.80?'fern':u<.92?'shrub':'mountain-grass';
  if(shade<.24&&v<grass*k)return u<.72?'mountain-grass':'shrub';
  return v>1-fallen-brush*k?(u<.66?'shrub':'fern'):null;
};
export {smooth,fbm,hash};

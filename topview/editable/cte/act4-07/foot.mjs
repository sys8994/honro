// The foot of the head on the night of chapter 37: full tide. The sea stands in every hollow it has made, and in the two mouths under the cliff.
// Chapter 40 walks the same rock with the water gone (act4-10/shore.mjs): the caves are the same caves.
import {form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,noise,footprint}=form;
const FLAT=[[16.6,121.6],[20,118.8],[31,119.4],[36,123],[36.4,129],[31,131.4],[22,129.6],[17,126]];
/** Water the last tide left: centre, half length, half width, turn. */
const POOLS=[[22.6,126.6,3.3,1.5,-24],[29.2,128,2.7,1.2,-14],[28.4,122.8,3.4,1.5,8],[20,121.8,1.6,1.1,30],[33.4,125,1.5,1,60],[106.6,127.8,2.6,1.1,12],[62.6,130.8,2.2,1,-10],[54,137.2,2,1,0]];
const CAVES=[{at:[119,117],r:[6.4,5.2],floor:1.5}];
/** West of the slip the sea has taken a bite out of the cliff and left a pool in it, with two shelves at its back. */
const NOTCH=[66.2,122,4.4,1.9];
/** The landing: a bench of rock under the cliff for the house, and the slip the boats are drawn up. */
const BENCH=[[38,124.8],[53.6,125],[52,128.8],[48.6,131.3],[45,131.7],[41.8,131.7],[38.4,131.1],[37.7,128]],SLIP=[42.6,134.2,2.3];
export function foot(k){
  const flat=footprint([{polygon:FLAT}]);
  k.field((z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){
    const x=X(i),y=Y(j);if(y<108)continue;const clear=smooth(way[q],.1,2);
    // Beds of rock seen on edge, each broken off to seaward.
    const e=flat(x,y)+(noise(x*.3,y*.3,301)-.5)*2;
    if(e<2&&z[q]<4){const t=(y+x*.3+(noise(x*.12,y*.12,303)-.5)*4)/2.7,f=t-Math.floor(t),bed=.62+(fbm(x*.16,y*.16,2,305)-.5)*.5+(f<.72?f/.72:(1-f)/.28)*.42;z[q]=lerp(z[q],Math.min(z[q],bed),clear*(1-smooth(e,0,2)));}
    for(const [a,b,p,s,turn] of POOLS){const w=turn*.01745,u=((x-a)*Math.cos(w)+(y-b)*Math.sin(w))/p,v=((y-b)*Math.cos(w)-(x-a)*Math.sin(w))/s,d=Math.hypot(u,v)+(fbm(x*.5,y*.5,2,307)-.5)*.6;if(d<1.5)z[q]=lerp(z[q],Math.min(z[q],lerp(-1,z[q],smooth(d,.5,1.35))),clear);}
    for(const {at:[a,b],r:[p,s],floor} of CAVES){const c=Math.hypot((x-a)/p,(y-b)/s)+(fbm(x*.3,y*.3,2,239)-.5)*.36;if(c<1.25)z[q]=Math.min(z[q],lerp(z[q],lerp(floor+(fbm(x*.5,y*.5,2,241)-.5)*.3,z[q],smooth(c,.92,1.22)),y>b+2?clear:1));}
    if(x>57&&x<76&&y>114&&y<127&&z[q]>-1){const [a,b,p,s]=NOTCH,u=(x-a)/p,wob=(fbm(x*.32,y*.32,2,321)-.5),d=Math.hypot(u,(y-b)/s)+wob*.3,back=y+u*u*2.2+wob*1.6;
      const shelf=.38+.75*(1-smooth(back,120.1,120.5))+.7*(1-smooth(back,119,119.4)),in_=(1-smooth(Math.abs(u)+wob*.25,1.02,1.32))*smooth(back,118,118.8)*smooth(y,117.8,118.6);
      z[q]=lerp(z[q],Math.min(z[q],lerp(-1.9,shelf,smooth(d,.5,1.1))),in_*(y>b+1.4?clear:1));}
  }});
  const bench=footprint([{polygon:BENCH}],.6);
  k.touch((x,y,z)=>{if(x<36||x>57||y<123||y>146)return z;const e=bench(x,y)+(noise(x*.5,y*.5,331)-.5)*.3-.15,[a,b,w]=SLIP;
    if(e<1&&z<2.6)z=lerp(2.45,z,smooth(e,-.3,.5));
    const s=Math.abs(x-a-(y-137)*.12)-w-(fbm(x*.4,y*.4,2,333)-.5)*.7;if(y>b-.8&&s<1.1){const t=lerp(1.4,-1.5,smooth(y,b-.6,b+9.2)*.5+.5*Math.min(1,Math.max(0,(y-b)/8.4)));z=Math.min(z,lerp(t,z,smooth(s,-.1,1.1)));}
    return z;});
  k.paint((x,y,q,m)=>flat(x,y)<1.5&&q.z<2&&q.way>.2||CAVES.some(({at:[a,b],r:[p,s]})=>Math.hypot((x-a)/p,(y-b)/s)<1.1)&&q.z<3?'rock':m);
  // The edge of the bench, walled where the rock was not enough, and steps up it.
  k.lay(()=>[['land-field-bank-low',44.1,131.2,1],['land-field-steps-low',47.8,132.2,-4]].forEach(([asset,x,y,yaw],i)=>k.prop('bench-edge-'+i,asset,[x,y],{yaw,pad:false,airborne:true,floor:true,z:1.27})));
  k.shelter('cave-east',{line:[[112.4,115.4],[116.4,114.2],[121.4,114],[125.8,115.2]],out:4.6,back:.3,clear:5.4,rise:3,thick:3.2,rough:1.3,floor:()=>1.2});
  const lay=(id,rows)=>k.lay(()=>rows.forEach(([asset,x,y,o={}],i)=>k.prop(id+'-'+i,asset,[x,y],{yaw:(i*53)%360,pad:false,airborne:true,floor:true,z:+(k.ground(x,y)+.02).toFixed(2),...o})));
  k.trail('ring-way',[[122.6,122.2,2.3],[122,120,2],[121,118,1.6]],{half:1,shoulder:1,free:true}).shelf('ring-floor',[118.6,117.2,1.5],{r:2.6,lip:1.2,free:true});
  // A ring of stones out of the wind, where the women who dive came up to get warm.
  lay('ring',[['land-fire-ring',117.4,116.6,{yaw:180,scale:.8}],['firewood-stack',122.2,115.8,{yaw:-30,scale:.8}],['act2-drying-rack',113.4,117,{yaw:60}],['cargo_basket',121.4,118.4],['cargo_basket',122.6,118],['act2-sent-lamp',121,115.6]]);
  lay('slip-side',[['act2-pond-stone-a',39.9,135.4,{scale:1.1}],['act2-pond-stone-b',39.7,137.6,{scale:1.4}],['act2-pond-stone-b',46.2,136.4,{scale:1.2,yaw:80}],['act2-pond-stone-c',46.4,138.4,{scale:1.3}]]);
  lay('hollow-west',[['act2-sent-lamp',68.4,120.4],['act2-offerings',65.6,120.3,{yaw:8}],['act2-straw-shoe',64.6,120.2,{yaw:30}]]);
  lay('pulled-up',[['act4-fisher',43.2,139.4,{yaw:7,z:-.35}],['cut-log',42.2,134.9,{yaw:84}],['act4-anchor',48.6,136.4,{yaw:200,scale:.8}],['act4-knot-mark',33.4,133.8,{yaw:20}],['cargo_basket',26.6,130.8]]);
}

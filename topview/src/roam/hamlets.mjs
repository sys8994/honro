import {trails} from './districts.mjs';

// Each list uses the local axes of the road. The open centre is where the
// traveller works. Keep doors, throwing lanes and the two approaches clear.
const yards={
  grain:[['hut_v2',-5,-6,1.28,.5,2.8,4],['shed_v3',6,-5,1,-.9,2.4,3],['grain_cart',-4,1,1,.1,.8,1],['rick',4,-4,1,0,1,2],['jar_stand',-1,-6,1,.7,.8,1],['wash_line',4,5]],
  orchard:[['shed_v1',6,-5,1.1,-.9,2.5,3],['meal_deck',4,-2,1,.3,1,.7],['jige_load',-4,-2,1,.4,.4,1],['well',5,4,1,.3,.7,1]],
  steps:[['jangseung_v1',3,0,1.8,-.4,.3,2],['jangseung_v3',-3,0,1.6,.2,.26,2],['spirit_cairn',-5,3,1.5,0,.45,.8],['stone_lantern',5,-2,1,.6,.26,1.6]],
  farm:[['hut_v1',-6,5,1.1,2,2.6,3.8],['scarecrow_v2',3,-4,1.45,.25,.2,2],['rick',-5,-3,1.4,.21,1.3,2],['stook_v1',-2,4,1.2,0,.6,.9]],
  shrine:[['shrine',0,-6,1.65,0,1.3,2.2],['bell_rack',-5,-4,1.6,1,1.3,2],['stone_lantern',2,-2,1.25,0,.23,1.4],['stone_lantern',-2,-2,1.25,0,.23,1.4],['spirit_cairn',4,-5,1.7,.2,.55,1]],
  salt:[['shed_v2',-6,-4,1.3,.7,2.4,3],['hut_v3',4,-6,1.36,-.4,2.6,4],['net_rack',6,4,1,-.3,1.3,1.6],['grain_cart',-4,4,1,.2,.8,1]],
  boat:[['boat_v2',5,3,1.46,-.72,.95,.83],['boat_v1',-5,5,1,1.4,.9,.77],['net_rack',-4,-5,1.4,1.1,1.2,1.6],['net_rack',-3,-2,1,.9,1,1.3],['wood_rick_v2',4,-3,1.3,.6,.7,.8]],
  range:[['shed_v1',-5,-6,1.1,1.2,2.4,3],['jangseung_v1',0,-3,1,.6,.24,1.6],['jangseung_v3',0,3,1,.6,.24,1.6],['jige_load',-2,-4,1,1,.4,1]],
  kiln:[['shed_v1',-6,0,1.42,1.6,2.5,3],['jar_stand',-5,-5,1.75,-.3,.89,1.15],['jar_stand',-3,-6,1.4,.6,.89,1],['wood_rick_v2',-2,5,1.36,.3,.7,.8],['fire_ring',4,4,1.3],['well',5,-5,1.2,.8,.7,1]],
  quarry:[['cart_wreck',5,3,1.4,.4,1.25,1.6],['deadfall',-6,-3,1.8,.9,.65,.87],['cut_log',-4,2,1.4,.7,.36,.55],['jige_load',4,-4,1.3,-.4,.4,1]],
  fort:[['lookout',-6,-5,1.6,.4,1.8,5],['shed_v2',6,5,1.11,-1.7,2.4,3],['grain_cart',-4,4,1,.7,.88,1],['fire_ring',-3,1]],
  gate:[['ruin_gate',0,-4,1.6],['pass_cairn_v2',-5,-4,1.65,.4,.6,1.1],['stone_lantern',4,-3,1.5,.2,.23,1.45],['manjang_v3',5,3,1.3,1.5,.13,4.5],['manjang_v1',4,3,1.4,1.5,.1,4.4]],
};
export function settle(put,obstacles){
  for(const {x,z,art,index,end} of trails){
    const q=art==='range'?0:index%4,angle=q*Math.PI/2,c=Math.round(Math.cos(angle)),s=Math.round(Math.sin(angle));
    const place=(kind,a,b,size=1,yaw=0,r,h)=>put(kind,x+c*a+s*b,z-s*a+c*b,size,yaw+angle,r,h);
    for(const row of yards[art])place(...row);
    if(art==='gate')for(const a of [-3,3])obstacles.push({x:x+c*a-s*4,z:z-s*a-c*4,r:.36,h:4});
    if(art==='orchard'||art==='farm')for(let i=-2;i<=2;i++)for(const j of [4,8]){
      if(art==='orchard')place('persimmon_v'+(i%2?1:2),-j,i*4,1.24+.08*i,j*.32+i,.21,3.5);
      else place('stook_v'+(i%2?2:1),j,i*3,1.15,i*.2,.48,.8);
    }
    if(art==='fort')for(const a of [-7,-4,4,7]){
      place('palisade_v1',a,-8,1,0,.94,2);
      place('manjang_v2',a,-7,1.2,.6,.1,4.4);
    }
    if(art==='quarry')for(let i=-2;i<=2;i++)place('boulder_v'+(i+3),i*4,-7,2.5+.4*i,i*1.7,.84,1.16);
    if(end){
      put('grain_cart',end[0]-3,end[1],1.3,.6,1,1);
      put('dangjip',end[0]+3,end[1]-3,1.4,-.8,1.2,2.6);
    }
  }
  for(const d of [20,40,60])put('pass_cairn_v1',d-46,264,1.3,.8,.6,1);
  for(const [x,z,a] of [[-189,139,.3],[-263,69,-.5],[80,251,1.4],[203,227,.4],[191,140,1.1],[202,-237,2],[-41,-279,1.4],[-283,-168,-.2],[-170,-323,1]]){
    put('cart_wreck',x,z,1.5,a,1.2,1.4);
    put('jige_load',x-2,z+1,1,a,.4,1);
    put('cut_log',x+2,z,1.5,a+.3,.32,.5);
  }
}

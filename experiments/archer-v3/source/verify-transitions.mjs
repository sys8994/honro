import {T,rig,scene,b,ACTIONS,position,V,Q} from "./audit_motion/load.mjs";
let max=0,maxGrip=0,err,n=0,total=0
for(const step of [['aim','fire'],['hold','draw'],['draw','cancel'],['lift','hold'],['hold','lift'],['aim','reaim'],['nock','lift'],['cancel','draw']])for(const from of [-60,0,80])for(const to of [-60,0,80]){
 rig.reset();rig.update({action:step[0],progress:1,elevation:from,draw:1,dt:1/60,preview:true})
 for(let i=0;i<15;i++){
 const action=step[1],t=i/60/ACTIONS[action][1]
 const u=rig.update({action,progress:t,elevation:to,draw:.75,dt:1/60,transition:.27,preview:true})
 if(t>.143&&action==='fire')continue
 const wrist=b.WristR.localToWorld(V(.033,-.073,.032))
 const grip=b.WristL.localToWorld(V(-.029,-.072,0))
 const e=u.nock.distanceTo(wrist),g=position(b.Bow).distanceTo(grip)
 if(e>max){max=e;err=[...step,from,to,t]}
 maxGrip=Math.max(maxGrip,g)
 total++
 if(e>1e-5)n++
 }
}
console.log(JSON.stringify({worstHook_m:max,worstGrip_m:maxGrip,issues:n,samples:total},null,2))
if (n||maxGrip>1e-5) throw Error("contact drift")

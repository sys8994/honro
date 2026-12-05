// Authoring measurements in meters, relative to the model's planted foot.
// [bottom, top, radius, optional half-length, optional head proxy].
export const actorEnvelopes=Object.freeze({
  seolo:[.02,1.76,.24],damheo:[.02,1.70,.24],hwigyeom:[.02,1.94,.27],sodan:[.02,1.62,.23],
  hound:[.36,1.04,.24,.17,[.44,.80,.19]],
  boar:[.16,1.04,.28,.19,[.43,.50,.23]],
  stag:[.63,1.15,.22,.20,[.41,1.27,.21]],
  crow:[.23,.81,.18,.095,[.21,.62,.14]],
  bat:[.14,.63,.115,.08,[.16,.44,.13]],
  ghost:[.53,1.64,.23],
});

// Authored hit affordance, independent of the movement and corpse proxies.
export const attackAllowance=Object.freeze({
  hound:[.16,.55],boar:[.17,.52],stag:[.13,.34],
  crow:[.12,.24],bat:[.13,.23],ghost:[.12,.22],
  default:[.12,.22],flying:[.26,.18,.25],groundScale:1.20,
});

export const refugeGateGeometry=Object.freeze({
  pierBottom:.40,pierTop:2.78,pierRadius:.40,pierOffsets:[-2.37,2.37],
  beamHeight:2.96,beamRadius:.30,beamOffsets:[-1.80,-1.20,-.60,0,.60,1.20,1.80],
  pickHalfWidth:3.19,pickHalfDepth:1.25,pickHeight:3.15,
});

export const bindingsGeometry=Object.freeze({bottom:.27,top:1.77,radius:.29});
export const downedGeometry=Object.freeze({radiusFactor:.68,minRadius:.13,maxRadius:.26,lengthFactor:.24,offsets:[-.27,0,1]});
// Legacy aim/effect center inside the proxy. This does not represent center of mass.
export const effectCenterHeight=.53;

export function mergedActorScale(unit){
  return unit.honroMonsterState?.merge?.length>1?1.4:1;
}

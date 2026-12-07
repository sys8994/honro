// These are presentation families for real skills. Targeting and the effect
// continue through the existing skill policy and HPX action receipt.
const damheo={
  M01:'Cast',M02:'GourdThrow',M03:'WaveCast',M04:'GourdThrow',
  M05:'GourdThrow',M06:'GourdThrow',M07:'Plant',M08:'Plant',
  M09:'Plant',M10:'Plant',M11:'WaveCast',M12:'WaveCast',
  M13:'GourdThrow',M14:'WaveCast',M15:'WaveCast',M99:'Plant',
};

const preparations={Cast:'Draw',WaveCast:'WaveDraw',GourdThrow:'GourdDraw',Plant:'PlantDraw'};

export function casterMarker(model,geometry,skill){
  const clip=model==='damheo'?damheo[skill]:null;
  return clip?geometry.sockets?.casts?.[clip]:null;
}

export function casterDraw(model,geometry,skill){
  return preparations[casterMarker(model,geometry,skill)?.clip]??'Draw';
}

// These are presentation families for real skills. Targeting and the effect
// continue through the existing skill policy and HPX action receipt.
const families={
  damheo:{
    M01:'Cast',M02:'GourdThrow',M03:'WaveCast',M04:'GourdThrow',
    M05:'GourdThrow',M06:'GourdThrow',M07:'Plant',M08:'Plant',
    M09:'Plant',M10:'Plant',M11:'WaveCast',M12:'WaveCast',
    M13:'GourdThrow',M14:'WaveCast',M15:'WaveCast',M99:'Plant',
  },
  sodan:{
    O01:'Spirit',O02:'Spirit',O03:'BellRite',O04:'Spirit',O05:'Spirit',
    O06:'Curse',O07:'Curse',O08:'Curse',O09:'Curse',O10:'Curse',
    O11:'Summon',O12:'Summon',O13:'Ward',O14:'Summon',O15:'BellRite',O16:'BellRite',O99:'BellRite',
  },
};
const preparations={
  Cast:'Draw',WaveCast:'WaveDraw',GourdThrow:'GourdDraw',Plant:'PlantDraw',
  BellRite:'Draw',Spirit:'SpiritDraw',Curse:'CurseDraw',Summon:'SummonDraw',Ward:'WardDraw',
};

function casterClip(model,skill){
  return families[model]?.[skill?.startsWith('LO')?skill.slice(1):skill];
}

export function casterMarker(model,geometry,skill){
  const clip=casterClip(model,skill);
  return clip?geometry?.sockets?.casts?.[clip]:null;
}

export function casterDraw(model,geometry,skill){
  return preparations[casterMarker(model,geometry,skill)?.clip]??'Draw';
}

export function casterDefault(model){
  return model==='sodan'?'BellRite':'Cast';
}

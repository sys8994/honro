// These are presentation families for real skills. Targeting and the effect
// continue through the existing skill policy and HPX action receipt.
const families={
  damheo:{
    M01:'WaveCast',M02:'GourdThrow',M03:'WaveCast',M04:'GourdThrow',
    M05:'GourdThrow',M06:'GourdThrow',M07:'StakeThrow',M08:'StakeThrow',
    M09:'StakeThrow',M10:'StakeThrow',M11:'WaveCast',M12:'WaveCast',
    M13:'GourdThrow',M14:'WaveCast',M15:'WaveCast',M99:'StakeThrow',
  },
  sodan:{
    O01:'Spirit',O02:'Spirit',O03:'BellRite',O04:'Spirit',O05:'Spirit',
    O06:'Curse',O07:'Curse',O08:'Curse',O09:'Curse',O10:'Curse',
    O11:'Summon',O12:'Summon',O13:'Ward',O14:'Summon',O15:'BellRite',O16:'BellRite',O99:'BellRite',
  },
};
const preparations={
  Cast:'Draw',WaveCast:'WaveDraw',GourdThrow:'GourdDraw',StakeThrow:'StakeDraw',Plant:'PlantDraw',
  BellRite:'Draw',Spirit:'SpiritDraw',Curse:'CurseDraw',Summon:'SummonDraw',Ward:'WardDraw',
};

function casterClip(model,skill){
  return families[model]?.[skill?.startsWith('LO')?skill.slice(1):skill];
}

// The staff's actual GLB fork is the common source. A small left-hand IK
// translation is applied by the actor renderer from these same local targets.
export const staffSkill=id=>['M01','M03','M11','M12','M14','M15'].includes(id);
export function staffCastOrigin(geometry,weight=1){
  const fork=geometry?.sockets?.stowed?.staffFork;
  return fork&&[fork[0],fork[1]+.08*weight,fork[2]+.18*weight];
}
export function casterMarker(model,geometry,skill){
  const clip=casterClip(model,skill);
  const marker=clip?geometry?.sockets?.casts?.[clip]:null;
  const origin=model==='damheo'&&staffSkill(skill)?staffCastOrigin(geometry):null;
  return marker&&origin?{...marker,socket:'StaffFork',origin}:marker;
}

export function casterDraw(model,geometry,skill){
  return preparations[casterMarker(model,geometry,skill)?.clip]??'Draw';
}

export function casterDefault(model){
  return model==='sodan'?'BellRite':'Cast';
}

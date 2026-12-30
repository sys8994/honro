export const touchMediaQuery='(pointer: coarse), (hover: none) and (any-pointer: coarse)';
const preferenceKey='honro-control-style';
export function touchControls(){
  const current=globalThis.document?.documentElement?.dataset.uiTouch;
  return current!==undefined?current==='true':!!globalThis.matchMedia?.(touchMediaQuery).matches;
}

export function controlStyle(){
  try{return localStorage.getItem(preferenceKey)==='direct'?'direct':'tactical';}
  catch{return 'tactical';}
}

export function setControlStyle(style){
  try{localStorage.setItem(preferenceKey,style==='direct'?'direct':'tactical');}
  catch{}
}

// What a shot is watched from. Until somebody has said otherwise, whoever plays
// from behind the hero goes with it, and whoever plays from above stays there.
export function flightCamera(settings){
  const chosen=settings?.aim3dFlightCamera;
  return chosen==='chase'||chosen==='tactical'?chosen:controlStyle()==='direct'?'chase':'tactical';
}

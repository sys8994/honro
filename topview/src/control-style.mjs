export const touchMediaQuery='(pointer: coarse), (hover: none) and (any-pointer: coarse)';
const preferenceKey='honro-rebirth-map-m1-20261223:control-style';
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

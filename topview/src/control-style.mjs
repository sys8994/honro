export const touchMediaQuery='(pointer: coarse), (hover: none) and (any-pointer: coarse)';
// Realtime is played from behind the hero unless the player asks otherwise.
const realtime=!!globalThis.HonroTopview?.realtime;
const preferenceKey=realtime?'honro-realtime:control-style':'honro-control-style',usual=realtime?'direct':'tactical';
export function touchControls(){
  const current=globalThis.document?.documentElement?.dataset.uiTouch;
  return current!==undefined?current==='true':!!globalThis.matchMedia?.(touchMediaQuery).matches;
}

export function controlStyle(){
  try{
    const chosen=localStorage.getItem(preferenceKey);
    return chosen==='direct'||chosen==='tactical'?chosen:usual;
  }catch{return usual;}
}

export function setControlStyle(style){
  try{localStorage.setItem(preferenceKey,style==='direct'?'direct':'tactical');}
  catch{}
}

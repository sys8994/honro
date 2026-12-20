const preferenceKey='honro-control-style';
export function touchControls(){
  const current=globalThis.document?.documentElement?.dataset.uiTouch;
  return current!==undefined?current==='true':!!globalThis.matchMedia?.('(pointer: coarse), (hover: none)').matches;
}

export function controlStyle(){
  try{return localStorage.getItem(preferenceKey)==='direct'?'direct':'tactical';}
  catch{return 'tactical';}
}

export function setControlStyle(style){
  try{localStorage.setItem(preferenceKey,style==='direct'?'direct':'tactical');}
  catch{}
}

const preferenceKey='honro-control-style';
export const touchControls=()=>matchMedia('(pointer: coarse), (hover: none)').matches;

export function controlStyle(){
  if(touchControls())return 'tactical';
  try{return localStorage.getItem(preferenceKey)==='direct'?'direct':'tactical';}
  catch{return 'tactical';}
}

export function setControlStyle(style){
  if(touchControls())return;
  try{localStorage.setItem(preferenceKey,style==='direct'?'direct':'tactical');}
  catch{}
}

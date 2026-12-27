import {option} from './rebirth/options.mjs';

// Local to this browser, independent of campaign profiles and imports.
// The pacers keep the same reference through a rest → field handoff.
const key='honro-graphics-v1';
const qualities=['high','medium','low'];
// One live uniform, shared by the field and its post effects. No quality
// variants in the program cache, no changes to the depth or colour targets.
export const detailLevel={get value(){return qualities.indexOf(graphics.quality);}};
export function frameOptions(fps=option('fps'),idle=option('idle')){
  return {fps:fps==='30'?30:fps==='60'?60:0,idle:idle==='1'};
}

function read(){
  try{
    const data=JSON.parse(localStorage.getItem(key));
    if(data&&typeof data==='object'&&!Array.isArray(data))return data;
  }
  catch{return {};}
  return {};
}
const saved=read();
const quality=option('quality')??saved.quality;
const touchOnly=globalThis.matchMedia?.('(pointer: coarse) and (hover: none)').matches;
const cap=[0,30,60].includes(saved.fps)?saved.fps:touchOnly?30:0;
export const graphics={
  quality:qualities.includes(quality)?quality:'high',
  frames:frameOptions(option('fps')??String(cap),option('idle')??(saved.idle===false?'0':'1')),
};

export function setGraphics(name,value){
  if(name==='quality'&&qualities.includes(value))graphics.quality=value;
  else if(name==='fps'&&['0','30','60'].includes(value))graphics.frames.fps=Number(value);
  else if(name==='idle'&&['1','0'].includes(value))graphics.frames.idle=value==='1';
  else return;
  // Diagnostic fragment overrides are temporary. Never persist an unrelated override.
  try{
    const next=read();
    localStorage.setItem(key,JSON.stringify({...next,[name]:name==='quality'?value:graphics.frames[name]}));
  }catch{} // The live option also works when storage is unavailable.
}

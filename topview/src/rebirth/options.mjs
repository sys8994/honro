// Preview switches. The game entry refuses a query string, so the address may
// also carry them after '#': `…/#rebirth=0` opens the original presentation.
export function option(name){
  if(typeof location==='undefined')return null;
  return new URLSearchParams(location.search??'').get(name)??new URLSearchParams((location.hash??'').slice(1)).get(name);
}

// Graphics built into the processor share its memory and bandwidth. They get
// the whole scene, with half-size pictures and two samples instead of four.
let shared;
export function sharedGraphics(){
  if(shared!==undefined)return shared;
  shared=(globalThis.navigator?.deviceMemory??8)<4;
  if(shared||typeof OffscreenCanvas==='undefined')return shared;
  try{
    const gl=new OffscreenCanvas(1,1).getContext('webgl2'),info=gl?.getExtension('WEBGL_debug_renderer_info');
    if(gl)shared=/Intel.*\b(U?HD|Iris)\b|Radeon(\(TM\))? (Vega \d+ )?Graphics|Adreno|Mali|PowerVR/i.test(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER));
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }catch{/* the full set still runs */}
  return shared;
}

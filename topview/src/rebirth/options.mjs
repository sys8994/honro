export const fieldPreview=id=>/^(?:rebirth-r3-|genesis-g0-|genesis-g[12](?:-|$))/.test(id);
// A preview that opens on act 2 with a made-up act-1 result.
export const actTwoPreview=id=>/^genesis-g2(?:-|$)/.test(id);

// Preview flags live in the fragment because the game rejects a query string.
export function option(name){
  if(typeof location==='undefined')return null;
  return new URLSearchParams(location.search??'').get(name)??new URLSearchParams((location.hash??'').slice(1)).get(name);
}

// Inspect the game context only. The adapter is diagnostic, never a quality switch.
export function sharedGraphics(gl){
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const name=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
  return /Intel.*\b(U?HD|Iris)\b|Radeon(?:\(TM\))? (?:Vega \d+ |\d{3,4}M\b.*)?Graphics|Adreno|Mali|PowerVR/i.test(name);
}

export const textureScale=()=>Number(option('tex'))||1;

// Preview switches. The game entry refuses a query string, so the address may
// also carry them after '#': `…/#rebirth=0` opens the original presentation.
export function option(name){
  if(typeof location==='undefined')return null;
  return new URLSearchParams(location.search??'').get(name)??new URLSearchParams((location.hash??'').slice(1)).get(name);
}

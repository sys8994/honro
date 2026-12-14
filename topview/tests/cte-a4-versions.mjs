// Extract the two historical trees as documented in CTE-A Execution.
// Keep historical imports out of the product and the regular test suite.
export const compareA4=process.argv.includes('--a4');
export const directory=v=>v==='v4'?'':v==='grid'&&!compareA4?'../_local/a3/baseline/':'../_local/a4/'+v+'/topview/';
export function versions(pass){
  return rotate(compareA4?['grid','v3','v4']:['grid','v4'],pass);
}
export function rotate(rows,pass){
  const start=pass%rows.length;
  const order=rows.slice(start).concat(rows.slice(0,start));
  return rows.length===3&&pass%6>=3?order.reverse():order;
}
export async function engine(v,file,active){
  return !compareA4||v==='v4'?active:import(new URL('../'+directory(v)+'src/'+file+'.mjs',import.meta.url));
}

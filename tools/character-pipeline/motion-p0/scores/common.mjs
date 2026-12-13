// Key builders shared by the hero scores (see compose.mjs for the fields).
// A value held from `from` to `to`, eased from and back to the shipped clip.
export const hold=(from,to,value)=>[[0,{w:0}],[from,{...value,w:1}],[to,{...value,w:1}],[1,{w:0}]];
// The shipped wrist kept where it was in the world while the body under it changes.
export const pinned=(from,to,free=0)=>[[0,{world:0,free:0}],[from,{world:1,free}],[to,{world:1,free}],[1,{world:0,free:0}]];
export const planted=[[0,{world:1}],[1,{world:1}]];
// An offset added from `from` to `to`.
export const add=(from,to,value)=>{
  const zero=Object.fromEntries(Object.keys(value).map(key=>[key,0]));
  return [[0,zero],[from,value],[to,value],[1,zero]];
};

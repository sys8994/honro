// Long work written as a generator that yields wherever it may be put down.
// Whoever needs the result at once runs it through; loading takes it a few
// milliseconds at a time, so that the pictures and the clicks of the opening
// are never kept waiting by the map being made behind them.
export function through(steps){
  let row;
  do row=steps.next();while(!row.done);
  return row.value;
}

const channel=typeof MessageChannel==='function'&&typeof document!=='undefined'?new MessageChannel():null,waiting=[];
if(channel)channel.port1.onmessage=()=>waiting.shift()?.();
// Gives input and painting their turn. Timers would be held back to 4 ms each.
export const rest=()=>new Promise(resolve=>{
  if(!channel)return void setTimeout(resolve,0);
  waiting.push(resolve);channel.port2.postMessage(0);
});

export async function gently(steps,{slice=10}={}){
  let began=performance.now();
  for(;;){
    const row=steps.next();
    if(row.done)return row.value;
    if(performance.now()-began>slice){await rest();began=performance.now();}
  }
}

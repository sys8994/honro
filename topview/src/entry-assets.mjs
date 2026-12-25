// Keep only a short, page-local history. Never retain the request, exception,
// profile, host, URL parameters or the body returned by an error page.
const issues=[];
let renderer;
export function entryRenderer(name){renderer=name;}
export function entryIssues(){return issues.map(issue=>({...issue}));}
function resource(url){
  if(!url)return;
  try{return new URL(url,import.meta.url).pathname.match(/\/(?:topview|web|assets)\/[\w./%-]+$/)?.[0];}catch{}
}
export function noteEntry(stage,error){
  const issue={stage,kind:error?.assetKind??error?.name??'Error',status:error?.assetStatus,
    path:resource(error?.assetPath??error?.target?.src),renderer};
  issues.push(issue);
  if(issues.length>12)issues.shift();
  console.warn('[Honro entry]',issue);
}
export function assetError(kind,url,status,cause){
  const path=resource(url);
  return Object.assign(Error([kind,status,path].filter(Boolean).join(' '),{cause}),
    {assetKind:kind,assetPath:path,assetStatus:status});
}

// Some static hosts send .json.gz with Content-Encoding: gzip. Fetch has
// already removed HTTP encodings. A prefetched Blob has lost the headers.
// Inspect the payload itself and replay the prefix without cloning the stream.
export async function readPacket(response,url=response.url){
  if(!response.ok)throw assetError('http',url,response.status);
  if(!response.body)throw assetError('empty',url,response.status);
  const reader=response.body.getReader();
  let head;
  try{
    do{head=await reader.read();}while(!head.done&&!head.value.length);
  }catch(error){throw assetError('network',url,response.status,error);}
  if(head.done)throw assetError('empty',url,response.status);
  const compressed=head.value[0]===0x1f;
  if(compressed&&typeof DecompressionStream==='undefined'){
    await reader.cancel();
    throw assetError('gzip-unsupported',url,response.status);
  }
  const body=new ReadableStream({
    start(controller){controller.enqueue(head.value);head=null;},
    async pull(controller){
      const chunk=await reader.read();
      if(chunk.done)controller.close();else controller.enqueue(chunk.value);
    },
    cancel(reason){return reader.cancel(reason);}
  });
  try{
    const decoded=compressed?body.pipeThrough(new DecompressionStream('gzip')):body;
    const packet=await new Response(decoded).json();
    if(!packet||typeof packet!=='object'||Array.isArray(packet))throw new SyntaxError();
    return packet;
  }catch(error){
    throw assetError(error instanceof SyntaxError?'json':compressed?'gzip':'network',url,response.status,error);
  }
}

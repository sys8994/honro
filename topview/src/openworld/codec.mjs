// The world packet as bytes. One JSON tree for what is written in words, and
// behind it every long row of numbers as a typed array: points once each, in
// micrometres, and triangles as references to them. The reader gives back the
// same tree, with typed arrays where the lists were.
const MAGIC=0x31574f48; // "HOW1"
const views={u8:Uint8Array,u16:Uint16Array,i32:Int32Array,f32:Float32Array,f64:Float64Array};
const MICRO=1e6;

// Planes of equal bytes lie side by side, so the gzip around it finds them.
function split(bytes,width){
  if(width===1)return bytes;
  const n=bytes.length/width,out=new Uint8Array(bytes.length);
  for(let b=0;b<width;b++)for(let i=0,k=b*n;i<n;i++)out[k+i]=bytes[i*width+b];
  return out;
}
function join(bytes,width){
  if(width===1)return new Uint8Array(bytes);
  const n=bytes.length/width,out=new Uint8Array(bytes.length);
  for(let b=0;b<width;b++)for(let i=0,k=b*n;i<n;i++)out[i*width+b]=bytes[k+i];
  return out;
}
const zig=v=>(v<<1)^(v>>31),zag=v=>(v>>>1)^-(v&1);

/** Writer. Soups of triangles share one table of points. */
export function encodeWorld(packet){
  const blobs=[],heads=[];let size=0;
  const store=(kind,typed,more={})=>{
    const bytes=split(new Uint8Array(typed.buffer,typed.byteOffset,typed.byteLength),typed.BYTES_PER_ELEMENT);
    heads.push({kind,count:typed.length,at:size,bytes:bytes.length,...more});blobs.push(bytes);size+=bytes.length;return heads.length-1;
  };
  const points=new Map(),table=[];
  const soup=(xyz,swap)=>{
    const n=xyz.length/3,refs=new Int32Array(n),start=table.length/3;let top=start;
    for(let i=0;i<n;i++){
      const x=Math.round(xyz[i*3]*MICRO),y=Math.round(xyz[i*3+(swap?2:1)]*MICRO),z=Math.round(xyz[i*3+(swap?1:2)]*MICRO);
      const key=x*4294967296+(y>>>0),row=points.get(key);let id=row?.get(z);
      if(id===undefined){id=table.length/3;table.push(x,y,z);if(row)row.set(z,id);else points.set(key,new Map([[z,id]]));}
      refs[i]=top-id;if(id===top)top++;
    }
    for(let i=0;i<n;i++)refs[i]=zig(refs[i]);
    return {$soup:store('i32',refs,{top:start}),...(swap&&{swap:1})};
  };
  const numbers=list=>{
    let whole=true,low=Infinity,high=-Infinity;
    for(const v of list){if(!Number.isInteger(v))whole=false;if(v<low)low=v;if(v>high)high=v;}
    if(whole&&low>=0&&high<256)return {$row:store('u8',Uint8Array.from(list))};
    if(whole&&low>=0&&high<65536)return {$row:store('u16',Uint16Array.from(list))};
    if(whole&&low>=-2147483648&&high<2147483648)return {$row:store('i32',Int32Array.from(list))};
    return {$row:store('f32',Float32Array.from(list))};
  };
  const walk=(value,path)=>{
    if(Array.isArray(value)||ArrayBuffer.isView(value)){
      if(value.length>=48&&(ArrayBuffer.isView(value)||typeof value[0]==='number'&&value.every(v=>typeof v==='number'))){
        if(/^surfaces\/|^finish\/[^/]+\/positions$/.test(path))return soup(value,true);
        if(/^collision\/surfaces\/\d+\/points$/.test(path))return soup(value,false);
        return numbers(value);
      }
      if(value.length>=48&&typeof value[0]==='boolean')return {$bits:store('u8',Uint8Array.from(value,Number))};
      return Array.from(value,(v,i)=>walk(v,path+'/'+i));
    }
    if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).map(([k,v])=>[k,walk(v,path?path+'/'+k:k)]));
    return value;
  };
  const tree=walk(packet,'');
  // Each point is written as a step from the one before.
  const steps=new Int32Array(table.length);for(let i=0;i<table.length;i++)steps[i]=zig(i<3?table[i]:table[i]-table[i-3]);
  const points_=store('i32',steps);
  const text=new TextEncoder().encode(JSON.stringify({tree,heads,points:points_}));
  const out=new Uint8Array(12+text.length+size);
  new DataView(out.buffer).setUint32(0,MAGIC,true);new DataView(out.buffer).setUint32(4,text.length,true);
  out.set(text,12);let at=12+text.length;for(const b of blobs){out.set(b,at);at+=b.length;}
  return out;
}

/** Reader. A generator, so a loading screen stays alive: yields between rows. */
export function* decodeWorldSteps(bytes){
  const head=new DataView(bytes.buffer,bytes.byteOffset,12);
  if(head.getUint32(0,true)!==MAGIC)throw Error('월드 묶음의 형식이 다릅니다.');
  const length=head.getUint32(4,true),{tree,heads,points}=JSON.parse(new TextDecoder().decode(bytes.subarray(12,12+length))),base=12+length;
  const raw=i=>{const {kind,at,bytes:n}=heads[i],View=views[kind];return new View(join(bytes.subarray(base+at,base+at+n),View.BYTES_PER_ELEMENT).buffer);};
  const steps=raw(points),table=new Float64Array(steps.length);yield;
  {let x=0,y=0,z=0;for(let i=0;i<steps.length;i+=3){x+=zag(steps[i]);y+=zag(steps[i+1]);z+=zag(steps[i+2]);table[i]=x/MICRO;table[i+1]=y/MICRO;table[i+2]=z/MICRO;}}
  yield;
  // The render lists are single precision on the card anyway; physics keeps the full one.
  const soups=[];
  const walk=value=>{
    if(!value||typeof value!=='object')return value;
    if(Array.isArray(value)){for(let i=0;i<value.length;i++)value[i]=walk(value[i]);return value;}
    if('$row' in value)return raw(value.$row);
    if('$bits' in value)return Array.from(raw(value.$bits),Boolean);
    if('$soup' in value){const row={...value};soups.push(row);return row;}
    for(const k of Object.keys(value))value[k]=walk(value[k]);
    return value;
  };
  const made=walk(tree);yield;
  const fill=new Map();
  for(const row of soups){
    const refs=raw(row.$soup),out=row.swap?new Float32Array(refs.length*3):new Float64Array(refs.length*3);
    let high=heads[row.$soup].top;
    for(let i=0;i<refs.length;i++){
      const id=high-zag(refs[i]);if(id===high)high++;const p=id*3,q=i*3;
      out[q]=table[p];out[q+1]=table[p+(row.swap?2:1)];out[q+2]=table[p+(row.swap?1:2)];
    }
    fill.set(row,out);yield;
  }
  const place=value=>{
    if(!value||typeof value!=='object'||ArrayBuffer.isView(value)||typeof value[0]==='boolean')return value;
    for(const k of Object.keys(value)){const v=value[k];if(fill.has(v))value[k]=fill.get(v);else place(v);}
    return value;
  };
  return place(made);
}
export function decodeWorld(bytes){const run=decodeWorldSteps(bytes);let r;while(!(r=run.next()).done);return r.value;}

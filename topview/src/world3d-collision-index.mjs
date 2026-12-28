// The column index of a very large collision packet, made once by the map tool
// and read as three typed arrays. A column becomes a list the first time
// anything passes over it. Which faces stand in which column, their order and
// every coordinate are those of world3d-collision.mjs itself.
const WIDE=32768;

/** Tool side: what an indexed world leaves for the next to open. */
export function packIndex(collision){
  const {cells,heights,planarBits,count,pitch,triangles,left,top,right,bottom,minZ,bodyMaxZ}=collision.index();
  const cols=right-left+1,rows=bottom-top+1,offsets=new Uint32Array(cols*rows+1),low=new Float32Array(cols*rows).fill(Infinity),high=new Float32Array(cols*rows).fill(-Infinity);
  const refs=[];let at=0;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++,at++){
    const key=(y+top)*WIDE+x+left,row=cells.get(key);offsets[at]=refs.length;if(!row)continue;
    for(const face of row)refs.push(face);
    const range=heights.get(key);low[at]=range.min-1e-3;high[at]=range.max+1e-3;
  }
  offsets[at]=refs.length;
  // Columns hold rising numbers: their steps are small and pack well.
  const steps=new Int32Array(refs.length),sizes=new Uint16Array(cols*rows);let last=0;
  for(let c=0;c<at;c++){sizes[c]=offsets[c+1]-offsets[c];for(let i=offsets[c];i<offsets[c+1];i++){steps[i]=refs[i]-(i>offsets[c]?refs[i-1]:last);}if(sizes[c])last=refs[offsets[c]];}
  const flat=v=>Int32Array.from(v,z=>Number.isFinite(z)?Math.round(z*1000):2147483647);
  return {pitch,left,top,cols,rows,count,triangles,minZ,bodyMaxZ:Number.isFinite(bodyMaxZ)?bodyMaxZ:null,sizes,steps,low:flat(low),high:flat(high),planar:planarBits};
}

export function openIndex(collision){
  const {pitch,left,top,cols,rows,count,triangles,minZ,bodyMaxZ,sizes,steps,low,high,planar}=collision.index;
  const offsets=new Uint32Array(cols*rows+1),refs=new Uint32Array(steps.length);
  for(let c=0,last=0,at=0;c<sizes.length;c++){
    offsets[c]=at;let value=last;
    for(let i=0;i<sizes[c];i++){value+=steps[at];if(!i)last=value;refs[at++]=value;}
    offsets[c+1]=at;
  }
  const slot=key=>{
    if(typeof key!=='number')return -1;
    const y=Math.floor((key+WIDE/2)/WIDE),x=key-y*WIDE-left,row=y-top;
    return x<0||x>=cols||row<0||row>=rows?-1:row*cols+x;
  };
  const opened=new Map(),range={min:0,max:0};
  const cells={
    get(key){
      const own=opened.get(key);if(own)return own;
      const i=slot(key);if(i<0||offsets[i]===offsets[i+1])return;
      const row=Array.from(refs.subarray(offsets[i],offsets[i+1]));opened.set(key,row);return row;
    },
    has:key=>opened.has(key)||(i=>i>=0&&offsets[i]!==offsets[i+1])(slot(key)),
    set:(key,row)=>opened.set(key,row),
    get size(){return opened.size;},
    // Columns nobody stands near any more go back to being numbers.
    forget:()=>opened.clear()
  };
  // Read before the next column is asked for, so one object serves them all.
  const heights={get(key){const i=slot(key);if(i<0||offsets[i]===offsets[i+1])return;range.min=low[i]/1000;range.max=high[i]/1000;return range;}};
  const starts=[];let sum=0;
  for(const source of collision.surfaces){starts.push({source,start:sum});sum+=Math.floor(source.points.length/9);}
  const sourceOf=index=>{let a=0,b=starts.length-1;while(a<b){const m=(a+b+1)>>1;if(starts[m].start<=index)a=m;else b=m-1;}return starts[a];};
  const solid=s=>s.kind==='prop'||s.kind==='terrainBody'&&s.surfaceId?.includes('/solid/');
  const [ox,oy]=collision.index.origin??[0,0];
  const footprint=id=>{
    const own=new Set();
    for(const {source} of starts)if(source.id===id&&solid(source)){const p=source.points;
      for(let i=0;i<p.length;i+=9){
        const x0=Math.floor((Math.min(p[i],p[i+3],p[i+6])-ox)/pitch),x1=Math.floor((Math.max(p[i],p[i+3],p[i+6])-ox)/pitch),y0=Math.floor((Math.min(p[i+1],p[i+4],p[i+7])-oy)/pitch),y1=Math.floor((Math.max(p[i+1],p[i+4],p[i+7])-oy)/pitch);
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const key=y*WIDE+x;if(cells.has(key))own.add(key);}
      }}
    return own.size?own:null;
  };
  return {cells,heights,planar,count,pitch,triangles,left,top,right:left+cols-1,bottom:top+rows-1,minZ,bodyMaxZ:bodyMaxZ??-Infinity,sourceOf,footprint};
}

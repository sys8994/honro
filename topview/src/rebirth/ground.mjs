import {shore,shoreGLSL} from './shore.mjs';
import {frost} from './frost.mjs';
import {filterEnvironmentShadow} from './shadow-filter.mjs';
import {detailLevel} from '../graphics-settings.mjs';
import {THREE} from '../../characters/world-api.mjs';
import {PASS} from './m1/pass.mjs';
import {farGround} from './m1/vista.mjs';
import {sownBy} from './act1/sown.mjs';
import {createOutflow} from './outflow.mjs';

const {clamp,lerp,smoothstep}=THREE.MathUtils;
const layerCount=8,layerSize=1024,laneReach=2.55;
const asset=name=>new URL('../../assets/rebirth/terrain/'+name,import.meta.url).href;

function hash(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;}
function noise(x,y,s=0){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
  return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v);}
export function fbm(x,y,octaves=4,seed=0){let sum=0,a=1,n=0;for(let o=0;o<octaves;o++){sum+=a*noise(x,y,seed+o);n+=a;a*=.5;[x,y]=[x*1.62-y*1.18+3.1,x*1.18+y*1.62-1.7];}return sum/n;}
export const seeded=(x,y,s)=>hash(x|0,y|0,s);

async function decodeGroundLayers(){
  const load=async name=>{
    const response=await fetch(asset(name));
    if(!response.ok)throw Error('지면 그림을 읽지 못했습니다: '+name);
    const image=await createImageBitmap(await response.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
    const canvas=new OffscreenCanvas(layerSize,layerSize),context=canvas.getContext('2d',{willReadFrequently:true});
    context.drawImage(image,0,0,layerSize,layerSize);image.close();
    return context.getImageData(0,0,layerSize,layerSize).data;
  };
  const texels=layerSize*layerSize,color=new Uint8Array(texels*4*layerCount),normal=new Uint8Array(texels*2*layerCount);
  await Promise.all(Array.from({length:layerCount},async(_,layer)=>{
    const [a,b]=await Promise.all([load(layer+'a.webp'),load(layer+'b.webp')]);
    const at=layer*texels;
    for(let i=0;i<texels;i++){
      const c=(at+i)*4;color[c]=a[i*4];color[c+1]=a[i*4+1];color[c+2]=a[i*4+2];color[c+3]=b[i*4+2];
      normal[(at+i)*2]=b[i*4];normal[(at+i)*2+1]=b[i*4+1];
    }
  }));
  return {color,normal};
}

// The 8 common layers are immutable. A second prepared field can reuse
// their 48 MiB without sharing Three textures, upload state or disposal.
// A page that leaves these fields must not pin the pixels indefinitely.
let pixels,decoding;
async function groundLayers(){
  const color=pixels?.color.deref(),normal=pixels?.normal.deref();
  if(color&&normal)return {color,normal};
  if(!decoding)decoding=decodeGroundLayers().then(layers=>{
    if(typeof WeakRef==='function')pixels={color:new WeakRef(layers.color),normal:new WeakRef(layers.normal)};
    return layers;
  }).finally(()=>{decoding=null;});
  return decoding;
}

const layerFilters=[8,4,1];
const layerAnisotropy=()=>layerFilters[detailLevel.value];

// Only the opaque terrain's diffuse/normal layers. Keep the original mips,
// masks and depth. Asking Three to refresh these immutable arrays on a live
// switch would re-upload 48 MiB and regenerate both mip chains.
export function updateGroundFilter(renderer,{rbLayers,rbNormals}){
  const amount=layerAnisotropy();
  if(rbLayers.value.anisotropy===amount&&rbNormals.value.anisotropy===amount)return;
  const gl=renderer.getContext();
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');
  for(const {value:texture} of [rbLayers,rbNormals]){
    texture.anisotropy=amount; // first upload, including context restoration
    const handle=renderer.properties.get(texture).__webglTexture;
    if(!ext||!handle)continue;
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,handle);
    gl.texParameterf(gl.TEXTURE_2D_ARRAY,ext.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.max(1,Math.min(amount,renderer.capabilities.getMaxAnisotropy())));
  }
}

export async function loadGroundArt(){
  const {color,normal}=await groundLayers();
  const texture=(data,format,space)=>{
    const t=new THREE.DataArrayTexture(data,layerSize,layerSize,layerCount);
    t.format=format;t.type=THREE.UnsignedByteType;t.colorSpace=space;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
    t.anisotropy=layerAnisotropy();t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;
    return t;
  };
  return {color:texture(color,THREE.RGBAFormat,THREE.SRGBColorSpace),normal:texture(normal,THREE.RGFormat,THREE.NoColorSpace)};
}

// Group adjacent segments so the height and paint grids can skip distant
// bends. Use the original double-precision projection even for short lines.
function distanceToLines(lines,limit=Infinity){
  const groups=[];
  for(const line of lines)for(let start=1;start<line.length;start+=8){
    const segments=[];
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(let i=start;i<Math.min(start+8,line.length);i++){
      const [ax,ay]=line[i-1],[bx,by]=line[i],dx=bx-ax,dy=by-ay;
      left=Math.min(left,ax,bx);right=Math.max(right,ax,bx);
      top=Math.min(top,ay,by);bottom=Math.max(bottom,ay,by);
      segments.push({ax,ay,dx,dy,length2:dx*dx+dy*dy||1});
    }
    groups.push({left,top,right,bottom,segments});
  }
  return (x,y)=>{
    let best=limit*limit;
    for(const {left,top,right,bottom,segments} of groups){
      const a=Math.max(0,left-x,x-right),b=Math.max(0,top-y,y-bottom);
      if(a*a+b*b>best+1e-8)continue;
      for(const {ax,ay,dx,dy,length2} of segments){
        const t=clamp(((x-ax)*dx+(y-ay)*dy)/length2,0,1);
        const u=x-ax-dx*t,v=y-ay-dy*t,d=u*u+v*v;
        if(d<best)best=d;
      }
    }
    return Math.sqrt(best);
  };
}

// The compiled height field, softened where nobody can walk. Play cells, the
// whole departure road and the yard keep their exact collision surface.
// `land`: the walked lines of a later chapter. Its footing stays exact everywhere.
export function createGround(packet,art,opening=true,land=null){
  const {origin,width,height,cellMeters:cell}=packet.cte.grid;
  const [ox,oy]=origin,W=width*cell,H=height*cell;
  const route=packet.campaign?.rest?.route??[],road=opening?route.filter((_,i)=>i%3===0):[];
  const play=packet.cte.playBounds??packet.playBounds??[6.4,6.4,65.6,56.8];
  const yard=opening?{x:-21.6,y:60.2,radius:9.5}:null;
  const trodden=opening||!!land,ways=opening?[road,PASS.route]:land?.ways??[],chutes=!opening?[]:PASS.logs.map(({xy:at,dir,run})=>[at,[at[0]+dir[0]*run,at[1]+dir[1]*run]]);
  // Carts come as far as the footbridge; past it there is only a foot path.
  const bridge=PASS.climb.find(p=>p.name==='bridgeEast')?.at;
  const step=.4,nx=Math.round(W/step)+1,ny=Math.round(H/step)+1;
  const raw=new Float32Array(nx*ny).fill(-Infinity),soft=new Float32Array(nx*ny),free=new Float32Array(nx*ny),wild=new Float32Array(nx*ny),routeDistance=new Float32Array(nx*ny);
  // `woodland`: this land's trees stand close enough to make the floor they stand on.
  const grove=land?.woodland||opening?new Uint8Array(nx*ny):null;
  const at=(field,x,y)=>{
    const u=clamp((x-ox)/step,0,nx-1.001),v=clamp((y-oy)/step,0,ny-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*nx+i;
    return lerp(lerp(field[k],field[k+1],f),lerp(field[k+nx],field[k+nx+1],f),g);
  };
  function raster(positions,indices,field,size=step,cols=nx,rowsN=ny){
    const total=indices?indices.length:positions.length/3;
    for(let i=0;i<total;i+=3){
      const a=(indices?indices[i]:i)*3,b=(indices?indices[i+1]:i+1)*3,c=(indices?indices[i+2]:i+2)*3;
      const ax=(positions[a]-ox)/size,ay=(positions[a+2]-oy)/size,bx=(positions[b]-ox)/size,by=(positions[b+2]-oy)/size,cx=(positions[c]-ox)/size,cy=(positions[c+2]-oy)/size;
      const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
      if(Math.abs(det)<1e-9)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-1e-4)),x1=Math.min(cols-1,Math.floor(Math.max(ax,bx,cx)+1e-4));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-1e-4)),y1=Math.min(rowsN-1,Math.floor(Math.max(ay,by,cy)+1e-4));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/det,v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/det;
        if(u<-1e-3||v<-1e-3||u+v>1.001)continue;
        const h=positions[a+1]+u*(positions[b+1]-positions[a+1])+v*(positions[c+1]-positions[a+1]),k=y*cols+x;
        if(h>field[k])field[k]=h;
      }
    }
  }
  function blur(source,sigma){
    const r=Math.ceil(sigma*2.5/step),weights=Array.from({length:r+1},(_,i)=>Math.exp(-((i*step/sigma)**2)/2));
    const middle=new Float32Array(source.length),out=new Float32Array(source.length);
    for(const [from,to,across] of [[source,middle,true],[middle,out,false]])
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        let sum=0,total=0;
        for(let k=-r;k<=r;k++){
          const x=across?clamp(i+k,0,nx-1):i,y=across?j:clamp(j+k,0,ny-1),w=weights[Math.abs(k)];
          sum+=from[y*nx+x]*w;total+=w;
        }
        to[j*nx+i]=sum/total;
      }
    return out;
  }
  const roadAt=distanceToLines(ways);
  // Beyond 2m even the largest noise displacement (0.21 * 1.2) leaves
  // the rut outside the 1.55m blend. Distances here only feed that blend.
  const chuteAt=distanceToLines(chutes,2);
  function* survey(finish){
    raster(finish.positions,finish.indices,raw);
    // Past the last cells the ground goes on as it was: the grid is .4 m and a land need not end on it.
    for(let i=0;i<raw.length;i++)if(raw[i]===-Infinity)raw[i]=(i>=nx*(ny-1)||i%nx===0?raw[i-nx]:raw[i-1])??0;
    // Preserve authored bank edges, overhangs, firing apertures and paths.
    // Each field supplies its own paint. Only 01 has a sculpted approach.
    if(!opening){
      soft.set(raw);
      if(!land)routeDistance.fill(W+H);
      else for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,road=routeDistance[k]=roadAt(ox+i*step,oy+j*step);wild[k]=smoothstep(road,3,8);}
      return;
    }
    yield;
    const broad=blur(raw,1.15);yield;
    const near=blur(raw,.95);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      if(!i)yield;
      const x=ox+i*step,y=oy+j*step,k=j*nx+i;
      const road=routeDistance[k]=roadAt(x,y);
      const field=Math.max(play[0]-x,x-play[2],play[1]-y,y-play[3],0);
      const home=Math.max(0,Math.hypot(x-yard.x,y-yard.y)-yard.radius);
      // Leave a shoulder beside the road; rise into the natural hill behind it.
      const hill=wild[k]=Math.min(smoothstep(road,2.6,7),smoothstep(field,1.2,6),smoothstep(home,.8,6));
      // Closer in, only the stair-cut banks are rounded off.
      const bank=Math.min(smoothstep(road,1.15,2.3),smoothstep(field,.5,1.6),smoothstep(home,.4,1.6))*(1-hill);
      const rough=(fbm(x*.31+7,y*.31-3,4,5)-.5)*1.1+(1-Math.abs(2*noise(x*.34,y*.34,17)-1))*.45-.2;
      free[k]=hill+bank;
      soft[k]=free[k]>0?((broad[k]+rough)*hill+near[k]*bank)/free[k]:raw[k];
    }
  }
  const lift=(x,y)=>{const f=x<ox||y<oy||x>ox+W||y>oy+H?0:at(free,x,y);return f&&f*(at(soft,x,y)-at(raw,x,y));};
  const inner=(x,y)=>lerp(at(raw,x,y),at(soft,x,y),at(free,x,y));
  // Beyond the compiled map: wooded shoulders that rise towards the panorama.
  function outer(x,y){
    const cx=clamp(x,ox,ox+W),cy=clamp(y,oy,oy+H),d=Math.hypot(x-cx,y-cy);
    if(!d)return inner(x,y);
    // Towards the open sea the land goes under and does not come up again.
    if(land?.sea){
      const {open,level}=land.sea,b=Math.atan2(y-(oy+H/2),x-(ox+W/2))*57.2958,off=Math.abs(((b-open[0])%360+540)%360-180)-open[1],sink=1-smoothstep(off,-9,7);
      if(sink>0){
        const edge=inner(cx,cy),bed=lerp(lerp(Math.min(edge,level+.4),level-3,smoothstep(edge,level+1.4,level+3)),level-6.5,smoothstep(d,0,26))+(fbm(x*.16+7,y*.16-3,4,5)-.5)*1.1*smoothstep(d,0,8);
        if(sink>=1)return bed;
        return lerp(hills(x,y,cx,cy,d),bed,sink);
      }
    }
    return hills(x,y,cx,cy,d);
  }
  // What the edge of the map cuts through runs on, but neither straight nor
  // for ever: ribs and gullies wander, and give themselves up to the slope.
  function rim(x,y,cx,cy,d){
    if(opening)return inner(cx,cy);
    const bend=(noise(x*.045+3,y*.045-5,47)-.5)*Math.min(d,36)*1.1,reach=Math.min(d,48)*.5,u=y!==cy?1:0,v=x!==cx?1:0;
    let sum=0,total=0;
    for(let k=-3;k<=3;k++){
      const w=Math.exp(-k*k/4.5),o=bend+k*reach*.62;
      sum+=w*inner(clamp(x+o*u,ox,ox+W),clamp(y+o*v,oy,oy+H));total+=w;
    }
    return sum/total;
  }
  function hills(x,y,cx,cy,d){
    const ridge=1-Math.abs(2*noise(x*.021+4,y*.021-9,40)-1);
    const rough=fbm(x*.045,y*.045,4,44),hill=-8+ridge*ridge*15+rough*9;
    const land=lerp(rim(x,y,cx,cy,d),hill,smoothstep(d,0,52))+(fbm(x*.16+7,y*.16-3,4,5)-.5)*1.2*smoothstep(d,0,8);
    return opening?farGround(x,y,land,rough-.5):outflow.carve(x,y,land,d,inner(cx,cy));
  }
  const outflow=createOutflow(opening?null:packet.surfaces?.water,land?.rivers,[ox,oy,ox+W,oy+H],land?.broad);
  const normalAt=(x,y,target=new THREE.Vector3())=>{
    const e=.5;return target.set(outer(x-e,y)-outer(x+e,y),2*e,outer(x,y-e)-outer(x,y+e)).normalize();
  };
  function* shape(finish){
    yield* survey(finish);
    if(!trodden)return finish;
    yield;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)floorHalf[j*nx+i]=THREE.DataUtils.toHalfFloat(inner(ox+(i+.5)*W/nx,oy+(j+.5)*H/ny));
    floor.needsUpdate=true;
    const {positions,normals}=finish,p=positions.slice?.()??Float32Array.from(positions),n=Float32Array.from(normals),normal=new THREE.Vector3();
    for(let i=0;i<p.length;i+=3){
      if(!(i%1536))yield;
      const w=at(free,p[i],p[i+2]);
      if(w<=0){
        // The footing stays exact; only its shading loses the polygon creases.
        if(n[i+1]<.45)continue;
        normalAt(p[i],p[i+2],normal);
        // Where a land shows its stone, the edge of a step stays an edge.
        const even=land?.bare?lerp(.24,.72,smoothstep(n[i]*normal.x+n[i+1]*normal.y+n[i+2]*normal.z,.86,.97)):.72;
        const a=lerp(n[i],normal.x,even),b=lerp(n[i+1],normal.y,even),c=lerp(n[i+2],normal.z,even),l=Math.hypot(a,b,c)||1;
        n[i]=a/l;n[i+1]=b/l;n[i+2]=c/l;
        continue;
      }
      const y=lerp(p[i+1],at(soft,p[i],p[i+2]),w);
      p[i+1]=y;
      normalAt(p[i],p[i+2],normal);
      const k=smoothstep(w,0,.35),a=lerp(n[i],normal.x,k),b=lerp(n[i+1],normal.y,k),c=lerp(n[i+2],normal.z,k),l=Math.hypot(a,b,c)||1;
      n[i]=a/l;n[i+1]=b/l;n[i+2]=c/l;
    }
    return {...finish,positions:p,normals:n};
  }

  // One world-space paint map: trodden soil, bare rock, damp banks, open sky.
  const maskStep=.12,mw=Math.round(W/maskStep),mh=Math.round(H/maskStep);
  const mask=new Uint8Array(mw*mh*4);
  // Where feet and wheels actually go: distance to the walked line, the way
  // across it, and whether carts used it. Ruts are read from this, not painted.
  const laneStep=.24,lw=Math.round(W/laneStep),lh=Math.round(H/laneStep);
  const lane=new Uint8Array(lw*lh*4),laneRow=new Float32Array(lw*lh).fill(9);
  function* wear(){
    for(let k=0;k<lane.length;k+=4){lane[k]=255;lane[k+1]=lane[k+2]=128;lane[k+3]=0;}
    // The chute's poles lie in ruts of their own, wherever nobody crosses them.
    for(const line of [...ways,...chutes]){
      const wheels=opening||land.carts.includes(ways.indexOf(line));
      const poles=chutes.includes(line)?.62/.75:1,sway=poles<1?0:.42;
      let last=line.length;
      if(line===PASS.route&&bridge)last=line.reduce((best,p,i)=>Math.hypot(p[0]-bridge[0],p[1]-bridge[1])<Math.hypot(line[best][0]-bridge[0],line[best][1]-bridge[1])?i:best,0);
      for(let i=1;i<line.length;i++){
        yield;
        const [ax,ay]=line[i-1],[bx,by]=line[i],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,cart=wheels&&(i<=last||poles<1)?1:0;
        const i0=Math.max(0,Math.floor((Math.min(ax,bx)-3.2-ox)/laneStep)),i1=Math.min(lw-1,Math.ceil((Math.max(ax,bx)+3.2-ox)/laneStep));
        const j0=Math.max(0,Math.floor((Math.min(ay,by)-3.2-oy)/laneStep)),j1=Math.min(lh-1,Math.ceil((Math.max(ay,by)+3.2-oy)/laneStep));
        for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){
          // The line wanders a hand's breadth, as feet do.
          const px=ox+(k+.5)*laneStep,py=oy+(j+.5)*laneStep,x=px+(noise(px*.7,py*.7,31)-.5)*sway,y=py+(noise(px*.7,py*.7,33)-.5)*sway;
          const t=clamp(((x-ax)*dx+(y-ay)*dy)/l,0,1),u=x-ax-dx*t,v=y-ay-dy*t,d=Math.hypot(u,v)*poles,c=j*lw+k;
          if(poles<1&&(laneRow[c]<1.3||d>1.2))continue;
          if(d>=laneRow[c]||d>laneReach)continue;
          laneRow[c]=d;lane[c*4]=d/laneReach*255;lane[c*4+1]=128+u/(d||1)*127;lane[c*4+2]=128+v/(d||1)*127;
          lane[c*4+3]=255*cart*(yard?smoothstep(Math.hypot(px-yard.x,py-yard.y),yard.radius,yard.radius+5):1);
        }
      }
    }
  }
  // A wood lays its own floor: how much of it lies here, from every trunk that drops needles or leaves on the
  // ground round it. Crowns lean and the wind sorts, so no tree keeps a round of its own.
  function* litter(){
    const sum=new Float32Array(nx*ny);
    for(const p of packet.placements??[]){
      const pine=/^(pine_|naru-pine|act1-fir)/.test(p.asset);if(!pine&&!broadleaf.test(p.asset))continue;
      const size=typeof p.scale==='number'?p.scale:1,reach=(pine?5.2:5.8)*size+1,i0=Math.max(0,Math.ceil((p.x-reach-ox)/step)),i1=Math.min(nx-1,Math.floor((p.x+reach-ox)/step)),j0=Math.max(0,Math.ceil((p.y-reach-oy)/step)),j1=Math.min(ny-1,Math.floor((p.y+reach-oy)/step));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(ox+i*step-p.x,oy+j*step-p.y)/reach;if(d<1)sum[j*nx+i]+=(1-d*d)**2*(.55+.45*size);}
    }
    yield;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      if(!i&&!(j&15))yield;
      const x=ox+i*step,y=oy+j*step,wx=(fbm(x*.31+5,y*.31,3,301)-.5)*4.2,wy=(fbm(x*.31,y*.31+7,3,307)-.5)*4.2;
      const lies=at(sum,x+wx,y+wy)*.66+at(sum,x,y)*.34;
      grove[j*nx+i]=255*clamp((1-Math.exp(-1.5*lies))*(.72+.56*fbm(x*.13-3,y*.13+9,3,311)),0,1);
    }
    groveTexture.needsUpdate=true;
  }
  const channel=(x,y,c)=>{const i=clamp(((x-ox)/maskStep)|0,0,mw-1),j=clamp(((y-oy)/maskStep)|0,0,mh-1);return mask[(j*mw+i)*4+c]/255;};
  function* paint(finish){
    const codes=finish.paint,code=(i,j)=>{const k=clamp(j,0,height-1)*width+clamp(i,0,width-1);return codes[k*4];};
    // Smooth cell classes before the noise warp cuts a natural edge into them.
    const soil=new Float32Array(width*height),stone=new Float32Array(width*height);
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      const c=code(i,j);soil[j*width+i]=c===2||c===3?1:c===7?.45:0;stone[j*width+i]=c===4||c===5||c===6||c===8?1:0;
    }
    // Same 1:2:1 kernel and edge replication, with row offsets shared
    // across taps. Keep double intermediates until the final float store.
    const soften=field=>{
      const out=new Float32Array(field.length);
      for(let j=0;j<height;j++){
        const mid=j*width,up=Math.max(0,mid-width),down=Math.min(field.length-width,mid+width);
        for(let i=0;i<width;i++){
          const l=Math.max(0,i-1),r=Math.min(width-1,i+1);
          out[mid+i]=(field[up+l]+2*field[up+i]+field[up+r]+
            2*field[mid+l]+4*field[mid+i]+2*field[mid+r]+
            field[down+l]+2*field[down+i]+field[down+r])/16;
        }
      }
      return out;
    };
    yield;
    const soilSoft=soften(soil),stoneSoft=soften(stone);
    const sample=(field,x,y)=>{const u=clamp((x-ox)/cell-.5,0,width-1.001),v=clamp((y-oy)/cell-.5,0,height-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*width+i;
      return lerp(lerp(field[k],field[k+1],f),lerp(field[k+width],field[k+width+1],f),g);};
    // Water proximity on the coarse grid.
    const wet=new Float32Array(nx*ny).fill(-Infinity);
    if(packet.surfaces.water?.length)raster(packet.surfaces.water,null,wet);
    yield;
    const damp=new Float32Array(nx*ny);
    // Visit each wet source once. The inverse stencil computes the same
    // maximum; dry cells far from shore need no 9x9 search.
    const falloff=Array.from({length:81},(_,n)=>1-Math.hypot(n%9-4,Math.floor(n/9)-4)*step/1.9);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const level=wet[j*nx+i];if(level===-Infinity)continue;
      for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++){
        const x=i+a,y=j+b;if(x<0||y<0||x>=nx||y>=ny)continue;
        const k=y*nx+x,rise=Math.max(0,raw[k]-level);
        damp[k]=Math.max(damp[k],falloff[(b+4)*9+a+4]*(1-clamp(rise/1.1,0,1)));
      }
    }
    if(grove)yield* litter();
    const shade=new Float32Array(mw*mh).fill(1);
    const cast=(x,y,radius,depth,power=1)=>{
      const r=Math.ceil(radius/maskStep),ci=(x-ox)/maskStep,cj=(y-oy)/maskStep;
      for(let j=Math.max(0,cj-r|0);j<=Math.min(mh-1,cj+r+1);j++)for(let i=Math.max(0,ci-r|0);i<=Math.min(mw-1,ci+r+1);i++){
        const d=Math.hypot(i-ci,j-cj)/r;if(d>=1)continue;
        shade[j*mw+i]*=1-depth*(1-d)**power;
      }
    };
    for(const p of packet.placements??[]){
      const s=typeof p.scale==='number'?p.scale:Array.isArray(p.scale)?Math.max(...p.scale):1;
      if(/^(pine_|naru-pine)/.test(p.asset)){cast(p.x,p.y,1.0*s,.62,1.2);cast(p.x,p.y,3.6*s,.30,.8);}
      else if(/^(rock_|schist|bedrock|erratic|terrace|washstones)/.test(p.asset))cast(p.x,p.y,Math.max(.5,(p.radius??.6)*1.75),.86,.75);
      else if(/^act1-fir/.test(p.asset)){cast(p.x,p.y,1.2*s,.66,1.1);cast(p.x,p.y,3.0*s,.36,.8);}
      else if(broadleaf.test(p.asset)){cast(p.x,p.y,.9*s,.6,1.2);cast(p.x,p.y,3.2*s,.16,.8);}
      else if(/^act1-sasa/.test(p.asset))cast(p.x,p.y,.95*s,.55,.9);
      else if(p.asset==='shrub')cast(p.x,p.y,.8*s,.42,.9);
      else if(/^(jangseung|stone_lantern|seonang|shrine|ruin_gate|grain_cart|cargo|deadfall|cut-log|pass-lamp|log-pile|trap-)/.test(p.asset))cast(p.x,p.y,Math.max(.45,(p.radius??.4)*1.8),.45);
      else if(p.room)cast(p.x,p.y,p.radius*1.6,.5,.8);
    }
    yield;
    if(trodden)yield* wear();
    // Along water the bed is gravel; bedrock shows only where it is steep.
    const moist=blur(damp,.9);
    for(let j=0;j<mh;j++)for(let i=0;i<mw;i++){
      if(!(i&127))yield;
      const x=ox+(i+.5)*maskStep,y=oy+(j+.5)*maskStep,k=(j*mw+i)*4;
      const wx=(fbm(x*.55,y*.55,3,61)-.5)*1.25,wy=(fbm(x*.55+9,y*.55,3,67)-.5)*1.25,edge=(fbm(x*2.1,y*2.1,3,71)-.5)*.42;
      if(trodden){
      const road=at(routeDistance,x+wx*.45,y+wy*.45),home=!yard?W+H:Math.hypot((x-yard.x)*.95+wx,(y-yard.y)*1.15+wy);
      // The line itself is bare. Around it the ground is only worn: turf holds
      // on in islands, more of them the further from where people walk.
      const line=1-smoothstep(road+edge*1.5,.55,1.75),clearing=smoothstep(sample(soilSoft,x+wx*1.3,y+wy*1.3)+edge*1.3,.22,.86);
      const islands=clearing>0?smoothstep(fbm(x*.46+3,y*.46-5,3,77)+edge*.35,.36,.62):0;
      const worn=clearing*(.34+.40*islands+.24*(1-smoothstep(road,1.2,4.2)));
      const bare=Math.max(line,(1-smoothstep(home+edge*3,4.6,8.2))*.97,worn);
      const slide=!opening?0:1-smoothstep(chuteAt(x+wx*.35,y+wy*.35)+edge*1.2,.7,1.55);
      mask[k]=255*clamp(Math.max(bare,slide*.9),0,1);
      mask[k+1]=255*smoothstep(sample(stoneSoft,x+wx,y+wy)+edge,.36,.66)*(1-smoothstep(at(moist,x,y),.01,.07));
      }else{
      mask[k]=255*clamp(smoothstep(sample(soilSoft,x+wx,y+wy)+edge,.34,.72)*.92,0,1);
      mask[k+1]=255*smoothstep(sample(stoneSoft,x+wx,y+wy)+edge,.36,.66);
      }
      mask[k+2]=255*clamp(at(damp,x+wx*.3,y+wy*.3)+edge*.35*(at(damp,x,y)>0?1:0),0,1);
      mask[k+3]=255*clamp(shade[j*mw+i],.12,1);
    }
  }
  const maskTexture=new THREE.DataTexture(mask,mw,mh,THREE.RGBAFormat,THREE.UnsignedByteType);
  maskTexture.minFilter=THREE.LinearMipmapLinearFilter;maskTexture.magFilter=THREE.LinearFilter;maskTexture.generateMipmaps=true;maskTexture.anisotropy=4;
  // Height of the ground as it is seen, for whatever has to sit in it.
  const floorHalf=new Uint16Array(nx*ny),floor=new THREE.DataTexture(floorHalf,nx,ny,THREE.RedFormat,THREE.HalfFloatType);
  floor.minFilter=floor.magFilter=THREE.LinearFilter;
  const laneTexture=new THREE.DataTexture(lane,lw,lh,THREE.RGBAFormat,THREE.UnsignedByteType);
  laneTexture.minFilter=THREE.LinearMipmapLinearFilter;laneTexture.magFilter=THREE.LinearFilter;laneTexture.generateMipmaps=true;laneTexture.anisotropy=4;

  const groveTexture=grove&&new THREE.DataTexture(grove,nx,ny,THREE.RedFormat,THREE.UnsignedByteType);
  if(grove){groveTexture.minFilter=groveTexture.magFilter=THREE.LinearFilter;groveTexture.unpackAlignment=1;}

  const uniforms={...frost,...shore,rbLayers:{value:art.color},rbNormals:{value:art.normal},rbMask:{value:maskTexture},rbLane:{value:laneTexture},...(grove?{rbGrove:{value:groveTexture}}:{}),
    rbArea:{value:new THREE.Vector4(ox,oy,1/W,1/H)},rbYard:{value:new THREE.Vector3(yard?.x??ox-20,yard?.y??oy-20,8)}};
  // `bare`: how much of the moss and litter the flat tops of rock have shed, 0..1.
  const clean=land?.bare??0;
  const material=kind=>{
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,side:kind==='rock'?THREE.DoubleSide:THREE.FrontSide});
    m.name='REBIRTH '+kind;m.userData.rbSolid=true;m.vertexColors=kind==='deck';
    m.customProgramCacheKey=()=>'rebirth-ground-'+kind+(clean?'-bare'+clean:'')+(grove?'-grove':'');
    m.onBeforeCompile=shader=>groundShader(shader,uniforms,kind,clean,!!grove);
    return m;
  };
  // Ring of ground between the map edge and the painted ranges.
  function* ring(beyond=()=>false){
    const xs=[],ys=[],reach=132;
    const axis=(from,to,list)=>{
      for(let d=reach;d>0;d=d>60?d-7:d>24?d-4:d>8?d-2:d-1)list.push(from-d);
      for(let v=from;v<=to+1e-6;v+=cell)list.push(v);
      for(let d=1;d<=reach;d=d>=60?d+7:d>=24?d+4:d>=8?d+2:d+1)list.push(to+d);
    };
    axis(ox,ox+W,xs);axis(oy,oy+H,ys);
    const cols=xs.length,positions=new Float32Array(cols*ys.length*3),indices=[];
    for(const [j,y] of ys.entries())for(const [i,x] of xs.entries()){
      if(!i)yield;
      const k=(j*cols+i)*3,inside=x>ox+1e-4&&x<ox+W-1e-4&&y>oy+1e-4&&y<oy+H-1e-4;
      positions[k]=x;positions[k+1]=inside?0:outer(x,y);positions[k+2]=y;
    }
    for(let j=0;j<ys.length-1;j++)for(let i=0;i<cols-1;i++){
      const cx=(xs[i]+xs[i+1])/2,cy=(ys[j]+ys[j+1])/2;
      if(cx>ox&&cx<ox+W&&cy>oy&&cy<oy+H||beyond(cx,cy))continue;
      const a=j*cols+i,b=a+1,c=a+cols,d=c+1;indices.push(a,c,b,b,c,d);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const normals=new Float32Array(positions.length),normal=new THREE.Vector3();
    for(let i=0;i<positions.length;i+=3){if(!(i%768))yield;normalAt(positions[i],positions[i+2],normal);normals.set([normal.x,normal.y,normal.z],i);}
    g.setAttribute('normal',new THREE.BufferAttribute(normals,3));g.setIndex(indices);
    return g;
  }
  return {shape,*paint(finish){yield* paint(finish);maskTexture.needsUpdate=true;laneTexture.needsUpdate=true;},floor,material,ring,outflow,height:outer,sea:land?.sea??null,normalAt,lift,uniforms,yard,play,
    bounds:[ox,oy,ox+W,oy+H],soil:(x,y)=>channel(x,y,0),stone:(x,y)=>channel(x,y,1),damp:(x,y)=>channel(x,y,2),grove:(x,y)=>grove?at(grove,x,y)/255:0,open:(x,y)=>channel(x,y,3),
    free:(x,y)=>x<ox||y<oy||x>ox+W||y>oy+H?1:at(free,x,y),wild:(x,y)=>x<ox||y<oy||x>ox+W||y>oy+H?1:at(wild,x,y),road:(x,y)=>at(routeDistance,x,y),crop:sownBy(land?.crops,outer),
    textures:[art.color,art.normal,maskTexture,laneTexture,floor,...(grove?[groveTexture]:[])]};
}

// Place, footing and the stacked photographs of every rebuilt ground.
export const layerVertex=source=>'varying vec3 vRbWorld,vRbNormal;\n'+source.replace('#include <project_vertex>',`
    vRbWorld=(modelMatrix*vec4(transformed,1.)).xyz;
    vRbNormal=normalize(mat3(modelMatrix)*objectNormal);
    #include <project_vertex>`);
export const layerGLSL=`
    varying vec3 vRbWorld,vRbNormal;
    uniform mediump sampler2DArray rbLayers,rbNormals;
    uniform sampler2D rbMask,rbLane;
    uniform vec4 rbArea;
    uniform vec3 rbYard;
    uniform vec4 rbFrost;
    vec3 rbN,rbDx,rbDy,rbFacing=vec3(0.);float rbOpen,rbRough;
    struct Patch{vec4 c;vec3 n;};
    Patch rbFlat(float layer,vec2 uv,vec2 dx,vec2 dy,vec3 t,vec3 b,float bump){
      Patch p;
      p.c=textureGrad(rbLayers,vec3(uv,layer),dx,dy);
      vec2 n=textureGrad(rbNormals,vec3(uv,layer),dx,dy).rg*2.-1.;
      p.n=(t*n.x+b*n.y)*bump;
      return p;
    }
    // Two rotated scales hide the repeat without a visible second pattern.
    Patch rbTop(float layer,float scale,float bump,float far_){
      vec2 uv=vRbWorld.xz*scale,dx=rbDx.xz*scale,dy=rbDy.xz*scale;
      Patch p=rbFlat(layer,uv,dx,dy,vec3(1,0,0),vec3(0,0,-1),bump);
      if(far_>.02){
        const mat2 turn=mat2(.809,.588,-.588,.809);
        Patch q=rbFlat(layer,turn*uv*.31,turn*dx*.31,turn*dy*.31,vec3(turn[0].x,0,turn[0].y),vec3(-turn[1].x,0,-turn[1].y),bump);
        p.c=mix(p.c,q.c,far_*.62);p.n=mix(p.n,q.n,far_*.5);
      }
      return p;
    }
    Patch rbFaces(float layer,vec3 w,vec3 q,vec3 dx,vec3 dy,float bump){
      Patch p;p.c=vec4(0.);p.n=vec3(0.);
      if(w.x>.02){Patch a=rbFlat(layer,q.zy,dx.zy,dy.zy,vec3(0,0,1),vec3(0,-1,0),bump);p.c+=a.c*w.x;p.n+=a.n*w.x;}
      if(w.y>.02){Patch a=rbFlat(layer,q.xz,dx.xz,dy.xz,vec3(1,0,0),vec3(0,0,-1),bump);p.c+=a.c*w.y;p.n+=a.n*w.y;}
      if(w.z>.02){Patch a=rbFlat(layer,q.xy,dx.xy,dy.xy,vec3(1,0,0),vec3(0,-1,0),bump);p.c+=a.c*w.z;p.n+=a.n*w.z;}
      return p;
    }
    // A wall shows many repeats side by side, and one crack in the picture would stand in it like the folds of a curtain.
    // The wall is laid out in drifting patches, each with its own piece of the picture; two are read only where they meet.
    Patch rbSides(float layer,float scale,float bump){
      vec3 w=pow(abs(dot(rbFacing,rbFacing)>0.?rbFacing:vRbNormal),vec3(5.));w/=w.x+w.y+w.z;
      vec3 q=vRbWorld*scale,dx=rbDx*scale,dy=rbDy*scale;
      if(scale<.2)return rbFaces(layer,w,q,dx,dy,bump);
      vec2 u=vec2(vRbWorld.x-vRbWorld.z*.83,vRbWorld.y*1.15+vRbWorld.z*.21);
      float at=8.+1.7*sin(u.x*.171+1.1*sin(u.y*.193))+1.3*sin(u.x*.097-u.y*.237+2.)+.8*sin(u.x*.313+u.y*.141+.7*sin(u.x*.11)),n=floor(at),m=smoothstep(.32,.68,at-n);
      const vec3 far_=vec3(.371,.613,.829);
      if(m<.01)return rbFaces(layer,w,q+n*far_,dx,dy,bump);
      Patch b=rbFaces(layer,w,q+(n+1.)*far_,dx,dy,bump);if(m>.99)return b;
      Patch a=rbFaces(layer,w,q+n*far_,dx,dy,bump);
      a.c=mix(a.c,b.c,m);a.n=mix(a.n,b.n,m);return a;
    }
    // Even a maximum-height layer (1.9*w) cannot survive the .24 cut
    // against a minimum-height base (1-w) at w <= .26. Conversely at
    // w >= .74 even the tallest possible base contributes zero.
    #define rbEmpty .26
    #define rbFull .74
    // Late in the year: moss in the hollows, straw on every tip that catches light.
    vec3 rbAutumn(vec4 c,float drift){
      float l=dot(c.rgb,vec3(.32,.56,.12)),tip=smoothstep(.12,.92,c.a*.75+.12+(drift-.5)*.7);
      return mix(vec3(.84,.76,.34),vec3(1.66,1.28,.58),tip)*mix(l,.058,.12)*mix(.60,1.34,c.a);
    }
    vec4 rbStack;vec3 rbTilt;
    void rbLay(Patch p,float weight,float rough){
      // Height-aware blending: pebbles and leaves of the upper layer surface first.
      // Past a weight of .74 (rbFull) nothing of the layers below can show.
      if(weight<=rbEmpty)return;
      float a=weight*(1.+.9*p.c.a),b=(1.-weight)*(1.+.9*rbStack.a);
      float cut=max(a,b)-.24;a=max(a-cut,0.);b=max(b-cut,0.);
      float t=a/(a+b);
      rbStack=mix(rbStack,p.c,t);rbTilt=mix(rbTilt,p.n,t);rbRough=mix(rbRough,rough,t);
    }
  `+shoreGLSL;
// Trees that drop a floor of leaves under themselves.
const broadleaf=/^(act1-(oak|birch|hornbeam|zelkova|alder)|act2-maple|act3-maple-red)/;
function groundShader(shader,uniforms,kind,clean=0,woodland=false){
  filterEnvironmentShadow(shader);
  const shed=k=>clean?`*${(1-k*clean).toFixed(3)}`:'';
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=layerVertex(shader.vertexShader);
  const wooded=woodland&&kind==='ground';
  shader.fragmentShader=layerGLSL+(wooded?'uniform sampler2D rbGrove;\n':'')+shader.fragmentShader
    .replace('#include <map_fragment>',`
    {
      rbN=normalize(vRbNormal)*(gl_FrontFacing?1.:-1.);
      rbDx=dFdx(vRbWorld);rbDy=dFdy(vRbWorld);
      // At the lip of a drop the shared normal looks neither up nor out, and a layer laid along it runs in
      // streaks over both sides. There the face itself says which way it looks; rbFall: it is the drop.
      vec3 rbCut=cross(rbDx,rbDy);float rbFall=0.;
      if(dot(rbCut,rbCut)>0.){
        rbCut=abs(normalize(rbCut));vec3 lean=abs(rbN);
        rbFall=smoothstep(.06,.24,lean.y-rbCut.y);
        rbFacing=mix(lean,rbCut,smoothstep(.04,.16,1.-dot(lean,rbCut)));
      }
      vec2 at=(vRbWorld.xz-rbArea.xy)*rbArea.zw;
      // Earth carried on to a bridge knows its own middle and rim: the map below is water.
      vec4 mask=${kind==='deck'?'vec4(vColor.r,0.,0.,vColor.g)':'texture2D(rbMask,at)'};
      float outside=max(max(-at.x,at.x-1.),max(-at.y,at.y-1.));
      float inMap=1.-smoothstep(0.,.02,outside);
      mask=mix(vec4(0.,0.,0.,.82),mask,inMap);
      float eye=length(vRbWorld-cameraPosition),far_=smoothstep(5.,26.,eye);
      float broad=textureLod(rbLayers,vec3(vRbWorld.xz*.021,4.),2.).a,mid=textureLod(rbLayers,vec3(vRbWorld.zx*.093+.4,6.),2.5).a;
      float slope=1.-rbN.y;
      // Bare rock painted up to the edge of the map does not end there in a line: the outer
      // hills are turf, and it breaks up into them. What is steep is rock on both sides.
      vec2 within=min(at,1.-at)/rbArea.zw;
      mask.g*=smoothstep(1.,9.,min(within.x,within.y)-7.+(mid+broad-1.)*26.);
      rbOpen=mask.a;
      ${kind==='rock'?`
      Patch rock=rbSides(4.,.34,.9);
      Patch large=rbSides(4.,.085,.8);
      rbStack=vec4(rock.c.rgb*mix(vec3(1.),large.c.rgb*6.2,.55),rock.c.a);rbTilt=rock.n+large.n*.7;rbRough=.88;
      if(rbSlate.w>0.)rbStack.rgb=rbFace*mix(.55,1.55,rock.c.a)*mix(.7,1.25,large.c.a);
      float ledge=smoothstep(.34,.80,rbN.y+(rock.c.a-.5)*.45+(broad-.5)*.3)*mix(1.,smoothstep(.40,.60,mid*.6+broad*.4),rbSlate.w);
      ${clean?`ledge*=mix(1.,smoothstep(.50,.66,broad*.55+mid*.45),${clean.toFixed(3)});`:''}
      ledge*=1.-rbFall;
      if(ledge*.85>rbEmpty)rbLay(rbTop(5.,.30,.8,far_),ledge*.85,.95);
      float earth=smoothstep(.80,.97,rbN.y+(rock.c.a-.5)*.2)*smoothstep(.42,.60,mid)*mix(.8,.8*smoothstep(.44,.62,rock.c.a*.5+broad*.5),rbSlate.w)${shed(.62)};
      earth*=1.-rbFall;
      if(earth>rbEmpty)rbLay(rbTop(0.,.62,.7,far_),earth,.96);
      rbOpen=1.;
      `:`
      float turf=smoothstep(.40,.62,broad*.62+mid*.30+(mask.a-.62)*.42);
      float soil=mask.r,bank=smoothstep(.12,.75,mask.b),bare=max(max(mask.g*.96,rbFall),smoothstep(.25,.46,slope+(broad-.5)*.24));
      float leafy=smoothstep(.30,.52,broad*.5+mid*.5),grassy=turf*.92;
      ${wooded?`float grove=mix(.34+.60*smoothstep(.40,.60,broad),texture2D(rbGrove,at).r,inMap);
      float under=smoothstep(.20,.66,grove+(mid-.5)*.55+(broad-.5)*.22);
      // Roots and a hand of needles hold the soil on a slope that would be bare outside the wood.
      bare=mix(bare,max(max(mask.g*.96,rbFall)*smoothstep(.10,.34,slope+(mid-.5)*.22),smoothstep(.36,.60,slope+(broad-.5)*.30)),under);
      grassy*=1.-under;leafy*=1.-under;`:''}
      float above=max(bank,bare);
      vec4 lane=${kind==='deck'?'vec4(vColor.b,.5,.5,0.)':'mix(vec4(1.,.5,.5,0.),texture2D(rbLane,at),inMap)'};
      float cart=lane.a,walk=max(0.,lane.r*${laneReach.toFixed(2)}+mix((mid-.5)*.95+(broad-.5)*.30,(mid-.5)*.16,cart));
      rbStack=vec4(0.,0.,0.,.5);rbTilt=vec3(0.);rbRough=.95;
      if(max(soil,above)<=rbFull){
        if(max(leafy,grassy)<=rbFull){Patch base=rbTop(0.,.62,.75,far_);rbStack=vec4(base.c.rgb*vec3(1.20,1.22,1.20),base.c.a);rbTilt=base.n;}
        ${wooded?`if(under>.02){
          // Black earth, leaves gone brown, and over both the red needles of this year, thickest where nothing stirs them.
          Patch duff=rbTop(3.,.47,.8,far_*.5);
          vec3 loam=mix(vec3(.016,.0118,.0088),vec3(.070,.049,.034),duff.c.a*.65+mid*.35);
          vec3 leaf=rbStack.rgb*vec3(.60,.50,.41);
          float fallen=smoothstep(.36,.60,rbStack.a*.55+broad*.35+(1.-mid)*.25);
          vec3 floorColor=mix(loam,leaf,fallen);
          float bed=smoothstep(.38,.60,mid*.62+grove*.30+(broad-.5)*.4);
          if(bed>.03){
            Patch mat=rbTop(7.,.92,1.1,far_*.4);
            float strand=dot(mat.c.rgb,vec3(.5,.4,.1));
            floorColor=mix(floorColor,mix(vec3(.026,.0155,.0095),vec3(.168,.092,.050),smoothstep(.02,.16,strand)*.7+mat.c.a*.3),bed*.84);
            rbTilt=mix(rbTilt,mat.n,bed*.7);
          }
          rbStack=vec4(mix(rbStack.rgb,floorColor,under),mix(rbStack.a,max(rbStack.a,duff.c.a)*.9,under));
          rbTilt=mix(rbTilt,rbTilt*.7+duff.n*.5,under);
        }`:''}
        if(leafy>rbEmpty&&grassy<=rbFull){Patch litter=rbTop(7.,.36,.6,far_);litter.c.rgb=rbAutumn(litter.c,mid);rbLay(litter,leafy,.94);}
        if(grassy>rbEmpty){Patch sward=rbTop(1.,.42,.8,far_*.6);sward.c.rgb=rbAutumn(sward.c,mid);rbLay(sward,grassy,.93);}
      }
      // What the wind brought and the feet pushed aside lies along the border.
      float rim=smoothstep(.16,.40,soil)*(1.-smoothstep(.50,.80,soil))*smoothstep(.34,.60,mid*.7+broad*.3);
      ${wooded?'rim=max(rim,under*smoothstep(.10,.34,soil)*(1.-smoothstep(.62,.94,soil)));':''}
      if(rim*.72>rbEmpty&&above<=rbFull){Patch fallen=rbTop(0.,.62,.85,far_);fallen.c.rgb*=${wooded?'mix(vec3(1.22,1.20,1.16),vec3(.80,.58,.43),under)':'vec3(1.22,1.20,1.16)'};rbLay(fallen,rim*.72,.95);}
      float rut=0.,pressed=0.;
      if(soil>rbEmpty&&above<=rbFull){
        float swept=1.-smoothstep(rbYard.z*.55,rbYard.z,distance(vRbWorld.xz,rbYard.xy));
        // Two wheel ruts with a stony crown between them; above the bridge one line of feet.
        float side=(walk-.62)/.17,groove=exp(-side*side),foot=exp(-walk*walk/.16);
        rut=mix(foot*.55,groove,cart);
        pressed=mix(1.-smoothstep(.34,.92,walk),smoothstep(.14,.40,walk)*(1.-smoothstep(.86,1.30,walk)),cart);
        Patch trail=rbTop(2.,.40,1.,far_*.35);
        trail.c.rgb*=vec3(1.02,1.02,1.00)*mix(.70,1.22,trail.c.a);
        // Off the line the yards are half grown over: thin straw on dark soil.
        float idle=smoothstep(1.05,2.1,walk)*smoothstep(.36,.54,mid*.6+broad*.4)*(1.-swept);
        if(idle>.04){Patch thin=rbTop(7.,.36,.7,far_*.5);trail.c=mix(trail.c,vec4(rbAutumn(thin.c,mid)*vec3(1.10,.98,.92),thin.c.a),idle*.85);trail.n=mix(trail.n,thin.n,idle);}
        float firm=max(smoothstep(.34,.80,pressed+(.42-trail.c.a)*.85)*mix(smoothstep(.22,.52,mid*.7+broad*.3)*.5+.5,1.,cart),swept*.8);
        if(firm>.02){
          Patch earth=rbTop(3.,.33,.55,far_*.4);
          vec3 pale=mix(earth.c.rgb*vec3(1.26,1.21,1.14)*mix(.70,1.12,earth.c.a),earth.c.rgb*vec3(.94,1.02,1.06),swept);
          trail.c=mix(trail.c,vec4(pale,earth.c.a),firm);trail.n=mix(trail.n,earth.n,firm*.85);
        }
        vec2 off=lane.gb*2.-1.;
        float lean=mix(foot*walk*.50,groove*side*-.34,cart)*soil;
        trail.n+=vec3(off.x,0.,off.y)*lean;
        trail.c.rgb*=1.-.30*rut*cart;
        ${wooded?'trail.c.rgb*=mix(vec3(1.),vec3(.80,.66,.54),under*(1.-pressed*.45));':''}
        rbLay(trail,soil,mix(.92,.80,firm));
      }
      if(bank>rbEmpty&&bare<=rbFull){
        // Fine gravel, and bars of river stone where the current has sorted it.
        Patch bed=rbTop(6.,.46,1.,far_*.5);
        float bar=smoothstep(.44,.60,mid*.7+broad*.3);
        if(bar>.03){Patch cobble=rbTop(2.,.235,1.2,0.);bed.c=mix(bed.c,vec4(cobble.c.rgb*vec3(.62,.70,.80)*mix(.55,1.35,cobble.c.a),cobble.c.a),bar);bed.n=mix(bed.n,cobble.n,bar);}
        rbLay(bed,bank,.62);
      }
      if(bare>rbEmpty){
        Patch rock=rbSides(4.,.34,1.),large=rbSides(4.,.085,.7);
        rock.c.rgb*=mix(vec3(1.),large.c.rgb*6.2,.5)*vec3(1.06,.94,.76);rock.n+=large.n*.6;
        ${wooded?'rock.c.rgb*=mix(vec3(1.),vec3(.66,.66,.66),under);':''}
        rbLay(rock,bare,.86);
        float mossy=bare*smoothstep(.44,.62,broad*.4+mid*.4+rbN.y*.2)*.85${shed(.5)},earth=bare*smoothstep(.86,.98,rbN.y+(rock.c.a-.5)*.12)*.75${shed(.68)};
        // Cushions sit on ledges. A steep face only darkens where water creeps down it: no hard green flakes.
        float sheer=1.-smoothstep(.64,.90,rbN.y);
        if(sheer>.01){
          float run=textureLod(rbLayers,vec3((vRbWorld.x-vRbWorld.z)*.071,vRbWorld.y*.011,6.),1.5).a,film=bare*sheer*smoothstep(.42,.68,broad*.45+mid*.25+run*.34);
          rbStack.rgb*=mix(1.,mix(.66,1.22,rock.c.a)*mix(.80,1.16,large.c.a),bare*sheer);
          rbStack.rgb*=mix(vec3(1.),vec3(.52,.58,.36),film*mix(.95,.45,rock.c.a));rbRough=mix(rbRough,.74,film*.6);
        }
        mossy*=1.-sheer*.92;
        if(mossy>rbEmpty){Patch cushion=rbSides(5.,.27,.9);cushion.c.rgb*=vec3(.86,.78,.60);rbLay(cushion,mossy,.94);}
        ${wooded?'earth=max(earth,bare*under*smoothstep(.62,.86,rbN.y+(rock.c.a-.5)*.3+(mid-.5)*.3)*.92);':''}
        if(earth>rbEmpty){Patch base=rbTop(0.,.62,.75,far_);base.c.rgb*=${wooded?'mix(vec3(1.32),vec3(.60,.48,.38),under)':'1.32'};rbLay(base,earth,.95);}
      }
      // Rain stands only where wheels have cut the clay, and soaks the banks.
      float hollow=rut*cart*soil*smoothstep(.50,.66,mid*.8+(1.-rbStack.a)*.25)*(1.-smoothstep(.03,.10,slope))*(1.-above);
      float wet=max(bank*.80,hollow);
      rbStack.rgb*=mix(vec3(1.),vec3(.50,.47,.45),wet*.85);
      rbRough=mix(rbRough,.46,wet*.8);
      float pool=smoothstep(.55,.90,hollow);
      rbRough=mix(rbRough,.14,pool);rbTilt*=1.-pool*.85;
      `}
      // Broad drift of tone, so no slope is one flat colour.
      rbStack.rgb*=mix(vec3(.64,.67,.72),vec3(1.12,1.04,.92),smoothstep(.28,.72,broad))*mix(.80,1.14,smoothstep(.25,.75,mid));
      if(rbFrost.x>0.){
        // It keeps to the hollows of the grain and leaves where feet go.
        float lie=smoothstep(1.02-rbFrost.x*.72,1.34-rbFrost.x*.62,broad*.46+mid*.40+rbN.y*.34-rbStack.a*.10)*smoothstep(.55,.86,rbN.y)*(1.-.62*smoothstep(.35,.9,mask.r));
        rbStack.rgb=mix(rbStack.rgb,rbFrost.yzw*(.86+.28*rbStack.a),lie);rbTilt*=1.-lie*.6;rbRough=mix(rbRough,.92,lie);
      }
      rbTide(vRbWorld,rbN.y);
      diffuseColor.rgb*=rbStack.rgb;
    }`)
    .replace('#include <color_fragment>',kind==='deck'?'':'#include <color_fragment>')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rbRough+(.5-rbStack.a)*.12,.05,1.);')
    .replace('#include <normal_fragment_maps>',`
      normal=normalize(mat3(viewMatrix)*normalize(rbN+rbTilt));`)
    .replace('#include <aomap_fragment>',`
      float rbCavity=mix(.55,1.,smoothstep(.0,.55,rbStack.a))*mix(.46,1.,rbOpen);
      reflectedLight.indirectDiffuse*=rbCavity;
      reflectedLight.indirectSpecular*=rbCavity;
      // A wet film breaks the moon into threads; it never becomes a mirror of it.
      float rbGlint=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));
      reflectedLight.directSpecular/=1.+rbGlint*1.6;`)
    // Open ground is its own horizon: the screen-space shade is for what stands on it.
    // The inn yard is seen from close by, among walls, and keeps nearly all of it.
    .replace('#include <dithering_fragment>',`gl_FragColor.a=${kind==='rock'?'.7':'mix(.92,.5,smoothstep(rbYard.z*.8,rbYard.z*1.5,distance(vRbWorld.xz,rbYard.xy)))'};`);
}

// Sculpts the coarse collision bodies into weathered granite. The surface
// moves a few centimetres at most, so arrows still land where stone is seen.
export function* sculptRock(positions,amount=()=>.05,edge=()=>.4){
  const triangles=[];
  const p=i=>[positions[i],positions[i+1],positions[i+2]];
  for(let i=0;i<positions.length;i+=9)triangles.push([p(i),p(i+3),p(i+6)]);
  const out=[],middle=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  // Split by edge length alone: neighbours always agree, no cracks open.
  let worked=0;
  while(triangles.length){
    if(!(++worked&1023))yield;
    const [a,b,c]=triangles.pop(),limit=edge(a[0],a[2]);
    const x=length(a,b)>limit,y=length(b,c)>limit,z=length(c,a)>limit;
    if(!x&&!y&&!z){out.push(a,b,c);continue;}
    const ab=x&&middle(a,b),bc=y&&middle(b,c),ca=z&&middle(c,a);
    if(x&&y&&z)triangles.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);
    else if(x&&y)triangles.push([ab,b,bc],[a,ab,bc],[a,bc,c]);
    else if(y&&z)triangles.push([ca,bc,c],[a,b,bc],[a,bc,ca]);
    else if(z&&x)triangles.push([a,ab,ca],[ab,b,c],[ab,c,ca]);
    else if(x)triangles.push([a,ab,c],[ab,b,c]);
    else if(y)triangles.push([a,b,bc],[a,bc,c]);
    else triangles.push([a,b,ca],[ca,b,c]);
  }
  const key=q=>Math.round(q[0]*200)+','+Math.round(q[1]*200)+','+Math.round(q[2]*200);
  const index=new Map(),vertices=[],indices=[];
  for(const q of out){if(!(++worked&1023))yield;const k=key(q);let i=index.get(k);if(i===undefined){i=vertices.length;index.set(k,i);vertices.push(q);}indices.push(i);}
  yield;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));
  geometry.setIndex(indices.filter((_,i,all)=>{const t=i-i%3;return all[t]!==all[t+1]&&all[t+1]!==all[t+2]&&all[t]!==all[t+2];}));
  geometry.computeVertexNormals();
  const at=geometry.attributes.position,n=geometry.attributes.normal;
  for(let i=0;i<at.count;i++){
    if(!(i&255))yield;
    const x=at.getX(i),y=at.getY(i),z=at.getZ(i),a=amount(x,z);
    const plates=Math.abs(2*fbm(x*.9+y*.35,z*.9-y*.55,3,81)-1),grain=fbm(x*3.1+y*1.7,z*3.1-y*2.3,3,85)-.5,crack=Math.max(0,.16-Math.abs(fbm(x*.55+y*.4,z*.55+y*.3,3,91)-.5))/.16;
    const d=a*((plates-.35)*1.5+grain*1.1-crack*1.2);
    at.setXYZ(i,x+n.getX(i)*d,y+n.getY(i)*d,z+n.getZ(i)*d);
  }
  geometry.computeVertexNormals();
  return geometry;
}

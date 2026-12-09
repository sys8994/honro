// HONRO Sodan V7: V6-based bounded continuous facial and groom warp. Exact V6 SHA-256 enforced by CLI.
function tuneV7(bytes) {
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==bytes.length)throw Error('GLB header');
  const jl=dv.getUint32(12,true), bo=28+jl;
  if(dv.getUint32(16,true)!==0x4e4f534a||dv.getUint32(24+jl,true)!==0x004e4942||dv.getUint32(20+jl,true)!==bytes.length-bo)throw Error('GLB chunks');
  let js='';for(let i=20;i<20+jl;i+=8192)js+=String.fromCharCode(...bytes.subarray(i,Math.min(20+jl,i+8192)));
  const d=JSON.parse(js),bin=bytes.slice(bo),b=new DataView(bin.buffer),ps=d.meshes[0].primitives;
  if(d.asset.generator!=='HONRO Sodan V6 original procedural materials'||bytes.length!==2513312||ps.length!==14||d.animations.length!==52||d.skins[0].joints.length!==67)throw Error('Wrong V6 input');
  const s=(x,a,c)=>{let t=Math.max(0,Math.min(1,(x-a)/(c-a)));return t*t*(3-2*t)},g=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
  const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
  const sub=(a,c)=>a.map((v,k)=>v-c[k]);
  const norm=a=>Math.hypot(...a);
  function map(x,y,z,i,k) {
    const a=Math.abs(x),sg=Math.sign(x);let X=x,Y=y,Z=z;
    if(i===13){
      if(k>=882&&k<1025){
        const w=1-s(y,.813,.851); X+=.12*(x+.049)*w;Y+=.011*w;Z+=.010*w;
      }else{
        X*=1-.025*g(y,.938,.075);
        const f=s(z,.04,.10)*g(y,.952,.041)*(1-s(a,.065,.104));
        X+=.013*f;Y+=.008*(x/.075)*f;
        if(k>=596&&k<739){
          X+=.008*g(y,.920,.045)+.006*g(y,.790,.029);Z-=.002*g(y,.883,.054);
        }else if(k>=739&&k<882){
          const w=1-s(y,.845,.937);Y-=.021*w;X-=.007*g(y,.838,.049);Z+=.002*w;
        }else{
          Y+=.010*g(a,.096,.024)*g(z,.025,.045)*g(y,.879,.038);
          Y+=.008*g(x,0,.016)*g(y,.949,.019)*s(z,.105,.128);
        }
      }
    } else {
      const front=s(z,.047,.091),eye=g(y,.8825,.022)*s(a,.006,.019)*(1-s(a,.060,.085))*front;
      Y-=.085*(a-.032)*eye;
      const brow=g(y,.908,.013)*s(a,.013,.022)*(1-s(a,.058,.077))*front;
      Y+=((y-.908)*.09-.0012)*brow;
      const n=g(x,0,.020)*g(y,.849,.015)*s(z,.108,.132);
      Z-=.0085*n;X*=1+.09*n;
      Z-=.0020*g(x,0,.018)*g(y,.866,.014)*s(z,.112,.127);
      const lips=g(y,.817,.014)*g(x,0,.032)*s(z,.075,.112);
      Y+=.13*(y-.817)*lips+.0008*g(a,.008,.007)*lips;
      Z+=.0018*g(y,.816,.005)*g(x,0,.018)*front;
      if(i===1) Z-=.0035*g(y,.817,.015)*s(z,.095,.119);
      const jaw=g(y,.790,.022)*s(z,.047,.098);
      X*=1+.065*jaw*(1-s(a,.040,.068));
      Z-=.0030*jaw*g(x,0,.040);
      const cheek=g(y,.853,.031)*g(a,.066,.029)*s(z,.043,.082);
      X*=1-.037*cheek;Z+=.0014*cheek;
      X*=1-.025*g(y,.938,.075)*s(y,.896,.937);
      const w=s(y,.774,.815); X=x+(X-x)*w;Y=y+(Y-y)*w;Z=z+(Z-z)*w;
    }
    return [X,Y,Z];
  }
  const changed=[],report=[];let maxDelta=0,minDet=1e9;
  function layout(id){let a=d.accessors[id],v=d.bufferViews[a.bufferView];if(a.componentType!==5126||a.type!=='VEC3'||a.sparse)throw Error('position/normal layout');return {a,o:(v.byteOffset||0)+(a.byteOffset||0),stride:v.byteStride||12};}
  function read(l,k){let o=l.o+k*l.stride;return [b.getFloat32(o,true),b.getFloat32(o+4,true),b.getFloat32(o+8,true)];}
  function write(l,k,v){let o=l.o+k*l.stride;for(let j=0;j<3;j++)b.setFloat32(o+4*j,v[j],true);}
  for(let i=1;i<14;i++){
    if(i===12)continue;
    const p=layout(ps[i].attributes.POSITION),n=layout(ps[i].attributes.NORMAL),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let m=0,ct=0;
    for(let k=0;k<p.a.count;k++){
      const v=read(p,k),q=map(...v,i,k),delta=norm(sub(q,v));
      if(delta>1e-9){
        const h=1e-5,J=[];for(let j=0;j<3;j++){let u=v.slice(),t=v.slice();u[j]+=h;t[j]-=h;J.push(sub(map(...u,i,k),map(...t,i,k)).map(a=>a/(2*h)));}
        const co=[cross(J[1],J[2]),cross(J[2],J[0]),cross(J[0],J[1])],det=co[0].reduce((a,c,j)=>a+c*J[0][j],0);minDet=Math.min(minDet,det);if(!Number.isFinite(det)||det<.35)throw Error('deformation fold');
        let nn=read(n,k),nt=[0,1,2].map(j=>co.reduce((a,c,t)=>a+c[j]*nn[t],0));let l=norm(nt);if(l<1e-10)throw Error('normal');write(n,k,nt.map(a=>a/l));write(p,k,q);ct++;m=Math.max(m,delta);maxDelta=Math.max(maxDelta,delta);
      }
      const f=read(p,k);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],f[j]);hi[j]=Math.max(hi[j],f[j]);}
    }
    if(ct){p.a.min=lo;p.a.max=hi;changed.push(ps[i].attributes.POSITION,ps[i].attributes.NORMAL);}
    report.push({primitive:i,changedVertices:ct,maxDisplacement:m});
  }
  d.materials[6].pbrMetallicRoughness.baseColorFactor=[.79,.75,.72,1];
  d.asset.generator='HONRO Sodan V7 face and groom refinement';
  d.asset.extras.adaptation='V6 CC0 Vita-derived geometry and nine independent HONRO images retained; bounded facial/groom warp, no gameplay validation';
  d.meshes[0].name='Sodan V7 | V6 original materials, face and groom refinement';
  const json=JSON.stringify(d),jl2=(json.length+3)&~3,out=new Uint8Array(28+jl2+bin.length),o=new DataView(out.buffer);
  o.setUint32(0,0x46546c67,true);o.setUint32(4,2,true);o.setUint32(8,out.length,true);o.setUint32(12,jl2,true);o.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jl2);for(let i=0;i<json.length;i++){if(json.charCodeAt(i)>127)throw Error('non-ascii metadata');out[20+i]=json.charCodeAt(i);}o.setUint32(20+jl2,bin.length,true);o.setUint32(24+jl2,0x004e4942,true);out.set(bin,28+jl2);
  return {bytes:out,report:{changedAccessorIds:changed,perPrimitive:report,maxDelta,minDet}};
}
module.exports=tuneV7;
if(require.main===module){const fs=require('fs'),crypto=require('crypto');const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('node tune_v7.js INPUT.glb OUTPUT.glb');const b=fs.readFileSync(input);if(crypto.createHash('sha256').update(b).digest('hex')!=='3fff8364882b966e9b55aee581f6feda71b6ba25531f665a217a8ba1a9a80172')throw Error('Exact V6 required');const result=tuneV7(new Uint8Array(b));fs.writeFileSync(output,result.bytes);console.log(JSON.stringify(result.report,null,2));}

import {displayScale,gourdMouth,stakePivot} from '../src/world3d-vfx-scale.mjs';
import {mkdir,writeFile} from 'node:fs/promises';

// Editable metre-scale profiles. Mesh coordinates are already Three/glTF Y-up.
const output=new URL('../assets/projectiles/vfx1/',import.meta.url);
const tau=Math.PI*2;
const srgb=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const color=(hex,k=1,a=1)=>[srgb(((hex>>16)&255)/255)*k,srgb(((hex>>8)&255)/255)*k,srgb((hex&255)/255)*k,a];
const palette={
  wood:0x997253, grain:0x6d4e37, iron:0xc7c9bf, feather:0xd8ccb0,
  gourd:0xb28755, gourdLight:0xc7a671, paper:0xd9c59a, ink:0x68543e,
  cloth:0xb2a1b4, fold:0x736078, veil:0xd1bcce, face:0x2f2335,
};
const mat=(name,roughness,metallic=0,extra={})=>({
  name,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:metallic,roughnessFactor:roughness},...extra
});
const materials=[mat('Pigmented surfaces',.76),mat('Dyed binding',.91),mat('Forged point',.55,.32),
  mat('Trailing silk',.86,0,{alphaMode:'BLEND',doubleSided:true,emissiveFactor:[.025,.014,.031]}),
  mat('Dyed thread inside the hood',.96,0,{emissiveFactor:[.085,.032,.064],doubleSided:true})];
const models=new Map();
let parts;
function model(name,build,shadowRole='surface'){
  parts=new Map();build();models.set(name,{parts,shadowRole});
}
function tri(a,b,c,tint,material=0,normals){
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...n);
  if(length<1e-10)return;
  const data=parts.get(material)??{vertices:[],normals:[],colors:[]};
  data.vertices.push(...a,...b,...c);
  data.normals.push(...(normals?.flat()??Array.from({length:3},()=>n.map(x=>x/length)).flat()));
  for(const [i] of [a,b,c].entries())data.colors.push(...(Array.isArray(tint[0])?tint[i]:tint));
  parts.set(material,data);
}
function quad(a,b,c,d,tints,material=0,normals){
  const varying=Array.isArray(tints[0]);
  tri(a,b,c,varying?tints.slice(0,3):tints,material,normals?.slice(0,3));
  tri(a,c,d,varying?[tints[0],tints[2],tints[3]]:tints,material,normals&&[normals[0],normals[2],normals[3]]);
}
function lath(profile,sides,pigment,{material=0,smooth=false,deform=(r,y,t)=>[r*Math.cos(t),y,r*Math.sin(t)]}={}){
  const rings=profile.map(([radius,y],i)=>Array.from({length:sides},(_,j)=>{
    const angle=tau*j/sides,p=deform(radius,y,angle,i);
    const before=profile[Math.max(0,i-1)],after=profile[Math.min(profile.length-1,i+1)];
    const dy=after[1]-before[1],dr=after[0]-before[0],slope=Math.hypot(dy,dr)||1;
    return {p,n:[Math.cos(angle)*dy/slope,-dr/slope,Math.sin(angle)*dy/slope],c:pigment(i,j,angle)};
  }));
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const a=rings[i-1][j],b=rings[i][j],c=rings[i][(j+1)%sides],d=rings[i-1][(j+1)%sides];
    quad(a.p,b.p,c.p,d.p,[a.c,b.c,c.c,d.c],material,smooth?[a.n,b.n,c.n,d.n]:undefined);
  }
}
const fixed=(c,k=1)=>()=>color(c,k);
function arrow(name,length,shaft,span,tip){
  model(name,()=>{
    lath([[0,-length],[shaft*.84,-length],[shaft,-length*.75],[shaft,-tip*.64],[0,-tip*.64]],
      6,(i,j)=>color(palette.wood,.75+.07*((j+i)%5)));
    lath([[0,-tip],[shaft*.94,-tip],[span*.55,-tip*.68],[span,-tip*.48],[0,0]],4,
      (i,j)=>color(palette.iron,.70+.11*(j%4)),{material:2,
        deform:(r,y,t)=>[Math.cos(t)*r,y,Math.sin(t)*r*.63]});
    for(const height of [-length*.94,-length*.72,-tip*.91]){
      lath([[shaft,height],[shaft*1.12,height+.009],[shaft,height+.018]],6,fixed(palette.grain));
    }
    const w=span*(name==='arc'?2.55:1.9);
    for(let j=0;j<3;j++){
      const u=j*tau/3,o=(r,y,s=0)=>[Math.cos(u)*r-Math.sin(u)*s,y,Math.sin(u)*r+Math.cos(u)*s];
      const a=o(shaft,-length*.96),b=o(w*.90,-length*.94),c=o(w,-length*.87),d=o(w*.53,-length*.77),e=o(shaft,-length*.72);
      for(const [x,y,z] of [[a,b,c],[a,c,d],[a,d,e]]){
        const edge=color(palette.feather,j===1?.73:1);
        tri(x,y,z,edge);tri(z,y,x,color(palette.feather,.78));
      }
    }
  });
}
arrow('precision',.91,.016,.040,.17);
arrow('arc',.78,.020,.048,.145);
arrow('heavy',.86,.030,.067,.216);

model('gourd',()=>{
  lath([[0,-.253],[.088,-.247],[.160,-.212],[.211,-.151],[.222,-.080],[.199,-.012],
    [.143,.033],[.091,.066],[.100,.107],[.139,.151],[.141,.199],[.101,.234],[.062,.255],[.052,.285],[0,.287]],
    12,(i,j,t)=>color(i%4===2?palette.gourdLight:palette.gourd,.85+.11*Math.cos(t*3+i*.42)+.07*Math.sin(t+i)),
    {smooth:true,deform:(r,y,t,i)=>{
      const radius=r*(1+.067*Math.cos(t*3+i*.48)+.038*Math.sin(t*5+i*.19));
      return [radius*Math.cos(t)+.025*Math.sin(y*6),y,radius*Math.sin(t)*.92+.014*Math.sin(y*8)];
    }});
  lath([[0,.263],[.052,.263],[.054,.289],[.047,.32],[.035,.329],[0,.329]],8,fixed(palette.grain));
  lath([[.091,.051],[.109,.061],[.114,.077],[.093,.093]],10,fixed(0xffffff),{material:1});
  const a=[.086,.07,.065],b=[.135,.027,.118],c=[.112,-.084,.163],d=[.084,-.071,.166],e=[.108,.032,.125];
  quad(a,b,c,d,color(0xffffff),1);tri(a,d,e,color(0xffffff),1);
  tri(c,b,d,color(0xffffff,.76),1);tri(d,a,e,color(0xffffff,.85),1);
  const paper=[[-.032,.038,.126],[.071,.044,.137],[.083,-.082,.185],[-.012,-.095,.188],[-.021,-.036,.167]];
  tri(paper[0],paper[4],paper[1],color(palette.paper));
  quad(paper[1],paper[4],paper[3],paper[2],color(palette.paper,.92));
  quad([.014,-.010,.153],[.049,-.010,.158],[.048,-.021,.166],[.014,-.019,.159],color(palette.ink));
});

model('stake',()=>{
  lath([[0,0],[.068,.16],[.059,.55],[.066,.70],[.044,.766],[.030,.80],[0,.803]],7,
    (i,j)=>color(i<2?palette.grain:palette.wood,.59+.085*(j%5)));
  for(const h of [.52,.635])
    lath([[.061,h],[.077,h+.012],[.077,h+.040],[.063,h+.050]],8,fixed(0xffffff),{material:1});
  const a=[-.082,.663,.072],b=[.083,.649,.072],c=[.101,.424,.087],d=[-.057,.449,.103],e=[-.005,.548,.109];
  for(const [x,y,z] of [[a,e,b],[b,e,c],[c,e,d],[d,e,a]]){
    tri(x,y,z,color(palette.paper));tri(z,y,x,color(palette.paper,.83));
  }
  quad([-.029,.605,.09],[.043,.599,.090],[.050,.585,.098],[-.025,.590,.098],color(palette.ink));
  quad([-.003,.576,.11],[.019,.577,.11],[.028,.484,.104],[.011,.475,.104],color(palette.ink));
});
model('charm',()=>{
  const paper=[[-.080,.170,.026],[.064,.176,.039],[.090,.048,-.009],[.071,-.155,.025],[-.079,-.169,.023],[-.097,-.046,-.018],[0,.034,.012],[.012,-.087,.006]];
  for(const [i,j,k] of [[0,6,1],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[4,7,5],[5,7,6],[5,6,0]]){
    tri(paper[i],paper[j],paper[k],color(palette.paper,1+.06*(i%3)));
    tri(paper[k],paper[j],paper[i],color(palette.paper,.82));
  }
  const ink=color(0x573447);
  quad([-.051,.099,.036],[.052,.108,.034],[.045,.084,.029],[-.043,.082,.032],ink);
  quad([-.016,.141,.042],[.007,.147,.040],[.042,-.013,.016],[.006,-.039,.017],ink);
  tri([-.036,.057,.021],[-.002,.064,.022],[-.051,-.058,.013],ink);
  tri([.008,-.032,.014],[.043,-.016,.022],[.067,-.097,.020],color(0xa26447));
});
model('spirit',()=>{
  const profile=[[.016,-.26],[.122,-.153],[.172,-.033],[.156,.055],[.117,.160],[.090,.233]];
  lath(profile,11,(i,j,t)=>color(j%4===1?palette.fold:palette.cloth,.91+.12*Math.sin(t*3+i*.55)),
    {smooth:true,deform:(r,y,t,i)=>[
      r*Math.cos(t)*(1+.17*Math.sin(t*3+i*.6)),y+Math.sin(t*2+i*.9)*(.023+.008*(i%2)),
      r*Math.sin(t)*.78+(y+.2)*.11
    ]});
  lath([[0,.18],[.068,.196],[.087,.216],[.064,.224],[0,.229]],9,
    (i,j)=>color(palette.face,.63+.18*(j%3)),{deform:(r,y,t)=>[r*Math.cos(t),y,r*Math.sin(t)*.75+.047]});
  tri([-.057,.225,.062],[-.031,.229,.072],[-.024,.225,.060],color(0xc49b91),4);
  tri([.024,.225,.060],[.034,.229,.072],[.058,.226,.059],color(0xaa7e8a),4);
  for(let j=0;j<3;j++){
    const n=j*tau/3,side=Math.cos(n),z=Math.sin(n);
    const q=(r,y,a)=>[r*side+a*z,y,r*z-a*side];
    const a=q(.135,-.055,-.058),b=q(.145,-.050,.055),c=q(.102,-.23,.040),d=q(.088,-.26,-.047);
    const e=q(.061,-.43,.049),f=q(.042,-.46,.004),g=q(.068,-.38,-.046);
    const c0=color(palette.veil,1,.83),c1=color(palette.cloth,.84,.51),c2=color(palette.veil,.88,0);
    quad(a,b,c,d,[c0,c0,c1,c1],3);tri(d,c,f,[c1,c1,c2],3);tri(c,e,f,[c1,c2,c2],3);tri(d,f,g,[c1,c2,c2],3);
  }
},'none');
model('wave',()=>{
  const mist=color(0xb9cbbf,1,.10),crest=color(0xe4e9db,1,.78),mid=color(0xd4e0d4,1,.28);
  for(let layer=0;layer<3;layer++){
    const band=[];
    for(let j=0;j<=12;j++){
      const a=(j/12-.5)*Math.PI*1.6,profile=Math.sin(Math.PI*j/12),r=.32-layer*.060;
      const x=Math.cos(a)*r,z=Math.sin(a)*r*.64,axial=-(1-profile)*.26-layer*.097;
      band.push([[x*1.17,axial-.13,z*1.17],[x,axial,z],[x*.62,axial-.07,z*.62],profile]);
    }
    for(let j=1;j<band.length;j++){
      const [a,b,c,t]=band[j-1],[d,e,f,u]=band[j];
      const tint=(base,value)=>[...base.slice(0,3),base[3]*value*(1-layer*.19)];
      quad(a,b,e,d,[tint(mist,t),tint(crest,t),tint(crest,u),tint(mist,u)],3);
      quad(b,c,f,e,[tint(crest,t),tint(mid,t),tint(mid,u),tint(crest,u)],3);
    }
  }
},'none');

const doc={asset:{version:'2.0',generator:'HONRO metre-scale projectile profiles'},scene:0,scenes:[{nodes:[]}],
  nodes:[],meshes:[],materials,accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
const payload=[];
let offset=0;
function attribute(values,width,bounds=false) {
  const bytes=Buffer.alloc(values.length*4);
  let min=new Array(width).fill(Infinity),max=new Array(width).fill(-Infinity);
  values.forEach((x,i)=>{
    bytes.writeFloatLE(x,i*4);
    if(bounds){const j=i%width;min[j]=Math.min(min[j],Math.fround(x));max[j]=Math.max(max[j],Math.fround(x));}
  });
  payload.push(bytes);
  const bufferView=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962})-1;offset+=bytes.length;
  return doc.accessors.push({bufferView,componentType:5126,count:values.length/width,type:'VEC'+width,...(bounds?{min,max}:{})})-1;
}
const manifest={axis:'Three Y-up, metres',pivots:{arrowTip:[0,0,0],gourdCentre:[0,0,0],gourdEmission:gourdMouth,
  stakeFoot:[0,0,0],stakeFlight:stakePivot},displayScale,models:{}};
for(const [name,{parts,shadowRole}] of models){
  const primitives=[];
  let triangles=0;
  for(const [material,part] of parts){
    triangles+=part.vertices.length/9;
    primitives.push({material,attributes:{POSITION:attribute(part.vertices,3,true),NORMAL:attribute(part.normals,3),COLOR_0:attribute(part.colors,4)}});
  }
  const mesh=doc.meshes.push({name,primitives})-1;
  doc.scenes[0].nodes.push(doc.nodes.push({name,mesh,extras:{shadowRole}})-1);
  manifest.models[name]={triangles,primitives:primitives.length};
}
doc.buffers[0].byteLength=offset;
const json=Buffer.from(JSON.stringify(doc),'utf8');
const padded=Buffer.alloc(Math.ceil(json.length/4)*4,0x20);json.copy(padded);
const header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+padded.length+offset,8);
header.writeUInt32LE(padded.length,12);header.write('JSON',16);
binHeader.writeUInt32LE(offset,0);binHeader.write('BIN\0',4);
await mkdir(output,{recursive:true});
await writeFile(new URL('projectiles.glb',output),Buffer.concat([header,padded,binHeader,...payload]));
await writeFile(new URL('models.json',output),JSON.stringify(manifest,null,2)+'\n');
console.log(manifest.models);

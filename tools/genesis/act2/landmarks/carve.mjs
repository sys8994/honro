// One implicit form to one textured part: mesh, thin, settle, unwrap, bake.
import {Band,clamp,mesh} from './field.mjs';
import {chips,gradient,paint,pictures,thin,unwrap} from './bake.mjs';
export async function carve({field,rough=field,skin,name,material='RB_rock_'+name,lo,hi,pitch,least=300,region,budget,error=.02,size=1024,pad=4,weight=()=>1,split=()=>0,e=.02,soft=.08,reach=4,cavity=.7,rays=24,low=size/2,snap=.12,grid=pitch*2,quality=86,bumpQuality=88,ormSize=512,looks={}}){
  const raw=chips(mesh(field,lo,hi,pitch),least),shape=unwrap(thin(raw,region,budget,{error}),{size,pad,weight,split}),g=[0,0,0],p=shape.position;
  const seen=new Map();for(let i=0;i<p.length;i+=3){ // back onto the surface; twins move alike
    const key=p[i]+','+p[i+1]+','+p[i+2];let q=seen.get(key);if(!q){gradient(field,p[i],p[i+1],p[i+2],soft*.7,g);const d=clamp(field(p[i],p[i+1],p[i+2]),-pitch,pitch)*.8;seen.set(key,q=[p[i]-g[0]*d,p[i+1]-g[1]*d,p[i+2]-g[2]*d]);}p[i]=q[0];p[i+1]=q[1];p[i+2]=q[2];}
  shape.normal=new Float32Array(p.length);for(let i=0;i<p.length;i+=3){gradient(field,p[i],p[i+1],p[i+2],soft,g);shape.normal.set(g,i);}
  const band=new Band(field,lo.map(v=>v-.5),hi.map(v=>v+.5),grid);
  const art=paint(shape,{size,field:rough,band,reach,paint:skin,e,snap,rays,low,cavity});
  const images=await pictures(art,{name,quality,bumpQuality,ormSize});
  console.log('  '+name,Object.values(images).map(v=>(v.length/1e3|0)+' kB').join(' '));
  return {part:[material,{position:p,normal:shape.normal,uv:shape.uv,index:shape.index}],images,materials:{[material]:{map:name+'_color',normal:name+'_normal',orm:name+'_orm',bump:1,occlusion:.9,...looks}}};
}

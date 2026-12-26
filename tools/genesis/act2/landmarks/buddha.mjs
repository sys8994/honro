// act2-buddha: a cliff-carved seated Buddha, 28 m from knee to knee.
import {Band,abs,clamp,fbm,lerp,max,min,mesh,noise,step} from './field.mjs';
import {chips,divide,gradient,paint,pictures,thin,unwrap} from './bake.mjs';
import * as B from './buddha-form.mjs';
import {crackAlong,figure} from './buddha-form.mjs';
import {three,tile} from './stone.mjs';
import {writeGLB} from './glb.mjs';

const colour=await tile('topview/assets/rebirth/terrain/4a.webp',80),wide=await tile('topview/assets/rebirth/terrain/4a.webp',200),relief=await tile('topview/assets/rebirth/terrain/4b.webp',220,false);
const isHead=(x,y,z)=>{const h=B.toHead(x,y,z);return h[1]>-4.3&&Math.hypot(h[0],h[1]-1,h[2]+.6)<6.4&&h[2]>-3;};

export async function buildBuddha(out,{pitch=.1,size=2048,share=1}={}){
  console.time('buddha');
  let raw=chips(mesh(B.form,[-21,-2.4,-6],[21,40.6,12.6],pitch),400);
  console.log('  raw',raw.index.length/3);console.timeLog('buddha');
  const region=(x,y,z)=>{
    if(y<-2.2||z<-5.2)return null;B.form(x,y,z);const f=figure>.5;
    return isHead(x,y,z)&&f?'head':f&&(y<9.2||x>3&&y<13)?'lap':f?'torso':y<2.3&&z>1.5?'seat':'cliff';
  };
  const low=thin(raw,region,{head:13500*share,lap:15000*share,torso:10500*share,seat:3200*share,cliff:14500*share},{error:.02});
  // Thinning rounds; settle every vertex back on the carved surface.
  const g=[0,0,0];for(let i=0;i<low.position.length;i+=3){const p=low.position;gradient(B.form,p[i],p[i+1],p[i+2],.08,g);const d=clamp(B.form(p[i],p[i+1],p[i+2]),-.12,.12)*.8;for(let k=0;k<3;k++)p[i+k]-=g[k]*d;}
  const carved=(x,y,z)=>{B.form(x,y,z);return figure>.5;};
  const [body,rock]=divide(low,(x,y,z)=>carved(x,y,z)?0:1);
  const shapes=[
    unwrap(body,{size,pad:4,weight:(x,y,z)=>isHead(x,y,z)?1.7:1,split:(x,y,z)=>isHead(x,y,z)?1:y<9?2:3}),
    unwrap(rock,{size:size/2,pad:4,split:(x,y)=>Math.floor((x+24)/12)+8*Math.floor((y+4)/12)})];
  for(const s of shapes){s.normal=new Float32Array(s.position.length);for(let i=0;i<s.normal.length;i+=3){gradient(B.form,s.position[i],s.position[i+1],s.position[i+2],.12,g);s.normal.set(g,i);}}
  console.timeLog('buddha');
  const band=new Band(B.form,[-22,-3,-6.5],[22,41,14],.2);console.timeLog('buddha');
  // What the chisel and the frost left, too small for the mesh.
  const rough=(x,y,z)=>{
    const d=B.form(x,y,z);if(d>.5||d<-.5)return d;const f=figure;
    let h=(relief(x*.085+z*.03,-y*.085+z*.05,2)-.5)*lerp(.34,.07,f)+(fbm(x*2.1,y*2.1,z*2.1,3)-.5)*lerp(.10,.035,f);
    if(f>.3){ // slanting rows of the point, nearly weathered out
      const u=x*.62+y*.78+z*.2,v=y*.62-x*.78+z*.35,row=Math.floor(v*3.4),s=noise(u*2.6+row*7.3,row*1.7,2);
      h+=f*.022*(s-.5)*step(noise(x*.4,y*.4,z*.4),.35,.6);
    }
    return d-h;
  };
  const skin=(p,n,open,cav)=>{
    const [x,y,z]=p;B.form(x,y,z);const f=figure,c=B.crackAt(x,y),al=crackAlong,big=fbm(x*.16,y*.16,z*.16+3,3),mid=fbm(x*.7,y*.7,z*.7,3);
    const col=[0,0,0];for(let k=0;k<3;k++)col[k]=three(colour,x,y,z,...n,.34,k)*lerp(1,three(wide,x+7,y,z,...n,.085,k)*7,.55);
    const grey=(col[0]+col[1]+col[2])/3;
    // Raw cliff: brown-grey, iron in patches. Carving: rubbed paler and evener.
    const iron=step(big,.50,.68)*.5;
    for(let k=0;k<3;k++){
      const cliff=lerp(grey,col[k],.6)*lerp(1,[1.32,.90,.58][k],iron)*(.50+.62*mid);
      const carved=(lerp(grey,col[k],.5)*.62+[.076,.071,.060][k])*(.50+.42*mid+.55*big);
      col[k]=lerp(cliff,carved,f);
    }
    const over=(rgb,a)=>{for(let k=0;k<3;k++)col[k]=lerp(col[k],rgb[k],a);};
    let wet=.93;
    // Dust on what lies flat.
    over([.128,.112,.088],step(n[1],.62,.95)*(.35+.4*mid));
    // Water has come down the same ways for a thousand years.
    const steep=1-step(abs(n[1]),.55,.9),run=noise(x*1.25+noise(x*.6,y*.12,1)*1.3,y*.045,z*.9),run2=noise(x*3.1,y*.07+3,z*2);
    const source=step(y,6,26)*(.35+.65*step(x,-3.5,4.5))+.4*(1-f);
    const broad=step(noise(x*.42+noise(x*.3,y*.08,5)*.8,y*.022+1,z*.35),.46,.66),dark=steep*clamp(step(run*.75+run2*.25,.44,.60)*clamp(source*1.15)*.8+broad*(.45+.6*run)*clamp(source*1.5));
    over([.026,.027,.029],dark*.84);wet=lerp(wet,.62,dark*.7);
    const pale=steep*step(noise(x*1.9+5,y*.05,z*1.4),.64,.80)*step(run2,.35,.6)*.42;over([.235,.225,.195],pale);
    // Lichen, in discs, on the weather side.
    over([.165,.172,.128],step(noise(x*1.6,y*1.6,z*1.6)*.7+noise(x*5,y*5,z*5)*.3,.66,.72)*step(big,.42,.62)*step(y,5,9)*.55);
    // The crack: rust at its lips, lime where it weeps.
    if(z>-1&&y>9){const a=abs(c),w=noise(x*2.2,y*.5,7);over([.150,.078,.040],Math.exp(-a*a/.12)*.45);over([.285,.272,.235],step(a,.75+.5*w,.12)*step(w,.38,.62)*.55);if(a<.13)over([.012,.011,.010],.85);}
    // Last breath of cinnabar on the lips and in the folds the rain never reached.
    if(isHead(x,y,z)){const h=B.toHead(x,y,z),lip=step(abs(h[1]+2.32),.34,.20)*step(abs(h[0]),1.05,.7)*(h[2]>1.9?1:0);over([.150,.070,.052],lip*(.20+.45*step(mid,.42,.62)));}
    else if(f>.5&&y>9&&z>0)over([.135,.070,.050],(1-step(cav,.45,.85))*step(mid,.46,.62)*.38);
    // Damp foot of the rock.
    const damp=step(y+mid*2,4.2,.2);for(let k=0;k<3;k++)col[k]*=lerp(1,.58,damp);wet=lerp(wet,.66,damp*.8);
    over([.052,.060,.034],damp*step(mid,.50,.66)*step(n[1],-.1,.6)*.6);
    const shade=lerp(.42,1,Math.pow(cav,1.1))*lerp(.66,1,open);for(let k=0;k<3;k++)col[k]*=shade*1.10;
    return [col[0],col[1],col[2],wet];
  };
  const images={},parts=new Map(),materials={};
  for(const [i,name] of ['buddha','cliff'].entries()){
    const s=shapes[i],k=size/(i?2:1),art=paint(s,{size:k,field:rough,band,reach:7,paint:skin,e:i?.035:.028,snap:.2,rays:26,low:i?k:k/2,cavity:.9});
    Object.assign(images,await pictures(art,{name,quality:i?84:88,bumpQuality:i?86:90}));
    parts.set('RB_rock_'+name,{position:s.position,normal:s.normal,uv:s.uv,index:s.index});
    materials['RB_rock_'+name]={map:name+'_color',normal:name+'_normal',orm:name+'_orm',bump:1,occlusion:.9};
    console.timeLog('buddha');
  }
  const triangles=writeGLB(out,{nodes:[{name:'act2-buddha',parts}],materials,images});
  for(const [k,v] of Object.entries(images))console.log('  ',k,(v.length/1e3|0)+' kB');console.timeEnd('buddha');
  return {triangles,low,images};
}
if(import.meta.url===`file://${process.argv[1]}`){const quick=process.argv.includes('--quick');await buildBuddha(process.argv[3],quick?{pitch:.16,size:1024,share:.8}:{});}

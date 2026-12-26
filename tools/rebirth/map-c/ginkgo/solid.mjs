// node tools/rebirth/map-c/ginkgo/solid.mjs  ->  the 'ginkgo' row of topview/editable/terrain/doodads.json
// What stops a foot or an arrow: the foot of the tree, its stems as far as they stand together, and the lying limbs.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {TAU,cross,len,sub,unit} from '../../map-m1/hero/kit.mjs';
import {bark,skeleton} from './tree.mjs';

const file=fileURLToPath(new URL('../../../../topview/editable/terrain/doodads.json',import.meta.url)),plan=skeleton(),field=bark(plan.strands),r3=v=>+v.toFixed(3);
const inside=p=>field.distance(...p,field.near(p,.6))<0;
// The farthest wood on a ray from the middle, but not the bare tips of the roots.
const reach=(c,d,most)=>{for(let r=most;r>.1;r-=.04)if(inside([c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r]))return r;return .1;};
const level=(y,most,n=16)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU,d=[Math.cos(a),0,Math.sin(a)],r=reach([.05,y,0],d,most);return [.05+d[0]*r,y,d[2]*r].map(r3);});
const foot=[[-.4,3.0],[.25,2.9],[.8,2.6],[1.5,2.3],[2.6,2.1],[3.9,2.0]].map(([y,m])=>level(y,m)),stems=[[3.9,1.9],[6.5,2.1],[9,2.7],[12,3.4]].map(([y,m])=>level(y,m,10));
const limb=l=>{
  const n=l.pts.length-1,rings=[];
  for(const t of [.10,.24,.38,.52,.66,.80]){
    const k=Math.round(t*n),p=l.pts[k],d=unit(sub(l.pts[Math.min(n,k+3)],l.pts[Math.max(0,k-3)])),x=unit(cross([0,1,0],d)),z=cross(d,x),r=p[3]*.98;
    rings.push(Array.from({length:6},(_,i)=>{const a=-i/6*TAU;return [0,1,2].map(j=>r3(p[j]+(x[j]*Math.cos(a)+z[j]*Math.sin(a))*r));}));
  }
  return rings;
};
const all=JSON.parse(fs.readFileSync(file)),{act1Model,...base}=all.dangsan;
const rings=[foot,stems,...plan.limbs.filter(l=>l.low).map(limb)];
const row={...base,name:'윗마당 은행나무',regionTags:['mountain'],width:150,height:1200,rx:104,ry:71.5,physical:{material:'wood',height:12},act1Model:{...act1Model,solid:[3.8,3.8,30]},collisionRings:rings};
// The rest of the file stays as it was written.
delete all.ginkgo;
const text=fs.readFileSync(file,'utf8').replace(/,?\n  "ginkgo": .*(?=\n)/,'');
fs.writeFileSync(file,text.replace(/\s*\}\s*$/,`,\n  "ginkgo": ${JSON.stringify(row)}\n}\n`));
console.log('hulls',rings.length,'foot',foot.map(r=>r[0][1]+':'+(r.reduce((s,p)=>s+Math.hypot(p[0],p[2]),0)/r.length).toFixed(2)).join(' '),'north',foot.map(r=>Math.hypot(r[12][0],r[12][2]).toFixed(2)).join(' '));

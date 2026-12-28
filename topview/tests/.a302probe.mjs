import fs from 'node:fs';import {place,walk} from './ground-walk.mjs';
const land=await place('act3-02'),p='/home/user/honro/topview/tests/explore-routes/act3-02.json',d=JSON.parse(fs.readFileSync(p));
const at=(x,y,z)=>{let best=null;for(let h=z-3;h<=z+3.01;h+=.25){const s=land.world.movement.surfaceAt(x,y,h);if(s&&(!best||Math.abs(s.z-z)<Math.abs(best.z-z)))best=s;}return best;};
for(const k in d){d[k]=d[k].map(([x,y,z])=>{const s=at(x,y,z-.6);if(!s){console.log(k,'NO GROUND',x,y,z);return [x,y,z];}if(Math.abs(s.z-z+.6)>1)console.log(k,'far',x,y,z,s.z.toFixed(2));return [x,y,+(s.z+.3).toFixed(1)];});}
fs.writeFileSync(p,'{\n'+Object.entries(d).map(([k,v])=>' '+JSON.stringify(k)+': '+JSON.stringify(v)).join(',\n')+'\n}\n');
for(const k in d)for(const w of [d[k],d[k].toReversed()]){try{const r=walk(land,w);const g=Math.hypot(r.end.x-r.goal.x,r.end.y-r.goal.y,r.end.z-r.goal.z);if(g>.8){for(let i=1;i<w.length;i++){const q=walk(land,w.slice(0,i+1));if(Math.hypot(q.end.x-q.goal.x,q.end.y-q.goal.y)>.8){console.log(k,'STOP',w[i-1],'->',w[i],'at',q.end.x.toFixed(1),q.end.y.toFixed(1),q.end.z.toFixed(1));break;}}}}catch(e){console.log(k,e.message.slice(0,100));}}
console.log('probe done');process.exit(0);

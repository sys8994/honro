import {readPacket} from '../editable/cte/act2-kit/view.mjs';import {buildWorldCollision} from '../src/world3d-collision.mjs';
const {packet}=await readPacket('act3-02');
for(const [x0,x1,y0,y1,zl,zh] of [[27,34,69,77,2,6],[12,22,69,75,9,13]]){const h={};for(const s of packet.collision.surfaces){if(s.kind==='ground')continue;for(let i=0;i<s.points.length;i+=9){const p=s.points.slice(i,i+9),c=[0,1,2].map(q=>(p[q]+p[q+3]+p[q+6])/3);if(c[0]>x0&&c[0]<x1&&c[1]>y0&&c[1]<y1&&c[2]>zl&&c[2]<zh){const k=s.kind+':'+s.id+':'+(s.surfaceId??'');(h[k]??=[]).push(c.map(v=>+v.toFixed(1)));}}}
for(const k in h)console.log(k,h[k].length,JSON.stringify(h[k].slice(0,5)));}
process.exit(0)

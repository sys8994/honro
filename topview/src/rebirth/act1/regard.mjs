import {THREE} from '../../../characters/world-api.mjs';

// Where the upright ones keep their eyes. Beasts have a mind of their own
// (m1/beasts.mjs); a mourner or a possessed neighbour only has a neck: it follows
// whom it has found, stays on what holds it (`look` with a height in the map's
// campaign), or sinks and drifts, each its own way, when there is nobody.
const kinds=new Set(['mourner','possessed','ghost']),steady={Idle:1,Walk:.7,Prepare:.5};
const {clamp,damp,smoothstep}=THREE.MathUtils,SIDE=new THREE.Vector3(1,0,0),UP=new THREE.Vector3(0,1,0);
const hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
const turned=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

export class Regard{
  static of(entry,kind){
    if(entry.regard===undefined){
      const head=kinds.has(kind)?entry.root.getObjectByName('head'):null;
      entry.regard=head?new Regard(head,entry.stagger??0):null;
    }
    return entry.regard;
  }
  constructor(head,stagger){this.head=head;this.stagger=stagger;this.turn=this.lift=this.weight=0;this.first=true;}
  // `on`: a world point or null; `high`: how far back the neck may bend.
  pose(entry,time,{on,high=.32,clip='Idle',dt,reduced=false}){
    let turn,lift;
    if(on){
      const {position,rotation,scale}=entry.root,dx=on.x-position.x,dz=on.z-position.z,off=turned(Math.atan2(dx,dz),rotation.y);
      turn=clamp(off,-1.15,1.15)*(1-smoothstep(Math.abs(off),2.1,2.8));
      lift=clamp(Math.atan2(on.y-position.y-1.45*scale.y,Math.max(1,Math.hypot(dx,dz))),-.45,high);
      if(!reduced){turn+=.03*Math.sin(time*.7+this.stagger*31);lift+=.02*Math.sin(time*.53+this.stagger*17);}
    }else{
      const beat=time*(.09+.05*this.stagger)+this.stagger*37,n=Math.floor(beat),way=k=>hash(k,this.stagger)-.5;
      turn=reduced?0:(way(n-1)+(way(n)-way(n-1))*smoothstep(beat-n,0,.24))*.85;
      lift=-.10-.16*hash(n,this.stagger+3);
    }
    const ease=(value,goal,rate)=>this.first||reduced?goal:damp(value,goal,rate,dt);
    this.turn=ease(this.turn,turn,on?5:2.4);this.lift=ease(this.lift,lift,on?5:2.4);this.weight=ease(this.weight,steady[clip]??0,9);
    this.first=false;
    if(this.weight<.01)return;
    this.head.rotateOnAxis(UP,this.turn*this.weight);this.head.rotateOnAxis(SIDE,-this.lift*this.weight);
    this.head.parent.updateWorldMatrix(false,true);
  }
}

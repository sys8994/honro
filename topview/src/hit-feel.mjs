// What a blow feels like on the screen: time catches for an instant, the view
// is knocked the way the shot was going, and the body it met gives. Nothing
// here moves a body in the world or changes a hit.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const HIT=Object.freeze({
  hold:.05,heavy:.045,kill:.06, // seconds shown while time is caught
  rate:.04,                     // simulated share of a second meanwhile
  gap:.22,                      // a volley catches once, not arrow by arrow
  lean:.11,leanHeavy:.13,       // radians the struck body gives at its worst
  leanLife:.42,
});
// How much of the body's life this one blow took, as a felt weight.
export const blowWeight=(actual,max)=>clamp(actual/Math.max(1,max)/.45,0,1);

// The beat of one blow: how hard the view is knocked, and whether time may
// catch on it. The two are apart, so that every cut of a flurry is felt while
// only the last one holds the moment. A cut weighs what its own force weighs:
// 1 · 1 · 1.8 for 연참.
export function blowBeat({blow,weight=0,guarded=false}){
  const stroke=blow?.stroke?.count>1?blow.stroke:null;
  // A wave passes through a body: lighter than anything that goes in.
  const heft=stroke?clamp((stroke.force-.35)/1.15,0,1):0;
  const accent=stroke?1+.8*heft:blow?.closing?1.2:blow?.direct===false?.5+.4*weight:.9+.5*weight;
  // A heavy cut is heavy on a great body too, however little life it took.
  return {accent:guarded?accent*.5:accent,weight:guarded?weight:Math.max(weight,heft),beat:stroke?.index??blow?.pass,
    holds:!guarded&&blow?.direct!==false&&(!stroke||stroke.index===stroke.count-1)};
}

export class HitStop{
  left=0;since=Infinity;
  strike({weight=0,kill=false}={}){
    if(this.since<HIT.gap&&!kill)return false;
    this.since=0;
    this.left=Math.max(this.left,HIT.hold+HIT.heavy*weight+(kill?HIT.kill:0));
    return true;
  }
  step(dt){this.left=Math.max(0,this.left-dt);this.since+=dt;}
  clear(){this.left=0;this.since=Infinity;}
  get pace(){return this.left>0?HIT.rate:1;}
}
// Fast away from the blow, a small way past upright, and still.
export function leanAt(age){
  if(!(age>=0)||age>=HIT.leanLife)return 0;
  const t=age/HIT.leanLife;
  return t<.14?Math.sin(t/.14*Math.PI/2):Math.cos((t-.14)/.86*Math.PI*1.5)*(1-(t-.14)/.86)**1.6;
}

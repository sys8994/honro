// Where a person's eyes rest and for how long. People do not stare: a listener
// mostly keeps to the speaker, a speaker looks off while finding the words and
// comes back with them, sorrow stays on the ground, a thought is looked for up
// and aside, fear searches. Each look is held, then left for the next.
const rad=Math.PI/180;
export class Gaze{
  constructor(random){this.random=random;this.side=random()<.5?-1:1;this.away=null;this.until=null;this.line=null;}
  between(a,b){return a+(b-a)*this.random();}
  aside(feel){
    const {low,muse,search}=feel;
    if(this.random()<.3)this.side*=-1;
    const turn=(a,b)=>this.side*this.between(a,b)*rad;
    if(search>.35){this.side*=-1;return {yaw:turn(11,24),pitch:this.between(-5,3)*rad,hold:this.between(.28,.7)};}
    if(low>.25&&low>=muse*.5)return {yaw:turn(3,13),pitch:-this.between(9,17)*rad,hold:this.between(1.4,3.4)};
    if(muse>.3)return {yaw:turn(8,17),pitch:(this.random()<.55?this.between(5,10):-this.between(7,13))*rad,hold:this.between(.9,2.3)};
    return {yaw:turn(5,13),pitch:-this.between(0,8)*rad,hold:this.between(.45,1.2)};
  }
  // feel: low (cast down), muse, search, fixed; each 0..1. line: when a line of
  // one's own began, or null. Returns how far off the eyes are, in radians, and
  // whether they are on the one looked at.
  update(time,{target=false,hears=false,line=null,length=0,feel}){
    if(this.until===null||this.until-time>9){this.away=null;this.until=time+this.between(.3,2.4);}
    if(line!==this.line){
      this.line=line;
      if(line!==null&&feel.fixed<.6&&length>1&&this.random()<.75){this.away=this.aside(feel);this.until=time+Math.min(this.away.hold,1.2,length*.4);}
    }
    if(time>=this.until){
      const again=feel.search>.35&&this.away&&this.random()<.6;
      if(this.away&&!again&&(target||this.random()<.55)){
        this.away=null;
        const hold=target?hears?this.between(2.4,5.6):this.between(1.5,3.8):this.between(1.2,3.2);
        this.until=time+hold*(1+1.6*feel.fixed)*(1-.5*Math.max(feel.low,feel.muse,feel.search));
      }else if(this.random()<.8*feel.fixed)this.until=time+this.between(1,2.5);
      else {this.away=this.aside(feel);this.until=time+this.away.hold*(target?1:1.7);}
    }
    return this.away;
  }
}

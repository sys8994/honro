import {dist} from './atlas.mjs';
import {fires} from './events.mjs';

// Keep the playlist cursor when a rider crosses the same ridge twice.
const names=['01_메인_혼로','11_연목_고갯마루','12_연목_물그늘','13_연목_그림자밟기','14_연목보스전_살풀이'];
function track(i){
  const clip=new Audio(new URL('../../../assets/bgm/'+names[i]+'.mp3',import.meta.url).href);
  clip.preload='auto';clip.loop=i===0||i===4;clip.volume=0;
  return clip;
}
export class JourneyMusic {
  constructor(create=track){
    this.create=create;this.clips=[];this.next=1;this.index=0;this.hold=0;
    this.paused=true;this.muted=false;
  }
  play(){
    if(this.paused||this.muted)return;
    const i=this.index;
    if(!this.clips[i]){
      const clip=this.clips[i]=this.create(i);
      clip.onended=()=>{
        if(i<1||i>3)return;
        this.next=i%3+1;
        if(this.index===i){this.index=this.next;this.play();}
      };
    }
    const clip=this.clips[i];
    if(clip.paused)clip.play().catch(()=>{});
  }
  suspend(){
    this.paused=true;
    for(const c of this.clips)if(c){c.volume=0;c.pause();}
  }
  unlock(){
    this.paused=false;this.play();
  }
  setMuted(muted){
    this.muted=muted;
    if(muted)this.suspend();else this.unlock();
  }
  update(g,dt,quiet=false){
    if(this.paused||this.muted)return;
    const s=g?.s;
    const resting=!s||s.dialogue||g.camp!=null;
    const rite=!resting&&s.progress===9&&s.quest.started&&s.quest.route<30;
    const safe=resting||!rite&&!g.threatened&&dist(s.p,fires[g.site.id])<5;
    const danger=!safe&&(rite||g.threatened||g.near.some(n=>!n.dead&&dist(n,s.p)<18));
    this.hold=safe?0:danger?4:Math.max(0,this.hold-dt);
    const target=rite?4:this.hold?this.next:0;
    if(target!==this.index){this.index=target;this.play();}
    const active=this.clips[target];
    if(!active||active.paused||active.readyState<2)return;
    const volume=quiet||s?.dialogue ? .105 : target===0 ? .22 : .28;
    for(const clip of this.clips){
      if(!clip)continue;
      const to=clip===active?volume:0;
      clip.volume=Math.max(0,Math.min(1,clip.volume+Math.sign(to-clip.volume)*Math.min(Math.abs(to-clip.volume),dt*.19)));
      if(!to&&!clip.volume&&!clip.paused)clip.pause();
    }
  }
}

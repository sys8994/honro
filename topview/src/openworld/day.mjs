// The hour and the music of the road. The day goes on with the journey, never with the
// number of beats; the songs are the campaign's own: the main theme where it is safe to
// put a foot down, the stage songs of act 1 where it is not.
const G=globalThis;

export function keepTime(stage){
  const timeline=G.HONRO_TIMELINE,day=G.HonroTimeOfDay;
  if(timeline?.stages)timeline.stages[stage]={start:'05:50',end:'05:51',endRound:2,profile:'default'};
  const {minutes}=day;
  day.minutes=(scene,b)=>{
    const app=G.HonroApp,field=app?.realtime;
    if(b?.honroStage!==stage||app?.engine?.b!==b||!field?.story)return b?.honroStage===stage?350:minutes(scene,b);
    const now=performance.now(),want=field.story.hour(),st=scene._honroTime;
    if(!st||st.key!==b){scene._honroTime={key:b,value:want,at:now};return want;}
    const dt=Math.min(.1,Math.max(0,(now-st.at)/1000));st.at=now;
    // Half a minute of walking turns one sky into the next.
    const step=Math.max(2,Math.abs(want-st.value)*.05)*dt*1.4;
    st.value+=Math.max(-step,Math.min(step,want-st.value));
    return Math.round(st.value*4)/4;
  };
}

/** Which song belongs here. A place has to be left for good before its song is. */
export class Songs {
  constructor(){this.now=null;this.next=null;this.since=0;this.left=new Map();}
  choose(want){
    const key=want.state+':'+(want.stage??'')+':'+!!want.event,t=performance.now();
    if(!this.now){this.now={...want,key};return this.now;}
    if(key===this.now.key){this.next=null;return this.now;}
    if(this.next!==key){this.next=key;this.since=t;}
    const patience=want.event||this.now.event?300:want.state==='battle'&&want.near?900:4200;
    if(t-this.since>=patience){this.now={...want,key};this.next=null;}
    return this.now;
  }
  play(audio,want,hidden){
    const {music}=audio,song=this.choose(want);
    music.transitionMs=2600;
    const before=music.track,old=music.current;
    if(old&&before>=0)this.left.set(before,old.currentTime);
    audio.update(song.state,hidden,'openworld',song.stage,!!song.event);
    if(music.track!==before&&music.current&&music.current!==old){
      // A song taken up again goes on from where it was.
      const at=this.left.get(music.track);
      if(at>4&&!song.event){const a=music.current;a.addEventListener('loadedmetadata',()=>{if(at<a.duration-8)a.currentTime=at;},{once:true});}
    }
  }
}

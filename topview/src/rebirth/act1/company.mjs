// People who are only there to be seen: a child behind a door, neighbours round
// another fire. No unit stands for them and the battle knows nothing of them; a
// scene says who they are, where they are and what they are doing.
import {folk,poseFolk} from './folk.mjs';

/** rows: {id, kind, at:[east,south,height], turn, scale, state, rise, clip, shown}. `state` as in poseFolk. */
export function createCompany(rows){
  const people=new Map(rows.map(row=>[row.id,{clip:'Idle',turn:0,scale:1,shown:true,since:0,...row}]));
  let actors=null;
  const kinds=[...new Set(rows.map(row=>row.kind))];
  const embody=p=>{
    p.entry=actors.createEntry({id:'seen-'+p.id},p.kind);
    p.entry.company=true;p.entry.root.visible=false;
  };
  return {
    people,kinds,
    // The bodies belong to whoever draws the actors now, the camp or the field.
    async gather(from){
      actors=from;
      await Promise.all(kinds.map(kind=>from.load(kind)));
      if(actors!==from)return;
      for(const p of people.values())embody(p);
    },
    /** Change what somebody does; a clip that only plays once starts when it is asked for. */
    set(id,change,time=0){
      const p=people.get(id);
      if(change.clip&&change.clip!==p.clip)p.since=time;
      Object.assign(p,change);
    },
    update(time){
      for(const p of people.values()){
        if(!p.entry)continue;
        // A new battle on the same field begins with nobody drawn.
        if(!p.entry.root.parent)embody(p);
        const {entry}=p;
        entry.root.visible=p.shown;if(!p.shown)continue;
        entry.root.position.set(p.at[0],p.at[2],p.at[1]);entry.root.rotation.y=p.turn;entry.root.scale.setScalar(p.scale);
        const long=actors.manifest[p.kind].clips[p.clip],once=p.clip==='Aid';
        actors.setPose(entry,{clip:p.clip,phase:once?Math.min(.999,(time-p.since)/long):(time/long+entry.stagger)%1,active:true},time);
        if(folk[p.kind])poseFolk(entry,{state:p.state,rise:p.rise??0,seconds:time});
        p.pose?.(entry,time);
      }
    },
  };
}

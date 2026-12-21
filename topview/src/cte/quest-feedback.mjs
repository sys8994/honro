// Presentation has the lifetime of the scene. Receipts here never enter a save.
export const questFeedbackKinds=Object.freeze(['recall','enter','update','complete','unblocked']);
export const questFeedbackLevel=value=>value==='off'||value==='subtle'?value:'full';
const duration=2100;
const recallInterval=720;

export class QuestFeedback {
  constructor(fresh){
    this.fresh=fresh;
    this.active=null;
    this.completed=new Set();
    this.lastRecall=-Infinity;
    this.lastSound=-Infinity;
  }

  observe(guide){
    const prior=this.guide;
    this.guide=guide;
    if(prior?.id!==guide.id||prior?.primaryTarget!==guide.primaryTarget)this.requested=false;
    let completed=false;
    for(const receipt of guide.past){
      if(this.completed.has(receipt.id))continue;
      this.completed.add(receipt.id);
      completed=true;
    }
    if(!guide.id){
      this.pending=null;
      this.active=null;
      return;
    }
    if(!prior){
      if(this.fresh)this.pending='enter';
      return;
    }
    if(prior.id!==guide.id||prior.primaryTarget!==guide.primaryTarget){
      this.active=null;
      this.outdated=true;
      this.pending=completed?'complete':'update';
    }else if(completed){
      this.pending='complete';
    }else if(prior.interaction?.blockers.length&&guide.interaction?.blockers.length===0&&
        guide.interaction.blockingKnown){
      // Leaving an installation's eligibility range is not clearing the site.
      this.pending='unblocked';
    }else if(guide.interaction?.blockers.length){
      if(this.pending==='unblocked')this.pending=null;
      if(this.active?.kind==='unblocked'){
        this.active=null;
        this.outdated=true;
      }
    }
  }

  canRecall(now){
    return !!this.guide?.id&&!this.requested&&!this.pending&&now-this.lastRecall>=recallInterval;
  }

  recall(now){
    if(!this.canRecall(now))return false;
    this.requested=true;
    return true;
  }

  frame(now,{blocked,busy,quiet,reduced,level,publicTarget,play,stop}){
    if(blocked||level==='off'||!this.guide?.id){
      if(this.sounding){stop();this.sounding=false;}
      this.active=null;
      this.requested=false;
      if(level==='off'||!this.guide?.id)this.pending=null;
      return null;
    }
    if(!publicTarget){
      if(this.sounding){stop();this.sounding=false;}
      this.active=null;
      this.requested=false;
      return null;
    }
    if((quiet||this.outdated)&&this.sounding){stop();this.sounding=false;}
    this.outdated=false;
    const kind=busy?null:this.pending??(this.requested?'recall':null);
    this.requested=false;
    if(kind){
      // Only a request actually presented to the player consumes the interval.
      if(kind==='recall')this.lastRecall=now;
      this.pending=null;
      if(!quiet&&now-this.lastSound>=420){
        this.sounding=play(kind,level==='subtle'?.56:1);
        if(this.sounding)this.lastSound=now;
      }
      this.active={id:this.guide.id,kind,start:now,flash:!reduced&&level==='full'};
    }
    if(this.active&&now-this.active.start>=duration){
      this.active=null;
      this.sounding=false;
    }
    return this.active;
  }
}

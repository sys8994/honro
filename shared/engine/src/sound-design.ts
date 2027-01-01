import {RECORDED_SFX} from './skillAudioMap';
import {SkillAudioPlayer} from './skillAudioPlayer';
import {BgmPlayer, type MusicState} from './bgm';
import type { Profile } from './types';

export const SYNTH_SFX:Record<string,number[]>={
        // seconds, body Hz, noise cutoff Hz, body gain, texture gain, decay
        // Soft low wooden/paper arrival, one note per message, no pitch sweep.
        dialogue:[.24,156,680,.145,.035,6.2],
        focusReady:[.26,168,1350,.034,.13,5.7],
        weightReady:[.31,108,900,.025,.15,4.2],
        bloodReady:[.22,144,620,.025,.10,5.1],
        sightReady:[.42,94,1480,.025,.19,3.5],
        sodanBell:[.72,742,2600,.26,.018,5.5],
        arrow:[.27,146,1800,.29,.26,8], arrowhit:[.30,94,1150,.42,.38,10],
        sword:[.34,108,1900,.24,.40,7], fire:[.55,69,900,.42,.46,5],
        charge:[.22,122,580,.06,.08,9], meteor:[1.15,43,760,.58,.52,3.6],
        spiritCast:[.38,128,1280,.29,.34,6], spiritImpact:[.36,86,1200,.42,.41,8],
        spiritSummon:[.58,72,940,.34,.38,5],
        boom:[.95,49,820,.61,.52,4], hit:[.30,86,1050,.41,.38,9],
        break:[.58,112,1500,.24,.47,6], ricochet:[.22,224,1500,.16,.29,12],
        split:[.32,137,1250,.22,.25,8], heal:[.65,98,500,.15,.18,5],
        qiWave:[.64,76,1650,.32,.48,4.8], qiHit:[.39,103,1350,.52,.38,8],
        qiRebound:[.25,182,1150,.27,.29,11], ceramic:[.23,286,1800,.29,.32,13],
        down:[.57,58,680,.33,.25,5], win:[1.1,64,560,.32,.21,4],
        lose:[.85,47,430,.29,.22,4], turn:[.32,82,600,.15,.13,9], jump:[.20,106,800,.11,.16,10],
        // 선풍호. 대숲을 훑고 문풍지를 떨게 하는 낮은 바람. 음정이 있는 울림은 두지 않는다.
        whirl:[3.72,0,1500,0,1,0],
        // 고리시. 감긴 쇠줄이 풀리는 마찰음, 그리고 팽팽히 조이며 베는 소리.
        unspool:[.20,0,3800,0,1,0], shear:[.46,0,5200,0,1,0],
        // Heavy beast bite body layered under the generic hit.
        impact:[.34,64,820,.5,.42,7],
        // Creature wingbeat (air, low body) and possessed wood/iron rattle.
        wing:[.32,92,2400,.08,.6,3.2], clatter:[.28,210,2200,.3,.42,5.5]
    };

/** Damped material sounds: no UI bleeps, pitch sweeps or victory jingles. */
function* prepareSound(name:string,sr=24000):Generator<void,Float32Array> {
    // Level trims (dB, max 100ms RMS): impacts -17, attacks -18.5, support -22, UI -27.
    const trims:Record<string,number>={"hit":5.2,"arrowhit":5.5,"spiritImpact":4.5,"qiHit":2,"fire":0.7,"break":4.7,"down":2.5,"ceramic":10.5,"ricochet":14.7,"split":8.8,"qiRebound":9.9,"arrow":6.9,"sword":6.1,"spiritCast":4.0,"qiWave":-0.2,"boom":-2.4,"meteor":-2.2,"jump":15.3,"charge":18.9,"heal":3.9,"sodanBell":0.2,"spiritSummon":-1.5,"win":-2.6,"lose":-2.5,"dialogue":3.8,"turn":4.5,"impact":-0.3,"wing":6.2,"clatter":4.4};
    const level=Math.pow(10,(trims[name]||0)/20);
    const r=SYNTH_SFX[name];if(!r)return new Float32Array(0);
    const [duration,f,cutoff,body,texture,decay]=r,out=new Float32Array(Math.ceil(sr*duration));
    let seed=[...name].reduce((v,c)=>(Math.imul(v,33)+c.charCodeAt(0))>>>0,71237),low=0,brown=0,dc=0;
    const a=1-Math.exp(-2*Math.PI*cutoff/sr),vortex=name==='whirl'?new Float32Array(4):null,wire=name==='unspool'||name==='shear';let leaf=0,tick=0,turn=0;
    for(let i=0;i<out.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1,t=i/sr,q=t/duration;
        low+=a*(noise-low);brown=.985*brown+.15*noise;
        if(vortex){
            // 골바람의 몸, 그 위에서 떠는 문풍지, 휩쓸린 잎이 같은 들숨과 날숨을 탄다.
            const rise=Math.min(1,t/.55),fall=Math.min(1,(duration-t)/1.05),swell=rise*rise*(3-2*rise)*fall*fall*(3-2*fall);
            const gust=.60+.24*Math.sin(t*4.1+.6)+.11*Math.sin(t*9.7+2.1)+.05*Math.sin(t*17.3),push=swell*gust;
            const band=(k:number,hz:number,damp:number)=>{const w=2*Math.sin(Math.PI*hz/sr);vortex[k]+=w*vortex[k+1];vortex[k+1]+=w*(noise-vortex[k]-damp*vortex[k+1]);return vortex[k+1];};
            const deep=band(0,150+110*gust,1.25),body=band(2,360+330*gust,1.10),air=low-body*.35;
            const flap=Math.max(0,Math.sin(t*78+5*Math.sin(t*6.3)+2.4*Math.sin(t*2.9)))**3;
            if(i%96===0&&(seed>>>8)%1000<26+74*gust)leaf=.35+.65*((seed>>>18)%100)/100;
            leaf*=.9968;
            const v=(1.15*deep+.62*body+.20*air*gust+.30*body*flap*gust+.34*(noise-low)*leaf*leaf)*push*texture;
            dc=.996*dc+.004*v;out[i]=Math.tanh((v-dc)*1.15)*.8*level;
            if(i%256===255)yield;
            continue;
        }
        if(wire){
            // 줄의 배음은 어긋나 있고 금세 죽는다. 종소리처럼 남지 않는다.
            const ring=(hz:number,damp:number,from=0)=>t<from?0:Math.sin((t-from)*hz*6.28318)*Math.exp(-(t-from)*damp);
            let v=0;
            if(name==='unspool'){
                turn+=(46+300*q*q)/sr;if(turn>=1){turn-=1;tick=1;}
                tick*=.9935;
                const swell=Math.min(1,t/.012)*(1-q)**.7;
                v=((noise-low)*(.20+1.05*tick)+.16*tick*(Math.sin(t*2710*6.28318)+.7*Math.sin(t*4130*6.28318)))*swell;
            }else{
                // .09초 동안 줄이 당겨지고, 그 끝에서 한 번 벤다.
                const pull=Math.min(1,t/.09),draw=t<.09?pull*pull*.42*(noise-low)*(.6+.4*Math.sin(t*(900+5200*pull)*6.28318)):0;
                const cut=t<.085?0:(noise-low)*1.25*Math.exp(-(t-.085)*34)+.34*(ring(1870,20,.085)+.62*ring(3140,27,.085)+.40*ring(4690,36,.085))+.42*ring(214,26,.085);
                v=draw+cut;
            }
            dc=.996*dc+.004*v;out[i]=Math.tanh((v-dc)*1.1)*.8*Math.min(1,(duration-t)/.03);
            if(i%256===255)yield;
            continue;
        }
        const modes=Math.sin(t*f*6.28318)*Math.exp(-decay*q)+.32*Math.sin(t*f*1.71*6.28318)*Math.exp(-decay*1.7*q)+.16*Math.sin(t*f*2.63*6.28318)*Math.exp(-decay*2.4*q);
        const breath=name==='qiWave'?Math.sin(Math.PI*Math.min(1,t/.13))*.3+1:name==='wing'?.12+.88*Math.pow(Math.abs(Math.sin(Math.PI*9*t)),2):name==='clatter'?.15+.85*Math.pow(Math.abs(Math.sin(Math.PI*28*t)),3):1;
        const air=(low*.75+brown*.25)*Math.exp(-decay*.9*q)*breath;
        const attack=Math.min(1,t/(name==='dialogue'?.004:.008)),end=Math.min(1,(duration-t)/.035);
        const v=(modes*body+air*texture)*attack*end;
        dc=.996*dc+.004*v;out[i]=Math.tanh((v-dc)*.85)*.8*level;
        if(i%256===255)yield;
    }
    return out;
}

export function soundSamples(name:string,sr=24000):Float32Array {
    const preparation=prepareSound(name,sr);let step=preparation.next();while(!step.done)step=preparation.next();return step.value;
}

/** One context, unlocked by the same trusted gesture as the controls. */
export class AudioEngine {
    music=new BgmPlayer();
    enabled=true; volume=.55; context:AudioContext|null=null; master:GainNode|null=null;
    buffers=new Map<string,AudioBuffer>(); voices=new Set<AudioBufferSourceNode>();
    private gainTarget=-1; private warming=false; private disposed=false; private paused=false;
    private pcm=new Map<string,Float32Array>();
    private resuming:Promise<boolean>|null=null;
    private resumeSerial=0;
    private dialogueVoice:AudioBufferSourceNode|null=null;
    skills:SkillAudioPlayer;
    constructor(){this.skills=new SkillAudioPlayer(this);this.warm();}
    pending:{name:string;at:number}[]=[];
    lastPlayed:Record<string,number>={};requestedAt:Record<string,number>={};startedAt:Record<string,number>={};playCount=0;
    static samples=soundSamples;
    configure(s:Profile['settings']){
        const settings=s as Profile['settings']&{music?:boolean;musicVolume?:number};
        this.music.configure(settings.music!==false,(Number(s.volume)||0)*(settings.musicVolume??.65));
        this.enabled=!!s.sound;this.volume=Math.max(0,Math.min(1,Number(s.volume)||0));
        this.skills.configure();const gain=this.enabled?this.volume:0;
        if(this.master&&this.context&&gain!==this.gainTarget){this.master.gain.setTargetAtTime(gain,this.context.currentTime,.015);this.gainTarget=gain;}
        if(!this.enabled||this.volume<=0)this.music.clearDucking();
        if((!this.enabled||this.volume<=0)&&(this.pending.length||this.voices.size))this.pause();
    }
    wake(userGesture=false):Promise<boolean>{
        this.music.unlock();
        if(!this.enabled||this.volume<=0||this.paused||this.disposed)return Promise.resolve(false);
        // A resume requested before touch release can remain pending indefinitely.
        // A fresh activation must reach the device instead of reusing that promise.
        if(this.resuming&&!userGesture)return this.resuming;
        const task=this.resumeContext(++this.resumeSerial);this.resuming=task;
        void task.then(()=>{if(this.resuming===task)this.resuming=null;});
        return task;
    }
    private async resumeContext(serial:number):Promise<boolean>{
        try{
            if(!this.context){
                const Constructor=globalThis.AudioContext||(globalThis as any).webkitAudioContext;if(!Constructor)return false;
                const ctx:AudioContext=this.context=new Constructor({latencyHint:'interactive'});
                this.master=ctx.createGain();this.master.gain.value=this.volume;
                const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-12;compressor.knee.value=12;compressor.ratio.value=5;compressor.attack.value=.003;compressor.release.value=.22;
                this.master.connect(compressor);compressor.connect(ctx.destination);
            }
            if(this.context!.state!=='running')await this.context!.resume();
            if(serial!==this.resumeSerial)return this.context!.state==='running';
            void this.skills.prepareWanted();const now=performance.now(),queue=this.pending.splice(0);
            // An old visual event must not become sound on a later unrelated gesture.
            if(this.context!.state!=='running'||this.paused||this.disposed)return false;
            for(const item of queue)if(now-item.at<80)this.play(item.name);
            return true;
        }catch{if(serial===this.resumeSerial)this.pending=[];return false;}
    }
    private samples(name:string){let samples=this.pcm.get(name);if(!samples){samples=soundSamples(name,24000);if(samples.length)this.pcm.set(name,samples);}return samples;}
    synthBuffer(name:string){return this.buffer(name);}
    private buffer(name:string){let buffer=this.buffers.get(name);if(!buffer&&this.context){const samples=this.samples(name);if(!samples.length)return;buffer=this.context.createBuffer(1,samples.length,24000);buffer.copyToChannel(samples as Float32Array<ArrayBuffer>,0);this.buffers.set(name,buffer);}return buffer;}
    private warm(){
        if(this.warming)return;this.warming=true;
        const names=['dialogue','arrow','arrowhit','hit','sword','qiHit','break','down','fire','boom','qiWave','ricochet','split','ceramic','heal','turn','jump','charge','spiritCast','spiritImpact','spiritSummon','meteor','qiRebound','win','lose','sodanBell'];
        // Prepare PCM before the first gesture, without opening/unlocking an audio device.
        let name:string|undefined,preparation:Generator<void,Float32Array>|undefined;
        const step=(deadline?:IdleDeadline)=>{
            if(this.disposed)return;
            if(!preparation){name=names.shift();if(!name)return;if(this.pcm.has(name)){schedule();return;}preparation=prepareSound(name);}
            // Yield after 256-sample blocks; use at most 2ms of an idle slot.
            const started=performance.now();let result=preparation.next(),blocks=1;
            while(!result.done&&blocks<8&&deadline&&deadline.timeRemaining()>1&&performance.now()-started<2){result=preparation.next();blocks++;}
            if(result.done){if(!this.pcm.has(name!))this.pcm.set(name!,result.value);if(this.context)this.buffer(name!);preparation=undefined;}
            if(preparation||names.length)schedule();
        };
        const schedule=()=>{if(typeof requestIdleCallback==='function')requestIdleCallback(step,{timeout:100});else if(typeof setTimeout==='function')setTimeout(step,0);};
        schedule();
    }
    stop(name:string){
        this.pending=this.pending.filter(item=>item.name!==name);
        if(name==='dialogue'&&this.dialogueVoice){const voice=this.dialogueVoice;this.dialogueVoice=null;try{voice.stop();}catch{}this.voices.delete(voice);}
    }
    play(name:string){
        if(name==='dialogue')this.skills.cancelQuest?.();
        if(!this.enabled||this.volume<=0||this.paused||this.disposed||name==='click')return;
        const now=performance.now();this.requestedAt[name]=now;
        if(!this.context||this.context.state!=='running'){
            if(this.resuming){this.pending=this.pending.filter(p=>now-p.at<80&&p.name!==name);this.pending.push({name,at:now});}return;
        }
        if(now-(this.lastPlayed[name]??-1e9)<(name==='arrowhit'||name==='dialogue'?0:name==='qiHit'?24:45))return;
        const rec=RECORDED_SFX?.[name];if(rec&&this.skills.playRecorded?.(rec.asset,rec.gain)){this.lastPlayed[name]=now;this.startedAt[name]=performance.now();this.playCount++;return;}
        const buffer=this.buffer(name);if(!buffer)return;
        if(name==='dialogue')this.stop('dialogue');
        if(this.voices.size>=20){const oldest=this.voices.values().next().value;oldest?.stop();if(oldest)this.voices.delete(oldest);}
        const source=this.context.createBufferSource();source.buffer=buffer;source.connect(this.master!);this.voices.add(source);
        if(name==='dialogue')this.dialogueVoice=source;
        source.onended=()=>{this.voices.delete(source);if(this.dialogueVoice===source)this.dialogueVoice=null;source.disconnect();};source.start();
        this.lastPlayed[name]=now;this.startedAt[name]=performance.now();this.playCount++;
    }
    pause(){this.skills.stopAll();this.music.clearDucking();for(const voice of this.voices){try{voice.stop();}catch{}}this.voices.clear();this.dialogueVoice=null;this.pending=[];}

    update(state?:MusicState,paused=false,battleSession?:string,stage?:number,event?:boolean){this.paused=paused;this.skills.setPaused(paused);if(paused)this.pause();this.music.setPaused(paused);if(state)this.music.select(state,battleSession,stage,event);this.music.tick();}
    dispose(){this.skills.dispose();this.disposed=true;this.pause();this.music.dispose();void this.context?.close();}
}

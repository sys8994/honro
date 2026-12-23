// One far wolf call for the walk to the first battle, built from nothing:
//   node tools/sfx/howl.mjs            writes topview/assets/sound/yeonmok/howl.mp3
// A single voice: pitch contour, a few weak partials through two throat
// resonances, breath, then the valley (two slopes answering and a long tail).
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const rate=24000,seconds=7.2,n=Math.round(rate*seconds),voice=new Float64Array(n);
let seed=7391;
const random=()=>((seed=Math.imul(seed^seed>>>15,seed|1),seed^=seed+Math.imul(seed^seed>>>7,seed|61),(seed^seed>>>14)>>>0)/4294967296);
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
// Pitch in hertz at seconds: a quick rise, a long held note that sags, a break downward.
const contour=[[0,296],[.16,342],[.46,498],[.82,547],[1.35,556],[2.05,548],[2.55,529],[2.95,468],[3.35,392],[3.65,344]];
const pitch=t=>{
  let i=1;while(i<contour.length-1&&t>contour[i][0])i++;
  const [a,x]=contour[i-1],[b,y]=contour[i];return x*(y/x)**smooth(a,b,t);
};
const level=t=>smooth(0,.34,t)*(1-.18*smooth(1.2,2.4,t))*(1-smooth(2.75,3.72,t));
const resonance=f=>.25+Math.exp(-(((f-560)/260)**2))+.45*Math.exp(-(((f-1180)/330)**2));
let phase=0,wander=0,breath=0;
for(let i=0;i<rate*3.75;i++){
  const t=i/rate;
  wander+=(random()-.5)*.02-wander*.0007;
  const f=pitch(t)*(1+.0042*Math.sin(t*2*Math.PI*4.6+.6)*smooth(.6,1.4,t)+.004*wander);
  phase+=2*Math.PI*f/rate;
  let sample=0;
  for(const [k,gain] of [[1,1],[2,.30],[3,.15],[4,.045],[5,.02]])sample+=gain*resonance(k*f)*Math.sin(k*phase+k*k*.7);
  breath+=(random()*2-1-breath)*.16;
  voice[i]=level(t)*(sample*(1+.06*wander)+breath*.10);
}
// Far away: the top is gone before it reaches the trail.
const lowpass=(x,hz)=>{const a=1-Math.exp(-2*Math.PI*hz/rate);let v=0;return x.map(s=>v+=(s-v)*a);};
const highpass=(x,hz)=>{const low=lowpass(x,hz);return x.map((s,i)=>s-low[i]);};
let far=lowpass(lowpass(voice,1500),2100);
const out=new Float64Array(n);
for(let i=0;i<n;i++)out[i]+=far[i]*.62;
for(const [delay,gain,hz] of [[.41,.30,950],[.97,.17,700]]){
  const answer=lowpass(far,hz),from=Math.round(delay*rate);
  for(let i=from;i<n;i++)out[i]+=answer[i-from]*gain;
}
// Woods and rock: sparse decaying reflections instead of a dense hall.
const taps=[];for(let i=0;i<620;i++){const t=.05+3*random()**1.5;taps.push([Math.round(t*rate),(random()<.5?-1:1)*Math.exp(-t*1.75)*.062]);}
const soft=lowpass(far,1050);
for(const [from,gain] of taps)for(let i=from;i<n;i++)out[i]+=soft[i-from]*gain;
let clean=highpass(out,130);
const peak=clean.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
const data=Buffer.alloc(44+n*2);
data.write('RIFF',0);data.writeUInt32LE(36+n*2,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);
data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*2,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(n*2,40);
for(let i=0;i<n;i++)data.writeInt16LE(Math.round(clean[i]/peak*.72*(1-smooth(seconds-.9,seconds,i/rate))*32767),44+i*2);
const work=mkdtempSync(join(tmpdir(),'howl-'));
try{
  const wav=join(work,'howl.wav');writeFileSync(wav,data);
  execFileSync('ffmpeg',['-v','error','-y','-i',wav,'-ac','1','-ar',String(rate),'-b:a','48k',process.argv[2]??new URL('../../topview/assets/sound/yeonmok/howl.mp3',import.meta.url).pathname]);
}finally{rmSync(work,{recursive:true,force:true});}

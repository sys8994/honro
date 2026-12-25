// The bell on the woodcutter's pack horse, and one far stroke of the great bell.
//   node tools/sfx/pack-bell.mjs <163454.mp3>      the recording named in SOURCES.md
// Writes bell-walk-*, bell-tug-*, bell-shake-* and far-toll beside the other
// Yeonmok sounds. Every cut is one unbroken passage of the same bell: nothing
// is repeated or rearranged inside a file, so its rhythm stays an animal's.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const rate=24000,root=fileURLToPath(new URL('../../',import.meta.url)),out=join(root,'topview/assets/sound/yeonmok');
// name, from, to, seconds of fade at the end; onsets measured on the recording.
const cuts=[
  ['bell-walk-1',44.640,47.070,.42],['bell-walk-2',58.206,59.705,.24],['bell-walk-3',61.106,64.320,1.30],
  ['bell-tug-1',57.096,58.206,.55],['bell-tug-2',70.753,71.895,.30],['bell-tug-3',51.881,53.292,.40],
  ['bell-shake-1',56.076,58.206,.55],['bell-shake-2',59.707,61.095,.34],
];
const read=path=>{
  const raw=execFileSync('ffmpeg',['-v','error','-i',path,'-ac','1','-ar',String(rate),'-f','f32le','-'],{maxBuffer:1<<28});
  return new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
};
// Second-order sections, run once each way so that a strike keeps its edge.
function pass(x,hz,high){
  const w=2*Math.PI*hz/rate,c=Math.cos(w),a=Math.sin(w)/Math.SQRT2,k=high?(1+c)/2:(1-c)/2;
  const b=[k,high?-2*k:2*k,k].map(v=>v/(1+a)),d=[-2*c/(1+a),(1-a)/(1+a)];
  const run=y=>{let x1=0,x2=0,y1=0,y2=0;return y.map(v=>{const o=b[0]*v+b[1]*x1+b[2]*x2-d[0]*y1-d[1]*y2;x2=x1;x1=v;y2=y1;y1=o;return o;});};
  return run(run(Float64Array.from(x)).reverse()).reverse();
}
function write(name,x,peak,kbps){
  const top=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0),n=x.length,data=Buffer.alloc(44+n*2);
  data.write('RIFF',0);data.writeUInt32LE(36+n*2,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);
  data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*2,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)data.writeInt16LE(Math.round(x[i]/top*peak*32767),44+i*2);
  const work=mkdtempSync(join(tmpdir(),'bell-'));
  try{
    const wav=join(work,'cut.wav');writeFileSync(wav,data);
    execFileSync('ffmpeg',['-v','error','-y','-i',wav,'-ac','1','-ar',String(rate),'-b:a',kbps+'k','-map_metadata','-1',join(out,name+'.mp3')]);
  }finally{rmSync(work,{recursive:true,force:true});}
  console.log(name,(n/rate).toFixed(2)+'s');
}

const source=process.argv[2];
if(!source)throw Error('Usage: node tools/sfx/pack-bell.mjs <recording>');
const field=read(source);
for(const [name,from,to,fall] of cuts){
  // Hooves, wind and the microphone stay below the lowest partial (1.2 kHz).
  const lead=.05,wide=field.slice(Math.round((from-lead)*rate),Math.round(to*rate));
  const x=pass(pass(wide,620,true),9400,false).slice(Math.round(lead*rate)),n=x.length;
  for(let i=0;i<n;i++)x[i]*=Math.min(1,i/(rate*.004))*Math.min(1,(n-i)/(rate*fall))**1.6;
  write(name,x,.76,64);
}

// The project's approved great bell, as it arrives across two ridges: no
// strike, no edge, two slopes answering late and a tail longer than its own.
const near=read(join(root,'shared/assets/sfx/mukjong-b.mp3')),seconds=8.6,n=Math.round(rate*seconds),far=new Float64Array(n);
const soft=pass(pass(pass(near,470,false),560,false),96,true),begin=Math.round(.40*rate);
for(const [late,gain,hz] of [[0,1,0],[.74,.30,330],[1.63,.20,260],[2.9,.10,210]]){
  const x=hz?pass(soft,hz,false):soft,at=Math.round(late*rate);
  for(let i=begin;i<x.length&&at+i-begin<n;i++)far[at+i-begin]+=x[i]*gain;
}
for(let i=0;i<n;i++){const t=i/rate;far[i]*=Math.min(1,t/.09)**.8*Math.min(1,(seconds-t)/3.4)**1.5;}
write('far-toll',far,.74,48);

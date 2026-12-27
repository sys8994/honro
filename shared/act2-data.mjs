// Journey chapters are authored one file each: shared/data/act2/NN.json is stage
// 10+NN, shared/data/act3/NN.json stage 20+NN, shared/data/act4/NN.json stage 30+NN.
// The build and the node tools read them through here, so the same steps,
// words and stage row reach the battle, the quest plan and the tests.
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const acts=[2,3,4];
const hash=text=>createHash('sha1').update(text).digest('hex').slice(0,10);

// [speaker,text] is enough to write; the row keeps its own id and a calm face.
function rows(list,key){
  return list.map(([who,text,meta={}])=>[who,text,{rowId:`${key}:${hash(who+text)}`,
    ...(who==='서술'?{kind:'narration'}:{portraitExpression:'base'}),...meta}]);
}
export async function act2Chapters(){
  const out={};
  for(const act of acts){
    const folder=new URL(`./data/act${act}/`,import.meta.url);
    for(const file of (await readdir(folder)).filter(f=>/^\d\d\.json$/.test(f)).sort()){
      const at=`shared/data/act${act}/${file}`,chapter=JSON.parse(await readFile(new URL(file,folder),'utf8')),stage=(act-1)*10+Number(file.slice(0,2));
      if(chapter.stage!==stage)throw Error(at+' · 장 번호가 다릅니다.');
      const ids=new Set();
      for(const {id} of [...chapter.steps,...(chapter.uses||[])]){
        if(!id||ids.has(id))throw Error(`${at} · 목표 ID 누락 또는 중복: ${id}`);
        ids.add(id);
      }
      out[stage]=chapter;
    }
  }
  return out;
}
// Runtime plan without the words; those live in the narrative catalogue.
export const act2Plans=chapters=>Object.fromEntries(Object.entries(chapters).map(([id,{narrative,contract,...plan}])=>[id,plan]));
export function applyAct2Contracts(contracts,chapters){
  return contracts.map(row=>{
    const own=chapters[row.id];
    return own?{...row,name:own.name??row.name,steps:own.steps,objective:'act2',...own.contract}:row;
  });
}
export function applyAct2Narrative(catalogue,chapters){
  const out={...catalogue,stages:{...catalogue.stages},scenes:{...catalogue.scenes}};
  for(const [id,{narrative={}}] of Object.entries(chapters)){
    const {story=[],outro=[],beats={},events={},...rest}=narrative;
    out.stages[id]={...catalogue.stages[id],...rest,
      story:rows(story,id+'.story'),outro:rows(outro,id+'.outro'),
      beats:Object.fromEntries(Object.entries(beats).map(([key,list])=>[key,rows(list,`${id}.beats.${key}`)]))};
    for(const key of Object.keys(out.scenes))if(key.startsWith(id+'.'))delete out.scenes[key];
    for(const [key,list] of Object.entries(events)){
      const name=key.startsWith('trace-')?`${id}.${key}`:`${id}.events.${key}`;
      out.scenes[name]=rows(list,name);
    }
  }
  return out;
}

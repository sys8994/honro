// Act 2 chapters are authored one file each in shared/data/act2/NN.json.
// The build and the node tools read them through here, so the same steps,
// words and stage row reach the battle, the quest plan and the tests.
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const folder=new URL('./data/act2/',import.meta.url);
const hash=text=>createHash('sha1').update(text).digest('hex').slice(0,10);

// [speaker,text] is enough to write; the row keeps its own id and a calm face.
function rows(list,key){
  return list.map(([who,text,meta={}])=>[who,text,{rowId:`${key}:${hash(who+text)}`,
    ...(who==='서술'?{kind:'narration'}:{portraitExpression:'base'}),...meta}]);
}
export async function act2Chapters(){
  const files=(await readdir(folder)).filter(f=>/^\d\d\.json$/.test(f)).sort(),out={};
  for(const file of files){
    const chapter=JSON.parse(await readFile(new URL(file,folder),'utf8')),stage=10+Number(file.slice(0,2));
    if(chapter.stage!==stage)throw Error(`shared/data/act2/${file} · 장 번호가 다릅니다.`);
    const ids=new Set();
    for(const {id} of [...chapter.steps,...(chapter.uses||[])]){
      if(!id||ids.has(id))throw Error(`shared/data/act2/${file} · 목표 ID 누락 또는 중복: ${id}`);
      ids.add(id);
    }
    out[stage]=chapter;
  }
  return out;
}
// Runtime plan without the words; those live in the narrative catalogue.
export const act2Plans=chapters=>Object.fromEntries(Object.entries(chapters).map(([id,{narrative,contract,...plan}])=>[id,plan]));
export function applyAct2Contracts(contracts,chapters){
  return contracts.map(row=>{
    const own=chapters[row.id];
    return own?{...row,name:own.name??row.name,steps:own.steps,...own.contract}:row;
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

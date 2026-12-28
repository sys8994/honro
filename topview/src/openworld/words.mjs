// The words of the open world in the campaign's own catalogue (shared/act2-data.mjs
// does the same for a chapter when the game is built).
function mark(text){let h=2166136261;for(const c of text)h=Math.imul(h^c.codePointAt(0),16777619);return (h>>>0).toString(36);}
const rows=(list,key)=>list.map(([who,text,meta={}])=>[who,text,{rowId:`${key}:${mark(who+text)}`,...(who==='서술'?{kind:'narration'}:{portraitExpression:'base'}),...meta}]);

export function applyRows(G,stage,plan,narrative){
  const catalogue=G.HONRO_NARRATIVE_CATALOGUE,{story=[],outro=[],beats={},events={},...rest}=narrative;
  catalogue.stages[stage]={...catalogue.stages[stage],name:plan.name,...rest,story:rows(story,stage+'.story'),outro:rows(outro,stage+'.outro'),
    beats:Object.fromEntries(Object.entries(beats).map(([key,list])=>[key,rows(list,`${stage}.beats.${key}`)]))};
  for(const key of Object.keys(catalogue.scenes))if(key.startsWith(stage+'.'))delete catalogue.scenes[key];
  for(const [key,list] of Object.entries(events)){
    const name=key.startsWith('trace-')?`${stage}.${key}`:`${stage}.events.${key}`;
    catalogue.scenes[name]=rows(list,name);
  }
  const contract=G.HONRO_STAGE_CONTRACTS.find(row=>row.id===stage);
  if(contract)Object.assign(contract,{name:plan.name,steps:plan.steps,objective:'act2',summary:narrative.storySummary});
}

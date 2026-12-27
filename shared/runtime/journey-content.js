(function(G){'use strict';
const H=G.HONRO_CONTENT,D=G.HonroNarrativeCatalogue.data,clone=x=>JSON.parse(JSON.stringify(x));
// A chapter written in shared/data/act2/NN.json brings its whole rest with it:
//   narrative.rest = {place:{restName,…}, arrival:[[who,text]…], camp:[[who,text]…], talk:{archer:[[who,text]…]}}
// arrival plays first, camp follows by the fire, talk waits on each person.
const own=id=>D.stages[id]?.rest;
const storyRows=(id,key,list=[],title)=>list.map(([who,text,meta={}],i)=>[who,text,{storyId:`rest-${key}-v1-${id}`,storyTitle:title,rowId:`rest.${id}.${key}:${i}`,
 ...(who==='서술'?{kind:'narration',presentation:'inline'}:{kind:'character',portraitExpression:'base'}),...meta}]);
const places=D.places.map(place=>own(place.stageId)?.place?{...place,...own(place.stageId).place}:place);
const version=1,ending=D.endingPlace,sources={catalogue:'shared/data/narrative-current.json'},interludeSources=Object.fromEntries(Object.entries(D.stages).map(([id,s])=>[id,s.narration]));
const at=stageId=>places.find(p=>p.stageId===Number(stageId))||null;
const open=(p,id)=>!!H.stages[id-1]&&H.stages[id-1].requires.every(n=>!!p?.cleared?.[n]);
const next=p=>places.find(q=>!p?.cleared?.[q.stageId]&&open(p,q.stageId))||null;
function restPolicy(id){
 const place=at(id);
 const compiled=G.HonroTopview?.campaignRests?.[id];
 if(compiled)return compiled;
 const future=G.HONRO_REST_TYPES?.[id]??G.HonroAct6Journey?.map?.stages.find(row=>row.stageNumber===Number(id))?.restType;
 if(!place&&!future&&!H.stages.some(stage=>stage.id===Number(id)))return null;
 const type=place?.restType??future??'rest';
 return {type,departureMode:'direct',practice:type==='rest'&&place?.practice!==false&&Number(id)!==1,
  journalRole:'journal',maintenanceRole:type==='preparation'?'supplies':'campfire'};
}
function interlude(id){return own(id)?storyRows(id,'arrival',own(id).arrival,at(id)?.event):clone(D.arrivals[id]||[]);}
// null: the chapter has no rest of its own and the older conversation applies.
function camp(id){return own(id)?storyRows(id,'camp',own(id).camp,at(id)?.event):null;}
function required(profile,id){if(id!=null)return open(profile,id)?interlude(id):[];if(profile?.cleared?.[30]&&!next(profile))return clone((D.restEndings[profile.cleared[40]?40:30]??{required:[]}).required);return profile?.cleared?.[20]&&!next(profile)?clone(D.restEndings[20].required):[];}
const first={archer:1,mage:3,knight:6,occultist:11};
function optional(profile,id,cls,{debugPreviewStage=null}={}){if(!profile?.recruited?.includes(cls))return[];if(id!=null){const preview=debugPreviewStage===Number(id)&&!!at(id);if((!open(profile,id)&&!preview)||id<first[cls])return[];const mine=own(id);return mine?storyRows(id,'talk-'+cls,mine.talk?.[cls],at(id)?.restName):clone(D.optional[id]?.[cls]||[]);}const end=profile?.cleared?.[30]?30:profile?.cleared?.[20]&&!next(profile)?20:null;return end?clone(D.restEndings[end]?.optional[cls]||[]):[];}
G.HonroJourneyContent={version,sources,places,ending,at,next,restPolicy,interludeSources,interlude,camp,required,optional};
})(globalThis);

(function(G){'use strict';
const C=G.HonroNarrativeCatalogue,D=C.data,V=G.HonroStoryContentV1;
const scene=V.scene,version=V.version;
const introductions=Object.fromEntries(Object.entries(D.stages).map(([id,s])=>[id,{art:s.narrationArt,narration:s.narration,story:s.story,followups:s.storyFollowups}]));
const mapScenes=D.mapScenes,outros=Object.fromEntries(Object.entries(D.stages).map(([id,s])=>[id,s.outro])),summaries=Object.fromEntries(Object.entries(D.stages).map(([id,s])=>[id,s.storySummary]));
const events=G.HONRO_NARRATIVE_COMPAT.story.events,ledgerPages=G.HONRO_NARRATIVE_COMPAT.story.ledgerPages;
function eventLines(app,ev){const b=app.engine.b;if(b.honroCustom)return ev.lines||[];if(!C.active(b))return (b.honroNarrativeRevision===1?V:G.HonroStoryContentV0).eventLines(app,ev);
 const id=b.honroStage,hs=b.honroState;let key=`${id}.events.${ev.id}`;
 if(id===4&&ev.id==='siege-0'){const gate=b.units.find(u=>u.id==='objective');key='4.siege-0.'+(gate&&b.units.some(u=>u.side===0&&!u.dead&&Math.abs(u.x-gate.x)<420)?'near':'far');}
 if(id===5&&ev.id==='lower-beasts'){const intact=G.HonroQuestTargets.records(b).some(t=>t.id==='cliff-cleat'&&!t.broken);key='5.lower-beasts.'+(!intact?'broken':hs.ritual?.active?'intactHolding':'intactNotHolding');}
 if(id===7&&['yard-hounds','upper-crows'].includes(ev.id))key=`7.${ev.id}.`+((hs.rescuedCount||0)>=3?'afterRescue':'beforeRescue');
 if(id===8&&ev.id==='bier-crows')key='8.bier-crows.'+(G.HonroQuestTargets.records(b).some(t=>t.honroSeal&&!t.broken)?'sealsIntact':'sealsBroken');
 if(id===9&&ev.id==='evac-beasts')key='9.evac-beasts.'+((hs.receivers||0)>=2?'afterReceivers':'beforeReceivers');
 if(id===9&&ev.id==='evac-crows')key='9.evac-crows.'+(b.honroStaging?.hidden?.['npc-sodan']?'sodanHidden':(hs.receivers||0)>=2?'receiversReady':'sodanVisible');
 const rows=C.rows(key);if(rows.length&&id===1)return passLines(b,rows);return rows.length?rows:ev.lines||[];
}
// The pass as he left it. The flock may already lie under the dead tree, and
// he may have gone round the cart, or by it without a look at the bell, or have
// come back to it with the woodcutter's word to leave the bell.
const standing=(b,of)=>(b?.units||[]).some(u=>u.side===1&&!u.dead&&u.hp>0&&of(u));
const passStates={
 litText:C.lampsLit,
 downedText:b=>!standing(b,u=>(u.honroVariant||u.honroType)==='crow'),
 looseText:b=>standing(b,u=>u.honroCluster==='map3-E1'),
 bellText:b=>(b?.honroMarkers||[]).some(m=>m.id==='trace-cart'&&m.collected),
 metText:b=>!!b?.honroState?.flags?.['event:witness'],
};
const passLines=(b,rows)=>rows.map(([who,text,meta])=>{const own={...meta};let said=text;
 for(const [key,holds] of Object.entries(passStates)){if(own[key]&&holds(b))said=own[key];delete own[key];}
 return [who,said,own];});
function interaction(app,m){const b=app.engine.b;if(b.honroCustom)return m.lines||null;if(!C.active(b))return (b.honroNarrativeRevision===1?V:G.HonroStoryContentV0).interaction(app,m);const hs=b.honroState,id=b.honroStage;
 if(m.action==='readSite'){const rows=C.rows(id+'.'+m.id);return id===1?passLines(b,rows):rows;}
 if(m.action==='ledger')return C.rows('interaction.ledger');
 if(m.action==='ritual')return C.rows('interaction.ritual.currentWaterfall');
 if(m.action==='receiver'){
  if(id===9&&b.honroStaging?.entrance&&hs.receivers===1)return [];
  const key=hs.receivers===1?'interaction.receiver.first':id===10?'interaction.receiver.second.stage10':'interaction.receiver.second';
  return scene('receiver-'+id+'-'+m.id,m.label,C.rows(key),{delivery:'dialogue'});
 }
 if(m.action==='rescue'){const first=!hs.flags['story:sodan-known'];hs.flags['story:sodan-known']=true;const meta=D.rescueMetadata[m.label];if(!meta)return V.interaction(app,m);const who=app.engine.active?.name||'설오',rows=[[who,D.values['interaction.rescue.activeActor'][who],{...meta[0]}],[m.label,D.values['interaction.rescue.testimony'][m.label],{...meta[1]}]];if(first)rows.push(...C.rows('interaction.rescue.firstDisclosure.'+m.label).map(([speaker,text,meta])=>speaker==='구조자'?[who,D.values[text][who]??D.values[text]['설오'],meta]:[speaker,text,meta]));return scene('rescue-'+m.target,m.label+'의 증언',rows,{delivery:'dialogue'});}
 return null;
}
const cooperation=b=>b&&!C.active(b)?V.cooperation():C.rows('10.cooperation'),cooperationDefense=b=>b&&!C.active(b)?V.cooperationDefense():C.rows('10.cooperationDefense'),finaleMidpoint=b=>b&&!C.active(b)?V.finaleMidpoint():C.rows('10.finaleMidpoint');
function resolveDeferred(app,entry){const b=app.engine.b;if(!C.active(b))return (b.honroNarrativeRevision===1?V:G.HonroStoryContentV0).resolveDeferred(app,entry);const id=entry.lines?.[0]?.[2]?.storyId||'',hs=b.honroState;
 const post=id.includes('entry-follow-3-')&&b.units.find(u=>u.id==='midboss-stage3');
 if(post&&(post.dead||post.hp<=0)||id.includes('entry-follow-7-')&&(hs.rescuedCount||0)>=3||id.includes('entry-follow-9-')&&(hs.receivers||0)>=2||id.includes('entry-follow-10-')&&hs.sodanCoop)return[];
 const seals=G.HonroQuestTargets.records(b).some(t=>t.honroSeal&&!t.broken);return (entry.lines||[]).filter(r=>r[2]?.onlyWhile!=='sealsIntact'||seals);
}
// Talk on the way is about what still stands there. Once it is over it stays unsaid.
function beforeOutcome(app,lines){const b=app.engine?.b;return C.active(b)?b.honroStage>10?lines:lines.filter(l=>!l[2]?.storyId?.includes('entry-follow-')):V.beforeOutcome(app,lines);}
G.HonroStoryContent={version,introductions,mapScenes,outros,summaries,events,ledgerPages,scene,eventLines,interaction,resolveDeferred,beforeOutcome,cooperation,cooperationDefense,finaleMidpoint};
})(globalThis);

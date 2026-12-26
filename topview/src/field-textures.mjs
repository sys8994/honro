import {animals,partyKinds,bearingKinds} from './actors.mjs';
import {supportArtByChapter} from './support-art.mjs';

// Includes hidden speakers, chapter objectives, and variants arriving in later waves.
// Everyone of act 2 is a model: those chapters have no sheets of their own.
const chapterCast={
  1:'seolo hound crow stag ghost boar bat',
  2:'seolo damheo hound crow boar bat ghost stag funeral_bier',
  3:'seolo damheo hwigyeom ferry_warden hound ghost boar crow bat possessed mourner',
  4:'seolo damheo hwigyeom hound ghost possessed boar crow mourner stag ruin_gate',
  5:'seolo damheo medium boar mourner possessed crow hound ghost shade stag binding',
  6:'seolo damheo hwigyeom crow hound boar bat stag litter pier_warden mourner ghost lantern',
  7:'seolo damheo hwigyeom hound possessed bat lantern ghost mourner stag shade crow',
  8:'seolo damheo hwigyeom hound boar ghost crow mourner warden lantern possessed bat empty_bier binding',
  9:'seolo damheo hwigyeom sodan possessed hound crow ghost bat boar lantern mourner stag',
  10:'seolo damheo hwigyeom sodan hound lantern boar mourner medium ghost possessed crow binding'
};
const objectiveProps=['binding','ruin_gate'];
const tallIds=new Set(['pine_a','pine_b','shrine','ruin_gate','hut','shed','lookout','guardtree','bell_rack']);
// Full 3D actors and props already use models. Keep the intersection with
// the old sheets that the minimap can actually request (including aliases
// shared between an objective and a placed object).
export function minimapTextures(map,id){
  const sheets=fieldTextures({...map,objects:[]},id),used=new Map();
  for(const {asset} of map.objects){
    for(const key of [asset,asset+'-base',asset+'-roof',asset+'-crown']){
      if(sheets.has(key))used.set(key,sheets.get(key));
    }
  }
  return used;
}

export function fieldTextures(map,id){
  const files=new Map();
  for(const o of map.objects){
    if(map.meta.map3&&(o.act1Model||o.asset==='broken_pier'))continue;
    if(tallIds.has(o.asset)){for(const part of ['base',o.asset.startsWith('pine')?'crown':'roof'])files.set(o.asset+'-'+part,'props/'+o.asset+'-'+part+'.webp');}
    else if(o.deck)files.set(o.asset+'-near','props/'+o.asset+'-near.webp');
    else files.set(o.asset,'props/'+o.asset+'.webp');
  }
  for(const kind of chapterCast[id]?.split(' ')??[]){
    const key=partyKinds.includes(kind)?'party-'+kind:animals.includes(kind)?'turns-'+kind:bearingKinds.includes(kind)?'bearing-'+kind:kind;
    const dir=objectiveProps.includes(kind)?'props/':'actors/';
    files.set(key,dir+key+'.webp');
  }
  for(const key of supportArtByChapter[id]||[])files.set(key,'actors/'+key+'.webp');
  if(map.relief?.falls.length)for(const key of ['fall_veil','plunge-foam','fall-braids',...(map.relief.falls.some(f=>f.socket==='grotto')?['fall_gate']:[])])files.set(key,'props/'+key+'.webp');
  return files;
}

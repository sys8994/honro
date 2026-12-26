// 19장 · 세 번의 작별. The room of chapter 18, the day after. The bell sits, the
// cords are gone, and what people have carried in from their houses stands round it.
import {chapter} from '../act2-kit/kit.mjs';
import {bell,hall,works} from '../act2-08/hall.mjs';

const k=chapter({stage:19,title:'세 번의 작별',size:[120,118],play:[9,14,111,104],cave:true});

hall(k);
works(k,{bell:['act2-mukjong',undefined,{lift:1.15}]});

// Things from home, one household at a time.
k.prop('gift-tools','act2-tools',[48.6,69.4],{yaw:36}).prop('gift-jars','act2-jars',[72.8,70.8],{yaw:-24}).prop('gift-table','act2-offerings',[60,70.4],{face:[60,82]});
k.prop('gift-plate','act2-old-plate',[45.6,62.4],{face:[60,58]}).prop('signal-post','act2-prop-post',[76.4,66.4],{yaw:20});
k.prop('cord-west','act2-knot-loose',[36.6,50,3.4],{face:[60,58],pad:false}).prop('cord-east','act2-knot-loose',[81.6,60.8],{face:[60,58]}).prop('cord-north','act2-knot-loose',[60,28,6.8],{face:[60,58],pad:false});
k.prop('lamp-way','act2-lantern-post',[90.4,66.4]).prop('lamp-entry','act2-lantern-post',[21.6,64.6,12]).prop('lamp-north','act2-lantern-post',[56.8,27]).prop('lamp-steps','act2-lantern-post',[37.8,79.4]);

// Somebody has been in, and put back what makes them ring.
k.prop('rack-a','act2-bell-rack-tongued',[46.4,100.2,-.9],{face:[47.6,95],pad:false}).prop('rack-b','act2-bell-rack-tongued',[44.8,98.6,-.9],{face:[48,97.6],pad:false}).prop('rack-lamp','act2-sent-lamp',[48.8,99.4,-.9],{yaw:30,scale:1.3,pad:false});
k.scree().cover().cavern({density:.45});

k.anchors({start:[85,67.6],brother:[51.6,66.6],sister:[69.2,67],father:[47.6,51.4],'old-soul':[62,46.4],mark:[66.6,57.4],'bell-side':[53.6,58.6],out:[97.4,73.4,-1],
  'npc-mansu':[50.4,67.8],'npc-okbun':[70.4,68.2],'npc-gilchan':[79.4,66.2],'soul-brother':[52.8,64.8],'soul-sister':[68,65],'soul-father':[46.2,50.2],
  'trace-bowls':[57,71],'trace-candles':[74.2,61.4],exit:'out',skylight:[41.4,81,1.9],rack:[47.2,97.6]});
k.actor('npc-mansu','npc-mansu',{kind:'npc',role:'mansu',look:[52.8,64.8]}).actor('npc-okbun','npc-okbun',{kind:'npc',role:'okbun',look:[68,65]}).actor('npc-gilchan','npc-gilchan',{kind:'npc',role:'gilchan',look:[62,68]});
k.actor('soul-brother','soul-brother',{kind:'npc',role:'soul-brother',look:[50.4,67.8]}).actor('soul-sister','soul-sister',{kind:'npc',role:'soul-sister',look:[70.4,68.2]}).actor('soul-father','soul-father',{kind:'npc',role:'soul-father',look:[56,60]});
[[57.4,45.2],[60.2,43.4],[63.6,43.8],[66.4,45.6],[61.8,42]].forEach((at,i)=>k.anchor('cave-resident-old-'+(i+1),at).actor('cave-resident-old-'+(i+1),at,{kind:'npc',role:'old-'+(i+1),look:[62,50]}));
k.rest([14,110,8],{name:'벽 뒤의 통로',size:6,practice:false});
k.walk('start','sister','brother','father','old-soul','mark').walk('mark','start','out').walk('father','bell-side').walk('start','rack');
await k.build();

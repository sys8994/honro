import {cavern,forestMorning,polar} from './palettes.mjs';
import {footprints} from './prints.mjs';
const c=(...v)=>v;

// 20장. 굴 끝. The dark ends in a wood at first light. Anchors of campaign.json:
// `passage` where the light starts to turn, `mouth` where the cave ends, and
// `dawn` a point in the wood: everything within its `radius` is outdoor stone.
export default {
  profile:'act2-10',
  palette:[{...cavern,
    sun:c(1,.72,.50),strength:4.6,direction:polar(8,21),skySun:polar(8,21),shadow:1,
    sky:c(.22,.32,.50),ground:c(.13,.13,.15),fill:.72,environment:.95,
    zenith:c(.30,.42,.60),middle:c(.020,.028,.040),rim:c(.075,.080,.098),glow:c(.42,.27,.17),
    fogColor:c(.024,.033,.050),fogGlow:c(.30,.19,.12),shaft:c(.50,.36,.24),exposure:1.62},
  {...forestMorning,
    sun:c(1,.74,.50),strength:8.2,direction:polar(8,17),skySun:polar(8,11),
    sky:c(.29,.37,.56),ground:c(.15,.14,.14),fill:1.45,environment:1.25,
    zenith:c(.042,.095,.225),middle:c(.145,.225,.38),rim:c(.62,.43,.33),glow:c(1.0,.52,.25),ember:c(1.2,.50,.18),
    cloudLit:c(1.25,.74,.52),cloudShade:c(.15,.16,.23),
    fogColor:c(.155,.205,.31),fogGlow:c(.80,.50,.30),fogShape:[.0065,.10,0,.0007],hollow:[-3,3,.016,3],
    shaft:c(.46,.31,.19),ridgeSun:c(2.4,1.25,.70),ridgeSky:c(.22,.27,.40),exposure:1.28,vignette:.38}],
  blend:(b,app,ctx)=>ctx.between(ctx.eye(b,app),'passage','mouth'),
  traits:{underground:true,laid:true,rock:'limestone',day:{at:[190,36],radius:110.2,soft:6,rock:'granite',silt:[.172,.132,.092],turf:[.078,.082,.030],earth:1},woods:true,cover:true,flora:true,ring:true,leaves:true,sun:true},
  // Two pairs of small shoes, side by side, going out.
  dress(ctx){const at=ctx.anchor('trace-shoes');if(at)footprints(ctx,[{from:[at.x-3.4,at.y-1.1],to:[at.x+4.6,at.y+.5],small:.72},{from:[at.x-3.2,at.y-.3],to:[at.x+4.8,at.y+1.5],small:.94}],{opacity:.5});},
};

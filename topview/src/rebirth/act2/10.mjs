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
    sun:c(1,.70,.46),strength:6.2,direction:polar(8,17),skySun:polar(8,11),
    sky:c(.42,.50,.68),ground:c(.24,.22,.20),fill:2.3,environment:2.1,
    zenith:c(.075,.150,.31),middle:c(.27,.34,.48),rim:c(.74,.54,.42),glow:c(1.1,.62,.32),ember:c(1.2,.50,.18),
    cloudLit:c(1.6,1.05,.78),cloudShade:c(.27,.27,.36),
    fogColor:c(.27,.29,.36),fogGlow:c(.86,.56,.34),fogShape:[.012,.12,0,.0015],hollow:[-2,4,.030,3],
    shaft:c(.46,.31,.19),ridgeSun:c(3.0,1.7,1.0),ridgeSky:c(.42,.46,.62),exposure:1.22}],
  blend:(b,app,ctx)=>ctx.between(ctx.eye(b,app),'passage','mouth'),
  traits:{underground:true,rock:'limestone',day:{at:'dawn',radius:35,soft:6,rock:'granite',silt:[.250,.178,.118],turf:[.078,.082,.030],earth:1},woods:true,cover:true,flora:true,ring:true,leaves:true,sun:true},
  // Two pairs of small shoes, side by side, going out.
  dress(ctx){const at=ctx.anchor('trace-shoes');if(at)footprints(ctx,[{from:[at.x-3.4,at.y-1.1],to:[at.x+4.6,at.y+.5],small:.72},{from:[at.x-3.2,at.y-.3],to:[at.x+4.8,at.y+1.5],small:.94}],{opacity:.5});},
};

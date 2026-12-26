import c01 from './01.mjs';
import c02 from './02.mjs';
import c03 from './03.mjs';
import c04 from './04.mjs';
import c05 from './05.mjs';
import c06 from './06.mjs';
import c07 from './07.mjs';
import c08 from './08.mjs';
import c09 from './09.mjs';
import c10 from './10.mjs';

// Light, stone and moving scenery of act 2, one file a chapter. A map finds
// its own by id: act2-03-g2 is chapter 3 of the act, stage 13 of the game.
export const act2Chapters=[c01,c02,c03,c04,c05,c06,c07,c08,c09,c10];
export function act2Chapter(mapId){
  const n=+(/^act2-(\d\d)-g2/.exec(mapId??'')?.[1]??0);
  return act2Chapters[n-1]??null;
}
export const act2Stage=stage=>act2Chapters[stage-11]??null;

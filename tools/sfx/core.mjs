import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
vm.runInThisContext(await buildCore({topview:true}));
export const C=globalThis.HONRO_CORE;
vm.runInThisContext(await readFile(new URL('../../shared/runtime/world.js',import.meta.url),'utf8'));

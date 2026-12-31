/** 기예 설명의 원문은 topview/src/armory-copy.mjs 한 곳에 있다. */
export const skillPlayNotes=(id:string):string=>(globalThis as any).HonroTopview?.armoryRules?.[id]?.[1]??'';

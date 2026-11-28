// Distributors and the image encoder use exactly the bitmap list consumed at entry.
import fs from 'node:fs/promises';
import {fieldTextures} from '../src/field-textures.mjs';

const textures=new Set();
for(let id=1;id<=10;id++){
  const name=id===1?'yeonmok':'act1-'+String(id).padStart(2,'0');
  const map=JSON.parse(await fs.readFile(new URL('../data/'+name+'.json',import.meta.url),'utf8'));
  for(const value of fieldTextures(map,id).values())textures.add(value);
}
console.log([...textures].sort().join('\n'));

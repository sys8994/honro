import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

// Three r179 keys WebGLObjects (including bone textures) by render.frame,
// but advances it between collecting visible meshes and drawing depth.
// The next render can then skip a changed pose. Give both passes the same
// frame from the start. Recheck this backport on a Three upgrade.
const renderFrame={
  name:'three-render-frame',
  setup(builder){
    builder.onLoad({filter:/[/\\]three\.module\.js$/}, async ({path})=>{
      const source=await readFile(path,'utf8');
      const start='renderListStack.push( currentRenderList );';
      const advance='this.info.render.frame ++;';
      if(source.split(start).length!==2||source.split(advance).length!==2||
         source.indexOf(start)>source.indexOf(advance))throw Error('Review Three render.frame ordering');
      return {contents:source.replace(advance,'').replace(start,start+'\n'+advance)};
    });
  }
};

await build({entryPoints:['world-api.source.mjs'],bundle:true,format:'esm',minify:true,
  legalComments:'inline',outfile:'world-api.mjs',plugins:[renderFrame]});

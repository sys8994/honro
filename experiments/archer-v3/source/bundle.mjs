import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
const [model='Archer.glb',output='Archer.html']=process.argv.slice(2)
const {outputFiles}=await build({entryPoints:['studio.js'],bundle:true,minify:true,format:'iife',write:false,legalComments:'inline',target:'es2022'})
let source=await readFile('studio.html','utf8')
for(const [marker,path] of [['GLB',model],['PORTRAIT','brief/references/portrait.png'],['SHEET','brief/references/sheet.png']]){
 const encoded=model==='--external'||(marker!=='GLB'&&!existsSync(path))?'':(await readFile(path)).toString('base64')
 source=source.replace('__'+marker+'__',()=>encoded)
}
source=source.replace('__APP__',()=>outputFiles[0].text.replaceAll('</script','<\\/script'))
const license=await readFile('node_modules/three/LICENSE','utf8')
source=source.replace('<head>','<head>\n<!-- https://threejs.org/   r179\n'+license+'-->')
await writeFile(output,source)

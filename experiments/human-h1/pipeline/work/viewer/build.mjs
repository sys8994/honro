// node build.mjs [--dev] : bundles src/ and three.js (MIT, from node_modules) into dist/ (or the folder in the variable OUT), no network needed afterwards
import { build } from './build/node_modules/esbuild/lib/main.js'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(root, process.env.OUT || 'dist'); fs.mkdirSync(out, { recursive: true });
await build({ entryPoints: [root + '/src/app.js'], bundle: true, minify: !process.argv.includes('--dev'), format: 'iife', target: ['es2020', 'safari15'], outfile: out + '/app.js', nodePaths: [root + '/build/node_modules'], legalComments: 'eof', logLevel: 'warning', define: { 'process.env.NODE_ENV': '"production"' } });
for (const f of ['index.html', 'style.css', 'poster_wide.webp', 'poster_tall.webp']) fs.copyFileSync(`${root}/src/${f}`, `${out}/${f}`);
fs.copyFileSync(root + '/build/node_modules/three/LICENSE', out + '/THREE-LICENSE.txt'); console.log('app.js', Math.round(fs.statSync(out + '/app.js').size / 1024), 'KB');

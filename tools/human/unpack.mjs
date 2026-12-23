#!/usr/bin/env node
// Decodes a packed GLB to plain floats for the numpy steps. node unpack.mjs in.glb out.glb   (HONRO_GLTF_TOOLS = folder with node_modules)
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import path from 'node:path';
const req=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??'/home/user/gltf-tools','x.js')),load=m=>import(pathToFileURL(req.resolve(m)).href);
const {NodeIO}=await load('@gltf-transform/core'),{ALL_EXTENSIONS}=await load('@gltf-transform/extensions'),{dequantize}=await load('@gltf-transform/functions'),{MeshoptDecoder}=await load('meshoptimizer');
await MeshoptDecoder.ready;const [src,dst]=process.argv.slice(2);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}),doc=await io.read(src);
await doc.transform(dequantize());for(const e of doc.getRoot().listExtensionsUsed())if(/meshopt|quantization/.test(e.extensionName))e.dispose();
await io.write(dst,doc);

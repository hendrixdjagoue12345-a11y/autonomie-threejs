import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {GLTFLoader} from '../dist/vendor/GLTFLoader.js';
const root = new URL('../',import.meta.url);
const manifest = JSON.parse(await readFile(new URL('docs/resources.json',root),'utf8'));
let changed = false;
for(const item of manifest.files){
  const bytes = await readFile(new URL(item.path,root));
  const hash = createHash('sha256').update(bytes).digest('hex');
  if(hash!==item.sha256){changed=true;console.log(`Modifié depuis le kit : ${item.path}`);}
}
for(const name of ['manta','porte']){
 const bytes=await readFile(new URL(`dist/assets/${name}.glb`,root));
 const result=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 let meshes=0;result.scene.traverse(object=>{if(object.isMesh)meshes++;});
 if(meshes<=20)throw new Error(`${name}.glb incomplet : ${meshes} meshes`);
 console.log(`GLB lisible : ${name}.glb (${meshes} meshes)`);
}
const poster=await readFile(new URL('dist/assets/hero.webp',root));
if(poster.toString('ascii',0,4)!=='RIFF' || poster.toString('ascii',8,12)!=='WEBP')throw new Error('Affiche WebP invalide');
console.log(changed?'Ressources lisibles ; variantes locales signalées.':'Ressources du kit présentes, intègres et lisibles.');

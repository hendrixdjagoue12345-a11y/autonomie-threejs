import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
let failed = false;
for (const name of ['app','mission','optics','canvas-view','webgl-view','audio']) {
  const file = fileURLToPath(new URL(`../dist/${name}.js`,import.meta.url));
  const result = spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
  if(result.status!==0){failed=true;console.error(result.stderr);}else console.log(`Syntaxe OK : ${name}.js`);
}
process.exitCode = failed ? 1 : 0;

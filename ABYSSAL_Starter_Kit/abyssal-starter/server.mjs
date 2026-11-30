import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('./dist/', import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const port = Number(process.env.PORT || 8000);
http.createServer(async (req,res) => {
  try {
    const name = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const target = path.resolve(root,'.'+(name==='/'?'/index.html':name));
    if (!target.startsWith(path.resolve(root)+path.sep)) {res.writeHead(403);res.end();return;}
    const content = await readFile(target);
    res.writeHead(200,{'Content-Type':types[path.extname(target)] || 'application/octet-stream'});
    res.end(content);
  } catch {res.writeHead(404);res.end('Fichier introuvable.');}
}).listen(port,'0.0.0.0',()=>console.log(`ABYSSAL : http://localhost:${port}`));

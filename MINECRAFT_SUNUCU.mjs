// Sıfır bağımlılıklı kalıcı yerel Minecraft sunucusu (Node.js yerleşik modüller)
// Kullanım: node MINECRAFT_SUNUCU.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..'); // PARKUR GAMES kök klasörü
const PORT = 4175;
const HOST = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const target = urlPath === '/' ? '/MİNECRAFT/index.html' : urlPath;
  const fullPath = path.resolve(ROOT, '.' + target);
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Yasak');
    return;
  }
  fs.stat(fullPath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404);
      res.end('Dosya bulunamadi');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`MINECRAFT zaten calisiyor: http://${HOST}:${PORT}/M%C4%B0NECRAFT/index.html`);
    process.exit(0);
  }
  console.error(err);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('===============================================');
  console.log('  MINECRAFT LOCAL SUNUCU HAZIR!');
  console.log(`  Adres: http://${HOST}:${PORT}/M%C4%B0NECRAFT/index.html`);
  console.log('  Kapatmak icin bu pencereyi kapatabilirsin.');
  console.log('===============================================');
});

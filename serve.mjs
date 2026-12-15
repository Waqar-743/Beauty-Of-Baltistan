import { createServer } from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

async function handleRequest(req, res) {
  try {
    let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';

    const filePath = path.normalize(path.join(ROOT, pathname));
    const relative = path.relative(ROOT, filePath);
    if (path.isAbsolute(relative) || relative.split(path.sep).some(part => part.startsWith('.'))) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    const data = await fs.readFile(filePath);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
        .end(`<!DOCTYPE html><meta charset="utf-8"><body style="background:#12100d;color:#f4ecdd;font-family:sans-serif;display:grid;place-items:center;height:100vh"><div><h1>404</h1><p>Page not found.</p><a style="color:#e0a458" href="/index.html">Back to Baltistan</a></div></body>`);
    } else {
      res.writeHead(500).end('Internal error');
    }
  }
}

export function serve(start = '/') {
  const server = createServer((req, res) => {
    if (start !== '/' && req.url === '/') {
      res.writeHead(302, { Location: start }).end();
      return;
    }
    handleRequest(req, res);
  });
  let port = PORT;
  server.on('error', error => {
    if (error.code !== 'EADDRINUSE' || process.env.PORT || port >= PORT + 10) throw error;
    server.listen(++port, 'localhost');
  });
  server.on('listening', () => {
    console.log('Beauty of Baltistan  http://localhost:' + port + start);
  });
  server.listen(port, 'localhost');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) serve();

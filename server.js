const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const root = __dirname;
const port = Number(process.env.PORT || 3000);
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf'
};

function readEnv() {
  const content = fs.readFileSync(path.join(root, '.env'), 'utf8');
  const values = {};
  for (const line of content.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) continue;
    const equalsAt = clean.indexOf('=');
    if (equalsAt < 1) continue;
    values[clean.slice(0, equalsAt).trim()] = clean.slice(equalsAt + 1).trim();
  }
  return values;
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' });
    response.end('Method not allowed');
    return;
  }

  if (url.pathname === '/api/config') {
    try {
      const body = JSON.stringify(readEnv());
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });
      response.end(body);
    } catch (error) {
      console.error('Could not read .env:', error.message);
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Server configuration could not be loaded. Check the .env file.');
    }
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400);
    response.end('Bad request');
    return;
  }
  if (pathname === '/') pathname = '/index.html';
  const filePath = path.resolve(root, `.${pathname}`);
  const hasHiddenSegment = pathname.split(/[\\/]+/).some(segment => segment.startsWith('.'));
  if (!filePath.startsWith(`${root}${path.sep}`) || hasHiddenSegment) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  fs.readFile(filePath, (error, contents) => {
    if (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500);
      response.end(error.code === 'ENOENT' ? 'Not found' : 'Server error');
      return;
    }
    response.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    response.end(contents);
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`App running at http://localhost:${port}`);
  const networkInterfaces = os.networkInterfaces();
  const localAddresses = Object.values(networkInterfaces)
    .flatMap(addresses => addresses || [])
    .filter(address => address.family === 'IPv4' && !address.internal)
    .map(address => address.address);
  for (const address of localAddresses) {
    console.log(`On your local network: http://${address}:${port}`);
  }
});

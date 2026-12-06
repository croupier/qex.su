import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// Локальный просмотр сайта: корнем служит dist/, как на GitHub Pages после сборки.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = join(root, "dist");
const port = Number(process.env.PORT ?? 8080);

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

const exists = async (path) => {
  try {
    await readFile(path);
    return true;
  } catch {
    return false;
  }
};

const send = async (response, status, path) => {
  const body = await readFile(path);
  response.writeHead(status, { "content-type": types[extname(path)] ?? "application/octet-stream" }).end(body);
};

createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${port}`);
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith("/")) path += "index.html";

  const target = join(site, path);
  // Путь должен остаться внутри dist/: без этого ../ читает файл вне сайта.
  if (!target.startsWith(site + sep)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  if (await exists(target)) {
    await send(response, 200, target);
    return;
  }

  const notFound = join(site, "404.html");
  if (await exists(notFound)) {
    await send(response, 404, notFound);
    return;
  }

  response.writeHead(404).end("Not found: запустите npm run build");
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port} — раздаётся ${site}`));

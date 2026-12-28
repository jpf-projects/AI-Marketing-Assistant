/**
 * Servidor LOCAL para desenvolvimento no VS Code.
 * Sem dependências; em produção a Vercel serve a pasta public diretamente.
 */
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..", "public");
const PORT = Number(process.env.PORT || 8080);
const HOST = "127.0.0.1";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".mp4": "video/mp4"
};

function sendFile(req, res) {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    res.writeHead(400).end("Requisição inválida");
    return;
  }
  const filePath = path.resolve(ROOT, "." + (pathname === "/" ? "/index.html" : pathname));
  const relative = path.relative(ROOT, filePath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    res.writeHead(403).end("Acesso negado");
    return;
  }
  fs.stat(filePath, (error, stat) => {
    if (error || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Arquivo não encontrado");
      return;
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    const headers = { "Content-Type": type, "Cache-Control": "no-store", "Accept-Ranges": "bytes" };
    // O suporte a ranges permite carregar o vídeo corretamente em navegadores mobile.
    let start = 0, end = stat.size - 1, status = 200;
    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) {
        res.writeHead(416, { "Content-Range": "bytes */" + stat.size }).end();
        return;
      }
      if (match[1]) {
        start = Number(match[1]);
        if (match[2]) end = Math.min(Number(match[2]), end);
      } else {
        start = Math.max(0, stat.size - Number(match[2]));
      }
      if (start > end || start >= stat.size) {
        res.writeHead(416, { "Content-Range": "bytes */" + stat.size }).end();
        return;
      }
      status = 206;
      headers["Content-Range"] = "bytes " + start + "-" + end + "/" + stat.size;
    }
    headers["Content-Length"] = end - start + 1;
    res.writeHead(status, headers);
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(filePath, { start, end }).on("error", () => res.destroy()).pipe(res);
  });
}
const server = http.createServer(sendFile);
console.log("Iniciando servidor local...");
server.on("error", error => {
  console.error(error.code === "EADDRINUSE"
    ? "A porta " + PORT + " já está em uso. Feche outro servidor ou escolha PORT."
    : error.message);
  process.exitCode = 1;
});
server.listen(PORT, HOST, () => console.log("Quiz disponível em http://" + HOST + ":" + PORT));
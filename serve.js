const http = require("http");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const ROOT_DIR = path.resolve(__dirname);
const HOST = "127.0.0.1";
const MAX_PORT_ATTEMPTS = 20;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

const args = process.argv.slice(2);
const shouldOpen = args.includes("--open") || args.includes("-o");
const numericArg = args.find((a) => /^\d+$/.test(a));
const initialPort = Number(numericArg || process.env.PORT || 3000);

function openBrowser(url) {
  if (process.platform === "win32") {
    execFile("cmd", ["/c", "start", "", url], { windowsHide: true }, () => {});
  } else if (process.platform === "darwin") {
    execFile("open", [url], () => {});
  } else {
    execFile("xdg-open", [url], () => {});
  }
}

function resolveSafePath(reqUrl) {
  let pathname = "/";
  try {
    pathname = decodeURIComponent((reqUrl || "/").split("?")[0]);
  } catch {
    return null;
  }

  if (pathname === "/") {
    pathname = "/index.html";
  }

  const relative = pathname.replace(/^\/+/, "");
  const resolved = path.resolve(ROOT_DIR, relative);
  if (resolved !== ROOT_DIR && !resolved.startsWith(ROOT_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const filePath = resolveSafePath(req.url);
  if (!filePath) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });

    if (req.method === "HEAD") {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      }
      res.end("Internal Server Error");
    });
    stream.pipe(res);
  });
});

function listenWithFallback(port, attempt = 0) {
  const onError = (err) => {
    server.removeListener("listening", onListening);
    if (err && err.code === "EADDRINUSE" && attempt < MAX_PORT_ATTEMPTS) {
      listenWithFallback(port + 1, attempt + 1);
      return;
    }
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  };

  const onListening = () => {
    server.removeListener("error", onError);
    const url = `http://localhost:${port}`;
    console.log(`Serving Rec at ${url}`);
    console.log("Press Ctrl+C to stop.");
    if (shouldOpen) {
      openBrowser(url);
    }
  };

  server.once("error", onError);
  server.once("listening", onListening);
  server.listen(port, HOST);
}

listenWithFallback(initialPort);

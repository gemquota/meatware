import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT) || 3000;
const host = "0.0.0.0";

const blockedPrefixes = [
  "/node_modules",
  "/src",
  "/scripts",
  "/tests",
  "/docs",
  "/server.js",
  "/package.json",
  "/package-lock.json",
  "/bun.lock",
  "/bun.lockb",
  "/Cargo.toml",
  "/VERSION",
];

const blockedExts = new Set([".md", ".toml", ".lock", ".log"]);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  let pathname;
  try {
    pathname = decodeURIComponent(req.path);
  } catch {
    return res.status(400).type("text/plain").send("Bad request");
  }
  if (pathname.includes("\\") || pathname.includes("\0")) {
    return res.status(400).type("text/plain").send("Bad request");
  }
  const normalized = path.posix.normalize(pathname);
  const resolved = path.resolve(__dirname, `.${normalized}`);
  const insideRoot = resolved === __dirname || resolved.startsWith(__dirname + path.sep);
  if (
    !insideRoot ||
    normalized.split("/").some((segment) => segment.startsWith(".")) ||
    blockedPrefixes.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)) ||
    blockedExts.has(path.posix.extname(normalized).toLowerCase())
  ) {
    return res.status(404).type("text/plain").send("Not found");
  }
  return next();
});

app.use(
  express.static(__dirname, {
    dotfiles: "ignore",
    index: "index.html",
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".html") || filePath.endsWith(".js")) {
        res.setHeader("Cache-Control", "no-store");
      }
    },
  })
);

app.use((req, res) => {
  if (req.method === "GET" && !path.extname(req.path)) {
    res.setHeader("Cache-Control", "no-store");
    return res.sendFile(path.join(__dirname, "index.html"));
  }
  return res.status(404).type("text/plain").send("Not found");
});

app.listen(port, host, () => {
  console.log(`Meatware server listening on http://${host}:${port}`);
});

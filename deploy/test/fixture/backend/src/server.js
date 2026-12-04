import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = process.cwd();
const env = Object.fromEntries((fs.existsSync(".env") ? fs.readFileSync(".env","utf8") : "").split("\n").filter(Boolean).map(l => l.split("=")));
if (fs.existsSync(path.join(root, "CRASH"))) throw new Error("deliberate crash");
const uploadDir = path.resolve(root, process.env.UPLOAD_DIR || env.UPLOAD_DIR || "uploads");
let revision; try { revision = fs.readFileSync(path.join(root, "REVISION"), "utf8").trim(); } catch {}
http.createServer((req, res) => {
  if (req.url === "/api/health") { res.setHeader("content-type","application/json"); return res.end(JSON.stringify({ status: "ok", db: env.DB === "ok" ? "connected" : "unreachable", revision, uploadDir })); }
  if (req.url.startsWith("/uploads/")) { const f = path.join(uploadDir, path.basename(req.url)); if (fs.existsSync(f)) return res.end(fs.readFileSync(f)); res.statusCode = 404; return res.end("nf"); }
  res.statusCode = 404; res.end("nf");
}).listen(5000, "127.0.0.1", () => console.log("api up", revision, uploadDir));

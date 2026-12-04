const fs = require("node:fs");
if (fs.existsSync("BREAK_BUILD")) { console.error("deliberate build failure"); process.exit(1); }
if (!fs.readFileSync(".env.local", "utf8").includes("SITE_URL")) { console.error("env.local missing"); process.exit(1); }
const hadCache = fs.existsSync(".next/cache/marker");
fs.mkdirSync(".next/cache", { recursive: true });
fs.writeFileSync(".next/cache/marker", "x");
fs.writeFileSync(".next/BUILD", String(Date.now()));
console.log("built; cache reused:", hadCache);

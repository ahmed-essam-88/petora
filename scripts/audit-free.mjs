// Final free-stack audit: scans source + dependencies for paid/forbidden services and lists every external network host.
import fs from "node:fs"; import path from "node:path";
const FORBIDDEN = ["firebase", "firestore", "supabase", "openai", "anthropic", "api.openai.com", "generativelanguage.googleapis", "stripe", "sendgrid", "mailgun", "twilio", "mapbox", "googleapis.com/maps", "algolia", "cloudinary", "aws-sdk", "@vercel/postgres", "@vercel/blob"];
const SKIP = new Set(["node_modules", ".next", ".git", "uploads", "data"]); const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { if (SKIP.has(f)) continue; const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx|mjs|json|css|sql|md)$/.test(f) && files.push(p); } })(".");
let bad = 0; const hosts = new Set();
for (const f of files) { if (f.endsWith("audit-free.mjs") || f.endsWith("package-lock.json") || f.endsWith("FREE_SERVICES.md")) continue; const s = fs.readFileSync(f, "utf8").toLowerCase();
  for (const w of FORBIDDEN) if (s.includes(w)) { console.log(`FORBIDDEN "${w}" in ${f}`); bad++; }
  if (/\.(ts|tsx)$/.test(f)) for (const m of fs.readFileSync(f, "utf8").matchAll(/https?:\/\/([a-z0-9.\-]+)/gi)) hosts.add(m[1]); }
console.log("External hosts referenced in code:", [...hosts].sort().join(", "));
console.log(bad ? `AUDIT FAILED (${bad})` : "AUDIT PASSED: no paid or forbidden services found."); process.exit(bad ? 1 : 0);

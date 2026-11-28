// One-time setup of the free remote DB: applies migrations, then seeds labelled demo data.
import fs from "node:fs";
import path from "node:path";
import { db } from "../lib/db";
import { seedDemo } from "../lib/seed";
const d = db();
d.exec("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT DEFAULT (datetime('now')))");
const done = new Set(d.prepare("SELECT name FROM _migrations").all().map((r: any) => r.name));
for (const f of fs.readdirSync("migrations").filter((x) => x.endsWith(".sql")).sort()) {
  if (done.has(f)) continue;
  for (const st of fs.readFileSync(path.join("migrations", f), "utf8").replace(/^\s*--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean)) { try { d.exec(st); } catch (e: any) { if (!/already exists/.test(String(e.message))) throw e; } }
  d.prepare("INSERT INTO _migrations(name) VALUES (?)").run(f);
  console.log("applied", f);
}
const r: any = seedDemo();
console.log(r.skipped ? "seed already present" : "seeded");

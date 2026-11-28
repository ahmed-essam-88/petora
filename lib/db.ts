// SQLite via Node's built-in node:sqlite (Node >= 22.5). Zero native dependencies, zero cost.
import fs from "node:fs";
import path from "node:path";
import { remoteEnabled, openRemote } from "./remote";

type DB = {
  exec(sql: string): void;
  prepare(sql: string): { all(...p: any[]): any[]; get(...p: any[]): any; run(...p: any[]): { changes: number | bigint; lastInsertRowid: number | bigint } };
  close(): void;
};
const g = globalThis as any;

export function openDb(file = process.env.DATABASE_FILE || (process.env.VERCEL ? "/tmp/petora.db" : "./data/petora.db")): DB {
  if (remoteEnabled()) return openRemote();
  const abs = path.resolve(file);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const sqlite = (process as any).getBuiltinModule("node:sqlite");
  const db = new sqlite.DatabaseSync(abs);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  return db as DB;
}
export function db(): DB {
  if (!g.__petoraDb) { g.__petoraDb = openDb(); if (!remoteEnabled()) migrate(g.__petoraDb); }
  return g.__petoraDb;
}
export function migrate(d: DB, dir = path.resolve("migrations")) {
  d.exec("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT DEFAULT (datetime('now')))");
  const done = new Set(d.prepare("SELECT name FROM _migrations").all().map((r: any) => r.name));
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    d.exec("BEGIN");
    try { d.exec(fs.readFileSync(path.join(dir, f), "utf8")); d.prepare("INSERT INTO _migrations(name) VALUES (?)").run(f); d.exec("COMMIT"); }
    catch (e) { d.exec("ROLLBACK"); throw e; }
  }
}
export function tx<T>(fn: () => T): T {
  const d = db(); d.exec("BEGIN IMMEDIATE");
  try { const r = fn(); d.exec("COMMIT"); return r; } catch (e) { d.exec("ROLLBACK"); throw e; }
}
export const q = (sql: string, ...p: any[]) => db().prepare(sql).all(...p) as any[];
export const one = (sql: string, ...p: any[]) => db().prepare(sql).get(...p) as any;
export const run = (sql: string, ...p: any[]) => db().prepare(sql).run(...p);
export function audit(userId: number | null, action: string, detail = "") { run("INSERT INTO audit_log(user_id,action,detail) VALUES (?,?,?)", userId, action, detail); }
export function notify(userId: number, title: string, body = "", link = "") { run("INSERT INTO notifications(user_id,title,body,link) VALUES (?,?,?,?)", userId, title, body, link); }
export function setting(key: string, fallback = ""): string { const r = one("SELECT value FROM settings WHERE key=?", key); return r ? r.value : fallback; }

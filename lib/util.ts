export const money = (cents: number, cur = "EGP") => `${(cents / 100).toFixed(2)} ${cur}`;
export const ref = (p: string) => p + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();
export const esc = (s: unknown) => String(s ?? "");
export function bad(cond: any, msg: string): asserts cond { if (!cond) { const { HttpError } = require("./auth"); throw new HttpError(400, msg); } }
export const nowLocal = () => { const d = new Date(); const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
export const SPECIES = ["dog", "cat", "bird", "rabbit", "fish", "reptile", "other"];
export const SERVICE_TYPES = ["grooming", "sitting", "boarding", "training", "walking", "transport", "veterinary"];

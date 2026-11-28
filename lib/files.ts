import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
export const uploadDir = () => { const d = path.resolve(process.env.UPLOAD_DIR || (process.env.VERCEL ? "/tmp/uploads" : "./uploads")); fs.mkdirSync(d, { recursive: true }); return d; };
const MAGIC: [string, number[], string][] = [["image/jpeg", [0xff, 0xd8, 0xff], "jpg"], ["image/png", [0x89, 0x50, 0x4e, 0x47], "png"], ["image/gif", [0x47, 0x49, 0x46, 0x38], "gif"], ["application/pdf", [0x25, 0x50, 0x44, 0x46], "pdf"]];
export function sniff(buf: Buffer): { mime: string; ext: string } | null {
  for (const [mime, sig, ext] of MAGIC) if (sig.every((b, i) => buf[i] === b)) return { mime, ext };
  if (buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}
export function saveUpload(buf: Buffer, kind: "pub" | "doc") {
  const t = sniff(buf); if (!t) throw new Error("Unsupported file type. Allowed: JPG, PNG, GIF, WEBP, PDF");
  if (kind === "pub" && t.mime === "application/pdf") throw new Error("Photos must be images");
  const name = `${kind}-${crypto.randomBytes(12).toString("hex")}.${t.ext}`;
  fs.writeFileSync(path.join(uploadDir(), name), buf); return name;
}
export const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", pdf: "application/pdf" };

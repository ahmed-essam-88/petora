import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentUser, canAccessPet } from "@/lib/auth";
import { one } from "@/lib/db";
import { uploadDir, MIME } from "@/lib/files";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: { name: string } }) {
  const n = params.name;
  if (!/^(pub|doc)-[a-f0-9]{24}\.(jpg|png|gif|webp|pdf)$/.test(n)) return new NextResponse("Not found", { status: 404 });
  if (n.startsWith("doc-")) { // medical documents: only people with access to the pet
    const u = currentUser(); const r = one("SELECT pet_id FROM medical_records WHERE file_path=?", n);
    if (!u || !r || !canAccessPet(u, r.pet_id)) return new NextResponse("Forbidden", { status: 403 });
  }
  const p = path.join(uploadDir(), n); if (!fs.existsSync(p)) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(fs.readFileSync(p), { headers: { "content-type": MIME[n.split(".").pop()!], "cache-control": n.startsWith("pub-") ? "public, max-age=86400" : "private, no-store", "x-content-type-options": "nosniff", "content-disposition": "inline" } });
}

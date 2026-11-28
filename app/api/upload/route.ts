import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { saveUpload } from "@/lib/files";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const u = currentUser(); if (!u) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const origin = req.headers.get("origin"), host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
  const form = await req.formData(); const f = form.get("file"); const kind = form.get("kind") === "doc" ? "doc" : "pub";
  if (!(f instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (f.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Max file size is 5 MB" }, { status: 413 });
  try { return NextResponse.json({ file: saveUpload(Buffer.from(await f.arrayBuffer()), kind) }); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}

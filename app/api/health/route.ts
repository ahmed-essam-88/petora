export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { one } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ ok: true, users: one("SELECT COUNT(*) c FROM users").c, demo: !!process.env.VERCEL }); }

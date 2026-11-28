import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { runReminders } from "@/lib/reminders";
export const dynamic = "force-dynamic";
// Optional: call from any free cron (GitHub Actions, cron-job.org) with header x-cron-secret = CRON_SECRET.
export async function POST(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("x-cron-secret") !== process.env.CRON_SECRET) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const users = q("SELECT id FROM users WHERE role='owner'"); for (const u of users) runReminders(u.id); return NextResponse.json({ processed: users.length });
}

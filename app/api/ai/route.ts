import { NextResponse } from "next/server";
import { aiStatus, askAi, isEmergency, EMERGENCY_REPLY } from "@/lib/ai";
import { currentUser } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json(await aiStatus()); }
export async function POST(req: Request) {
  if (!currentUser()) return NextResponse.json({ error: "Please sign in to use the assistant" }, { status: 401 });
  const { messages } = await req.json().catch(() => ({ messages: [] }));
  if (!Array.isArray(messages) || !messages.length) return NextResponse.json({ error: "No message" }, { status: 400 });
  const last = String(messages[messages.length - 1]?.content || "");
  const ar = /[\u0600-\u06FF]/.test(last);
  if (isEmergency(last)) return NextResponse.json({ reply: ar ? EMERGENCY_REPLY.ar : EMERGENCY_REPLY.en, emergency: true, model: null });
  const st = await aiStatus();
  if (!st.available) return NextResponse.json({ error: "AI assistant is unavailable: " + st.reason, unavailable: true }, { status: 503 });
  try { return NextResponse.json({ reply: await askAi(messages), model: st.model, disclaimer: true }); }
  catch (e: any) { return NextResponse.json({ error: "The AI model failed to answer: " + e.message }, { status: 502 }); }
}

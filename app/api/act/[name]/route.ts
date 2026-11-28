import { NextResponse } from "next/server";
import { dispatch } from "@/lib/actions";
import { currentUser, HttpError, setSessionCookie, destroySession } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function POST(req: Request, { params }: { params: { name: string } }) {
  try {
    // CSRF defence: JSON only + same-origin
    const origin = req.headers.get("origin"); const host = req.headers.get("host");
    if (origin && host && new URL(origin).host !== host) throw new HttpError(403, "Cross-site request blocked");
    if (!(req.headers.get("content-type") || "").includes("application/json")) throw new HttpError(415, "JSON required");
    const body = await req.json().catch(() => ({}));
    if (params.name === "auth.logout") { destroySession(); return NextResponse.json({ ok: true }); }
    const out = dispatch(params.name, currentUser(), body);
    if (out && out.session) { setSessionCookie(out.session.token, out.session.maxAge); delete out.session; }
    if (out && out.relogin) destroySession();
    return NextResponse.json(out ?? { ok: true });
  } catch (e: any) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    const msg = /UNIQUE/.test(String(e?.message)) ? "That conflicts with an existing record" : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: /UNIQUE/.test(String(e?.message)) ? 409 : 500 });
  }
}

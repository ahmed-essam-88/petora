import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { one, run, q, audit } from "./db";

export type Role = "owner" | "clinic" | "vet" | "shop" | "shelter" | "provider" | "admin";
export type User = { id: number; email: string; name: string; role: Role; locale: string; phone?: string; city?: string; status: string };
export const ROLES: Role[] = ["owner", "clinic", "vet", "shop", "shelter", "provider", "admin"];
export const SELF_REGISTER_ROLES: Role[] = ["owner", "clinic", "vet", "shop", "shelter", "provider"]; // admin can never self-register

export const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const hashPassword = (p: string) => bcrypt.hashSync(p, 10);
export const checkPassword = (p: string, h: string) => bcrypt.compareSync(p, h);

export function validatePassword(p: string): string | null {
  if (typeof p !== "string" || p.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) return "Password must contain letters and numbers";
  return null;
}
export function rateLimited(key: string, max = 8, windowSec = 600): boolean {
  const now = Date.now();
  run("DELETE FROM login_attempts WHERE at < ?", now - windowSec * 1000);
  const n = one("SELECT COUNT(*) c FROM login_attempts WHERE key=?", key).c;
  return n >= max;
}
export function recordFailure(key: string) { run("INSERT INTO login_attempts(key,at) VALUES (?,?)", key, Date.now()); }

export function createSession(userId: number): { token: string; maxAge: number } {
  const token = crypto.randomBytes(32).toString("hex");
  const maxAge = 60 * 60 * 24 * 14;
  run("INSERT INTO sessions(id,user_id,expires_at) VALUES (?,?,datetime('now', ?))", sha(token), userId, `+${maxAge} seconds`);
  return { token, maxAge };
}
export function setSessionCookie(token: string, maxAge: number) {
  cookies().set("petora_session", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", maxAge });
}
export function destroySession() {
  const t = cookies().get("petora_session")?.value;
  if (t) run("DELETE FROM sessions WHERE id=?", sha(t));
  cookies().delete("petora_session");
}
export function currentUser(): User | null {
  const t = cookies().get("petora_session")?.value;
  if (!t) return null;
  const u = one(`SELECT u.id,u.email,u.name,u.role,u.locale,u.phone,u.city,u.status FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires_at > datetime('now')`, sha(t));
  if (!u || u.status !== "active") return null;
  return u as User;
}
export function requireUser(roles?: Role[]): User {
  const u = currentUser();
  if (!u) throw new HttpError(401, "Please sign in");
  if (roles && !roles.includes(u.role)) throw new HttpError(403, "You do not have access to this");
  return u;
}
export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

// The business profile(s) a user manages
export function myBusinesses(userId: number, kind?: string) {
  return q(`SELECT * FROM businesses WHERE owner_user_id=? ${kind ? "AND kind=?" : ""}`, ...(kind ? [userId, kind] : [userId]));
}
// A vet works at a clinic through a doctors row. A clinic user owns the clinic business.
export function clinicIdsFor(user: User): number[] {
  if (user.role === "clinic") return myBusinesses(user.id, "clinic").map((b: any) => b.id);
  if (user.role === "vet") return q("SELECT DISTINCT clinic_id FROM doctors WHERE user_id=?", user.id).map((r: any) => r.clinic_id);
  return [];
}
// Medical-record access: pet owner, or clinic staff holding a non-cancelled appointment for this pet at their clinic. Admins have NO access.
export function canAccessPet(user: User, petId: number): boolean {
  const pet = one("SELECT owner_id FROM pets WHERE id=?", petId);
  if (!pet) return false;
  if (pet.owner_id === user.id) return true;
  if (user.role === "clinic" || user.role === "vet") {
    const ids = clinicIdsFor(user);
    if (!ids.length) return false;
    const r = one(`SELECT 1 x FROM appointments a JOIN slots s ON s.id=a.slot_id JOIN doctors d ON d.id=s.doctor_id
      WHERE a.pet_id=? AND a.status IN ('booked','completed') AND d.clinic_id IN (${ids.map(() => "?").join(",")}) LIMIT 1`, petId, ...ids);
    return !!r;
  }
  return false;
}
export function logAudit(u: User | null, action: string, detail = "") { audit(u?.id ?? null, action, detail); }
export { audit };

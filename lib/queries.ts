import { one, q } from "./db";
export const rating = (type: string, id: number) => { const r = one("SELECT AVG(rating) a, COUNT(*) c FROM reviews WHERE target_type=? AND target_id=?", type, id); return { avg: r.a as number | null, count: r.c as number }; };
export const reviews = (type: string, id: number) => q("SELECT r.*, u.name FROM reviews r JOIN users u ON u.id=r.user_id WHERE target_type=? AND target_id=? ORDER BY r.id DESC", type, id);
export const myPets = (uid: number) => q("SELECT * FROM pets WHERE owner_id=? ORDER BY name", uid);

import { q, one, notify, setting } from "./db";
// In-app reminders (free). Generated lazily when a user opens the app/dashboard; also callable by a free cron hitting /api/cron/reminders.
export function runReminders(userId: number) {
  const hrs = Number(setting("notify_reminder_hours", "24")) || 24; const now = new Date(); const lim = new Date(now.getTime() + hrs * 3600e3);
  const iso = (d: Date) => d.toISOString().slice(0, 16);
  for (const a of q(`SELECT a.id, s.starts_at, p.name pet FROM appointments a JOIN slots s ON s.id=a.slot_id JOIN pets p ON p.id=a.pet_id WHERE a.owner_id=? AND a.status='booked' AND s.starts_at>? AND s.starts_at<=?`, userId, iso(now), iso(lim))) {
    const title = `Reminder: appointment for ${a.pet} at ${a.starts_at.replace("T", " ")}`;
    if (!one("SELECT 1 x FROM notifications WHERE user_id=? AND title=?", userId, title)) notify(userId, title, "", "/dashboard/owner");
  }
  const soon = new Date(now.getTime() + 7 * 864e5).toISOString().slice(0, 10);
  for (const v of q(`SELECT v.*, p.name pet FROM vaccination_reminders v JOIN pets p ON p.id=v.pet_id WHERE p.owner_id=? AND v.done=0 AND v.due_date<=?`, userId, soon)) {
    const title = `Vaccination due: ${v.vaccine} for ${v.pet} (${v.due_date})`;
    if (!one("SELECT 1 x FROM notifications WHERE user_id=? AND title=?", userId, title)) notify(userId, title, "", `/pets/${v.pet_id}`);
  }
}

// All mutating operations. Each handler enforces role + ownership server-side.
import { db, q, one, run, tx, notify, setting } from "./db";
import { User, Role, HttpError, requireUser, hashPassword, checkPassword, validatePassword, createSession, rateLimited, recordFailure, SELF_REGISTER_ROLES, canAccessPet, clinicIdsFor, myBusinesses, logAudit } from "./auth";
import { ref } from "./util";

type Ctx = { user: User | null; body: any };
type H = { roles?: Role[] | "any" | "public"; fn: (c: Ctx) => any };
const E = (s: number, m: string) => new HttpError(s, m);
const str = (v: any, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: any) => { const n = Number(v); return Number.isFinite(n) ? Math.trunc(n) : NaN; };
const need = (c: any, m: string) => { if (!c) throw E(400, m); };
const adminEmails = () => (process.env.ADMIN_EMAILS || "hmada12hoka@gmail.com").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
export const ownerPayee = () => setting("owner_payment_account", process.env.OWNER_BANK_INSTRUCTIONS || "Owner has not configured a payment account yet");

function ownBusiness(u: User, id: number, kind?: string) {
  const b = one("SELECT * FROM businesses WHERE id=?", id);
  if (!b || (kind && b.kind !== kind)) throw E(404, "Not found");
  if (b.owner_user_id !== u.id) {
    if (u.role === "vet" && kind === "clinic" && clinicIdsFor(u).includes(id)) return b;
    throw E(403, "Not your business");
  }
  return b;
}
const ORDER_FLOW: Record<string, string[]> = { pending: ["confirmed", "cancelled"], confirmed: ["shipped", "cancelled"], shipped: ["delivered"], delivered: [], cancelled: [], refunded: [] };

export const actions: Record<string, H> = {
  // ---------- auth ----------
  "auth.register": { roles: "public", fn: ({ body }) => {
    const email = str(body.email, 200).toLowerCase(), name = str(body.name, 100), role = str(body.role, 20) as Role;
    need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), "Valid email required"); need(name, "Name required");
    const pe = validatePassword(body.password); if (pe) throw E(400, pe);
    const isAdmin = adminEmails().includes(email);
    need(isAdmin || SELF_REGISTER_ROLES.includes(role), "Invalid account type");
    if (one("SELECT 1 x FROM users WHERE email=?", email)) throw E(409, "Email already registered");
    const finalRole: Role = isAdmin ? "admin" : role;
    const r = run("INSERT INTO users(email,name,password_hash,role,phone,city,locale) VALUES (?,?,?,?,?,?,?)", email, name, hashPassword(body.password), finalRole, str(body.phone, 30), str(body.city, 60), body.locale === "ar" ? "ar" : "en");
    const id = Number(r.lastInsertRowid);
    if (["clinic", "shop", "shelter", "provider"].includes(finalRole)) {
      run("INSERT INTO businesses(owner_user_id,kind,name,city) VALUES (?,?,?,?)", id, finalRole, str(body.businessName, 120) || name, str(body.city, 60));
      for (const a of q("SELECT id FROM users WHERE role='admin'")) notify(a.id, "New business awaiting verification", name, "/dashboard/admin");
    }
    logAudit({ id } as any, "register", `${email} as ${finalRole}`);
    return { id, role: finalRole, session: createSession(id) };
  } },
  "auth.login": { roles: "public", fn: ({ body }) => {
    const email = str(body.email, 200).toLowerCase(); const key = "login:" + email;
    if (rateLimited(key)) throw E(429, "Too many attempts. Try again in a few minutes.");
    const u = one("SELECT * FROM users WHERE email=?", email);
    if (!u || !checkPassword(String(body.password || ""), u.password_hash) || u.status !== "active") { recordFailure(key); throw E(401, "Wrong email or password"); }
    logAudit(u, "login");
    return { id: u.id, role: u.role, session: createSession(u.id) };
  } },
  "profile.update": { roles: "any", fn: ({ user, body }) => { run("UPDATE users SET name=?, phone=?, city=?, locale=? WHERE id=?", str(body.name, 100) || user!.name, str(body.phone, 30), str(body.city, 60), body.locale === "ar" ? "ar" : "en", user!.id); return { ok: true }; } },
  "password.change": { roles: "any", fn: ({ user, body }) => {
    const u = one("SELECT * FROM users WHERE id=?", user!.id);
    if (!checkPassword(String(body.current || ""), u.password_hash)) throw E(400, "Current password is wrong");
    const pe = validatePassword(body.next); if (pe) throw E(400, pe);
    run("UPDATE users SET password_hash=? WHERE id=?", hashPassword(body.next), user!.id); run("DELETE FROM sessions WHERE user_id=?", user!.id);
    return { ok: true, relogin: true };
  } },

  // ---------- pets & health records ----------
  "pet.save": { roles: ["owner"], fn: ({ user, body }) => {
    const name = str(body.name, 60), species = str(body.species, 30); need(name && species, "Name and species required");
    const f = [name, species, str(body.breed, 60), str(body.birth_date, 10), str(body.sex, 10), Number(body.weight_kg) || null, str(body.notes, 1000), str(body.photo, 200) || null];
    if (body.id) { const p = one("SELECT owner_id FROM pets WHERE id=?", int(body.id)); if (!p || p.owner_id !== user!.id) throw E(403, "Not your pet");
      run("UPDATE pets SET name=?,species=?,breed=?,birth_date=?,sex=?,weight_kg=?,notes=?,photo=COALESCE(?,photo) WHERE id=?", ...f, int(body.id)); return { id: int(body.id) }; }
    return { id: Number(run("INSERT INTO pets(name,species,breed,birth_date,sex,weight_kg,notes,photo,owner_id) VALUES (?,?,?,?,?,?,?,?,?)", ...f, user!.id).lastInsertRowid) };
  } },
  "pet.delete": { roles: ["owner"], fn: ({ user, body }) => { const r = run("DELETE FROM pets WHERE id=? AND owner_id=?", int(body.id), user!.id); need(r.changes, "Not found"); return { ok: true }; } },
  "record.add": { roles: ["owner", "vet", "clinic"], fn: ({ user, body }) => {
    const petId = int(body.pet_id); if (!canAccessPet(user!, petId)) throw E(403, "No access to this pet's records");
    const kind = str(body.kind, 20); need(["visit", "vaccination", "medication", "note", "document"].includes(kind), "Invalid record type");
    // Medication and clinical visit records may only be entered by veterinary professionals.
    if ((kind === "medication" || kind === "visit") && user!.role === "owner") throw E(403, "Only veterinary professionals can enter medication and visit records");
    const title = str(body.title, 150); need(title, "Title required");
    const date = str(body.record_date, 10) || new Date().toISOString().slice(0, 10);
    const r = run("INSERT INTO medical_records(pet_id,kind,title,details,record_date,next_due,file_path,author_user_id,author_role) VALUES (?,?,?,?,?,?,?,?,?)", petId, kind, title, str(body.details, 2000), date, str(body.next_due, 10) || null, str(body.file_path, 200) || null, user!.id, user!.role);
    if (kind === "vaccination" && body.next_due) run("INSERT INTO vaccination_reminders(pet_id,vaccine,due_date) VALUES (?,?,?)", petId, title, str(body.next_due, 10));
    const pet = one("SELECT owner_id,name FROM pets WHERE id=?", petId);
    if (pet.owner_id !== user!.id) notify(pet.owner_id, `New ${kind} record for ${pet.name}`, title, `/pets/${petId}`);
    logAudit(user, "record.add", `pet ${petId} ${kind}`);
    return { id: Number(r.lastInsertRowid) };
  } },
  "reminder.add": { roles: ["owner"], fn: ({ user, body }) => { const petId = int(body.pet_id); const p = one("SELECT owner_id FROM pets WHERE id=?", petId); if (!p || p.owner_id !== user!.id) throw E(403, "Not your pet"); need(str(body.vaccine) && /^\d{4}-\d{2}-\d{2}$/.test(body.due_date), "Vaccine and date required"); run("INSERT INTO vaccination_reminders(pet_id,vaccine,due_date) VALUES (?,?,?)", petId, str(body.vaccine, 100), body.due_date); return { ok: true }; } },
  "reminder.done": { roles: ["owner"], fn: ({ user, body }) => { run("UPDATE vaccination_reminders SET done=1 WHERE id=? AND pet_id IN (SELECT id FROM pets WHERE owner_id=?)", int(body.id), user!.id); return { ok: true }; } },

  // ---------- veterinary booking ----------
  "slot.add": { roles: ["clinic", "vet"], fn: ({ user, body }) => {
    const doc = one("SELECT * FROM doctors WHERE id=?", int(body.doctor_id)); need(doc, "Doctor not found");
    if (!clinicIdsFor(user!).includes(doc.clinic_id)) throw E(403, "Not your clinic");
    if (user!.role === "vet" && doc.user_id !== user!.id) throw E(403, "Vets manage only their own slots");
    const times: string[] = Array.isArray(body.times) ? body.times : [body.starts_at]; let n = 0;
    for (const t of times) { if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t)) continue; n += Number(run("INSERT OR IGNORE INTO slots(doctor_id,starts_at,duration_min) VALUES (?,?,?)", doc.id, t, int(body.duration_min) || 30).changes); }
    return { added: n };
  } },
  "doctor.add": { roles: ["clinic"], fn: ({ user, body }) => { const c = ownBusiness(user!, int(body.clinic_id), "clinic"); const name = str(body.name, 100), sp = str(body.specialization, 100); need(name && sp, "Name and specialization required");
    let uid: number | null = null; if (body.vet_email) { const v = one("SELECT id FROM users WHERE email=? AND role='vet'", str(body.vet_email, 200).toLowerCase()); need(v, "No vet account with that email"); uid = v.id; }
    return { id: Number(run("INSERT INTO doctors(clinic_id,user_id,name,specialization,bio) VALUES (?,?,?,?,?)", c.id, uid, name, sp, str(body.bio, 500)).lastInsertRowid) }; } },
  "appointment.book": { roles: ["owner"], fn: ({ user, body }) => tx(() => {
    const slot = one("SELECT s.*, d.clinic_id, d.name dname FROM slots s JOIN doctors d ON d.id=s.doctor_id WHERE s.id=?", int(body.slot_id)); need(slot, "Slot not found");
    const clinic = one("SELECT * FROM businesses WHERE id=?", slot.clinic_id); need(clinic.verified, "This clinic is not verified yet");
    const pet = one("SELECT * FROM pets WHERE id=? AND owner_id=?", int(body.pet_id), user!.id); need(pet, "Choose one of your pets");
    if (slot.starts_at <= new Date().toISOString().slice(0, 16)) throw E(400, "That time has passed");
    const taken = one("SELECT 1 x FROM appointments WHERE slot_id=? AND status IN ('booked','completed')", slot.id);
    if (taken) throw E(409, "Sorry, this slot was just taken. Please choose another.");
    const clash = one("SELECT 1 x FROM appointments a JOIN slots s ON s.id=a.slot_id WHERE a.pet_id=? AND s.starts_at=? AND a.status='booked'", pet.id, slot.starts_at);
    if (clash) throw E(409, "This pet already has an appointment at that time");
    const reference = ref("APT");
    run("INSERT INTO appointments(slot_id,pet_id,owner_id,reason,reference) VALUES (?,?,?,?,?)", slot.id, pet.id, user!.id, str(body.reason, 300), reference);
    notify(clinic.owner_user_id, "New appointment", `${pet.name} at ${slot.starts_at.replace("T", " ")}`, "/dashboard/clinic");
    const vet = one("SELECT user_id FROM doctors WHERE id=?", slot.doctor_id); if (vet?.user_id) notify(vet.user_id, "New appointment", `${pet.name} at ${slot.starts_at.replace("T", " ")}`, "/dashboard/vet");
    notify(user!.id, "Appointment confirmed", `${pet.name} with ${slot.dname} at ${clinic.name}, ${slot.starts_at.replace("T", " ")}. Ref ${reference}`, "/dashboard/owner");
    return { reference, clinic: clinic.name, doctor: slot.dname, starts_at: slot.starts_at };
  }) },
  "appointment.cancel": { roles: ["owner", "clinic", "vet"], fn: ({ user, body }) => {
    const a = one("SELECT a.*, s.starts_at, d.clinic_id, d.user_id vet_id FROM appointments a JOIN slots s ON s.id=a.slot_id JOIN doctors d ON d.id=s.doctor_id WHERE a.id=?", int(body.id)); need(a, "Not found");
    const allowed = a.owner_id === user!.id || clinicIdsFor(user!).includes(a.clinic_id);
    if (!allowed) throw E(403, "Not allowed"); need(a.status === "booked", "Only booked appointments can be cancelled");
    run("UPDATE appointments SET status='cancelled', cancelled_at=datetime('now') WHERE id=?", a.id);
    if (a.owner_id !== user!.id) notify(a.owner_id, "Appointment cancelled by the clinic", a.starts_at.replace("T", " "), "/dashboard/owner");
    return { ok: true };
  } },
  "appointment.reschedule": { roles: ["owner"], fn: ({ user, body }) => tx(() => {
    const a = one("SELECT * FROM appointments WHERE id=? AND owner_id=? AND status='booked'", int(body.id), user!.id); need(a, "Appointment not found");
    const slot = one("SELECT * FROM slots WHERE id=?", int(body.slot_id)); need(slot, "Slot not found");
    if (slot.starts_at <= new Date().toISOString().slice(0, 16)) throw E(400, "That time has passed");
    if (one("SELECT 1 x FROM appointments WHERE slot_id=? AND status IN ('booked','completed')", slot.id)) throw E(409, "That slot is already taken");
    run("UPDATE appointments SET status='cancelled', cancelled_at=datetime('now') WHERE id=?", a.id);
    const reference = ref("APT");
    run("INSERT INTO appointments(slot_id,pet_id,owner_id,reason,reference) VALUES (?,?,?,?,?)", slot.id, a.pet_id, user!.id, a.reason, reference);
    return { reference };
  }) },
  "appointment.complete": { roles: ["clinic", "vet"], fn: ({ user, body }) => { const a = one("SELECT a.id, d.clinic_id FROM appointments a JOIN slots s ON s.id=a.slot_id JOIN doctors d ON d.id=s.doctor_id WHERE a.id=? AND a.status='booked'", int(body.id)); need(a && clinicIdsFor(user!).includes(a.clinic_id), "Not found"); run("UPDATE appointments SET status=? WHERE id=?", body.no_show ? "no_show" : "completed", a.id); return { ok: true }; } },

  // ---------- adoption ----------
  "adoption.save": { roles: ["shelter"], fn: ({ user, body }) => {
    const sh = myBusinesses(user!.id, "shelter")[0]; need(sh, "No shelter profile");
    const name = str(body.name, 80), species = str(body.species, 30); need(name && species, "Name and species required");
    // New listings always start as 'pending' and need admin moderation. Unverified shelters are flagged for extra scrutiny.
    const id = Number(run("INSERT INTO adoption_listings(shelter_id,name,species,breed,age_months,sex,city,description,photo,vaccinated,neutered) VALUES (?,?,?,?,?,?,?,?,?,?,?)", sh.id, name, species, str(body.breed, 60), int(body.age_months) || null, str(body.sex, 10), str(body.city, 60) || sh.city, str(body.description, 2000), str(body.photo, 200) || null, body.vaccinated ? 1 : 0, body.neutered ? 1 : 0).lastInsertRowid);
    for (const a of q("SELECT id FROM users WHERE role='admin'")) notify(a.id, "Adoption listing awaiting moderation", name, "/dashboard/admin");
    return { id, moderation: "pending" };
  } },
  "adoption.moderate": { roles: ["admin"], fn: ({ user, body }) => { const d = str(body.decision, 10); need(["approved", "rejected"].includes(d), "Invalid decision");
    const l = one("SELECT l.*, b.owner_user_id, b.verified FROM adoption_listings l JOIN businesses b ON b.id=l.shelter_id WHERE l.id=?", int(body.id)); need(l, "Not found");
    if (d === "approved" && !l.verified) throw E(400, "Verify the shelter before approving its listings");
    run("UPDATE adoption_listings SET moderation=?, moderation_note=? WHERE id=?", d, str(body.note, 300), l.id); notify(l.owner_user_id, `Listing ${d}`, l.name, "/dashboard/shelter"); logAudit(user, "adoption.moderate", `${l.id} ${d}`); return { ok: true }; } },
  "adoption.apply": { roles: ["owner"], fn: ({ user, body }) => { const l = one("SELECT l.*, b.owner_user_id FROM adoption_listings l JOIN businesses b ON b.id=l.shelter_id WHERE l.id=? AND l.moderation='approved' AND l.status='available'", int(body.listing_id)); need(l, "This animal is not available");
    if (one("SELECT 1 x FROM adoption_applications WHERE listing_id=? AND applicant_id=?", l.id, user!.id)) throw E(409, "You already applied");
    need(str(body.housing) && str(body.experience), "Please describe your housing and experience");
    run("INSERT INTO adoption_applications(listing_id,applicant_id,housing,experience,message) VALUES (?,?,?,?,?)", l.id, user!.id, str(body.housing, 500), str(body.experience, 800), str(body.message, 800)); notify(l.owner_user_id, "New adoption application", l.name, "/dashboard/shelter"); return { ok: true }; } },
  "adoption.review": { roles: ["shelter"], fn: ({ user, body }) => { const a = one("SELECT a.*, l.name lname, l.id lid, b.owner_user_id FROM adoption_applications a JOIN adoption_listings l ON l.id=a.listing_id JOIN businesses b ON b.id=l.shelter_id WHERE a.id=?", int(body.id)); need(a && a.owner_user_id === user!.id, "Not found");
    const s = str(body.status, 20); need(["under_review", "approved", "rejected"].includes(s), "Invalid status");
    tx(() => { run("UPDATE adoption_applications SET status=?, reviewer_note=? WHERE id=?", s, str(body.note, 300), a.id); if (s === "approved") run("UPDATE adoption_listings SET status='pending_adoption' WHERE id=?", a.lid); });
    notify(a.applicant_id, `Your adoption application for ${a.lname} is ${s.replace("_", " ")}`, str(body.note, 300), "/dashboard/owner"); return { ok: true }; } },
  "adoption.markAdopted": { roles: ["shelter"], fn: ({ user, body }) => { const r = run("UPDATE adoption_listings SET status='adopted' WHERE id=? AND shelter_id IN (SELECT id FROM businesses WHERE owner_user_id=?)", int(body.id), user!.id); need(r.changes, "Not found"); return { ok: true }; } },
  "adoption.withdraw": { roles: ["owner"], fn: ({ user, body }) => { run("UPDATE adoption_applications SET status='withdrawn' WHERE id=? AND applicant_id=?", int(body.id), user!.id); return { ok: true }; } },

  // ---------- marketplace ----------
  "product.save": { roles: ["shop"], fn: ({ user, body }) => { const sh = myBusinesses(user!.id, "shop")[0]; need(sh, "No shop profile");
    const name = str(body.name, 120), price = Math.round(Number(body.price) * 100), stock = int(body.stock); need(name && price >= 0 && stock >= 0, "Name, price and stock required");
    const f = [int(body.category_id) || null, name, str(body.name_ar, 120), str(body.description, 1500), price, stock, str(body.photo, 200) || null];
    if (body.id) { const r = run("UPDATE products SET category_id=?,name=?,name_ar=?,description=?,price_cents=?,stock=?,photo=COALESCE(?,photo) WHERE id=? AND shop_id=?", ...f, int(body.id), sh.id); need(r.changes, "Not found"); return { id: int(body.id) }; }
    return { id: Number(run("INSERT INTO products(category_id,name,name_ar,description,price_cents,stock,photo,shop_id) VALUES (?,?,?,?,?,?,?,?)", ...f, sh.id).lastInsertRowid) }; } },
  "product.toggle": { roles: ["shop"], fn: ({ user, body }) => { run("UPDATE products SET active=1-active WHERE id=? AND shop_id IN (SELECT id FROM businesses WHERE owner_user_id=?)", int(body.id), user!.id); return { ok: true }; } },
  "cart.set": { roles: ["owner"], fn: ({ user, body }) => { const p = one("SELECT * FROM products WHERE id=? AND active=1", int(body.product_id)); need(p, "Product unavailable"); const qty = int(body.qty);
    if (!(qty > 0)) { run("DELETE FROM cart_items WHERE user_id=? AND product_id=?", user!.id, p.id); return { ok: true }; }
    need(qty <= p.stock, `Only ${p.stock} in stock`); run("INSERT INTO cart_items(user_id,product_id,qty) VALUES (?,?,?) ON CONFLICT(user_id,product_id) DO UPDATE SET qty=excluded.qty", user!.id, p.id, Math.min(qty, 50)); return { ok: true }; } },
  "checkout": { roles: ["owner"], fn: ({ user, body }) => tx(() => {
    const items = q("SELECT c.qty, p.* FROM cart_items c JOIN products p ON p.id=c.product_id WHERE c.user_id=?", user!.id); need(items.length, "Your cart is empty");
    const method = str(body.payment_method, 20); need(["cod", "bank_transfer", "gateway"].includes(method), "Choose a payment method");
    if (method === "gateway" && setting("gateway_enabled", "0") !== "1") throw E(400, "Online card payment is not configured by the store owner. Use cash on delivery or bank transfer.");
    need(str(body.ship_name) && str(body.ship_phone) && str(body.ship_address), "Delivery name, phone and address required");
    let sub = 0; for (const i of items) { need(i.active, `${i.name} is no longer available`); need(i.stock >= i.qty, `Not enough stock for ${i.name}`); sub += i.qty * i.price_cents; }
    let disc = 0, code: string | null = null;
    if (body.promo) { const p = one("SELECT * FROM promotions WHERE code=? AND active=1 AND (expires_at IS NULL OR expires_at > date('now')) AND (max_uses IS NULL OR used < max_uses)", str(body.promo, 30).toUpperCase()); need(p, "Invalid or expired promo code"); disc = Math.floor(sub * p.percent_off / 100); code = p.code; run("UPDATE promotions SET used=used+1 WHERE id=?", p.id); }
    const free = Number(setting("free_shipping_over_cents", "150000")); const ship = sub - disc >= free ? 0 : Number(setting("shipping_cents", "5000"));
    const total = sub - disc + ship; const reference = ref("ORD");
    const oid = Number(run("INSERT INTO orders(reference,user_id,subtotal_cents,discount_cents,shipping_cents,total_cents,promo_code,payment_method,payment_status,ship_name,ship_phone,ship_address,ship_city,note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", reference, user!.id, sub, disc, ship, total, code, method, method === "bank_transfer" ? "awaiting_verification" : "unpaid", str(body.ship_name, 100), str(body.ship_phone, 30), str(body.ship_address, 300), str(body.ship_city, 60), str(body.note, 300)).lastInsertRowid);
    for (const i of items) { run("INSERT INTO order_items(order_id,product_id,shop_id,name,unit_cents,qty) VALUES (?,?,?,?,?,?)", oid, i.id, i.shop_id, i.name, i.price_cents, i.qty); const r = run("UPDATE products SET stock=stock-? WHERE id=? AND stock>=?", i.qty, i.id, i.qty); need(r.changes, "Stock changed, please retry"); const s = one("SELECT owner_user_id FROM businesses WHERE id=?", i.shop_id); notify(s.owner_user_id, "New order", reference, "/dashboard/shop"); }
    run("INSERT INTO payments(order_id,method,amount_cents,currency,status,payee_account) VALUES (?,?,?,?,?,?)", oid, method, total, setting("currency", "EGP"), method === "bank_transfer" ? "awaiting_verification" : "initiated", ownerPayee());
    run("DELETE FROM cart_items WHERE user_id=?", user!.id);
    return { order_id: oid, reference, total_cents: total, method };
  }) },
  "payment.submitReference": { roles: ["owner"], fn: ({ user, body }) => { const o = one("SELECT * FROM orders WHERE id=? AND user_id=? AND payment_method='bank_transfer'", int(body.order_id), user!.id); need(o, "Order not found"); need(str(body.reference), "Transfer reference required"); run("UPDATE payments SET customer_reference=?, status='awaiting_verification' WHERE order_id=?", str(body.reference, 100), o.id); return { ok: true }; } },
  "payment.verify": { roles: ["admin"], fn: ({ user, body }) => tx(() => { const o = one("SELECT * FROM orders WHERE id=?", int(body.order_id)); need(o, "Order not found"); need(o.payment_method !== "cod", "COD is confirmed on delivery");
    const ok = body.decision === "confirm"; run("UPDATE payments SET status=?, verified_by=? WHERE order_id=?", ok ? "confirmed" : "failed", user!.id, o.id); run("UPDATE orders SET payment_status=? WHERE id=?", ok ? "paid" : "failed", o.id); if (ok && o.status === "pending") run("UPDATE orders SET status='confirmed' WHERE id=?", o.id);
    notify(o.user_id, ok ? "Payment confirmed" : "Payment could not be verified", o.reference, "/dashboard/owner"); logAudit(user, "payment.verify", `${o.reference} ${ok}`); return { ok: true }; }) },
  "order.advance": { roles: ["shop", "admin"], fn: ({ user, body }) => tx(() => {
    const o = one("SELECT * FROM orders WHERE id=?", int(body.id)); need(o, "Order not found");
    if (user!.role === "shop") { const mine = one("SELECT 1 x FROM order_items WHERE order_id=? AND shop_id IN (SELECT id FROM businesses WHERE owner_user_id=?)", o.id, user!.id); need(mine, "Not your order"); }
    const to = str(body.status, 20); need(ORDER_FLOW[o.status]?.includes(to), `Cannot move from ${o.status} to ${to}`);
    run("UPDATE orders SET status=? WHERE id=?", to, o.id);
    if (to === "cancelled") for (const i of q("SELECT * FROM order_items WHERE order_id=?", o.id)) run("UPDATE products SET stock=stock+? WHERE id=?", i.qty, i.product_id);
    if (to === "delivered" && o.payment_method === "cod") { run("UPDATE orders SET payment_status='paid' WHERE id=?", o.id); run("UPDATE payments SET status='confirmed' WHERE order_id=?", o.id); }
    notify(o.user_id, `Order ${o.reference} is ${to}`, "", "/dashboard/owner"); return { ok: true }; }) },
  "order.cancel": { roles: ["owner"], fn: ({ user, body }) => tx(() => { const o = one("SELECT * FROM orders WHERE id=? AND user_id=?", int(body.id), user!.id); need(o, "Order not found"); need(o.status === "pending", "Only orders that are not yet confirmed can be cancelled. Request a refund instead.");
    run("UPDATE orders SET status='cancelled' WHERE id=?", o.id); for (const i of q("SELECT * FROM order_items WHERE order_id=?", o.id)) run("UPDATE products SET stock=stock+? WHERE id=?", i.qty, i.product_id);
    if (o.payment_status === "paid") run("INSERT INTO refunds(order_id,amount_cents,reason) VALUES (?,?,?)", o.id, o.total_cents, "Cancelled before confirmation"); return { ok: true }; }) },
  "refund.request": { roles: ["owner"], fn: ({ user, body }) => { const o = one("SELECT * FROM orders WHERE id=? AND user_id=?", int(body.order_id), user!.id); need(o && o.payment_status === "paid", "Only paid orders can be refunded"); need(str(body.reason), "Reason required"); need(!one("SELECT 1 x FROM refunds WHERE order_id=? AND status IN ('requested','approved')", o.id), "A refund is already open");
    run("INSERT INTO refunds(order_id,amount_cents,reason) VALUES (?,?,?)", o.id, o.total_cents, str(body.reason, 300)); for (const a of q("SELECT id FROM users WHERE role='admin'")) notify(a.id, "Refund requested", o.reference, "/dashboard/admin"); return { ok: true }; } },
  "refund.decide": { roles: ["admin"], fn: ({ user, body }) => tx(() => { const r = one("SELECT * FROM refunds WHERE id=? AND status='requested'", int(body.id)); need(r, "Not found"); const ok = body.decision === "approve";
    run("UPDATE refunds SET status=? WHERE id=?", ok ? "processed" : "rejected", r.id); if (ok) { run("UPDATE orders SET status='refunded', payment_status='refunded' WHERE id=?", r.order_id); run("UPDATE payments SET status='refunded' WHERE order_id=?", r.order_id); }
    const o = one("SELECT * FROM orders WHERE id=?", r.order_id); notify(o.user_id, ok ? "Refund approved (pay-out is done by the store owner outside the app)" : "Refund request rejected", o.reference, "/dashboard/owner"); logAudit(user, "refund.decide", `${r.id} ${ok}`); return { ok: true }; }) },

  // ---------- services ----------
  "service.save": { roles: ["provider", "clinic"], fn: ({ user, body }) => { const b = myBusinesses(user!.id).find((x: any) => x.kind === "provider" || x.kind === "clinic"); need(b, "No provider profile"); const type = str(body.type, 20); const title = str(body.title, 120); const price = Math.round(Number(body.price) * 100);
    need(["grooming", "sitting", "boarding", "training", "walking", "transport", "veterinary"].includes(type) && title && price >= 0, "Type, title and price required");
    return { id: Number(run("INSERT INTO services(provider_id,type,title,description,price_cents,duration_min,daily_capacity) VALUES (?,?,?,?,?,?,?)", b.id, type, title, str(body.description, 800), price, int(body.duration_min) || 60, int(body.daily_capacity) || 4).lastInsertRowid) }; } },
  "service.book": { roles: ["owner"], fn: ({ user, body }) => tx(() => { const s = one("SELECT s.*, b.verified, b.owner_user_id FROM services s JOIN businesses b ON b.id=s.provider_id WHERE s.id=? AND s.active=1", int(body.service_id)); need(s, "Service not found"); need(s.verified, "This provider is not verified yet");
    const date = str(body.booking_date, 10); need(/^\d{4}-\d{2}-\d{2}$/.test(date) && date >= new Date().toISOString().slice(0, 10), "Choose a valid future date");
    const used = one("SELECT COUNT(*) c FROM service_bookings WHERE service_id=? AND booking_date=? AND status IN ('requested','confirmed')", s.id, date).c; if (used >= s.daily_capacity) throw E(409, "Fully booked on that date, try another day");
    const petId = int(body.pet_id) || null; if (petId) need(one("SELECT 1 x FROM pets WHERE id=? AND owner_id=?", petId, user!.id), "Not your pet");
    const reference = ref("SVC"); run("INSERT INTO service_bookings(service_id,user_id,pet_id,booking_date,note,reference) VALUES (?,?,?,?,?,?)", s.id, user!.id, petId, date, str(body.note, 300), reference); notify(s.owner_user_id, "New service booking request", `${s.title} on ${date}`, "/dashboard/provider"); return { reference }; }) },
  "service.decide": { roles: ["provider", "clinic"], fn: ({ user, body }) => { const b = one("SELECT sb.*, s.title FROM service_bookings sb JOIN services s ON s.id=sb.service_id JOIN businesses bz ON bz.id=s.provider_id WHERE sb.id=? AND bz.owner_user_id=?", int(body.id), user!.id); need(b, "Not found"); const st = str(body.status, 20); need(["confirmed", "completed", "rejected"].includes(st), "Invalid status"); run("UPDATE service_bookings SET status=? WHERE id=?", st, b.id); notify(b.user_id, `Booking ${b.reference} ${st}`, b.title, "/dashboard/owner"); return { ok: true }; } },
  "service.cancel": { roles: ["owner"], fn: ({ user, body }) => { const r = run("UPDATE service_bookings SET status='cancelled' WHERE id=? AND user_id=? AND status IN ('requested','confirmed')", int(body.id), user!.id); need(r.changes, "Not found"); return { ok: true }; } },

  // ---------- reviews, favorites, reports, notifications ----------
  "review.save": { roles: ["owner"], fn: ({ user, body }) => { const tt = str(body.target_type, 20); const id = int(body.target_id); const rating = int(body.rating); need(rating >= 1 && rating <= 5, "Rating 1-5");
    // Only customers with a real interaction can review: no fake reviews.
    const ok = tt === "clinic" ? one("SELECT 1 x FROM appointments a JOIN slots s ON s.id=a.slot_id JOIN doctors d ON d.id=s.doctor_id WHERE a.owner_id=? AND d.clinic_id=? AND a.status='completed'", user!.id, id)
      : tt === "product" ? one("SELECT 1 x FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.user_id=? AND i.product_id=? AND o.status='delivered'", user!.id, id)
      : tt === "service" ? one("SELECT 1 x FROM service_bookings WHERE user_id=? AND service_id=? AND status='completed'", user!.id, id)
      : tt === "shelter" ? one("SELECT 1 x FROM adoption_applications a JOIN adoption_listings l ON l.id=a.listing_id WHERE a.applicant_id=? AND l.shelter_id=? AND a.status='approved'", user!.id, id) : null;
    if (!ok) throw E(403, "You can review after a completed appointment, delivered order, completed service or approved adoption");
    run("INSERT INTO reviews(user_id,target_type,target_id,rating,comment) VALUES (?,?,?,?,?) ON CONFLICT(user_id,target_type,target_id) DO UPDATE SET rating=excluded.rating, comment=excluded.comment", user!.id, tt, id, rating, str(body.comment, 600)); return { ok: true }; } },
  "favorite.toggle": { roles: ["owner"], fn: ({ user, body }) => { const tt = str(body.target_type, 20); need(["clinic", "product"].includes(tt), "Invalid"); const id = int(body.target_id); const r = run("DELETE FROM favorites WHERE user_id=? AND target_type=? AND target_id=?", user!.id, tt, id); if (!r.changes) run("INSERT INTO favorites VALUES (?,?,?)", user!.id, tt, id); return { favorite: !r.changes }; } },
  "report.create": { roles: "any", fn: ({ user, body }) => { need(str(body.reason), "Please explain the problem"); run("INSERT INTO reports(reporter_id,kind,target_type,target_id,reason) VALUES (?,?,?,?,?)", user!.id, body.kind === "complaint" ? "complaint" : "report", str(body.target_type, 30), int(body.target_id) || null, str(body.reason, 1000)); for (const a of q("SELECT id FROM users WHERE role='admin'")) notify(a.id, "New report/complaint", str(body.reason, 80), "/dashboard/admin"); return { ok: true }; } },
  "notification.readAll": { roles: "any", fn: ({ user }) => { run("UPDATE notifications SET read=1 WHERE user_id=?", user!.id); return { ok: true }; } },

  // ---------- admin ----------
  "admin.verifyBusiness": { roles: ["admin"], fn: ({ user, body }) => { const b = one("SELECT * FROM businesses WHERE id=?", int(body.id)); need(b, "Not found"); const v = body.verified ? 1 : 0; run("UPDATE businesses SET verified=?, verification_note=? WHERE id=?", v, str(body.note, 300), b.id); if (!v) run("UPDATE adoption_listings SET moderation='pending' WHERE shelter_id=?", b.id); notify(b.owner_user_id, v ? "Your business was verified" : "Verification removed", str(body.note, 300), "/dashboard"); logAudit(user, "business.verify", `${b.id} ${v}`); return { ok: true }; } },
  "admin.setUserStatus": { roles: ["admin"], fn: ({ user, body }) => { need(int(body.id) !== user!.id, "You cannot suspend yourself"); const st = body.status === "suspended" ? "suspended" : "active"; run("UPDATE users SET status=? WHERE id=?", st, int(body.id)); if (st === "suspended") run("DELETE FROM sessions WHERE user_id=?", int(body.id)); logAudit(user, "user.status", `${body.id} ${st}`); return { ok: true }; } },
  "admin.setRole": { roles: ["admin"], fn: ({ user, body }) => { need(int(body.id) !== user!.id, "You cannot change your own role"); need(["owner", "clinic", "vet", "shop", "shelter", "provider", "admin"].includes(body.role), "Invalid role"); run("UPDATE users SET role=? WHERE id=?", body.role, int(body.id)); logAudit(user, "user.role", `${body.id} ${body.role}`); return { ok: true }; } },
  "admin.report": { roles: ["admin"], fn: ({ user, body }) => { need(["investigating", "resolved", "dismissed"].includes(body.status), "Invalid status"); run("UPDATE reports SET status=?, admin_note=? WHERE id=?", body.status, str(body.note, 500), int(body.id)); logAudit(user, "report.update", `${body.id} ${body.status}`); return { ok: true }; } },
  "admin.category": { roles: ["admin"], fn: ({ body }) => { const name = str(body.name, 60); need(name, "Name required"); const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cat-" + Date.now(); run("INSERT OR IGNORE INTO categories(slug,name,name_ar) VALUES (?,?,?)", slug, name, str(body.name_ar, 60)); return { ok: true }; } },
  "admin.promo": { roles: ["admin"], fn: ({ body }) => { const code = str(body.code, 30).toUpperCase(); const pct = int(body.percent_off); need(/^[A-Z0-9_-]{3,30}$/.test(code) && pct >= 1 && pct <= 90, "Code and percent (1-90) required"); run("INSERT INTO promotions(code,percent_off,max_uses) VALUES (?,?,?) ON CONFLICT(code) DO UPDATE SET percent_off=excluded.percent_off, active=1", code, pct, int(body.max_uses) || null); return { ok: true }; } },
  "admin.setting": { roles: ["admin"], fn: ({ user, body }) => { const ALLOWED = ["owner_business_name", "owner_payment_account", "shipping_cents", "free_shipping_over_cents", "currency", "gateway_enabled", "notify_reminder_hours", "maintenance_message"]; need(ALLOWED.includes(body.key), "Unknown setting"); run("INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", body.key, String(body.value).slice(0, 500)); logAudit(user, "setting", body.key); return { ok: true }; } },
};

export function dispatch(name: string, user: User | null, body: any) {
  const h = actions[name]; if (!h) throw E(404, "Unknown action");
  if (h.roles !== "public") { if (!user) throw E(401, "Please sign in"); if (Array.isArray(h.roles) && !h.roles.includes(user.role)) throw E(403, "You do not have access to this"); }
  return h.fn({ user, body: body || {} });
}
void db; void requireUser;

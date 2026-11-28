// Demo seed. Every seeded row has is_demo=1 and is shown with a DEMO badge in the UI.
import { db, run, one, q } from "./db";
import { hashPassword } from "./auth";

export const DEMO_PASSWORD = "Demo12345pw";
const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export function seedSettings() {
  const defaults: Record<string, string> = { currency: "EGP", shipping_cents: "5000", free_shipping_over_cents: "150000", gateway_enabled: "0", owner_business_name: "My Pet Business", owner_payment_account: process.env.OWNER_BANK_INSTRUCTIONS || "Owner has not configured a payment account yet (Admin > Settings)", notify_reminder_hours: "24" };
  for (const [k, v] of Object.entries(defaults)) run("INSERT OR IGNORE INTO settings(key,value) VALUES (?,?)", k, v);
  const cats: [string, string, string][] = [["food", "Pet food", "طعام"], ["toys", "Toys", "ألعاب"], ["accessories", "Accessories", "إكسسوارات"], ["grooming", "Grooming products", "منتجات العناية"], ["care", "Care supplies", "مستلزمات الرعاية"]];
  for (const [s, n, a] of cats) run("INSERT OR IGNORE INTO categories(slug,name,name_ar) VALUES (?,?,?)", s, n, a);
}
function user(email: string, name: string, role: string, city = "Alexandria") {
  const ex = one("SELECT id FROM users WHERE email=?", email); if (ex) return ex.id;
  return Number(run("INSERT INTO users(email,name,password_hash,role,city,is_demo) VALUES (?,?,?,?,?,1)", email, name, hashPassword(DEMO_PASSWORD), role, city).lastInsertRowid);
}
function biz(uid: number, kind: string, name: string, ar: string, desc: string, city: string, lat: number, lng: number, address: string) {
  return Number(run("INSERT INTO businesses(owner_user_id,kind,name,name_ar,description,city,address,phone,lat,lng,verified,is_demo) VALUES (?,?,?,?,?,?,?,?,?,?,1,1)", uid, kind, name, ar, desc, city, address, "+20 000 000 0000", lat, lng).lastInsertRowid);
}
export function seedDemo() {
  db(); seedSettings();
  if (one("SELECT 1 x FROM users WHERE email='demo.owner@petora.example'")) return { skipped: true };
  const owner = user("demo.owner@petora.example", "Demo Pet Owner", "owner");
  const clinicU = user("demo.clinic@petora.example", "Demo Clinic Manager", "clinic");
  const vetU = user("demo.vet@petora.example", "Demo Vet", "vet");
  const shopU = user("demo.shop@petora.example", "Demo Pet Shop", "shop");
  const shelterU = user("demo.shelter@petora.example", "Demo Shelter", "shelter");
  const provU = user("demo.provider@petora.example", "Demo Groomer", "provider");

  const c1 = biz(clinicU, "clinic", "Demo Paws Veterinary Clinic", "عيادة بوز البيطرية (تجريبية)", "Sample clinic for trying PETORA. Not a real clinic.", "Alexandria", 31.2156, 29.9553, "Sample address, Alexandria");
  const c2 = biz(clinicU, "clinic", "Demo Corniche Animal Hospital", "مستشفى الكورنيش (تجريبي)", "Sample hospital entry. Not real.", "Alexandria", 31.2392, 29.9697, "Sample address, Alexandria");
  const d1 = Number(run("INSERT INTO doctors(clinic_id,user_id,name,specialization,bio,is_demo) VALUES (?,?,?,?,?,1)", c1, vetU, "Dr. Demo Hassan", "Small animals", "Sample doctor profile").lastInsertRowid);
  const d2 = Number(run("INSERT INTO doctors(clinic_id,name,specialization,bio,is_demo) VALUES (?,?,?,?,1)", c1, "Dr. Demo Salma", "Dermatology", "Sample doctor profile").lastInsertRowid);
  const d3 = Number(run("INSERT INTO doctors(clinic_id,name,specialization,bio,is_demo) VALUES (?,?,?,?,1)", c2, "Dr. Demo Karim", "Exotic pets and birds", "Sample doctor profile").lastInsertRowid);
  for (const d of [d1, d2, d3]) for (let n = 1; n <= 10; n++) for (const t of ["10:00", "10:30", "11:00", "12:00", "13:30", "17:00"]) run("INSERT OR IGNORE INTO slots(doctor_id,starts_at) VALUES (?,?)", d, `${day(n)}T${t}`);

  const shop = biz(shopU, "shop", "Demo Pet Shop", "متجر الحيوانات (تجريبي)", "Sample shop. Products are demo entries, nothing is really shipped.", "Cairo", 30.0444, 31.2357, "Sample address, Cairo");
  const cat = (s: string) => one("SELECT id FROM categories WHERE slug=?", s).id;
  const prods: [string, string, string, number, number][] = [
    ["food", "Dry dog food 3kg", "طعام جاف للكلاب ٣ كجم", 45000, 40], ["food", "Cat food, chicken 1.5kg", "طعام قطط بالدجاج", 28000, 35], ["food", "Bird seed mix 1kg", "خليط بذور للطيور", 9000, 50],
    ["toys", "Rubber chew ball", "كرة مطاطية للعض", 6000, 60], ["toys", "Feather wand for cats", "عصا ريش للقطط", 4500, 45], ["toys", "Rope tug toy", "لعبة حبل", 5500, 30],
    ["accessories", "Adjustable collar (M)", "طوق قابل للتعديل", 7500, 40], ["accessories", "Soft pet bed", "سرير ناعم", 32000, 12], ["accessories", "Pet carrier", "حقيبة نقل", 55000, 8],
    ["grooming", "Gentle pet shampoo 250ml", "شامبو لطيف", 8500, 40], ["grooming", "Slicker brush", "فرشاة تمشيط", 6500, 25], ["care", "Litter 5kg", "رمل قطط ٥ كجم", 17000, 30]];
  for (const [c, n, ar, p, s] of prods) run("INSERT INTO products(shop_id,category_id,name,name_ar,description,price_cents,stock,is_demo) VALUES (?,?,?,?,?,?,?,1)", shop, cat(c), n, ar, "Demo product entry.", p, s);
  run("INSERT OR IGNORE INTO promotions(code,percent_off,max_uses) VALUES ('WELCOME10',10,1000)");

  const sh = biz(shelterU, "shelter", "Demo Hope Animal Shelter", "مأوى الأمل (تجريبي)", "Sample shelter entry. Animals shown are demo profiles, not real animals.", "Alexandria", 31.2001, 29.9187, "Sample address, Alexandria");
  const pr = biz(provU, "provider", "Demo Happy Tails Grooming", "هابي تيلز للعناية (تجريبي)", "Sample service provider.", "Alexandria", 31.2205, 29.9420, "Sample address, Alexandria");
  const pets: [string, string, string, number, string, number, number][] = [["Demo Luna", "dog", "Mixed", 18, "female", 1, 1], ["Demo Milo", "cat", "Domestic shorthair", 8, "male", 1, 0], ["Demo Coco", "rabbit", "Dwarf", 14, "female", 0, 0]];
  for (const [n, sp, br, age, sex, vac, neu] of pets) run("INSERT INTO adoption_listings(shelter_id,name,species,breed,age_months,sex,city,description,vaccinated,neutered,moderation,is_demo) VALUES (?,?,?,?,?,?,?,?,?,?,'approved',1)", sh, n, sp, br, age, sex, "Alexandria", "Demo profile for trying the adoption flow. Not a real animal.", vac, neu);
  const svc: [string, string, number, number][] = [["grooming", "Full grooming session", 25000, 90], ["walking", "30-minute dog walk", 8000, 30], ["boarding", "Overnight boarding", 30000, 1440], ["training", "Basic obedience lesson", 20000, 60]];
  for (const [t, ti, p, du] of svc) run("INSERT INTO services(provider_id,type,title,description,price_cents,duration_min,is_demo) VALUES (?,?,?,?,?,?,1)", pr, t, ti, "Demo service entry.", p, du);
  run("INSERT INTO pets(owner_id,name,species,breed,birth_date,sex,weight_kg,notes) VALUES (?,?,?,?,?,?,?,?)", owner, "Demo Bella", "dog", "Golden retriever", "2023-03-10", "female", 24, "Demo pet for the demo owner account");
  return { seeded: true, password: DEMO_PASSWORD };
}
export const stats = () => q("SELECT (SELECT COUNT(*) FROM users) users");

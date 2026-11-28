import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(__filename);
const f = "/tmp/petora-test-" + process.pid + ".db"; process.env.DATABASE_FILE = f; process.env.ADMIN_EMAILS = "boss@example.com";
const { dispatch } = require("../lib/actions");
const { one, q, run } = require("../lib/db");
const { seedDemo } = require("../lib/seed");
const { canAccessPet } = require("../lib/auth");
seedDemo();
const U = (email: string) => one("SELECT id,email,name,role,locale,status FROM users WHERE email=?", email);
const owner = () => U("demo.owner@petora.example"), vet = () => U("demo.vet@petora.example"), shop = () => U("demo.shop@petora.example"), admin = () => U("boss@example.com");
const reg = (email: string, role = "owner") => dispatch("auth.register", null, { email, name: "T", password: "Passw0rdx", role });
const future = () => one("SELECT s.id FROM slots s WHERE NOT EXISTS (SELECT 1 FROM appointments a WHERE a.slot_id=s.id) ORDER BY starts_at LIMIT 1").id;

test("admin email becomes admin, others cannot self-register as admin", () => {
  assert.equal(reg("boss@example.com").role, "admin");
  assert.throws(() => dispatch("auth.register", null, { email: "x@example.com", name: "X", password: "Passw0rdx", role: "admin" }));
  assert.throws(() => dispatch("auth.register", null, { email: "w@example.com", name: "X", password: "short", role: "owner" }));
});
test("login works and wrong password fails", () => {
  reg("a@example.com"); assert.ok(dispatch("auth.login", null, { email: "a@example.com", password: "Passw0rdx" }).session);
  assert.throws(() => dispatch("auth.login", null, { email: "a@example.com", password: "nope12345" }));
});
test("a slot cannot be double booked", () => {
  const o = owner(); const pet = one("SELECT id FROM pets WHERE owner_id=?", o.id); const s = future();
  dispatch("appointment.book", o, { slot_id: s, pet_id: pet.id });
  reg("b@example.com"); const b = U("b@example.com"); const p2 = dispatch("pet.save", b, { name: "Rex", species: "dog" });
  assert.throws(() => dispatch("appointment.book", b, { slot_id: s, pet_id: p2.id }), /taken/);
  assert.throws(() => run("INSERT INTO appointments(slot_id,pet_id,owner_id,reference) VALUES (?,?,?,'DUP')", s, p2.id, b.id)); // DB-level guard
});
test("medical records: owner cannot add medication; strangers cannot read", () => {
  const o = owner(); const pet = one("SELECT id FROM pets WHERE owner_id=?", o.id);
  assert.throws(() => dispatch("record.add", o, { pet_id: pet.id, kind: "medication", title: "x" }), /veterinary professionals/);
  const stranger = U("b@example.com"); assert.equal(canAccessPet(stranger, pet.id), false);
  assert.equal(canAccessPet(admin(), pet.id), false, "admins have no medical access");
});
test("vet with an appointment can add medication, other clinic staff cannot", () => {
  const o = owner(); const pet = one("SELECT id FROM pets WHERE owner_id=?", o.id);
  const v = vet(); const mine = one("SELECT a.id FROM appointments a JOIN slots s ON s.id=a.slot_id JOIN doctors d ON d.id=s.doctor_id WHERE a.pet_id=? AND d.user_id=?", pet.id, v.id);
  if (mine) { dispatch("record.add", v, { pet_id: pet.id, kind: "medication", title: "Demo medication entry" }); assert.ok(one("SELECT 1 x FROM medical_records WHERE kind='medication'")); }
  reg("v2@example.com", "vet"); assert.throws(() => dispatch("record.add", U("v2@example.com"), { pet_id: pet.id, kind: "medication", title: "x" }), /No access/);
});
test("checkout: stock deducted, bank transfer is NOT paid until admin verifies, gateway refused when unconfigured", () => {
  const o = owner(); const p = one("SELECT * FROM products WHERE stock>5 LIMIT 1");
  dispatch("cart.set", o, { product_id: p.id, qty: 2 });
  assert.throws(() => dispatch("checkout", o, { payment_method: "gateway", ship_name: "a", ship_phone: "1", ship_address: "x" }), /not configured/);
  const r = dispatch("checkout", o, { payment_method: "bank_transfer", ship_name: "a", ship_phone: "1", ship_address: "x" });
  assert.equal(one("SELECT stock FROM products WHERE id=?", p.id).stock, p.stock - 2);
  assert.equal(one("SELECT payment_status s FROM orders WHERE id=?", r.order_id).s, "awaiting_verification");
  assert.throws(() => dispatch("payment.verify", o, { order_id: r.order_id, decision: "confirm" }), /access/);
  dispatch("payment.verify", admin(), { order_id: r.order_id, decision: "confirm" });
  assert.equal(one("SELECT payment_status s FROM orders WHERE id=?", r.order_id).s, "paid");
  assert.throws(() => dispatch("order.cancel", o, { id: r.order_id }), /refund/);
});
test("cannot buy more than stock; promo applies", () => {
  const o = owner(); const p = one("SELECT * FROM products WHERE stock>5 LIMIT 1");
  assert.throws(() => dispatch("cart.set", o, { product_id: p.id, qty: p.stock + 1 }), /in stock/);
  dispatch("cart.set", o, { product_id: p.id, qty: 1 }); const r = dispatch("checkout", o, { payment_method: "cod", promo: "WELCOME10", ship_name: "a", ship_phone: "1", ship_address: "x" });
  assert.ok(one("SELECT discount_cents d FROM orders WHERE id=?", r.order_id).d > 0);
});
test("reviews require a real completed interaction", () => {
  assert.throws(() => dispatch("review.save", owner(), { target_type: "clinic", target_id: 1, rating: 5 }), /completed/);
});
test("shop cannot touch another shop's products; adoption listing needs moderation", () => {
  reg("shop2@example.com", "shop"); const s2 = U("shop2@example.com"); const p = one("SELECT id FROM products LIMIT 1");
  assert.throws(() => dispatch("product.save", s2, { id: p.id, name: "hack", price: 1, stock: 1 }));
  reg("sh2@example.com", "shelter"); const r = dispatch("adoption.save", U("sh2@example.com"), { name: "Fluffy", species: "cat" }); assert.equal(r.moderation, "pending");
  assert.throws(() => dispatch("adoption.moderate", admin(), { id: r.id, decision: "approved" }), /Verify the shelter/);
  assert.equal(one("SELECT COUNT(*) c FROM adoption_listings WHERE id=? AND moderation='approved'", r.id).c, 0);
});
test.after(() => { for (const s of ["", "-wal", "-shm"]) try { fs.unlinkSync(f + s); } catch {} });
void q;

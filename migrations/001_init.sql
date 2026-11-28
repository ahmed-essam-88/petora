-- PETORA schema v1 (SQLite; portable to PostgreSQL, see docs/POSTGRES.md)
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','clinic','vet','shop','shelter','provider','admin')),
  phone TEXT, city TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE sessions (
  id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE permissions (
  role TEXT NOT NULL, permission TEXT NOT NULL, PRIMARY KEY (role, permission)
);
-- Business profiles (clinic / shop / shelter / service provider). verified is set ONLY by admin.
CREATE TABLE businesses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('clinic','shop','shelter','provider')),
  name TEXT NOT NULL, name_ar TEXT, description TEXT, description_ar TEXT,
  city TEXT, address TEXT, phone TEXT, lat REAL, lng REAL,
  verified INTEGER NOT NULL DEFAULT 0, verification_note TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE doctors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clinic_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  name TEXT NOT NULL, specialization TEXT NOT NULL, bio TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  starts_at TEXT NOT NULL, duration_min INTEGER NOT NULL DEFAULT 30,
  UNIQUE (doctor_id, starts_at)
);
CREATE TABLE pets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, species TEXT NOT NULL, breed TEXT, birth_date TEXT, sex TEXT,
  weight_kg REAL, notes TEXT, photo TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- A slot can have at most ONE non-cancelled appointment: enforced by the partial unique index below.
CREATE TABLE appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slot_id INTEGER NOT NULL REFERENCES slots(id),
  pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked','completed','cancelled','no_show')),
  reference TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  cancelled_at TEXT
);
CREATE UNIQUE INDEX uq_active_slot ON appointments(slot_id) WHERE status IN ('booked','completed');
CREATE TABLE medical_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('visit','vaccination','medication','note','document')),
  title TEXT NOT NULL, details TEXT, record_date TEXT NOT NULL, next_due TEXT,
  file_path TEXT,
  author_user_id INTEGER NOT NULL REFERENCES users(id),
  author_role TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE adoption_listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shelter_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL, species TEXT NOT NULL, breed TEXT, age_months INTEGER, sex TEXT,
  city TEXT, description TEXT, photo TEXT, vaccinated INTEGER NOT NULL DEFAULT 0, neutered INTEGER NOT NULL DEFAULT 0,
  moderation TEXT NOT NULL DEFAULT 'pending' CHECK (moderation IN ('pending','approved','rejected')),
  moderation_note TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','pending_adoption','adopted')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE adoption_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES adoption_listings(id) ON DELETE CASCADE,
  applicant_id INTEGER NOT NULL REFERENCES users(id),
  housing TEXT, experience TEXT, message TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','approved','rejected','withdrawn')),
  reviewer_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (listing_id, applicant_id)
);
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, name_ar TEXT
);
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  category_id INTEGER REFERENCES categories(id),
  name TEXT NOT NULL, name_ar TEXT, description TEXT, description_ar TEXT,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0), stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  photo TEXT, active INTEGER NOT NULL DEFAULT 1, is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, percent_off INTEGER NOT NULL CHECK (percent_off BETWEEN 1 AND 90),
  active INTEGER NOT NULL DEFAULT 1, expires_at TEXT, max_uses INTEGER, used INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE cart_items (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  qty INTEGER NOT NULL CHECK (qty > 0), PRIMARY KEY (user_id, product_id)
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  subtotal_cents INTEGER NOT NULL, discount_cents INTEGER NOT NULL DEFAULT 0, shipping_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL, promo_code TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled','refunded')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cod','bank_transfer','gateway')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','awaiting_verification','paid','failed','refunded')),
  ship_name TEXT, ship_phone TEXT, ship_address TEXT, ship_city TEXT, note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id), shop_id INTEGER NOT NULL REFERENCES businesses(id),
  name TEXT NOT NULL, unit_cents INTEGER NOT NULL, qty INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled'))
);
-- Payment transaction ledger. 'paid' is only set by (a) admin manual verification or (b) a verified gateway webhook.
CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL, amount_cents INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'EGP',
  status TEXT NOT NULL CHECK (status IN ('initiated','awaiting_verification','confirmed','failed','refunded')),
  customer_reference TEXT, gateway_reference TEXT, payee_account TEXT NOT NULL,
  verified_by INTEGER REFERENCES users(id), created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE refunds (
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id), amount_cents INTEGER NOT NULL,
  reason TEXT, status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','rejected','processed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('grooming','sitting','boarding','training','walking','transport','veterinary')),
  title TEXT NOT NULL, description TEXT, price_cents INTEGER NOT NULL, duration_min INTEGER NOT NULL DEFAULT 60,
  daily_capacity INTEGER NOT NULL DEFAULT 4, active INTEGER NOT NULL DEFAULT 1, is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE service_bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT, service_id INTEGER NOT NULL REFERENCES services(id),
  user_id INTEGER NOT NULL REFERENCES users(id), pet_id INTEGER REFERENCES pets(id),
  booking_date TEXT NOT NULL, note TEXT,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','confirmed','completed','cancelled','rejected')),
  reference TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id),
  target_type TEXT NOT NULL CHECK (target_type IN ('clinic','product','service','shelter')), target_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), comment TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (user_id, target_type, target_id)
);
CREATE TABLE favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, target_type TEXT NOT NULL CHECK (target_type IN ('clinic','product')),
  target_id INTEGER NOT NULL, PRIMARY KEY (user_id, target_type, target_id)
);
CREATE TABLE notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, body TEXT, link TEXT, read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT, reporter_id INTEGER NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('report','complaint')), target_type TEXT, target_id INTEGER, reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved','dismissed')), admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, action TEXT NOT NULL, detail TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE login_attempts (key TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE vaccination_reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT, pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  vaccine TEXT NOT NULL, due_date TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_slots_doc ON slots(doctor_id, starts_at);
CREATE INDEX idx_products_cat ON products(category_id);
CREATE INDEX idx_adopt_mod ON adoption_listings(moderation, status);

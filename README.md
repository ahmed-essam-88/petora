# 🐾 PETORA

Pet care platform: pet owner accounts and health records, veterinary booking, responsible adoption with moderation, pet marketplace, pet services, role dashboards, admin panel, optional local AI assistant. Arabic and English with RTL. Free and self-hosted.

**Stack:** Next.js 14, React, TypeScript, Tailwind CSS, SQLite (Node built-in), Leaflet + OpenStreetMap, bcrypt sessions, Ollama (optional).

See `LOCAL_SETUP.md` to run, `FREE_SERVICES.md` for costs, `docs/` for API, AI and Postgres notes.

## What works
Accounts and 7 roles (owner, clinic, vet, shop, shelter, provider, admin) with server-side permission checks; pets with photos; vet directory with map, slots, booking, cancel, reschedule, no double booking; medical records (vet-only medication/visits, private documents); vaccination reminders and in-app notifications; adoption listings with admin moderation and application workflow; shop with cart, promo codes, stock, shipping fee, cash on delivery and bank transfer verified by admin, refunds; services booking; reviews only after a completed interaction; reports and complaints; admin dashboard (verification, moderation, payments, refunds, users, settings, audit log).

## Honest limits
- Not tested in a real browser by a human yet; automated tests cover the core rules (`npm test`).
- No online card gateway included (only a signed webhook adapter). No email sending (in-app notifications only).
- SQLite, not PostgreSQL (see docs/POSTGRES.md). Pet photography is not bundled (emoji placeholders; users upload their own).
- The Vercel link is a demo with resetting data. Vercel Hobby is non-commercial only.
- Demo rows are flagged DEMO and are not real clinics, animals or transactions.
- Uploaded files are stored on local disk and are not virus scanned.

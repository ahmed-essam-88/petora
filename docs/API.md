# API
All mutations: `POST /api/act/<name>` with JSON body, cookie session, same-origin only. Role and ownership are enforced server-side in `lib/actions.ts` (list of actions and allowed roles is in that file).
Other endpoints: `POST /api/upload` (multipart, 5 MB, JPG/PNG/GIF/WEBP/PDF, magic-byte checked), `GET /api/files/<name>` (medical documents `doc-*` need access to the pet), `GET|POST /api/ai`, `GET /api/health`, `POST /api/cron/reminders` (header `x-cron-secret`), `POST /api/webhooks/payment`.

## Payment webhook (provider-independent adapter)
Set `GATEWAY_WEBHOOK_SECRET`. Your gateway (or a small adapter in front of it) POSTs JSON `{"order_reference","status":"succeeded|failed","amount_cents","gateway_reference"}` with header `x-signature` = hex HMAC-SHA256 of the raw body. An order becomes `paid` only if the signature is valid and the amount equals the order total. Then set Admin setting `gateway_enabled=1` to show the card option. You must also create the gateway checkout session yourself: this repo does not include a provider SDK (honest limitation).

## Schema
See `migrations/001_init.sql`. Appointment double-booking is prevented by a partial unique index plus a transaction.

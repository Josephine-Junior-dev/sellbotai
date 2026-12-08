# SELLBOT AI
Kenya-first AI-assisted sales workspace. The first browser MVP includes product pricing, buyer lead qualification, order capture, COD/M-Pesa-on-delivery workflow tracking, local dashboard metrics, and data export.

## Run
Open `index.html` in a browser or deploy the repository to Vercel as a static site (no build command; output directory `.`). This MVP stores data in that browser's localStorage. It is a functional prototype, not yet a multi-user production service.

## Supabase foundation
The SQL file `supabase/sellbot_schema.sql` creates isolated `sb_` tables in the existing Garage Operations project. Review and run it in the Supabase SQL Editor while signed in as a project administrator. RLS scopes rows to `auth.uid()`. Do not expose the service-role key in the browser.

## Important production integrations still required
- Supabase Auth + database-backed CRUD (replace localStorage mode).
- Server-side AI via a Supabase Edge Function and secret such as `GROQ_API_KEY`.
- WhatsApp Business messaging through an approved provider.
- Safaricom Daraja / approved M-Pesa provider integration, with signed server-side callbacks and verified payment records.
- Supplier integrations using permitted APIs/feeds or owner-entered quotes. Never invent supplier prices, stock, or delivery promises.
- Delivery partner workflows, returns, audit logs, rate limiting, backups, and security testing.

## Kenya payment rule
Orders default to cash or M-Pesa on delivery. An order is not considered paid simply because it is marked delivered; payment status must be verified separately. The current prototype intentionally does not claim to process or verify payments.

## Buyer qualification
Lead priority is based on customer-stated product interest, budget fit, location/delivery feasibility, and stated buying readiness—not inferred wealth or protected personal characteristics.

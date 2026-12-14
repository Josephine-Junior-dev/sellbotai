# SELLBOT AI automation deployment
This project reuses Garage Operations Supabase project `ptluwoeogfkqavhspdjj`.
## Apply database migrations
Run in Supabase SQL Editor, in order, only once per migration:
1. `supabase/marketplace_v1.sql` (only if marketplace tables are absent)
2. `supabase/sales_desk_v1.sql`
3. `supabase/supplier_desk_v1.sql`
4. `supabase/automation_v1.sql`
## Edge Function
Deploy `supabase/functions/sellbot-agent/index.ts` as function `sellbot-agent`.
Set secrets in Supabase Edge Function secrets (never in config.js/browser):
- `GROQ_API_KEY` required for AI replies
- `SERPER_API_KEY` required for public web supplier/buyer discovery
Supabase supplies SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY to Edge Functions. Never expose service role key in browser.
## External services not magically activated
A valid Groq and Serper account/key, function deployment, WhatsApp Business Platform credentials and supplier-authorized inventory feeds are required. Buyer candidates are saved for manual review; do not auto-message prospects. WhatsApp outbound requires approved templates/opt-in. Inventory is live only when a supplier API/feed or recent supplier confirmation exists.

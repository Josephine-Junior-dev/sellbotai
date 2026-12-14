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
- `GROQ_API_KEY` required for AI replies (if this secret is already set on the Garage Operations Supabase project for another app, SELLBOT AI reuses it; do not paste it into GitHub or browser code). Optional `GROQ_MODEL` overrides the default `llama-3.3-70b-versatile` model.
- `SERPER_API_KEY` required for public web supplier/buyer discovery
Supabase supplies SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY to Edge Functions. Never expose service role key in browser.
## External services not magically activated
A valid Groq and Serper account/key, function deployment, WhatsApp Business Platform credentials and supplier-authorized inventory feeds are required. Buyer candidates are saved for manual review; do not auto-message prospects. WhatsApp outbound requires approved templates/opt-in. Inventory is live only when a supplier API/feed or recent supplier confirmation exists.

## WhatsApp Business messaging
Deploy `supabase/functions/whatsapp-template-send/index.ts` as `whatsapp-template-send`.
Set Edge Function secrets:
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
The function checks the lead's recorded contact consent and requires an admin session. It sends approved WhatsApp templates only. Create and approve a Meta WhatsApp message template whose body has three text placeholders: customer name, requested part, and truck make/model. This does not scrape WhatsApp or send unsolicited bulk messages.

## Deploy SELLBOT AI automatically from GitHub
A GitHub Actions workflow is included at `.github/workflows/deploy-sellbot-agent.yml`. It deploys only `sellbot-agent` to the existing Garage Operations project.
Before running it, add a GitHub Actions repository secret named `SUPABASE_ACCESS_TOKEN` (create a personal access token in the Supabase account settings). The project reference is already configured in the workflow; do not add the Groq key to GitHub. Run the workflow from the repository Actions tab, or let a change to the agent function trigger it.

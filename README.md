# TruckParts AI — Heavy Truck Spare Parts Marketplace

Kenya-first multi-seller marketplace for heavy commercial vehicle parts. The storefront supports HOWO (including TX 300), Scania, Volvo Trucks, Mercedes-Benz Trucks, Isuzu, Mitsubishi Fuso, Hino, FAW, MAN, UD Trucks, Tata, Shacman, Foton and additional truck makes. Cabin/interior is a full part category.

## Deploy
Static site; no build command. Deploy the repository root to GitHub Pages or Vercel. Browser Supabase configuration is in `config.js` and contains only the project's publishable key. Do not put a service-role key in browser files.

## Required database setup
1. Open the existing Garage Operations Supabase project: `https://supabase.com/dashboard/project/ptluwoeogfkqavhspdjj`.
2. Open SQL Editor.
3. Run the complete `supabase/marketplace_v1.sql` migration. It adds new `sb_marketplace_*` tables and truck/category lookup tables; it does not drop the earlier marketplace or Garage tables.
4. Enable Supabase Auth email/password sign-in. Configure the production Site URL and redirect URLs for the deployed domain.
5. Create a trusted admin user. In Supabase Auth user app_metadata set `role` to `admin` (never use user-editable user_metadata for this privilege). Sign out and sign back in. The Admin tab then appears.
6. Admin approves seller accounts first, then publishes their pending listings. The database prevents users approving themselves or publishing their own listings.

## Included in this marketplace build
- Public product storefront and search/filter by truck make, model, category, part/OEM number, condition, quality, price and location.
- Truck make/model catalogue seeded with common Kenyan heavy commercial platforms, including HOWO TX 300 and Scania series.
- All-cabin-parts category, plus engine, gearbox, clutch, brakes, suspension, axles, electrical, filters, turbo, cooling, body, lights and more.
- Customer sign-up/sign-in, cart, checkout request and customer order history.
- Seller profile, product listing submission, stock updates and seller order status tracking.
- Admin seller/listing approval workflow.
- Server-side Postgres checkout RPC calculates prices from database records, locks inventory and decrements stock transactionally. Browser-submitted prices are not trusted.
- RLS tenant isolation and public visibility limited to published listings.
- COD and M-Pesa-on-delivery selection. Payment stays unverified; delivery does not mark an order paid.

## Important limitations — do not treat these as live integrations
- The SQL migration must be run by the project owner before marketplace data features work.
- Seller verification and listing publication require an admin account configured as described above.
- Product photos currently use a public image URL; Supabase Storage upload UI/bucket policies are not yet configured.
- M-Pesa Daraja STK Push/callback verification is not connected. Checkout is an order request; payment is collected on delivery and verified outside this app.
- No online card payment, courier API, automatic shipping rates, WhatsApp notifications, email order notifications, subscriptions, commissions/payouts, refunds automation or dispute centre.
- AI chat, image recognition, automatic VIN decoding and a verified OEM compatibility catalogue are not connected. Fitments are seller-entered hints and must be checked against chassis/VIN, engine and OEM part number.
- No bulk product importer or supplier inventory integrations yet.
- Reviews are not yet exposed in the interface.
- This is a functional marketplace foundation, not a completed audited production payment platform. Complete security review, backups, monitoring and operational testing before taking high-value orders.

## Kenya payment safety
The marketplace supports cash on delivery and M-Pesa on delivery as customer preferences. The app does not initiate or verify a payment. Never mark payment as received solely because an order was delivered; verify cash receipt or the M-Pesa transaction independently.

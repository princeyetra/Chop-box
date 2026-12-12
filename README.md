# ChopBox Kitchen

Mobile-first food ordering and vendor dashboard using the supplied ChopBox design. The Vite UI is served by the Express API from the same origin.

## Setup

Use Node.js 22 or later. Install dependencies with `npm install`.
1. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and service role key. Add the Paystack keys for Mobile Money, and Telegram bot token and webhook secret for vendor alerts.
2. In the Supabase SQL editor, run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Replace `CONFIGURE_TELEGRAM_CHAT_ID` in `shops` with the vendor group or chat ID, and set `whatsapp_phone` for order support links.
4. Start the development app with `npm run dev`.

The seeded vendor PIN is `1234`. Change `pin_code` in `shops` before deployment. The application never exposes the Supabase service role key to the browser.

## Integrations

- Orders are priced from current menu records on the server. Mobile Money uses Paystack Inline and is verified with the Paystack secret key before an order is accepted. Cash on Delivery creates an unpaid order.
- Vendor menu images are uploaded to the public `menu-images` Supabase Storage bucket created by the schema.
- The Telegram bot receives order tickets with status buttons. Set `TELEGRAM_WEBHOOK_SECRET` and register its webhook at `https://YOUR_DOMAIN/api/telegram-webhook` with that same secret.
- Customer tracking is available at `/{shopSlug}/order/{orderCode}` and refreshes every eight seconds.

For production, run `npm run build` and then `npm start`. The build creates the browser bundle and the Express server bundle.

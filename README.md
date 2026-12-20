# Grocery Store (single-store e-commerce + admin)

React + TypeScript + Vite + Tailwind + Supabase. English and Gujarati. No online payment gateway, no OTP, no GST.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env` and fill in the Supabase URL and anon key (Supabase > Project Settings > API). Never use the service_role key in the frontend.
3. `npm run dev`

## Database

Run the SQL files from `supabase/migrations/` in the Supabase SQL Editor, in numbered order:
001 foundation (profiles, roles) / 002 products, inventory, suppliers, purchases / 003 wishlist, addresses /
004 store and delivery settings / 005 orders and payments / 006 order changes and cancellation requests /
007 delivery assignments, staff roles, invoices / 008 notifications / 009 analytics / 010 launch (indexes, password reset)
Supabase settings: Authentication > Providers > Email > turn OFF "Confirm email". Keep the phone provider off.

## Roles

OWNER (everything), ADMIN (orders, settings, deliveries, reports), INVENTORY_MANAGER (products, stock, purchases), DELIVERY_PERSON (own deliveries).
Make the first owner in the SQL Editor: insert into user_roles values ('<auth user id>', 'OWNER');
Other staff: register on the site, then Admin > Staff (owner only).

## Shop setup (Admin > Settings)

Store name and address (English and Gujarati), phone numbers, logo, UPI QR image, store location on the map,
delivery radius (100 m to 5 km), delivery charge, minimum order, pickup times, holidays.

## Security notes

Row Level Security is on for every table. Prices, totals, delivery area, stock and payment status are decided in the database, not in the browser.
Customers never see stock quantities (the inventory table has no customer access).

## Optional, later

Phone push notifications (Edge Function send-push + VAPID keys), installable app (needs https).

## Deploy

Build with `npm run build` and upload the `dist` folder to any static host (Netlify, Cloudflare Pages, Firebase Hosting).
Then set Supabase > Authentication > URL Configuration > Site URL to the live address.# Grocery Store (single-store e-commerce + admin)

React + TypeScript + Vite + Tailwind + Supabase. English and Gujarati. No online payment gateway, no OTP, no GST.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env` and fill in the Supabase URL and anon key (Supabase > Project Settings > API). Never use the service_role key in the frontend.
3. `npm run dev`

## Database

Run the SQL files from `supabase/migrations/` in the Supabase SQL Editor, in numbered order:
001 foundation (profiles, roles) / 002 products, inventory, suppliers, purchases / 003 wishlist, addresses /
004 store and delivery settings / 005 orders and payments / 006 order changes and cancellation requests /
007 delivery assignments, staff roles, invoices / 008 notifications / 009 analytics / 010 launch (indexes, password reset)
Supabase settings: Authentication > Providers > Email > turn OFF "Confirm email". Keep the phone provider off.

## Roles

OWNER (everything), ADMIN (orders, settings, deliveries, reports), INVENTORY_MANAGER (products, stock, purchases), DELIVERY_PERSON (own deliveries).
Make the first owner in the SQL Editor: insert into user_roles values ('<auth user id>', 'OWNER');
Other staff: register on the site, then Admin > Staff (owner only).

## Shop setup (Admin > Settings)

Store name and address (English and Gujarati), phone numbers, logo, UPI QR image, store location on the map,
delivery radius (100 m to 5 km), delivery charge, minimum order, pickup times, holidays.

## Security notes

Row Level Security is on for every table. Prices, totals, delivery area, stock and payment status are decided in the database, not in the browser.
Customers never see stock quantities (the inventory table has no customer access).

## Optional, later

Phone push notifications (Edge Function send-push + VAPID keys), installable app (needs https).

## Deploy

Build with `npm run build` and upload the `dist` folder to any static host (Netlify, Cloudflare Pages, Firebase Hosting).
Then set Supabase > Authentication > URL Configuration > Site URL to the live address.

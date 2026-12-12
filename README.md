# MaratMart: Marketplace Web App with Next.js and Supabase

MaratMart is a simple two-sided marketplace. Buyers can browse products, add them to a cart, check out with a payment proof, and track their orders. Sellers can manage their products and process incoming orders.

> I built this app as the practical demonstration task of my **BNSP Junior Web Programmer** competency certification (2026), for which I was certified competent.

---

## Features

**Buyers**
- Sign up and log in as a buyer or a seller.
- Browse the product catalog with category filters and search.
- View product details and add items to the cart.
- Check out with a delivery address and an uploaded payment proof.
- See order history and the status of each order.

**Sellers**
- Manage products with search, category and status filters, and pagination (10 per page).
- Add or edit a product, including uploading a product image.
- Manage incoming orders by status tab and move them forward: confirm, ship, mark as completed.

**Order statuses:** awaiting payment, awaiting confirmation, processing, shipped, completed, cancelled.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS 3 |
| Backend | Supabase: PostgreSQL, Auth, Storage, Row Level Security |

## Database and security

The full schema is in [`supabase/schema.sql`](supabase/schema.sql):

- **6 tables:** `users`, `produk` (products), `alamat` (addresses), `order`, `order_item` and `keranjang` (cart), plus enums for roles and product, user and order statuses.
- **Triggers:**
  - A trigger creates a row in `users` automatically whenever someone signs up, using the name and role given at registration.
  - Two more triggers keep the `updated_at` columns current.
- **Passwords** are handled by Supabase Auth, which stores them hashed. They are not copied into the app's own `users` table.
- **Row Level Security** is enabled on every table:
  - Anyone can read products and store names, so the catalog is public.
  - Only the owner of a row can create, change or delete their own products, addresses and cart items.
  - An order is visible only to the buyer who placed it and to the sellers whose products are in it.
- **Storage:**
  - `produk-images` is a public bucket for product photos.
  - `bukti-bayar` is a private bucket for payment proofs, readable only by the uploader.

## Project structure

```
├── app/                        # one folder per page (Next.js App Router)
│   ├── page.tsx                # landing page and catalog
│   ├── login/ , register/      # authentication
│   ├── product/[id]/           # product detail
│   ├── cart/ , checkout/       # cart and checkout
│   ├── orders/                 # buyer's order history
│   └── seller/                 # seller product and order management
├── components/                 # Navbar, Footer, ProductCard, SellerSidebar
├── lib/
│   ├── supabase/client.ts      # the single Supabase client
│   ├── types.ts                # TypeScript types matching the schema
│   ├── useAuth.ts              # hook for the logged-in user
│   └── utils.ts                # Rupiah and date formatting, status labels
├── supabase/
│   ├── schema.sql              # tables, triggers, RLS policies, storage buckets
│   └── seed.sql                # optional sample products
└── docs/
    └── setup-guide-id.md       # detailed setup and code walkthrough (Indonesian)
```

## Running locally

**Requirements:** Node.js 18+ and a free Supabase project.

1. In the Supabase dashboard, open **SQL Editor** and run the whole of `supabase/schema.sql`.
2. Copy the environment template and fill in your project URL and anon key from **Project Settings → API**:
   ```bash
   cp .env.local.example .env.local
   ```
3. Install and start the app:
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000`. Register one buyer and one seller account to try both sides.

`supabase/seed.sql` has optional sample products. A step-by-step guide in Indonesian, including how each part of the code works, is in [`docs/setup-guide-id.md`](docs/setup-guide-id.md).

# Maison VVS

Maison VVS is an Arabic-first online store for men's fashion. Customers can browse products, select available sizes and colors, manage a shopping cart, and place an order without creating an account. A protected administration area is provided for one store administrator.

## Project structure

```text
maison-vvs/
├── frontend/                 # Next.js pages, UI components, and API routes
├── backend/                  # Server-side business logic and validation
├── database/                 # PostgreSQL schema and ordered migrations
├── infrastructure/           # Shared deployment and security configuration
├── tests/                    # Automated API-input and utility tests
├── .github/workflows/ci.yml  # GitHub Actions CI
├── .env.example              # Environment variable template
├── package.json              # npm workspace commands
└── README.md
```

## Technology

- Next.js App Router, React, and TypeScript
- Tailwind CSS
- Supabase PostgreSQL, Authentication, and Storage
- Vercel Continuous Deployment
- npm workspaces

## Requirements

- Node.js 22.x (22.6 or newer)
- npm 10.x or newer
- A Supabase project

## Local setup

1. Clone the repository and open its root directory.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `frontend/.env.local` and fill in the values:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

4. On a fresh Supabase database, run the SQL migrations in `database/migrations/` in numeric order, from `001_initial_schema.sql` to `014_storage_upload_limits.sql`. Do not re-run them on a project where they have already been applied.
5. Create the administrator in Supabase Authentication, then insert that user's Auth UUID:

   ```sql
   insert into public.admin_users (id)
   values ('YOUR_ADMIN_AUTH_USER_UUID');
   ```

6. Disable public sign-ups in Supabase Authentication.
7. Start the development server:

   ```bash
   npm run dev
   ```

8. Open http://localhost:3000.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run typecheck` | Run TypeScript checks |
| `npm test` | Run automated tests |

## Environment variables

| Variable | Used in | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server | Public anon/publishable key |
| `SUPABASE_SECRET_KEY` | Server only | Supabase secret API key for privileged order creation; never expose it to browser code |
| `NEXT_PUBLIC_SITE_URL` | Deployment | Canonical website URL |

Never commit `.env.local`, Supabase secret keys, or production secrets.

## Database and storage

- Apply all 14 migrations once, in their numbered order.
- The `admin_users` table allows one administrator account.
- Admin pages require a signed-in Auth user registered in `admin_users`.
- Public sign-ups should be disabled after creating the administrator.
- The `product-images` bucket is public for storefront image delivery. Storage writes are restricted to the registered administrator.
- Product image uploads are limited to 5 MB and JPEG, PNG, WebP, or AVIF.

## Store functionality

- Arabic right-to-left storefront and administration interface.
- Product catalogue with search, category filtering, and sorting.
- Product pages with image galleries and available size/color combinations.
- Cart and guest checkout; no customer account is required.
- Checkout collects name, phone, wilaya, commune, and full address.
- Delivery fees are confirmed with the customer by phone.
- Prices are stored as integer Algerian dinars and displayed as DA.
- The order API validates input, checks current prices and variants in the database, and applies rate limiting.
- Admin pages manage products, categories, order statuses, delivery fees, and internal notes.
- The dashboard summarizes order statuses, confirmed revenue, sales trends, and best-selling products.

## GitHub Actions and Vercel

The workflow at `.github/workflows/ci.yml` runs on pushes to `main`, pull requests targeting `main`, and manual dispatch. It installs dependencies, runs TypeScript checks and tests, and runs the production build with non-secret placeholder Supabase values.

Vercel provides Continuous Deployment. Connect this GitHub repository, use `main` as the production branch, and let Vercel create preview deployments for pull requests. Do not add a second deployment job to GitHub Actions.

## Deploy to Vercel

1. Import the GitHub repository into Vercel.
2. Set Root Directory to `frontend`, framework to Next.js, and enable **Include source files outside of the Root Directory**.
3. Keep the install and build commands defined in `frontend/vercel.json`; they run from the repository root to include the sibling `backend/` and `infrastructure/` folders.
4. Add the environment variables listed above to Vercel. Keep `SUPABASE_SECRET_KEY` server-only.
5. Set `NEXT_PUBLIC_SITE_URL` to the production URL and deploy.

## Before launch

- Confirm the migrations and Storage bucket exist in the production Supabase project.
- Create the administrator and disable public sign-ups.
- Add the Supabase secret key to Vercel as a sensitive environment variable; do not add it to GitHub.
- Test admin login, product creation, image upload, cart updates, guest checkout, order status changes, and delivery-fee changes.
- Check GitHub Actions and Vercel deployment logs before sharing the live URL.

# ChurnGuard

ChurnGuard is a Next.js customer-success dashboard backed by PostgreSQL. Customer, prediction, intervention, alert, user, settings, and reporting data are read from and persisted to the configured database. The seed command adds starter records to PostgreSQL; the application does not fall back to an in-memory data store.

## Requirements

- Node.js 20.9 or newer
- PostgreSQL 15 or newer

## Local setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create a local environment file and set `DATABASE_URL` to a PostgreSQL database you control:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   The example URL is for a local PostgreSQL instance. Replace it if your database uses different credentials or a hosted provider.

3. Generate and apply the database migrations:

   ```powershell
   npm run db:generate
   npm run db:migrate
   ```

4. Add starter records:

   ```powershell
   npm run db:seed
   ```

   Seeding is additive and does not truncate existing tables. It creates sample customer, prediction, intervention, and other starter records in the configured PostgreSQL database. For newly inserted users only, the seed command prints generated initial passwords once; store them securely. Only active accounts can sign in.

5. Start the development server:

   ```powershell
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Database commands

- `npm run db:generate` creates a migration from the Drizzle schema.
- `npm run db:migrate` applies pending migrations to `DATABASE_URL`.
- `npm run db:seed` adds missing starter rows without deleting existing data.

The application requires a reachable PostgreSQL database for authentication and dashboard APIs. Keep `.env.local` private and do not point migration or seed commands at a production database unless that is intentional.

Email delivery, SSO, raw dataset upload, PDF export, and model retraining require external integrations that are not configured by this project.


admin signin credentials:
Name	Role	Email	Password
Dharshan	Super admin	dharshan@churnguard.example	jswErR6q4_7dHf-w6s0FyRD04So-PYLE
Aswathi Preman	Admin	aswathi.preman@churnguard.example	IwuH85VhYfLpInGxaV0IFvMyZfh-Q-BD
Lakshay	Analyst	lakshay@churnguard.example	aYruaI656j1SjhfvSYFwXl6UavYHTCSh
Rushikesh Panmand	Analyst	rushikesh.panmand@churnguard.example	61fM5EUvgjSY8gr2KT28lMRgQHqiLNZ_
Tanishtha Soni	Viewer	tanishtha.soni@churnguard.example	afqvv04QwYXN4MG7sbkl98blF5Ra1bDG

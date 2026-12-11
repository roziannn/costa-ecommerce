# Costa Ecommerce

A configurable, modular general-purpose ecommerce platform. The initial release targets a single store while preserving store-scoped data boundaries for future multi-store growth.

## Visual direction

Modern, clean, premium storefront inspired by the supplied Nuvio reference: white surfaces, generous whitespace, crisp typography, subtle borders and shadows, product-forward layouts, and a blue-led palette. The current root route is only a technical foundation status page, not the storefront.

## Technology

Next.js App Router, TypeScript strict mode, Tailwind CSS, PostgreSQL on Neon, Drizzle ORM, Zod, pnpm, and Lucide React. Prisma is intentionally not used.

## Branch strategy

- `main`: stable baseline.
- `dev-update`: active development. Assistant coding updates target this branch; merge to `main` only after owner approval.

## Sprint 0 deliverables

- 57 PostgreSQL tables across core, identity, customers, catalog, inventory, carts, orders, payments, shipping, CMS, promotions, digital products, and operations.
- [System Architecture](docs/architecture/system-architecture.md)
- [Architecture Decision Records](docs/architecture/adr.md)
- [Entity Relationship Diagram](docs/database/erd.md)
- [Database Dictionary](docs/database/data-dictionary.md)
- Drizzle schemas split by domain under `src/db/schema`.
- Initial SQL migration: `src/db/migrations/0000_sprint_0_foundation.sql`.

## Local setup

1. Install Node.js 22 and pnpm 10.
2. Run `pnpm install`.
3. Copy `.env.example` to `.env.local`.
4. Set Neon `DATABASE_URL` in `.env.local`.
5. Run `pnpm db:migrate` to apply the checked-in SQL migration.
6. Optionally set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env.local`, then run `pnpm db:seed`.
7. Run `pnpm typecheck`, `pnpm lint`, `pnpm build`, then `pnpm dev`.

The seed creates a demo store, role/permission records, optional admin identity, sample catalog data, manual transfer payment method, and manual shipping configuration. Admin password is stored as a salted scrypt hash. Use a unique local password and never commit `.env.local`.

## Migration policy

Never edit an already-applied migration. Add a new numbered SQL migration and journal entry. Run migrations against a disposable Neon development database first, inspect the resulting tables and constraints, and only then promote the same migration to production.

## Security and multi-store note

Provider JSONB configuration may contain non-secret options and secret-manager key references only. Do not store payment gateway credentials in database JSON. Store-scoped access must be resolved server-side; before shared multi-store production, add composite tenant foreign keys and PostgreSQL RLS policies and test cross-store reads/writes.

## Current scope

Sprint 0 establishes architecture and persistence foundations only. Product workflows, storefront, admin operations, authentication screens, checkout, payment processing, and shipping integrations are later sprints.

# Costa Ecommerce

A configurable, modular general-purpose ecommerce platform. The initial release targets a single store while preserving store-scoped data boundaries for future multi-store growth.

## Visual direction

Modern, clean, premium storefront inspired by the supplied Nuvio reference: white surfaces, generous whitespace, crisp typography, subtle borders and shadows, product-forward layouts, and a blue-led palette. The design system will be documented before UI implementation.

## Technology

Next.js App Router, TypeScript strict mode, Tailwind CSS, PostgreSQL on Neon, Drizzle ORM, Zod, pnpm, and Lucide React. Prisma is intentionally not used.

## Branch strategy

- `main`: stable baseline.
- `dev-update`: active development. All assistant coding updates target this branch; merge to `main` only with owner approval.

## Sprint 0 documentation

- [System Architecture](docs/architecture/system-architecture.md)
- [Architecture Decision Records](docs/architecture/adr.md)
- [Conceptual ERD](docs/database/erd.md)
- [Database Dictionary](docs/database/data-dictionary.md)

## Setup

1. Install dependencies with `pnpm install`.
2. Copy `.env.example` to `.env.local` and configure Neon `DATABASE_URL`.
3. Generate migrations with `pnpm db:generate`.
4. Apply migrations with `pnpm db:migrate`.

Never commit real credentials or customer data.

# Costa Ecommerce — System Architecture (Sprint 0)

## Overview
Costa Ecommerce is a configurable general-purpose commerce platform. The first deployment targets a single store, while the persistence model is store-scoped to support future multi-store growth.

Sprint 0 establishes architecture boundaries and the database foundation. It does not implement catalog, cart, checkout, payment execution, shipping integrations, storefront, or admin workflows.

## Architecture style
Use a modular monolith initially. Each business domain owns its schema, validation, services, and public interfaces. Modules communicate through explicit service contracts and domain events, not internal implementation imports. This preserves simple deployment and ACID transactions while leaving seams for later extraction.

## Domain boundaries
| Domain | Responsibility | Invariant |
|---|---|---|
| Core / Store | Stores, domains, settings, themes | Resolve trusted store context before business queries |
| Identity & Access | Users, sessions, roles, permissions | Authentication is separate from store membership |
| Customers | Profiles, addresses, wishlists | Customer may exist without login identity |
| Catalog | Products, variants, categories, attributes, brands | SKU uniqueness is scoped to store |
| Inventory | Stock, movements, reservations | Available stock cannot become negative |
| Cart | Guest/account carts and items | Prices are indicative; checkout reprices |
| Orders | Orders, snapshots, status history | Order state is separate from payment state |
| Payments | Methods, providers, attempts, proofs, refunds | Verify server-side and process callbacks idempotently |
| Shipping | Courier/service config, shipments, tracking | Persist shipping quote snapshot |
| CMS | Pages, sections, hero campaigns, menus, assets | Validate section payload by type |
| Promotions | Discounts, vouchers, usage | Enforce limits transactionally |
| Digital products | Protected files, entitlements, downloads | Never expose permanent private file URLs |
| Engagement & Ops | Reviews, notifications, audit, reporting | Audit sensitive mutations |

## Request and data flow
1. Resolve store from an allow-listed host/domain mapping or deployment configuration.
2. Authenticate when required; guest flows use an opaque random cart token.
3. Authorize with global identity plus store-scoped role assignment.
4. Validate input with Zod at the server boundary.
5. Execute through domain services and database transactions for multi-row invariants.
6. Return DTOs, never secrets or provider credentials.

## Authentication and authorization
- Identity is global; store access is represented by store-scoped role assignment.
- Passwords use a slow salted hash (Argon2id preferred), never plaintext.
- Session tokens are random, stored as hashes, rotated on privilege changes, and revoked on logout.
- Admin authorization is deny-by-default and checked server-side.
- Customer profile and login identity are separate to support guest checkout.
- The selected auth adapter remains an implementation decision; current schema is not a complete Auth.js adapter.

## Target commerce flows
Checkout: cart -> reprice and validate inventory -> quote shipping -> create order with immutable snapshots and stock reservation in one transaction -> create payment record -> return payment instructions.

Payment: provider adapter creates attempt -> callback reaches server webhook -> verify signature, amount, currency, and order mapping -> idempotency check -> persist transaction -> update payment state -> emit domain event. Fulfillment changes only through order workflow rules.

Shipping: select manual or courier adapter -> quote -> persist selection snapshot -> create shipment after fulfillment -> append tracking events. Manual shipping remains first-class.

CMS: edit draft page and ordered sections -> validate typed payload -> preview -> publish version -> storefront reads published version. Hero content supports page targeting, desktop/mobile assets, CTA, schedule, and active state.

## Multi-store isolation
- Every store-owned business row carries non-null store_id; global identity and permission catalogs are explicit exceptions.
- Resolve store ID from trusted server-side host context, never from an untrusted client parameter alone.
- Use composite unique constraints and foreign keys with store_id where cross-store references must be impossible.
- Add PostgreSQL RLS before shared multi-tenant production; application role must not bypass RLS.
- Integration tests must attempt cross-store reads and writes.
- Repository methods for store-owned domains must require store context.

## Security and consistency
- Money uses NUMERIC/DECIMAL and ISO currency code.
- Instants use timestamptz; business timezone is store configuration.
- Webhooks use provider event IDs/idempotency keys with unique constraints.
- Inventory reservation uses atomic conditional updates or row locks.
- Secrets belong in environment variables or a secret manager, never source code or CMS settings.
- Audit logs capture actor, store, action, target, timestamp, and safe metadata.

## Current implementation status
The repository currently contains strict TypeScript, Next.js configuration, Drizzle/Neon connection setup, and core store/identity/RBAC tables. Domain schemas, migrations, seeds, auth adapter, and runtime validation remain to be completed. Target flows above are architecture, not implemented features.

# Domain Modules (`src/modules/`)

Each domain slice follows the Modular Monolith convention:

- `schema.ts` — Shared Zod `.strict()` validation schemas & DTO types.
- `dal.ts` — Server-only Data Access Layer (`import 'server-only'`) encapsulating Prisma queries & auth/RBAC guards.
- `service.ts` — Business rules, AuditLog recording, and `revalidatePath()` orchestration.
- `components/` — Domain-specific React components.

## Domains
- `settings/` — Site branding, announcement bar, Hero content, and Campus Stats
- `sections/` — Landing page section visibility & ordering
- `programs/` — Youth tech tracks (`Ages 8-11`, `Ages 11-14`, `Ages 14-18`)
- `news/` — School News, Events, and Announcements
- `media/` — Cloud-style MediaFolder & MediaAsset management + hardened raster storage
- `users/` — Admin-only Staff RBAC management & last-admin safeguard
- `audit/` — Read-only Security & Content Audit Log
- `analytics/` — Privacy-first anonymous page views, content clicks, and dwell time

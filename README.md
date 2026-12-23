# ai-boilerplate

A multi-tenant SaaS starter: a **NestJS** API and a **Next.js** web app on **Supabase** (Postgres + Auth).

Sign-up, organizations, team invitations, role-based permissions, plan gating and in-app/email notifications are already built and covered by tests, so you can start on your product's own features.

## Features

| Area | What you get |
|------|--------------|
| **Auth** | Supabase Auth (email/password, OAuth), JWT verified against the project's JWKS with issuer and audience checks |
| **Multi-tenancy** | Organizations with owner/admin/member roles; every org-scoped route requires a real membership |
| **Authorization** | CASL policies per membership, default deny for members, owner-only operations enforced server-side |
| **Database security** | Postgres Row-Level Security policies as a second layer under the API |
| **Invitations** | Email invitations, bound to the invited address |
| **Plan gating** | `@RequiresPlan()` / `@RequiresFeature()` driven by subscriptions and plan features |
| **Notifications** | In-app and email channels with per-user preferences |
| **Email** | Resend in production, local mail catcher in development |
| **Hardening** | Helmet, CORS allow-list, global rate limiting, request validation, env validation at startup, health check |
| **UI** | Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, dark mode, i18n-ready (next-intl) |

## Tech stack

- **API:** NestJS 11, Drizzle ORM, CASL, class-validator
- **Web:** Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn/ui
- **Data & auth:** Supabase (PostgreSQL, Auth)
- **Tests:** Jest (unit), Jest + Supertest against local Supabase (e2e)

## Quick start

**Prerequisites:** Node.js 20+, Docker, and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).

```bash
# 1. Install dependencies
cd backend && npm ci && cd ../frontend && npm ci && cd ..

# 2. Start local Supabase (Postgres, Auth, mail catcher)
supabase start
supabase status        # prints the URLs and keys used below

# 3. Configure environment
cp backend/.env.example backend/.env             # fill DATABASE_URL and Supabase keys
cp frontend/.env.example frontend/.env.local     # fill the anon key

# 4. Create tables, RLS policies and seed data
cd backend && npm run db:setup

# 5. Run (two terminals)
npm run start:dev                  # API  → http://localhost:3001/api/v1
cd ../frontend && npm run dev      # Web  → http://localhost:3000
```

Sign up at http://localhost:3000/register. Local Supabase does not require email confirmation; emails sent by the app appear at http://127.0.0.1:54324.

## Project structure

```
.
├── backend/                 NestJS API
│   ├── src/
│   │   ├── auth/            Supabase JWT strategy, /auth/me
│   │   ├── authorization/   CASL policies and permission subjects
│   │   ├── organizations/   Organizations, memberships, invitations, capabilities
│   │   ├── projects/        Example org-scoped resource
│   │   ├── tasks/           Example nested resource
│   │   ├── feature-flags/   Plan gating guard and decorators
│   │   ├── notifications/   In-app and email notifications
│   │   ├── email/           Email providers and templates
│   │   ├── health/          GET /health
│   │   ├── common/          Guards, decorators, filters, DTOs
│   │   ├── config/          Config loaders and env validation
│   │   └── database/        Drizzle schema and connection
│   ├── drizzle/sql/         RLS policies, triggers and seed data (idempotent)
│   ├── scripts/             Database helper scripts
│   └── test/                End-to-end tests
├── frontend/                Next.js app
│   └── src/
│       ├── app/             Routes: (auth), (dashboard), accept-invite, auth callback
│       ├── components/      Feature components and shadcn/ui primitives
│       ├── providers/       Auth and organization context
│       └── lib/             API client, Supabase clients, utilities
├── supabase/                Local Supabase configuration
└── docs/                    Guides
```

## Scripts

**Backend** (`cd backend`)

| Command | Description |
|---------|-------------|
| `npm run start:dev` | Run the API with hot reload |
| `npm run build` / `npm run start:prod` | Build and run the compiled API |
| `npm run db:setup` | Push the Drizzle schema, then apply RLS policies and seed data |
| `npm run db:generate` | Generate SQL migrations from schema changes |
| `npm run lint` / `npm run lint:fix` | Lint (CI fails on errors) |
| `npm run typecheck` | Type-check the source |
| `npm test` | Unit tests |
| `npm run test:e2e` | Security e2e tests (requires local Supabase) |

GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and builds for both apps, plus the security e2e suite against a local Supabase started in the runner.

> Always use `npm run db:setup` rather than a bare `drizzle-kit push`: a push removes RLS policies that are not part of the Drizzle schema, and `db:setup` re-applies them.

**Frontend** (`cd frontend`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | Lint |
| `npm run typecheck` | Type-check the source |

## Documentation

- [Architecture: auth, tenancy, permissions, plan gating](docs/architecture.md)
- [Deployment](docs/deployment.md)
- [Email](docs/email-guide.md)
- [Notifications](docs/notifications-guide.md)
- [UI components](docs/ui-components-guide.md)

## License

[MIT](LICENSE)

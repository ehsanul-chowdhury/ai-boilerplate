# Contributing

## Setup

Follow the [Quick start](README.md#quick-start) to run the API, web app and local Supabase.

## Workflow

1. Create a branch from `main`.
2. Make your change, with tests for anything that affects permissions or data access.
3. Run the checks below; CI runs the same ones.
4. Open a pull request using the template.

## Checks

```bash
# Backend
cd backend
npm run typecheck
npm test
npm run test:e2e      # requires local Supabase (supabase start + npm run db:setup)
npm run build

# Frontend
cd frontend
npm run typecheck
npm run build
```

## Conventions

- Org-scoped API routes live under `organizations/:orgId/...`, use `SupabaseAuthGuard` and `OrganizationGuard`, and call `authorize()` in every handler. See [docs/architecture.md](docs/architecture.md).
- Database changes go in `backend/src/database/schema/`; RLS policies and seed data go in `backend/drizzle/sql/` and must stay idempotent.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).

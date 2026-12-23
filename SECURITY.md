# Security Policy

## Reporting a vulnerability

Please do not open a public issue for security problems.

Report it privately through GitHub: **Security → Report a vulnerability** on this repository. Include steps to reproduce and the impact you expect. You will get a response as soon as possible, and a fix will be released before details are made public.

## Security model

- Every org-scoped API request is authenticated with a Supabase JWT and requires a membership in that organization. There are no global admin bypasses.
- Permissions are enforced on the server with CASL; members are denied by default.
- Postgres Row-Level Security policies restrict direct Supabase access to the caller's organizations.
- Invitations can only be accepted by the invited email address.
- The API validates all input, applies a global rate limit and refuses to start with missing configuration.

See [docs/architecture.md](docs/architecture.md) for details.

## For deployers

- Keep `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL` on the server only.
- Restrict `FRONTEND_URL` to your real web origins.
- Re-apply RLS policies after any schema push (`npm run db:setup` does this).
- Keep dependencies up to date (`npm audit`, Dependabot).

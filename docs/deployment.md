# Deployment

Three pieces go to production: a Supabase project, the API (`backend/`) and the web app (`frontend/`).

## 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. **Project Settings → API:** copy the project URL, the `anon` key and the `service_role` key.
3. **Project Settings → Database:** copy the connection string (use the session pooler or a direct connection for migrations).
4. **Authentication → URL Configuration:** set the Site URL to your web app's URL and add `https://<your-app>/auth/callback` to the redirect URLs.
5. Make sure the project uses asymmetric **JWT signing keys** (Project Settings → JWT Keys). The API verifies tokens with the project's public keys.
6. Configure SMTP for Supabase Auth emails (sign-up confirmation, password reset) under Authentication → Emails.

Create the schema, RLS policies and seed data from your machine:

```bash
cd backend
DATABASE_URL="postgresql://..." npm run db:setup
```

Review what `drizzle-kit push` prints before confirming. For an existing production database, prefer generated, reviewed migrations (`npm run db:generate`) over pushing, and re-run `npm run db:apply-sql` afterwards to restore the RLS policies.

## 2. API

The API is a stateless Node.js service. Any container platform works (Fly.io, Railway, Render, ECS, Cloud Run, Kubernetes).

```bash
cd backend
docker build -t ai-boilerplate-api .
docker run -p 3001:3001 --env-file .env.production ai-boilerplate-api
```

Required environment variables (the API refuses to start without them):

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `PORT` | Port to listen on (default `3001`) |
| `DATABASE_URL` | Postgres connection string |
| `SUPABASE_URL` | `https://<project>.supabase.co` |
| `SUPABASE_ANON_KEY` | Project anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Project service role key (keep secret) |
| `FRONTEND_URL` | Web app origin(s), comma-separated, e.g. `https://app.example.com` |

Optional:

| Variable | Value |
|----------|-------|
| `RESEND_API_KEY` | Enables email delivery through Resend (otherwise emails are only logged) |
| `EMAIL_FROM` | Sender address on a domain verified in Resend |
| `RATE_LIMIT_PER_MINUTE` | Requests per client IP per minute (default `120`) |

Point your platform's health check at `GET /api/v1/health`. It returns 200 when the database is reachable and 503 otherwise. The API trusts one proxy hop (`X-Forwarded-For`) so rate limits apply per client IP behind a load balancer.

## 3. Web app

Deploy `frontend/` to Vercel (set the root directory to `frontend`) or any Node.js host with `npm run build && npm start`.

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project anon key |
| `NEXT_PUBLIC_API_URL` | `https://api.example.com/api/v1` |

## Checklist

- [ ] `service_role` key and `DATABASE_URL` are only set on the API, never in the web app
- [ ] `FRONTEND_URL` lists exactly your production web origins
- [ ] Supabase redirect URLs include your production `/auth/callback`
- [ ] `npm run db:setup` (or migrations + `db:apply-sql`) has run against production
- [ ] Email is configured: Resend for app emails, SMTP for Supabase Auth emails
- [ ] Health check and uptime monitoring point at `/api/v1/health`
- [ ] OAuth providers (Google, GitHub) are configured in Supabase if you keep those buttons

# Architecture

How requests are authenticated, scoped to an organization and authorized.

## Request flow

```
Browser ──(Supabase session)──► Next.js
   │
   └─ Authorization: Bearer <Supabase access token>
        ▼
NestJS API  /api/v1
   1. ThrottlerGuard        global rate limit (RATE_LIMIT_PER_MINUTE)
   2. ValidationPipe        DTO validation, unknown fields rejected
   3. SupabaseAuthGuard     verifies the JWT
   4. OrganizationGuard     requires a membership in :orgId
   5. @Authorize(...)       CASL permission check for the action
   6. PlanAccessGuard       optional plan / feature gating
        ▼
Drizzle ──► Postgres (Row-Level Security as a second layer)
```

## Authentication

- Users sign up and sign in with Supabase Auth from the web app.
- The API verifies each access token with the project's public signing keys
  (`<SUPABASE_URL>/auth/v1/.well-known/jwks.json`), and only accepts tokens
  whose issuer is `<SUPABASE_URL>/auth/v1` and audience is `authenticated`.
  Asymmetric JWT signing keys (the Supabase default) are required.
- A database trigger creates a `profiles` row for every new auth user.

## Organizations and memberships

Every org-scoped route has `:orgId` in its path and uses `OrganizationGuard`,
which loads the caller's membership and rejects non-members with 403. The
organization id is only read from the route, never from the request body.

Each membership has a role:

| Role | Inside its organization |
|------|------------------------|
| `owner` | Everything. Only owners can rename/delete the organization, grant the owner role, or change/remove another owner. The last owner cannot be demoted or removed. |
| `admin` | Everything except the owner-only operations above. |
| `member` | Only what the CASL roles attached to the membership allow (default deny). Invited members receive the **Team Member** system role. |

People join an organization only by accepting an invitation, and an invitation
can only be accepted by a signed-in user whose email matches the invited
address.

There are no platform-wide "staff" or super-admin bypasses: every access to an
organization's data goes through a membership.

## Permissions (CASL)

Permissions are checked in controllers with the `@Authorize()` parameter decorator:

```ts
@Patch(':id')
async update(
  @Authorize(OrganizationRolePolicy) authorize: AuthorizeFunc,
  @Param('orgId') orgId: string,
) {
  await authorize({ organizationId: orgId, action: ACTION.UPDATE, subject: SUBJECT.PROJECT });
  // ...
}
```

- Subjects and actions live in `backend/src/authorization/subjects/constants.ts`.
- Roles are rows in `roles` with a JSON array of CASL rules, attached to a
  membership through `membership_roles`.
- Rule conditions may use the placeholders `{{user.id}}`, `{{user.email}}` and
  `{{membership.organizationId}}`. They are substituted as plain values; no
  template code is evaluated, and unknown placeholders are rejected.
- The web app reads `GET /organizations/:orgId/capabilities` to show or hide
  actions; the API remains the source of truth.

## Row-Level Security

`backend/drizzle/sql/0001_rls_policies_and_triggers.sql` enables RLS and adds
policies so that, even through Supabase's auto-generated REST API, users only
see rows belonging to organizations they are members of. The API itself
connects with the database owner role, so the checks above are what protect
API requests; RLS protects direct Supabase access.

`drizzle-kit push` removes policies that are not in the Drizzle schema, so
always run `npm run db:setup`, which re-applies the SQL after pushing.

## Plan gating

Plans (`subscription_plans`), feature flags (`feature_flags`) and which plan
includes which feature (`plan_features`) are seeded by
`drizzle/sql/0002_seed_data.sql`. An organization's plan is its latest
`active` or `trialing` subscription; organizations without one are on `trial`.

```ts
@Get('reports')
@UseGuards(SupabaseAuthGuard, OrganizationGuard, PlanAccessGuard)
@RequiresPlan('pro')                 // tier check: trial < starter < pro < enterprise
@RequiresFeature('audit-logs')       // plan includes it and the flag is enabled
async reports() { /* ... */ }
```

`PlanAccessGuard` must come after `OrganizationGuard`; without an organization
context it denies the request.

## Notifications

`NotificationsService.send()` delivers through the registered channels (in-app
and email by default), respecting each user's preferences from
`/notifications/preferences`. Users can only read, mark or delete their own
notifications. See [notifications-guide.md](notifications-guide.md).

## API surface

All routes are under `/api/v1` and require a bearer token unless noted.

| Area | Routes |
|------|--------|
| Health | `GET /health` (public, not rate limited) |
| Profile | `GET /auth/me`, `PATCH /auth/me` |
| Organizations | `POST /organizations`, `GET /organizations`, `GET/PATCH/DELETE /organizations/:orgId`, `GET /organizations/:orgId/capabilities` |
| Members | `GET /organizations/:orgId/members`, `PATCH/DELETE /organizations/:orgId/members/:userId` |
| Invitations | `GET/POST /organizations/:orgId/invitations`, `DELETE /organizations/:orgId/invitations/:id`, `GET /invitations/:token` (public), `POST /invitations/:token/accept` |
| Projects | `GET/POST /organizations/:orgId/projects`, `GET/PATCH/DELETE .../projects/:id`, `POST .../projects/:id/restore` |
| Tasks | `GET/POST .../projects/:projectId/tasks`, `GET/PATCH/DELETE .../tasks/:id`, `POST .../tasks/:id/restore` |
| Notifications | `GET /notifications`, `GET /notifications/unread`, `GET /notifications/unread/count`, `PATCH /notifications/:id/read`, `POST /notifications/mark-all-read`, `DELETE /notifications/:id`, `GET/PATCH /notifications/preferences` |
| Feature flags | `GET /feature-flags/enabled`, `GET /feature-flags/plans/:planSlug/features` |
| Authorization | `GET /authorization/metadata` |

Paginated list endpoints (organizations, projects, tasks) accept `?page=&limit=`
(limit capped at 100) and return
`{ data, meta: { total, page, limit, totalPages, hasNextPage, hasPreviousPage } }`.
The DTOs also declare `search`, `sortBy` and `sortOrder`, but services do not
apply them yet; add the filtering in the service when you need it.

## Adding an org-scoped resource

1. Add a table in `backend/src/database/schema/` with an `organization_id` column, then run `npm run db:setup`.
2. Add a subject to `SUBJECT` in `authorization/subjects/constants.ts`.
3. Create a module whose controller is `@Controller('organizations/:orgId/<resource>')` with `@UseGuards(SupabaseAuthGuard, OrganizationGuard)`.
4. Call `authorize({ organizationId, action, subject })` in each handler, and always filter queries by `organizationId`.
5. Add RLS policies for the table in `drizzle/sql/0001_rls_policies_and_triggers.sql` if it should be reachable through Supabase directly.
6. Grant the new subject to the **Team Member** role in `0002_seed_data.sql` if members should use it.

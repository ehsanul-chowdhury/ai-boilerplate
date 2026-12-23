import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';

/**
 * Security end-to-end tests.
 *
 * Runs the real API against a LOCAL Supabase stack (`supabase start` +
 * `npm run db:setup`). Creates its own users and organization and deletes
 * them afterwards. Refuses to run against a remote Supabase project.
 */
const supabaseUrl = process.env.SUPABASE_URL ?? '';
const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(supabaseUrl);
const describeLocal = isLocal ? describe : describe.skip;

const PASSWORD = `Test-${randomUUID()}`;

describeLocal('Security (e2e)', () => {
  let app: INestApplication;
  let admin: SupabaseClient;
  const run = randomUUID().slice(0, 8);
  const userIds: string[] = [];
  const tokens: Record<'owner' | 'outsider' | 'invitee', string> = {
    owner: '',
    outsider: '',
    invitee: '',
  };
  const emails = {
    owner: `owner-${run}@example.test`,
    outsider: `outsider-${run}@example.test`,
    invitee: `invitee-${run}@example.test`,
  };
  let orgId = '';
  let inviteeId = '';

  const api = () => request(app.getHttpServer());
  const auth = (who: keyof typeof tokens) => ({
    Authorization: `Bearer ${tokens[who]}`,
  });

  async function createUser(email: string) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error || !data.user) throw error ?? new Error('createUser failed');
    userIds.push(data.user.id);

    const anon = createClient(supabaseUrl, process.env.SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
    const { data: session, error: signInError } =
      await anon.auth.signInWithPassword({
        email,
        password: PASSWORD,
      });
    if (signInError || !session.session)
      throw signInError ?? new Error('sign-in failed');
    return { id: data.user.id, token: session.session.access_token };
  }

  beforeAll(async () => {
    process.env.RATE_LIMIT_PER_MINUTE = '10000';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.setGlobalPrefix('api/v1');
    await app.init();

    admin = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });

    tokens.owner = (await createUser(emails.owner)).token;
    tokens.outsider = (await createUser(emails.outsider)).token;
    const invitee = await createUser(emails.invitee);
    tokens.invitee = invitee.token;
    inviteeId = invitee.id;

    const res = await api()
      .post('/api/v1/organizations')
      .set(auth('owner'))
      .send({ name: `Security ${run}`, slug: `security-${run}` })
      .expect(201);
    orgId = res.body.id;
  });

  afterAll(async () => {
    if (orgId) {
      await api().delete(`/api/v1/organizations/${orgId}`).set(auth('owner'));
    }
    for (const id of userIds) {
      await admin.auth.admin.deleteUser(id);
    }
    await app?.close();
  });

  it('rejects requests without a token', async () => {
    await api().get(`/api/v1/organizations/${orgId}/projects`).expect(401);
  });

  it('rejects a forged token', async () => {
    await api()
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.x')
      .expect(401);
  });

  it('blocks users who are not members of the organization', async () => {
    await api()
      .get(`/api/v1/organizations/${orgId}/projects`)
      .set(auth('outsider'))
      .expect(403);
    await api()
      .get(`/api/v1/organizations/${orgId}/members`)
      .set(auth('outsider'))
      .expect(403);
  });

  it('has no endpoint to add members without an invitation', async () => {
    await api()
      .post(`/api/v1/organizations/${orgId}/members`)
      .set(auth('owner'))
      .send({ userId: randomUUID(), role: 'owner' })
      .expect(404);
  });

  describe('invitations', () => {
    let token = '';

    beforeAll(async () => {
      await api()
        .post(`/api/v1/organizations/${orgId}/invitations`)
        .set(auth('owner'))
        .send({ email: emails.invitee })
        .expect(201);
      const list = await api()
        .get(`/api/v1/organizations/${orgId}/invitations`)
        .set(auth('owner'))
        .expect(200);
      const invitations = Array.isArray(list.body) ? list.body : list.body.data;
      token = invitations.find(
        (i: { email: string }) => i.email === emails.invitee,
      ).token;
    });

    it('cannot be accepted by a different user', async () => {
      await api()
        .post(`/api/v1/invitations/${token}/accept`)
        .set(auth('outsider'))
        .expect(403);
    });

    it('can be accepted by the invited user, who becomes a member', async () => {
      await api()
        .post(`/api/v1/invitations/${token}/accept`)
        .set(auth('invitee'))
        .expect(201);
      await api()
        .get(`/api/v1/organizations/${orgId}/projects`)
        .set(auth('invitee'))
        .expect(200);
    });

    it('members cannot delete the organization or promote themselves', async () => {
      await api()
        .delete(`/api/v1/organizations/${orgId}`)
        .set(auth('invitee'))
        .expect(403);
      await api()
        .patch(`/api/v1/organizations/${orgId}/members/${inviteeId}`)
        .set(auth('invitee'))
        .send({ role: 'owner' })
        .expect(403);
    });
  });

  it('only lets users change their own notifications', async () => {
    await api()
      .patch(`/api/v1/notifications/${randomUUID()}/read`)
      .set(auth('outsider'))
      .expect(404);
    await api()
      .delete(`/api/v1/notifications/${randomUUID()}`)
      .set(auth('outsider'))
      .expect(404);
  });

  it('exposes a health check', async () => {
    await api()
      .get('/api/v1/health')
      .expect(200, { status: 'ok', database: 'up' });
  });
});

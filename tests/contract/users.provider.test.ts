import { describe, it, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { Verifier } from '@pact-foundation/pact';
import { UsersDb } from '../../api/UsersDb';

const API_URL = process.env.API_URL ?? 'http://localhost:3000';
const PACT_FILE = path.resolve(__dirname, '../../pacts/UsersApiClient-UsersService.json');

/**
 * Provider side: replays every request in the contract against the real PostgREST API
 * (`docker compose up -d --wait`) and checks each response still matches.
 */
describe('users API honours the UsersApiClient contract', () => {
  const db = new UsersDb();

  beforeAll(() => db.connect());
  afterAll(() => db.end());

  it('verifies the pact', async () => {
    await new Verifier({
      provider: 'UsersService',
      providerBaseUrl: API_URL,
      pactUrls: [PACT_FILE],
      logLevel: 'warn',

      // Each `given(...)` in the consumer test needs a handler that makes it true.
      stateHandlers: {
        'users exist': async () => {
          await db.ensureUser({ name: 'Ada Admin', email: 'ada@test.example.com', role: 'admin' });
        },
        'an admin user exists': async () => {
          await db.ensureUser({ name: 'Ada Admin', email: 'ada@test.example.com', role: 'admin' });
        },
        'no user with email pact-new-user@test.example.com exists': async () => {
          await db.deleteByEmail('pact-new-user@test.example.com');
        },
        'a user with email ada@test.example.com exists': async () => {
          await db.ensureUser({ name: 'Ada Admin', email: 'ada@test.example.com', role: 'admin' });
        },
      },
    }).verifyProvider();
  });
});

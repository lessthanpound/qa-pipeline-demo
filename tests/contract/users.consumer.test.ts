import { describe, it, expect, afterEach } from 'vitest';
import path from 'node:path';
import { request, APIRequestContext } from '@playwright/test';
import { PactV4, MatchersV3 } from '@pact-foundation/pact';
import { UsersApi } from '../../api/UsersApi';

const { eachLike, integer, string, regex } = MatchersV3;

/**
 * Consumer side: describes what UsersApi needs from the users API, then runs the
 * real UsersApi against Pact's mock server. Passing tests write the contract to
 * pacts/UsersApiClient-UsersService.json, which the provider test replays.
 */
const pact = new PactV4({
  consumer: 'UsersApiClient',
  provider: 'UsersService',
  dir: path.resolve(__dirname, '../../pacts'),
  logLevel: 'warn',
});

// Matchers check the type and shape, not the exact value - the example value is only
// used as the mock server's response and in the contract file.
const userShape = {
  id: integer(1),
  name: string('Ada Admin'),
  email: string('ada@test.example.com'),
  role: regex(/^(admin|viewer)$/, 'admin'),
};

// Pact regexes must match the whole value, so allow anything after "application/json" (e.g. "; charset=utf-8")
const JSON_RESPONSE = { 'Content-Type': regex(/^application\/json(;.*)?$/, 'application/json; charset=utf-8') };

describe('UsersApi ↔ users API contract', () => {
  let context: APIRequestContext;

  /** Points the real UsersApi at Pact's mock server instead of PostgREST. */
  const usersApiFor = async (mockServerUrl: string) => {
    context = await request.newContext({ baseURL: mockServerUrl });
    return new UsersApi(context);
  };

  afterEach(async () => {
    await context?.dispose();
  });

  it('lists users', async () => {
    await pact
      .addInteraction()
      .given('users exist')
      .uponReceiving('a request for all users')
      .withRequest('GET', '/users')
      .willRespondWith(200, (res) => res.headers(JSON_RESPONSE).jsonBody(eachLike(userShape)))
      .executeTest(async (mockServer) => {
        const res = await (await usersApiFor(mockServer.url)).list();
        expect(res.status()).toBe(200);
        expect((await res.json())[0]).toHaveProperty('email');
      });
  });

  it('filters users by role', async () => {
    await pact
      .addInteraction()
      .given('an admin user exists')
      .uponReceiving('a request for admin users')
      .withRequest('GET', '/users', (req) => req.query({ role: 'eq.admin' }))
      .willRespondWith(200, (res) =>
        res.headers(JSON_RESPONSE).jsonBody(eachLike({ ...userShape, role: 'admin' })),
      )
      .executeTest(async (mockServer) => {
        const res = await (await usersApiFor(mockServer.url)).filterByRole('admin');
        expect(res.status()).toBe(200);
        expect((await res.json())[0].role).toBe('admin');
      });
  });

  it('creates a user', async () => {
    const newUser = { name: 'Pact New User', email: 'pact-new-user@test.example.com', role: 'viewer' as const };

    await pact
      .addInteraction()
      .given('no user with email pact-new-user@test.example.com exists')
      .uponReceiving('a request to create a user')
      .withRequest('POST', '/users', (req) =>
        req.headers({ Prefer: 'return=representation' }).jsonBody(newUser),
      )
      .willRespondWith(201, (res) =>
        res.headers(JSON_RESPONSE).jsonBody(eachLike({ ...userShape, ...newUser, id: integer(3) })),
      )
      .executeTest(async (mockServer) => {
        const res = await (await usersApiFor(mockServer.url)).create(newUser);
        expect(res.status()).toBe(201);
        expect((await res.json())[0]).toMatchObject(newUser);
      });
  });

  // The consumer only relies on the status code here, so that's all the contract asks for.
  it('rejects a duplicate email', async () => {
    await pact
      .addInteraction()
      .given('a user with email ada@test.example.com exists')
      .uponReceiving('a request to create a user with a taken email')
      .withRequest('POST', '/users', (req) =>
        req.headers({ Prefer: 'return=representation' }).jsonBody({ name: 'Dupe', email: 'ada@test.example.com' }),
      )
      .willRespondWith(409)
      .executeTest(async (mockServer) => {
        const res = await (await usersApiFor(mockServer.url)).create({ name: 'Dupe', email: 'ada@test.example.com' });
        expect(res.status()).toBe(409);
      });
  });
});

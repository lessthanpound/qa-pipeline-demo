import { test as base } from '@playwright/test';
import { UsersApi } from './UsersApi';
import { UsersDb } from './UsersDb';

// 5433, not 5432: a local Postgres 14 already uses 5432 (see docker-compose.yml)
const DB_URL = process.env.DB_URL ?? 'postgres://postgres:postgres@localhost:5433/postgres';

type UsersFixtures = {
  usersApi: UsersApi;
  /** A database connection opened before the test and closed after it. */
  usersDb: UsersDb;
};

export const test = base.extend<UsersFixtures>({
  usersApi: async ({ request }, use) => use(new UsersApi(request)),

  usersDb: async ({}, use) => {
    const db = new UsersDb(DB_URL);
    await db.connect();
    await use(db);
    await db.end();
  },
});

export { expect } from '@playwright/test';

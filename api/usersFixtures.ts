import { test as base } from '@playwright/test';
import { UsersApi } from './UsersApi';
import { UsersDb } from './UsersDb';

type UsersFixtures = {
  usersApi: UsersApi;
  /** A database connection opened before the test and closed after it. */
  usersDb: UsersDb;
};

export const test = base.extend<UsersFixtures>({
  usersApi: async ({ request }, use) => use(new UsersApi(request)),

  usersDb: async ({}, use) => {
    const db = new UsersDb();
    await db.connect();
    await use(db);
    await db.end();
  },
});

export { expect } from '@playwright/test';

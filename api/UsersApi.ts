import { APIRequestContext } from '@playwright/test';

export type Role = 'admin' | 'viewer';

export interface NewUser {
  name: string;
  email: string;
  role?: Role;
}

export interface User extends Required<NewUser> {
  id: number;
}

/** An email no other test will use, so parallel tests can't collide on the unique constraint. */
export const uniqueEmail = (prefix = 'user') =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.example.com`;

export const sampleUser = (overrides: Partial<NewUser> = {}): NewUser => ({
  name: 'Test User',
  email: uniqueEmail(),
  role: 'viewer',
  ...overrides,
});

/**
 * Wraps the PostgREST /users endpoint served by docker-compose.yml.
 * PostgREST builds the API from the api.users table in docker/init.sql.
 */
export class UsersApi {
  constructor(private readonly request: APIRequestContext) {}

  list() {
    return this.request.get('/users');
  }

  filterByRole(role: Role) {
    // PostgREST filter syntax: ?column=operator.value
    return this.request.get('/users', { params: { role: `eq.${role}` } });
  }

  /** Accepts partial fields so specs can send invalid bodies on purpose. */
  create(user: Partial<NewUser>) {
    return this.request.post('/users', {
      data: user,
      headers: { Prefer: 'return=representation' }, // return the created row in the response
    });
  }
}

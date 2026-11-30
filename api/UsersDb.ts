import { Client } from 'pg';
import { NewUser, User } from './UsersApi';

// 5433, not 5432: a local Postgres 14 already uses 5432 (see docker-compose.yml)
export const DB_URL = process.env.DB_URL ?? 'postgres://postgres:postgres@localhost:5433/postgres';

/**
 * Reads the users table directly, so specs can check that what the API
 * reported is what actually got saved. Also sets up data for contract provider states.
 */
export class UsersDb {
  private readonly client: Client;

  constructor(connectionString: string = DB_URL) {
    this.client = new Client({ connectionString });
  }

  connect() {
    return this.client.connect();
  }

  end() {
    return this.client.end();
  }

  async findByEmail(email: string): Promise<User[]> {
    const { rows } = await this.client.query<User>(
      'select id, name, email, role from api.users where email = $1',
      [email],
    );
    return rows;
  }

  /** Inserts the user unless one with that email already exists. */
  async ensureUser({ name, email, role = 'viewer' }: NewUser) {
    await this.client.query(
      'insert into api.users (name, email, role) values ($1, $2, $3) on conflict (email) do nothing',
      [name, email, role],
    );
  }

  async deleteByEmail(email: string) {
    await this.client.query('delete from api.users where email = $1', [email]);
  }
}

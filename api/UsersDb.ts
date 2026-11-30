import { Client } from 'pg';
import { User } from './UsersApi';

/**
 * Reads the users table directly, so specs can check that what the API
 * reported is what actually got saved.
 */
export class UsersDb {
  private readonly client: Client;

  constructor(connectionString: string) {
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
}

import { test, expect } from '../../api/usersFixtures';
import { sampleUser, uniqueEmail, User } from '../../api/UsersApi';

// Needs the containers running: `docker compose up -d`
test.describe('Users API', () => {
  test('lists seeded users', async ({ usersApi }) => {
    const res = await usersApi.list();
    expect(res.status()).toBe(200);
    const emails = (await res.json()).map((u: User) => u.email);
    expect(emails).toEqual(expect.arrayContaining(['ada@test.example.com', 'vic@test.example.com']));
  });

  test('filters by role', async ({ usersApi }) => {
    const res = await usersApi.filterByRole('admin');
    expect(res.status()).toBe(200);
    const users: User[] = await res.json();
    expect(users).toHaveLength(1);
    expect(users[0].name).toBe('Ada Admin');
  });

  test('created user is saved in the database', async ({ usersApi, usersDb }) => {
    const user = sampleUser({ name: 'Grace Created' });

    const res = await usersApi.create(user);
    expect(res.status()).toBe(201);

    const [saved] = await usersDb.findByEmail(user.email);
    expect(saved).toMatchObject({ name: user.name, email: user.email, role: user.role });
  });

  test('new users default to the viewer role', async ({ usersApi, usersDb }) => {
    const user = sampleUser();
    delete user.role;

    expect((await usersApi.create(user)).status()).toBe(201);
    expect((await usersDb.findByEmail(user.email))[0].role).toBe('viewer');
  });

  test('rejects a duplicate email with 409', async ({ usersApi }) => {
    const res = await usersApi.create(sampleUser({ email: 'ada@test.example.com' }));
    expect(res.status()).toBe(409);
  });

  test('rejects a missing name with 400', async ({ usersApi, usersDb }) => {
    const email = uniqueEmail('noname');
    const res = await usersApi.create({ email });
    expect(res.status()).toBe(400);
    expect(await usersDb.findByEmail(email)).toEqual([]); // nothing half-saved
  });
});

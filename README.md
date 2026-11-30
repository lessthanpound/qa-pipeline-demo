# qa-pipeline-demo

A test automation project with a CI/CD pipeline in GitHub Actions. It covers UI, API,
unit, Docker-backed integration, and Pact contract tests, written in TypeScript.

| Suite | Tool | Tests against | Tests |
|---|---|---|---|
| UI | Playwright | [saucedemo.com](https://www.saucedemo.com) (public demo store) | 15 |
| API | Playwright | [restful-booker](https://restful-booker.herokuapp.com) (public demo API) | 12 |
| Docker | Playwright | Users API: PostgREST + Postgres, running locally in Docker | 6 |
| Unit | Vitest | Page objects and API helpers, with no browser or network | 21 |
| Contract | Pact + Vitest | The Docker users API against the `UsersApi` client | 4 interactions |

Six UI and API tests are tagged `@smoke`. They cover the critical paths and run first in CI.

## Project layout

Tests follow the **page object model**. Page objects and API classes say *how* to do
something (locators, URLs, requests). Specs say *what* should happen (`expect(...)`).
If a selector or endpoint changes, you update one class instead of every spec.

```
pages/                    UI page objects for saucedemo (LoginPage, InventoryPage, ...)
  fixtures.ts             gives specs page objects: async ({ loginPage }) => ...
api/
  BookingApi.ts           restful-booker client, one method per endpoint, plus sampleBooking()
  fixtures.ts             gives specs bookingApi / token / bookingId
  UsersApi.ts             users API client (PostgREST), plus sampleUser() / uniqueEmail()
  UsersDb.ts              direct database access for checks and Pact provider states
  usersFixtures.ts        gives specs usersApi / usersDb
tests/
  ui/                     Playwright UI specs (saucedemo)
  api/                    Playwright API specs (restful-booker)
  docker/                 Playwright API specs for the Docker users API
  contract/               Pact consumer and provider tests
unit/                     Vitest unit tests for the page objects and API helpers
pacts/                    the generated Pact contract (do not edit, regenerate it)
docker/init.sql           creates the users table, seed users and API roles
docker-compose.yml        runs Postgres + PostgREST
playwright.config.ts      Playwright projects: ui, api, docker
vitest.config.mts         unit test config (unit/ only)
vitest.contract.config.mts  contract test config (tests/contract/ only)
.github/workflows/tests.yml the CI pipeline
```

## Setup

Requires Node.js 22 and, for the Docker and contract tests, Docker Desktop.

```bash
npm ci                             # install the exact versions in package-lock.json
npx playwright install chromium    # download the browser for UI tests (one time)
```

## Running the tests

### UI and API (public demo sites)

```bash
npm test                           # UI + API
npm run test:ui                    # UI only
npm run test:api                   # API only
npm run test:smoke                 # only tests tagged @smoke
npx playwright test tests/ui/login.spec.ts   # a single file
npx playwright test -g "log out"   # tests whose name matches
npx playwright test --headed       # watch the browser
npx playwright test --ui           # interactive test runner
npm run report                     # open the HTML report from the last run
```

To mark a test as smoke, tag it: `test('name', { tag: '@smoke' }, async (...) => { ... })`.

### Unit tests

```bash
npm run test:unit
```

These run in well under a second. They use fake (`vi.fn()`) versions of Playwright's
`page` and `request`, so they check the helper logic without opening a browser or
calling an API.

### Docker tests (users API)

`docker-compose.yml` starts two containers:

- **db**: Postgres 16. On first start it runs `docker/init.sql`, which creates `api.users`
  and seeds Ada Admin and Vic Viewer.
- **api**: PostgREST. It turns the `api.users` table into a REST API at `http://localhost:3000/users`.

```bash
docker compose up -d --wait        # start both, and wait until they're healthy
npm run test:docker
docker compose down                # remove the containers (the next `up` starts with fresh data)
```

| Address | Used for |
|---|---|
| `http://localhost:3000` | The users API (override with `API_URL`) |
| `localhost:5433` (user `postgres`, password `postgres`) | The database (override with `DB_URL`) |

The database uses port **5433** on the host because a local Postgres may already use 5432.
Inside Docker's network, PostgREST still reaches it at `db:5432`.

### Contract tests (Pact)

Contract tests check that the client (`UsersApi`, the **consumer**) and the users API
(the **provider**) agree on requests and response shapes. Each side is checked on its own.

```bash
npm run test:contract:consumer     # 1. writes the contract to pacts/ (no Docker needed)
docker compose up -d --wait
npm run test:contract:provider     # 2. replays the contract against the real API
```

1. **Consumer** ([tests/contract/users.consumer.test.ts](tests/contract/users.consumer.test.ts))
   runs the real `UsersApi` against Pact's mock server and writes
   `pacts/UsersApiClient-UsersService.json`. Responses are matched by **type and shape**
   (`integer()`, `string()`, `eachLike()`), not exact values.
2. **Provider** ([tests/contract/users.provider.test.ts](tests/contract/users.provider.test.ts))
   replays every interaction against PostgREST. Before each one, a **state handler** sets up
   the data that interaction's `given(...)` describes (for example, "a user with email … exists").

Always run the consumer step first: the provider step reads the file it writes. To change
the contract, edit the consumer test and rerun it. Don't edit `pacts/` by hand.

## CI pipeline

[.github/workflows/tests.yml](.github/workflows/tests.yml) runs on every push to `main`,
on every pull request, and on demand from **Actions → Tests → Run workflow**.

```
push / PR
   │
   ├──▶ Unit tests
   │
   ├──▶ Contract (consumer) ──(pacts artifact)──▶ Contract (provider)
   │                                               starts Docker, verifies the contract
   │
   └──▶ Smoke tests ──pass──▶ ui regression ┐
                              api regression ┘──▶ Publish reports
```

| Job | Runs | Notes |
|---|---|---|
| **Unit tests** | `npm run test:unit` | No browser, so it's quick |
| **Contract (consumer)** | `npm run test:contract:consumer` | Uploads the generated contract as the `pacts` artifact |
| **Contract (provider)** | `docker compose up -d --wait`, then `npm run test:contract:provider` | Verifies the contract from the same run, and prints container logs if it fails |
| **Smoke tests** | `npm run test:smoke` | If smoke fails, regression is skipped |
| **ui / api regression** | The full UI and API suites, as two parallel jobs | `fail-fast: false`, so one failing doesn't cancel the other |
| **Publish reports** | Pushes the HTML reports to GitHub Pages | Runs even when tests fail |

The Docker Playwright tests (`tests/docker`) don't run in CI yet. Run them locally with `npm run test:docker`.

On CI, Playwright retries a failed test twice, because the public demo sites can be
flaky. It also records a trace on the first retry and takes screenshots of failures.
Dependencies are installed with `npm ci` and cached between runs.

### Test reports

Every run publishes its Playwright HTML reports to GitHub Pages:

```
https://lessthanpound.github.io/qa-pipeline-demo/<run number>/
```

The link appears at the top of the run's **Summary** page, as **📊 Open the test reports**.
The reports are also kept as downloadable artifacts for 14 days. Reports on Pages are public.

Pages was set up once under **Settings → Pages → Source: Deploy from a branch →
`gh-pages` / `(root)`**. The workflow creates and updates the `gh-pages` branch.

## Contributing

`main` is protected. Direct pushes are rejected, and a pull request can only merge once
the required checks pass.

```bash
git checkout main && git pull
git checkout -b my-change
# ...make changes, then run the relevant tests locally...
git commit -am "Describe the change"
git push -u origin my-change
```

Then open a pull request and wait for the checks to go green.

## Troubleshooting

| Problem | Fix |
|---|---|
| VS Code's Testing tab shows no tests | Run **Developer: Reload Window**, then tick the projects you want under **Playwright → Projects** |
| `ECONNREFUSED localhost:3000` or `:5433` | The containers aren't running: `docker compose up -d --wait` |
| `port is already allocated` / `address already in use` | Something else is using that port. Change the left-hand number in `docker-compose.yml`. |
| `docker: command not found` | Open Docker Desktop and wait for it to finish starting |
| Contract provider fails after you changed the consumer test | Rerun `npm run test:contract:consumer` first, so `pacts/` is up to date |
| Push rejected with `GH013: Repository rule violations` | `main` is protected. Push a branch and open a pull request instead. |

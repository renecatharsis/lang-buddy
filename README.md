# lang-buddy

Little CMS-backed web app for German speakers learning Russian: vocabulary practice with spaced repetition,
Russian audio and a reference section for grammar, pronunciation and curiosities.

- **Domain language and rules:** [CONTEXT.md](CONTEXT.md)
- **Decisions:** [docs/adr/](docs/adr/)

## Stack

Payload 3 (admin + API) inside Next.js 16, Postgres, Tailwind 4, FSRS scheduling via `ts-fsrs`.

| Path | What |
|---|---|
| `src/practice/` | Domain logic: Quiz composition, re-asks, Extra Practice, FSRS replay, stress marks; `service.ts` wires it to Payload |
| `src/endpoints/practice.ts` | Learner API under `/api/practice/*` (session cookie, Quiz, Reviews, Extra Practice) |
| `src/collections/` | Words, Articles, Audio, Media (content) · Learners, Quizzes, Reviews, CardStates (progress) · Users (Editors) |
| `src/app/(frontend)/` | Learner frontend (German UI, installable PWA, online only) |
| `src/lib/reviewQueue.ts` | Offline-safe Review queue (IndexedDB, automatic retries) |

## Development

```bash
docker compose up -d          # Postgres (settings in .env)
pnpm install
pnpm dev                      # http://localhost:3000, admin at /admin
```

In development Payload pushes schema changes to the database automatically. After changing collections:

```bash
pnpm generate:types
pnpm payload migrate:create <name>   # production applies migrations on start (prodMigrations)
```

## Tests

```bash
pnpm test:int     # unit tests (tests/unit) + integration tests against the dev database (tests/int)
pnpm test:e2e     # Playwright; starts `pnpm dev`, or set E2E_URL to test a running server
```

Integration and e2e tests create their own uniquely named Words and Learners and delete them afterwards.

## Production

`docker-compose.prod.yml` builds `Dockerfile.prod` (Next.js standalone output). Uploaded audio and images are
stored in `/app/media` (mounted from `../media`); the container runs as uid 1001, which needs write access there.
Use a fresh `PAYLOAD_SECRET` in production. Access control is expected from a reverse proxy in front of the app.

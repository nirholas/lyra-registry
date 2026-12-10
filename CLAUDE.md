# lyra-registry

> Lyra Registry is a Next.js and Postgres REST API that catalogs, scores and serves metadata for crypto and DeFi MCP tools, with search, trending, categories and a discovery queue.

## Commands

- `npm install`, then `cp .env.example .env` and set `DATABASE_URL` (Neon Postgres connection string).
- `npm run db:push` creates tables, `npm run db:seed` fills them (from `LYRA_MCP_URL`, or 7 sample tools).
- `npm run dev` (port 3000), `npm run build`, `npm start`.
- `npm test` runs `tests/*.test.ts` with `tsx --test`. `npm run lint` is `eslint .`. `npm run type-check` is `tsc --noEmit`.
- Node `^22.20.0` or `>=24.5.0`.

## Layout

- `src/app/api/<route>/route.ts`: tools, tools/[id], search, trending, categories, discovery, health. All are `force-dynamic`.
- `src/lib/auth.ts`: `authorizeWrite(request)` guards every mutating route except `POST /api/discovery`.
- `src/lib/calculateScore.ts`: trust score and grade. `src/lib/validation.ts`: Zod schemas.
- `src/db/schema.ts`, `src/db/index.ts` (Neon HTTP driver), `src/db/seed.ts`.
- `docs/`: static documentation site deployed to Cloudflare Pages (`docs/index.html` is hand written).
- `tests/`: node:test suites. Route guards are asserted from source, so keep the `authorizeWrite(request)` call at the top of each write handler.

## Rules

- Add a failing test before fixing a bug, and run `npm test`.
- Every new write route calls `authorizeWrite` first. Do not add auth to `POST /api/discovery`.
- Do not state tool counts or feature claims that the code does not back. The registry holds whatever was seeded or submitted.
- Do not change `LICENSE` or version numbers.
- Do not use the em-dash or en-dash characters in text you write.
- See [CONTRIBUTING.md](CONTRIBUTING.md).

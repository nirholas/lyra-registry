# Getting started with lyra-registry

Lyra Registry is a Next.js and Postgres REST API that catalogs, scores and serves metadata for crypto and DeFi MCP tools, with search, trending, categories and a discovery queue.

## Requirements

- Node.js `^22.20.0` or `>=24.5.0`
- A Neon Postgres database (the app uses the Neon serverless HTTP driver)

## Install and run

```bash
git clone https://github.com/nirholas/lyra-registry.git
cd lyra-registry
npm install
cp .env.example .env     # set DATABASE_URL
npm run db:push          # create the tables
npm run db:seed          # import from LYRA_MCP_URL, or insert 7 sample tools
npm run dev              # http://localhost:3000
curl http://localhost:3000/api/health
```

Set `API_SECRET_KEY` in `.env` if you want to send write requests with `Authorization: Bearer <key>`. In production the write routes are refused until it is set.

## Commands

| Command | Runs |
|---|---|
| `npm run dev` | `next dev` |
| `npm run build` | `next build` |
| `npm run start` | `next start` |
| `npm run lint` | `eslint .` |
| `npm run type-check` | `tsc --noEmit` |
| `npm test` | `tsx --test tests/*.test.ts` |

## Next steps

- [Examples](./examples.md) shows API requests.
- The [README](https://github.com/nirholas/lyra-registry#readme) has the API reference, trust score table and FAQ.
- Found a problem? [Open an issue](https://github.com/nirholas/lyra-registry/issues).

# Lyra Registry

Lyra Registry is a Next.js and Postgres REST API that catalogs, scores and serves metadata for crypto and DeFi MCP tools, with search, filters, trending, categories, a trust-score grade per tool and a queue for submitting new tools for review.

It ships as source you run yourself. The public demo deployment is offline, and the hosted MCP endpoint described below is a separate GitHub-backed gateway, not this database. Documentation: https://lyra-registry.modelcontextprotocol.name/

## Features

- **Trust scoring**: every tool gets a score and an A, B or F grade from the weighted checklist in [Trust score](#trust-score). The algorithm is ported from SperaxOS.
- **Search and filter**: text search with category, chain, protocol, grade, API-key and tag filters, plus sorting and pagination.
- **Trending**: ranks tools by recorded views in a day, week or month window.
- **Discovery queue**: anyone can submit a tool source URL for review through `POST /api/discovery`.
- **Seeding from a running MCP server**: `npm run db:seed` imports `tools/list` from the server at `LYRA_MCP_URL` and falls back to 7 sample tools when none is reachable.

## Tech stack

- Next.js 16 (App Router) and React 19
- PostgreSQL through the Neon serverless HTTP driver (`@neondatabase/serverless`) with Drizzle ORM. A Neon database is the supported target.
- TypeScript and Zod 4 for validation
- Node.js `^22.20.0` or `>=24.5.0`

## Quick start

```bash
git clone https://github.com/nirholas/lyra-registry.git
cd lyra-registry
npm install
cp .env.example .env     # set DATABASE_URL to a Neon Postgres connection string
npm run db:push          # create the tables
npm run db:seed          # import tools from LYRA_MCP_URL, or seed 7 sample tools
npm run dev              # http://localhost:3000
```

Then query it:

```bash
curl "http://localhost:3000/api/health"
curl "http://localhost:3000/api/search?q=defi"
```

To seed from a running MCP server instead of the samples: `LYRA_MCP_URL=http://localhost:3001/mcp npm run db:seed`. The seed script also inserts 16 categories.

### Environment variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `DATABASE_URL` | yes | Postgres connection string |
| `LYRA_MCP_URL` | no | MCP server read by `npm run db:seed` (default `http://localhost:3001/mcp`) |
| `API_SECRET_KEY` | in production | Bearer token for write requests, see below |
| `NEXT_PUBLIC_REGISTRY_URL` | no | Origin shown in the landing page curl examples |

### Write access

`POST /api/tools`, `PATCH` and `DELETE /api/tools/:id`, and `POST /api/categories` require the header `Authorization: Bearer <API_SECRET_KEY>`. If `API_SECRET_KEY` is unset, these requests are refused with HTTP 503 when `NODE_ENV=production` and allowed in local development. Reads and `POST /api/discovery` need no key.

## API reference

### Tools

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tools` | List all tools with pagination |
| POST | `/api/tools` | Register a new tool (Bearer key) |
| GET | `/api/tools/:id` | Get tool by ID |
| PATCH | `/api/tools/:id` | Update a tool (Bearer key) |
| DELETE | `/api/tools/:id` | Delete a tool (Bearer key) |

### Search & Discovery

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/search?q=` | Full-text search |
| GET | `/api/trending` | Get trending tools |
| GET | `/api/categories` | List all categories |
| POST | `/api/categories` | Create a category (Bearer key) |
| GET | `/api/discovery` | List queue items (`status`, default `pending`, newest 50) |
| POST | `/api/discovery` | Submit a tool for review (open, no key) |
| GET | `/api/health` | Health check & stats |

### Query Parameters

#### `/api/tools` and `/api/search`

| Param | Type | Description |
|-------|------|-------------|
| `q` | string | Search query |
| `category` | string | Filter by category slug |
| `chain` | string | Filter by blockchain (bsc, ethereum, etc.) |
| `protocol` | string | Filter by protocol (pancakeswap, aave, etc.) |
| `grade` | a\|b\|f | Filter by trust grade |
| `requiresApiKey` | true\|false | Filter by API key requirement |
| `tags` | string | Comma-separated tags |
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 20, max: 100) |
| `sortBy` | string | Sort field: name, createdAt, updatedAt, totalScore, downloadCount |
| `sortOrder` | asc\|desc | Sort direction (default: desc) |

#### `/api/trending`

| Param | Type | Description |
|-------|------|-------------|
| `period` | day\|week\|month | Time period (default: week) |
| `limit` | number | Number of results (default: 10, max: 50) |
| `category` | string | Filter by category |

`/api/trending` ranks tools by recorded views (each `GET /api/tools/:id` logs one) inside the period. With no logged views it falls back to the highest trust scores.

### Example Requests

```bash
# Search for DeFi tools
curl "http://localhost:3000/api/search?q=defi&category=defi"

# Get top 10 trending tools this week
curl "http://localhost:3000/api/trending?period=week&limit=10"

# Get all security tools
curl "http://localhost:3000/api/tools?category=security&sortBy=totalScore"

# Register a new tool (needs the server API key, see "Write access" below)
curl -X POST "http://localhost:3000/api/tools" \
  -H "Authorization: Bearer $API_SECRET_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "my_custom_tool",
    "description": "A custom DeFi tool",
    "category": "defi",
    "inputSchema": {
      "type": "object",
      "properties": {
        "address": { "type": "string" }
      },
      "required": ["address"]
    },
    "chains": ["ethereum", "bsc"],
    "tags": ["defi", "portfolio"]
  }'
```

## Trust score

The score is the sum of the weights below for the checks a tool passes. The grade is A at 80% or more with every required check met, B at 60 to 79% with every required check met, and F otherwise.

| Check | Weight | Required |
|-------|--------|----------|
| Validated | 20 | yes |
| Has tools | 15 | yes |
| Deployment | 15 | yes |
| README | 10 | yes |
| Deploys with more than a manual step | 12 | no |
| License | 8 | no |
| Prompts | 8 | no |
| Resources | 8 | no |
| Claimed | 4 | no |

The implementation is in `src/lib/calculateScore.ts`.

## Project structure

```
src/app/api/tools/            GET list, POST create; [id]/ for GET, PATCH, DELETE
src/app/api/search/           GET search
src/app/api/trending/         GET trending
src/app/api/categories/       GET list, POST create
src/app/api/discovery/        GET queue, POST submission
src/app/api/health/           GET database check and stats
src/app/page.tsx              landing page
src/db/                       Drizzle connection, schema and seed script
src/lib/                      auth.ts, calculateScore.ts, validation.ts
tests/                        node:test suites, run with npm test
docs/                         documentation site (static, deployed to Cloudflare Pages)
next.config.mjs, drizzle.config.ts
```

## Development

| Command | What it does |
|---------|--------------|
| `npm run dev` | Dev server on port 3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run type-check` | `tsc --noEmit` |
| `npm test` | Runs `tests/*.test.ts` with `tsx --test` |
| `npm run db:generate` / `db:migrate` / `db:push` / `db:studio` | Drizzle Kit |

The docs site in `docs/` is deployed with `npx wrangler@4 pages deploy docs --project-name=lyra-registry --branch=main` (details in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).

## Hosted MCP endpoint

A separate hosted gateway exposes three MCP tools over Streamable HTTP. They search GitHub for MCP servers; they do not read this registry's database.

```
https://modelcontextprotocol.name/mcp/lyra-registry
```

```json
{
  "mcpServers": {
    "lyra-registry": {
      "type": "http",
      "url": "https://modelcontextprotocol.name/mcp/lyra-registry"
    }
  }
}
```

| Tool | Description |
|------|-------------|
| `search_mcp_ecosystem` | Search MCP servers (`query`, `limit`) |
| `get_popular_mcp_servers` | Popular MCP servers (`category`, `limit`) |
| `get_sperax_mcp_servers` | All Sperax MCP servers |

```bash
curl -X POST https://modelcontextprotocol.name/mcp/lyra-registry \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_mcp_ecosystem","arguments":{"query":"crypto defi"}}}'
```

## FAQ

### What is Lyra Registry?

A REST API backed by Postgres that stores metadata for crypto and DeFi MCP tools (name, description, category, chains, protocols, input schema, quality flags) and returns it through search, filter, trending and category endpoints.

### How is a tool's grade calculated?

From nine weighted checks (validated, has tools, deployment, README, deploys with more than a manual step, license, prompts, resources, claimed). Grade A needs 80% or more with the four required checks met, B needs 60 to 79% with them met, anything else is F. See [Trust score](#trust-score).

### Which database does it need?

PostgreSQL reached through the Neon serverless HTTP driver, so use a Neon database. `DATABASE_URL` is the only required setting.

### How do I add or change tools?

Send `POST /api/tools`, `PATCH /api/tools/:id` or `DELETE /api/tools/:id` with `Authorization: Bearer <API_SECRET_KEY>`. Without a configured key these routes return 503 in production. To propose a tool without a key, `POST /api/discovery` with a name and `sourceUrl`; it lands in a queue with status `pending`.

### How do I fill an empty registry?

Run `npm run db:seed`. It imports tools from the MCP server at `LYRA_MCP_URL`, guessing category, chains, protocols and API-key need from each tool's name and description. If that server is unreachable it seeds 7 sample tools instead.

### Is there a hosted instance?

The public demo deployment is offline. Run it locally with the Quick start above. The hosted MCP endpoint is a different service that searches GitHub for MCP servers.

### What does the API return on errors?

JSON with `success: false`, an `error` and a `message`. Validation failures return 400, a duplicate tool name or discovery URL returns 409, missing or wrong write credentials return 401, and `/api/health` returns 503 when the database check fails.

### What is the license?

The [LICENSE](LICENSE) file is a proprietary, all rights reserved license. The code is public to read but is not open source.

## Related projects

- [Lyra](https://github.com/nirholas/Lyra), the MCP server the seed script can import from
- [lyra-intel](https://github.com/nirholas/lyra-intel), a code analysis CLI from the same author
- [SperaxOS](https://github.com/nirholas/SperaxOS), the source of the scoring algorithm

## License

All rights reserved. See [LICENSE](LICENSE).

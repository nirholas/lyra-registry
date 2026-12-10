# lyra-registry examples

Lyra Registry is a Next.js and Postgres REST API that catalogs, scores and serves metadata for crypto and DeFi MCP tools, with search, trending, categories and a discovery queue.

## Clone and install

```bash
git clone https://github.com/nirholas/lyra-registry.git
cd lyra-registry
npm install
```

## Configure the database

```bash
cp .env.example .env
# Edit .env with your DATABASE_URL
```

## Create the tables

```bash
npm run db:push
```

## Seed from a running MCP server

```bash
LYRA_MCP_URL=http://localhost:3001/mcp npm run db:seed
```

## Seed with sample data

```bash
npm run db:seed
```

## Start the dev server

```bash
npm run dev
```

## Query and register tools

```bash
# Search for DeFi tools
curl "http://localhost:3000/api/search?q=defi&category=defi"

# Get top 10 trending tools this week
curl "http://localhost:3000/api/trending?period=week&limit=10"

# Get all security tools
curl "http://localhost:3000/api/tools?category=security&sortBy=totalScore"

# Register a new tool (needs API_SECRET_KEY, see getting-started)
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

Submit a tool for review without a key:

```bash
curl -X POST http://localhost:3000/api/discovery \
  -H "Content-Type: application/json" \
  -d '{"name":"my_tool","sourceUrl":"https://github.com/example/my-tool"}'
```

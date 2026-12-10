# Documentation Site Deployment

The documentation at [https://lyra-registry.modelcontextprotocol.name](https://lyra-registry.modelcontextprotocol.name) is the static `docs/` folder hosted on Cloudflare Pages.

| Item | Value |
|------|-------|
| Host | Cloudflare Pages, project `lyra-registry` |
| Production URL | `https://lyra-registry.modelcontextprotocol.name` |
| Headers | `docs/_headers` (security headers; `.md` files served as readable text) |
| DNS | Proxied CNAME in the `modelcontextprotocol.name` zone to `lyra-registry.pages.dev` |

## Deploy

Export `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, then from the repository root:

```bash
npx wrangler@4 pages deploy docs --project-name=lyra-registry --branch=main
```

Deploys are manual. The `docs/` folder also contains `sitemap.xml`, `robots.txt`, `llms.txt` and `og-image.png`, which are served from the site root. GitHub Actions is not used for this site.

## Verify

```bash
curl -sI https://lyra-registry.modelcontextprotocol.name | head -1   # HTTP/2 200
```

## Rollback

In the Cloudflare dashboard open Workers & Pages, then lyra-registry, then Deployments, pick an earlier production deployment and choose Rollback.

---
title: Agent-readable public site — architecture
status: ratified
updated: 2026-12-12
relationships:
  implements:
    type: references
    targets: [docs/agent-surface/SPEC.md]
    inbound: []
---

# Agent-readable public site — architecture

## Components

| Component | Path | Responsibility |
|---|---|---|
| Content model | `lib/site-graph/content.ts` | The only place public page titles, summaries, paths, relationships and the fixed pricing lists are written. Versioned (`GRAPH_VERSION`). |
| Live data | `lib/site-graph/live.ts` | Reads packages and the current promotion through the existing `lib/api/pricing` and `lib/api/promotions` fetchers and reduces them to the public shape (no ids, no storage URLs). Decides "is this promotion publishable" in one function. |
| Graph builder | `lib/site-graph/graph.ts` | Pure function: content model + live data -> nodes and typed edges. |
| Renderers | `lib/site-graph/markdown.ts`, `lib/site-graph/jsonld.ts`, `lib/site-graph/metadata.ts` | Pure functions from the graph to Markdown documents, `llms.txt`, JSON-LD objects and Next `Metadata`. |
| Routes | `app/llms.txt/route.ts`, `app/agent/[...doc]/route.ts`, `app/agent/preview.png/route.tsx`, `app/promo/[slug]/image/route.ts`, `app/robots.ts`, `app/sitemap.ts` | Thin handlers: load live data, call a renderer, set headers. |
| Pages | `app/layout.tsx`, `app/page.tsx`, `app/about/page.tsx`, `app/pricing/page.tsx`, `app/promo/[slug]/page.tsx`, `app/seasonal-promo/page.tsx` | Take their metadata and JSON-LD from the renderers instead of local literals. |

Deliberately not built: a database or stored graph, a CMS, a build-time
generator, a list of every live promotion, URL submission to search engines, a
general SEO framework.

## Data

- Static facts (page titles, summaries, relationships, what is included, who it
  is for, policies) have one owner: `lib/site-graph/content.ts`. The pricing page
  imports its three lists from there.
- Brand strings have one owner: `lib/brand.ts`. The site origin is
  `https://` + `BRAND.domain`.
- Prices and promotions are owned by the backend. They are fetched per request
  with `cache: 'no-store'` (the existing fetchers) and never written to disk or
  cached by this app. Every agent-facing response is sent `Cache-Control:
  no-store`, so a paused or ended promotion is gone on the next request.
- A promotion is publishable only when the backend reports `status: 'live'`.
  The backend computes that from status, window and sold-out state
  (`promotion_actions._public_view`); the frontend does not recompute it.
- A promotion document also prints its deadline and a line telling the reader to
  confirm on the page before quoting it, because a crawler may keep its own copy.

## Interfaces

- `GET /llms.txt` -> `text/plain; charset=utf-8`.
- `GET /agent/home.md | about.md | pricing.md | promo/<slug>.md` ->
  `text/markdown; charset=utf-8`, `Link: <canonical>; rel="canonical"`. 404 for
  anything else, including a promotion that is not live.
- `GET /agent/graph.json` -> `{ version, generated_at, nodes[], edges[] }`.
  Node ids are stable strings (`business`, `page:pricing`, `service:private-coaching`,
  `promotion:<slug>`); edge types are `offers`, `explains`, `publishes`,
  `describes`, `previewed_by`, `next_action`.
- `GET /agent/preview.png` -> 1200x630 PNG generated with `next/og` from
  `BRAND` and the wordmark.
- `GET /promo/<slug>/image` -> the live promotion's graphic, proxied from the
  storage host named by `NEXT_PUBLIC_SUPABASE_URL`; 404 when not live or when
  the stored URL is on any other host.
- Backend endpoints consumed (unchanged): `GET /api/pricing/packages`,
  `GET /api/promotions/public/seasonal/current`, `GET /api/promotions/public/{slug}`.

## Risks

- A search assistant may never crawl, cite or show any of this. The site only
  publishes facts and a preference; discovery is observed and reported, not
  promised.
- Backend unreachable: the existing fetchers return empty or null, so documents
  render without prices or promotion rather than failing or inventing them.
- The promotion image route is a server-side fetch of a stored URL. It is
  limited to one configured host and to image content types.
- The public promotion endpoint returns a storage URL that contains the brand
  tenant id. The agent-facing documents never print it; they print the
  same-origin image route.
- `BRAND.domain` falls back to a placeholder when the env var is missing, which
  would publish wrong canonical URLs. Production sets it; a test pins that every
  published URL starts with the configured origin.

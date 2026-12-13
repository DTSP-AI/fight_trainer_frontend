---
title: Agent-readable public site — independent review
status: closed
updated: 2026-12-13
relationships:
  reviews:
    type: references
    targets: [docs/agent-surface/SPEC.md]
    inbound: []
---

# Agent-readable public site — independent review

Reviewer: a separate security-review agent that did not write the code, given
the diff `origin/active-dev..HEAD` (at 9ecd56d) and the spec. It ran
`pnpm test`, `pnpm typecheck` and `pnpm lint`; it did not run the build or the
routes. No RED finding. Clean on its own reading: JSON-LD injection, privacy of
every agent document, and promotion freshness (A4).

## Findings

- ORANGE components/marketing/promotion-offer.tsx:91 the promotion page printed the raw storage URL, which carries a tenant id — fixed: the page uses the site's image route while the promotion is live and the brand placeholder otherwise
- ORANGE lib/site-graph/markdown.ts:40 coach-written single-line text (promotion title, service name, package name) went into Markdown unescaped and could add a heading, link or table cell — fixed: `inline()` flattens and escapes it, with a hostile-input test
- ORANGE app/agent/[...doc]/route.ts:36 unknown document names cost two backend calls before the 404, and promotion documents loaded packages they never print — fixed: names are checked before any call and the promotion path loads only the promotion
- ORANGE app/promo/[slug]/image/route.ts:36 any `image/*` type was relayed, including SVG — fixed: png, jpeg and webp only, plus a sandbox content security policy
- ORANGE lib/site-graph/image.ts:23 the storage pin accepted any public bucket and encoded path segments — fixed: the offer-images bucket only, encoded separators and doubled slashes refused, cases added to the test
- ORANGE lib/site-graph/live.ts:108 `has_image` could disagree with what the image route serves, publishing an image URL that 404s — fixed: both use `storedImageUrl`
- ORANGE lib/site-graph/markdown.ts:79 a backend outage was published as "no packages" and removed a live promotion from every document — fixed: the fetchers report failure separately and the agent routes answer 503 with Retry-After
- ORANGE lib/site-graph/graph.test.ts:112 the brand-literal test skipped three new files — fixed: all listed, and a missing file now fails the test
- ORANGE .github/workflows/ci.yml:23 CI did not run the build that A12 requires — fixed: build step added
- YELLOW app/agent/preview.png/route.tsx:14 the logo is fetched from the request's own origin; a spoofed Host cannot redirect it on Vercel or self-hosted
- YELLOW lib/site-graph/live.ts:106 an unformattable deadline or zone threw and would have failed every agent document — fixed: the deadline is omitted
- YELLOW app/promo/[slug]/image/route.ts:31 the upstream fetch had no timeout — fixed: ten seconds
- YELLOW lib/site-graph/discovery.ts:19 the sitemap omits /privacy and /terms
- YELLOW middleware.ts:37 existing: a gated path containing "." skips the edge role check and relies on the backend's token check

## Coverage

Unit tests cover the renderers and guards (A3, A4, A5, A6 pin and types, A7
builders, A8, A9, A11). Route status codes, content types, the live gating of
the image route, every published URL (A10), rendered-page metadata and the
checkout form (A12) are covered by `scripts/agent-surface-smoke.py`, run against
the built app and again against production after release.

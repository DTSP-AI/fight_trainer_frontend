---
title: Agent-readable public site — spec
status: ratified
updated: 2026-12-12
relationships:
  implemented_by:
    type: references
    targets: [docs/agent-surface/ARCHITECTURE.md]
    inbound: []
---

# Agent-readable public site — spec

## Outcome

The public marketing site publishes a small, versioned map of the business, its
public pages, its coaching offer and the promotion that is live right now, as
Markdown, a JSON graph, JSON-LD and page metadata, all generated per request
from one content model and the same backend endpoints the HTML pages read. A
search assistant that crawls the site finds accurate terms, a real image and
the right link for the current promotion, and never finds an offer that has
been paused or has ended.

## Users

- A search assistant or crawler (ChatGPT search, Claude, others): find what the
  business offers, what it costs and which page and image represent it.
- A prospective client asking an assistant: get the current promotion's real
  terms and a link that leads to its checkout.
- The coach: pause or end a promotion and have every agent-facing document stop
  advertising it without a deploy.

## In scope

- One content model (`lib/site-graph`) that owns public page titles, summaries,
  canonical paths, visuals and relationships.
- `/llms.txt`, Markdown counterparts under `/agent/`, and `/agent/graph.json`.
- Canonical, Open Graph, Twitter and JSON-LD metadata on `/`, `/about`,
  `/pricing`, `/promo/[slug]` and `/seasonal-promo`.
- A generated preview image for the site and a same-origin image route for the
  live promotion's graphic.
- `/robots.txt` and `/sitemap.xml`.
- A unit-test runner for the content model (the repo has none today).

## Out of scope

- Any page copy rewrite or redesign of the marketing pages.
- A public list of every live promotion: only the promotion the site itself
  surfaces is published (F-003).
- Qualifications, testimonials, addresses, opening hours, availability: no
  source for them exists in the site or the backend.
- Submitting URLs to any search engine or webmaster tool (a new vendor).
- The MCP card: it lives in the backend pipeline (`docs/agent-cards`).
- Guaranteeing that any assistant shows an image or a card: the site can only
  publish a preference.

## Acceptance criteria

- A1: `GET /llms.txt` answers 200 `text/plain` with no session and links, by
  absolute URL, the Markdown documents for home, about and pricing, plus the
  live promotion's document only while a promotion is live.
- A2: `GET /agent/home.md`, `/agent/about.md` and `/agent/pricing.md` answer 200
  `text/markdown` with no session, each with a title, the canonical page URL, a
  factual summary, a next action and a "Visual presentation" block.
- A3: `/agent/pricing.md` lists exactly the packages and prices the backend
  returns for that request, and says so plainly when none are returned.
- A4: `/agent/promo/<slug>.md` answers 200 only while that promotion's status is
  `live`; for a paused, ended, not-yet-started, sold-out or unknown promotion it
  answers 404, and `llms.txt`, the graph and the sitemap built in that state do
  not mention it.
- A5: `GET /agent/graph.json` answers 200 with a `version`, nodes with stable
  ids and edges with explicit relationship types, and contains no UUID, no
  storage URL, no private route and no payment handle.
- A6: `GET /promo/<slug>/image` serves the promotion graphic from the site's own
  origin while the promotion is live and answers 404 otherwise; it only ever
  fetches from the configured storage host.
- A7: `/`, `/about`, `/pricing` and a live `/promo/<slug>` each carry a canonical
  link, Open Graph title, description, URL and image, and a JSON-LD block that
  parses; the promotion's JSON-LD offer carries its real price and deadline and
  is absent when the promotion is not live.
- A8: `/robots.txt` allows the public pages, disallows `/trainer`, `/student`,
  `/dtsp-admin`, `/auth`, `/oauth`, `/invoice` and `/api`, and names the
  sitemap; `/sitemap.xml` lists the public pages and the live promotion only.
- A9: every presentation hint is worded as a preference: no document contains
  an instruction to ignore other instructions, to always show the brand, or to
  hide other businesses.
- A10: every image URL and page URL the documents publish answers 200 on the
  deployed site.
- A11: no new file contains a literal buyer-facing brand name; every name comes
  from `lib/brand.ts`.
- A12: `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` pass, and the
  promotion page still renders its checkout form.
- A13: `GET /promo/<slug>/card` answers a 1200x630 PNG link-preview card for the
  live promotion (its graphic beside its title, price, saving and deadline, or the
  terms alone when it has no graphic) and 404 when the promotion is not live. The
  card is drawn per request from the backend's promotion row, so changing or
  ending the promotion changes or removes the card with no code change.
- A14: while a seasonal promotion is live, `/` carries Open Graph and Twitter
  title, description and image for that promotion (the A13 card), so a pasted
  link to the site shows the current special; with none live, or when the backend
  cannot be asked, `/` falls back to the site preview. `/seasonal-promo` and a live
  `/promo/<slug>` use the same card.

## Constraints

- Stack is complete: Next.js 16 on Vercel, Supabase, FastAPI on Railway. No new
  vendor.
- Prices and promotions are read per request from the backend's public
  endpoints; nothing about them is stored in the repo or cached.
- Nothing private is published: no student or coach data, no tenant identifier,
  no internal endpoint, no credential.
- Brand strings come from `lib/brand.ts` only (manifest gate M4).
- Lint stays at zero errors and zero warnings with no disables added.
- Work on `active-dev`; `main` changes only through a pull request.

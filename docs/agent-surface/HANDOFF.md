---
title: Agent-readable public site — handoff
status: released
updated: 2026-12-13
relationships:
  hands_off:
    type: references
    targets: [docs/agent-surface/SPEC.md, docs/agent-surface/ARCHITECTURE.md, docs/agent-surface/REVIEW.md]
    inbound: []
---

# Agent-readable public site — handoff

## What was built

Against `SPEC.md` A1–A12. One content model, `lib/site-graph`, renders every
public machine-readable surface per request:

| Route | What it is |
|---|---|
| `/llms.txt` | Index of the documents below, with the current promotion when one is live |
| `/agent/home.md`, `/agent/about.md`, `/agent/pricing.md` | Markdown counterparts of the public pages |
| `/agent/promo/<slug>.md` | Markdown for a promotion, only while it is live (404 otherwise) |
| `/agent/graph.json` | The navigation graph: nodes and typed edges |
| `/agent/preview.png` | 1200x630 brand preview image |
| `/promo/<slug>/image` | The promotion graphic, relayed only while the promotion is live |
| `/robots.txt`, `/sitemap.xml` | Generated; private areas disallowed, promotion listed only while live |

Pages `/`, `/about`, `/pricing`, `/promo/<slug>` and `/seasonal-promo` carry
canonical, Open Graph and JSON-LD from the same model.

Graph entities: `business`, `service:private-coaching`, `page:home`,
`page:about`, `page:pricing`, `promotion:<slug>` (live only). Edges: `offers`,
`publishes`, `explains`, `describes`, `applies_to`.

## How to run and check

    pnpm typecheck && pnpm lint && pnpm test && pnpm build
    python scripts/agent-surface-smoke.py <base-url> [--follow-published]

Last results, 2026-12-13, commit `fb89ca9` (merged to `main` as `ecd146c`, PR #34):

- `pnpm test`: 76 passed. `pnpm typecheck`: clean. `pnpm lint`: 0 errors, 0 warnings. `pnpm build`: compiled.
- CI on PR #34: `verify` pass.
- `python scripts/agent-surface-smoke.py https://fightcoachhq.com --follow-published`: RESULT: PASS (0 failed).
- Production, fetched with the user agents `OAI-SearchBot`, `ChatGPT-User`, `GPTBot` and `Claude-SearchBot`: `/promo/winter-special-2026` returned 200 to each.
- Known-good tag: `known-good-2026-12-13-fb89ca9` (local).

## Freshness rule

Prices and promotions are read from the backend on every request and sent with
`Cache-Control: no-store`. A promotion is published only while the backend
reports `status: live`. When the backend cannot be reached the documents answer
503 with `Retry-After` instead of printing a guess.

## Decisions

`python ~/.claude/skills/forge/scripts/forge.py decisions` prints the log
(F-001 to F-005). None is irreversible. F-004 is the acceptance target Pete set
mid-task: a ChatGPT search with no account that returns the promotion.

## What is left

- The search test itself. Publishing does not put a page in any assistant's
  search index; that depends on their crawlers visiting. No submission to a
  search engine was built (it would be a new vendor account). Record separately:
  was the markdown found, was the right page cited, was the image shown.
- The promotion graphic is about 2 MB as a PNG. It is served correctly; a
  smaller rendition would load faster in link previews.
- `/privacy` and `/terms` are not in the sitemap.

## Smallest next step

Run the search test in a browser with no ChatGPT account and write the three
observations above into this file.

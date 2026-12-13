---
project: fight-trainer-frontend
tier: mvp
summary: >
  Next.js frontend for Fight Trainer: public marketing site, coach and student
  apps, and the agent-readable public surface (llms.txt, Markdown, graph, JSON-LD).
updated: 2026-12-12
repo: https://github.com/DTSP-AI/fight_trainer_frontend
branches:
  work: active-dev
  release: main
  rule: main changes only through a pull request
stack:
  frontend: Next.js 16 (App Router), React 19, Tailwind 4
  backend: FastAPI on Railway (separate repository)
  data: Supabase (auth and storage, through the backend and the browser client)
  hosting: Vercel
  forbidden: []
clis: [git, gh, pnpm, vercel]
verify:
  test: pnpm run test
  typecheck: pnpm run typecheck
  lint: pnpm run lint
  single_test: pnpm exec vitest run
  test_first: block
graph:
  state: implemented
  file_level: docs/GRAPH.yaml
  nodes:
    app: app
    components: components
    lib: lib
    site_graph: lib/site-graph
  edges:
    - { from: app, to: components, type: imports }
    - { from: app, to: lib, type: imports }
    - { from: app, to: site_graph, type: imports }
    - { from: components, to: lib, type: imports }
    - { from: site_graph, to: lib, type: imports }

# Bidirectional Relationship Graph (Agent Navigation Layer)
relationships:
  file_graph:
    type: points_to
    targets: ["docs/GRAPH.yaml"]
    inbound: []
  contracts:
    type: points_to
    targets: ["docs/agent-surface/SPEC.md", "docs/agent-surface/ARCHITECTURE.md", "README.md"]
    inbound: []
  shared_harness:
    type: defers_to
    targets: ["~/.claude/CLAUDE.md", "~/.claude/rules/context-graph.md", "~/.claude/rules/stack-isolation.md"]
    inbound: []
---

# Fight Trainer frontend — working law

Project rules for this repo. The global rules in `~/.claude/CLAUDE.md` still
apply; these narrow them. Read `README.md` for what the app actually is.

## Stack law

Next.js 16 (App Router) + React 19 + Tailwind, on **Vercel**. Auth and data come
from **Supabase** and from the FastAPI backend on **Railway**.

That list is complete. A need that fits nothing on it is a question for Pete, not
a new vendor. Render appears in Pete's other projects and has leaked into this
one before — it is not part of this stack.

## Gates

**This repo uses pnpm.** `pnpm-lock.yaml` is the lockfile and there is no
`package-lock.json`; running `npm install` here fails with an opaque internal
error. Use `pnpm`.

`pnpm typecheck` (tsc --noEmit), `pnpm lint` (eslint .), `pnpm test` (vitest)
and `pnpm build` are THE gates. All four must pass before a commit.

`pnpm lint` is at ZERO errors / ZERO warnings as of 2026-09-08 and is a
blocking gate (Pete: stay on top of lint on the front). `eslint.config.mjs`
is an ESLint 9 flat config using eslint-config-next's native flat exports — do
NOT bridge it through FlatCompat, that throws on a circular plugin reference.
Two rules: never land a violation, and never silence one with
`// eslint-disable` or a rule downgrade — fix the code (hook deps, derive state
during render instead of set-state-in-effect, `useWatch` over `watch()`).

Playwright specs exist in `e2e/` but `@playwright/test` is not installed;
`playwright.config.ts` and `e2e/**` are excluded from tsconfig and ESLint until
the harness lands (steps are in the file header). Unit tests run on
Vitest (`pnpm test`, files named `*.test.ts` beside the code, added 2026-12-12
with the agent-readable site). They cover pure modules under `lib/`; there is
still no component or browser harness, so do not add one mid-task.

## Manifest gates this repo carries

- **M2 — voice seam.** `components/trainer/voice-mode-badge.tsx` exists and is
  deliberately NOT mounted; mounting it is WP-01, deferred by Pete until after
  release. Do not delete the component to "clean up dead code" — the seam is the
  point. Do not mount it either without WP-01.
- **M4 — brand.** Every buyer-facing name comes from `lib/brand.ts`. No literal
  product name in a component, a page, or `public/`. `app/manifest.ts` is
  generated for this reason; there is no static `manifest.webmanifest`.
  `public/sw.js` cannot read config, so its fallback strings must stay
  brand-free rather than hardcode a name.

## Sources of truth

- Types in `lib/types.ts` mirror the backend's Pydantic models and row shapes.
  When they drift, fix `lib/types.ts` — never paper over it at the call site.
- Payment identity (Venmo handle, Zelle number) comes from the backend's
  `GET /api/pricing/payment-methods`, which serves the tenant settings row the
  coach edits. Never reintroduce it as a constant or a `NEXT_PUBLIC_*` var; that
  is what made the settings page a lie once already.
- The feed is a discriminated union: `type: 'clip'` renders `ClipCard`,
  `type: 'notice'` renders `NoticeCard`. A notice has no fight and no technique,
  so it must never reach `ClipCard`.

## Scope discipline

Declare files before editing them, touch only what the task names, and report
anything else you notice instead of fixing it. Work on `active-dev`; never push
to `main`. Commit author must be `combatperformfit@gmail.com` — verify with
`git config user.email` before every commit.

## Agent-readable public surface

`lib/site-graph` is the one owner of what the site tells crawlers and
assistants: `/llms.txt`, `/agent/*.md`, `/agent/graph.json`, JSON-LD and page
metadata are all rendered from it. Prices and promotions in those documents are
read from the backend per request and never stored or cached; a promotion is
published only while the backend reports it `live`. Never print a tenant id, a
storage URL, a payment handle or a private route in any of them. Contract:
`docs/agent-surface/SPEC.md`.

## Navigation

The frontmatter of this file is the map and is not loaded into a session: read
it before the first edit. File-level facts are in `docs/GRAPH.yaml` (generated;
run `python ~/.claude/skills/contract-graph/scripts/contract_graph.py update`
after adding, moving or removing files and commit it with that change).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## FitMyFeat frontend

Read `docs/ARCHITECTURE.md` (what the app does and how it is built), `docs/feature-structure.md` (folders, layers, import rules, where a new file goes) and `.kiro/steering/frontend-rules.md` (the engineering rules) before changing code.

### Structure
- `app/` holds routes only. A page composes one feature component.
- `features/<name>/` holds one business domain; the marketplace is split into `features/marketplace/<sub>/`. Inside a feature: `api/` (`<name>.fetchers.ts`, `<name>.keys.ts`, `<name>.queries.ts`, `<name>.hooks.ts`), `components/`, and as needed `lib/`, `schemas/`, `types/`, `constants.ts`, and an `index.ts` with named exports.
- Shared layers: `components/` (`ui/`, `layout/`, `charts/`), `lib/` (`api/` clients and `query-key-roots.ts`, `session/`, formatting), `hooks/`, `constants/`, `types/`, `providers/`.

### Data access
- Fetcher (one HTTP call on `apiClient` or `publicApiClient`) → keys (on a root from `lib/api/query-key-roots.ts`) → query options → hook → component.
- Components call hooks and handle toasts, dialogs and inline errors. They never import the API client or call `useQuery` with an inline function.
- Query key values never change. Retries and 401/403/429 handling stay in `providers/query-provider.tsx` and `lib/api/client.ts`.

### Import rules (`pnpm lint` fails on a violation)
- Imports point one way: `app/` → `features/` → shared layers. Shared layers never import a feature or `app/`.
- Use another feature only through its `index.ts`. Only `app/` imports `features/shell`.
- Fetchers and keys import no React, TanStack Query or Next.js. Hooks don't navigate or show UI.

### Where a new file goes
Endpoint call: the owning feature's `api/<name>.fetchers.ts`. Read: query options plus a hook. Write: a mutation hook. Screen: the feature's `components/`. Form schema: `schemas/`. API type: the feature's `types/`, or `types/` if several layers share it. New domain: a new `features/<name>/` with an `index.ts`. The full table is in `docs/feature-structure.md`.

### Before you finish
Run `pnpm typecheck`, `pnpm test`, `pnpm lint` and `pnpm build`.

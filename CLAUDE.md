# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Ordexa is a team workspace app (workspaces → projects → tasks, plus block-based docs, time tracking, calendar and reports). Next.js 15 App Router, React 19, TypeScript, Tailwind 4.

The Laravel API lives in a separate repo, `Ordexa-backend`. So far only accounts and invitations use it. Workspaces, projects, tasks and everything else still live in the browser (see State below) and are moving to the API step by step.

## Commands

The package manager is bun.

```bash
bun install
bun run dev
bun run build                                   # type-checks, but skips ESLint
bun run lint
bunx tsc --noEmit --incremental false           # type-check only (no stray tsbuildinfo)
bun run clean                                   # delete .next/
bun run test                                    # vitest, single run
bun run test:watch
bunx vitest run __tests__/utils.test.ts         # one file
bunx vitest run -t "switches workspaces"        # by test name
```

- Use `bun run test`, not `bun test`, which starts bun's own runner instead of Vitest.
- `bun.lock` is lockfile version 2, which needs a recent bun: 1.4.5 works, 1.3.14 ignores it and re-resolves dependencies. Don't commit a lockfile rewritten as version 1.
- Vitest only picks up `__tests__/**/*.test.{ts,tsx}`.

## Architecture

### Sign-in and the API

- `lib/api.ts` is the only place that calls the API: `api(method, path, body)`. It handles cookies and the CSRF token, and throws an `ApiError` with `status` and `fieldErrors`. The address comes from `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).
- Run the API with `php artisan serve` and open this app at `http://localhost:3000`. The API refuses other origins, including `127.0.0.1`.
- `useAuth()` (`context/AuthContext.tsx`) holds the signed-in person. `components/AuthGate.tsx` decides between the sign-in page, a public page and `AppShell`. A new page that opens without signing in must be added to `lib/auth-routes.ts`.
- The sign-in pages are in `components/auth/`, built from `AuthCard`, `AuthForm` and `AuthField`.

### State: one context holds the workspace data

`context/OrdexaContext.tsx` holds everything that has not moved to the API. `useOrdexa()` exposes all data, every mutation, and global UI state (modals, task drawer, command palette, toast).

- **Persisted data** is the single `PersistedState` object, saved to localStorage under `ordexa-app-state-v1` on every change. Theme and density have their own keys. Other UI state is plain `useState` and is not saved.
- **Initial data** comes from `lib/seed-data.ts` and renders first. Saved state is then shallow-merged over it in an effect. Adding a top-level key to `PersistedState` is therefore safe for existing users, but changing the shape of a nested item (a task, a doc) is not migrated.
- **To add a mutation**, update three places: the `OrdexaContextValue` interface, the callback, and the `value` object at the bottom of the provider.
- While the timer runs, state changes every second, so every `useOrdexa()` consumer re-renders and localStorage is rewritten each second.

Behaviours to know before changing data code:

- Only `tasks`, `projects` and `docs` are exposed unfiltered. `workspaceTasks`, `workspaceProjects`, `workspaceDocs`, `timeEntries`, `calendarEvents`, `notifications` and `activities` contain only the active workspace's items, so they can be empty and `activeDoc` can be null. Every new item needs a `workspaceId`.
- Tasks store copies of project fields (`projectName`, `projectShortName`, `projectTone`). `updateTaskMeta` refreshes them when `projectId` changes.
- `completed` and `status === 'done'` must agree. Change them through the context mutations, which keep them in sync.
- Most task mutations accept an id or a key (`ORD-251`), but `toggleSubtask`, `addTaskSubtask` and `addTaskComment` accept only the id.
- The author and assignee of new items is still hardcoded as `'maya'`, not the signed-in person. Dates are mostly display strings (`dueLabel`, `timeAgo`), and the calendars start from a hardcoded December 2026.

### Routing and layout

- Files in `app/` are mostly thin wrappers around a `components/*View.tsx`. Calendar, time and reports are implemented directly in their `page.tsx`.
- `components/AppShell.tsx` wraps every route except the public ones and contains the sidebar, headers, command palette, task drawer, create-task and create-project dialogs, and settings. Pages open these through context (`openTaskDrawer(key)`, `openCreateTaskModal(kind)`) instead of rendering their own. `/workspaces` is the exception: it renders without the shell, so none of those overlays exist there.
- A task can be shown in two places: the drawer in `AppShell` and the full page at `/tasks/[key]` (`TaskPageView`). Changes to task fields often need both.
- For programmatic navigation use `useTransitionRouter()` from `lib/useTransitionRouter.ts`, not Next's `useRouter`, so the route progress bar starts. Normal links are detected automatically.
- A new route needs entries in `ROUTE_TITLES` (`AppShell.tsx`) and `resolveRouteLabel` (`RouteTransitionManager.tsx`), plus the navigation links in `AppShell`.

### Block editor

`components/NotionBlockEditor.tsx` is a custom, controlled editor (`blocks` / `onChange`). UI text mentions "BlockNote", but that library is not used. Docs and task pages share the editor and the `DocBlock` type, saving through `updateDocBlocks` and `updateTaskBlocks`. A new block type touches `DocBlockType` in `types/ordexa.ts`, the editor (`SLASH_COMMANDS`, `createEmptyBlock`, rendering), and `addDocBlock` in the context.

### Styling

- Design tokens are defined in `app/globals.css` (Tailwind 4 `@theme`; there is no Tailwind config file). Light and dark colours are separate tokens, so always pair them: `bg-light-surface dark:bg-dark-surface`. Dark mode is the `.dark` class on `<html>`.
- Typography pairs a font class with a size class: `font-label text-label-md`, `font-body text-body-sm`.
- A new typography size class in `globals.css` must also be added to the `font-size` list in `lib/utils.ts`. Otherwise `cn()` treats it as a text colour and drops one of the two. A test in `__tests__/utils.test.ts` checks this.
- Compact density works by adding `density-card`, `density-gap` and `density-row` classes to elements.
- `components/ui/` holds shadcn-style Radix wrappers restyled with these tokens. Use them for form controls; bare `<input>` is used only for borderless inline editing (titles, editor blocks, palette search).
- `design/*.html` are the original desktop and mobile mockups for the main screens.

## Placeholder features

- GitHub sync only displays the `githubRepo` string. Joining with an unknown invite code (4+ characters) creates a new local workspace.
- `@google/genai`, `@hookform/resolvers` and `firebase-tools` are installed but unused, as is `GEMINI_API_KEY`. They are left over from the Google AI Studio template, as is the `DISABLE_HMR` block in `next.config.ts`, which is marked "do not modify".

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Ordexa is a team workspace app (workspaces → projects → tasks, plus block-based docs, time tracking, calendar and reports). Next.js 15 App Router, React 19, TypeScript, Tailwind 4.

The Laravel API lives in a separate repo, `Ordexa-backend`. Accounts, workspaces, projects, members, invitations and tasks come from it. Docs, the calendar and everything else still live in the browser (see State below) and are moving to the API step by step.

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
- The sign-in pages are in `components/auth/`, built from `AuthCard`. Every form that calls the API uses `ApiForm` and `ApiField` (`components/ApiForm.tsx`), which show the server's 422 messages on the right field.
- People can also sign in with GitHub or Google (`components/auth/SocialAuth.tsx`, `lib/social-auth.ts`). The API does the whole exchange: the app asks it for the service's address, and the browser comes back through the API to `/login` or `/register`, or to `/` after connecting from the settings, with `?provider=&result=`. `readSocialResult` turns that into a message. A button is shown only for a service that `GET /api/auth` lists, so they stay hidden until the API has its keys. Trying it locally needs your own OAuth app at GitHub or Google, whose callback is `http://localhost:8000/api/auth/{github,google}/callback`.
- `/privacy` (`components/auth/PrivacyView.tsx`) says what Ordexa stores and who handles it. Google requires it for Google sign-in. Update it, and its date, when Ordexa starts storing or sending something new. It is an open page (`isOpenPath`): `AuthGate` shows it at once, signed in or not.
- Ask before deleting something with `ConfirmDialog` (`components/FormDialog.tsx`). It stays open and shows the server's reason when the API refuses. A 404 on a delete counts as done (`isGone`).
- Outside a form, show problems with `errorMessage(error)`.
- Any 401 answer signs the person out in the app, through an event from `lib/api.ts` to `AuthContext`.

### Workspaces, projects and members

- `useWorkspaces()` (`context/WorkspaceContext.tsx`) holds the list of workspaces, and the projects and members of the active one. It also loads the tasks, and hands them to `TaskContext` as `initialTasks`. Nothing is shown until everything has loaded, and a failed switch keeps the open workspace.
- API ids are numbers. They become strings in `WorkspaceContext` (`toWorkspace`, `toProject`, `toMember`) and `lib/tasks.ts` (`toTask`), and the rest of the app only sees strings.
- `AuthGate` waits for the workspaces before showing the app, so `activeWorkspace` is null only on `/workspaces` and the public pages.
- Show people with `<Avatar memberId>` and `memberName(id)`. Both handle someone who has left the workspace.

### GitHub repositories

- `components/GitHubRepositories.tsx`, in the settings, lets owners link each project to one repository. It is hidden until a GitHub account is connected to the workspace.
- Connecting an account happens on the server, with `php artisan github:connect`, and not in the app: anyone can create a workspace and so be an owner, which must not give access to the team's private repositories.
- This uses a GitHub App, separate from the OAuth app for signing in. A webhook from GitHub only says that something changed. A queued job in the API then fetches the current list. See step 7 of `DEPLOYMENT.md`.

### Tasks

- `useTasks()` (`context/TaskContext.tsx`) holds the active workspace's tasks and every change to them. `lib/tasks.ts` converts them from and to the API, and has the helpers for due dates and labels.
- Tasks are addressed by key (`WEB-12`), as in the API. Two workspaces can hold the same key.
- The list comes without `details` (the page blocks, subtasks and comments). A view that opens a task calls `useOpenTask(key)`, which loads them. Don't show the block editor while `details` is null: what it saved would replace the real content.
- `updateTask(key, patch)` shows the change at once. Changes wait in a draft on top of the saved task until the API confirms them. Text (`TEXT_FIELDS`) is saved after a pause in typing, and is kept and sent again when saving fails. Choices such as status (`CHOICE_FIELDS`) are undone with a toast. `<TaskSaveStatus>` shows which of these is happening.
- Requests about one task run one at a time (`enqueue`), so an old answer can't replace a newer one. New requests about a task should do the same.
- `dueDate` is `YYYY-MM-DD` or null. Use `dueLabel`, `isDueToday`, `needsAttention` and `compareDueDates`.
- Changes by teammates appear when the page is loaded or the task is opened. There are no live updates yet, and the last save wins.

### State: docs and the rest are in the browser

`context/OrdexaContext.tsx` holds everything that has not moved to the API. `useOrdexa()` exposes that data, its mutations, and global UI state (modals, task drawer, command palette, toast).

- **Persisted data** is the single `PersistedState` object, saved to localStorage under `ordexa-app-state-v2` on every change. Theme and density have their own keys. Other UI state is plain `useState` and is not saved.
- **Initial data** is empty. Saved state is shallow-merged over it in an effect. Adding a top-level key to `PersistedState` is therefore safe for existing users, but changing the shape of a nested item (a doc) is not migrated. Browsers used before tasks moved to the API still have a `tasks` list in there, which is kept but not used.
- **To add a mutation**, update three places: the `OrdexaContextValue` interface, the callback, and the `value` object at the bottom of the provider.
- While the timer runs, state changes every second, so every `useOrdexa()` consumer re-renders and localStorage is rewritten each second.

Behaviours to know before changing data code:

- Every list contains only the active workspace's items, so it can be empty and `activeDoc` can be null. Every new item needs a `workspaceId`.
- The dashboard's recent activity only holds tasks created in this browser (`addActivity`). The API records task events, but can't list them yet.
- Dates are mostly display strings (`updatedAtLabel`, `timeAgo`), and the calendars start from a hardcoded December 2026.

### Routing and layout

- Files in `app/` are mostly thin wrappers around a `components/*View.tsx`. Calendar, time and reports are implemented directly in their `page.tsx`.
- `components/AppShell.tsx` wraps every route except the public ones and contains the sidebar, headers, command palette, `TaskDrawer`, `CreateTaskDialog`, and the create-project and settings dialogs from `components/WorkspaceDialogs.tsx`. Pages open these through context (`openTaskDrawer(key)`, `openCreateTaskModal(kind)`) instead of rendering their own. `/workspaces` is the exception: it renders without the shell, so none of those overlays exist there.
- A task can be shown in two places: the drawer (`TaskDrawer`) and the full page at `/tasks/[key]` (`TaskPageView`). Changes to task fields often need both. They share the parts in `components/TaskParts.tsx`.
- For programmatic navigation use `useTransitionRouter()` from `lib/useTransitionRouter.ts`, not Next's `useRouter`, so the route progress bar starts. Normal links are detected automatically.
- A new route needs entries in `ROUTE_TITLES` (`AppShell.tsx`) and `resolveRouteLabel` (`RouteTransitionManager.tsx`), plus the navigation links in `AppShell`.

### Block editor

`components/NotionBlockEditor.tsx` is a custom, controlled editor (`blocks` / `onChange`). UI text mentions "BlockNote", but that library is not used. Docs and task pages share the editor and the `DocBlock` type, saving through `updateDocBlocks` and `updateTask(key, { blocks })`. A new block type touches `DocBlockType` in `types/ordexa.ts`, the editor (`SLASH_COMMANDS`, `createEmptyBlock`, rendering), `addDocBlock` in the context, and the `DocBlockType` enum in the API.

### Styling

- Design tokens are defined in `app/globals.css` (Tailwind 4 `@theme`; there is no Tailwind config file). Light and dark colours are separate tokens, so always pair them: `bg-light-surface dark:bg-dark-surface`. Dark mode is the `.dark` class on `<html>`.
- Typography pairs a font class with a size class: `font-label text-label-md`, `font-body text-body-sm`.
- A new typography size class in `globals.css` must also be added to the `font-size` list in `lib/utils.ts`. Otherwise `cn()` treats it as a text colour and drops one of the two. A test in `__tests__/utils.test.ts` checks this.
- Compact density works by adding `density-card`, `density-gap` and `density-row` classes to elements.
- `components/ui/` holds shadcn-style Radix wrappers restyled with these tokens. Use them for form controls; bare `<input>` is used only for borderless inline editing (titles, editor blocks, palette search).
- `design/*.html` are the original desktop and mobile mockups for the main screens.

### Languages

The app is in English and French. `lib/i18n.ts` holds the language and the functions, without a library.

- Write texts as `t('English text')`, with `t` from `useT()`, and add the French to `locales/fr.ts`. The English text is the key, so changing it means changing the key too. Type-checking fails when the French is missing, and ESLint catches most texts that skip `t`.
- Fill in values with `t('Delete {key}?', { key })`. Use `t.count` for a plural, `t.rich` for an element inside a text, and `t.date` for dates.
- Outside components use `getT()`, and call it when the text is needed, not when the module loads. A component that shows the result must call `useT` as well, or it keeps the old language.
- Lists defined outside a component keep the English text and are translated where they are shown: `t(tab.label)`. Labels saved in localStorage, such as `updatedAtLabel`, work the same way.
- The rules for writing French are at the top of `locales/fr.ts`. `__tests__/i18n.test.tsx` checks the punctuation and the names in braces.
- The language is the one chosen with `<LanguageSelect>`, or else the browser's. It is saved per browser, not per account. The server always renders English, so the page title and description in `app/layout.tsx` are not translated.
- `lib/api.ts` sends the language with every request, and the API writes its messages and emails in it. Their French is in `lang/` in `Ordexa-backend`.

## Placeholder features

- Projects can be linked to a GitHub repository, but nothing uses the link yet. The time tracking page (`/time`) works but nothing links to it: it is hidden until after version 1.
- Changing or deleting a workspace or project, renaming or deleting a subtask, and placing a card between two others on the board exist in the API but have no screen yet.
- `@google/genai`, `@hookform/resolvers` and `firebase-tools` are installed but unused, as is `GEMINI_API_KEY`. They are left over from the Google AI Studio template, as is the `DISABLE_HMR` block in `next.config.ts`, which is marked "do not modify".

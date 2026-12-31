# Ordexa roadmap

Goal: a self-hosted, ClickUp-style workspace where a small team manages projects and tasks, connected to GitHub.

## Decisions

| Topic | Decision |
|---|---|
| Users | A small team. Not clients, not a public product |
| Structure | Keep workspaces → projects → tasks. No folders or extra levels for now |
| Backend | Laravel API in its own repo, `Ordexa-backend`. This Next.js repo becomes the frontend only |
| Tasks | One assignee per task. Due dates have no time of day |
| Sign-in | Email with password, GitHub and Google. New people need an invitation link |
| Hosting | Frontend on Vercel, API and MySQL (MariaDB) on Hostinger, both on one domain with HTTPS |
| Email | Resend |
| GitHub | Linked PRs, branch creation, issue sync. GitHub wins for issue title and text |
| Live updates | Boards update instantly. Docs warn when two people edit at once |
| Automations | A simple rule builder: one trigger, one action |
| Not in version 1 | Time tracking, Microsoft Teams |

Laravel tools in use: Sanctum for sessions, Fortify for email sign-in and password reset, Socialite for GitHub and Google sign-in. Still to come: queues for background jobs (task 7). Reverb was proposed for live updates, but the Hostinger plan can't keep a program running, so task 11 needs another way. The frontend and API run on the same domain (for example `app.` and `api.`) so that cookie sign-in works. Because the repos are separate, deploy API changes first and keep the old fields until the frontend has moved over.

## Phase 1: Shared tasks (about 4 weeks)

Done when the team manages its real work in Ordexa every day.

- [x] **1. Protect main.** Run tests, lint and build on every PR, in both repos.
  - GitHub can only block merging a failing PR on public repos or a paid plan, so for now the checks warn but don't block.
- [x] **2. Database and API design.** Laravel project, MySQL migrations and API endpoints for users, workspaces, members, projects, tasks, subtasks and comments.
  - [x] An API description generated from Laravel, used to generate the frontend's TypeScript types so the two can't drift apart. Scramble writes `api.json` in the backend, and its CI fails when the file is out of date. `bun run api:types` turns it into `types/api.ts` here.
  - [x] Real due dates instead of text such as "Today, 17:00".
  - [x] Task keys that count up per project.
  - [x] A task event log (created, moved, assigned). Live updates, the inbox, reports and automations all read from it. The API records it, but can't list it yet.
- [x] **3. Hosting.** Frontend on Vercel, API and MySQL on Hostinger. Domain, HTTPS and nightly backups. Done only after a backup has been restored successfully.
  - A cron job makes the backup every night at 3:00. One was restored into a test database on 2026-12-23, and its counts matched the real one.
- [x] **4. Sign-in.** GitHub and email with password, including password reset. Needs an email service.
  - Google was added too. Password reset emails work through Resend. GitHub and Google work on the live site. As planned, someone with an account connects them in Settings first: Ordexa never matches accounts by email address.
- [x] **5. Team.** Invite links, member list and two roles: owner and member. Laravel policies check workspace membership on every request.
- [x] **6. Connect the frontend to the API.** Tasks and projects load from Laravel instead of browser storage, with loading and error states. Replace the built-in "Maya" user. Remove sample data and hide the time tracking page. The new task form must only offer projects from the current workspace.
  - The calendar is still kept in each browser. It moves in task 13. Docs and the journal moved in task 15.
- [x] **French.** The app, the API's messages and its emails are in English and French.

## Phase 2: GitHub (about 3 weeks)

Done when nobody has to copy information between GitHub and Ordexa.

- [ ] **7. Connect GitHub.** A GitHub App installed on chosen repos, each linked to one project. Verify every incoming update is really from GitHub, and process it in the background with retries.
- [x] **8. Show PRs on tasks.** A task key in a branch name, commit or PR title links it to the task, with its current state.
  - Shown in the task drawer and on the task page, not yet in the list or on the board. Needs the Pull request event in the GitHub App (step 7 of `DEPLOYMENT.md`).
- [ ] **9. Create branches.** A button on the task creates a branch named after its key, so its PR links automatically.
  - For now, a button copies the branch name. Creating the branch needs write access to the code, which every connected account must approve.
- [ ] **10. Sync issues.** Issues become tasks. Title and text are read-only in Ordexa. Closing or reopening works from both sides. Priority, due date and notes stay in Ordexa.

## Phase 3: Daily use (about 3 weeks)

Done when planning a week in Ordexa is faster than in the tool it replaces.

- [ ] **11. Live boards.** Task changes appear for everyone without a refresh.
- [ ] **12. Flexible views.** Filter, group and sort the list and board, then save the result as a personal or shared view.
- [ ] **13. Calendar view.** Show tasks by due date and drag them to reschedule. Replaces separate calendar events.
- [x] **Tags and a Backlog status.** Added early. A tag is a name on a task: renaming one everywhere is not possible yet.
- [ ] **14. Inbox.** Notify people when they are assigned or mentioned, or when a linked PR needs their review.

## Phase 4: Complete version 1 (about 4 weeks)

- [x] **15. Docs and journal on the server.** Warn instead of overwriting when someone else has changed the page.
  - Done early, out of order. Docs kept in a browser before were not moved: the server started empty. The author and workspace owners can delete a page.
  - The editor is now BlockNote, for tables, formatted text, dragging blocks and pasting Markdown. Images only work by address: uploading them needs storage on the server.
- [ ] **16. Rule builder.** Start with four triggers (status changed, task created, PR opened, PR merged) and three actions (set status, assign, notify). First rule to ship: PR merged moves the task to Done. Rules must not be able to trigger each other forever.
- [ ] **17. Reports.** Replace the fixed sample numbers with real ones from the event log.

## Later

- Time tracking per person and per task
- Custom statuses and fields
- Timeline view and tasks that block other tasks
- Folders or other extra levels
- Typing together in one doc
- Microsoft Teams

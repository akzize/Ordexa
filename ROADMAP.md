# Ordexa roadmap

Goal: a self-hosted, ClickUp-style workspace where a small team manages projects and tasks, connected to GitHub.

## Decisions

| Topic | Decision |
|---|---|
| Users | A small team. Not clients, not a public product |
| Structure | Keep workspaces → projects → tasks. No folders or extra levels for now |
| Backend | Laravel API in its own repo, `Ordexa-backend`. This Next.js repo becomes the frontend only |
| Tasks | One assignee per task. Due dates have no time of day |
| Sign-in | GitHub, and email with password |
| Hosting | Frontend on Vercel, API and MySQL (MariaDB) on Hostinger, both on one domain with HTTPS |
| Email | Resend (proposed) |
| GitHub | Linked PRs, branch creation, issue sync. GitHub wins for issue title and text |
| Live updates | Boards update instantly. Docs warn when two people edit at once |
| Automations | A simple rule builder: one trigger, one action |
| Not in version 1 | Time tracking, Microsoft Teams |

Proposed Laravel tools, to confirm in task 2: Sanctum for sessions, Fortify for email sign-in and password reset, Socialite for GitHub sign-in, queues for background jobs, Reverb for live updates. The frontend and API run on the same domain (for example `app.` and `api.`) so that cookie sign-in works. Because the repos are separate, deploy API changes first and keep the old fields until the frontend has moved over.

## Phase 1: Shared tasks (about 4 weeks)

Done when the team manages its real work in Ordexa every day.

- [ ] **1. Protect main.** Run tests, lint and build on every PR, in both repos.
- [ ] **2. Database and API design.** Laravel project, MySQL migrations and API endpoints for users, workspaces, members, projects, tasks, subtasks and comments.
  - An API description generated from Laravel, used to generate the frontend's TypeScript types so the two can't drift apart.
  - Real due dates instead of text such as "Today, 17:00".
  - Task keys that count up per project. They are random today and can repeat.
  - A task event log (created, moved, assigned). Live updates, the inbox, reports and automations all read from it.
- [ ] **3. Hosting.** Frontend on Vercel, API and MySQL on Hostinger. Domain, HTTPS and nightly backups. Done only after a backup has been restored successfully.
- [ ] **4. Sign-in.** GitHub and email with password, including password reset. Needs an email service.
- [ ] **5. Team.** Invite links, member list and two roles: owner and member. Laravel policies check workspace membership on every request.
- [ ] **6. Connect the frontend to the API.** Tasks and projects load from Laravel instead of browser storage, with loading and error states. Replace the built-in "Maya" user. Remove sample data and hide the time tracking page. The new task form must only offer projects from the current workspace.

## Phase 2: GitHub (about 3 weeks)

Done when nobody has to copy information between GitHub and Ordexa.

- [ ] **7. Connect GitHub.** A GitHub App installed on chosen repos, each linked to one project. Verify every incoming update is really from GitHub, and process it in the background with retries.
- [ ] **8. Show PRs on tasks.** A task key in a branch name, commit or PR title links it to the task, with its current state.
- [ ] **9. Create branches.** A button on the task creates a branch named after its key, so its PR links automatically.
- [ ] **10. Sync issues.** Issues become tasks. Title and text are read-only in Ordexa. Closing or reopening works from both sides. Priority, due date and notes stay in Ordexa.

## Phase 3: Daily use (about 3 weeks)

Done when planning a week in Ordexa is faster than in the tool it replaces.

- [ ] **11. Live boards.** Task changes appear for everyone without a refresh.
- [ ] **12. Flexible views.** Filter, group and sort the list and board, then save the result as a personal or shared view.
- [ ] **13. Calendar view.** Show tasks by due date and drag them to reschedule. Replaces separate calendar events.
- [ ] **14. Inbox.** Notify people when they are assigned or mentioned, or when a linked PR needs their review.

## Phase 4: Complete version 1 (about 4 weeks)

- [ ] **15. Docs and journal on the server.** Warn instead of overwriting when someone else has changed the page.
- [ ] **16. Rule builder.** Start with four triggers (status changed, task created, PR opened, PR merged) and three actions (set status, assign, notify). First rule to ship: PR merged moves the task to Done. Rules must not be able to trigger each other forever.
- [ ] **17. Reports.** Replace the fixed sample numbers with real ones from the event log.

## Later

- Time tracking per person and per task
- Custom statuses and fields
- Timeline view and tasks that block other tasks
- Folders or other extra levels
- Typing together in one doc
- Microsoft Teams

# Deploying Ordexa

How to put Ordexa online for the team, and how to update it afterwards.

| Part | Runs on | Address |
|---|---|---|
| App (this repo) | Vercel | `https://app.yourdomain.com` |
| API and database (`Ordexa-backend`) | Hostinger shared hosting | `https://api.yourdomain.com` |
| Email | Resend | sends from `yourdomain.com` |

Replace `yourdomain.com` everywhere with the real domain. Both addresses must be under the same domain, because the sign-in cookie is shared between them. Signing in does not work on the `*.vercel.app` address.

Follow the steps in order. Each one needs something from the one before it.

## 1. Check these first

Any of these can change the plan, so check them before doing anything else.

- [ ] **PHP 8.4.** hPanel must offer PHP 8.4 or newer. The API does not install on 8.3, even though `composer.json` says `^8.3`: the locked packages need 8.4.
- [ ] **SSH access.** Look for it in hPanel under Advanced. Sources disagree on whether the Premium plan includes it, and this guide needs it.
- [ ] **Vercel plan.** The free Hobby plan is [only for personal, non-commercial use](https://vercel.com/docs/plans/hobby). If the team uses Ordexa for paid work, choose Pro.
- [ ] **Domain.** You need to be able to edit its DNS records.

## 2. Email: Resend

1. In Resend, add `yourdomain.com` as a domain.
2. Add the DNS records that Resend shows. Keep the records that are already there.
3. Wait until Resend shows the domain as verified.
4. Create an API key that can only send email. Keep it in a password manager.

Ordexa sends one kind of email: the password reset link. Invitations are links that you copy and send yourself.

## 3. API: Hostinger

### Prepare in hPanel

1. Create the subdomain `api.yourdomain.com`. Note which folder hPanel gives it.
2. Set PHP 8.4 for it.
3. Turn on SSL for it, and the option to force HTTPS.
4. Create a MySQL database and a user. Note the database name, user name, password and host.

### Get the code

Connect with the SSH command from hPanel, then check the tools:

```bash
php -v                 # must say 8.4 or newer
composer --version     # must say 2.x; if not, try composer2
git --version
```

The command line can use a different PHP version than the website. If `php -v` shows an older one, look for 8.4 in `/opt/alt/php84/usr/bin/php`, and use that path wherever this guide says `php`. Run Composer with it too: `/opt/alt/php84/usr/bin/php "$(command -v composer)" install …`.

The repo is private, so give the server a key that can only read it:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub
```

Leave the passphrase empty. Paste the printed line in GitHub under `Ordexa-backend` → Settings → Deploy keys, without write access. Then:

```bash
git clone git@github.com:akzize/Ordexa-backend.git ~/ordexa-api
cd ~/ordexa-api
composer install --no-dev --optimize-autoloader
```

The code is in your home folder on purpose, outside the folders that visitors can reach. The `.env` file with the passwords is in there.

### Settings

Create `~/ordexa-api/.env`:

```ini
APP_NAME=Ordexa
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://api.yourdomain.com

# The app: its full address, then the same without https://
FRONTEND_URL=https://app.yourdomain.com
SANCTUM_STATEFUL_DOMAINS=app.yourdomain.com

# The dot at the start shares the sign-in cookie between app. and api.
SESSION_DRIVER=database
SESSION_DOMAIN=.yourdomain.com
SESSION_SECURE_COOKIE=true

DB_CONNECTION=mariadb
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=
DB_USERNAME=
DB_PASSWORD=''

CACHE_STORE=database
QUEUE_CONNECTION=database

LOG_CHANNEL=stack
LOG_STACK=daily
LOG_LEVEL=warning

MAIL_MAILER=smtp
MAIL_HOST=smtp.resend.com
MAIL_PORT=465
MAIL_USERNAME=resend
MAIL_PASSWORD=''
MAIL_FROM_ADDRESS=ordexa@yourdomain.com
MAIL_FROM_NAME=Ordexa
```

- Use the database values from hPanel. Its host can be different from `127.0.0.1`.
- `MAIL_PASSWORD` is the Resend API key.
- Keep the passwords between single quotes, so characters such as `#` and `$` are safe.
- `APP_DEBUG` must stay `false`. Otherwise error pages can show passwords to visitors.

Then:

```bash
chmod 600 .env
php artisan key:generate --force
php artisan migrate --force
php artisan optimize
```

Run `key:generate` only this once. Save a copy of the finished `.env` in a password manager, because the backups don't contain it.

`optimize` stores the settings in a cache. **After every change to `.env`, run `php artisan optimize` again**, or the change has no effect.

### Connect the subdomain

Visitors may only reach the `public` folder. Replace the subdomain's folder with a link to it. The path below is an example: use the one from hPanel.

Is the whole project already in the subdomain's folder, for example because hPanel put it there from GitHub? Then skip this block. The `.htaccess` file in the project sends every request to `public`. Check that it is there, next to `artisan`: file managers often hide names that start with a dot.

```bash
cd ~/domains/yourdomain.com/public_html
ls -la api                          # should be empty or hold only a default page
mv api api-old
ln -s ~/ordexa-api/public api
```

Now open these addresses:

| Address | Expected |
|---|---|
| `https://api.yourdomain.com/up` | A page saying the application is up |
| `https://api.yourdomain.com/api/user` | An "Unauthenticated" message |
| `https://api.yourdomain.com/composer.json` | **404.** If you see text, visitors can open the project's files. Fix this before going on |
| `https://api.yourdomain.com/.env` | **404 or 403.** If you see text, take the site offline and change every password in the file |

If `/up` doesn't work, try `/public/up`. When that one works, the subdomain points at the whole project and `.htaccess` is missing. Don't solve it by adding `/public` to the API address in Vercel: the project's files would stay open to visitors.

If neither works and you made a link, the server may not follow it. Ask Hostinger support to point the subdomain at `~/ordexa-api/public`.

## 4. App: Vercel

1. Import the `Ordexa` repo as a new project. Vercel recognises Next.js.
2. Set the **Install Command** to the line below. `bun.lock` needs this version. Older ones ignore the file and may install different packages.

   ```bash
   bunx bun@1.4.5 install --frozen-lockfile
   ```

3. Add one environment variable for Production: `NEXT_PUBLIC_API_URL` = `https://api.yourdomain.com`. The other two in `.env.example` are not used.
4. Deploy, and check in the build log that the install step used bun 1.4.5.
5. Under Settings → Domains, add `app.yourdomain.com`. Vercel shows a CNAME record. Create it where the DNS of your domain is managed, with the name `app`. Until it exists, Vercel reports that it could not generate a certificate, with "NXDOMAIN".
6. From then on, always open `https://app.yourdomain.com`, not the `vercel.app` address.

`NEXT_PUBLIC_API_URL` is built into the app. After changing it, deploy again.

Vercel also makes a preview for every pull request. Those open, but nobody can sign in on them, because the API only accepts `app.yourdomain.com`.

## 5. Create your account right away

**The first account needs no invitation, so anyone who finds the address first can take it.** As soon as the app opens, go to `https://app.yourdomain.com/register` and create yours. After that, new people need an invitation link.

## 6. Sign in with GitHub and Google

This step is optional. Each button appears on the sign-in page once its two keys are in the API's `.env`. You can add one service, both, or none.

Who can use them:

- Someone with an account connects GitHub or Google in Settings, under "Sign in with", and can then use it to sign in.
- A new person still needs an invitation link. On the page that the link opens, they can choose GitHub or Google instead of a password.
- Anyone else is refused, even with a working GitHub or Google account.

Ordexa never connects an account by its email address. Someone whose GitHub email already has an Ordexa account must sign in with their password and connect GitHub in the settings.

### GitHub

1. On GitHub, open Settings → Developer settings → OAuth Apps → New OAuth App. This is an OAuth App, not a GitHub App: the GitHub App for repos comes later, and is separate.
2. Fill in:
   - Application name: `Ordexa`
   - Homepage URL: `https://app.yourdomain.com`
   - Authorization callback URL: `https://api.yourdomain.com/api/auth/github/callback`
3. Create it, then choose "Generate a new client secret". GitHub shows the secret only once.

### Google

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project for Ordexa.
2. Open Google Auth Platform and fill in Branding: the app name, a support email address, and `yourdomain.com` as an authorized domain. Don't upload a logo, because a logo has to be reviewed by Google first.
3. Under Audience, choose External, then "Publish app". While the app is in testing, only the people listed as test users can sign in.
4. Under Clients, create a client of the type "Web application", with this authorized redirect URI: `https://api.yourdomain.com/api/auth/google/callback`. Leave "Authorized JavaScript origins" empty.
5. Copy the client ID and the client secret.

### Add the keys

Add these lines to `~/ordexa-api/.env`, leaving out a service that you don't use:

```ini
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=''
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=''
```

Then run `php artisan optimize`. Keep the secrets in the password manager with the rest of `.env`.

To check it, sign in with your password, connect GitHub or Google in Settings, sign out, and sign in with it.

## 7. Connect GitHub repositories

This step is optional. It lets the owners of a workspace link each project to a GitHub repository. It uses a **GitHub App**, which is separate from the OAuth app for signing in.

### Create the app

On GitHub, open Settings → Developer settings → GitHub Apps → New GitHub App, and fill in:

- **GitHub App name:** for example `Ordexa` and your team's name. It must be unique on all of GitHub.
- **Homepage URL:** `https://app.yourdomain.com`
- **Callback URL:** `https://api.yourdomain.com/api/github/callback`
- **Request user authorization (OAuth) during installation:** on. GitHub then tells Ordexa who installed the app, and sends them back to Ordexa.
- **Webhook:** active, with the URL `https://api.yourdomain.com/api/github/webhook`.
- **Webhook secret:** a long random text. `openssl rand -hex 32` makes one.
- **Repository permissions:** Pull requests, read-only. GitHub adds Metadata by itself.
- **Organization permissions:** Members, read-only. Ordexa uses it to check that whoever connects an organization owns it. Leave everything else at "No access".
- **Subscribe to events:** Repository and Pull request.
- **Where can this app be installed?** "Any account", so that other people's accounts and organizations can use it. With "Only on this account", it works only for the account that owns the app.

After creating it, note the **App ID** and the **Client ID**. Under Credentials, generate a **client secret**, and a **private key**: GitHub downloads a `.pem` file.

An app created before owners could connect accounts themselves needs the Callback URL, the OAuth option and the Members permission added. GitHub then asks every account that installed the app to accept the new permission.

An app created before tasks showed their pull requests needs the **Pull request** event added, under Permissions & events. Nobody has to accept anything for that. To bring in pull requests from before then, set the project to **No repository** in Ordexa's settings and choose its repository again, or run `php artisan github:connect` on the server.

### Add it to the API

Upload the `.pem` file to `~/ordexa-api/storage/app/private/` with the name `github-app.pem`. Add to `.env`:

```ini
GITHUB_APP_ID=
GITHUB_APP_WEBHOOK_SECRET=''
GITHUB_APP_CLIENT_ID=
GITHUB_APP_CLIENT_SECRET=''
```

Without the client id and secret, owners don't see the Connect GitHub button, and accounts can only be connected with `php artisan github:connect`.

Then:

```bash
chmod 600 storage/app/private/github-app.pem
php artisan optimize
```

Keep a copy of the key and the secret in the password manager. Then check that `https://api.yourdomain.com/storage/app/private/github-app.pem` gives **404 or 403**. If it shows text, visitors can read the key: delete it on GitHub and fix the subdomain first.

### Add the cron job

GitHub's updates wait in the database until a cron job handles them. In hPanel, open Advanced → Cron Jobs and add a custom job with the schedule `* * * * *` (every minute), with full paths:

```bash
/opt/alt/php84/usr/bin/php /home/YOUR_USER/ordexa-api/artisan queue:work --stop-when-empty --max-time=50
```

With a slower schedule, updates arrive later, but nothing is lost. An update that fails is tried again after 1, 5 and 15 minutes. `php artisan queue:failed` lists the ones that never worked, and `php artisan queue:retry all` tries them again.

### Connect an account

1. In Ordexa, an owner of the workspace opens Settings → GitHub repositories and chooses **Connect GitHub**.
2. GitHub asks them to authorize the app. If it isn't installed on one of their accounts yet, GitHub then shows where to install it, and which repositories Ordexa may see. Someone with the app on several accounts chooses one of them back in Ordexa.
3. Back in Ordexa, they choose a repository for each project.

Only someone who owns the GitHub account, or is an owner of the organization, can connect it. An organization member can ask for the app on GitHub, and connect it once an owner has approved it there. An account belongs to one workspace. An owner of both workspaces can move it: choose Connect GitHub in the new one, then **Move here** next to the account.

To move an account in any other case, run `php artisan github:connect` on the server, and choose the account and the workspace. Check the email addresses shown with the workspace: anyone with an Ordexa account can create a workspace with any name.

Repositories that are added or renamed on GitHub later appear by themselves, through the cron job above. If one doesn't, run `php artisan github:connect` on the server and choose the same account and workspace again: that fetches the whole list. Connect GitHub in the settings doesn't do that for an account that is already connected to the workspace.

## 8. Check that it works

- [ ] Reload the page. You are still signed in.
- [ ] Create a workspace, a project and a task. Reload, and the task is still there.
- [ ] Sign out, use "Forgot password", and receive the email. Its link opens `app.yourdomain.com`.
- [ ] Open an invitation link in a private window, and create a second account with it.
- [ ] The second person sees the task after reloading.
- [ ] Open the app on a phone.

## 9. Nightly backups

Hostinger makes [weekly backups on Premium](https://www.hostinger.com/support/10717644-what-are-the-limits-of-hostinger-hosting-plans/), so you could lose a week of work. Either buy [daily backups](https://www.hostinger.com/support/1665153-how-to-activate-daily-backups/) as an extra, or use this script.

Everything that people enter in the API is in the database, so only that needs saving.

Create `~/.ordexa-backup.cnf` with the database values from `.env`, and run `chmod 600` on it:

```ini
[client]
host=127.0.0.1
user=
password=""
```

Create `~/ordexa-backup.sh`, and fill in the database name:

```bash
#!/bin/bash
# Saves the Ordexa database to ~/ordexa-backups and keeps the last 14 days.
set -euo pipefail
umask 077

database="CHANGE_ME"
folder="$HOME/ordexa-backups"
file="$folder/ordexa-$(date +%F-%H%M).sql.gz"

mkdir -p "$folder"
trap 'rm -f "$file.part"' EXIT
mysqldump --defaults-extra-file="$HOME/.ordexa-backup.cnf" \
  --single-transaction --no-tablespaces "$database" | gzip > "$file.part"
mv "$file.part" "$file"

# Only reached when the new backup is complete.
find "$folder" -name 'ordexa-*.sql.gz' -mtime +14 -delete
echo "Saved $file"
```

Run it once with `bash ~/ordexa-backup.sh`. Then add a cron job in hPanel that runs it every night, with the full path: `bash /home/YOUR_USER/ordexa-backup.sh`. The next morning, check that there is a new file.

These files are on the same server as the database. Download one to another place every week, so that losing the Hostinger account doesn't lose everything.

### Try a restore before the team starts

A backup only counts once it has been restored. Create a second, empty database in hPanel, then:

```bash
gunzip -c ~/ordexa-backups/ordexa-DATE.sql.gz | mysql -h HOST -u USER -p TEST_DATABASE
mysql -h HOST -u USER -p TEST_DATABASE -e "select count(*) from users; select count(*) from tasks;"
```

Use the second database's own name and user, never the real one's: a restore replaces the tables. Compare the numbers with the real database, then delete the test database.

## Updating

Update the API first, then the app. The API must keep working with the old app until the new one is live.

**API**, over SSH:

```bash
bash ~/ordexa-backup.sh
cd ~/ordexa-api
php artisan down
git pull --ff-only
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan optimize
php artisan up
```

Ordexa can't be used between `down` and `up`. If a step fails, stop there and fix it before running `up`.

**App**: merge to `main`. Vercel deploys it by itself.

**Going back**: in Vercel, promote the previous deployment. For the API, check out the previous commit and run `composer install` and `optimize` again. If the update changed the database, restore the backup as well. Changes made since that backup are then lost.

## When something is wrong

| What you see | Likely cause |
|---|---|
| Error 419 when signing in or registering | `SESSION_DOMAIN` is missing or wrong, or `optimize` was not run after a change |
| Registering or signing in gives no error, but you stay signed out | `SANCTUM_STATEFUL_DOMAINS` is not exactly `app.yourdomain.com`. An account you registered does exist: after the fix, sign in with it |
| "CORS" error: **no** `Access-Control-Allow-Origin` header | The API was not reached at all. Open `https://api.yourdomain.com/up`: see "Connect the subdomain" |
| "CORS" error: the header has **another value** | You opened the `vercel.app` address, or `FRONTEND_URL` is not exactly `https://app.yourdomain.com`, without a slash at the end |
| Vercel can't generate a certificate, "NXDOMAIN" | The DNS record for `app` doesn't exist yet, or is too new |
| The app calls `localhost:8000` | `NEXT_PUBLIC_API_URL` was missing during the build. Add it and deploy again |
| No reset email | Look in Resend's log first, then in the API's log |
| No "GitHub repositories" in the settings | You are not an owner of the workspace, or `GITHUB_APP_CLIENT_ID` and `GITHUB_APP_CLIENT_SECRET` are missing from `.env`, or `optimize` was not run after adding them |
| "Only the owner of a GitHub account or organization can connect it" for your own organization | The app lacks the Members permission (step 7), or that permission is waiting to be accepted on GitHub, under the organization's Settings → GitHub Apps |
| Connecting an organization opens the installation on your personal account | The app can only be installed on the account that owns it. On the app's page → Advanced, choose "Make public", then install it on the organization. If it is installed there already, look at the previous row |
| GitHub stays on its own page after installing | "Request user authorization (OAuth) during installation" is off in the app's settings |
| New repositories don't appear | On GitHub, the app's page → Advanced → Recent Deliveries shows what GitHub sent. **401:** the webhook secret differs. **404:** the app's settings or key file are missing, or `optimize` was not run. **202:** the cron job isn't running, or look at `php artisan queue:failed` |
| Error 500 | Read the newest file in `~/ordexa-api/storage/logs/` |
| A pull request doesn't appear on its task | Its project isn't linked to that repository, or the app doesn't subscribe to the Pull request event (step 7). If that is right, look at the previous row |
| No GitHub or Google button | Its two keys are missing from `.env`, or `optimize` was not run after adding them |
| GitHub says the redirect_uri is not associated with the application, or Google shows `redirect_uri_mismatch` | The callback address at GitHub or Google is not exactly the one in step 6. It must start with `APP_URL` |
| "Something went wrong with GitHub" (or Google) after choosing an account | Usually a wrong secret. The API's log has the details |

## What the team should know

- Docs, the calendar and the journal are still saved in each person's browser. Teammates can't see them, and they are **not in the backups**.
- A teammate's change appears after reloading the page or opening the task.
- When two people edit the same task, the last save wins.

## What has been tested

Tested on a local machine on 16 December 2026: the API with these production settings, with the app and the API on two subdomains. Registering, staying signed in, shared cookies and the address in the reset link all worked. The problems with `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS` and the slash after `FRONTEND_URL` were caused on purpose, and looked as described. The backup script was tested with a stand-in for `mysqldump`.

Seen on the real servers on 17 December 2026: the API runs on Hostinger, reaches its database and sets secure cookies for the whole domain.

Not tested yet: signing in on the real servers, the `.htaccess` file on Hostinger, Resend, and a real backup and restore. Correct this guide during the first deployment, then delete this section.

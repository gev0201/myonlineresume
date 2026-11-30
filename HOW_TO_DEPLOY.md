# How to deploy

How to deploy MyOnlineResume.am to the name.am hosting (cPanel).

- [Update the live site](#update-the-live-site): the usual case
- [First installation](#first-installation): a new host or an empty account
- [Go back to the previous version](#go-back-to-the-previous-version)
- [Troubleshooting](#troubleshooting)

In this guide, `<user>` is your cPanel username. cPanel adds it to database names.

## Current setup

| Item | Value |
|---|---|
| Server | `host28.name.am` |
| Application folder | `/home/<user>/myonlineresume_app` (outside the public web folder) |
| Application URL | `myonlineresume.am` |
| Startup file | `server.js` |
| Node.js | 24, Production mode |
| PostgreSQL | 13 |
| Database | `<user>_myonlineresume` |
| Database user | `<user>_resume` |

## Update the live site

### 1. Prepare on your computer

1. Get the code you want to deploy: `git switch main`, then `git pull`.
2. Run `npm ci`.
3. Check the app locally with `npm run dev`.
4. Run `npm run deploy:package` (PowerShell: `npm.cmd run deploy:package`).

This creates `myonlineresume-cpanel.zip`. It contains no passwords and no `node_modules`.
Never zip `.next/standalone` by hand: it contains links to your computer and Windows files.

### 2. Back up

1. Export the database in cPanel → **phpPgAdmin** (select the database → **Export** →
   structure and data), or use **Backup**. Download the file.
2. Keep the previous zip under another name, so that you can go back to it.

### 3. Upload

In cPanel → **File Manager** → `myonlineresume_app`:

1. **Upload** the new zip with **Overwrite existing files** selected.
2. Right-click the zip → **Extract** → **Extract Files**. Wait for **Extraction Results**.
3. Check that `server.js` now has a new date. If not, the extraction did not work; repeat it.

### 4. Activate

In cPanel → **Setup Node.js App** → edit the application:

1. **Run NPM Install**.
2. **Run JS script** → `db:setup`. It upgrades the database and corrects file permissions.
   It is safe to run every time. Expect `returncode: 0` and `OK: ... tables are ready.`
3. **Restart**.

### 5. Check

- https://myonlineresume.am/api/health shows `"status":"healthy"` and `true` for all tables
- The home page looks right, and you can sign in
- Run `mail:check` with **Run JS script** if you changed the mail settings

## First installation

### 1. Database

In cPanel → **PostgreSQL Databases** (version 13 or newer):

1. Create the database `myonlineresume`.
2. Create the user `resume`. Use **Password Generator** and keep the password safe.
3. **Add User To Database**: select both, then **Submit**.

### 2. Node.js application

In cPanel → **Setup Node.js App** → **Create Application**:

| Field | Value |
|---|---|
| Node.js version | 22 or newer |
| Application mode | Production |
| Application root | `myonlineresume_app` |
| Application URL | `myonlineresume.am` |
| Startup file | `server.js` |

Do not use `public_html` as the application root: its files can be downloaded by anyone.

### 3. Environment variables

On the same page, use **Add Variable**. Click **Done** on every row, then **Save** at the top.

| Name | Value |
|---|---|
| `DATABASE_HOST` | `localhost` |
| `DATABASE_PORT` | `5432` |
| `DATABASE_NAME` | `<user>_myonlineresume` |
| `DATABASE_USER` | `<user>_resume` |
| `DATABASE_PASSWORD` | the database user's password |
| `SMTP_HOST` | `host28.name.am` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `info@myonlineresume.am` |
| `SMTP_PASS` | the mailbox password |
| `NEXT_PUBLIC_BASE_URL` | `https://myonlineresume.am` |

Enter passwords exactly as they are, without quotes. Production mode sets `NODE_ENV`.
Reload the page to be sure that the variables were saved.

### 4. Upload and activate

Follow [Upload](#3-upload) and [Activate](#4-activate) above.

### 5. HTTPS

cPanel → **Domains** → turn on **Force HTTPS Redirect** for `myonlineresume.am`. It can take a
few minutes. Sign-in works only over HTTPS.

### 6. Email DNS records

DNS is managed in Cloudflare. Without these records, Gmail rejects the emails.

| Type | Name | Value |
|---|---|---|
| TXT (SPF) | `myonlineresume.am` | `v=spf1 +a +mx +ip4:161.97.154.98 ~all` |
| TXT (DKIM) | `default._domainkey` | copy from cPanel → **Email Deliverability** |
| TXT (DMARC) | `_dmarc` | `v=DMARC1; p=none;` |

Use one SPF record only. To check, open a received email in Gmail → **Show original**: SPF, DKIM
and DMARC must say PASS.

### 7. Backups

Schedule regular database backups. The database contains users' personal data.

## Go back to the previous version

1. Upload and extract the previous zip, as in [Upload](#3-upload).
2. **Run NPM Install**, then **Restart**.

Database changes are not undone. If the old version needs the old database, restore your backup.
This removes everything that users entered after the backup.

## Upgrading a version 3 database

Version 3 code does not work with the version 4 database. Stop the application, back up, then
follow [Update the live site](#update-the-live-site). See `DB/DEPLOYMENT_GUIDE.md` for what changes.

## Troubleshooting

| Problem | What to do |
|---|---|
| 404 on every page | Check that the Node.js application exists and is started |
| 500 or 503 | Read `stderr.log` in the application folder |
| `/api/health` is unhealthy | Check the `DATABASE_*` variables, then **Restart** |
| `no pg_hba.conf entry` in the log | Add the database user to the database, then **Synchronize Grants** |
| Tables are `false` in `/api/health` | Run `db:setup` |
| The old version is still running | Check the date of `server.js`, extract again, then **Restart** |
| Variables disappeared | Click **Done** on every row and **Save** at the top |
| `Cannot find module` | **Run NPM Install**, then **Restart** |
| Forgot password fails | Run `mail:check`. A user can request 3 resets in 7 days |
| TLS or certificate error for mail | `SMTP_HOST` must be `host28.name.am`, not `mail.myonlineresume.am` |
| Gmail rejects mail (550-5.7.26) | Check the DNS records above; changes can take some time |
| Sign-in does not keep you signed in | Use `https://`, not `http://` |

## Security

- The API documentation (Swagger) must never be deployed. `deploy:package` refuses to include it.
- Never upload or commit `.env.local`, and never put passwords in this guide.
- Keep the application folder outside `public_html`.
- Run `npm audit` before deploying.
- Sign out of cPanel when you are finished.

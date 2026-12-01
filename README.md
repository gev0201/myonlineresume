# MyOnlineResume.am

A web platform where candidates build resumes and search for jobs, and recruiters find candidates.

Live site: https://myonlineresume.am

## Features

**Everyone**
- Home, About Project, and a directory of public resumes filtered by industry and occupation
- Registration as a candidate or a recruiter; sign in with username or email (not case sensitive)
- Account deletion in Settings, confirmed by typing the email address
- Password reset with a single-use temporary password: valid for 24 hours, at most 3 requests in
  7 days, and a new password must be set after signing in with it

**Candidates**
- Up to 3 resumes, each private, visible by link, or public
- Job search: up to 6 keywords; Armenia, Remote, On-site, Worldwide remote
- A list of jobs marked as applied, including jobs added by hand
- Download resumes as PDF

**Recruiters**
- Candidate search by occupation, grade, years of experience, age, gender and marital status.
  Only candidates with at least one public resume can be found.
- Download resumes as PDF

## Technology

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL 13 or newer, Nodemailer.

## Run locally

Requirements: Node.js 22 or newer and PostgreSQL 13 or newer.

1. Install the packages:

       npm ci

2. Create an empty database:

       createdb -U postgres -E UTF8 -T template0 myonlineresume

3. Create `.env.local` in the project root. Git ignores this file; never commit it.

       DATABASE_HOST=localhost
       DATABASE_PORT=5432
       DATABASE_NAME=myonlineresume
       DATABASE_USER=postgres
       DATABASE_PASSWORD='your database password'

       SMTP_HOST=host28.name.am
       SMTP_PORT=465
       SMTP_USER=info@myonlineresume.am
       SMTP_PASS='your mailbox password'

       NEXT_PUBLIC_BASE_URL=http://localhost:3000

   Keep passwords in single quotes and write `\$` for every `$`. The SMTP settings are only
   needed to send email.

4. Create the tables:

       npm run db:setup

5. Start the app and open http://localhost:3000:

       npm run dev

If PowerShell blocks `npm`, use `npm.cmd`, for example `npm.cmd run dev`.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | Check the code style |
| `npm run db:setup` | Create or upgrade the database; safe to run again |
| `npm run mail:check` | Test the SMTP settings without sending an email |
| `npm run deploy:package` | Build `myonlineresume-cpanel.zip` for the host |

`npm start` uses Linux syntax and does not work in the Windows command line.

## Project structure

| Path | Contents |
|---|---|
| `app/` | Pages, and API routes in `app/api/` |
| `components/` | User interface, grouped by feature |
| `lib/` | Server logic: sessions, validation, accounts, resumes, search |
| `lib/jobs/` | Job search: sources, job site links, applied jobs |
| `assets/fonts/` | Fonts for PDF files (Latin, Armenian, Cyrillic) |
| `dev/` | API documentation (Swagger UI 5.35.0), development only, never deployed |
| `DB/` | Database script and [database guide](DB/DEPLOYMENT_GUIDE.md) |
| `scripts/` | Database setup, mail check, deployment package |

## Good to know

- **Access:** use `requireUser` on pages and `requireApiUser` in API routes (`lib/auth.ts`). They
  check the session, the role and the mandatory password change.
- **Resume links:** `app/[slug]` serves resumes from the root of the site, so a new page must not
  use a name that looks like a resume link.
- **Dictionaries:** occupations, industries, grades and languages are stored in the database and
  seeded by `DB/COMPLETE_DEPLOYMENT_SCRIPT.sql`.
- **Job sources:** Himalayas, Jobicy, Remote OK and Arbeitnow. Their terms require showing the
  source and linking to the original posting. Arbeitnow asks commercial sites to contact them.
  Armenian job sites are links only (`lib/jobs/sites.ts`).
- **Next.js version:** read `AGENTS.md` before changing code.

## API documentation

Swagger UI: http://localhost:3000/api-docs (the OpenAPI file is at `/api/openapi.json`).

**Development only: it must never be deployed to the real server.** Its routes are `route.dev.ts`
files, which exist only in `next dev` (see `next.config.ts`), and `npm run deploy:package` stops if
it finds them in the package. Requests sent from it change real data, and Forgot password sends email.

When you change a route in `app/api`, update `dev/openapi.ts` too.

## Deployment

See [HOW_TO_DEPLOY.md](HOW_TO_DEPLOY.md). For the environment variables, see
[ENV_SETUP_INSTRUCTIONS.md](ENV_SETUP_INSTRUCTIONS.md).


# Database Deployment Guide (v4)

`COMPLETE_DEPLOYMENT_SCRIPT.sql` creates a fresh database and also upgrades a v3
database. It runs in one transaction and is safe to re-run.

## Fresh database

```bash
createdb -U postgres -E UTF8 -T template0 myonlineresume
psql -U postgres -d myonlineresume -v ON_ERROR_STOP=1 -f DB/COMPLETE_DEPLOYMENT_SCRIPT.sql
```

## Upgrading from v3

Back up first, then run the same script. Stop the application until the new code is deployed:
v3 code does not work with the v4 schema.

```bash
pg_dump -U postgres myonlineresume > backup.sql
psql -U postgres -d myonlineresume -v ON_ERROR_STOP=1 -f DB/COMPLETE_DEPLOYMENT_SCRIPT.sql
```

- Existing users become candidates and their email becomes their username.
- Each profile becomes a resume with the same URL, visible by link but not listed publicly.
- `Profiles` and `ProfileLanguages` are dropped after their rows have been copied.

## Tables

| Area | Tables |
|---|---|
| Accounts | `Users`, `Candidates`, `Recruiters`, `Secret`, `Sessions`, `PasswordResetRequests` |
| Resumes | `Resumes`, `ResumeLanguages` |
| Jobs | `JobApplications` (vacancies come live from external job boards) |
| Dictionaries | `Industries`, `Occupations`, `Grades`, `LanguageDicts`, `LanguageLevelDict`, `SkillsLevelDict` |

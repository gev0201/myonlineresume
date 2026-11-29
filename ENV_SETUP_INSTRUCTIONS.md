# Environment setup

Create a file named `.env.local` in the project root:

```env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=myonlineresume
DATABASE_USER=postgres
DATABASE_PASSWORD='your database password'

# Email (name.am hosting)
SMTP_HOST=host28.name.am
SMTP_PORT=465
SMTP_USER=info@myonlineresume.am
SMTP_PASS='your mailbox password'

NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

- Keep passwords in single quotes. Put a backslash before every dollar sign in them.
- Git ignores `.env.local`. Never commit it.
- Restart the development server after changing it.

Then check the settings:

- `npm run db:setup` creates or upgrades the tables.
- `npm run mail:check` tests the email settings without sending an email.

On the live site, set the same variables in cPanel without quotes; see
[HOW_TO_DEPLOY.md](HOW_TO_DEPLOY.md).

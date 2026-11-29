# cPanel Deployment Guide

## Prerequisites
- cPanel with Node.js 22+ support
- PostgreSQL database
- SMTP email account

## Deployment Steps

### 1. Create the package
    npm run deploy:package

This builds the app and creates `myonlineresume-cpanel.zip`. Do not zip `.next/standalone`
by hand: it contains links to your computer and Windows binaries.

### 2. Prepare the database
Back up the database if it has data. After step 4, run the `db:setup` script on the
Node.js app page ("Run JS script"). It creates or upgrades the tables. PostgreSQL 13+.

### 3. Upload
Upload and extract the zip into the application root. Delete the old `.next` folder first.
Keep the application root outside the public web folder, and never upload `.env.local`.

### 4. Configure Node.js App
1. Go to cPanel → Setup Node.js App
2. Create application:
   - Node.js version: 22+
   - Application root: `myonlineresume.am`
   - Startup file: `server.js`
3. Add environment variables (see below)
4. Delete `node_modules` folder if exists
5. Click "Run NPM Install"
6. Click "Restart"

### 5. Environment Variables
```
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=your_db_name
DATABASE_USER=your_db_user
DATABASE_PASSWORD=your_db_password

SMTP_HOST=host28.name.am
SMTP_PORT=465
SMTP_USER=info@myonlineresume.am
SMTP_PASS=your_smtp_password

NEXT_PUBLIC_BASE_URL=https://yourdomain.com
NODE_ENV=production
```

## Troubleshooting

### CSS Not Loading
- Verify `_next/static/` folder exists
- Check browser console for 404 errors on `/_next/static/` files

### 500 Error
- Check Node.js app logs in cPanel
- Verify `.next` folder exists (don't rename it!)
- Ensure environment variables are set

### Database Connection Failed
- Verify DATABASE_* credentials
- Check PostgreSQL is running
- Ensure user has ALL PRIVILEGES

### Email Not Sending
- Verify SMTP_* credentials
- Check port 465 is not blocked
- Test email account in webmail

## Notes
- Node.js 22+ required for Next.js 16.2.6
- CloudLinux manages `node_modules` via symlink (don't upload it)
- Always restart app after changes

# Development only

API documentation (Swagger UI). **Never deploy this folder or the docs routes to the real server.**

- The routes are `route.dev.ts` files, which exist only in `next dev` (see `next.config.ts`).
- `npm run deploy:package` stops if it finds any of this in the package. Do not remove that check.
- After renaming a `route.dev.ts` file, delete `.next/dev` and restart `npm run dev`.

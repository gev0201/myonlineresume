// Creates or upgrades the database named in the DATABASE_* variables.
// Safe to run again. Usage: npm run db:setup
import { readFileSync } from "node:fs";
import nextEnv from "@next/env";
import pg from "pg";
import "./fix-permissions.mjs";

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
const { DATABASE_HOST, DATABASE_PORT, DATABASE_NAME, DATABASE_USER, DATABASE_PASSWORD } = process.env;

if (!DATABASE_NAME || !DATABASE_USER || !DATABASE_PASSWORD) {
  console.error("Set DATABASE_NAME, DATABASE_USER and DATABASE_PASSWORD first.");
  process.exit(1);
}

const client = new pg.Client({
  host: DATABASE_HOST || "localhost",
  port: Number(DATABASE_PORT || 5432),
  database: DATABASE_NAME,
  user: DATABASE_USER,
  password: DATABASE_PASSWORD,
  connectionTimeoutMillis: 10_000,
});

try {
  await client.connect();
  const version = await client.query("SHOW server_version");
  console.log(`Connected to ${DATABASE_NAME} (PostgreSQL ${version.rows[0].server_version})`);
  // The script contains its own transaction
  await client.query(readFileSync(new URL("../DB/COMPLETE_DEPLOYMENT_SCRIPT.sql", import.meta.url), "utf8"));
  const tables = await client.query(
    "SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema = 'public'"
  );
  console.log(`OK: ${tables.rows[0].count} tables are ready.`);
} catch (error) {
  console.error(`FAILED: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}

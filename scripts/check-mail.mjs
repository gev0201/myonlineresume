// Checks the SMTP settings by connecting and signing in. No email is sent.
// Usage: npm run mail:check
import nextEnv from "@next/env";
import nodemailer from "nodemailer";

nextEnv.loadEnvConfig(process.cwd(), true);
const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

const missing = Object.entries({ SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS })
  .filter(([, value]) => !value)
  .map(([name]) => name);

if (missing.length > 0) {
  console.error(`Missing in .env.local: ${missing.join(", ")}`);
  process.exitCode = 1;
} else {
  const port = Number(SMTP_PORT);
  console.log(`Connecting to ${SMTP_HOST}:${port} as ${SMTP_USER} ...`);
  try {
    await nodemailer
      .createTransport({
        host: SMTP_HOST,
        port,
        secure: port === 465,
        requireTLS: port !== 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      })
      .verify();
    console.log("OK: the server accepted the settings.");
  } catch (error) {
    console.error(`FAILED (${error.code ?? "error"}): ${error.message}`);
    process.exitCode = 1;
  }
}

import nodemailer from 'nodemailer';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set; see ENV_SETUP_INSTRUCTIONS.md`);
  return value;
}

let transporter: ReturnType<typeof createTransporter> | undefined;

// Created on first use, so that the app builds and runs without SMTP settings
function createTransporter() {
  const port = Number(required('SMTP_PORT'));
  return nodemailer.createTransport({
    host: required('SMTP_HOST'),
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: required('SMTP_USER'), pass: required('SMTP_PASS') },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
}

const CHECK_VALID_MS = 60_000;
let check: { result: Promise<unknown>; until: number } | undefined;

/** Throws when the mail server cannot be used. Connects at most once a minute while it works. */
export async function assertMailServer() {
  if (!check || Date.now() > check.until) {
    transporter ??= createTransporter();
    check = { result: transporter.verify(), until: Date.now() + CHECK_VALID_MS };
  }
  const current = check;
  try {
    await current.result;
  } catch (error) {
    if (check === current) check = undefined;
    throw error;
  }
}

function sendMail(to: string, subject: string, html: string) {
  transporter ??= createTransporter();
  return transporter.sendMail({
    from: `"MyOnlineResume.am" <${required('SMTP_USER')}>`,
    to,
    subject,
    html,
  });
}

export async function sendPasswordResetEmail(toEmail: string, firstName: string, tempPassword: string) {
  await sendMail(
    toEmail,
    'Your temporary password — MyOnlineResume.am',
    `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: #f7f7f5;">
        <div style="background: #ffffff; border-radius: 16px; padding: 40px; border: 1px solid #e2e2dd;">
          <h2 style="font-size: 24px; color: #1a1a1a; margin: 0 0 8px 0;">Hi ${escapeHtml(firstName)},</h2>
          <p style="color: #555555; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
            We received a request to reset your password for your <strong>MyOnlineResume.am</strong> account.
          </p>

          <p style="color: #555555; font-size: 15px; line-height: 1.6; margin: 0 0 12px 0;">
            Your temporary password is below. It works once and expires in 24 hours:
          </p>

          <div style="background: #f0f0ec; border: 2px dashed #c07a3a; border-radius: 12px; padding: 20px; text-align: center; margin: 0 0 24px 0;">
            <span style="font-size: 22px; font-weight: bold; letter-spacing: 4px; color: #1a1a1a; font-family: monospace;">
              ${tempPassword}
            </span>
          </div>

          <p style="color: #555555; font-size: 15px; line-height: 1.6; margin: 0 0 8px 0;">
            Please follow these steps:
          </p>
          <ol style="color: #555555; font-size: 15px; line-height: 1.8; margin: 0 0 24px 0; padding-left: 20px;">
            <li>Go to <a href="${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/sign-in" style="color: #c07a3a;">MyOnlineResume.am</a> and sign in with your username or email and the temporary password above.</li>
            <li>You will be asked to set a new permanent password.</li>
          </ol>

          <p style="color: #888888; font-size: 13px; line-height: 1.6; margin: 0; border-top: 1px solid #e2e2dd; padding-top: 20px;">
            If you did not request a password reset, please ignore this email. Your account remains secure.<br/>
            — The MyOnlineResume.am team
          </p>
        </div>
      </div>
    `
  );
}

export async function sendPasswordChangedEmail(toEmail: string, firstName: string) {
  await sendMail(
    toEmail,
    'Password changed successfully — MyOnlineResume.am',
    `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: #f7f7f5;">
        <div style="background: #ffffff; border-radius: 16px; padding: 40px; border: 1px solid #e2e2dd;">
          <h2 style="font-size: 24px; color: #1a1a1a; margin: 0 0 8px 0;">Hi ${escapeHtml(firstName)},</h2>
          <p style="color: #555555; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
            Your password has been changed successfully on <strong>MyOnlineResume.am</strong>.
          </p>
          <p style="color: #888888; font-size: 13px; line-height: 1.6; margin: 0; border-top: 1px solid #e2e2dd; padding-top: 20px;">
            If you did not make this change, please contact us immediately.<br/>
            — The MyOnlineResume.am team
          </p>
        </div>
      </div>
    `
  );
}

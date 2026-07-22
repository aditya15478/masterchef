import nodemailer, { Transporter, SendMailOptions } from 'nodemailer';
import { BookingEmailDetails } from '@app-types/index';

// ---------------------------------------------------------------------------
// Transporter (singleton, lazily initialised)
// ---------------------------------------------------------------------------

let _transporter: Transporter | null = null;

/**
 * Return the singleton nodemailer transporter.
 * Configuration is read from environment variables at call-time so that
 * the module can be imported before environment validation has run.
 */
function getTransporter(): Transporter {
  if (_transporter) return _transporter;

  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
    EMAIL_FROM_NAME,
    EMAIL_FROM_ADDRESS,
  } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error(
      'Email transport is not configured. ' +
        'Set SMTP_HOST, SMTP_USER, and SMTP_PASS environment variables.',
    );
  }

  _transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT ? parseInt(SMTP_PORT, 10) : 587,
    secure: SMTP_SECURE === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
    pool: true,        // Keep connections alive for burst traffic
    maxConnections: 5,
    maxMessages: 100,
    from: `"${EMAIL_FROM_NAME ?? 'ChefOnDemand'}" <${EMAIL_FROM_ADDRESS ?? SMTP_USER}>`,
  });

  return _transporter;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const APP_NAME = 'ChefOnDemand';
const SUPPORT_EMAIL = process.env['SUPPORT_EMAIL'] ?? 'support@chefondemand.com';
const APP_URL = process.env['APP_URL'] ?? 'https://chefondemand.com';

/** Shared HTML wrapper so all emails have a consistent look. */
function wrapInEmailShell(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin: 0; padding: 0; background: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .wrapper { max-width: 560px; margin: 40px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .header { background: #1a1a2e; padding: 28px 32px; text-align: center; }
    .header h1 { margin: 0; color: #f0a500; font-size: 22px; font-weight: 700; letter-spacing: 0.5px; }
    .body { padding: 32px; color: #333333; font-size: 15px; line-height: 1.6; }
    .body h2 { margin-top: 0; color: #1a1a2e; font-size: 19px; }
    .otp-box { background: #f0f4ff; border: 1px solid #c7d3f5; border-radius: 6px; padding: 18px 24px; text-align: center; margin: 24px 0; }
    .otp-box .otp { font-size: 36px; font-weight: 700; letter-spacing: 10px; color: #1a1a2e; font-family: 'Courier New', monospace; }
    .otp-box .note { font-size: 13px; color: #666; margin-top: 8px; }
    .btn { display: inline-block; background: #f0a500; color: #1a1a2e; text-decoration: none; padding: 12px 28px; border-radius: 5px; font-weight: 700; font-size: 15px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eeeeee; }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #666; font-size: 14px; }
    .detail-value { font-weight: 600; color: #1a1a2e; font-size: 14px; }
    .footer { background: #f9f9f9; padding: 20px 32px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eeeeee; }
    .footer a { color: #f0a500; text-decoration: none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>${APP_NAME}</h1>
    </div>
    <div class="body">
      ${bodyHtml}
    </div>
    <div class="footer">
      <p>Â© ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.</p>
      <p>Questions? <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}">Contact support</a></p>
    </div>
  </div>
</body>
</html>`;
}

/** Minimal HTML entity escaping for user-supplied values inserted into HTML. */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Format a monetary amount as a locale-aware string (INR by default). */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

// ---------------------------------------------------------------------------
// Core send function
// ---------------------------------------------------------------------------

/**
 * Send a single email.
 *
 * @param to      Recipient email address
 * @param subject Email subject line
 * @param html    Full HTML body content
 * @throws        Re-throws nodemailer errors so callers can decide whether to retry
 */
export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const fromAddress =
    process.env['EMAIL_FROM_ADDRESS'] ?? process.env['SMTP_USER'] ?? '';
  const fromName = process.env['EMAIL_FROM_NAME'] ?? APP_NAME;

  const mailOptions: SendMailOptions = {
    from: `"${fromName}" <${fromAddress}>`,
    to,
    subject,
    html,
  };

  const transporter = getTransporter();
  await transporter.sendMail(mailOptions);
}

// ---------------------------------------------------------------------------
// Typed email functions
// ---------------------------------------------------------------------------

/**
 * Send a welcome email to a newly registered user.
 *
 * @param email Recipient email address
 * @param name  User's display name
 */
export async function sendWelcomeEmail(email: string, name: string): Promise<void> {
  const subject = `Welcome to ${APP_NAME}!`;
  const html = wrapInEmailShell(
    subject,
    `<h2>Welcome, ${escapeHtml(name)}!</h2>
    <p>We're excited to have you on <strong>${APP_NAME}</strong>. You can now browse professional chefs near you and book a personalised cooking experience at home.</p>
    <p>Get started by completing your profile and exploring available chefs:</p>
    <a href="${escapeHtml(APP_URL)}/dashboard" class="btn">Go to Dashboard</a>
    <p>If you have any questions, our support team is always here to help.</p>`,
  );

  await sendEmail(email, subject, html);
}

/**
 * Send a numeric OTP for email verification.
 *
 * @param email Recipient email address
 * @param otp   6-digit OTP string
 */
export async function sendOTPEmail(email: string, otp: string): Promise<void> {
  const subject = `Your ${APP_NAME} verification code`;
  const html = wrapInEmailShell(
    subject,
    `<h2>Verify your email address</h2>
    <p>Use the code below to verify your account. It expires in <strong>10 minutes</strong>.</p>
    <div class="otp-box">
      <div class="otp">${escapeHtml(otp)}</div>
      <div class="note">Do not share this code with anyone, including ${APP_NAME} staff.</div>
    </div>
    <p>If you didn't request this, you can safely ignore this email.</p>`,
  );

  await sendEmail(email, subject, html);
}

/**
 * Send a password-reset link with a signed token.
 *
 * @param email Recipient email address
 * @param token Opaque reset token (included as a query parameter in the link)
 */
export async function sendPasswordResetEmail(
  email: string,
  token: string,
): Promise<void> {
  const resetUrl = `${APP_URL}/auth/reset-password?token=${encodeURIComponent(token)}`;
  const subject = `Reset your ${APP_NAME} password`;
  const html = wrapInEmailShell(
    subject,
    `<h2>Password reset request</h2>
    <p>We received a request to reset the password for your account. Click the button below to choose a new password:</p>
    <a href="${escapeHtml(resetUrl)}" class="btn">Reset Password</a>
    <p>This link expires in <strong>2 hours</strong>. If you didn't request a password reset, please ignore this email â€” your password will remain unchanged.</p>
    <p style="font-size:13px;color:#999;">If the button doesn't work, copy and paste this URL into your browser:<br/><a href="${escapeHtml(resetUrl)}" style="color:#f0a500;">${escapeHtml(resetUrl)}</a></p>`,
  );

  await sendEmail(email, subject, html);
}

/**
 * Send a booking confirmation email to the customer.
 *
 * @param email          Recipient email address
 * @param bookingDetails Structured booking information
 */
export async function sendBookingConfirmation(
  email: string,
  bookingDetails: BookingEmailDetails,
): Promise<void> {
  const {
    bookingId,
    customerName,
    chefName,
    dishName,
    date,
    time,
    agreedPrice,
    address,
  } = bookingDetails;

  const subject = `Booking Confirmed â€” ${dishName} by Chef ${chefName}`;
  const html = wrapInEmailShell(
    subject,
    `<h2>Your booking is confirmed!</h2>
    <p>Hi ${escapeHtml(customerName)}, your cooking session has been successfully booked. Here are the details:</p>
    <div style="margin: 24px 0; border: 1px solid #e0e0e0; border-radius: 6px; overflow: hidden;">
      <div class="detail-row" style="padding: 12px 16px;">
        <span class="detail-label">Booking ID</span>
        <span class="detail-value">${escapeHtml(bookingId.substring(0, 8).toUpperCase())}</span>
      </div>
      <div class="detail-row" style="padding: 12px 16px;">
        <span class="detail-label">Chef</span>
        <span class="detail-value">${escapeHtml(chefName)}</span>
      </div>
      <div class="detail-row" style="padding: 12px 16px;">
        <span class="detail-label">Dish</span>
        <span class="detail-value">${escapeHtml(dishName)}</span>
      </div>
      <div class="detail-row" style="padding: 12px 16px;">
        <span class="detail-label">Date</span>
        <span class="detail-value">${escapeHtml(date)}</span>
      </div>
      <div class="detail-row" style="padding: 12px 16px;">
        <span class="detail-label">Time</span>
        <span class="detail-value">${escapeHtml(time)}</span>
      </div>
      <div class="detail-row" style="padding: 12px 16px;">
        <span class="detail-label">Address</span>
        <span class="detail-value">${escapeHtml(address)}</span>
      </div>
      <div class="detail-row" style="padding: 12px 16px; background: #fafafa;">
        <span class="detail-label">Agreed Price</span>
        <span class="detail-value" style="color: #1a7a4a;">${escapeHtml(formatCurrency(agreedPrice))}</span>
      </div>
    </div>
    <a href="${escapeHtml(APP_URL)}/bookings/${encodeURIComponent(bookingId)}" class="btn">View Booking</a>
    <p style="font-size:13px;color:#666;">You can chat with your chef or make changes from your bookings page. Need help? Contact our <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}" style="color:#f0a500;">support team</a>.</p>`,
  );

  await sendEmail(email, subject, html);
}

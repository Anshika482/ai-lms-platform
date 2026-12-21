import nodemailer from 'nodemailer';
import env from '../config/env.js';

export const isEmailConfigured = () =>
  Boolean(env.smtpHost && env.smtpUser && env.smtpPass);

export class EmailDeliveryError extends Error {
  constructor(message = 'Password reset is temporarily unavailable. Please try again later.') {
    super(message);
    this.name = 'EmailDeliveryError';
    this.statusCode = 503;
  }
}

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (!isEmailConfigured()) {
    if (env.nodeEnv === 'production') {
      console.warn('SMTP is not configured; password reset email cannot be sent.');
      throw new EmailDeliveryError();
    }
    return { sent: false, skipped: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });

    await transporter.sendMail({
      from: env.emailFrom,
      to,
      subject: 'Learnova — Reset Your Password',
      text: `Hello ${name || 'User'},\n\nYou requested a password reset for your Learnova account.\nReset your password using the link below (valid for 15 minutes):\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      html: `
      <p>Hello ${name || 'User'},</p>
      <p>You requested a password reset for your Learnova account.</p>
      <p>Click the link below to set a new password (valid for 15 minutes):</p>
      <p><a href="${resetUrl}">Reset Password</a></p>
      <p>If you did not request this, you can safely ignore this email.</p>
    `,
    });

    return { sent: true, skipped: false };
  } catch (err) {
    console.error('Failed to send password reset email:', err?.code || 'SMTP_ERROR');
    throw new EmailDeliveryError();
  }
};

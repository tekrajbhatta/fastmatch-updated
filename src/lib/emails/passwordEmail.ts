import { emailLayout, emailButton, EMAIL_HEADING } from './layout';
import { escapeHtml } from '../escapeHtml';

const PARA = 'margin:0 0 16px;';
const PARA_BUTTON = 'margin:0 0 24px;';

/** "Forgot password" — a one-off link to choose a new password. */
export function passwordResetEmail(opts: { memberName: string; resetUrl: string; validMinutes: number }) {
  const html = emailLayout(`
    <h1 style="${EMAIL_HEADING}">Reset your password</h1>
    <p style="${PARA}">Hi ${escapeHtml(opts.memberName)},</p>
    <p style="${PARA_BUTTON}">We received a request to reset the password for your FastMatch account. Choose a new one here:</p>
    ${emailButton(opts.resetUrl, 'Choose a new password')}
    <p style="${PARA}">This link works for ${opts.validMinutes} minutes. If it has expired, just ask for another from the login page.</p>
    <p style="${PARA}">Didn't ask for this? You can ignore this email. Your password stays as it is.</p>
    <p style="${PARA}">The FastMatch Team</p>
  `);
  return { subject: 'Reset your FastMatch password', html };
}

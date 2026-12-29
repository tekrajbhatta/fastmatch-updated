import { emailLayout, emailButton, EMAIL_HEADING } from './layout';
import { escapeHtml } from '../escapeHtml';

// Explicit paragraph margins — several clients zero out the default <p>
// margin, which runs every line together into one block.
const PARA = 'margin:0 0 16px;';
const PARA_BUTTON = 'margin:0 0 24px;';

export function welcomeVerificationEmail(opts: { memberName: string; verifyUrl: string; mobileToo?: boolean }) {
  // Their mobile still to confirm as well (an "Unconfirmed" member the admin
  // added): two steps, both said — it used to promise one.
  const html = emailLayout(`
    <h1 style="${EMAIL_HEADING}">Welcome to FastMatch, ${escapeHtml(opts.memberName)}!</h1>
    <p style="${PARA}">Thanks for joining. You're ${opts.mobileToo ? 'two steps' : 'one step'} away from booking your first event.</p>
    <p style="${PARA_BUTTON}">${opts.mobileToo ? '1. ' : ''}Please confirm your email address to activate your membership:</p>
    ${emailButton(opts.verifyUrl, 'Confirm my email')}
    ${opts.mobileToo ? `<p style="${PARA}">2. Confirm your mobile: log in, and enter the 6-digit code we've texted you (a new one can be sent from there if it has expired).</p>` : ''}
    <p style="${PARA}">${opts.mobileToo ? 'Once both are done' : 'Once confirmed'}, you can browse and book events straight away.</p>
    <p style="${PARA}">The FastMatch Team</p>
  `);

  return { subject: 'Confirm your FastMatch membership', html };
}

/**
 * A fresh confirmation link for a member who already has an account but never
 * confirmed their address (asked for from My Account or the confirm page).
 * Not "Welcome… thanks for joining": they joined a while ago.
 */
export function confirmEmailAgainEmail(opts: { memberName: string; verifyUrl: string }) {
  const html = emailLayout(`
    <h1 style="${EMAIL_HEADING}">Confirm your email address</h1>
    <p style="${PARA_BUTTON}">Hi ${escapeHtml(opts.memberName)}, here's a new link to confirm the email address on your FastMatch account:</p>
    ${emailButton(opts.verifyUrl, 'Confirm my email')}
    <p style="${PARA}">It works for 7 days. Once your email and mobile are both confirmed, you can book events.</p>
    <p style="${PARA}">The FastMatch Team</p>
  `);
  return { subject: 'Confirm your FastMatch email address', html };
}

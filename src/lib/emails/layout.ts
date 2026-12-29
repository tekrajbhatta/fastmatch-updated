import { BRAND_NAME, BRAND_TAGLINE, SITE_PALETTE as C } from '../brand';
import { withLinkStyles } from '../richText';

/**
 * The look of every email, blasts included: the website's own colours, corners
 * and buttons (the user, 30 Dec 2026), in what mail programs can show. Styles
 * are inline, since most of them drop <style>, and boxes and buttons are table
 * cells, the one thing Outlook gives its padding and colour to. Outlook on
 * Windows draws square corners; nothing else changes there.
 */

/** The website's font isn't on people's own computers and phones, so theirs. */
export const EMAIL_FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";
/** The site's hairline (SITE_PALETTE.line) as a plain colour: Outlook has no transparent ones. */
const LINE = '#E6E5E7';
export const EMAIL_TEXT = `font-family:${EMAIL_FONT};font-size:16px;line-height:1.6;color:${C.ink.DEFAULT};`;

/**
 * The one heading style for every email. Each email used to style its own
 * <h1> (or leave it unstyled), so heading sizes differed from email to email.
 * Restated in full because Gmail and Outlook apply their own <h1> defaults.
 */
export const EMAIL_HEADING = `margin:0 0 18px;font-family:${EMAIL_FONT};font-size:24px;line-height:1.3;font-weight:800;letter-spacing:-0.02em;color:${C.ink.DEFAULT};`;
/** A section heading inside an email ("Date matches"); add a color after it. */
export const EMAIL_SUBHEADING = `margin:0 0 10px;font-family:${EMAIL_FONT};font-size:19px;line-height:1.3;font-weight:800;`;

/**
 * The frame around every email, blasts included (Gil, item 2: "a border
 * around it, so that it would look visually nicer... for all the emails").
 * In plum, to match the footer. The header's and footer's own corners are
 * rounded too, so no square corner sticks out of a round frame.
 */
export const EMAIL_FRAME = `border:2px solid ${C.plum};`;

const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

/**
 * The white card with its frame, on the site's pale background. `rows`: its
 * <tr>s. Outlook on Windows knows no max-width: the lines only it reads
 * (mso) keep the card 600px wide there.
 */
export function emailCard(rows: string): string {
  return `
<table ${TABLE} width="100%" bgcolor="${C.mist}" style="width:100%;background-color:${C.mist};">
  <tr><td align="center" style="padding:20px 8px;">
    <!--[if mso]><table ${TABLE} width="600" align="center"><tr><td><![endif]-->
    <table ${TABLE} width="600" bgcolor="#ffffff" style="width:100%;max-width:600px;margin:0 auto;text-align:left;background-color:#ffffff;border-collapse:separate;border-radius:24px;${EMAIL_FRAME}">
      ${rows}
    </table>
    <!--[if mso]></td></tr></table><![endif]-->
  </td></tr>
</table>`;
}

/**
 * The logo, as a picture: mail programs can't show the site's own SVG file.
 * It's drawn on white, with 16px of white around it, so its dark letters can
 * still be read when a mail program turns the email's background dark. An
 * absolute address, since a mail program can't resolve a path; the trailing
 * slash is stripped so an APP_URL ending in "/" doesn't produce "//brand".
 *
 * The tagline is in the picture, so it is NOT repeated as text below, but it
 * IS in the alt text, because many mail programs block pictures at first and
 * the alt is all those readers see. The font on the <img> styles that text.
 *
 * (Emails sent before 30 December 2026 ask for /logo.png: keep that file.)
 */
export function emailLogo(center = false): string {
  const src = `${(process.env.APP_URL ?? '').replace(/\/+$/, '')}/brand/fastmatch-logo-email.png`;
  return `<img src="${src}" width="224" height="91" alt="${BRAND_NAME}, ${BRAND_TAGLINE}" style="display:block;width:224px;height:auto;${center ? 'margin:0 auto;' : ''}border:0;font-family:${EMAIL_FONT};font-size:18px;font-weight:bold;color:${C.violet.DEFAULT};" />`;
}

/** The plum foot of the card. Links in it need EMAIL_FOOTER_LINK. */
export function emailFooter(html: string): string {
  return `<tr><td align="center" bgcolor="${C.plum}" style="background-color:${C.plum};border-radius:0 0 21px 21px;padding:22px 24px;text-align:center;font-family:${EMAIL_FONT};font-size:16px;line-height:1.6;color:${C['on-plum'].faint};word-break:break-word;">${html}</td></tr>`;
}
export const EMAIL_FOOTER_LINK = 'color:#ffffff;text-decoration:underline;';

/** The main button: a violet pill, as on the site. `label` is HTML. (mso-padding-alt: Outlook on Windows gives a link no padding.) */
export function emailButton(href: string, label: string, center = false): string {
  return `<table ${TABLE}${center ? ' align="center"' : ''} style="margin:${center ? '0 auto 24px' : '0 0 24px'};border-collapse:separate;"><tr><td bgcolor="${C.violet.DEFAULT}" style="background-color:${C.violet.DEFAULT};border-radius:999px;mso-padding-alt:17px 28px;"><a href="${href}" style="display:inline-block;padding:17px 28px;font-family:${EMAIL_FONT};font-size:17px;line-height:1.1;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">${label}</a></td></tr></table>`;
}

const PANELS = {
  /** Something to notice: the site's lilac notice. */
  lilac: { bg: C.lilac.DEFAULT, ink: C.ink.DEFAULT },
  /** As the site shows a friend match. */
  lime: { bg: C.lime.tint, ink: C.ink.DEFAULT },
  /** What they're booked into: the site's plum ticket. <strong> in it is lime. */
  ticket: { bg: C.plum, ink: '#ffffff' },
};

/** A coloured box round part of an email. `style` is added to it. */
export function emailPanel(html: string, tone: keyof typeof PANELS = 'lilac', style = ''): string {
  const { bg, ink } = PANELS[tone];
  const inside = tone === 'ticket' ? html.replace(/<strong>/g, `<strong style="font-size:20px;line-height:1.35;color:${C.lime.DEFAULT};">`) : html;
  return `<table ${TABLE} width="100%" style="width:100%;margin:0 0 20px;border-collapse:separate;"><tr><td bgcolor="${bg}" style="background-color:${bg};border-radius:16px;padding:18px 20px;${EMAIL_TEXT}color:${ink};word-break:break-word;${style}">${inside}</td></tr></table>`;
}

/**
 * Spacing for the plain paragraphs and lists in an email's body. Some mail
 * programs drop the usual gap between paragraphs, so lines written as a bare
 * <p> ran together there (the booking confirmation, the reminder, the
 * results emails). Only bare tags get it: anything already styled is left
 * exactly as it is.
 */
export function withEmailSpacing(html: string): string {
  return html
    .replace(/<p>/g, '<p style="margin:0 0 16px;">')
    .replace(/<(ol|ul)>/g, '<$1 style="margin:0 0 16px;padding-left:22px;">')
    .replace(/<li>/g, '<li style="margin:0 0 6px;">');
}

export function emailLayout(bodyHtml: string, opts: { unsubscribeUrl?: string } = {}) {
  const year = new Date().getFullYear();
  return emailCard(`
      <tr><td style="padding:8px;border-bottom:1px solid ${LINE};">${emailLogo()}</td></tr>
      <tr><td style="padding:28px 24px 12px;${EMAIL_TEXT}word-break:break-word;">
        ${withLinkStyles(withEmailSpacing(bodyHtml), C.violet.DEFAULT)}
      </td></tr>
      ${emailFooter(`
        <div>&copy; ${year} ${BRAND_NAME}. ${BRAND_TAGLINE}. All rights reserved.</div>
        <div style="margin-top:6px;">Email: <a href="mailto:gil@fastmatch.com.au" style="${EMAIL_FOOTER_LINK}">gil@fastmatch.com.au</a></div>
        ${
          opts.unsubscribeUrl
            ? `<div style="margin-top:6px;">Unsubscribe: <a href="${opts.unsubscribeUrl}" style="${EMAIL_FOOTER_LINK}">${opts.unsubscribeUrl}</a></div>`
            : ''
        }
      `)}`);
}

import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { emailButton, emailLayout, emailLogo, emailPanel } from '@/lib/emails/layout';
import { renderCampaignEmailHtml } from '@/lib/emails/campaignEmail';

/**
 * The emails and blasts in the website's look (the user, 30 Dec 2026), with
 * its red main button and its logo of 31 Dec 2026. Their words are the same as
 * before: only the look changed.
 */
const root = process.cwd();
const png = (file: string) => {
  const bytes = fs.readFileSync(path.join(root, 'public', file));
  expect(bytes.subarray(1, 4).toString(), file).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

describe('the logo in the emails', () => {
  it('is a picture that exists, in its own proportions, with the tagline in its alt text', () => {
    const [, src, width, height, alt] = /src="([^"]*)" width="(\d+)" height="(\d+)" alt="([^"]*)"/.exec(emailLogo())!;
    const file = png(new URL(src, 'https://fastmatch.test').pathname);
    expect(file.width / file.height).toBeCloseTo(Number(width) / Number(height), 1);
    expect(file.width).toBeGreaterThanOrEqual(2 * Number(width)); // sharp on a phone
    expect(alt).toBe('fastmatch, Connecting People Face to Face');
  });

  it('the picture that emails sent before 30 December ask for is still there', () => {
    expect(png('logo.png').width).toBeGreaterThan(0);
  });
});

describe('the look of the emails', () => {
  const emails = [
    emailLayout(`<h1>Hi</h1><p>One <a href="https://x.test">two</a></p>${emailPanel('<strong>Three</strong>', 'ticket')}${emailButton('https://x.test/b', 'Four')}`),
    renderCampaignEmailHtml({ heading: 'Hi', freeText: 'Text', eventDetailsText: 'When: now', photoUrl: 'https://x.test/p.jpg', venueLogoUrl: 'https://x.test/l.jpg', unsubscribeUrl: 'https://x.test/u' }),
  ];

  it('no words smaller than 16px, as on the site', () => {
    for (const html of emails) expect([...html.matchAll(/font-size:(\d+)/g)].map((m) => Number(m[1])).filter((n) => n < 16)).toEqual([]);
  });

  it('a link without a colour of its own is violet, a button is a red pill, and both keep their address', () => {
    expect(emails[0]).toContain('<a href="https://x.test" style="color:#5B1A99;text-decoration:underline;">two</a>');
    expect(emails[0]).toMatch(/bgcolor="#D6293F" style="background-color:#D6293F;border-radius:999px;[^"]*"><a href="https:\/\/x\.test\/b" style="[^"]*color:#ffffff;text-decoration:none;[^"]*">Four<\/a>/);
    expect(emails[1]).toMatch(/background-color:#D6293F;[^"]*"><a href="[^"]*\/events" style="[^"]*">Book Now<\/a>/);
  });

  it('none of the old colours is left in a template', () => {
    const dir = path.join(root, 'src/lib/emails');
    for (const file of fs.readdirSync(dir)) {
      expect(fs.readFileSync(path.join(dir, file), 'utf8'), file).not.toMatch(/#(3D1E6D|2E1558|A4CE39|7A9A2E|D98A1E|E1382E|F1E9F8|2B2630)\b/i);
    }
  });
});

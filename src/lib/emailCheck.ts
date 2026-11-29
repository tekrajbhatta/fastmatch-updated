/**
 * Reading an email check's results (DeBounce's CSV: EMAIL, RESULT, REASON, …)
 * for src/scripts/importEmailCheck.ts, and what each result means for blasts.
 *
 * 29 Nov 2026: every member's address (49,423) was checked by DeBounce, after
 * about a third of the old addresses bounced in the first blasts. Its
 * "Invalid" verdicts were never wrong where we could tell: none of the
 * addresses Mailgun had delivered to, or that members had used to choose a
 * password, were called "Bounce". So:
 *   - Invalid (Bounce, Disposable, Spamtrap) → marked bounced: out of email
 *     blasts, as for an address that bounced (booking emails still go);
 *   - Unknown / Risky (it couldn't tell: every BigPond address, and servers
 *     that accept anything) → held back from email blasts for now;
 *   - Safe to Send → nothing held back.
 *
 * No Prisma import: pure, so it's tested directly.
 */

export type CheckAction = 'bounce' | 'hold' | 'safe';
export interface CheckRow { email: string; result: string; reason: string }

/** What a result means for blasts, or null for one we don't know (left alone). */
export function actionFor(result: string): CheckAction | null {
  const r = result.trim().toLowerCase();
  if (r === 'invalid') return 'bounce';
  if (r === 'unknown' || r === 'risky') return 'hold';
  if (r === 'safe to send') return 'safe';
  return null;
}

/** "Unknown: Unreachable (DeBounce, Nov 2026)": what the admin's member page shows. */
export function checkText(row: CheckRow, label: string): string {
  return `${row.result.trim()}: ${row.reason.trim() || 'no reason given'} (${label})`.slice(0, 191);
}

/** The bounce reason for an invalid address: "Email check (DeBounce, Nov 2026): Bounce". */
export function bounceReasonFor(row: CheckRow, label: string): string {
  return `Email check (${label}): ${row.reason.trim() || row.result.trim()}`.slice(0, 190);
}

/** CSV text to rows of fields (quoted fields may hold commas, quotes as "" and line breaks). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== '')) rows.push(row);
  return rows;
}

/**
 * DeBounce's results file as rows. The columns are found by name (EMAIL,
 * RESULT, REASON), so their order doesn't matter; null if they're missing.
 * Rows without an address are counted as bad.
 */
export function readCheckResults(text: string): { rows: CheckRow[]; bad: number } | null {
  const [header, ...lines] = parseCsv(text);
  if (!header) return null;
  const col = (name: string) => header.findIndex((h) => h.trim().toLowerCase() === name);
  const [e, r, why] = [col('email'), col('result'), col('reason')];
  if (e < 0 || r < 0) return null;
  const rows: CheckRow[] = [];
  let bad = 0;
  for (const l of lines) {
    const email = (l[e] ?? '').trim().toLowerCase();
    if (!email.includes('@')) { bad++; continue; }
    rows.push({ email, result: (l[r] ?? '').trim(), reason: why >= 0 ? (l[why] ?? '').trim() : '' });
  }
  return { rows, bad };
}

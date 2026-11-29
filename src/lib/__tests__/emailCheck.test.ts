import { describe, it, expect } from 'vitest';
import { readCheckResults, actionFor, checkText, bounceReasonFor, parseCsv } from '@/lib/emailCheck';

/**
 * The email check (DeBounce, 29 Nov 2026): invalid addresses are marked
 * bounced, ones it couldn't confirm are held back from blasts, and safe ones
 * are left to get them.
 */
describe('reading DeBounce\'s results', () => {
  const file = '﻿EMAIL,RESULT,REASON,"STATUS CODE",ROLE,FREE,DOMAIN\r\n'
    + 'Olivia@Example.com,Safe to Send,Deliverable,5,No,Yes,example.com\r\n'
    + 'dead@yahoo.com,Invalid,Bounce,6,No,Yes,yahoo.com\r\n'
    + 'info@company.com.au,Invalid,"Bounce, Role","8,6",Yes,No,company.com.au\r\n'
    + 'someone@bigpond.com,Unknown,Unreachable,7,No,Yes,bigpond.com\r\n'
    + 'hr@corp.com,Risky,"Accept All, Role","8,4",Yes,No,corp.com\r\n'
    + 'not-an-address,Invalid,Syntax,1,No,No,\r\n';

  it('finds the columns by name, keeps quoted commas, and lower-cases the address', () => {
    const read = readCheckResults(file)!;
    expect(read.bad).toBe(1);
    expect(read.rows).toEqual([
      { email: 'olivia@example.com', result: 'Safe to Send', reason: 'Deliverable' },
      { email: 'dead@yahoo.com', result: 'Invalid', reason: 'Bounce' },
      { email: 'info@company.com.au', result: 'Invalid', reason: 'Bounce, Role' },
      { email: 'someone@bigpond.com', result: 'Unknown', reason: 'Unreachable' },
      { email: 'hr@corp.com', result: 'Risky', reason: 'Accept All, Role' },
    ]);
  });

  it('refuses a file without the EMAIL and RESULT columns', () => {
    expect(readCheckResults('address,code\nx@y.com,550\n')).toBeNull();
    expect(readCheckResults('')).toBeNull();
  });

  it('reads quotes inside quotes and line breaks inside a field', () => {
    expect(parseCsv('a,"b ""c"" d","e\nf"\n')).toEqual([['a', 'b "c" d', 'e\nf']]);
  });
});

describe('what each result means', () => {
  it('Invalid is bounced, Unknown and Risky are held back, Safe to Send is safe', () => {
    expect(actionFor('Invalid')).toBe('bounce');
    expect(actionFor('Unknown')).toBe('hold');
    expect(actionFor('Risky')).toBe('hold');
    expect(actionFor('Safe to Send')).toBe('safe');
    expect(actionFor('Something new')).toBeNull();
  });

  it('says what the check found, for the admin and as the bounce reason', () => {
    const row = { email: 'x@y.com', result: 'Unknown', reason: 'Unreachable' };
    expect(checkText(row, 'DeBounce, Nov 2026')).toBe('Unknown: Unreachable (DeBounce, Nov 2026)');
    expect(bounceReasonFor({ ...row, result: 'Invalid', reason: 'Bounce' }, 'DeBounce, Nov 2026')).toBe('Email check (DeBounce, Nov 2026): Bounce');
  });
});

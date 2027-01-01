import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import { GROUP_DISCOUNT_PER_FRIEND, MAX_FRIENDS_PER_GENDER } from '@/lib/bookingPrice';

vi.mock('@/lib/prisma', () => ({ prisma: { event: { findMany: async () => [] } } }));

const source = (file: string) => readFileSync(path.resolve(__dirname, '../..', file), 'utf8').replace(/&apos;/g, "'").replace(/\s+/g, ' ');

/** How speed dating works, Over 40s & 50s and About (Dec 2026): their words are typed, so they must keep up with the code. */
describe('the content pages', () => {
  it('are in the sitemap', async () => {
    process.env.APP_URL = 'https://fastmatch.com.au';
    const { default: sitemap } = await import('@/app/sitemap');
    const urls = (await sitemap()).map((p) => p.url);
    for (const p of ['/how-speed-dating-works', '/speed-dating-over-40s-sydney', '/about']) expect(urls).toContain(`https://fastmatch.com.au${p}`);
  });

  it('say what the code does', () => {
    const inWords = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
    const most = inWords[MAX_FRIENDS_PER_GENDER];
    expect(source('components/site/answers.tsx')).toContain(`get $${GROUP_DISCOUNT_PER_FRIEND} off for each one, up to ${most} women and ${most} men`);
    const months = /HISTORY_MONTHS = (\d+)/.exec(source('app/api/matches/route.ts'))?.[1];
    expect(source('app/how-speed-dating-works/page.tsx').replace(/<\/?strong[^>]*>/g, '')).toContain(`My Match History page for ${months} months`);
  });

  it('give the same refund rules as the Terms', () => {
    const terms = source('app/terms/page.tsx');
    const answers = source('components/site/answers.tsx');
    for (const [inTerms, inAnswer] of [
      ['at least 7 days notice', 'at least 7 days before the event'],
      ['An administration fee of $5', 'less a $5 administration fee'],
      ['by 48 hours prior to the event', 'up to 48 hours before the start'],
      ['a refund can take 5 to 10 business days to show', 'It can take 5 to 10 business days to show'],
    ]) {
      expect(terms).toContain(inTerms);
      expect(answers).toContain(inAnswer);
    }
  });

  it('never say how many people come, or what we can\'t prove', () => {
    for (const file of ['app/how-speed-dating-works/page.tsx', 'app/speed-dating-over-40s-sydney/page.tsx', 'app/about/page.tsx', 'components/site/answers.tsx']) {
      expect(source(file), file).not.toMatch(/up to 12|original|pioneer|since 1999|Fast Date|Fast Match/i);
    }
  });

  it('have a video (the homepage too) with all its files, and its voice says none of that either', () => {
    const files = /FILES = '([^']+)'/.exec(source('components/site/Video.tsx'))?.[1];
    const file = (end: string) => path.resolve(__dirname, `../../../public${files}${end}`);
    for (const end of ['-1080p.mp4', '-720p.mp4', '.svg', '.vtt']) expect(existsSync(file(end)), `${files}${end}`).toBe(true);
    // The captions are what the voice says. Only their words: a sentence can go on in the next caption.
    const voice = readFileSync(file('.vtt'), 'utf8').replace(/^(WEBVTT|\d+|.* --> .*)$/gm, '').replace(/\s+/g, ' ');
    expect(voice).toContain('FastMatch speed dating, that’s where. Chat, laugh, drink');
    expect(voice).not.toMatch(/up to (12|twelve)|(6|six) minutes|original|pioneer|since 1999/i);
  });
});

import { createElement } from 'react';
import { describe, it, expect } from 'vitest';
import { faqJsonLd } from '@/lib/faqJsonLd';

/** The questions and answers on How speed dating works, for search engines: the words on the page, without the links. */
describe('the questions for search engines', () => {
  const text = (answer: Parameters<typeof faqJsonLd>[0][number]['answer']) => faqJsonLd([{ question: 'Q?', answer }]).mainEntity[0].acceptedAnswer.text;

  it('are questions with one answer each', () => {
    expect(faqJsonLd([{ question: 'Can I come on my own?', answer: 'Yes.' }])).toEqual({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Can I come on my own?', acceptedAnswer: { '@type': 'Answer', text: 'Yes.' } }],
    });
  });

  it('keep the words of a link, in one line', () => {
    expect(text(createElement('p', null, 'If not,\n  ', createElement('a', { href: '/contact' }, 'contact us'), ' before you ', false, null, 'book.'))).toBe('If not, contact us before you book.');
  });
});

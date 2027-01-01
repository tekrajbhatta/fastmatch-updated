import { isValidElement, type ReactNode } from 'react';

/** An answer's words without its links: what a reader sees, as one line. */
function plainText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(plainText).join('');
  return isValidElement<{ children?: ReactNode }>(node) ? plainText(node.props.children) : '';
}

/**
 * "FAQPage" for search engines: a page's questions and answers, word for word
 * as on the page. Google stopped showing these in May 2026 and doesn't need
 * them for its AI answers, but they do no harm there, and Microsoft says such
 * details help Copilot read a page. Only on How speed dating works, which has
 * every question: the other pages repeat some of them.
 */
export function faqJsonLd(items: { question: string; answer: ReactNode }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ question, answer }) => ({
      '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: plainText(answer).replace(/\s+/g, ' ').trim() },
    })),
  };
}

import { DonePage } from '@/components/site/layout';
import { Button, linkClass } from '@/components/site/button';

/**
 * What shows in place of a page that broke: see PageErrorBoundary.tsx, and
 * global-error.tsx for when the whole site did. Both ways on are full page
 * loads: drawing the same broken answer again wouldn't help, and an ordinary
 * link to the page they're already on does nothing.
 */
export default function ErrorPage() {
  return (
    <DonePage problem title="Something went wrong" text="Sorry, this page didn't load properly. Please try again in a moment.">
      <Button type="button" onClick={() => window.location.reload()} block>Try again</Button>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className={`${linkClass} tap-room self-center text-base`}>Go to the home page</a>
    </DonePage>
  );
}

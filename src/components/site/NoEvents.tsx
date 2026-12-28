import { ButtonLink } from '@/components/site/button';
import { NothingHere } from '@/components/site/layout';

/** In place of the event cards while no event is listed: the homepage, and Upcoming Events for visitors. */
export default function NoEvents({ isLoggedIn, title = 'There are no events listed right now.' }: { isLoggedIn: boolean; title?: string }) {
  return (
    <NothingHere
      title={title}
      action={!isLoggedIn && <ButtonLink href="/register" size="section">Sign up for free</ButtonLink>}
    >
      {isLoggedIn ? 'Check back soon.' : "Sign up free and tick the box for event news, and we'll tell you when new dates are added."}
    </NothingHere>
  );
}

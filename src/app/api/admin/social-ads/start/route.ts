import { NextRequest, NextResponse } from 'next/server';
import { requireStaff, notAuthorized, notFound } from '@/lib/staff';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { adEvent } from '@/lib/socialAdAccess';
import { adWhen, eventAdName, EXAMPLE_WORDS, newEventDesign } from '@/lib/socialAd';

// GET /api/admin/social-ads/start?event=<id> — what the Ad Maker opens with
// for a new ad: filled in from the event, or (no event) `design: null`, its
// own general starting point. Nothing is saved until Save is pressed.
export const GET = withErrorHandling(async (req: NextRequest) => {
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const id = req.nextUrl.searchParams.get('event');
  if (!id) return NextResponse.json({ id: null, name: '', event: null, design: null, auto: EXAMPLE_WORDS });
  const event = await adEvent(staff, id);
  if (!event) return notFound('Event not found');
  const design = newEventDesign(event);
  return NextResponse.json({
    id: null, name: eventAdName(event), design, auto: design.auto,
    event: { id: event.id, text: `${eventAdName(event)}, ${adWhen(event.startsAt, event.city.name)}` },
  });
});

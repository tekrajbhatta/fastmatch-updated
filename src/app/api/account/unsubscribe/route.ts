import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionMember } from '@/lib/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

// POST /api/account/unsubscribe — "Unsubscribe from event news and offers"
// on My account, and the opt-out page for a member who's signed in. Same
// effect as the emailed unsubscribe link (turns off marketingOptIn only —
// booking/event confirmations still send, the user, 6 Oct).
export const POST = withErrorHandling(async (req: NextRequest) => {
  const member = await getSessionMember(req);
  if (!member) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  // Only if they were getting them: that's when it's a change of their own
  // details (profileUpdatedAt, src/lib/memberActivity.ts). Already off: nothing to do.
  await prisma.member.updateMany({ where: { id: member.id, marketingOptIn: true }, data: { marketingOptIn: false, profileUpdatedAt: new Date() } });
  return NextResponse.json({ ok: true });
});

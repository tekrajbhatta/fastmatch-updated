import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { buildMemberWhere, MemberFilter } from '@/lib/memberFilter';
import { memberFilterFromParams } from '@/lib/memberFilterParams';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { csvCell } from '@/lib/csv';
import { withMobileMatches } from '@/lib/memberSearch';
import { EVENT_TIME_ZONE } from '@/lib/datetime';
import { dateIn } from '@/lib/zonedTime';
import { memberSortFromParams, memberOrderBy, activityTimeCsv } from '@/lib/memberSort';

// GET /api/admin/members/export — CSV of the currently filtered member set,
// same filter params as GET /api/admin/members (search/gender/cityId/ageMin/
// ageMax), just no pagination — exports everything that matches.
export const GET = withErrorHandling(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

  const params = req.nextUrl.searchParams;
  // Same parsing as the members screen and its blast page — see memberFilterFromParams.
  const filter: MemberFilter = await withMobileMatches(memberFilterFromParams(params));
  const where = buildMemberWhere(filter);

  const members = await prisma.member.findMany({
    where,
    include: { city: true },
    // In the order the list on screen is sorted.
    orderBy: memberOrderBy(memberSortFromParams(params)),
  });

  // Last login and Profile updated: date and time on Sydney's clock, empty for never.
  const header = 'Name,Email,Gender,City,Mobile,Date of Birth,Registered,Last Login,Profile Updated\n';
  const rows = members
    .map((m) =>
      // Date of birth is a calendar date, saved as such. "Registered" is the
      // day the account was made on Sydney's calendar (FastMatch's own), not
      // UTC's: an early-morning sign-up used to show as the day before.
      [m.name, m.email, m.gender, m.city?.name ?? '', m.mobile, m.dateOfBirth.toISOString().slice(0, 10), dateIn(m.createdAt, EVENT_TIME_ZONE),
        activityTimeCsv(m.lastLoginAt, EVENT_TIME_ZONE), activityTimeCsv(m.profileUpdatedAt, EVENT_TIME_ZONE)]
        .map(csvCell)
        .join(',')
    )
    .join('\n');

  return new NextResponse(header + rows, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="members-${dateIn(new Date(), EVENT_TIME_ZONE)}.csv"`,
    },
  });
});

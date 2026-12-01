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
/**
 * Members read per query while exporting (their details; the ids come first,
 * all at once). Measured at 200,000 members: 5,000 a query takes about 13 s
 * in all and stays under half a gigabyte; reading everything at once took
 * nearly 2 GB.
 */
const EXPORT_BATCH = 5000;

export const GET = withErrorHandling(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

  const params = req.nextUrl.searchParams;
  // Same parsing as the members screen and its blast page — see memberFilterFromParams.
  const filter: MemberFilter = await withMobileMatches(memberFilterFromParams(params));
  const where = buildMemberWhere(filter);

  // The list's members in its order (only their ids), then their details in
  // batches, written out as they come: a list of 200,000 never sits in the
  // server's memory at once, and only the columns written are read.
  const ids = (await prisma.member.findMany({ where, select: { id: true }, orderBy: memberOrderBy(memberSortFromParams(params)) })).map((m) => m.id);

  // Last login and Profile updated: date and time on Sydney's clock, empty for never.
  const header = 'Name,Email,Gender,City,Mobile,Date of Birth,Registered,Last Login,Profile Updated\n';
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(encoder.encode(header));
        let first = true;
        for (let i = 0; i < ids.length; i += EXPORT_BATCH) {
          const batch = ids.slice(i, i + EXPORT_BATCH);
          const rows = await prisma.member.findMany({
            where: { id: { in: batch } },
            select: { id: true, name: true, email: true, gender: true, mobile: true, dateOfBirth: true, createdAt: true, lastLoginAt: true, profileUpdatedAt: true, city: { select: { name: true } } },
          });
          const byId = new Map(rows.map((m) => [m.id, m]));
          let text = '';
          for (const id of batch) {
            const m = byId.get(id);
            if (!m) continue; // deleted while exporting
            // Date of birth is a calendar date, saved as such. "Registered" is the
            // day the account was made on Sydney's calendar (FastMatch's own), not
            // UTC's: an early-morning sign-up used to show as the day before.
            text += (first ? '' : '\n') + [m.name, m.email, m.gender, m.city?.name ?? '', m.mobile, m.dateOfBirth.toISOString().slice(0, 10), dateIn(m.createdAt, EVENT_TIME_ZONE),
              activityTimeCsv(m.lastLoginAt, EVENT_TIME_ZONE), activityTimeCsv(m.profileUpdatedAt, EVENT_TIME_ZONE)]
              .map(csvCell)
              .join(',');
            first = false;
          }
          if (text) controller.enqueue(encoder.encode(text));
        }
        controller.close();
      } catch (err) {
        console.error('Members export failed part-way', err);
        controller.error(err);
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="members-${dateIn(new Date(), EVENT_TIME_ZONE)}.csv"`,
    },
  });
});

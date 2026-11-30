import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';

/** The member page lists this many event views at most (the latest), and says how many more. */
const EVENT_VIEWS_SHOWN = 200;
import { withErrorHandling } from '@/lib/withErrorHandling';
import { nameProblemSentence } from '@/lib/personName';
import { isAustralianMobile, sameMobile, AU_MOBILE_MESSAGE } from '@/lib/mobile';
import { calculateAge } from '@/lib/age';
import { eventIdInLink, linkLabel } from '@/lib/campaigns/clickLabels';
import { timeZoneForCity } from '@/lib/timezone';

// GET /api/admin/members/:id — "click a member to view their details" on
// the real Members screen. Includes their booking and match history.
export const GET = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const params = await ctx.params;
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  // A franchisee's login isn't a member: it's changed on the Franchises page.
  if (await isFranchiseLogin(params.id)) return NextResponse.json({ error: ON_FRANCHISES_PAGE }, { status: 404 });

  const member = await prisma.member.findUniqueOrThrow({
    where: { id: params.id },
    include: {
      city: true,
      // bookedBy: for a friend's place, how the member who brought them paid
      // (the Stripe payment link shows only for a card payment on the site).
      bookings: {
        include: {
          event: { include: { venue: true, city: { select: { name: true } } } },
          bookedBy: { select: { paymentMethod: true, stripePaymentIntentId: true, confirmedAt: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      // Event pages they opened while logged in (src/lib/eventViews.ts), latest first.
      eventViews: {
        orderBy: { lastViewedAt: 'desc' },
        take: EVENT_VIEWS_SHOWN,
        include: { event: { select: { id: true, name: true, startsAt: true, venue: { select: { name: true, address: true } }, city: { select: { name: true } } } } },
      },
      // Links they clicked in blast emails (src/lib/blastLinks.ts), latest first.
      blastClicks: {
        orderBy: { lastClickedAt: 'desc' },
        take: EVENT_VIEWS_SHOWN,
        select: { linkId: true, clickCount: true, firstClickedAt: true, lastClickedAt: true, link: { select: { url: true, campaign: { select: { id: true, title: true } } } } },
      },
      _count: { select: { eventViews: true, blastClicks: true } },
    },
  });

  const matches = await prisma.match.findMany({
    where: { OR: [{ memberAId: params.id }, { memberBId: params.id }] },
  });

  // Never return the password hash or the pending SMS verification code to the admin UI
  const { passwordHash, mobileVerificationCode, blastClicks, ...safeMember } = member;

  // Each clicked link named as on the blast's Clicks tab: an event page by the event.
  const eventIds = [...new Set(blastClicks.map((c) => eventIdInLink(c.link.url)).filter((e): e is string => !!e))];
  const events = eventIds.length
    ? await prisma.event.findMany({ where: { id: { in: eventIds } }, select: { id: true, name: true, startsAt: true, city: { select: { name: true } } } })
    : [];
  const eventById = new Map(events.map((e) => [e.id, {
    name: e.name,
    date: e.startsAt.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: timeZoneForCity(e.city?.name) }),
  }]));
  const clicks = blastClicks.map((c) => {
    const eventId = eventIdInLink(c.link.url);
    return {
      linkId: c.linkId, clickCount: c.clickCount, firstClickedAt: c.firstClickedAt, lastClickedAt: c.lastClickedAt,
      blast: c.link.campaign, link: linkLabel(c.link.url, eventId ? eventById.get(eventId) : null),
    };
  });

  return NextResponse.json({ ...safeMember, blastClicks: clicks, matches });
});

const ON_FRANCHISES_PAGE = 'This is a franchisee’s login, not a member: change it on the Franchises page.';
const isFranchiseLogin = async (id: string) => !!(await prisma.member.findUnique({ where: { id }, select: { isFranchisee: true } }))?.isFranchisee;

const patchSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().max(254).email(),
  // Empty only for a member who has none yet (see below).
  mobile: z.string().max(30),
  gender: z.enum(['MALE', 'FEMALE']),
  dateOfBirth: z.string().max(30), // ISO date
  // Empty: no city (members imported from the old site may have none).
  cityId: z.string().max(100),
  // Gil (Q15): how we reach them and where their account stands, all
  // changeable here — all but admin access, which isn't offered at all.
  // Optional: left out, each stays as it is.
  contactMethod: z.enum(['EMAIL_AND_SMS', 'EMAIL', 'SMS', 'DO_NOT_CONTACT']).optional(),
  marketingOptIn: z.boolean().optional(),
  emailBounced: z.boolean().optional(),
  emailHeldBack: z.boolean().optional(),
  emailVerified: z.boolean().optional(),
  mobileVerified: z.boolean().optional(),
});

// PATCH /api/admin/members/:id — admin editing a member's details, e.g.
// fixing a typo'd email or a walk-in entered at the door with wrong details.
//
// Deliberately does NOT reset emailVerified/mobileVerified the way the
// member's own /api/account/profile route does. There, a self-service email
// change needs re-verification or someone could swap in an address they
// don't own while staying "verified". Here an admin is correcting data on
// someone's behalf, and silently un-verifying them would block them from
// booking with no explanation.
export const PATCH = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const params = await ctx.params;
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  // A franchisee's login isn't a member: it's changed on the Franchises page.
  if (await isFranchiseLogin(params.id)) return NextResponse.json({ error: ON_FRANCHISES_PAGE }, { status: 404 });

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Please check the details.' }, { status: 400 });
  const data = parsed.data;
  const nameIssue = nameProblemSentence(data.name, 'the member’s');
  if (nameIssue) return NextResponse.json({ error: nameIssue }, { status: 400 });

  const dob = new Date(data.dateOfBirth);
  if (Number.isNaN(dob.getTime())) {
    return NextResponse.json({ error: 'Please enter a valid date of birth.' }, { status: 400 });
  }
  // As when adding a member (src/lib/adminMember.ts): a mistyped year (2016)
  // used to save, and the member dropped out of age-filtered lists and blasts.
  if (calculateAge(dob) < 18) {
    return NextResponse.json({ error: 'Members must be at least 18 years old. Please check the date of birth.' }, { status: 400 });
  }

  // email is @unique — check first so this surfaces as a clear 409 rather
  // than a raw Prisma constraint violation.
  const clash = await prisma.member.findUnique({ where: { email: data.email } });
  if (clash && clash.id !== params.id) {
    return NextResponse.json({ error: 'That email is already in use by another member.' }, { status: 409 });
  }

  const cityId = data.cityId.trim() || null;
  if (cityId && !(await prisma.city.findUnique({ where: { id: cityId }, select: { id: true } }))) {
    return NextResponse.json({ error: 'Please select a valid city.' }, { status: 400 });
  }

  // A changed number must be an Australian mobile (Gil, Q21); one already
  // saved is left alone, whatever it is. A mobile can't be removed, but a
  // member imported without one can be saved without one until it's added.
  const current = await prisma.member.findUniqueOrThrow({ where: { id: params.id }, select: { mobile: true, email: true } });
  const typedMobile = data.mobile.trim();
  if (!typedMobile && current.mobile.trim()) {
    return NextResponse.json({ error: 'Please enter a mobile number.' }, { status: 400 });
  }
  // Still none (left empty, with none saved), or the saved number however
  // it's written: unchanged, and kept exactly as saved. Anything else is a
  // new number: an Australian mobile, saved as typed.
  const mobileChanged = typedMobile !== '' && !sameMobile(current.mobile, typedMobile);
  if (mobileChanged && !isAustralianMobile(typedMobile)) {
    return NextResponse.json({ error: AU_MOBILE_MESSAGE }, { status: 400 });
  }

  const flags = {
    ...(data.contactMethod ? { contactMethod: data.contactMethod } : {}),
    ...(data.marketingOptIn !== undefined ? { marketingOptIn: data.marketingOptIn } : {}),
    // Unticking "Email bounced" starts emailing them again; the old reason goes with it.
    ...(data.emailBounced !== undefined ? { emailBounced: data.emailBounced, ...(data.emailBounced ? {} : { bounceReason: null }) } : {}),
    ...(data.emailHeldBack !== undefined ? { emailHeldBack: data.emailHeldBack } : {}),
    // A new address: what the email check said was about the old one.
    ...(data.email.trim().toLowerCase() !== current.email.trim().toLowerCase() ? { emailHeldBack: false, emailCheck: null } : {}),
    ...(data.emailVerified !== undefined ? { emailVerified: data.emailVerified } : {}),
    ...(data.mobileVerified !== undefined ? { mobileVerified: data.mobileVerified } : {}),
  };
  const updated = await prisma.member.update({
    where: { id: params.id },
    data: { name: data.name, email: data.email, mobile: mobileChanged ? typedMobile : current.mobile, gender: data.gender, dateOfBirth: dob, cityId, ...flags },
  });

  const { passwordHash, mobileVerificationCode, ...safe } = updated;
  return NextResponse.json(safe);
});

// DELETE /api/admin/members/:id — permanently removes a member.
//
// None of Member's foreign keys cascade (Booking.memberId, Rating.raterId /
// ratedMemberId, Match.memberAId / memberBId are all RESTRICT), so the child
// rows have to go first or the delete fails outright. All of it runs in one
// transaction so a partial failure can't strand orphaned rows.
//
// This is destructive and irreversible: deleting a member who has attended
// paid events also removes those Booking rows, which revenue reports are
// computed from. The UI states exactly what will be removed before asking
// for confirmation.
export const DELETE = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const params = await ctx.params;
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

  const member = await prisma.member.findUniqueOrThrow({ where: { id: params.id } });
  if (member.isFranchisee) return NextResponse.json({ error: ON_FRANCHISES_PAGE }, { status: 404 });

  // Guard against an admin deleting their own login, or another admin's —
  // there is no UI to recreate one, so this would lock people out for good.
  if (member.isAdmin) {
    return NextResponse.json({ error: 'Admin accounts cannot be deleted from here.' }, { status: 403 });
  }

  // The member delete belongs INSIDE the transaction with the children — if
  // it were a separate call and failed, the history would already be gone.
  const [bookings, ratings, matches] = await prisma.$transaction([
    prisma.booking.deleteMany({ where: { memberId: member.id } }),
    prisma.rating.deleteMany({ where: { OR: [{ raterId: member.id }, { ratedMemberId: member.id }] } }),
    prisma.match.deleteMany({ where: { OR: [{ memberAId: member.id }, { memberBId: member.id }] } }),
    prisma.member.delete({ where: { id: member.id } }),
  ]);

  return NextResponse.json({
    ok: true,
    deleted: { bookings: bookings.count, ratings: ratings.count, matches: matches.count },
  });
});

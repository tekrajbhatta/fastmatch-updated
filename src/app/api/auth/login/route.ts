import { NextRequest, NextResponse, after } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { signSession, SESSION_COOKIE_OPTIONS, DEVICE_COOKIE, deviceKnowsMember, rememberDevice } from '@/lib/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { clientIp, clearLoginLock, hitRateLimit, isRateLimited, LIMITS, loginKeys, rateKey } from '@/lib/rateLimit';
import { unfinishedSteps } from '@/lib/accountSetup';
import { franchiseLockedReason } from '@/lib/franchise';
import { emailWelcomeLinkOnLogin } from '@/lib/welcomeLink';
import { passwordToCheck, TYPED_PASSWORD_MAX } from '@/lib/tokens';

// Anything past these gets the usual "Invalid email or password". The
// password limit is far above any real one: a long password that worked
// before still works (see passwordToCheck).
const bodySchema = z.object({
  email: z.string().max(254).email(),
  password: z.string().min(1).max(TYPED_PASSWORD_MAX),
});

// The password check is deliberately slow (about a quarter of a second), and
// it used to be skipped for an address that isn't a member's — so the reply
// came back faster, and timing it told whether someone is on FastMatch. Now an
// unknown address is checked against this throwaway hash instead (same cost
// as every real one), made on first use rather than at module scope.
let throwawayHash: Promise<string> | null = null;
const timingHash = () => (throwawayHash ??= bcrypt.hash(crypto.randomBytes(16).toString('hex'), 12));
const isBcryptHash = (h: string) => /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(h);

export const POST = withErrorHandling(async (req: NextRequest) => {
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 400 });
  }

  // Failed attempts are counted per account from this address, per account
  // from anywhere (a higher cap), and per address; past a limit, it waits out
  // the window (even with the right password), which stops passwords being
  // guessed. Per account AND address, so a stranger typing wrong passwords
  // elsewhere doesn't lock the member out. A successful login, or a password
  // reset, clears the account's counts.
  const ip = clientIp(req);
  const { emailKey, emailIpKey } = loginKeys(parsed.data.email, ip);
  const ipKey = rateKey('login-ip', ip);
  const tooMany = () => NextResponse.json(
    { error: 'Too many attempts. Please wait 15 minutes and try again, or use "Forgot password?".' },
    { status: 429 },
  );
  if (await isRateLimited(ipKey, LIMITS.loginIp.limit)) return tooMany();
  // Every attempt from this address, counted before the slow password check:
  // the count above only goes up AFTER a failed check, so a burst of requests
  // sent at once (each with a different email) all got checked before any
  // was counted, keeping the server busy for minutes.
  if (!(await hitRateLimit(rateKey('login-ip-all', ip), LIMITS.loginIpAll.limit, LIMITS.loginIpAll.windowMs)).allowed) return tooMany();
  // Each attempt on the account is counted BEFORE the (slow) password check,
  // so a burst of guesses sent at once can't all be checked before any is
  // counted (a successful login clears these counts again).
  if (!(await hitRateLimit(emailIpKey, LIMITS.loginEmailIp.limit, LIMITS.loginEmailIp.windowMs)).allowed) return tooMany();

  const member = await prisma.member.findUnique({ where: { email: parsed.data.email } });

  // The account's cap from ANY address, also before the password check. A
  // browser that has logged in to this account before (fm_device, see
  // src/lib/auth.ts) is let past it, so strangers typing wrong passwords for
  // someone's email from many addresses can't lock the owner out. Every other
  // limit above still applies to it. An unknown address does the same work
  // as a member's without that cookie (a look-up, then the count), so this
  // tells nobody whether an address is a member's.
  const knownDevice = !!member && deviceKnowsMember(req.cookies.get(DEVICE_COOKIE)?.value, member.id);
  if (!knownDevice && !(await hitRateLimit(emailKey, LIMITS.loginEmail.limit, LIMITS.loginEmail.windowMs)).allowed) return tooMany();

  // Same error message whether the email doesn't exist or the password is
  // wrong — don't reveal which one, so this can't be used to enumerate emails.
  // (The address counts only failures: a venue's shared wifi sees many
  // members log in on the night.)
  const invalid = async () => {
    await hitRateLimit(ipKey, LIMITS.loginIp.limit, LIMITS.loginIp.windowMs);
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  };

  const realHash = member && isBcryptHash(member.passwordHash) ? member.passwordHash : null;
  const ok = (await bcrypt.compare(passwordToCheck(parsed.data.password), realHash ?? (await timingHash()))) && realHash !== null;
  if (!member) return invalid();
  if (!ok) {
    // Someone a friend booked in (or invited) has no password yet, so none
    // can be right: quietly email them a fresh link to set one. The reply is
    // the same as for any wrong password (the page adds a general "Booked in
    // by a friend?" line for everyone), and the email goes after it, so
    // neither says whether the account exists.
    if (member.awaitingPasswordSetup) after(() => emailWelcomeLinkOnLogin(member));
    return invalid();
  }
  await clearLoginLock(parsed.data.email, ip);

  // A franchisee outside their agreement's dates (Gil, 15 Nov): told why,
  // only once the password was right, and not logged in.
  const locked = franchiseLockedReason(member);
  if (locked) return NextResponse.json({ error: locked }, { status: 403 });

  // Last login, for the admin (src/lib/memberActivity.ts). Never in the way
  // of logging in: a failure here is only logged.
  await prisma.member.update({ where: { id: member.id }, data: { lastLoginAt: new Date() } })
    .catch((err) => console.error('Login: could not record the time', err));

  const token = signSession(member);
  // Something still to do before they can book (email or mobile unconfirmed,
  // terms not accepted), or a password the admin set that they haven't yet
  // kept or replaced: the page takes them to "Finish setting up your account".
  // Not for staff: Gil, or a franchisee (whose login Gil set up).
  const isStaff = member.isAdmin || member.isFranchisee;
  const unfinished = !isStaff && (unfinishedSteps(member).length > 0 || member.passwordSetByAdmin);
  const res = NextResponse.json({ id: member.id, name: member.name, isAdmin: member.isAdmin, isStaff, unfinished });
  res.cookies.set('fm_session', token, SESSION_COOKIE_OPTIONS);
  rememberDevice(res, req, member.id);
  return res;
});

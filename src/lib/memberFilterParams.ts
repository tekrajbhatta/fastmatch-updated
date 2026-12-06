/**
 * The Members screen's filter as URL query params — read and written in one
 * place, so the member list, its CSV export and "Click here to blast these
 * filtered members" can never disagree about who is in the filtered set.
 *
 * No Prisma import: this runs in the browser too.
 */
export interface MembersScreenFilter {
  search?: string; // name, email or mobile
  gender?: 'MALE' | 'FEMALE';
  cityId?: string;
  ageMin?: number;
  ageMax?: number;
  // Clicked a link in a blast's emails: that blast's id, or "any" (Gil's alone:
  // a franchisee's list ignores it).
  clickedBlast?: string;
  // Joined (Member.createdAt) from / to: whole days in Sydney, "YYYY-MM-DD"
  // (Gil, Dec 2026: everyone who registered since his ads started).
  joinedFrom?: string;
  joinedTo?: string;
}

/** A real calendar day, "YYYY-MM-DD", or nothing. */
export function joinedDayParam(v: unknown): string | undefined {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : undefined;
}

/**
 * The joined days in order, each a real day or undefined: "from" after "to"
 * (typed the wrong way round) is read as the same range, not as nobody.
 */
export function joinedDays(from: unknown, to: unknown): [string | undefined, string | undefined] {
  const a = joinedDayParam(from);
  const b = joinedDayParam(to);
  return a && b && a > b ? [b, a] : [a, b];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-01" → "1 Dec 2026" (a calendar day, so no time zone involved). */
export function dayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "any" (also the "1" of earlier links), a blast's id, or nothing. */
function clickedBlastParam(v: string | null): string | undefined {
  if (v === '1' || v === 'any') return 'any';
  return v && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : undefined;
}

const toAge = (v: string | null) => {
  if (v == null || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
};

export function memberFilterFromParams(params: URLSearchParams): MembersScreenFilter {
  const gender = params.get('gender');
  return {
    search: params.get('search')?.trim() || undefined,
    gender: gender === 'MALE' || gender === 'FEMALE' ? gender : undefined,
    cityId: params.get('cityId') || undefined,
    ageMin: toAge(params.get('ageMin')),
    ageMax: toAge(params.get('ageMax')),
    clickedBlast: clickedBlastParam(params.get('clickedBlast')),
    joinedFrom: joinedDayParam(params.get('joinedFrom')),
    joinedTo: joinedDayParam(params.get('joinedTo')),
  };
}

export function memberFilterToParams(f: MembersScreenFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (f.search) params.set('search', f.search);
  if (f.gender) params.set('gender', f.gender);
  if (f.cityId) params.set('cityId', f.cityId);
  if (f.ageMin != null) params.set('ageMin', String(f.ageMin));
  if (f.ageMax != null) params.set('ageMax', String(f.ageMax));
  if (f.clickedBlast) params.set('clickedBlast', f.clickedBlast);
  if (f.joinedFrom) params.set('joinedFrom', f.joinedFrom);
  if (f.joinedTo) params.set('joinedTo', f.joinedTo);
  return params;
}

/**
 * "First name like: Gil, Age: 20 to 60" — the old admin's "Filter currently
 * applied" line. Empty list = no filter (every member).
 */
export function describeMemberFilter(f: MembersScreenFilter, cityName?: string, blastTitle?: string): string[] {
  const parts: string[] = [];
  if (f.search) parts.push(`Name, email or mobile contains “${f.search}”`);
  if (f.gender) parts.push(f.gender === 'MALE' ? 'Men' : 'Women');
  if (f.ageMin != null && f.ageMax != null) parts.push(`Age ${f.ageMin} to ${f.ageMax}`);
  else if (f.ageMin != null) parts.push(`Age ${f.ageMin} and over`);
  else if (f.ageMax != null) parts.push(`Age up to ${f.ageMax}`);
  if (f.cityId) parts.push(`City: ${cityName ?? '…'}`);
  if (f.clickedBlast === 'any') parts.push('Clicked a link in any blast');
  else if (f.clickedBlast) parts.push(`Clicked a link in “${blastTitle ?? 'a chosen blast'}”`);
  const [from, to] = joinedDays(f.joinedFrom, f.joinedTo);
  if (from && to) parts.push(from === to ? `Joined on ${dayLabel(from)}` : `Joined ${dayLabel(from)} to ${dayLabel(to)}`);
  else if (from) parts.push(`Joined from ${dayLabel(from)}`);
  else if (to) parts.push(`Joined up to ${dayLabel(to)}`);
  return parts;
}

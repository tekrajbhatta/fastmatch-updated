'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { Field, Input, Select, Button, Card, CountPill, Figure, Loader, TableCard, TitleRow } from '@/components/ui';
import { ButtonLink, buttonClass, wordButtonClass } from '@/components/site/button';
import { FormError } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import { NETWORK_ERROR } from '@/lib/networkError';
import { memberFilterFromParams, memberFilterToParams, describeMemberFilter } from '@/lib/memberFilterParams';
import { calculateAge } from '@/lib/age';
import { countOf } from '@/lib/plural';
import { useIsPhone, useNarrowerThan } from '@/lib/useMediaQuery';
import { useStaff, useCityChoices } from '@/components/StaffContext';
import { memberSortFromParams, withMemberSort, nextMemberSort, activityTime, MEMBER_SORT_KEYS, MEMBER_SORT_LABELS, type MemberSort, type MemberSortKey } from '@/lib/memberSort';
import { EVENT_TIME_ZONE } from '@/lib/datetime';
import Pagination from '@/components/Pagination';
import { rememberMembersList, MEMBERS_LIST } from '@/lib/membersListReturn';

interface Member {
  id: string; name: string; email: string; mobile: string; city: { name: string }; gender: string; dateOfBirth: string; createdAt: string; _count: { bookings: number };
  // Gil's list only (src/lib/memberActivity.ts).
  lastLoginAt?: string | null; profileUpdatedAt?: string | null;
}

/** A blast whose emails have tracked links, for "Clicked a link in". */
interface ClickedBlast { id: string; title: string; lastSentAt: string | null; clickers: number }

/** The "Sort by" choices: the usual order, then each activity latest or earliest first. */
const SORT_CHOICES: { value: string; label: string; sort: MemberSort | null }[] = [
  { value: '', label: 'Newest members first', sort: null },
  ...MEMBER_SORT_KEYS.flatMap((by) => [
    { value: `${by}:desc`, label: `${MEMBER_SORT_LABELS[by]}, latest first`, sort: { by, dir: 'desc' as const } },
    { value: `${by}:asc`, label: `${MEMBER_SORT_LABELS[by]}, earliest first`, sort: { by, dir: 'asc' as const } },
  ]),
];
/** "1 Dec 2026": the Sydney day a member joined. */
const joinedDay = (at: string) => new Date(at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: EVENT_TIME_ZONE });

interface Totals { count: number; male: number; female: number; totalMatches: number; }
interface City { id: string; name: string; }

export default function AdminMembersPage() {
  const router = useRouter();
  const phone = useIsPhone();
  // The table's ten columns fit from here on; narrower, one card per member.
  const asCards = useNarrowerThan(1280);
  // A franchisee searches their locations' members (Gil's answer 3): no
  // member pages, adding, export or blasts, which stay Gil's.
  const { isAdmin } = useStaff();
  // On a phone the four extra filters fold away under "More filters", so the
  // list isn't a whole screen down; Search is always there.
  const [moreFilters, setMoreFilters] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  // True while a page of members is being fetched (first load and every re-filter).
  const [loadingMembers, setLoadingMembers] = useState(true);
  // The page that couldn't be had, to ask for again.
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const cityChoices = useCityChoices(cities);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  // Only the latest request's answer is shown: a quick second click mustn't
  // be overwritten by the first one's slower answer.
  const loadSeq = useRef(0);
  // The top of the list, scrolled to when another page is chosen at the bottom.
  const listTop = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState({ search: '', gender: '', cityId: '', ageMin: '', ageMax: '', clickedBlast: '', joinedFrom: '', joinedTo: '' });
  // "Clicked a link in": the blasts with tracked links, latest sent first (Gil's only).
  const [clickedBlasts, setClickedBlasts] = useState<ClickedBlast[]>([]);
  // The filter the list on screen was actually loaded with. Export and Blast
  // use THIS, not the boxes above — someone who edits a box without pressing
  // "Apply filters" must not export or blast a different set from the one
  // they're looking at.
  const [applied, setApplied] = useState('');

  // One place to build the query string, so the CSV export can never drift
  // out of sync with what's on screen — an export that silently ignored the
  // city filter would be worse than no export at all.
  function filterParams() {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.gender) params.set('gender', filters.gender);
    if (filters.cityId) params.set('cityId', filters.cityId);
    if (filters.ageMin) params.set('ageMin', filters.ageMin);
    if (filters.ageMax) params.set('ageMax', filters.ageMax);
    if (isAdmin && filters.clickedBlast) params.set('clickedBlast', filters.clickedBlast);
    if (filters.joinedFrom) params.set('joinedFrom', filters.joinedFrom);
    if (filters.joinedTo) params.set('joinedTo', filters.joinedTo);
    return params;
  }

  function loadMembers(pageNum: number, query: string, scrollToList = false) {
    const params = new URLSearchParams(query);
    setApplied(query);
    params.set('page', String(pageNum));

    const seq = ++loadSeq.current;
    setLoadingMembers(true);
    setFailedPage(null);
    fetch(`/api/admin/members?${params}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((data) => {
      if (seq !== loadSeq.current) return;
      // Past the end (the last member on that page deleted since, or an old
      // address): the last page instead.
      if (data.page > data.totalPages) { loadMembers(data.totalPages, query, scrollToList); return; }
      setLoadingMembers(false);
      setMembers(data.members);
      setTotals(data.totals);
      setTotalPages(data.totalPages);
      setPage(data.page);
      if (data.pageSize) setPageSize(data.pageSize);
      // The address keeps the filter, sort and page, so the browser's Back
      // from a member's page lands on the same page of the same list, and
      // it's remembered for the "Back to members" links.
      const address = new URLSearchParams(query);
      if (data.page > 1) address.set('page', String(data.page));
      const qs = address.toString();
      window.history.replaceState(window.history.state, '', qs ? `?${qs}` : window.location.pathname);
      rememberMembersList(qs ? `${MEMBERS_LIST}?${qs}` : MEMBERS_LIST);
      if (scrollToList) listTop.current?.scrollIntoView({ block: 'start' });
    }).catch(() => {
      if (seq !== loadSeq.current) return;
      setLoadingMembers(false);
      // The last list goes, with its numbers: Export and Blast already have the new filter.
      setFailedPage(pageNum);
      setMembers([]);
      setTotals(null);
    });
  }

  useEffect(() => {
    // Start from a filter in the URL — "Back to members" from the blast page
    // returns to the same filtered list rather than everyone.
    const f = memberFilterFromParams(new URLSearchParams(window.location.search));
    setFilters({
      search: f.search ?? '', gender: f.gender ?? '', cityId: f.cityId ?? '',
      ageMin: f.ageMin != null ? String(f.ageMin) : '', ageMax: f.ageMax != null ? String(f.ageMax) : '',
      clickedBlast: f.clickedBlast ?? '',
      joinedFrom: f.joinedFrom ?? '', joinedTo: f.joinedTo ?? '',
    });
    const fromAddress = new URLSearchParams(window.location.search);
    const startPage = Number(fromAddress.get('page'));
    loadMembers(Number.isInteger(startPage) && startPage > 1 ? startPage : 1, withMemberSort(memberFilterToParams(f).toString(), memberSortFromParams(fromAddress)));
    fetch('/api/cities').then((r) => r.json()).then((c) => setCities(Array.isArray(c) ? c : [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    fetch('/api/admin/members/clicked-blasts').then((r) => (r.ok ? r.json() : [])).then((list) => setClickedBlasts(Array.isArray(list) ? list : [])).catch(() => {});
  }, [isAdmin]);

  function handleExport() {
    window.open(`/api/admin/members/export?${applied}`, '_blank');
  }

  const appliedFilter = memberFilterFromParams(new URLSearchParams(applied));
  // The order the list on screen is in (the CSV export follows it).
  const appliedSort = memberSortFromParams(new URLSearchParams(applied));
  const sortBy = (sort: MemberSort | null) => loadMembers(1, withMemberSort(applied, sort));
  const sortHeading = (by: MemberSortKey) => {
    const active = appliedSort?.by === by;
    return (
      <th scope="col" className="w-[10%]" aria-sort={active ? (appliedSort!.dir === 'desc' ? 'descending' : 'ascending') : 'none'}>
        <button type="button" onClick={() => sortBy(nextMemberSort(appliedSort, by))} title="Sort by this" className="relative inline-flex items-center gap-1.5 rounded-sm text-left font-bold after:absolute after:inset-x-0 after:-inset-y-3 leading-[1.3] text-ink hover:text-violet focus-ring">
          {MEMBER_SORT_LABELS[by]}
          <Icon name="chevron-down" size={16} strokeWidth={2.4} className={`${active ? 'text-violet' : 'text-field'} ${active && appliedSort!.dir === 'asc' ? 'rotate-180' : ''}`} />
        </button>
      </th>
    );
  };
  const appliedSummary = describeMemberFilter(appliedFilter, cities.find((c) => c.id === appliedFilter.cityId)?.name, clickedBlasts.find((b) => b.id === appliedFilter.clickedBlast)?.title);

  const applyFilters = () => loadMembers(1, withMemberSort(filterParams().toString(), appliedSort));
  const href = (m: Member) => `/admin/members/${m.id}`;
  const gender = (m: Member) => (m.gender === 'MALE' ? 'Male' : 'Female');
  const men = totals && totals.male + totals.female > 0 ? (100 * totals.male) / (totals.male + totals.female) : 0;

  return (
    <div className="flex flex-col gap-6">
      <TitleRow
        title="Members"
        help={totals ? `${countOf(totals.count, 'member currently matches', 'members currently match')} this filter${isAdmin ? '' : ', in your locations'}.` : loadingMembers ? 'Loading…' : undefined}
      >
        {/* Registers someone without an event (Gil). */}
        {isAdmin && <ButtonLink href="/admin/members/new" size="card"><Icon name="plus" size={19} strokeWidth={2.3} />Add member</ButtonLink>}
      </TitleRow>

      <Card>
        <form aria-label="Filter members" noValidate onSubmit={(e) => { e.preventDefault(); applyFilters(); }}>
          <div className="flex flex-wrap gap-x-3 sm:gap-x-4">
            <Field label="Search" className="flex-[1.6_1_300px]"><Input type="search" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Name, email or mobile" /></Field>
            {(!phone || moreFilters) && (
              <>
                <Field label="Gender" className="flex-[1_1_200px]">
                  <Select value={filters.gender} onChange={(e) => setFilters({ ...filters, gender: e.target.value })}>
                    <option value="">Any</option><option value="MALE">Male</option><option value="FEMALE">Female</option>
                  </Select>
                </Field>
                <Field label="City" className="flex-[1_1_200px]">
                  <Select value={filters.cityId} onChange={(e) => setFilters({ ...filters, cityId: e.target.value })}>
                    <option value="">Any</option>
                    {cityChoices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </Field>
                <Field label="Age from" className="flex-[0.6_1_110px]"><Input type="number" inputMode="numeric" value={filters.ageMin} onChange={(e) => setFilters({ ...filters, ageMin: e.target.value })} /></Field>
                <Field label="Age to" className="flex-[0.6_1_110px]"><Input type="number" inputMode="numeric" value={filters.ageMax} onChange={(e) => setFilters({ ...filters, ageMax: e.target.value })} /></Field>
              </>
            )}
          </div>
          {(!phone || moreFilters) && (
            <div className="flex flex-wrap gap-x-3 sm:gap-x-4">
              {/* The day they joined, on Sydney's clock (Gil, Dec 2026: everyone
                  who registered since his ads started). Either can be left empty.
                  One above the other where a date wouldn't fit in half the width. */}
              <Field label="Joined from" className="flex-[1_1_148px]"><Input type="date" className="max-sm:!px-2.5" value={filters.joinedFrom} onChange={(e) => setFilters({ ...filters, joinedFrom: e.target.value })} /></Field>
              <Field label="Joined to" className="flex-[1_1_148px]"><Input type="date" className="max-sm:!px-2.5" value={filters.joinedTo} onChange={(e) => setFilters({ ...filters, joinedTo: e.target.value })} /></Field>
              {/* Members who clicked a link in a blast's emails (src/lib/blastLinks.ts). */}
              {isAdmin && (
                <Field label="Clicked a link in" className="flex-[2.4_1_400px]">
                  <Select value={filters.clickedBlast} onChange={(e) => setFilters({ ...filters, clickedBlast: e.target.value })}>
                    <option value="">Not filtered</option>
                    <option value="any">Any blast</option>
                    {clickedBlasts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}{b.lastSentAt ? ` · sent ${new Date(b.lastSentAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: EVENT_TIME_ZONE })}` : ''} · {countOf(b.clickers, 'member', 'members')} clicked
                      </option>
                    ))}
                    {/* A blast in the address that isn't in the list (yet): kept selectable. */}
                    {filters.clickedBlast && filters.clickedBlast !== 'any' && !clickedBlasts.some((b) => b.id === filters.clickedBlast) && (
                      <option value={filters.clickedBlast}>A chosen blast</option>
                    )}
                  </Select>
                  <p className="mt-2 leading-[1.45] text-ink-soft">Blasts sent since click tracking started (1 Dec 2026), the most recently sent first.</p>
                </Field>
              )}
            </div>
          )}
          {phone && (
            <button type="button" onClick={() => setMoreFilters((v) => !v)} className={`${wordButtonClass()} -mt-2 mb-2 !whitespace-normal !px-0 text-left !leading-tight`} aria-expanded={moreFilters}>
              {moreFilters ? 'Fewer filters' : isAdmin ? 'More filters (gender, city, age, joined, clicks)' : 'More filters (gender, city, age, joined)'}
            </button>
          )}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5">
            <div className="flex flex-wrap gap-2.5 max-sm:w-full max-sm:[&>*]:flex-1">
              <Button type="submit">Apply filters</Button>
              {isAdmin && <Button type="button" variant="ghost" onClick={handleExport}><Icon name="download" size={19} className="max-sm:hidden" />Export CSV</Button>}
            </div>
            {isAdmin && (
              <label className="flex items-center gap-3 max-sm:w-full">
                <span className="whitespace-nowrap font-bold leading-[1.2] text-ink">Sort by</span>
                <Select
                  className="sm:!w-[290px]"
                  value={appliedSort ? `${appliedSort.by}:${appliedSort.dir}` : ''}
                  onChange={(e) => sortBy(SORT_CHOICES.find((c) => c.value === e.target.value)?.sort ?? null)}
                >
                  {SORT_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Select>
              </label>
            )}
          </div>
        </form>
      </Card>

      {totals && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1.5fr_1fr] xl:grid-cols-3">
            {/* On a phone the line under the title says it, and the list starts sooner. */}
            <div className="contents max-md:hidden"><Figure icon="users" value={totals.count.toLocaleString('en-AU')} label="Matching" /></div>
            <Figure
              icon="user"
              value={(
                <span className="flex flex-wrap gap-x-4 text-[20px] leading-[1.44]">
                  <span className="inline-flex items-center gap-2 whitespace-nowrap"><span aria-hidden="true" className="h-3 w-3 rounded-full bg-violet" />{countOf(totals.male, 'man', 'men')}</span>
                  <span className="inline-flex items-center gap-2 whitespace-nowrap"><span aria-hidden="true" className="h-3 w-3 rounded-full bg-lime" />{countOf(totals.female, 'woman', 'women')}</span>
                </span>
              )}
              label="Gender split"
            >
              {totals.male + totals.female > 0 && (
                <span aria-hidden="true" className="mt-[7px] flex h-[7px] overflow-hidden rounded-full"><span className="bg-violet" style={{ width: `${men}%` }} /><span className="flex-1 bg-lime" /></span>
              )}
            </Figure>
            <Figure icon="heart" value={totals.totalMatches.toLocaleString('en-AU')} label="Total matches" />
          </div>

          {/* As on the old admin: once a list is showing, blast exactly that list. */}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-admin bg-lilac px-5 py-3.5 sm:pl-6 sm:pr-3.5">
            <p className="min-w-0 flex-[1_1_260px] break-words leading-normal text-ink-soft">
              <strong className="text-ink">Filter currently applied:</strong>{' '}
              {appliedSummary.length ? appliedSummary.join(' · ') : isAdmin ? 'none (every member)' : 'none (every member in your locations)'}
            </p>
            {isAdmin && (
              <Button type="button" onClick={() => router.push(`/admin/members/blast?${withMemberSort(applied, null)}`)} disabled={totals.count === 0} className="max-sm:w-full">
                <Icon name="send" size={19} />Blast these filtered members
              </Button>
            )}
          </div>
        </>
      )}

      <div ref={listTop} className="scroll-mt-28">
        {loadingMembers ? <Loader label="Loading members…" />
          : failedPage !== null ? (
            <Card className="mx-auto w-full max-w-md">
              <FormError className="mb-4">{NETWORK_ERROR}</FormError>
              <Button type="button" variant="ghost" onClick={() => loadMembers(failedPage, applied)} className="w-full">Try again</Button>
            </Card>
          ) : members.length === 0 ? <NothingHere title="No members match this filter" />
          : asCards ? (
            // A phone or a tablet: one card per member; tap it to open their page.
            <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {members.map((m) => (
                <li key={m.id} className={`relative flex flex-col gap-0.5 rounded-admin border border-line bg-white p-4 leading-[1.4] text-ink-soft shadow-flat ${isAdmin ? 'transition-colors hover:bg-mist' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    {isAdmin
                      ? <Link href={href(m)} className="min-w-0 break-words text-title text-ink after:absolute after:inset-0 after:rounded-admin focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-offset-[3px] focus-visible:after:outline-violet">{m.name}</Link>
                      : <p className="min-w-0 break-words text-title text-ink">{m.name}</p>}
                    <span className="flex-none">{countOf(m._count.bookings, 'event', 'events')} attended</span>
                  </div>
                  <p className="[overflow-wrap:anywhere]">{m.email}</p>
                  <p>{[m.mobile, gender(m), calculateAge(new Date(m.dateOfBirth)), m.city?.name].filter(Boolean).join(' · ')}</p>
                  <p>
                    <span className="whitespace-nowrap">Joined {joinedDay(m.createdAt)}</span>
                    {isAdmin && <> · <span className="min-[360px]:whitespace-nowrap">Last login: {activityTime(m.lastLoginAt, EVENT_TIME_ZONE)}</span> · <span className="min-[360px]:whitespace-nowrap">Profile updated: {activityTime(m.profileUpdatedAt, EVENT_TIME_ZONE)}</span></>}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <TableCard>
              <table className="admin-table" aria-label="Members">
                <thead>
                  <tr>
                    <th scope="col">Name and email</th>
                    <th scope="col" className="w-[10%]">Mobile</th>
                    <th scope="col" className="w-[7%]">Gender</th>
                    <th scope="col" className="w-[4.5%]">Age</th>
                    <th scope="col" className="w-[9%]">City</th>
                    <th scope="col" className="w-[7.5%]">Events attended</th>
                    <th scope="col" className="w-[9%]">Joined</th>
                    {isAdmin && <>{sortHeading('lastLogin')}{sortHeading('profileUpdated')}<th scope="col" className="w-[9%] text-right">Action</th></>}
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id} className={isAdmin ? 'cursor-pointer transition-colors hover:bg-mist' : ''} onClick={isAdmin ? (e) => { if (!(e.target as Element).closest('a')) router.push(href(m)); } : undefined}>
                      <th scope="row">
                        <span className="block break-words font-bold text-ink">{m.name}</span>
                        <span className="block [overflow-wrap:anywhere]">{m.email}</span>
                      </th>
                      <td className="whitespace-nowrap">{m.mobile}</td>
                      <td>{gender(m)}</td>
                      <td>{calculateAge(new Date(m.dateOfBirth))}</td>
                      <td>{m.city?.name}</td>
                      <td><CountPill>{m._count.bookings}</CountPill></td>
                      <td>{joinedDay(m.createdAt)}</td>
                      {isAdmin && (
                        <>
                          <td><DayAndTime at={m.lastLoginAt} /></td>
                          <td><DayAndTime at={m.profileUpdatedAt} /></td>
                          <td className="text-right">
                            {/* Same destination as clicking the row: a visible target,
                                as on the events list. */}
                            <Link href={href(m)} className={`${buttonClass({ variant: 'secondary', size: 'sm' })} bg-white/60`}>Manage<span className="sr-only"> {m.name}</span></Link>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
          )}

        {!!totals && totals.count > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            total={totals.count}
            pageSize={pageSize}
            things="members"
            onPage={(p) => loadMembers(p, applied, true)}
            disabled={loadingMembers}
          />
        )}
      </div>
    </div>
  );
}

/** "19 Dec 2026", and "10:53 am" under it; or "Never". */
function DayAndTime({ at }: { at: string | null | undefined }) {
  const [day, time] = activityTime(at, EVENT_TIME_ZONE).split(', ');
  return <><span className="block whitespace-nowrap">{day}</span>{time && <span className="block whitespace-nowrap">{time}</span>}</>;
}

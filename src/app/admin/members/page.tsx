'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Field, Input, Select, Button, Card, Badge, Loader } from '@/components/ui';
import { memberFilterFromParams, memberFilterToParams, describeMemberFilter } from '@/lib/memberFilterParams';
import { calculateAge } from '@/lib/age';
import { countOf } from '@/lib/plural';
import { useIsPhone } from '@/lib/useMediaQuery';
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
  // A franchisee searches their locations' members (Gil's answer 3): no
  // member pages, adding, export or blasts, which stay Gil's.
  const { isAdmin } = useStaff();
  // On a phone the four extra filters fold away under "More filters", so the
  // list isn't a whole screen down; Search is always there.
  const [moreFilters, setMoreFilters] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  // True while a page of members is being fetched (first load and every re-filter).
  const [loadingMembers, setLoadingMembers] = useState(true);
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
    fetch(`/api/admin/members?${params}`).then((r) => r.json()).then((data) => {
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
    }).catch(() => { if (seq === loadSeq.current) setLoadingMembers(false); });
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
    fetch('/api/cities').then((r) => r.json()).then(setCities);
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
      <th className="px-3 py-3" aria-sort={active ? (appliedSort!.dir === 'desc' ? 'descending' : 'ascending') : 'none'}>
        <button type="button" onClick={() => sortBy(nextMemberSort(appliedSort, by))} className="inline-flex items-center gap-1 font-bold uppercase hover:text-plum" title="Sort by this">
          {MEMBER_SORT_LABELS[by]}
          <span aria-hidden className={active ? 'text-plum' : 'text-ink/25'}>{active && appliedSort!.dir === 'asc' ? '▲' : '▼'}</span>
        </button>
      </th>
    );
  };
  const appliedSummary = describeMemberFilter(appliedFilter, cities.find((c) => c.id === appliedFilter.cityId)?.name, clickedBlasts.find((b) => b.id === appliedFilter.clickedBlast)?.title);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="mb-1 text-2xl font-extrabold text-ink">Members</h1>
          <p className="text-sm text-ink/60">{totals ? `${countOf(totals.count, 'member currently matches', 'members currently match')} this filter${isAdmin ? '' : ', in your locations'}.` : 'Loading…'}</p>
        </div>
        {/* Registers someone without an event (Gil). */}
        {isAdmin && <Link href="/admin/members/new"><Button>+ Add member</Button></Link>}
      </div>

      <Card className="mb-6">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Field label="Search"><Input type="search" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') loadMembers(1, withMemberSort(filterParams().toString(), appliedSort)); }} placeholder="Name, email, mobile" /></Field>
          {(!phone || moreFilters) && (<>
          <Field label="Gender">
            <Select value={filters.gender} onChange={(e) => setFilters({ ...filters, gender: e.target.value })}>
              <option value="">Any</option><option value="MALE">Male</option><option value="FEMALE">Female</option>
            </Select>
          </Field>
          <Field label="City">
            <Select value={filters.cityId} onChange={(e) => setFilters({ ...filters, cityId: e.target.value })}>
              <option value="">Any</option>
              {cityChoices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Age from"><Input type="number" inputMode="numeric" value={filters.ageMin} onChange={(e) => setFilters({ ...filters, ageMin: e.target.value })} /></Field>
          <Field label="Age to"><Input type="number" inputMode="numeric" value={filters.ageMax} onChange={(e) => setFilters({ ...filters, ageMax: e.target.value })} /></Field>
          </>)}
        </div>
        {(!phone || moreFilters) && (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {/* The day they joined, on Sydney's clock (Gil, Dec 2026: everyone
              who registered since his ads started). Either can be left empty. */}
          <Field label="Joined from"><Input type="date" aria-label="Joined from" value={filters.joinedFrom} onChange={(e) => setFilters({ ...filters, joinedFrom: e.target.value })} /></Field>
          <Field label="Joined to"><Input type="date" aria-label="Joined to" value={filters.joinedTo} onChange={(e) => setFilters({ ...filters, joinedTo: e.target.value })} /></Field>
        {/* Members who clicked a link in a blast's emails (src/lib/blastLinks.ts). */}
        {isAdmin && (
          <div className="mb-2 sm:col-span-3">
            <Field label="Clicked a link in">
              <Select aria-label="Clicked a link in" value={filters.clickedBlast} onChange={(e) => setFilters({ ...filters, clickedBlast: e.target.value })}>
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
              <p className="mt-1 text-xs text-ink/50">Blasts sent since click tracking started (1 Dec 2026), the most recently sent first.</p>
            </Field>
          </div>
        )}
        </div>
        )}
        {phone && (
          <button type="button" onClick={() => setMoreFilters((v) => !v)} className="mb-2 text-sm font-bold text-plum hover:underline" aria-expanded={moreFilters}>
            {moreFilters ? 'Fewer filters' : isAdmin ? 'More filters (gender, city, age, joined, clicks)' : 'More filters (gender, city, age, joined)'}
          </button>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          <Button onClick={() => loadMembers(1, withMemberSort(filterParams().toString(), appliedSort))}>Apply filters</Button>
          {isAdmin && <Button variant="ghost" onClick={handleExport}>Export CSV</Button>}
          {isAdmin && (
            <label className="ml-auto flex items-center gap-2 text-sm text-ink/70">
              <span className="whitespace-nowrap">Sort by</span>
              <Select
                aria-label="Sort by"
                value={appliedSort ? `${appliedSort.by}:${appliedSort.dir}` : ''}
                onChange={(e) => sortBy(SORT_CHOICES.find((c) => c.value === e.target.value)?.sort ?? null)}
              >
                {SORT_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            </label>
          )}
        </div>
      </Card>

      {/* As on the old admin: once a list is showing, blast exactly that list. */}
      {totals && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-plum/20 bg-white p-3">
          <div className="text-sm">
            <span className="font-bold text-ink">Filter currently applied: </span>
            <span className="text-ink/70">{appliedSummary.length ? appliedSummary.join(' · ') : isAdmin ? 'none (every member)' : 'none (every member in your locations)'}</span>
          </div>
          {isAdmin && (
            <Button onClick={() => router.push(`/admin/members/blast?${withMemberSort(applied, null)}`)} disabled={totals.count === 0}>
              Click here to blast these filtered members
            </Button>
          )}
        </div>
      )}

      {totals && (
        <div className="mb-4 grid grid-cols-3 gap-3">
          <StatBox label="Matching" value={totals.count} />
          <StatBox label="Gender split" value={`${totals.male}M · ${totals.female}F`} />
          <StatBox label="Total matches" value={totals.totalMatches} />
        </div>
      )}

      <div ref={listTop} className="scroll-mt-28" />
      {phone ? (
        // A phone: one card per member; tap it to open their page.
        <div className="space-y-2">
          {loadingMembers ? <Loader label="Loading members…" /> : members.length === 0 ? (
            <p className="text-sm text-ink/50">No members match this filter.</p>
          ) : members.map((m) => {
            const card = (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 font-bold text-ink">{m.name}</div>
                  <span className="shrink-0 text-xs text-ink/50">{countOf(m._count.bookings, 'event', 'events')} attended</span>
                </div>
                <div className="break-all text-sm text-ink/60">{m.email}</div>
                <div className="text-sm text-ink/60">{m.mobile} · {m.gender === 'MALE' ? 'Male' : 'Female'} · {calculateAge(new Date(m.dateOfBirth))} · {m.city?.name}</div>
                <div className="text-xs text-ink/50">Joined {joinedDay(m.createdAt)}</div>
                {isAdmin && (
                  <div className="mt-1 text-xs text-ink/50">
                    Last login: {activityTime(m.lastLoginAt, EVENT_TIME_ZONE)} · Profile updated: {activityTime(m.profileUpdatedAt, EVENT_TIME_ZONE)}
                  </div>
                )}
              </>
            );
            return isAdmin
              ? <Link key={m.id} href={`/admin/members/${m.id}`} className="block rounded-xl border border-ink/10 bg-white p-4 hover:bg-cream/30">{card}</Link>
              : <div key={m.id} className="rounded-xl border border-ink/10 bg-white p-4">{card}</div>;
          })}
        </div>
      ) : (
      // A computer: the table (it scrolls sideways if the window is narrow).
      <div className="overflow-x-auto rounded-xl border border-ink/10 bg-white">
        <table className="w-full whitespace-nowrap text-sm">
          {/* Headings may take two lines ("Events / attended"), so the table
              fits its box with the Joined column too; the rows stay on one. */}
          <thead className="whitespace-normal bg-cream/50 text-left align-bottom text-xs font-bold uppercase text-ink/50">
            <tr><th className="px-3 py-3">Name</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Mobile</th><th className="px-3 py-3">Gender</th><th className="px-3 py-3">Age</th><th className="px-3 py-3">City</th><th className="px-3 py-3">Events attended</th><th className="px-3 py-3">Joined</th>{isAdmin && <>{sortHeading('lastLogin')}{sortHeading('profileUpdated')}</>}{isAdmin && <th className="px-3 py-3 text-right">Action</th>}</tr>
          </thead>
          <tbody>
            {loadingMembers ? (
              <tr><td colSpan={isAdmin ? 11 : 8}><Loader label="Loading members…" /></td></tr>
            ) : members.map((m) => (
              <tr key={m.id} className={`border-t border-ink/5 ${isAdmin ? 'cursor-pointer hover:bg-cream/30' : ''}`} onClick={isAdmin ? () => router.push(`/admin/members/${m.id}`) : undefined}>
                <td className="px-3 py-3 font-bold text-ink">{m.name}</td>
                <td className="px-3 py-3 text-ink/60">{m.email}</td>
                <td className="px-3 py-3 text-ink/60">{m.mobile}</td>
                <td className="px-3 py-3 text-ink/60">{m.gender === 'MALE' ? 'Male' : 'Female'}</td>
                <td className="px-3 py-3 text-ink/60">{calculateAge(new Date(m.dateOfBirth))}</td>
                <td className="px-3 py-3 text-ink/60">{m.city?.name}</td>
                <td className="px-3 py-3"><Badge tone="green">{m._count.bookings}</Badge></td>
                <td className="px-3 py-3 text-ink/60">{joinedDay(m.createdAt)}</td>
                {isAdmin && <>
                  <td className="px-3 py-3 text-ink/60">{activityTime(m.lastLoginAt, EVENT_TIME_ZONE)}</td>
                  <td className="px-3 py-3 text-ink/60">{activityTime(m.profileUpdatedAt, EVENT_TIME_ZONE)}</td>
                </>}
                {isAdmin && <td className="px-3 py-3 text-right">
                  {/* Same destination as clicking the row: a visible target,
                      as on the events list. */}
                  <Link
                    href={`/admin/members/${m.id}`}
                    onClick={(ev) => ev.stopPropagation()}
                    className="inline-block rounded-lg border border-plum bg-white px-3 py-1.5 text-xs font-bold text-plum hover:bg-plum hover:text-white"
                  >
                    Manage
                  </Link>
                </td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        total={totals?.count}
        pageSize={pageSize}
        onPage={(p) => loadMembers(p, applied, true)}
        disabled={loadingMembers}
      />
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-plum/10 p-3">
      <div className="text-lg font-extrabold text-plum">{value}</div>
      <div className="text-xs font-bold uppercase text-ink/50">{label}</div>
    </div>
  );
}

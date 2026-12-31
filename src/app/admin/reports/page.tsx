'use client';

import { useState, useEffect, Fragment, type ReactNode } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Field, Figure, Input, Select, Button, Card, Loader, TableCard, TitleRow } from '@/components/ui';
import GenderFigure from '@/components/admin/GenderFigure';
import { FormError, Notice } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import { SITE_PALETTE } from '@/lib/brand';
import { NETWORK_ERROR } from '@/lib/networkError';
import { timeZoneForCity } from '@/lib/timezone';
import { countOf } from '@/lib/plural';
import type { CommissionReport } from '@/lib/reports/commissions';
import { useStaff, useCityChoices } from '@/components/StaffContext';
import { tabClass } from '@/components/site/button';
import {
  CATEGORY_OPTIONS, GROUP_OPTIONS, REPORT_TYPES, reportProblem,
  type Dimension, type ReportType, type Metrics, type CategoryRow, type Overview, type OverviewRow,
} from '@/lib/reports/breakdown';

interface Theme { id: string; name: string; }
interface City { id: string; name: string; }
interface Venue { id: string; name: string; city: { id: string; name: string } }
interface EventOption {
  id: string; number: number; name: string; startsAt: string; status: string; venue: { name: string; address: string | null }; ageMin: number; ageMax: number;
  theme: { name: string }; city: { name: string };
}
interface Breakdown { columns: (keyof Metrics)[]; categories: CategoryRow[]; total: Metrics; signupsHidden: boolean }

interface StatementLine { id: string; badge: number; name: string; method: string; discountCode: string | null; amount: number }
interface EventReport {
  event: { id: string; number: number; name: string; startsAt: string; venue: string; city: string; theme: string };
  /** False for an event still to come: every figure is 0 until it has happened. */
  happened: boolean;
  /** A cancelled event: every figure is 0, and it isn't in the Summary. */
  cancelled?: boolean;
  attended: number; men: number; women: number; matchRate: number | null;
  revenue: number; expenses: number; profit: number;
  dateMatches: number; friendMatches: number;
  statement: {
    lines: StatementLine[]; revenue: number;
    /** Each affiliate and code's commissions on this event's bookings. */
    commissionLines: { affiliate: string; code: string; bookings: number; amount: number }[];
    commissions: number; expenses: number; profit: number;
  };
}

const COLUMN_LABELS: Record<keyof Metrics, string> = {
  signups: 'Signups', members: 'Members', bookings: 'Bookings', matchPct: 'Matches', revenue: 'Revenue', commissions: 'Commissions', expenses: 'Expenses', profit: 'Profit/Loss',
};
// The old report's legend, in our terms.
const COLUMN_HELP: Record<keyof Metrics, string> = {
  signups: 'Number of registrations (by the date they joined, their city and their age then)',
  members: 'Number of different members with a paid booking',
  bookings: 'Number of paid bookings: online, cash, card, pay at door and friends',
  matchPct: 'Percentage of those members who got at least one date or friend match (events whose results are in)',
  revenue: 'How much money was taken in',
  commissions: 'Commissions due to affiliates on the events’ bookings',
  expenses: 'Each event’s expenses, counted once per event',
  profit: 'Revenue less commissions and expenses',
};

const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (n: number) => `${n.toFixed(2)}%`;

/** How an event appears in the Per-event list, and what its search matches. */
function eventOptionLabel(e: EventOption): string {
  const day = new Date(e.startsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: timeZoneForCity(e.city.name) });
  return `#${e.number} · ${day} · ${e.theme.name} · ${e.name} · ${e.venue.name}, ${e.city.name}${e.status === 'CANCELLED' ? ' (cancelled)' : ''}`;
}
// The list shows at most this many matches; searching narrows it.
const EVENT_OPTIONS_SHOWN = 300;
function cell(col: keyof Metrics, m: Metrics) {
  const v = m[col];
  if (v === null) return '-';
  if (col === 'matchPct') return `${v.toFixed(2)}%`;
  if (col === 'revenue' || col === 'commissions' || col === 'expenses' || col === 'profit') return money(v);
  return v.toLocaleString();
}

const EMPTY_FILTERS = { cityId: '', venueId: '', themeId: '', gender: '', ageMin: '', ageMax: '', dateFrom: '', dateTo: '', affiliateId: '', codeId: '' };
// Only the commissions report is restricted by affiliate or code.
const AFFILIATE_FILTERS = ['affiliateId', 'codeId'];
interface PromotionOption { id: string; code: string; affiliate: { id: string; name: string } }

export default function ReportsPage() {
  // A franchisee's reports: their locations, within their agreement's dates
  // (the API keeps to them too); commissions to affiliates stay Gil's.
  const { isAdmin, agreement } = useStaff();
  const [tab, setTab] = useState<'summary' | 'event'>('summary');
  const [themes, setThemes] = useState<Theme[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const cityChoices = useCityChoices(cities);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [shape, setShape] = useState<{ category: Dimension; group: Dimension | 'none'; type: ReportType }>({ category: 'month', group: 'none', type: 'all' });
  const [summary, setSummary] = useState<Overview | null>(null);
  // The filters the Overview was built with (its notes depend on them).
  const [summaryMemberFilters, setSummaryMemberFilters] = useState(false);
  const [breakdown, setBreakdown] = useState<{ data: Breakdown; shape: typeof shape; filters: typeof filters } | null>(null);
  const [breakdownError, setBreakdownError] = useState<string | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  // "Commissions due to affiliates": its own table, and the affiliates and codes to filter by.
  const [commissionReport, setCommissionReport] = useState<CommissionReport | null>(null);
  const [promotions, setPromotions] = useState<PromotionOption[]>([]);

  const [events, setEvents] = useState<EventOption[]>([]);
  const [eventSearch, setEventSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState('');
  const [eventReport, setEventReport] = useState<EventReport | null>(null);
  const [loadingEventReport, setLoadingEventReport] = useState(false);
  // The list of events, or the chosen one's report, couldn't be loaded.
  const [eventsFailed, setEventsFailed] = useState(false);
  const [eventReportFailed, setEventReportFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const choices = <T,>(url: string, set: (list: T[]) => void) => fetch(url).then((r) => r.json()).then((d) => set(Array.isArray(d) ? d : [])).catch(() => {});
    choices('/api/event-themes', setThemes);
    choices('/api/cities', setCities);
    choices('/api/admin/venues', setVenues);
    if (isAdmin) fetch('/api/admin/affiliates').then((r) => r.json()).then((d) => setPromotions(Array.isArray(d.promotions) ? d.promotions : [])).catch(() => {});
    fetch('/api/admin/reports/events-list').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`)))).then((data: EventOption[]) => {
      setEvents(data);
      // Opens on the latest event that has happened, not the furthest-off future one.
      const now = Date.now();
      const latestPast = data.find((e) => new Date(e.startsAt).getTime() <= now) ?? data[0];
      if (latestPast) setSelectedEvent(latestPast.id);
    }).catch(() => setEventsFailed(true));
    generate(EMPTY_FILTERS, shape);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedEvent) return;
    // Another event chosen meanwhile: this one's report comes too late.
    let current = true;
    setLoadingEventReport(true);
    setEventReportFailed(false);
    fetch(`/api/admin/reports/event/${selectedEvent}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then((d) => { if (current) setEventReport(d); })
      .catch(() => { if (current) { setEventReport(null); setEventReportFailed(true); } })
      .finally(() => { if (current) setLoadingEventReport(false); });
    return () => { current = false; };
  }, [selectedEvent, attempt]);

  const memberFilters = !!filters.gender || !!filters.ageMin || !!filters.ageMax;
  const problem = reportProblem({ ...shape, memberFilters });
  const isPL = shape.type === 'profitLoss';
  const isCommissions = shape.type === 'commissions';
  const affiliates = [...new Map(promotions.map((p) => [p.affiliate.id, p.affiliate])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const codesShown = promotions.filter((p) => !filters.affiliateId || p.affiliate.id === filters.affiliateId);

  // One button drives the report table AND the overview below it, with the
  // same Restrict To filters, so the numbers on the page always agree.
  function generate(f: typeof filters, s: typeof shape) {
    if (s.type === 'commissions') {
      // Its own table: no overview or breakdown with it.
      const q = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && !['gender', 'ageMin', 'ageMax'].includes(k)) as [string, string][]);
      setSummary(null);
      setBreakdown(null);
      setBreakdownError(null);
      setLoadingReport(true);
      fetch(`/api/admin/reports/commissions?${q}`).then(async (r) => {
        const d = await r.json().catch(() => ({}));
        setLoadingReport(false);
        if (!r.ok) { setBreakdownError(typeof d.error === 'string' ? d.error : 'The report could not be generated.'); return; }
        setCommissionReport(d);
      }).catch(noConnection);
      return;
    }
    setCommissionReport(null);
    const params = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && !AFFILIATE_FILTERS.includes(k)) as [string, string][]);
    fetch(`/api/admin/reports/summary?${params}`).then((r) => (r.ok ? r.json() : null)).then((d) => {
      setSummary(d);
      setSummaryMemberFilters(!!f.gender || !!f.ageMin || !!f.ageMax);
    }).catch(() => setSummary(null));
    setBreakdownError(null);
    setLoadingReport(true);
    const q = new URLSearchParams(params);
    q.set('category', s.category); q.set('group', s.group); q.set('type', s.type);
    fetch(`/api/admin/reports/breakdown?${q}`).then(async (r) => {
      const d = await r.json().catch(() => ({}));
      setLoadingReport(false);
      if (!r.ok) { setBreakdownError(typeof d.error === 'string' ? d.error : 'The report could not be generated.'); return; }
      setBreakdown({ data: d, shape: s, filters: f });
    }).catch(noConnection);
  }
  // The last report goes: it isn't the one just asked for.
  function noConnection() {
    setLoadingReport(false);
    setBreakdown(null);
    setBreakdownError(NETWORK_ERROR);
  }

  const venuesShown = venues.filter((v) => !filters.cityId || v.city.id === filters.cityId);

  return (
    <div className="flex flex-col gap-6">
      <div className="print:hidden"><TitleRow title="Reports" help="Build a summary report, or drill into one event." /></div>
      {agreement && (
        <Notice>Your reports cover your locations’ events from <strong className="text-ink">{agreement.from}</strong> to <strong className="text-ink">{agreement.till}</strong>, your agreement’s dates.</Notice>
      )}

      <nav aria-label="Reports" className="flex flex-wrap gap-1.5 sm:gap-2 print:hidden">
        <button type="button" onClick={() => setTab('summary')} aria-current={tab === 'summary' ? 'page' : undefined} className={tabClass(tab === 'summary')}>Summary</button>
        <button type="button" onClick={() => setTab('event')} aria-current={tab === 'event' ? 'page' : undefined} className={tabClass(tab === 'event')}>Per-event</button>
      </nav>

      {tab === 'summary' && (
        <>
          <form aria-label="Summary report" noValidate onSubmit={(e) => { e.preventDefault(); if (!problem && !loadingReport) generate(filters, shape); }} className="flex flex-col gap-5 print:hidden">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr] lg:gap-6">
              <Card>
                <h2 className="mb-4 text-h2-admin text-ink">Reporting</h2>
                <div className="grid grid-cols-1 gap-x-4 md:grid-cols-3 lg:grid-cols-1">
                  <Field label="Categorise by">
                    <Select value={shape.category} disabled={isCommissions} onChange={(e) => setShape({ ...shape, category: e.target.value as Dimension })}>
                      {CATEGORY_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value} disabled={isPL && o.value === 'ageGroup'}>{o.label}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Group by">
                    <Select value={shape.group} disabled={isCommissions} onChange={(e) => setShape({ ...shape, group: e.target.value as Dimension | 'none' })}>
                      {GROUP_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value} disabled={o.value === shape.category || (isPL && o.value === 'ageGroup')}>{o.label}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Report type">
                    <Select
                      value={shape.type}
                      onChange={(e) => {
                        const type = e.target.value as ReportType;
                        setShape({ ...shape, type });
                        // Age and gender don't apply to a profit/loss statement and
                        // their boxes grey out: cleared too, or they'd still block
                        // "Generate" from boxes that can't be changed.
                        if (type === 'profitLoss' || type === 'commissions') setFilters((f) => ({ ...f, gender: '', ageMin: '', ageMax: '' }));
                      }}
                    >
                      {REPORT_TYPES.filter((o) => isAdmin || o.value !== 'commissions').map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </Select>
                  </Field>
                </div>
                {isCommissions && <p className={HELP}>One line for each booking made with an affiliate’s code, with a total for each affiliate and for the report.</p>}
              </Card>

              <Card>
                <h2 className="mb-4 text-h2-admin text-ink">Restrict to</h2>
                {/* In pairs: from and to stay side by side. One above the other where a date wouldn't fit in half the width. */}
                <div className="grid gap-x-3 max-sm:[grid-template-columns:repeat(auto-fit,minmax(min(148px,100%),1fr))] sm:grid-cols-2 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                  <Field label="Location">
                    <Select value={filters.cityId} onChange={(e) => setFilters({ ...filters, cityId: e.target.value, venueId: '' })}>
                      <option value="">All</option>{cityChoices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Select>
                  </Field>
                  <Field label="Venue">
                    <Select value={filters.venueId} onChange={(e) => setFilters({ ...filters, venueId: e.target.value })}>
                      <option value="">All</option>
                      {venuesShown.map((v) => <option key={v.id} value={v.id}>{v.name}{filters.cityId ? '' : `, ${v.city.name}`}</option>)}
                    </Select>
                  </Field>
                  <Field label="Event type">
                    <Select value={filters.themeId} onChange={(e) => setFilters({ ...filters, themeId: e.target.value })}>
                      <option value="">All</option>{themes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </Select>
                  </Field>
                  <Field label="Gender">
                    <Select value={filters.gender} disabled={isPL || isCommissions} onChange={(e) => setFilters({ ...filters, gender: e.target.value })}>
                      <option value="">Either</option><option value="MALE">Male</option><option value="FEMALE">Female</option>
                    </Select>
                  </Field>
                  <Field label="Event date from"><Input type="date" className="max-sm:!px-2.5" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} /></Field>
                  <Field label="Event date to"><Input type="date" className="max-sm:!px-2.5" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} /></Field>
                  <Field label="Age from"><Input type="number" min={18} disabled={isPL || isCommissions} value={filters.ageMin} onChange={(e) => setFilters({ ...filters, ageMin: e.target.value })} /></Field>
                  <Field label="Age to"><Input type="number" min={18} disabled={isPL || isCommissions} value={filters.ageMax} onChange={(e) => setFilters({ ...filters, ageMax: e.target.value })} /></Field>
                  {/* Gil: the commissions report filtered by affiliate name and by affiliate code. */}
                  {isAdmin && <>
                  <Field label="Affiliate">
                    <Select value={filters.affiliateId} disabled={!isCommissions} onChange={(e) => setFilters({ ...filters, affiliateId: e.target.value, codeId: '' })}>
                      <option value="">All</option>{affiliates.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </Select>
                  </Field>
                  <Field label="Affiliate code">
                    <Select value={filters.codeId} disabled={!isCommissions} onChange={(e) => setFilters({ ...filters, codeId: e.target.value })}>
                      <option value="">All</option>
                      {codesShown.map((p) => <option key={p.id} value={p.id}>{p.code}{filters.affiliateId ? '' : ` (${p.affiliate.name})`}</option>)}
                    </Select>
                  </Field>
                  </>}
                </div>
                {isAdmin && !isCommissions && <p className={HELP}>Affiliate and Affiliate code are for the “Commissions due to affiliates” report.</p>}
                {isCommissions && <p className={HELP}>Age and gender don’t apply to commissions, which are for each booking.</p>}
                {isPL && <p className={`${HELP} ${isAdmin ? '!mt-1.5' : ''}`}>Age and gender don’t apply to a profit/loss statement, as expenses are for the whole event.</p>}
              </Card>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <div className="flex flex-wrap gap-2.5 max-sm:w-full max-sm:[&>*]:flex-1">
                <Button type="submit" variant="helper" disabled={!!problem || loadingReport} loading={loadingReport}>{loadingReport ? 'Generating…' : 'Generate report'}</Button>
                <Button type="button" variant="ghost" onClick={() => { setFilters(EMPTY_FILTERS); }}>Clear filters</Button>
              </div>
              {problem && <FormError className="max-w-[52em]">{problem}</FormError>}
            </div>
          </form>

          {breakdownError && <FormError>{breakdownError}</FormError>}
          {loadingReport && !breakdown && <Loader label="Generating report…" />}
          {breakdown && <BreakdownTable b={breakdown} cities={cities} venues={venues} themes={themes} />}
          {commissionReport && <CommissionTable r={commissionReport} />}

          {summary && (
            <section aria-labelledby="overview" className="mt-4 flex flex-col gap-6 print:hidden">
              <h2 id="overview" className="text-step text-ink">Overview</h2>
              {/* Revenue alone didn't answer "did the night make money?" —
                  expenses and profit are what Gil reports on. Built with the
                  table's own rules, so its totals agree with the table. */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:[&>*:last-child]:col-span-2 lg:grid-cols-6 lg:[&>*:last-child]:col-span-3 lg:[&>*:nth-child(4)]:col-span-3 lg:[&>*]:col-span-2">
                <Figure icon="users" value={summary.totals.attendees.toLocaleString()} label="Attendees" />
                <Figure icon="chart" value={money(summary.totals.revenue)} label="Revenue" />
                <Figure icon="tag" value={summary.totals.expenses === null ? '-' : money(summary.totals.expenses)} label="Expenses" />
                <Figure icon="check" value={summary.totals.profit === null ? '-' : money(summary.totals.profit)} label="Profit / loss" />
                <Figure icon="heart" value={summary.totals.matchRate === null ? '-' : pct(summary.totals.matchRate)} label="Match rate" />
              </div>
              <ul className="flex list-disc flex-col gap-1 pl-5 leading-[1.45] text-ink-soft marker:text-violet">
                <li>Only events that have already happened are counted (not cancelled ones). Upcoming events are in the Per-event tab.</li>
                <li>Attendees: everyone who paid (online, cash, card, pay at door and friends), as in the table’s Bookings.</li>
                <li>Match rate: the share of those members with at least one date or friend match, at events whose results are in{summary.totals.matchRate === null ? ' (none yet)' : ''}.</li>
                <li>Profit / loss: revenue less affiliate commissions and expenses.</li>
                {summaryMemberFilters && <li>Expenses and profit aren’t shown when restricted by age or gender: an event’s expenses are for the whole night.</li>}
              </ul>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card className="min-w-0">
                  <h3 className="mb-4 text-h2-admin text-ink">Revenue over time</h3>
                  <MonthLine data={summary.revenueOverTime} of="revenue" name="Revenue" axis={(v) => `$${v.toLocaleString('en-AU')}`} value={money} />
                </Card>
                <Card className="min-w-0">
                  <h3 className="mb-4 text-h2-admin text-ink">Member growth</h3>
                  {summary.memberGrowth === null
                    ? <p className="leading-normal text-ink-soft">Not shown: a registration isn’t tied to a venue or an event type.</p>
                    : <MonthLine data={summary.memberGrowth} of="count" name="New members" axis={(v) => v.toLocaleString('en-AU')} value={(v) => v.toLocaleString('en-AU')} whole />}
                </Card>
              </div>
              <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
                <ReportTable title="By event type" rows={summary.byTheme} />
                <ReportTable title="By city" rows={summary.byCity} />
              </div>
            </section>
          )}
        </>
      )}

      {tab === 'event' && (eventsFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card> : (
        <>
          <Card className="w-full max-w-3xl print:hidden">
            <EventPicker events={events} search={eventSearch} onSearch={setEventSearch} selected={selectedEvent} onSelect={setSelectedEvent} />
          </Card>

          {loadingEventReport && <Loader label="Loading the event report…" />}
          {eventReportFailed && !loadingEventReport && (
            <Card className="mx-auto w-full max-w-md">
              <FormError className="mb-4">{NETWORK_ERROR}</FormError>
              <Button type="button" variant="ghost" onClick={() => setAttempt((n) => n + 1)} className="w-full">Try again</Button>
            </Card>
          )}
          {eventReport && !loadingEventReport && (
            <>
              {!eventReport.happened && (
                <div role="status" className="print:hidden">
                  <Notice>
                    {eventReport.cancelled
                      ? 'This event was cancelled, so it isn’t counted: its figures are 0.'
                      : 'This event hasn’t happened yet, so its figures are 0 until it has.'}
                  </Notice>
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1.25fr_1fr] xl:grid-cols-3 print:hidden">
                <Figure icon="users" value={eventReport.attended} label="Attended" />
                <GenderFigure men={eventReport.men} women={eventReport.women} />
                <Figure icon="heart" value={eventReport.matchRate === null ? <span className="text-[18px]">Results not in yet</span> : pct(eventReport.matchRate)} label="Match rate" />
              </div>
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[2fr_1fr] print:block">
                <EventStatement r={eventReport} />
                <Card className="print:hidden">
                  <h2 className="mb-2 text-h2-admin text-ink">Matches</h2>
                  <Row label="Date matches" value={countOf(eventReport.dateMatches, 'pair', 'pairs')} />
                  <Row label="Friend matches" value={countOf(eventReport.friendMatches, 'pair', 'pairs')} />
                </Card>
              </div>
            </>
          )}
        </>
      ))}
    </div>
  );
}

/** A line of help under a card's boxes. */
const HELP = 'leading-[1.45] text-ink-soft';
// A table's cells: figures at the right, and on a narrow screen its first
// column stays while the rest scrolls sideways.
const NUMBER = 'whitespace-nowrap text-right tabular-nums';
const FIRST = 'max-lg:sticky max-lg:left-0 max-lg:min-w-[132px] max-lg:max-w-[44vw] break-words';
// The same for a total whose words go across the table.
const WHOLE_ROW = 'max-lg:sticky max-lg:left-6 inline-block max-lg:max-w-[48vw]';

/** A month by month line. Straight, with a dot per month: a smoothed curve drew dips and peaks between months that never happened. */
function MonthLine<K extends string>({ data, of, name, axis, value, whole = false }: {
  data: ({ month: string } & Record<K, number>)[]; of: K; name: string; axis: (v: number) => string; value: (v: number) => string; whole?: boolean;
}) {
  const tick = { fontSize: 16, fill: SITE_PALETTE.ink.soft };
  return (
    <div role="img" aria-label={data.length ? `${name}: ${data.map((d) => `${d.month} ${value(d[of])}`).join(', ')}` : `${name}: none yet`}>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 34, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={SITE_PALETTE.line} />
          <XAxis dataKey="month" tick={tick} stroke={SITE_PALETTE.field} tickMargin={8} minTickGap={14} tickFormatter={(m: string) => m.replace(/^(\w{3})\w*/, '$1')} />
          <YAxis tick={tick} stroke={SITE_PALETTE.field} width={whole ? 72 : 84} allowDecimals={!whole} tickFormatter={axis} />
          <Tooltip formatter={(v) => [value(Number(v)), name]} contentStyle={{ borderRadius: 14, borderColor: SITE_PALETTE.line, color: SITE_PALETTE.ink.DEFAULT }} itemStyle={{ color: SITE_PALETTE.violet.DEFAULT, fontWeight: 700 }} />
          <Line type="linear" dataKey={of} stroke={SITE_PALETTE.violet.DEFAULT} strokeWidth={2.5} dot={{ r: 4, fill: '#FFFFFF' }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function BreakdownTable({ b, cities, venues, themes }: {
  b: { data: Breakdown; shape: { category: Dimension; group: Dimension | 'none'; type: ReportType }; filters: typeof EMPTY_FILTERS };
  cities: City[]; venues: Venue[]; themes: Theme[];
}) {
  const { data, shape, filters } = b;
  const catLabel = CATEGORY_OPTIONS.find((o) => o.value === shape.category)!.label;
  const groupLabel = shape.group === 'none' ? null : GROUP_OPTIONS.find((o) => o.value === shape.group)!.label;
  const applied = [
    filters.cityId && `Location: ${cities.find((c) => c.id === filters.cityId)?.name}`,
    filters.venueId && `Venue: ${venues.find((v) => v.id === filters.venueId)?.name}`,
    filters.themeId && `Event type: ${themes.find((t) => t.id === filters.themeId)?.name}`,
    filters.gender && `Gender: ${filters.gender === 'MALE' ? 'Male' : 'Female'}`,
    (filters.ageMin || filters.ageMax) && `Age: ${filters.ageMin || 'any'} to ${filters.ageMax || 'any'}`,
    (filters.dateFrom || filters.dateTo) && `Event date: ${filters.dateFrom || 'any'} to ${filters.dateTo || 'any'}`,
  ].filter(Boolean);
  const cols = data.columns;

  return (
    <section aria-label="Report" className="flex flex-col gap-4">
      <div className="break-words rounded-admin bg-lilac px-5 py-3.5 leading-normal text-ink-soft sm:px-6">
        <p><strong className="text-ink">Category:</strong> {catLabel}{groupLabel && <> · <strong className="text-ink">Group:</strong> {groupLabel}</>} · <strong className="text-ink">Report:</strong> {REPORT_TYPES.find((t) => t.value === shape.type)!.label}</p>
        <p><strong className="text-ink">Filter currently applied:</strong> {applied.length ? applied.join(', ') : 'none'}</p>
      </div>
      {data.categories.length === 0 ? (
        <NothingHere title="No data for this report" />
      ) : (
        <TableCard label="Report table">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col" className={FIRST}>{catLabel}{groupLabel && <span className="block font-normal">{groupLabel}</span>}</th>
                {cols.map((c) => <th key={c} scope="col" className="text-right">{COLUMN_LABELS[c]}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.categories.map((c) => (
                <FragmentRows key={c.label} c={c} cols={cols} />
              ))}
            </tbody>
            <tfoot>
              <tr className="font-extrabold text-ink">
                <th scope="row" className={`${FIRST} border-t-2 border-t-ink bg-white text-left`}>Total</th>
                {cols.map((col) => <td key={col} className={`${NUMBER} border-t-2 border-t-ink ${negative(col, data.total)}`}>{cell(col, data.total)}</td>)}
              </tr>
            </tfoot>
          </table>
        </TableCard>
      )}
      <dl className="grid grid-cols-1 gap-x-5 leading-[1.45] text-ink-soft sm:grid-cols-[auto_1fr] sm:gap-y-1 print:text-[13px]">
        {cols.map((c) => <Meaning key={c} of={COLUMN_LABELS[c]}>{COLUMN_HELP[c]}</Meaning>)}
        {data.signupsHidden && <Meaning of="Signups">Not shown: a registration isn’t tied to a venue, an event or an event type.</Meaning>}
      </dl>
    </section>
  );
}

const Meaning = ({ of, children }: { of: string; children: ReactNode }) => (
  <div className="contents"><dt className="font-bold text-ink">{of}</dt><dd className="max-sm:mb-2">{children}</dd></div>
);

const negative = (col: keyof Metrics, m: Metrics) => (col === 'profit' && (m.profit ?? 0) < 0 ? 'text-error' : '');

function FragmentRows({ c, cols }: { c: CategoryRow; cols: (keyof Metrics)[] }) {
  // With groups under it, a category's row is their subtotal.
  const row = c.groups.length ? 'bg-mist' : 'bg-white';
  return (
    <>
      <tr className="font-bold text-ink">
        <th scope="row" className={`${FIRST} ${row} !font-bold`}>{c.label}</th>
        {cols.map((col) => <td key={col} className={`${NUMBER} ${row} ${negative(col, c.metrics)}`}>{cell(col, c.metrics)}</td>)}
      </tr>
      {c.groups.map((g) => (
        <tr key={g.label}>
          <th scope="row" className={`${FIRST} bg-white pl-10`}>{g.label}</th>
          {cols.map((col) => <td key={col} className={`${NUMBER} ${negative(col, g.metrics)}`}>{cell(col, g.metrics)}</td>)}
        </tr>
      ))}
    </>
  );
}

const PrintButton = () => <Button type="button" variant="ghost" onClick={() => window.print()} className="print:hidden">Print</Button>;

// The old admin's event report: every paid booking, then revenue,
// commissions, expenses and the profit or loss. Printable.
function EventStatement({ r }: { r: EventReport }) {
  const s = r.statement;
  const when = new Date(r.event.startsAt);
  // The event's own local time; the city is named right alongside.
  const timeZone = timeZoneForCity(r.event.city);
  return (
    <Card className="min-w-0 print:border-0 print:p-0 print:shadow-none">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-[1_1_18rem]">
          <h2 className="break-words text-step text-ink">Event report: #{r.event.number} {r.event.venue}</h2>
          <p className="mt-1 leading-normal text-ink-soft">
            {when.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone })} ·{' '}
            {when.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone })} · {r.event.city} · {r.event.theme} · {r.event.name}
          </p>
        </div>
        <PrintButton />
      </div>

      <h3 className="mb-1 text-title text-ink">Revenue</h3>
      {s.lines.length === 0 ? (
        <p className="mb-2 text-ink-soft">No paid bookings.</p>
      ) : (
        <ul className="mb-1">
          {/* On a phone, how they paid goes under the name. */}
          {s.lines.map((l) => (
            <li key={l.id} className="grid grid-cols-[2.6rem_1fr_auto] gap-x-2.5 border-b border-line py-2 leading-[1.4] text-ink-soft sm:grid-cols-[2.8rem_1.1fr_1fr_auto]">
              <span>#{l.badge}</span>
              <span className="min-w-0 break-words text-ink">{l.name}</span>
              <span className="min-w-0 break-words max-sm:order-last max-sm:col-span-2 max-sm:col-start-2">{l.method}{l.discountCode && <> · code {l.discountCode}</>}</span>
              <span className="whitespace-nowrap text-right tabular-nums text-ink">{money(l.amount)}</span>
            </li>
          ))}
        </ul>
      )}
      <StatementTotal label="Total revenue" amount={s.revenue} />

      <h3 className="mb-1 mt-6 text-title text-ink">Commissions</h3>
      {s.commissionLines.length === 0 ? (
        <p className="mb-2 text-ink-soft">No commission: no bookings made with an affiliate’s code.</p>
      ) : (
        s.commissionLines.map((c) => (
          <StatementLineRow key={`${c.affiliate}|${c.code}`} amount={-c.amount}>Affiliate: {c.affiliate}{c.code ? ` · code ${c.code}` : ''} ({countOf(c.bookings, 'booking', 'bookings')})</StatementLineRow>
        ))
      )}
      <StatementTotal label="Total commissions" amount={-s.commissions} />

      <h3 className="mb-1 mt-6 text-title text-ink">Expenses</h3>
      <StatementLineRow amount={-s.expenses}>Event expenses</StatementLineRow>
      <StatementTotal label="Total expenses" amount={-s.expenses} />

      <div className="mt-7 flex items-baseline justify-between gap-4 border-y-2 border-ink py-3">
        <span className="text-h2-admin text-ink">Profit/Loss</span>
        <span className={`text-[24px] font-extrabold leading-[1.2] tracking-[-0.02em] tabular-nums ${s.profit < 0 ? 'text-error' : 'text-moss'}`}>{money(s.profit)}</span>
      </div>
    </Card>
  );
}

const StatementLineRow = ({ amount, children }: { amount: number; children: ReactNode }) => (
  <div className="flex justify-between gap-4 py-2 leading-[1.4] text-ink-soft">
    <span className="min-w-0 break-words">{children}</span>
    <span className="whitespace-nowrap tabular-nums text-ink">{money(amount)}</span>
  </div>
);

/**
 * "Commissions due to affiliates", as Gil set it out: a line per booking
 * made with an affiliate's code, a subtotal for each affiliate, and a total
 * at the bottom. Printable.
 */
function CommissionTable({ r }: { r: CommissionReport }) {
  const day = (l: CommissionReport['groups'][number]['lines'][number]) =>
    new Date(l.startsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'numeric', year: '2-digit', timeZone: timeZoneForCity(l.location) });
  return (
    <section aria-labelledby="commissions" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-[1_1_18rem]">
          <h2 id="commissions" className="text-step text-ink">Commissions due to affiliates</h2>
          <p className="mt-1 max-w-[52em] leading-normal text-ink-soft">Bookings made with an affiliate’s code at events that have happened. Refunded and cancelled bookings, and cancelled events, aren’t included.</p>
        </div>
        <PrintButton />
      </div>
      {r.groups.length === 0 ? <NothingHere title="No commissions for this filter" /> : (
        <TableCard label="Commissions">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col" className={FIRST}>Affiliate</th><th scope="col">Event</th><th scope="col">Event date</th><th scope="col">Location</th>
                <th scope="col" className="text-right">Event cost</th><th scope="col">Affiliate code</th>
                <th scope="col" className="text-right">Commission</th><th scope="col" className="text-right">Commission due</th>
              </tr>
            </thead>
            <tbody>
              {r.groups.map((g) => (
                <Fragment key={g.affiliate}>
                  {g.lines.map((l) => (
                    <tr key={l.bookingId} className="[&>*]:align-top">
                      <th scope="row" className={`${FIRST} bg-white !font-bold text-ink`}>{l.affiliate}</th>
                      <td className="max-lg:min-w-[210px]">{l.event}</td>
                      <td className="whitespace-nowrap">{day(l)}</td>
                      <td>{l.location}</td>
                      <td className={NUMBER}>{money(l.eventCost)}</td>
                      <td className="font-semibold text-ink">{l.code}</td>
                      <td className={NUMBER}>{l.percent}%</td>
                      <td className={`${NUMBER} print:whitespace-normal`}><span className="font-semibold text-ink">{money(l.commission)}</span> ({l.percent}% × {money(l.eventCost)})</td>
                    </tr>
                  ))}
                  <tr className="font-bold text-ink">
                    <th scope="row" colSpan={7} className="bg-mist !font-bold"><span className={WHOLE_ROW}>{g.affiliate} total ({countOf(g.bookings, 'booking', 'bookings')})</span></th>
                    <td className={`${NUMBER} bg-mist`}>{money(g.total)}</td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-extrabold text-ink">
                <th scope="row" colSpan={7} className="border-t-2 border-t-ink text-left"><span className={WHOLE_ROW}>Total commission due ({countOf(r.bookings, 'booking', 'bookings')})</span></th>
                <td className={`${NUMBER} border-t-2 border-t-ink`}>{money(r.total)}</td>
              </tr>
            </tfoot>
          </table>
        </TableCard>
      )}
    </section>
  );
}

function StatementTotal({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex justify-end gap-6 border-t border-field pt-2 font-extrabold text-ink">
      <span>{label}:</span>
      <span className="min-w-[7rem] text-right tabular-nums">{money(amount)}</span>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-3 last:border-0 last:pb-0">
      <span className="text-ink-soft">{label}</span><span className="font-bold text-ink">{value}</span>
    </div>
  );
}

/** Search every event by number, date, type, name, venue or city, then pick one. */
function EventPicker({ events, search, onSearch, selected, onSelect }: {
  events: EventOption[]; search: string; onSearch: (s: string) => void; selected: string; onSelect: (id: string) => void;
}) {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = words.length ? events.filter((e) => { const t = eventOptionLabel(e).toLowerCase(); return words.every((w) => t.includes(w)); }) : events;
  const shown = matching.slice(0, EVENT_OPTIONS_SHOWN);
  // The chosen event stays in the list even when the search leaves it out.
  const current = events.find((e) => e.id === selected);
  const options = current && !shown.includes(current) ? [current, ...shown] : shown;
  return (
    <>
      <Field label="Find an event">
        <Input value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Event number, date, type, venue or city" />
      </Field>
      <Field label="Event" className="!mb-2.5">
        <Select value={selected} onChange={(e) => onSelect(e.target.value)}>
          {options.map((e) => <option key={e.id} value={e.id}>{eventOptionLabel(e)}</option>)}
        </Select>
      </Field>
      <p className={HELP}>
        {words.length ? `${matching.length.toLocaleString()} of ${countOf(events.length, 'event', 'events')} ${matching.length === 1 ? 'matches' : 'match'}.` : `${countOf(events.length, 'event', 'events')}, newest first.`}
        {matching.length > shown.length && ` Showing the first ${shown.length}: search to narrow it down.`}
      </p>
    </>
  );
}

function ReportTable({ title, rows }: { title: string; rows: OverviewRow[] }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h3 className="text-h2-admin text-ink">{title}</h3>
      <TableCard label={title}>
        <table className="admin-table">
          <thead>
            <tr><th scope="col" className={FIRST}>Name</th>{['Attendees', 'Revenue', 'Expenses', 'Profit / loss'].map((h) => <th key={h} scope="col" className="text-right">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row" className={`${FIRST} bg-white !font-bold text-ink`}>{r.name}</th>
                <td className={NUMBER}>{r.attendees}</td>
                <td className={NUMBER}>{money(r.revenue)}</td>
                <td className={NUMBER}>{r.expenses === null ? '-' : money(r.expenses)}</td>
                {/* Losses read as -$120, not ($120) or $-120. */}
                <td className={`${NUMBER} font-bold ${r.profit === null ? '' : r.profit < 0 ? 'text-error' : 'text-moss'}`}>
                  {r.profit === null ? '-' : money(r.profit)}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5}>No data for this filter.</td></tr>}
          </tbody>
        </table>
      </TableCard>
    </section>
  );
}

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { eventDateLabel, eventListDate, eventTime, localToday, pacificDateTime, stepMonth } from '../src/dates.js';
import { communityOptions, eventMonths, eventOccursOnDate, filterEvents, isHalloweenCandyEvent, selectFeaturedEvent, selectVisibleEvents, validEvent } from '../src/events.js';

const event = (id, overrides = {}) => ({
  id, title: id, date: '2026-10-05', startTime: '10:00', endTime: '12:00',
  city: 'Merced', category: 'Festivals & community', description: '', ...overrides,
});
const ids = events => events.map(row => row.id);
const at = value => new Date(value);

test('regional listings appear in community options and filter by their published city', () => {
  const records = [
    event('local'),
    event('tree-lane', { city: 'Fresno', allDay: true, endDate: '2026-10-12', timeNote: 'Open evenings only', startTime: null, endTime: null }),
    event('merry-mile', { city: 'Clovis' }),
    event('missing-city', { city: '' }),
  ].filter(validEvent);
  assert.deepEqual(communityOptions(records, [{ city: 'Clovis' }]),
    ['Merced', 'Atwater', 'McSwain', 'Mariposa', 'Clovis', 'Fresno']);
  const fresno = filterEvents(records, { city: 'Fresno' });
  assert.deepEqual(ids(fresno), ['tree-lane']);
  assert.equal(eventTime(fresno[0]), 'Check event hours');
});

test('light shows use the catalog flag and retain date and community filtering', () => {
  const records = [
    event('old-display', { lightShow: true, date: '2026-10-04' }),
    event('active-display', { lightShow: true, date: '2026-10-04', endDate: '2026-10-09', allDay: true, startTime: null, endTime: null }),
    event('lighted-parade', { title: 'Holiday Parade of Lights' }),
    event('regional-display', { city: 'Fresno', lightShow: true }),
  ];
  const filtered = filterEvents(records, { lightShowsOnly: true, city: 'Merced' });
  assert.deepEqual(ids(selectVisibleEvents(filtered, { now: at('2026-10-05T18:00:00Z') })), ['active-display']);
  assert.deepEqual(ids(filterEvents(records, { lightShowsOnly: true, city: 'Fresno' })), ['regional-display']);
  assert.equal(filterEvents(records).length, records.length);
});

test('fresh default omits completed events and includes ongoing and later occurrences across months', () => {
  const records = [
    event('next-year', { date: '2027-01-01' }), event('past', { date: '2026-10-01' }),
    event('later', { startTime: '16:00', endTime: '18:00' }),
    event('ended', { endTime: '11:00' }), event('ongoing'),
    event('next-month', { date: '2026-11-01' }),
  ];
  const original = structuredClone(records);
  assert.deepEqual(ids(selectVisibleEvents(records, { now: at('2026-10-05T18:30:00Z') })),
    ['ongoing', 'later', 'next-month', 'next-year']);
  assert.deepEqual(records, original, 'Filtering and sorting must not rewrite history');
});

test('an ongoing event expires exactly at its published end, without rebuilding the catalog', () => {
  const records = [event('ongoing')];
  assert.deepEqual(ids(selectVisibleEvents(records, { now: at('2026-10-05T18:59:59Z') })), ['ongoing']);
  assert.deepEqual(selectVisibleEvents(records, { now: at('2026-10-05T19:00:00Z') }), []);
});

test('the featured slot uses the first active post whose event is available in its placement', () => {
  const race = event('turkey-trot', { date: '2026-11-21', endTime: null });
  const post = {
    title: 'Merced Turkey Trot', placements: ['events', 'toy-drive-events'],
    target: { type: 'event', id: race.id },
    startsAt: '2026-11-20T08:00:00-08:00', endsAt: '2026-11-22T00:00:00-08:00',
  };
  const feed = { posts: [
    null,
    { ...post, endsAt: 'invalid' },
    { ...post, target: { type: 'event', id: 'removed-event' } },
    post,
    { ...post, title: 'Lower priority' },
  ] };
  assert.equal(selectFeaturedEvent(feed, [race], { now: at('2026-11-20T15:59:59Z') }), null);
  const now = at('2026-11-20T16:00:00Z');
  assert.deepEqual(selectFeaturedEvent(feed, [race], { now }), { post, event: race });
  assert.deepEqual(selectFeaturedEvent(feed, [race], { now, placement: 'toy-drive-events' }), { post, event: race });
  assert.equal(selectFeaturedEvent(feed, [race], { now, placement: 'halloween-events' }), null);
  assert.equal(selectFeaturedEvent(feed, [], { now }), null);
  assert.equal(selectFeaturedEvent(null, [race], { now }), null);
  assert.equal(selectFeaturedEvent(feed, [race], { now: at('2026-11-22T08:00:00Z') }), null);
});

test('unknown ends and untimed date placeholders remain through their Pacific date only', () => {
  const records = [event('unknown-end', { endTime: null }), event('untimed', { startTime: null, endTime: null })];
  assert.deepEqual(ids(selectVisibleEvents(records, { now: at('2026-10-06T06:59:59Z') })), ['unknown-end', 'untimed']);
  assert.deepEqual(selectVisibleEvents(records, { now: at('2026-10-06T07:00:00Z') }), []);
  assert.equal(eventTime(records[1]), 'Time to be confirmed');
});

test('an all-day span covers every inclusive date and expires after its last Pacific day', () => {
  const field = event('field-of-honor', {
    date: '2026-11-07', endDate: '2026-11-14', allDay: true, startTime: null, endTime: null,
  });
  const records = [field];
  const original = structuredClone(records);
  assert.equal(eventTime(field), 'All day');
  for (let day = 7; day <= 14; day++) {
    const date = `2026-11-${String(day).padStart(2, '0')}`;
    assert.equal(eventOccursOnDate(field, date), true, date);
    assert.deepEqual(ids(selectVisibleEvents(records, { now: at('2026-11-07T20:00:00Z'), selectedDate: date })), ['field-of-honor']);
    assert.deepEqual(ids(selectVisibleEvents(records, { now: at(`${date}T20:00:00Z`) })), ['field-of-honor']);
  }
  for (const date of ['2026-11-06', '2026-11-15']) {
    assert.equal(eventOccursOnDate(field, date), false, date);
    assert.deepEqual(selectVisibleEvents(records, { now: at('2026-11-07T20:00:00Z'), selectedDate: date }), []);
  }
  assert.equal(selectVisibleEvents(records, { now: at('2026-11-15T07:59:59Z') }).length, 1);
  assert.equal(selectVisibleEvents(records, { now: at('2026-11-15T08:00:00Z') }).length, 0);
  assert.deepEqual(records, original, 'Span filtering must not rewrite the catalog');
});

test('all-day spans include intervening months and remain available across DST and year boundaries', () => {
  const fall = event('fall-display', {
    date: '2026-10-31', endDate: '2026-11-01', allDay: true, startTime: null, endTime: null,
  });
  for (const now of ['2026-11-01T08:30:00Z', '2026-11-01T09:30:00Z', '2026-11-02T07:59:59Z']) {
    assert.equal(selectVisibleEvents([fall], { now: at(now) }).length, 1, now);
  }
  assert.equal(selectVisibleEvents([fall], { now: at('2026-11-02T08:00:00Z') }).length, 0);
  const spring = event('spring-display', {
    date: '2026-03-07', endDate: '2026-03-08', allDay: true, startTime: null, endTime: null,
  });
  assert.equal(selectVisibleEvents([spring], { now: at('2026-03-09T06:59:59Z') }).length, 1);
  assert.equal(selectVisibleEvents([spring], { now: at('2026-03-09T07:00:00Z') }).length, 0);
  const long = event('winter-display', {
    date: '2026-11-30', endDate: '2027-01-02', allDay: true, startTime: null, endTime: null,
  });
  assert.deepEqual(eventMonths(long), ['2026-11', '2026-12', '2027-01']);
  for (const month of ['2026-11', '2026-12', '2027-01']) {
    assert.deepEqual(ids(selectVisibleEvents([long], { now: at('2026-11-30T20:00:00Z'), month })), ['winter-display'], month);
  }
  for (const month of ['2026-10', '2027-02']) assert.deepEqual(selectVisibleEvents([long], { now: at('2026-11-30T20:00:00Z'), month }), []);
  assert.equal(eventOccursOnDate(long, '2027-01-01'), true);
});

test('date-only labels expose full spans while one-day and legacy labels stay precise', () => {
  const allDay = event('one-day', { allDay: true, startTime: null, endTime: null });
  assert.equal(eventTime(allDay), 'All day');
  assert.equal(eventDateLabel(allDay), 'Monday, October 5, 2026');
  const multiDay = { ...allDay, date: '2026-11-07', endDate: '2026-11-14' };
  const label = eventDateLabel(multiDay, { month: 'long', day: 'numeric', year: 'numeric' });
  assert.match(label, /November 7.*14, 2026/);
  assert.equal(eventTime(event('legacy')), '10 AM–12 PM');
  assert.equal(eventTime(event('placeholder', { allDay: false, startTime: null, endTime: null })), 'Time to be confirmed');
  assert.deepEqual(eventMonths(event('single')), ['2026-10']);
});

test('Pacific midnight, month/year rollover and leap day work independently of UTC date', () => {
  const records = [event('year-end', { date: '2026-12-31', startTime: '23:00', endTime: null }), event('new-year', { date: '2027-01-01' })];
  assert.equal(localToday(at('2027-01-01T07:59:59Z')), '2026-12-31');
  assert.deepEqual(ids(selectVisibleEvents(records, { now: at('2027-01-01T07:59:59Z') })), ['year-end', 'new-year']);
  assert.deepEqual(ids(selectVisibleEvents(records, { now: at('2027-01-01T08:00:00Z') })), ['new-year']);
  assert.deepEqual(pacificDateTime(at('2027-01-01T08:00:00Z')), { date: '2027-01-01', time: '00:00' });
  assert.equal(localToday(at('2028-03-01T07:59:59Z')), '2028-02-29');
  assert.equal(stepMonth('2026-12', 1), '2027-01');
  assert.equal(stepMonth('2027-01', -1), '2026-12');
});

test('DST changes use Pacific wall time and preserve ongoing events through both fall-back hours', () => {
  const fall = [event('fall', { date: '2026-11-01', startTime: '00:30', endTime: '03:00' })];
  for (const now of ['2026-11-01T08:30:00Z', '2026-11-01T09:30:00Z', '2026-11-01T10:59:59Z']) {
    assert.deepEqual(ids(selectVisibleEvents(fall, { now: at(now) })), ['fall']);
  }
  assert.deepEqual(selectVisibleEvents(fall, { now: at('2026-11-01T11:00:00Z') }), []);
  const spring = [event('spring', { date: '2026-03-08', startTime: '01:00', endTime: '03:00' })];
  assert.equal(selectVisibleEvents(spring, { now: at('2026-03-08T09:59:59Z') }).length, 1);
  assert.equal(selectVisibleEvents(spring, { now: at('2026-03-08T10:00:00Z') }).length, 0);
});

test('visitor and build-host timezone cannot change the Pacific cutoff', () => {
  const script = `import { localToday } from './src/dates.js'; console.log(localToday(new Date('2027-01-01T06:00:00Z')));`;
  for (const TZ of ['UTC', 'Asia/Tokyo', 'America/New_York']) {
    assert.equal(execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: new URL('../', import.meta.url), env: { ...process.env, TZ }, encoding: 'utf8',
    }).trim(), '2026-12-31');
  }
});

test('month and day browsing never restore expired records and keep explicit sorting', () => {
  const records = [
    event('z-ongoing'), event('a-later', { startTime: '15:00', endTime: '16:00' }),
    event('ended-today', { endTime: '11:00' }), event('a-past', { date: '2026-10-01' }),
    event('future', { date: '2026-11-01' }),
    event('active-span', { date: '2026-09-28', endDate: '2026-10-06', allDay: true, startTime: null, endTime: null }),
  ];
  const now = at('2026-10-05T18:30:00Z');
  assert.deepEqual(ids(selectVisibleEvents(records, { now, month: '2026-10' })), ['z-ongoing', 'a-later', 'active-span']);
  assert.deepEqual(ids(selectVisibleEvents(records, { now, month: '2026-10', selectedDate: '2026-10-05' })), ['z-ongoing', 'a-later', 'active-span']);
  assert.deepEqual(ids(selectVisibleEvents(records, { now, selectedDate: '2026-10-01' })), []);
  assert.deepEqual(ids(selectVisibleEvents(records, { now, month: '2026-09' })), []);
  assert.deepEqual(ids(selectVisibleEvents(records, { now, month: '2026-10', sort: 'desc' })), ['active-span', 'a-later', 'z-ongoing']);
  assert.deepEqual(ids(selectVisibleEvents(records, { now, month: '2026-10', sort: 'title' })), ['a-later', 'active-span', 'z-ongoing']);
  assert.deepEqual(ids(selectVisibleEvents(records, { now })), ['z-ongoing', 'a-later', 'active-span', 'future']);
});

test('ongoing listing cards show the last date, without changing event details', () => {
  const span = event('exhibit', { date: '2026-11-04', endDate: '2026-12-10', allDay: true, startTime: null, endTime: null });
  assert.deepEqual(eventListDate(span, '2026-12-05'), { badgeDate: '2026-12-10', label: 'Through Dec 10, 2026' });
  assert.equal(eventListDate(span, '2026-11-03').badgeDate, '2026-11-04');
  assert.match(eventDateLabel(span), /November 4.*December 10/);
  assert.deepEqual(eventListDate(event('single'), '2026-10-05'), { badgeDate: '2026-10-05', label: 'Oct 5, 2026' });
});

test('explicit recurring occurrences roll forward without manufacturing additional dates', () => {
  const records = ['2026-10-01', '2026-10-08', '2026-10-15'].map(date => event(`weekly-${date}`, { date }));
  assert.deepEqual(ids(selectVisibleEvents(records, { now: at('2026-10-05T18:00:00Z') })), ['weekly-2026-10-08', 'weekly-2026-10-15']);
  assert.deepEqual(selectVisibleEvents(records, { now: at('2026-10-16T18:00:00Z') }), []);
});

test('ghost filter requires explicit trick/trunk-or-treat or Halloween candy content', () => {
  for (const title of ['Trunk or Treat', 'Trunk‑or‑Treat', 'Trick-or-treating', 'Halloween candy walk', 'Boo Bash with candies']) {
    assert.equal(isHalloweenCandyEvent(event('match', { title })), true, title);
  }
  assert.equal(isHalloweenCandyEvent(event('description', { title: 'Fall celebration', description: 'A 30-car trunk-or-treat loop.' })), true);
  for (const title of ['October market', 'Halloween concert', 'Fall harvest festival', 'Candy-making workshop', 'Boo Bash games and crafts']) {
    assert.equal(isHalloweenCandyEvent(event('no-match', { title })), false, title);
  }
});

const catalog = JSON.parse(readFileSync(new URL('./fixtures/halloween-catalog.json', import.meta.url), 'utf8'));
test('the historical fixture identifies all five verified trunk-or-treats and excludes unrelated Halloween parties', () => {
  const matches = new Set(ids(selectVisibleEvents(filterEvents(catalog.events, { halloweenOnly: true }), { now: at('2026-10-05T18:00:00Z') })));
  for (const id of [
    'merced-lao-family-trunk-or-treat-2026-10-16', 'trunk-or-treat-tarmac-2026-10-23',
    '6th-annual-cops-for-critters-car-show-2026-10-24', 'city-of-atwater-trunk-or-treat-2026-10-24',
    'yosemite-church-fall-family-fun-night-2026-10-31',
  ]) assert.ok(matches.has(id), id);
  assert.equal(matches.has('halloween-party-tarmac-2026-10-30'), false);
});

test('ghost toggle composes with search, community, category and explicit date filters, including empty results', () => {
  const records = [
    event('tarmac', { title: 'Trunk or Treat — The Tarmac', date: '2026-10-23', city: 'Atwater' }),
    event('atwater', { title: 'City of Atwater Trunk or Treat', date: '2026-10-24', city: 'Atwater' }),
    event('merced', { title: 'Merced Trunk-or-Treat', date: '2026-10-24' }),
    event('party', { title: 'Halloween Party', date: '2026-10-30', city: 'Atwater' }),
  ];
  const filters = { halloweenOnly: true, query: 'trunk', city: 'Atwater', category: 'Festivals & community' };
  const matched = filterEvents(records, filters);
  assert.deepEqual(ids(matched), ['tarmac', 'atwater']);
  assert.deepEqual(ids(selectVisibleEvents(matched, { now: at('2026-10-23T18:00:00Z'), selectedDate: '2026-10-24' })), ['atwater']);
  assert.deepEqual(selectVisibleEvents(matched, { now: at('2026-10-23T18:00:00Z'), selectedDate: '2026-10-25' }), []);
  assert.deepEqual(filterEvents(records, { ...filters, category: 'Sports' }), []);
  const partySearch = { query: 'Halloween Party', city: 'Atwater' };
  assert.equal(filterEvents(records, { ...partySearch, halloweenOnly: true }).length, 0);
  assert.deepEqual(ids(filterEvents(records, { ...partySearch, halloweenOnly: false })), ['party']);
});

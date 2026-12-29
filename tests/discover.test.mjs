import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validatePresentation } from '../src/discover-config.js';
import { calendarHome, initialSelection } from '../src/discover.js';
import { selectFeaturedEvent } from '../src/events.js';

const now = new Date('2027-10-30T10:00:00-07:00');
const events = [
  { id: 'candy', title: 'Trunk or Treat', date: '2027-10-31', category: 'Festival' },
  { id: 'run', title: 'Toy drive fun run', date: '2027-11-02', category: 'Walk' },
  { id: 'street', title: 'Village lights', lightShow: true, date: '2027-10-30', endTime: '11:00' },
  { id: 'old', title: 'Older lights', lightShow: true, date: '2027-10-29' },
];
const places = [{ id: 'bin', status: 'accepting', title: 'Toy collection', location: 'Example', endDate: '2027-10-30' }];
const button = (id, target = { type: 'section', id }) => ({ id, icon: 'gift', label: id, target, enabled: true });
const feed = shortcuts => ({ discover: { version: 1, shortcuts }, posts: [] });

test('the public settings pass the same validator used by the app editor', () => {
  const source = JSON.parse(readFileSync(new URL('../public/featured-posts.json', import.meta.url)));
  validatePresentation(source);
});

test('seasonal switches never create empty destinations or revive old links', () => {
  const buttons = ['toy-drive-events','halloween-events','toy-drop-offs','light-shows'].map(id => button(id));
  const read = (list, date = now) => calendarHome(feed(list), events, places, date).shortcuts.map(x => x.id);
  assert.deepEqual(read(buttons), buttons.map(x => x.id));
  assert.deepEqual(read(buttons.map(x => ({ ...x, enabled: false }))), []);
  assert.deepEqual(read([]), []);
  assert.deepEqual(read(buttons, new Date('2027-11-01T00:00:00-07:00')), ['toy-drive-events']);
  assert.deepEqual(read(buttons, new Date('2027-11-03T00:00:00-07:00')), []);
  assert.equal(calendarHome(null, events, places, now).current.length, 3);
});

test('site buttons follow feed order, type, surface and current public matches', () => {
  const settings = feed([
    button('walks', { type: 'collection', categories: ['Walk'] }),
    button('past', { type: 'event', id: 'old' }),
    { ...button('app', { type: 'url', href: '/app' }), surface: 'app' },
    button('picks', { type: 'collection', eventIds: ['old', 'candy'] }),
    { ...button('visit', { type: 'url', href: '/festival/#directions' }), surface: 'web', endsAt: '2027-10-30T10:01:00-07:00' },
    button('location', { type: 'drop-off', id: 'bin' }),
  ]);
  const { shortcuts } = calendarHome(settings, events, places, now);
  assert.deepEqual(shortcuts.map(x => x.id), ['walks', 'picks', 'visit', 'location']);
  assert.deepEqual(shortcuts[0].matches, [events[1]]);
  assert.deepEqual(shortcuts[1].matches, [events[0]]);
  assert.equal(shortcuts[2].target.href, 'https://community.gamechangersai.org/festival/#directions');
  assert.equal(shortcuts[3].record.id, 'bin');
});

test('shared event links take precedence over old directory URLs and round-trip encoded IDs', () => {
  assert.deepEqual(initialSelection('?event=a%2Bb%26c&view=toy-drop-offs'), { dialog: { type: 'event', id: 'a+b&c', shared: true }, shortcutId: '' });
  assert.deepEqual(initialSelection('?view=toy-drop-offs'), { dialog: null, shortcutId: 'toy-drop-offs' });
  assert.deepEqual(initialSelection(''), { dialog: null, shortcutId: '' });
});

test('featured switches suppress a single card or every card', () => {
  const post = { id: 'post', title: 'Town festival', placements: ['events'], target: { type: 'event', id: 'candy' } };
  const source = { ...feed([]), posts: [post] };
  assert.equal(selectFeaturedEvent(source, events, { now }).event.id, 'candy');
  assert.equal(selectFeaturedEvent({ ...source, posts: [{ ...post, enabled: false }] }, events, { now }), null);
  assert.equal(selectFeaturedEvent({ ...source, discover: { ...source.discover, featuredEnabled: false } }, events, { now }), null);
});

test('bad publishing data fails validation before deployment', () => {
  const item = button('light-shows');
  for (const shortcuts of [[item, item], [{ ...item, enabled: 'true' }], [{ ...item, startsAt: '2027-02-30T10:00:00-08:00' }],
    [{ ...item, endsAt: '2027-10-31' }], [button('x', { type: 'url', href: 'javascript:bad()' })]]) {
    assert.throws(() => validatePresentation(feed(shortcuts)), /Invalid Discover/);
  }
});

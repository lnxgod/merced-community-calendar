import { eventEndDate, pacificDateTime, stepMonth } from './dates.js';
import { toyDriveType } from './toy-drives.js';

const CORE_COMMUNITIES = ['Merced', 'Atwater', 'McSwain', 'Mariposa'];

export function validEvent(event) {
  return Boolean(event && typeof event.id === 'string' && typeof event.title === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(event.date) && typeof event.city === 'string'
    && event.city.trim() && typeof event.category === 'string');
}

export function communityOptions(events, dropOffLocations) {
  const published = [...new Set([...events, ...dropOffLocations].map(record => record.city).filter(Boolean))];
  return [...CORE_COMMUNITIES, ...published.filter(city => !CORE_COMMUNITIES.includes(city)).sort()];
}

export function eventOccursOnDate(event, date) {
  return event.date <= date && eventEndDate(event) >= date;
}

export function eventOverlapsMonth(event, month) {
  return event.date.slice(0, 7) <= month && eventEndDate(event).slice(0, 7) >= month;
}

export function eventMonths(event) {
  const months = [];
  const last = eventEndDate(event).slice(0, 7);
  for (let month = event.date.slice(0, 7); month <= last; month = stepMonth(month, 1)) {
    months.push(month);
    if (month === last) break;
  }
  return months;
}

export function isHalloweenCandyEvent(event) {
  const text = `${event.title ?? ''} ${event.description ?? ''}`.toLowerCase().replace(/[‐‑‒–—]/g, '-');
  return /\b(?:trunk|trick)[\s-]+or[\s-]+treat(?:ing)?\b/.test(text)
    || (/\b(?:halloween|boo bash)\b/.test(text) && /\b(?:candy|candies)\b/.test(text));
}

export function filterEvents(events, { query = '', city = 'all', category = 'all', halloweenOnly = false, lightShowsOnly = false, toyDrive = 'all' } = {}) {
  const search = query.trim().toLowerCase();
  return events.filter(event => toyDriveType(event) !== 'drop-off'
    && (city === 'all' || event.city === city)
    && (category === 'all' || event.category === category)
    && (!halloweenOnly || toyDrive !== 'all' || isHalloweenCandyEvent(event))
    && (!lightShowsOnly || event.lightShow === true)
    && (toyDrive === 'all' || toyDriveType(event) === (toyDrive === 'drop-offs' ? 'drop-off' : 'event'))
    && (!search || [event.title, event.description, event.location, event.city, event.category]
      .filter(Boolean).join(' ').toLowerCase().includes(search)));
}

function hasNotEnded(event, current) {
  if (event.allDay) return eventEndDate(event) >= current.date;
  if (event.date !== current.date) return event.date > current.date;
  // Unknown ends and untimed date placeholders stay visible for their Pacific
  // date; do not invent an end time or mislabel a placeholder as all-day.
  return event.endTime == null || event.endTime > current.time;
}

export function selectVisibleEvents(events, { now = new Date(), month = null, selectedDate = null, sort = 'asc' } = {}) {
  const current = pacificDateTime(now);
  if ((selectedDate && selectedDate < current.date) || (!selectedDate && month && month < current.date.slice(0, 7))) return [];
  const firstVisibleDate = selectedDate ?? (month && month > current.date.slice(0, 7) ? `${month}-01` : current.date);
  const visibleDate = event => event.date < firstVisibleDate ? firstVisibleDate : event.date;
  return events.filter(event => hasNotEnded(event, current) && (selectedDate
    ? eventOccursOnDate(event, selectedDate) : month ? eventOverlapsMonth(event, month) : true))
    .sort((a, b) => {
      const chronological = visibleDate(a).localeCompare(visibleDate(b))
        || (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99')
        || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
      return sort === 'title' ? a.title.localeCompare(b.title) || chronological
        : chronological * (sort === 'desc' ? -1 : 1);
    });
}

export function selectFeaturedEvent(feed, upcomingEvents, { now = new Date(), placement = 'events' } = {}) {
  if (!Array.isArray(feed?.posts) || feed.discover?.featuredEnabled === false) return null;
  for (const post of feed.posts) {
    if (post?.enabled !== undefined && post.enabled !== true) continue;
    if (post?.target?.type !== 'event' || typeof post.title !== 'string' || !post.title.trim()
      || !Array.isArray(post.placements) || !post.placements.includes(placement)) continue;
    const starts = post.startsAt == null ? -Infinity : Date.parse(post.startsAt);
    const ends = post.endsAt == null ? Infinity : Date.parse(post.endsAt);
    if (!(starts <= now && now < ends)) continue;
    const event = upcomingEvents.find(candidate => candidate.id === post.target.id);
    if (event) return { post, event };
  }
  return null;
}

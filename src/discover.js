import { EMPTY_DISCOVER, availableShortcuts, readDiscover } from './discover-config.js';
import { selectVisibleEvents, isHalloweenCandyEvent, filterEvents } from './events.js';
import { localToday } from './dates.js';
import { selectDropOffLocations } from './drop-offs.js';
import { toyDriveType } from './toy-drives.js';

export function calendarHome(feed, events, locations, now) {
  const config = Array.isArray(feed?.posts) ? readDiscover(feed.discover) : EMPTY_DISCOVER;
  const current = selectVisibleEvents(filterEvents(events), { now });
  const shortcuts = availableShortcuts(config, {
    events: current, locations: selectDropOffLocations(locations, { now }), today: localToday(now), now, surface: 'web',
    isCandy: isHalloweenCandyEvent, isToyEvent: event => toyDriveType(event) === 'event',
  });
  return { config, current, shortcuts };
}

export function initialSelection(search) {
  const params = new URLSearchParams(search);
  const eventId = params.get('event');
  return {
    dialog: eventId ? { type: 'event', id: eventId, shared: true } : null,
    shortcutId: !eventId && params.get('view') === 'toy-drop-offs' ? 'toy-drop-offs' : '',
  };
}

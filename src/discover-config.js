// Shared, bundled contract for Around Town mobile and the public calendar.
// Only data crosses the network. All destinations and behaviors are defined here.
export const COMMUNITIES = 'Merced · Atwater · McSwain';
export const SECTION_IDS = ['toy-drop-offs', 'toy-drive-events', 'halloween-events', 'light-shows'];
export const ICONS = ['gift', 'calendar', 'ghost', 'sparkles', 'store', 'heart', 'map', 'star', 'external'];
export const EMPTY_DISCOVER = {
  version: 1, subtitle: COMMUNITIES, featuredEnabled: false, halloweenThemeEnabled: false, shortcuts: [],
};

// A posts-only feed predates remote switches. An explicit empty array, on the
// other hand, intentionally retires every shortcut.
const LEGACY_DISCOVER = {
  ...EMPTY_DISCOVER, featuredEnabled: true, halloweenThemeEnabled: true,
  shortcuts: [
    ['halloween-events', 'Trunk-or-Treats', 'ghost'],
    ['toy-drop-offs', 'Toy drop-offs', 'gift'],
    ['toy-drive-events', 'Toy-drive events', 'calendar'],
    ['light-shows', 'Light shows', 'sparkles'],
  ].map(([id, label, icon]) => ({ id, label, icon, enabled: true, target: { type: 'section', id } })),
};

export function readText(value, limit) {
  return typeof value === 'string' && value.trim() && value.length <= limit
    && !/[\u0000-\u001f\u007f]/.test(value) ? value.trim() : '';
}

export function readUrl(value) {
  if (!readText(value, 2048) || !/^(?:https:\/\/[^/]|\/(?!\/))/i.test(value) || /[\s\\]/.test(value)) return null;
  try {
    const url = new URL(value, 'https://community.gamechangersai.org/');
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch { return null; }
}

export function readTime(value, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)) return NaN;
  const day = value.slice(0, 10);
  const date = new Date(day + 'T12:00:00Z');
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== day) return NaN;
  return Date.parse(value);
}

export function readTarget(value, forButton = false) {
  const type = value?.type;
  const id = readText(value?.id, 200);
  if (type === 'url') {
    const url = readUrl(value.href);
    return url ? { type, href: url.href } : null;
  }
  if ((type === 'event' || type === 'drop-off') && id) return { type, id };
  if (type === 'section' && (SECTION_IDS.includes(id) || (!forButton && id === 'events'))) return { type, id };
  if (!forButton && type === 'shortcut' && id) return { type, id };
  if (forButton && type === 'collection') {
    // Explicit membership or a live category list. No remote query language.
    const fields = ['eventIds', 'categories'].filter(key => value[key] !== undefined);
    if (fields.length !== 1) return null;
    const [key] = fields;
    const items = value[key];
    if (Array.isArray(items) && items.length && items.length <= 200 && items.every(s => readText(s, 200))) {
      return { type, [key]: [...new Set(items.map(s => s.trim()))] };
    }
  }
  return null;
}

export function readDiscover(config, { strict = false } = {}) {
  if (config === undefined) return LEGACY_DISCOVER;
  const invalid = reason => {
    if (strict) throw new Error('Invalid Discover settings — ' + reason);
    return EMPTY_DISCOVER;
  };
  if (config?.version !== 1 || !Array.isArray(config.shortcuts) || config.shortcuts.length > 32) return invalid('version or shortcuts');
  const { featuredEnabled = true, halloweenThemeEnabled = false, subtitle = COMMUNITIES } = config;
  if (typeof featuredEnabled !== 'boolean' || typeof halloweenThemeEnabled !== 'boolean' || !readText(subtitle, 64)) return invalid('switches or subtitle');
  const shortcuts = [];
  const ids = new Set();
  for (const item of config.shortcuts) {
    const id = readText(item?.id, 64);
    const label = readText(item?.label, 32);
    const target = readTarget(item?.target, true);
    const startsAt = readTime(item?.startsAt, -Infinity);
    const endsAt = readTime(item?.endsAt, Infinity);
    const surface = item?.surface ?? 'both';
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || ids.has(id) || !label || !target || !ICONS.includes(item.icon)
      || typeof item.enabled !== 'boolean' || !(startsAt < endsAt) || !['app', 'web', 'both'].includes(surface)) {
      invalid('shortcut ' + (id || '(missing ID)'));
      continue;
    }
    ids.add(id);
    shortcuts.push({ id, label, icon: item.icon, target, enabled: item.enabled, startsAt, endsAt, surface });
  }
  return { version: 1, subtitle: subtitle.trim(), featuredEnabled, halloweenThemeEnabled, shortcuts };
}

// Pass only current, eligible records, before applying the visitor's filters.
// This keeps a selected button reachable even when the visitor narrows to zero.
export function availableShortcuts(config, { events, locations, now, today, surface, isCandy, isToyEvent }) {
  const available = [];
  const seenSections = new Set();
  for (const item of config.shortcuts) {
    if (!item.enabled || now < item.startsAt || now >= item.endsAt
      || (item.surface && item.surface !== 'both' && item.surface !== surface)) continue;
    const { target } = item;
    let matches;
    let record;
    if (target.type === 'section') {
      if (seenSections.has(target.id)) continue;
      if (target.id === 'toy-drop-offs' && !locations.length) continue;
      if (target.id === 'toy-drive-events') matches = events.filter(isToyEvent);
      if (target.id === 'light-shows') matches = events.filter(event => event.lightShow === true);
      if (target.id === 'halloween-events') {
        if (today.slice(5, 7) !== '10') continue;
        matches = events.filter(event => event.date.startsWith(today.slice(0, 7)) && isCandy(event));
      }
      seenSections.add(target.id);
    } else if (target.type === 'collection') {
      const keys = new Set(target.eventIds || target.categories);
      matches = events.filter(event => keys.has(target.eventIds ? event.id : event.category));
    } else if (target.type === 'event' || target.type === 'drop-off') {
      record = (target.type === 'event' ? events : locations).find(row => row.id === target.id);
      if (!record) continue;
    }
    if (matches && !matches.length) continue;
    available.push({ ...item, matches, record });
  }
  return available;
}

export function isListShortcut(item) {
  return item?.target.type === 'section' || item?.target.type === 'collection';
}

// Publication and the private preview use the same strict checks. Runtime
// readers can skip a malformed button without losing access to the calendar.
export function validatePresentation(feed) {
  if (!Array.isArray(feed?.posts) || feed.posts.length > 100) throw new Error('Expected up to 100 featured posts.');
  const config = readDiscover(feed.discover, { strict: true });
  const ids = new Set();
  for (const post of feed.posts) {
    const id = readText(post?.id, 100);
    const target = readTarget(post?.target);
    if (!id || ids.has(id)) throw new Error('Each featured post needs a unique ID.');
    ids.add(id);
    const fail = field => { throw new Error(id + ' — check ' + field); };
    if (post.enabled !== undefined && typeof post.enabled !== 'boolean') fail('enabled');
    if (!readText(post.title, 96)) fail('title');
    if (!target) fail('destination');
    if (target.type === 'shortcut' && !config.shortcuts.some(item => item.id === target.id && isListShortcut(item))) fail('shortcut ID');
    if (!Array.isArray(post.placements) || !post.placements.length || !post.placements.every(slot => slot === 'events' || SECTION_IDS.includes(slot))) fail('placements');
    if (!(readTime(post.startsAt, -Infinity) < readTime(post.endsAt, Infinity))) fail('schedule and time zone');
    for (const [field, limit] of [['eyebrow', 28], ['summary', 200], ['actionLabel', 35]]) {
      if (post[field] !== undefined && !readText(post[field], limit)) fail(field);
    }
    if (post.theme !== undefined && !['default', 'toy-drive', 'halloween'].includes(post.theme)) fail('theme');
    if (post.image !== undefined && (readUrl(post.image?.url)?.origin !== 'https://community.gamechangersai.org'
      || !readText(post.image?.alt, 160))) fail('artwork URL or description');
  }
  return config;
}

import { useEffect, useMemo, useState } from 'react';
import { Header, Hero, FeaturedLinks, Footer, SubscribeBand } from './components/Layout.jsx';
import Filters from './components/Filters.jsx';
import Icon from './components/Icon.jsx';
import EventList from './components/EventList.jsx';
import DropOffLocations from './components/DropOffLocations.jsx';
import { selectDropOffLocations, validDropOffLocation } from './drop-offs.js';
import MiniCalendar from './components/MiniCalendar.jsx';
import { AboutDialog, Dialog, EventDialog, SubscribeDialog } from './components/Dialogs.jsx';
import { localToday, stepMonth } from './dates.js';
import { communityOptions, eventMonths, filterEvents, selectFeaturedEvent, selectVisibleEvents, validEvent } from './events.js';
import { calendarHome, initialSelection } from './discover.js';
import { withEventImages } from './images.js';

const DEFAULT_CONFIG = { published: false, icsUrl: 'https://community.gamechangersai.org/community.ics' };
const CATALOG_REFRESH_MS = 5 * 60_000;
async function readJson(url, signal) {
  const response = await fetch(url, { signal, cache: 'no-cache' });
  if (!response.ok) throw new Error(`Unable to load ${url}`);
  return response.json();
}
export default function App() {
  const [data, setData] = useState({ events: [], dropOffLocations: [], updatedAt: null });
  const [imageManifest, setImageManifest] = useState(null);
  const [featuredFeed, setFeaturedFeed] = useState(null);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [status, setStatus] = useState('loading');
  const [configStatus, setConfigStatus] = useState('loading');
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [category, setCategory] = useState('all');
  const [initial] = useState(() => initialSelection(window.location.search));
  const [shortcutId, setShortcutId] = useState(initial.shortcutId);
  const [now, setNow] = useState(() => new Date());
  const [browsingMonth, setBrowsingMonth] = useState(null);
  const [chosenDate, setSelectedDate] = useState(null);
  const [sort, setSort] = useState('asc');
  const [dialog, setDialog] = useState(initial.dialog);
  const today = localToday(now);
  const currentMonth = today.slice(0, 7);
  const activeMonth = browsingMonth && browsingMonth >= currentMonth ? browsingMonth : null;
  const month = activeMonth ?? currentMonth;
  const selectedDate = chosenDate && chosenDate >= today ? chosenDate : null;
  const upcoming = activeMonth === null;
  useEffect(() => {
    let timer;
    const refresh = () => {
      const current = new Date();
      setNow(current);
      clearTimeout(timer);
      timer = setTimeout(refresh, 60_000 - current.getTime() % 60_000);
    };
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    const read = file => readJson(`${import.meta.env.BASE_URL}${file}`, abort.signal);
    let hasCatalog = false;
    let refreshing = false;
    setStatus('loading');
    async function refreshCatalog() {
      if (refreshing || document.hidden) return;
      refreshing = true;
      await Promise.allSettled([read('events.json').then(payload => {
        if (abort.signal.aborted) return;
        if (!Array.isArray(payload?.events)) throw new Error('Invalid event catalog');
        hasCatalog = true;
        setData({ events: payload.events.filter(validEvent), dropOffLocations: Array.isArray(payload.dropOffLocations) ? payload.dropOffLocations.filter(validDropOffLocation) : [], updatedAt: payload.updatedAt });
        setStatus('ready');
      }).catch(() => {
        if (!abort.signal.aborted && !hasCatalog) setStatus('error');
      }), read('event-images.json').then(manifest => {
        if (!abort.signal.aborted) setImageManifest(manifest);
      }), read('featured-posts.json').then(feed => {
        if (!abort.signal.aborted && Array.isArray(feed?.posts)) setFeaturedFeed(feed);
      })]);
      refreshing = false;
    }
    read('calendar-config.json').then(payload => {
      if (abort.signal.aborted) return;
      if (!payload || typeof payload !== 'object') throw new Error('Invalid calendar configuration');
      setConfig({ ...DEFAULT_CONFIG, ...payload });
      setConfigStatus('ready');
    }).catch(() => {
      if (!abort.signal.aborted) setConfigStatus('error');
    });
    const restorePage = event => { if (event.persisted) refreshCatalog(); };
    refreshCatalog();
    const timer = setInterval(refreshCatalog, CATALOG_REFRESH_MS);
    window.addEventListener('focus', refreshCatalog);
    window.addEventListener('pageshow', restorePage);
    document.addEventListener('visibilitychange', refreshCatalog);
    return () => {
      abort.abort();
      clearInterval(timer);
      window.removeEventListener('focus', refreshCatalog);
      window.removeEventListener('pageshow', restorePage);
      document.removeEventListener('visibilitychange', refreshCatalog);
    };
  }, [retry]);
  const categories = useMemo(() => [...new Set(data.events.map(event => event.category))].sort(), [data.events]);
  const cities = useMemo(() => communityOptions(data.events, data.dropOffLocations), [data.events, data.dropOffLocations]);
  const months = useMemo(() => {
    const values = new Set([month, ...data.events.flatMap(eventMonths).filter(value => value >= currentMonth)]);
    for (let index = 0; index < 12; index++) values.add(stepMonth(currentMonth, index));
    return [...values].sort();
  }, [data.events, month, currentMonth]);
  const illustratedEvents = useMemo(() => withEventImages(data.events, imageManifest), [data.events, imageManifest]);
  const home = useMemo(() => calendarHome(featuredFeed, illustratedEvents, data.dropOffLocations, now),
    [featuredFeed, illustratedEvents, data.dropOffLocations, now]);
  const active = home.shortcuts.find(item => item.id === shortcutId && !['url', 'event'].includes(item.target.type));
  const section = active?.target.type === 'section' ? active.target.id : 'events';
  const toyDrive = section === 'toy-drop-offs' || active?.target.type === 'drop-off' ? 'drop-offs'
    : section === 'toy-drive-events' ? 'events' : 'all';
  useEffect(() => {
    if (status === 'ready' && featuredFeed && shortcutId && !active) setShortcutId('');
  }, [status, featuredFeed, shortcutId, active]);
  const matchingEvents = useMemo(() => filterEvents(active?.matches || home.current, { city, category, query }),
    [active, home.current, city, category, query]);
  const upcomingMatches = useMemo(() => selectVisibleEvents(matchingEvents, { now }), [matchingEvents, now]);
  const visibleEvents = useMemo(() => selectVisibleEvents(upcomingMatches, { now, month: activeMonth, selectedDate, sort }), [upcomingMatches, now, activeMonth, selectedDate, sort]);
  const selectedEvent = dialog?.type === 'event' ? home.current.find(event => event.id === dialog.id) : null;
  const missingSharedEvent = dialog?.shared && status === 'ready' && !selectedEvent;
  const featured = status === 'ready' && upcoming && toyDrive !== 'drop-offs' && home.config.featuredEnabled
    ? selectFeaturedEvent(featuredFeed, visibleEvents, { now, placement: section })
    : null;
  function showUpcoming() { setBrowsingMonth(null); setSelectedDate(null); setSort('asc'); }
  function setMonth(value) {
    if (value === 'upcoming') showUpcoming();
    else if (value >= currentMonth) { setBrowsingMonth(value); setSelectedDate(null); }
  }
  function selectDate(value) { if (value && value < today) return; setBrowsingMonth(month); setSelectedDate(value); }
  function resetFilters() { setQuery(''); setCity('all'); setCategory('all'); setShortcutId(''); showUpcoming(); }
  function onShortcut(item) {
    if (item.target.type === 'event') return onSelectEvent(item.record);
    if (item.target.type === 'drop-off') { setQuery(''); setCity('all'); }
    setShortcutId(old => old === item.id ? '' : item.id);
  }
  const dropOffLocations = useMemo(() => selectDropOffLocations(
    active?.target.type === 'drop-off' ? [active.record] : data.dropOffLocations, { query, city, now }),
  [active, data.dropOffLocations, query, city, now]);
  const onAbout = () => setDialog({ type: 'about' });
  const onSubscribe = () => setDialog({ type: 'subscribe' });
  const onSelectEvent = event => setDialog({ type: 'event', id: event.id });
  const onClose = () => {
    setDialog(null);
    if (dialog?.shared) {
      const url = new URL(window.location.href);
      url.searchParams.delete('event');
      window.history.replaceState(window.history.state, '', url);
    }
  };
  return <><a href="#events" className="skip-link">Skip to events</a><div className="site-shell"><Header onAbout={onAbout} onSubscribe={onSubscribe} subtitle={home.config.subtitle} /><main><Hero /><div className="calendar-content" id="events">
    {missingSharedEvent && <Dialog title="Event no longer listed" onClose={onClose}>
      <p>This event has ended or is no longer on the public calendar.</p>
      <button className="button" onClick={() => {
        onClose(); resetFilters();
        document.getElementById('events')?.scrollIntoView({ block: 'start' });
      }}>Browse current events</button>
    </Dialog>}
    {featured ? <section className="featured-event" aria-labelledby="featured-event-title">
      <div>
        <p className="featured-event-label">Featured event</p>
        <h2 id="featured-event-title">{featured.post.title}</h2>
        {typeof featured.post.summary === 'string' && featured.post.summary ? <p className="featured-event-summary">{featured.post.summary}</p> : null}
      </div>
      <button className="button" onClick={() => onSelectEvent(featured.event)}>
        {typeof featured.post.actionLabel === 'string' && featured.post.actionLabel.trim() ? featured.post.actionLabel : 'View event details'}
        <Icon name="right" size={18} />
      </button>
    </section> : null}
    <FeaturedLinks shortcuts={home.shortcuts} />
    <Filters query={query} setQuery={setQuery} city={city} setCity={setCity} cities={cities} category={category} setCategory={setCategory} month={upcoming ? 'upcoming' : month} setMonth={setMonth} months={months} categories={categories} shortcuts={home.shortcuts} active={active} onShortcut={onShortcut} toyDrive={toyDrive} onReset={resetFilters} /><div className="calendar-layout">{toyDrive === 'drop-offs' ? <DropOffLocations locations={dropOffLocations} status={status} onRetry={() => setRetry(value => value + 1)} onReset={resetFilters} /> : <><details className="mobile-date-picker"><summary><Icon name="calendar" size={18} />Choose a date<Icon name="down" size={16} /></summary><MiniCalendar month={month} setMonth={setMonth} events={upcomingMatches} selectedDate={selectedDate} setSelectedDate={selectDate} today={today} /></details><EventList toyDrive={toyDrive} events={visibleEvents} month={month} today={today} upcoming={upcoming} showUpcoming={showUpcoming} selectedDate={selectedDate} clearDate={() => setSelectedDate(null)} sort={sort} setSort={setSort} onSelect={onSelectEvent} status={status} onRetry={() => setRetry(value => value + 1)} onReset={resetFilters} /><aside className="calendar-rail"><MiniCalendar month={month} setMonth={setMonth} events={upcomingMatches} selectedDate={selectedDate} setSelectedDate={selectDate} today={today} /><SubscribeBand onSubscribe={onSubscribe} /></aside></>}</div></div></main><Footer onAbout={onAbout} onSubscribe={onSubscribe} /></div>{selectedEvent ? <EventDialog event={selectedEvent} onClose={onClose} /> : dialog?.type === 'about' ? <AboutDialog onClose={onClose} updatedAt={data.updatedAt} count={data.events.length} /> : dialog?.type === 'subscribe' ? <SubscribeDialog onClose={onClose} config={config} configStatus={configStatus} /> : null}</>;
}

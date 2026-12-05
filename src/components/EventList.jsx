import { useId } from 'react';
import Icon from './Icon.jsx';
import EventImage from './EventImage.jsx';
import { toyDriveType } from '../toy-drives.js';
import { SelectField } from './Filters.jsx';
import { eventListDate, eventEndDate, eventTime, formatDate, monthLabel } from '../dates.js';
function categoryClass(category) {
  const value = category.toLowerCase();
  if (/market|food/.test(value)) return 'category-green';
  if (/art|music|theatre|theater/.test(value)) return 'category-purple';
  if (/festival|celebrat/.test(value)) return 'category-peach';
  return 'category-blue';
}
function EventRow({ event, onSelect, today }) {
  const rowId = useId();
  const date = eventListDate(event, today);
  return <li><button className="event-row" onClick={() => onSelect(event)} aria-labelledby={`${rowId}-title ${rowId}-date`} aria-describedby={`${rowId}-time ${rowId}-place ${rowId}-category`}><span id={`${rowId}-date`} hidden>{eventListDate(event, today, { month: 'long', day: 'numeric', year: 'numeric' }).label}</span><span className="event-date" aria-hidden="true"><span>{formatDate(date.badgeDate, { month: 'short' })}</span><strong>{date.badgeDate.slice(-2)}</strong><EventImage image={event.image} thumbnail /></span><span className="event-copy"><h3 id={`${rowId}-title`}>{event.title}</h3>{toyDriveType(event) === 'drop-off' && <span className="drop-off-label">Toy donation drop-off</span>}<span className="event-meta">{eventEndDate(event) !== event.date ? <><span>{date.label}</span><span aria-hidden="true"> · </span></> : null}<span id={`${rowId}-time`}>{eventTime(event)}</span><span aria-hidden="true"> · </span><span id={`${rowId}-place`}>{event.location || event.city}{event.location && !event.location.toLowerCase().includes(event.city.toLowerCase()) ? `, ${event.city}` : ''}</span></span></span><span id={`${rowId}-category`} className={`category-chip ${categoryClass(event.category)}`}>{event.category}</span><Icon name="right" size={21} /></button></li>;
}
export default function EventList({ toyDrive = 'all', events, month, today, upcoming, showUpcoming, selectedDate, clearDate, sort, setSort, onSelect, status, onRetry, onReset }) {
  const range = selectedDate ? formatDate(selectedDate, { month: 'long', day: 'numeric', year: 'numeric' }) : monthLabel(month);
  const dropOffs = toyDrive === 'drop-offs';
  const noun = dropOffs ? (events.length === 1 ? 'drop-off location' : 'drop-off locations') : toyDrive === 'events' ? (events.length === 1 ? 'toy-drive event' : 'toy-drive events') : (events.length === 1 ? 'event' : 'events');
  const heading = upcoming ? `${events.length} ${dropOffs ? 'current or upcoming' : 'upcoming'} ${noun}` : `${events.length} ${noun} ${selectedDate ? 'on' : 'in'} ${range}`;
  return <section className="events-panel" aria-labelledby="event-list-heading">
    <div className="list-toolbar"><div>
      <h2 id="event-list-heading" aria-live="polite">{status === 'loading' ? 'Finding local events…' : heading}</h2>
      {!upcoming ? <div className="date-actions">
        {selectedDate ? <button className="text-button clear-date" onClick={clearDate}>Show the whole month</button> : null}
        <button className="text-button clear-date" onClick={showUpcoming}>Show upcoming events</button>
      </div> : null}
    </div><SelectField id="sort" className="sort-field" label="Sort by" value={sort} onChange={e => setSort(e.target.value)}><option value="asc">Date (soonest first)</option><option value="desc">Date (latest first)</option><option value="title">Event name (A–Z)</option></SelectField></div>
    {dropOffs && <p className="collection-note">Collection dates don’t mean a location is open all day. Check the host’s hours and donation guidelines before visiting.</p>}
    {status === 'error' ? <div className="empty-state" role="alert"><h3>We couldn’t load the events.</h3><p>Please try again in a moment.</p><button className="button" onClick={onRetry}>Try again</button></div>
      : status === 'loading' ? <div className="empty-state" aria-live="polite"><div className="loading-line" /><div className="loading-line short" /><p>Loading the community calendar.</p></div>
      : events.length ? <ul className="events-list">{events.map(event => <EventRow key={event.id} event={event} onSelect={onSelect} today={today} />)}</ul>
      : <div className="empty-state"><h3>{dropOffs ? 'No drop-off locations in this view yet.' : 'A little quiet here.'}</h3><p>{dropOffs ? 'Confirmed collection locations will appear here as they’re added to the calendar. Clear other filters or check Toy-drive events.' : upcoming ? 'No current or upcoming events match these filters. Choose a future month or clear a filter.' : 'No events match these filters. Try another month or broaden your search.'}</p><button className="button button-outline" onClick={onReset}>Clear filters</button></div>}
  </section>;
}

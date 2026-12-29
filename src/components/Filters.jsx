import Icon from './Icon.jsx';
import { monthLabel } from '../dates.js';
export function SelectField({ id, label, value, onChange, children, className = '' }) {
  return <label className={`field ${className}`} htmlFor={id}><span>{label}</span><span className="select-wrap"><select id={id} aria-label={label} value={value} onChange={onChange}>{children}</select><Icon name="down" size={16} /></span></label>;
}
export default function Filters({ query, setQuery, city, setCity, cities, category, setCategory, month, setMonth, months,
  categories, shortcuts, active, onShortcut, toyDrive, onReset }) {
  const dropOffs = toyDrive === 'drop-offs';
  const buttons = shortcuts.filter(item => item.target.type !== 'url');
  return <section className="filters" aria-label="Find community events">
    <label className="field search-field" htmlFor="event-search">
      <span>{dropOffs ? 'Search locations' : 'Search events'}</span>
      <span className="search-wrap"><Icon name="search" />
        <input id="event-search" type="search" placeholder={dropOffs ? 'Search drop-off locations…' : 'Search by event name, keyword, or place…'}
          value={query} onChange={e => setQuery(e.target.value)} />
      </span>
    </label>
    <SelectField id="community" label="Community" value={city} onChange={e => setCity(e.target.value)}>
      <option value="all">All communities</option>{cities.map(value => <option key={value}>{value}</option>)}
    </SelectField>
    {!dropOffs && <>
      <SelectField id="category" label="Category" value={category} onChange={e => setCategory(e.target.value)}>
        <option value="all">All events</option>{categories.map(value => <option key={value}>{value}</option>)}
      </SelectField>
      <SelectField id="month" label="When" value={month} onChange={e => setMonth(e.target.value)}>
        <option value="upcoming">Upcoming events</option>{months.map(value => <option key={value} value={value}>{monthLabel(value)}</option>)}
      </SelectField>
    </>}
    {buttons.length > 0 && <div className="quick-filters" role="group" aria-label="Quick filters and events">
      {buttons.map(item => <button key={item.id} type="button" className="shortcut-filter"
        aria-pressed={item.target.type === 'event' ? undefined : active?.id === item.id}
        onClick={() => onShortcut(item)}>
        <Icon name={item.icon} size={22} /><span>{item.label}</span>
      </button>)}
      {active && <button type="button" className="text-button" onClick={onReset}>Clear filters</button>}
    </div>}
  </section>;
}

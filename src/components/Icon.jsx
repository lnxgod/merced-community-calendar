export default function Icon({ name, size = 20, ...props }) {
  const shapes = {
    search: <><circle cx="10.5" cy="10.5" r="6.7" /><path d="m15.6 15.6 5 5" /></>,
    down: <path d="m6 9 6 6 6-6" />,
    right: <path d="m9 5 7 7-7 7" />,
    left: <path d="m15 5-7 7 7 7" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    ghost: <><path d="M5 21V10a7 7 0 0 1 14 0v11l-3.5-3-3.5 3-3.5-3L5 21Z" /><circle cx="9" cy="10" r="1" /><circle cx="15" cy="10" r="1" /></>,
    gift: <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v9h14v-9M12 8v13" /><path d="M12 8H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="1.5" /><path d="M7 3v5m10-5v5M3 10h18" /></>,
    store: <><path d="M4 10v11h16V10M3 4h18l1 5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0Z" /><path d="M10 21v-7h4v7" /></>,
    star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />,
    heart: <path d="M20 5a5.5 5.5 0 0 0-8 0 5.5 5.5 0 0 0-8 8l8 8 8-8a5.5 5.5 0 0 0 0-8Z" />,
    map: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    sparkles: <path d="M10 2 12.2 8.8 19 11l-6.8 2.2L10 20l-2.2-6.8L1 11l6.8-2.2L10 2Zm9 13v6m-3-3h6M21 3v4m-2-2h4" />,
    external: <><path d="M14 3h7v7m0-7L10 14" /><path d="M10 4H4v16h16v-6" /></>,
    check: <path d="m4 12 5 5L20 6" />,
    copy: <><rect x="8" y="8" width="12" height="13" rx="1.5" /><path d="M15 8V3H3v13h5" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{shapes[name]}</svg>;
}
export function SunMark() {
  return <svg className="sun-mark" viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="28" cy="28" r="11" />{Array.from({length: 12}, (_, i) => <path key={i} d="M28 3v7" transform={`rotate(${i * 30} 28 28)`} />)}</svg>;
}

const details = document.getElementById('dropoff-details');
const dropoffId = 'game-changers-ai-holiday-show-toy-drop-off';
const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const notices = [...document.querySelectorAll('[data-expires-at]')].map(element => ({
  element,
  expiresAt: Date.parse(element.dataset.expiresAt),
}));
let noticeTimer;

function refreshNotices() {
  clearTimeout(noticeTimer);
  const now = Date.now();
  let nextExpiry = Infinity;
  for (const { element, expiresAt } of notices) {
    element.hidden = !(expiresAt > now);
    if (!element.hidden) nextExpiry = Math.min(nextExpiry, expiresAt);
  }
  if (Number.isFinite(nextExpiry)) {
    noticeTimer = setTimeout(refreshNotices, Math.min(nextExpiry - now, 2_147_483_647));
  }
}

if (notices.length) {
  refreshNotices();
  window.addEventListener('pageshow', refreshNotices);
  document.addEventListener('visibilitychange', refreshNotices);
}

function formatDate(date) {
  return date ? dateLabel.format(new Date(`${date}T00:00:00Z`)) : '';
}

async function findDropoff() {
  const response = await fetch('/events.json', { cache: 'no-cache', signal: AbortSignal.timeout(6000) });
  if (!response.ok) return;
  const feed = await response.json();
  return feed.dropOffLocations?.find((location) => location.id === dropoffId);
}

if (details) {
  try {
    const dropoff = await findDropoff();
    if (dropoff) {
      const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date());
      if (dropoff.status === 'closed' || (dropoff.endDate && dropoff.endDate < today)) {
        document.getElementById('dropoff-instructions').hidden = true;
        document.getElementById('give-title').textContent = 'Toy collection';
        details.textContent = 'Toy drop-offs at our house have ended. You can still donate online.';
      } else {
        const start = formatDate(dropoff.startDate);
        const end = formatDate(dropoff.endDate);
        const dates = start ? [start, end === start ? '' : end].filter(Boolean).join('–') : end && `through ${end}`;
        const publicDetails = [dates && `Toy collection runs ${dates}.`, dropoff.timeNote].filter(Boolean);
        if (publicDetails.length) details.textContent = publicDetails.join(' ');
      }
    }
  } catch {
    // Keep the page's calendar link and fallback text when the public feed is unavailable.
  }
}

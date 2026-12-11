const details = document.getElementById('dropoff-details');
const dropoffId = 'game-changers-ai-holiday-show-toy-drop-off';
const instructions = document.getElementById('dropoff-instructions');
const closedMessage = 'Toy drop-offs at our house have ended. / Ya terminó la colecta de juguetes en nuestra casa.';
let collectionClosed = false;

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
  if (details && instructions && (collectionClosed || instructions.hidden)) {
    collectionClosed = true;
    instructions.hidden = true;
    details.textContent = closedMessage;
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
        collectionClosed = true;
        refreshNotices();
      } else if (!collectionClosed && dropoff.timeNote) {
        details.textContent = dropoff.timeNote;
      }
    }
  } catch {
    // Keep the page's calendar link and fallback text when the public feed is unavailable.
  }
}

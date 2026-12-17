// Sends Google Analytics events for taps on Call and Directions links, so a visitor who
// calls or asks for directions counts as an engaged session (mark both as key events in
// GA4 Admin). GA4's enhanced measurement never reports tel: links, and gtag runs in the
// Partytown worker, so this runs on the main thread and calls the `gtag` stub that
// Partytown forwards (see `forward` in astro.config.mjs and window.gtag in gtm.js).
(() => {
  if (window.trackClicksReady) return;
  window.trackClicksReady = true;

  const MAPS_LINK = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
  // A tap that opens another page of the site is lost if sent right away: the view
  // transition swaps the page (and moves Partytown's frame) before the worker sends it.
  // Sending it the moment the new page loads was lost too in testing, so such taps wait
  // in sessionStorage and go out a moment after the new page has loaded.
  const PENDING_KEY = 'pendingClickEvent';
  const PENDING_DELAY_MS = 2000;

  const eventFor = (link) => {
    const href = link.getAttribute('href') || '';
    if (/^tel:/i.test(href)) return ['call_click', { link_url: href }];
    if (MAPS_LINK.test(link.href)) {
      return ['directions_click', { link_url: link.href, directions_type: 'google_maps' }];
    }
    const url = new URL(link.href, window.location.href);
    if (url.origin === window.location.origin && url.pathname.startsWith('/directions')) {
      return ['directions_click', { link_url: url.pathname, directions_type: 'directions_page' }];
    }
    return null;
  };

  const leavesPage = (link) => {
    if (link.target && link.target !== '_self') return false;
    const url = new URL(link.href, window.location.href);
    return url.origin === window.location.origin && url.pathname !== window.location.pathname;
  };

  const send = (name, params) => {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
  };

  const sendPending = () => {
    let pending = null;
    try {
      pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null');
      sessionStorage.removeItem(PENDING_KEY);
    } catch {
      return;
    }
    if (pending && pending.name) {
      setTimeout(() => send(pending.name, pending.params), PENDING_DELAY_MS);
    }
  };

  document.addEventListener(
    'click',
    (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link || typeof window.gtag !== 'function') return;
      const found = eventFor(link);
      if (!found) return;
      const [name, params] = found;
      const text = (link.getAttribute('aria-label') || link.textContent || '').trim();
      const allParams = {
        ...params,
        link_text: text.replace(/\s+/g, ' ').slice(0, 100),
        page_path: window.location.pathname,
      };
      if (leavesPage(link)) {
        try {
          sessionStorage.setItem(PENDING_KEY, JSON.stringify({ name, params: allParams }));
          return;
        } catch {
          // No sessionStorage (e.g. blocked): send now and hope it gets out.
        }
      }
      send(name, allParams);
    },
    { capture: true }
  );

  // astro:page-load fires after the first load and after every view transition. A full
  // page load (no view transition) also lands here, because this script runs again.
  document.addEventListener('astro:page-load', sendPending);
  sendPending();
})();

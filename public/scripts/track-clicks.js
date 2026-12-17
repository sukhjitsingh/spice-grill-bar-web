// Sends Google Analytics events for taps on Call and Directions links, so a visitor who
// calls or asks for directions counts as an engaged session (mark both as key events in
// GA4 Admin). GA4's enhanced measurement never reports tel: links, and gtag runs in the
// Partytown worker, so this runs on the main thread and calls the `gtag` stub that
// Partytown forwards (see `forward` in astro.config.mjs and window.gtag in gtm.js).
(() => {
  if (window.trackClicksReady) return;
  window.trackClicksReady = true;

  const MAPS_LINK = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;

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

  document.addEventListener(
    'click',
    (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link || typeof window.gtag !== 'function') return;
      const found = eventFor(link);
      if (!found) return;
      const [name, params] = found;
      const text = (link.getAttribute('aria-label') || link.textContent || '').trim();
      window.gtag('event', name, {
        ...params,
        link_text: text.replace(/\s+/g, ' ').slice(0, 100),
        page_path: window.location.pathname,
      });
    },
    { capture: true }
  );
})();

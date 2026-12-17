window.dataLayer = window.dataLayer || [];
function gtag() {
  // eslint-disable-next-line
  window.dataLayer.push(arguments);
}
// Partytown forwards main-thread gtag() calls (track-clicks.js) to window.gtag here.
window.gtag = gtag;
gtag('js', new Date());
gtag('config', 'G-Y5QJYGQBL6');

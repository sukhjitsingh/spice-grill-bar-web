// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import indexnow from 'astro-indexnow';
import partytown from '@astrojs/partytown';
import { execFileSync } from 'node:child_process';

// Sitemap <lastmod>: the newest git commit touching each page or the data it renders, so
// Bing/IndexNow and other crawlers can tell which pages actually changed. Falls back to
// the build date when git history isn't available.
const PAGE_SOURCES = {
  '/': ['src/pages/index.astro', 'src/components', 'src/lib', 'src/data'],
  '/menu/': [
    'src/pages/menu.astro',
    'src/components/MenuSection.tsx',
    'src/data/menu.json',
    'src/assets/menu',
    'src/lib/menu-images.ts',
  ],
  '/faq/': ['src/pages/faq.astro', 'src/data/faq.json'],
  '/events/': ['src/pages/events.astro', 'src/lib/events.ts', 'src/data/events.json'],
  '/directions/': ['src/pages/directions.astro'],
  '/near-grand-canyon/': ['src/pages/near-grand-canyon.astro', 'src/data/menu.json'],
  '/near-williams/': ['src/pages/near-williams.astro', 'src/data/menu.json'],
  '/contact/': ['src/pages/contact.astro'],
  '/privacy/': ['src/pages/privacy.astro'],
  '/terms/': ['src/pages/terms.astro'],
};
const BUILD_DATE = new Date().toISOString();

function lastModified(pathname) {
  const sources = PAGE_SOURCES[pathname];
  if (!sources) return BUILD_DATE;
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...sources], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return date ? new Date(date).toISOString() : BUILD_DATE;
  } catch {
    return BUILD_DATE;
  }
}

export default defineConfig({
  site: 'https://spicegrillbar66.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Astro 7 defaults to 'jsx' whitespace rules, which drop the spaces around
  // inline links/spans that Prettier wraps onto new lines. Keep the lossless
  // Astro 5 behavior.
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    // INDEXNOW_DRY_RUN=1 builds without pinging IndexNow (local test builds of
    // changes that are not deployed yet).
    indexnow({
      key: '5a973t3xfryc2gchkn1q6chy26ss2au9',
      dryRun: process.env.INDEXNOW_DRY_RUN === '1',
    }),
    react(),
    sitemap({
      serialize(item) {
        item.lastmod = lastModified(new URL(item.url).pathname);
        return item;
      },
    }),
    // The host answers 403 for any path starting with "~", so Partytown's default
    // /~partytown/ never loads in production. Serve its files from /partytown/.
    // Layout.astro carries the matching view-transition hook for this path.
    // `gtag` is forwarded so public/scripts/track-clicks.js can send Call and Directions
    // click events from the main thread to the worker's gtag.
    partytown({ config: { lib: '/partytown/', forward: ['dataLayer.push', 'gtag'] } }),
  ],
  devToolbar: { enabled: false },
});

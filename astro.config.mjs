import { defineConfig } from 'astro/config';

// One domain for every country, one folder per country: /it, /ca, /fr, /lb.
// The domain is achicorp.com (bought by Jawad, 2 Dec 2026). Pages carry "noindex"
// until he says the site is live.
export default defineConfig({
  site: process.env.SITE_URL || 'https://achicorp.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
});

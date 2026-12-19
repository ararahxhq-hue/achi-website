import { defineConfig } from 'astro/config';

// One domain for every country, one folder per country: /it, /ca, /fr, /lb.
// SITE_URL is set when the domain is bought; until then pages carry "noindex".
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  trailingSlash: 'always',
  build: { format: 'directory' },
});

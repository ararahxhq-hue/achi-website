# ACHI website

Public website for ACHI: scaffolding, interior works and specialised labour.
One domain, achicorp.com, with one folder per country.

| Folder | Country | State |
| --- | --- | --- |
| `achicorp.com/it/` | Italia | draft |
| `achicorp.com/ca/` | Canada | not started |
| `achicorp.com/fr/` | France | not started |
| `achicorp.com/lb/` | Lebanon | not started |

Built with Astro as a static site.

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

- `src/pages/` one page per address
- `src/layouts/Base.astro` title, description and fonts shared by every page
- `public/css/site.css` colours, sizes and all styles
- `public/js/` the 3D façade tool, the map of Italy, video and photo rows
- `public/img/` photos, videos and 3D illustrations
- `brand/` Jawad's original logo files (blue, white, black, emblem), kept untouched

Map of Italy: `@svg-maps/italy`, CC BY 4.0.

## Going online

Hosted on GitHub Pages, like achiscaffolding.com. `.github/workflows/pages.yml`
builds the site and publishes `dist/`; for now it is started by hand from the
Actions page. achicorp.com is registered at GoDaddy and its DNS points to
GitHub: four A rows (185.199.108.153, 185.199.109.153, 185.199.110.153,
185.199.111.153) and `www` as a CNAME to `ararahxhq-hue.github.io`.

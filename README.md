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

The site is hosted on Jawad's GoDaddy hosting. `.github/workflows/deploy-godaddy.yml`
builds it and uploads `dist/` over secure FTP. It is started by hand from the
Actions page. The hosting login lives only in the repository's GitHub secrets
(`FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`), never in the code or in chat.

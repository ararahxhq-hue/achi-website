# ACHI website

Public website for ACHI: scaffolding, interior works and specialised labour.
One domain, one folder per country.

| Folder | Country | State |
| --- | --- | --- |
| `/it/` | Italia | draft |
| `/ca/` | Canada | not started |
| `/fr/` | France | not started |
| `/lb/` | Lebanon | not started |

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

Map of Italy: `@svg-maps/italy`, CC BY 4.0.

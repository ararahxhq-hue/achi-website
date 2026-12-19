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

achicorp.com (bought at GoDaddy) already points to Netlify. Netlify builds the
site from this repository with `netlify.toml` and updates it on every push to
`main`. `.github/workflows/deploy-godaddy.yml` is a spare way to upload to a
GoDaddy hosting plan over secure FTP; it only runs when started by hand and
reads its login from GitHub secrets, never from the code or from chat.

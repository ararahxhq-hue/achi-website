# ACHI website rules

The public ACHI website on **achicorp.com**: one domain for every country, one
folder per country (`achicorp.com/it`, `/ca`, `/fr`, `/lb`). ACHI is a contracting company: scaffolding
projects, interior works and specialised labour.

This is not the ARARA app. Jawad does not want the flat "Excel" look of ARARA
here: the website is modern, attractive and animated.

## Design (Jawad's decisions, Dec 2026)

- Brand blue `#284F9E` with white. No yellow, no second accent colour.
- White page background, not grey.
- Corners only slightly rounded (6px); buttons are pills.
- Frosted glass panels over photos and on blue areas.
- Fonts: Archivo (wide, heavy) for titles, Instrument Sans for text.
- Photos must load complete; client logos move in a strip.
- The logo on the pages is the ACHI lettering from Jawad's logo file, without
  "SCAFFOLDING" and without the Lebanese phone number (the site covers all
  services and countries). The emblem is used only as the browser tab icon.
- Use the colour and size names in `public/css/site.css` (`--ink`, `--r-lg` …).

## Content

- Never invent facts: no made-up project names, places, numbers or links.
- Interior pictures made in Blender are labelled "Illustrazione 3D".
- The façade tool shows area only and says it is illustrative, not a structural
  calculation.
- No client names, phone numbers or documents from the company's private files.
- Workers' faces and museum artworks need agreement before the site goes public.

## Working

- Build: `npm install`, then `npm run build` (output in `dist/`).
- Before showing a change: build, open it at computer (1360px) and phone
  (390px) width, check no sideways scroll, no missing picture, no page error.
- Pages carry `noindex` until Jawad says the site is live (`live` in
  `src/layouts/Base.astro`). The address is set in `astro.config.mjs`.
- Push only when Jawad says "push". Never put passwords, tokens or keys in the
  repository or in chat.
- Write to Jawad in plain language; he does not use Git.

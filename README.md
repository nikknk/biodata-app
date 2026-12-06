# ॥ शुभ बायोडाटा ॥ — Shubh Biodata

**Free, bilingual (English · हिन्दी) Hindu marriage biodata maker.**
Fill a guided form, choose a design, and download a print-ready A4 PDF or PNG.
No sign-up · no uploads · your data never leaves your browser.

- **Live:** https://nikknk.github.io/biodata-app/
- **Source:** https://github.com/nikknk/biodata-app

## Features

- **Truly bilingual** — both the app UI (`/en`, `/hi`) and the generated
  biodata document work in English and Hindi, with correct Devanagari shaping.
- **12 distinct templates** — Traditional, Royal, Modern, Floral, Emerald,
  Mandala, Peacock, Jharokha, Toran, Banarasi, Kalash, and Navy.
- **Hindu biodata fields built in** — gotra, manglik status, rashi, nakshatra,
  birth time/place, caste/sub-caste, mother tongue, kuldevta, family details,
  partner preferences, and editable invocation.
- **Live PDF preview** — the actual print document renders beside the editor
  as the user types (`@react-pdf/renderer` + `PDFViewer`).
- **Print-ready output** — vector A4 PDF download plus first-page PNG export.
- **Cover page support** — optional cover with photo, invocation, candidate
  type, native place, and correct groom/bride father-name prefix.
- **Design controls** — page background, border, accent palette, font pairing,
  density, texture, photo frame/size/position, and bilingual PDF labels.
- **User-controlled structure** — hide/reorder sections, hide fields, add
  custom fields, and add fully custom sections.
- **Drafts, autosave, undo** — multiple drafts persist locally in
  `localStorage`; undo history remains session-only.
- **Share links + QR code** — form data (excluding the photo) is compressed
  into the URL hash with lz-string; no server is involved.
- **Private by design** — fully static site; no backend, accounts, analytics,
  tracking, watermark, or paywall.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 App Router, static export, TypeScript |
| Styling | Tailwind CSS v4 |
| Internationalization | next-intl 4 (`/en`, `/hi`, statically generated) |
| PDF | `@react-pdf/renderer` with bundled TTF fonts |
| PNG export | `pdfjs-dist` rendering to canvas |
| State | zustand 5 persistence to `localStorage` |
| Share links | lz-string compressed URL hash |
| QR codes | `qrcode` |
| Hosting | GitHub Pages through GitHub Actions |

## Development

Prerequisites: Node.js 20+ (the deployment workflow uses Node 22).

```bash
npm ci
npm run dev       # local development → http://localhost:3000/en/
npx vitest run    # unit + PDF rendering tests
npm run lint      # eslint
npm run build     # static export → out/
```

Visual regression screenshots:

```bash
npm run visual-qa
```

This builds the static site, serves `out/` locally, opens every template in a
real Chromium browser, and writes screenshots to `visual-qa/out/` (ignored by
git). It requires a full Chromium binary; see `scripts/visual-qa.mjs` for the
expected browser setup.

## Project map

- `src/app/[locale]/page.tsx` — localized landing page.
- `src/app/[locale]/create/page.tsx` — editor route.
- `src/components/editor/` — editor shell, sections, controls, suggestions.
- `src/components/PdfPreview.tsx` — debounced live PDF preview.
- `src/store/biodata-store.ts` — drafts, persistence, migration, undo, custom
  fields/sections, hidden state, and share hydration.
- `src/lib/biodata.ts` — central biodata types, defaults, sample data, and
  persisted-data normalization.
- `src/lib/share.ts` — compressed share-hash encoding/decoding.
- `src/pdf/document.tsx` — template dispatcher and single document factory.
- `src/pdf/templates/` — the 12 print templates.
- `src/pdf/components.tsx` — shared PDF layout primitives and cover page.
- `src/pdf/rows.ts` — conversion of form data into printable sections/rows.
- `src/pdf/labels.ts` — English/Hindi document labels, options, and fonts.
- `src/pdf/fonts.ts` — bundled font registration.
- `messages/en.json`, `messages/hi.json` — UI strings.
- `tests/` — Vitest unit, serialization, visibility, and PDF smoke/regression
  tests.

## Deployment

The repository is a static GitHub Pages site. Production builds use the
`/biodata-app` base path configured in `next.config.ts`. Pushing to `main`
runs `.github/workflows/deploy.yml`, which installs dependencies, runs tests,
builds `out/`, and deploys it to GitHub Pages.

## Agent handoff

Read `AGENTS.md` before changing code. It contains the architecture,
compatibility rules, verification expectations, known pitfalls, and current
project state needed for another coding agent to continue safely.

## License

MIT — free for everyone, forever. No watermarks, no paywalls.

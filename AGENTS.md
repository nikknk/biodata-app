# Shubh Biodata — agent handoff guide

This file is the operating manual for coding agents continuing work in this
repository. Read it before making changes.

## Canonical locations

- Repository: <https://github.com/nikknk/biodata-app>
- Production site: <https://nikknk.github.io/biodata-app/>
- Default branch: `main`
- Deployment: GitHub Actions → GitHub Pages, static export from `out/`

The project is a fully static, client-only application. There is no backend,
database, account system, server API, analytics pipeline, or secret-dependent
build step.

## Product purpose

Shubh Biodata is a free bilingual (English/Hindi) Hindu marriage biodata
maker. Users fill a guided editor, see the real print document update live,
and download a print-ready A4 PDF or PNG. Core themes are privacy, cultural
correctness, print fidelity, and ease of use for non-technical family users.

## Non-negotiable product invariants

1. **Privacy/local-first behavior must not regress.**
   - User data must remain in the browser.
   - Do not add analytics, tracking, accounts, server uploads, or required
     network calls for user data.
   - Photos are processed locally and are deliberately excluded from share
     links.
2. **The generated document is the product.**
   - Preview and download must continue to use the same document factory;
     do not fork separate print/preview implementations.
   - PDF output must remain vector, print-friendly, readable, and correct in
     both English and Hindi.
   - Devanagari shaping matters. Do not replace bundled fonts with fonts that
     lack correct Hindi conjuncts/matras.
3. **Persisted data and share links must remain compatible.**
   - Users may have old `localStorage` data or old compressed share links.
   - Adding fields requires safe defaults and normalization so older payloads
     never crash or produce undefined sections.
   - Photos must remain excluded from share serialization.
4. **The editor must stay responsive.**
   - PDF regeneration is intentionally debounced in the preview.
   - Do not perform expensive PDF generation, image conversion, or large JSON
     work synchronously on every keystroke.
5. **UI must remain simple and culturally appropriate.**
   - The target users are families, not design-tool power users.
   - Advanced controls should be understandable, sparse, and visually aligned
     with the existing warm Tailwind design language.

## Current feature snapshot

As of the initial commit in this repository, the app includes:

- 15 templates: `traditional`, `royal`, `modern`, `floral`, `emerald`,
  `mandala`, `peacock`, `jharokha`, `toran`, `banarasi`, `kalash`, `navy`,
  plus premium dark jewel-tone designs `imperial` (purple+gold), `sindoor`
  (maroon+gold), `firuza` (teal+cream) with vector scrollwork ornaments.
- Localized landing page and editor at `/en` and `/hi`.
- Independent output language for the generated PDF (`en` or `hi`).
- Optional cover page with invocation/icon, photo, candidate type, father-name
  prefix, native place, and title.
- Groom/bride-aware cover prefix:
  - groom → `S/o:` / `पुत्र:`
  - bride → `D/o:` / `पुत्री:`
  - no candidate selection → neutral combined prefix
- Personal, horoscope, education/career, family, contact, partner-preference,
  about-me, about-family, expectations, and family-expectations content.
- Draft switching, autosave, reset, and undo.
- Custom fields and fully custom sections.
- Hide/show sections and individual fields; reorder core sections.
- Design controls for template, page background, page border, accent palette,
  density, background texture, font pairing, bilingual PDF labels, photo size,
  photo frame, and photo position.
- PDF download, first-page PNG download, copyable share link, and QR code in
  the PDF for reopening shared data.
- Static visual-QA harness that screenshots every template in Chromium.

## Technology snapshot

- Next.js 16.5.0 App Router with `output: "export"`
- React 19.3
- TypeScript
- Tailwind CSS v4 through `@tailwindcss/turbopack`
- next-intl 4
- `@react-pdf/renderer` 4.9
- zustand 5 persistence
- lz-string share encoding
- qrcode generation
- pdfjs-dist for PNG export and PDF text-extraction tests
- Vitest 5
- playwright-core for visual QA (not the browserless shell)

Use npm and `package-lock.json`; do not mix package managers.

## Required commands

From the repository root:

```bash
npm ci
npm run dev       # local development, usually http://localhost:3000/en/
npx vitest run    # full automated test suite
npm run lint      # eslint
npm run build     # production static export into out/
```

For visual/template work, also run:

```bash
npm run visual-qa
```

Notes:

- `npm run visual-qa` performs a production build first.
- It requires a full Chromium or Chrome-for-Testing binary. The PDF preview
  does not paint correctly in chrome-headless-shell.
- Screenshots are written to `visual-qa/out/` and are intentionally ignored.

## Architecture map

### App routes and localization

- `src/app/[locale]/page.tsx` — landing page.
- `src/app/[locale]/create/page.tsx` — editor route.
- `src/app/[locale]/layout.tsx` — locale validation, static params, messages.
- `src/i18n/` — next-intl routing/request configuration.
- `messages/en.json` and `messages/hi.json` — UI strings.

The UI locale and output document locale are independent. A user can use the
English UI and generate a Hindi document, or vice versa.

### Editor

- `src/components/editor/EditorShell.tsx` — editor layout, accordion sections,
  details/design tabs, share-hash hydration, responsive preview behavior.
- `src/components/editor/sections.tsx` — form sections and field controls.
- `src/components/editor/controls.tsx` — template/design controls and action
  bar (PDF, PNG, share, undo, reset).
- `src/components/editor/fields.tsx` — reusable input primitives.
- `src/components/editor/SuggestionPicker.tsx` — suggestion token UI.
- `src/components/PdfPreview.tsx` — client-only live PDF preview, debounced by
  about 400 ms, with QR generation.

### State and data model

- `src/lib/biodata.ts` — all central biodata types, defaults, sample data,
  template IDs, `normalizeData`, and section completeness logic.
- `src/store/biodata-store.ts` — zustand store and all mutations.
- `src/lib/share.ts` — lz-string URL-hash serialization.
- `src/lib/suggestions.ts` — text suggestion data/filtering.

Important persistence details:

- zustand persist key: `shubh-biodata`
- persist version: `2`
- persisted state includes `data`, `drafts`, and `activeId`
- undo history (`past`) is session-only and intentionally not persisted
- `normalizeData` merges old partial data over `emptyBiodata`; preserve this
  defensive behavior

When adding a new `BiodataData` field:

1. Add it to the type and `emptyBiodata` (or make it optional with a safe
   fallback everywhere it is consumed).
2. Ensure `normalizeData` cannot leave nested objects undefined.
3. Include it in share serialization unless there is a privacy reason not to.
4. Add or update roundtrip tests.
5. Consider old share links and old persisted drafts, not only fresh data.

### PDF generation

- `src/pdf/document.tsx` — `buildBiodataDocument(data, qr?)`, the single
  document factory used by both preview and downloads.
- `src/pdf/templates/*.tsx` — 15 template implementations. The three dark
  premium templates share `dark-premium.tsx`, a single layout engine
  parameterized by colorway.
- `src/pdf/ornaments.tsx` — procedural vector ornament library (spiral
  scrolls, vines, leaves, mandalas, lattices, lace, lanterns) used by the
  dark premium templates. Ornaments are filled tapered shapes, not strokes.
- `src/pdf/components.tsx` — shared PDF primitives: frames, rows, headings,
  icons, photo frame, texture/background helpers, cover page, and theme
  resolution.
- `src/pdf/rows.ts` — converts `BiodataData` into ordered localized sections
  and rows; handles hidden fields/sections, custom fields/sections, ordering,
  blank-row removal, age formatting, bilingual labels, and option labels.
- `src/pdf/labels.ts` — English/Hindi document labels and option text. The
  key structures of both locales must remain identical.
- `src/pdf/fonts.ts` — registers bundled fonts.
- `public/fonts/` — bundled font binaries.

Rules for PDF work:

- Never create a separate preview-only document structure.
- Every template must consume the same `BiodataData` model.
- Empty rows/sections are omitted by `buildSections`; do not render blank
  placeholders unless a user explicitly added a custom row.
- Custom user text should use fonts with broad Latin/Devanagari coverage.
- Template layout changes should be checked across both languages because
  Hindi text length and shaping differ substantially.
- Cover-page relationship prefixes are centralized in `labels.fatherPrefix`;
  do not hard-code separate logic in templates.
- Embedded Devanagari fonts do not reliably round-trip through PDF text
  extraction. Use direct label tests for exact Hindi strings and PDF extraction
  tests primarily for English integration coverage.

### Static asset/base-path behavior

Production uses base path `/biodata-app` because the site is deployed as a
project page. `next.config.ts` sets both Next's `basePath` and
`NEXT_PUBLIC_BASE_PATH` in production. Use `assetUrl()` from `src/lib/asset.ts`
when constructing public asset URLs that react-pdf must load.

## Testing and verification expectations

Before considering a change complete:

1. Run `npx vitest run`.
2. Run `npm run lint`.
3. Run `npm run build`.
4. For PDF/template/layout/editor-visual changes, run `npm run visual-qa` and
   inspect representative screenshots, including at least one Hindi output if
   Hindi labels/fonts/text were touched.
5. Add regression tests for bug fixes and behavior changes.

Current test coverage includes:

- document label structure and formatting (`tests/labels.test.ts`)
- PDF rendering smoke tests across all templates/locales, page-count guards,
  empty-data rendering, and cover-page father-prefix regression
  (`tests/pdf.test.tsx`)
- share-link serialization (`tests/share.test.ts`)
- suggestion filtering (`tests/suggestions.test.ts`)
- hidden/custom/reordered field behavior and share persistence of those
  overrides (`tests/visibility.test.ts`)

The initial repository baseline was verified with all 58 tests passing, a
successful production build, and a clean eslint run after removing two dead
variables/imports.

## Dependency security posture

Next.js was upgraded from `16.4.4` to `16.5.0` to clear a published security
advisory, and `npm audit` was brought to zero findings. Keep dependencies on
patched release lines. `experimental.agentUpgrade` is set to `"security"` in
`next.config.ts`, so Next.js only nudges agents about security upgrades. Do
not hide or suppress security warnings. When upgrading Next.js, read the
current documentation in `node_modules/next/dist/docs/` because this major
version has breaking changes and agent-generated assumptions based on older
Next.js versions are unreliable.

## Dark premium template rules

- The dark templates (`imperial`, `sindoor`, `firuza`) invert text: cream body,
  gold headings. Never render them on light paper.
- For dark templates these design controls are intentionally inert:
  `accentPalette` (palette primaries fail contrast on dark paper),
  `pageBackground` (inverted text requires dark paper), `bgTexture` (each
  colorway carries its own intrinsic lattice), `pageBorder` (intrinsic
  ornamental frame). `fontPair` and `density` remain honored. Keep this in
  sync with `dark-premium.tsx` if behavior changes.
- Ornament craft: build filled tapered shapes (see `spiralPath`, `vinePath`,
  `leafPath` in `ornaments.tsx`); uniform-width strokes read as wire, not
  scrollwork. Iterate with `npx vite-node --config vitest.config.ts
  scripts/render-preview.tsx` which rasterizes through pdfjs — note pdfjs
  cannot render embedded Devanagari correctly (Hindi looks garbled there);
  use `npm run visual-qa` (Chrome pdfium) for Hindi verification.

## Development workflow expectations

Use GitHub as the source of truth for substantive work:

1. Search existing issues before creating a new one.
2. Create a focused issue for nontrivial work.
3. Use an issue-linked branch such as `feature/12-template-spacing` or
   `fix/13-share-crash`.
4. Keep changes scoped; do not mix unrelated cleanup into feature/bug work.
5. Run the verification commands above before opening a PR.
6. Use clear commit messages; do not add AI/tool attribution trailers.
7. Preserve linear history where practical.

For small obvious fixes, still create or update an issue if none exists, but
implementation may proceed without waiting for separate approval when the user
explicitly asked for the fix.

## Common pitfalls

- **Do not break old persisted data.** This regression happened before and is
  why `normalizeData` exists.
- **Do not put photos into share links.** They can be large data URLs and are
  intentionally excluded.
- **Do not assume PDF text extraction represents Hindi correctly.** Visual
  output can be correct even when extraction is garbled because of embedded
  font encoding.
- **Do not use chrome-headless-shell for visual QA.** PDFs in iframes need a
  full Chromium binary.
- **Do not hard-code `/biodata-app` everywhere.** Use the configured base path
  or `assetUrl()` so local development continues to work.
- **Do not introduce server-only dependencies casually.** The output must
  remain statically exportable.
- **Do not commit `out/`, `.next/`, `node_modules/`, `visual-qa/out/`, env
  files, or TypeScript build info.**

## Good next tasks for a continuing agent

- Expand visual QA beyond English screenshots and inspect Hindi rendering.
- Add true visual snapshot comparison if screenshots become part of CI.
- Improve mobile editor/preview UX.
- Add more end-to-end coverage around share-link hydration and draft switching.
- Continue refining template typography and page-break behavior with real
  sample data.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

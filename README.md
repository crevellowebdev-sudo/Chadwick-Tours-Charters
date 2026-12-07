# Chadwick Tours & Charters: Version 02

An automotive-editorial React/TypeScript website built around **Beyond the Destination**. Five pages, eight interactive destinations, a three-vehicle showroom, service-aware quote routing, accessible FAQs, a mobile navigation dialog, and a configurable inquiry form. No database, authentication, payments or invented booking system.

## Run

```sh
npm install
npm run dev -- --host 0.0.0.0
```

## Production

```sh
npx tsc --noEmit
npm run build
node scripts/static-heads.mjs
```

Deploy `dist/`. The final command generates separate HTML heads for all five routes so social crawlers receive the correct title, description, canonical and Open Graph tags even without JavaScript. It does not server-render page content. Netlify-style SPA fallback is included in `public/_redirects`; configure the equivalent on other hosts. Keep `chadwicktours.com` or reconcile all SEO URLs if the production domain changes.

## Form Delivery

The contact form uses Google Apps Script with a branded HTML email and **chadwicktours@gmail.com** as the recipient. Follow [the deployment guide](google-apps-script/README.md), deploy `Code.gs`, then set `VITE_GOOGLE_SCRIPT_URL` in `.env.local` and rebuild. No secret key belongs in browser code.

Without a configured endpoint, the form validates normally, preserves the visitor's content, clearly states that nothing has been sent and offers a populated email draft. It never fabricates success. Real inbox delivery must be tested after account configuration.

## Browser QA

With Chrome installed and the development server running at `http://127.0.0.1:5173`:

```sh
node scripts/check-responsive.mjs
node scripts/check-control-actions.mjs
node scripts/check-control-links.mjs
node scripts/check-control-visibility.mjs
node scripts/audit-site.mjs
node scripts/test-contact.mjs
node scripts/test-ford-viewer.mjs
```

These checks cover all five pages, 65 mobile/tablet/desktop and landscape layouts, links and section anchors, animated control visibility, keyboard navigation, service-specific quote routing, FAQs, policy downloads, image/font loading, video playback, automated WCAG scans, and the three fleet viewers. Contact tests use mocked Google services and intercepted requests to test validation, delivery failure, retries and confirmed success. The extended site audit blocks all submissions. These commands do not send real email; do not run `verify-contact-live.mjs --send-test` for routine QA.

Results: `qa/responsive-audit.json`, `qa/control-actions.json`, `qa/control-links.json`, `qa/control-visibility.json`, `qa/site-audit.json`, and screenshots under `qa/`. Automated accessibility checks are not a substitute for a manual assistive-technology audit.

## Project Map

- `src/App.tsx`: five-page application and shared shell.
- `src/components.tsx`: navigation, footer, page motion, photography and SEO effects.
- `src/data.ts`: destinations, verified facts, provisional service/fleet/FAQ copy and metadata.
- `src/pages/`: individually art-directed Home, Services, About, FAQ and Contact.
- `src/index.css`: responsive typography, layout, interaction and reduced-motion system.
- `public/images/`: optimized, locally hosted company and destination assets.
- `CONTENT-NOTES.md`: source provenance, copy limitations and client launch requirements.

## Launch Blockers

The official handoff PDF was not supplied. Original copy and the exact ten FAQs still require reconciliation. Authentic motorcoach photography, supplied marketing-reference imagery, and corporate/event/shuttle imagery need final client approval. Google Apps Script is implemented; account authorization, deployment and real inbox delivery verification remain required. See `CONTENT-NOTES.md` before publication.

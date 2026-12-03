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

Copy `.env.example` to `.env.local`. Have the client approve a Formspree account, configure and verify `chadwicktours@gmail.com` as its recipient, set the email subject to `Website General Inquiry`, and add its public ID as `VITE_FORMSPREE_FORM_ID`. Rebuild after configuring. No secret key belongs in browser code.

Without a configured endpoint, the form validates normally, preserves the visitor's content, clearly states that nothing has been sent and offers a populated email draft. It never fabricates success. Real inbox delivery must be tested after account configuration.

## Browser QA

With the development server running:

```sh
npx playwright install --with-deps chromium
node scripts/qa.mjs
```

The script checks all five pages at the eight requested widths, captures desktop/mobile screenshots, runs ten automated WCAG scans, and exercises keyboard/touch galleries, fleet controls, FAQ accordions, navigation focus, service CTA routing, required-field validation, honest unconfigured delivery and acceptance/rejection fixtures. The test-only form ID exists solely in an ephemeral second Vite process with intercepted network requests. It never sends an email.

Results: `qa/report.json`, `qa/accessibility.json`, and `qa/screenshots/`. Automated accessibility checks are not a substitute for a manual assistive-technology audit.

## Project Map

- `src/App.tsx`: five-page application and shared shell.
- `src/components.tsx`: navigation, footer, page motion, photography and SEO effects.
- `src/data.ts`: destinations, verified facts, provisional service/fleet/FAQ copy and metadata.
- `src/pages/`: individually art-directed Home, Services, About, FAQ and Contact.
- `src/index.css`: responsive typography, layout, interaction and reduced-motion system.
- `public/images/`: optimized, locally hosted company and destination assets.
- `CONTENT-NOTES.md`: source provenance, copy limitations and client launch requirements.

## Launch Blockers

The official handoff PDF was not supplied. Original copy and the exact ten FAQs still require reconciliation. Authentic motorcoach photography, supplied marketing-reference imagery, and corporate/event/shuttle imagery need final client approval. No email service has been approved/configured or delivery verified. See `CONTENT-NOTES.md` before publication.

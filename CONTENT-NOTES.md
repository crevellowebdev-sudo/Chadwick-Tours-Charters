# Chadwick Version 02: Source and Launch Notes

## Source Status

The requested `Chadwick-Tours-Website-Handoff-11-27-2026.pdf` was not attached to the workspace and was not found in any of the four accessible Google Drive collections. The starter workspace contained no previous Chadwick website or git history. There was therefore no existing client implementation to overwrite or preserve.

All four Drive collections and the fleet/destination subfolders were inspected. Contact sheets are retained in `.asset-review/`. Optimized, locally hosted assets are in `public/images/`.

## Copy Approval Required

Verified facts come from the supplied user brief. Existing approved copy was recovered from `https://chadwicktours.com/` and `https://chadwicktours.com/about-us/`, including the 20 years of experience, friendly and courteous service, the Niagara free-time paragraph, and the company story. Old prices, reviews, departure times, phone numbers embedded in old marketing materials, and unsupported amenities were deliberately not carried forward.

Without the handoff, exact copy and original CTA labels cannot be confirmed for Home, private services, fleet descriptions, About, Contact, or the ten FAQs. Short factual draft passages were used where no official copy was available. Those are held centrally in `src/data.ts` and in the relevant page files. The current website's FAQ contains template/lorem ipsum text and was not reused. The implemented ten FAQ questions and answers are explicitly draft, fact-based content and must be replaced with the handoff's original ten questions in their exact order before publication.

## Imagery

- `hero.webp`: actual Niagara Falls landscape by Naman Dutta, Pexels photo 11281305. Scenic context, not represented as Chadwick photography. Source: https://www.pexels.com/photo/clouds-over-waterfalls-on-river-11281305/ .
- `toronto-panorama.webp`: actual Toronto waterfront context by Alex Ohan, Pexels photo 12430302. Source: https://www.pexels.com/photo/toronto-the-most-beautiful-city-in-the-world-12430302/ . No corporate partnership or location is implied.
- `sprinter.webp`, `ford.webp`, `travellers.webp`, `journey.webp`: authentic company photographs from Chadwick - PhotoDump.
- `falls-authentic.webp` and `niagara-lake.webp`: authentic material from FromChadwick - Photos.
- Destination images and `prevost.webp`: supplied Crevello Made Assets references. The supplied motorcoach asset appears to be a studio/reference render, not verified company photography. It is explicitly labelled as a supplied vehicle reference in the interface. Obtain authentic approved motorcoach photography before launch. No new fictional fleet imagery was generated.
- The destination and vineyard assets were client-supplied marketing images, not independently verified photographs. Obtain explicit final approval for publication. Vineyard imagery does not imply winery partnerships or tasting inclusions.
- Corporate, special event and shuttle imagery must be confirmed by the client before publication. Current selections show real vehicle or destination context, not an asserted corporate client, partnership or event.
- The official CW/company lockup was extracted from the supplied logo. Its light version preserves the amber mark and changes the existing dark lettering to ivory for contrast. No obsolete telephone number is included. The prominent CHADWICK display text is a separate typographic brand treatment, not a replacement logo.

## Message Delivery

No approved submission account, endpoint, or credentials were supplied. The front-end supports a configurable Formspree endpoint, pending approval. Set `VITE_FORMSPREE_FORM_ID` in `.env.local` using `.env.example`, configure the recipient as `chadwicktours@gmail.com` in the Formspree dashboard, verify that email address, and enable/confirm the email subject `Website General Inquiry`. The form sends `_subject` with that value as well.

No API secret is required in the browser. The public form ID is not a secret. Do not put secret API keys into Vite environment variables.

Until configured, valid submissions honestly show that the message has not been sent and offer a populated email draft plus direct contact details. Validation, loading, timeout, rejection, network failure, and confirmed acceptance states are implemented. The required original success message is shown only after an HTTP success with JSON `ok: true`. No real email delivery has been verified. A mailto draft requires the visitor's configured email application and an explicit send action.

## Hosting and SEO

Run `npm run build`, then `node scripts/static-heads.mjs`, and host `dist/` on a static host with SPA history fallback. `public/_redirects` supplies a Netlify-compatible fallback. Other hosts need the equivalent. Unique titles, descriptions and canonical/Open Graph URLs are updated per route. The build helper also creates route-specific static document heads for crawlers that do not execute JavaScript. It does not server-render the page body. The initial document includes verified TravelAgency structured data. Sitemap and robots are included. Verify the production domain and image URLs before publication.

## Final Client Inputs Needed

1. The complete official handoff PDF, to reconcile all copy and FAQ order.
2. Authentic approved motorcoach photography and final approval of the supplied reference imagery.
3. Final corporate, event and shuttle photography approval.
4. Approval and configuration of the email delivery service; a real accepted submission and inbox receipt test.
5. Confirmation of production domain and hosting rewrite configuration.

No pricing, awards, testimonials, new vehicle amenities, itineraries, partnerships, statistics or social links have been invented.

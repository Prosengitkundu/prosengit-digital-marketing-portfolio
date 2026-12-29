# SEO, Performance, Authority and GEO Report (2026)

Scope: the existing static site at https://prosengitkundu.top. Audit findings were checked against the repository and, where possible, against measured output. No pages were added, removed or renamed, and the visual design was not changed.

## 1. Verified findings and outcome

| # | Finding | Verified? | Outcome |
|---|---------|-----------|---------|
| 1 | Homepage `<head>` had two `<title>`, two meta descriptions and conflicting Open Graph / Twitter copy | Yes | Fixed: one title, the proposed description, Open Graph and Twitter copy matched. The current title was kept. |
| 2 | Google Fonts stylesheet was render-blocking on all 92 pages | Yes | Fixed: loads with `preload` + `onload` and a `<noscript>` fallback. `display=swap` was already set. |
| 3 | Logo file `assets/images/logo.png` was 1024×1024 (598 KB) but displayed at 52 px | Yes | Fixed: resized to 208×208 (23 KB). Same filename and display size. |
| 4 | Team photo `priyanka-saha-digital-marketing-professional.jpeg` was 649 KB | Yes | Fixed: re-encoded at the same dimensions (137 KB). Other team photos were already compressed. |
| 5 | Person schema on the About page had no `@id`, and its `areaServed` listed NZ, FR, SG and AE, which the site does not name as markets | Yes | Fixed: same `@id` as the homepage Person, Utshob kept as `alternateName`, `areaServed` aligned with the markets named on the site. |
| 6 | Homepage had no WebPage node; WebSite had no `@id` | Yes | Fixed: WebPage node added and linked to WebSite and Person. |
| 7 | Portfolio case-study cards exist only after JavaScript runs | Yes | Fixed: `<noscript>` list of all 12 case studies, generated from `projects.js`. Not shown when JavaScript runs. |
| 8 | One Google documentation link redirected (`support.google.com/a/answer/81126`) | Yes | Fixed: replaced with the direct address `support.google.com/mail/answer/81126`. The other Google documentation links checked resolve to current pages. |
| 9 | Blog article entries: 9 articles had no link to a matching case study | Yes | Fixed in an earlier pass; 9 contextual links are in place. |
| 10 | Images: all 358 `<img>` tags have `alt`; 184 empty `alt` tags are header/footer logos next to visible brand text | Yes | No change needed. Empty `alt` is correct for these decorative logos. |
| 11 | LCP element: desktop is the header logo; mobile is the hero paragraph (lab measurement) | Yes (lab) | Addressed by items 2–3. Field data still needed. |
| 12 | Duplicate `description` on `portfolio-details.html` (noindex template, not in sitemap) | Yes | Not changed. Page is not indexed. |
| 13 | Homepage visible copy lacked "Freelance SEO Specialist", "Meta Ads Specialist", "Google Ads Specialist" | Yes | Attempted, then reverted: adding the phrase added one line and shifted the page height by 32 px. Layout was prioritized. See open items. |

## 2. Metrics (lab, this sandbox)

Measured with Lighthouse 12 (simulated throttling) against a local copy of the site. Third-party hosts (Google Fonts, Tag Manager, Pexels) were blocked, so their requests failed immediately. Performance scores are not reported because Speed Index could not capture a screenshot in this environment.

| Page | Form factor | Before LCP | After LCP | Before FCP | After FCP | CLS | TBT |
|------|-------------|-----------:|----------:|-----------:|----------:|----:|----:|
| Homepage | Mobile | 3,678 ms | 3,304 ms | 1,952 ms | 1,953 ms | 0 | 0 |
| Homepage | Desktop | 3,756 ms | 3,453 ms | 1,954 ms | 1,952 ms | 0 | 0 |

- These numbers do not reproduce the reported field figures (mobile LCP 7.7 s, FCP 3.1 s, desktop LCP 1.6 s). The audit was run on the live site with real network conditions, which this sandbox cannot reach.
- Mobile LCP element before and after: the hero paragraph. Desktop: the header logo.
- Target of 2.5 s mobile LCP is not confirmed by these measurements. It needs a field test on the live URL (PageSpeed Insights or Search Console Core Web Vitals).

## 3. Visual check

- Homepage full-page screenshots at 390 px and 1350 px: heights identical before and after (19,752 px and 11,393 px).
- Portfolio page: heights identical (11,185 px at 390 px; 4,514 px at 1350 px). All 12 cards render in both versions.
- Pixel differences are confined to the logo column, plus animation noise. Base-to-base noise was of the same order as base-to-new.

## 4. Keyword mapping (main pages)

Primary keyword is the page's main target. Secondary keywords are supporting terms. Search volumes were not measured; no keyword tool or Search Console data is connected.

| Page | Primary keyword | Secondary keywords | Search intent | Notes |
|------|-----------------|--------------------|---------------|-------|
| `/` (home) | digital marketing expert | freelance SEO specialist, SEO specialist, Meta Ads specialist, Google Ads specialist, performance marketing, website development, technical SEO, website optimization | Brand and hiring (navigational / commercial) | Title kept. Meta description replaced with the proposed copy. |
| `/services` | SEO services | technical SEO, Google Ads management, Meta Ads management, Facebook and Instagram advertising, YouTube SEO, WordPress website development, website optimization | Commercial, service comparison | Only page for service-category keywords, per the brief. No new service pages. |
| `/pricing` | freelance SEO pricing | Google Ads management cost, website development cost | Commercial (cost research) | Owner decision pending on starting prices. |
| `/portfolio` | SEO case studies | Google Ads case study, website development portfolio | Validation | Case-study list now available without JavaScript. |
| `/about` | Prosengit Kundu | digital marketing expert Khulna, freelance SEO specialist Bangladesh | Brand (navigational) | Shares the homepage Person entity. Avoids competing with home for "digital marketing expert". |
| `/contact` | hire a freelance SEO specialist | hire Google Ads specialist, hire Meta Ads specialist | Transactional | Only page for "hire" intent. |
| `/faq` | freelance digital marketing FAQ | how much does SEO cost, remote freelance SEO | Informational / pre-purchase | Does not target "hire" phrases, to avoid overlap with contact. |
| `/blog` (hub) | digital marketing guides | SEO guides, Google Ads guides, Meta Ads guides | Informational | Hub links to all 58 articles in static HTML. |
| `/testimonials` | client feedback digital marketing | client reviews SEO | Validation | Shows only the feedback published on the site. |
| `/team` and `/team-*` | digital marketing team Khulna | team member names | Brand / navigational | Individual team pages are name-led. |
| Blog articles (58) | see `SEO-KEYWORD-MAP-2026.md` | | Informational / commercial | Existing map covers all 58 articles. |
| Case studies (12) | project name | related service terms | Validation | Titles shortened to 60 characters. |
| Legal pages | none | | Not indexed for keywords | Standard legal copy. |

Cannibalization check: "digital marketing expert" is used as the home target; About uses the brand name. "SEO services" is used only by the services page. Hire-intent phrases are used only by the contact page.

## 5. Structured data (GEO and entity)

- Homepage: Person (`#person`), WebSite (`#website`, publisher = Person), WebPage (`#webpage`, isPartOf WebSite, about Person), FAQPage.
- About: Person with the same `#person` identifier, `alternateName` "Prosengit Kundu Utshob" (the owner's stated full name on the About page), BreadcrumbList.
- Services: ProfessionalService with provider Person `#person`, BreadcrumbList, FAQPage.
- `sameAs`: LinkedIn (https://www.linkedin.com/in/prosengitkundu/) and Facebook (https://www.facebook.com/Prosengit95). Both are linked on the site. The fetch tool could not load either page in this environment (LinkedIn HTTP 400, Facebook HTTP 403). Confirm both profiles are live and owned by the owner.
- No X, Instagram or YouTube links were added. No accounts were provided.
- JSON-LD parses on every public page.
- `llms.txt` added at the site root. It lists only existing pages and claims already published on the site, and it states that it is not a ranking guarantee.

## 6. Backlinks and authority (ethical plan)

No backlink data is available in this environment (no Search Console, Ahrefs or Semrush access). Nothing below is claimed to exist.

1. **Search Console and Bing Webmaster Tools (owner action).** The Bing verification meta tag is already in place. Verify the Search Console property and review its Links report for baseline data.
2. **Professional profiles (owner action).** Keep LinkedIn and Facebook accurate. Add other profiles only where the owner already has an active account, with the same name, role and location.
3. **Portfolio references (owner action).** Ask past clients for permission to link to the work, only where they publish a site. Do not add client names without permission.
4. **Guest contributions.** Pitch original articles to relevant Bangladesh and international digital marketing publications. Use the existing guides as source material. Only pitch where the owner has a real byline.
5. **Editorial mentions.** Relevant training institutions and local press may mention a program only if they have actually run it and agree to the mention.
6. **Directories.** List in directories that the owner can verify, using identical name, location and service wording.

Avoid: paid links, link exchanges, private blog networks, and any directory that cannot be verified.

## 7. External links and Google documentation

- Checked: `developers.google.com/search/docs/...` (localized versions, sitemap, starter guide), `support.google.com` (site verification, Business Profile guidelines, Search Console, Analytics PII, Google Ads access, YouTube tags, YouTube channel permissions, Analytics DebugView, Analytics hierarchy). All resolve to current pages.
- Replaced: `support.google.com/a/answer/81126` → `support.google.com/mail/answer/81126` (redirect removed).
- External links to third-party sites were not all checked. Many hosts are outside this environment's network allow-list. Check them from a machine with general internet access.

## 8. Email and security

| Area | Finding | Responsible | Change made |
|------|---------|-------------|-------------|
| SPF | No SPF TXT record found on `prosengitkundu.top` (only the Google site-verification TXT). | DNS / domain host | None (requires explicit approval). |
| DMARC | No `_dmarc` record (NXDOMAIN). | DNS / domain host | None (requires explicit approval). |
| MX | No MX record. The domain does not receive mail. Contact address is a Gmail account. | Owner | None. |
| Security headers | GitHub Pages does not allow custom HTTP headers. No CSP is set. A meta CSP would risk breaking GA and Formspree. | GitHub Pages limitation | None. |
| CORS | Applies to the Node/Express backend, not the static site. | Backend host | Backend tests pass (16/16). |
| Contact form | Both forms post directly to Formspree (`mkjngqob`). Markup unchanged. Not submitted live, to avoid sending a real enquiry. | Formspree | None. |

Recommendation for approval: publish an SPF record that lists only the mail senders in use, and a DMARC record starting at `p=none` with a reporting address. This needs your confirmation before DNS is changed.

## 9. Analytics and consent

- Google Analytics 4 (`G-F1F3XD9BKH`) is present on all pages.
- Google Tag Manager: not present.
- Meta Pixel: not present, and no valid Pixel ID is in the repository. Not added.
- Consent banner: none. GA4 loads on page view. If audiences in the EU, UK or Canada are a priority, add Consent Mode before the tag, with the owner's approval. Not done here.

## 10. Unresolved items

1. **Third-party images:** six service images on the homepage (and the fallback for the portrait) are hotlinked from Pexels. They are lazy-loaded but not controlled. Self-hosting them requires downloading from Pexels, which this environment cannot reach. Recommended as a follow-up.
2. **Mobile LCP target (2.5 s):** not confirmed. Needs a field test on the live site.
3. **Keyword visibility on the homepage:** "Freelance SEO Specialist", "Meta Ads Specialist", "Google Ads Specialist" are in the metadata and structured data but not in visible copy. The one-line addition changed the page height, so it was not kept. Options: a copy edit that does not add a line, or a layout-neutral change approved by the owner.
4. **Services headings (H2/H3):** not changed in this pass.
5. **Blog review:** still open. Only four of 58 article introductions have been read manually against search intent.
6. **SPF / DMARC:** requires DNS approval.
7. **Social profiles:** LinkedIn and Facebook could not be opened from this environment.
8. **Pricing:** starting prices and currency display need owner confirmation.
9. **Browser contact-form test:** not run live.

## 11. Hosting limitations

- GitHub Pages serves static files only. No server-side redirects, custom headers or HTTP/2 push.
- Cache lifetimes are set by GitHub, not by this repository.
- Image compression and modern formats must be prepared in the repository.
- Clean URLs are handled by client-side redirect logic and static files.
- The Node/Express backend is not part of GitHub Pages and was not deployed in this pass.

## 12. Files changed in this pass

- `index.html`: head cleanup, description, WebPage and WebSite schema, Person schema, font loading, one sentence reverted.
- `about.html`: Person schema, font loading.
- `portfolio.html`: case-study `<noscript>` list, font loading.
- 92 public HTML pages: font loading.
- `assets/js/articles.js` and regenerated article pages: Gmail sender-guidelines link.
- `assets/images/logo.png`, `assets/images/team/priyanka-saha-digital-marketing-professional.jpeg`: compressed.
- `llms.txt`: new.
- This report: new.

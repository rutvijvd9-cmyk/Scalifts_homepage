# Scalifts | Search readiness (SEO, AEO, GEO)

## Review locally
Extract the entire package and open `index.html`. Or run `python3 -m http.server 8000` inside this folder. This preview deliberately uses `noindex, follow`; do not deploy it as the public production version.

## What changed
- 47 unique page titles and descriptions, one H1 per page, Open Graph and Twitter metadata, original-logo favicon and 1200 × 630 sharing image.
- Organization, WebSite and page-type JSON-LD; Service entities for 30 individual services, Article entities for six guides. Visible service breadcrumbs gain BreadcrumbList at launch. FAQ answers are visible HTML, not a promise of rich results.
- Static links between services and useful guides, a plain-language homepage FAQ and related capability links. No hidden keyword stuffing; existing animation code and styling retained.
- All 47 pages reachable via HTML anchors; local references, metadata and JSON-LD syntax checked. Full report: SEO-AUDIT.csv and SEO-AUDIT.json.

## Generate the production website
1. Confirm the actual public HTTPS domain and review all proposed business copy. Do not publish any invented testimonials, locations, prices or affiliations. Confirm data handling and privacy requirements, contact backend, and operational service scope before launch.
2. Run `python3 prepare_launch.py https://YOUR-ACTUAL-DOMAIN --output ../Scalifts-Publish` replacing the example with the actual HTTPS origin. This creates a NEW folder, leaves the preview unchanged, and refuses an existing output path. No additional Python packages are required. The tool assumes hosting supports directory index files such as `/commerce/` and `/technology/`. Configure redirects to preferred canonical URLs if the host exposes duplicates; check they work before indexing.
3. The resulting folder contains 47 indexable pages, absolute canonicals, consistent absolute schema entity IDs, sharing-image URLs, XML sitemap, and robots.txt. Search crawlers are allowed. GPTBot and Google-Extended are disallowed by default as a conservative training-related preference, not a search opt-out. Use `--allow-training` to remove those explicit restrictions if the company prefers. Confirm the policy before launch. No crawler can be guaranteed to index or cite the site.
4. Deploy only the generated publish folder. Verify HTTPS, HTTP 200 responses, canonical and sitemap URLs, crawl access (including assets), mobile layout and redirects. Keep staging private or noindex.
5. Verify the domain in Google Search Console and Bing Webmaster Tools. Submit sitemap.xml, inspect key URLs, and monitor coverage, query impressions and indexing. Set up consent-aware analytics only after the measurement and privacy policy are decided.
6. Validate structured data with the Schema Markup Validator and, where supported, Google Rich Results Test. This package has been syntax-tested locally, not submitted to external validators. Check Core Web Vitals on the deployed site; no live scores are claimed.

## Editorial and discoverability strategy
- Build original practical guides reflecting real expertise; review all draft articles before publishing. Add authors and dates when verified, not invented. Add case studies and evidence as client permissions and genuine results become available.
- Answer questions clearly in visible text; maintain consistent company identity, accurate service descriptions, internal links and crawlable content. SEO, AEO and GEO share this foundation. No special AI schema or `llms.txt` is required for Google AI features. No ranking or AI citation is guaranteed.
- Verify public business profiles and contact details as they become available. Do not represent earlier employment in Israel/USA as Scalifts client history.

## Sources consulted
- Google: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Google: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Google: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Google: https://developers.google.com/search/docs/appearance/structured-data/sd-policies

## Remaining phases
Performance and accessibility testing (including Safari and hardware acceleration), backend/booking integration, privacy and security review, real-domain configuration, production deployment and indexing verification. The consultation form is not yet a live submission system.

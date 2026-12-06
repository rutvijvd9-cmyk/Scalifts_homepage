# Scalifts V5 — Performance update

## What changed
- Preserved all 47 pages, written content, camera paths, scene geometry, typography, SEO metadata and JSON-LD. Removed 11 duplicated inline logos in favor of the byte-identical shared logo.webp.
- Combined uncompressed HTML size: 1,136,317 bytes before; 690,626 bytes after (39.2% smaller). This measures HTML bytes, not network transfer or load time. The shared logo is 30,506 bytes; caching benefits depend on the host.
- Shared frame driver on homepage, About, Solutions and all five capability pages. Stops scheduling render work when off-screen, backgrounded, or paused and settled. Scroll navigation still works while ambient motion is paused. Clock resets on idle and resume; frame cadence responds to measured CPU drawing cost. Software rendering targets up to 30 fps, WebGL up to 60 fps; these are targets, not measured frame rates. Canvas pixel budget limits high-DPI overhead, with sustained-load quality adjustment. The scene design is unchanged; slower devices may render a less sharp canvas.
- CSS animation in the consultation studio and insights hero pauses off-screen. Main architectural pages respond to reduced-motion preference changes. Existing pause controls remain available.

## Local verification
- Chromium, software rendering (WebGL disabled), 1440×900 and 390×844 viewports, device scale factor 1. Seven representative pages each: Home, About, Solutions, Technology hub, Contact, Insights, Shopify service. 14 checks: no reported JavaScript exceptions or horizontal overflow. All eight 3D page/viewport checks confirmed idle render counts unchanged during pause and after scrolling off-screen. Chapter navigation confirmed while paused for the three narrative pages at both sizes. Detailed observations: PERFORMANCE-TESTS.json.
- Browser policy blocks direct localhost navigation. For these tests, local scripts, styles and logo were loaded inline into the browser page; this does not test real network transfer, cache behavior, hosting or direct-file navigation. JS syntax and 1,076 local resource references checked separately, zero missing. All 47 titles and JSON-LD preserved.
- No benchmark of physical-device GPU throughput or actual Core Web Vitals. Safari/iOS and real hardware WebGL remain unverified. The frame timing field is an exponentially weighted CPU draw duration, not FPS, GPU completion time or user-perceived latency.

## Production checklist
Enable Brotli/gzip for HTML/CSS/JS at the host; use cache-control with revalidation for unversioned assets and longer cache lifetimes only for fingerprinted assets. Serve over HTTPS. Measure LCP, INP, CLS and memory on the deployed URL using Lighthouse/PageSpeed Insights and real devices; test Safari on macOS and iOS, Chrome Android, high-DPI and reduced-motion modes. Verify hardware WebGL, fallback and context loss. Continue to test readability and chapter navigation under CPU throttling. These hosting and physical-device checks are not completed here.

The package remains a noindex preview. Use the existing prepare_launch.py with the confirmed real domain when ready to publish. Enquiry submission and booking still require backend integration.

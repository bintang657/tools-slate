# Tools Slate — maintenance and V2.2 roadmap

This roadmap is based on a static source review of the repository. It is not a claim that every browser flow, deployment setting, or production behavior has been exercised.

## Completed in this branch

- Stabilized the hero media frame and removed the animated pseudo-element layer associated with the reported mid-banner seam.
- Disabled transform animation on the hero video so the video stays aligned with its clipping frame.
- Added a CSS custom property for a separately configurable hero background image.
- Added project setup, environment-variable, API-route, deployment, and custom-background documentation.

## Priority 0 — verify the visual foundation

- [ ] Add the chosen background image to `public/media/hero-background.jpg`.
- [ ] Verify the hero at 320 px, 390 px, 768 px, 1024 px, and desktop widths.
- [ ] Verify video with and without autoplay support, and confirm the background remains visible when the video fails.
- [ ] Check light/dark themes and reduced-motion behavior.
- [ ] Capture before/after screenshots for the hero.

## Priority 1 — reliability and security

- [ ] Replace per-process in-memory rate limits with a shared store (Redis or an equivalent managed service) when production traffic requires consistent quotas.
- [ ] Prefer trusted platform-provided client identity headers; do not blindly trust arbitrary forwarded IP headers.
- [ ] Add API tests for social downloader validation, upstream failures, media signatures, size caps, and certificate transparency responses.
- [ ] Add structured, privacy-conscious error monitoring; never log API keys, raw passwords, or full private prompts.
- [ ] Add dependency and secret scanning to CI.
- [ ] Review dependency updates and lockfile reproducibility regularly.

## Priority 1 — maintainable frontend

- [ ] Split the large application entry point into feature components and hooks in small, reviewable changes.
- [ ] Split the stylesheet by feature (shell, hero, tool catalog, modals, AI chat) while preserving import order and cascade behavior.
- [ ] Add a visual regression baseline before removing legacy selectors.
- [x] Add modal focus management: focus initial control, trap focus, close on Escape, restore focus to trigger.
- [ ] Add labels and keyboard checks to all interactive controls.

## Priority 1 — product behavior accuracy

- [ ] Label the current Canvas-based photo enlargement as interpolation/upscaling, not AI super-resolution, unless a real super-resolution model is integrated.
- [ ] Explain that PDF rasterization can reduce text selection/searchability; offer a preservation-first path where feasible.
- [ ] Explain browser CORS restrictions in API Workbench; avoid proxying arbitrary URLs from the server.
- [ ] Keep third-party QR/weather/currency services clearly disclosed and handle provider outages gracefully.
- [ ] Provide export/backup guidance for user data stored in localStorage.

## Priority 2 — Slate AI

- [ ] Introduce a provider interface before adding another AI provider.
- [ ] Keep provider credentials on the server and add per-provider timeout/error normalization.
- [ ] Add chat search, conversation export, and clearer context/attachment limits.
- [ ] Test SSE disconnect, cancellation, malformed upstream events, and quota errors.

## Priority 2 — performance and assets

- [ ] Audit the 11 bundled music tracks; confirm distribution rights and add attribution where required.
- [ ] Consider moving large audio assets to an appropriate CDN/object store and load them on demand.
- [ ] Compress images and use responsive formats.
- [ ] Measure production bundle size and Core Web Vitals before and after changes.

## Release checklist

- [ ] `npm ci`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] Verify Vercel preview deployment and all server-side environment variables.
- [ ] Smoke-test the main tools and API routes.
- [ ] Check mobile layout, keyboard navigation, and reduced motion.
- [ ] Review the GitHub Actions result before merging.


## Completed in v2.4 accessibility pass

- Added shared dialog keyboard behavior for the standard tool modal, Social Downloader, Lyrics Finder, Info/VIP dialog, and Advanced Tools modals.
- Dialogs now receive initial focus, trap Tab/Shift+Tab navigation, close on Escape, and restore focus to the previously active element when dismissed.
- Remaining work: audit non-modal controls and add automated browser-level keyboard/accessibility coverage.


## Completed in v2.5 performance pass

- Lazy-load the media tools module only when the Photo HD or MP4-to-MP3 tool is opened.
- Defer loading the MP3 encoder package until a user actually starts an MP4-to-MP3 conversion.
- This reduces work and JavaScript shipped on the initial page path; it does not replace measurement of real-user Core Web Vitals or the separate music asset/CDN review.


## Completed in v2.6 performance pass

- Changed the music library's Vite asset glob from eager URL imports to on-demand URL module loading.
- The selected track URL is resolved only when that track is selected; the audio element retains `preload="none"` and playback behavior remains user-initiated.
- Audio files remain in the repository and build output; this change defers browser requests for unselected track URLs and reduces eager module-graph work. It does not address distribution rights or external hosting.


## Completed in v2.7 mobile loading pass

- Consolidated the five Google Font families used by the interface into the single stylesheet link in `index.html`.
- Removed the CSS-level Google Fonts `@import`, which previously introduced a second stylesheet request after the main CSS was discovered.
- Kept all existing font families and weights to avoid changing the visual design; the combined Google Fonts stylesheet retains `display=swap`.
- This reduces the font stylesheet request chain; actual Core Web Vitals scores still require field or Lighthouse measurements on representative mobile devices.


## In progress — v2.8 mobile performance measurement

- Add a Lighthouse CI run against the production Vite preview using Lighthouse's mobile form factor.
- Keep initial category thresholds warning-only while establishing a repeatable baseline; Lighthouse scores must not block CI until runner variance and representative results have been reviewed.
- Save Lighthouse JSON/HTML output as a short-lived GitHub Actions artifact (14 days) for comparison.
- CI results are lab measurements, not field Core Web Vitals; use real-user data and repeat runs on representative devices before claiming user-visible improvements.

## v2.9 — mobile rendering follow-up
- Lighthouse mobile baseline (2026-11-28): Performance 0.53, Accessibility 1.00, Best Practices 0.93, SEO 0.91; LCP 4.33 s, TBT 1,584 ms, CLS 0.
- Disable the continuously animated gradient layer on tool cards for touch/coarse-pointer devices while preserving the one-time card entrance motion.
- Load the existing Google Fonts stylesheet asynchronously with a print-media swap and a no-JavaScript fallback to reduce render-blocking time.
- Re-run tests, production build, and mobile Lighthouse in CI; compare results before considering merge.
- Post-change CI Lighthouse run (2026-11-28): Performance 0.82, Accessibility 1.00, Best Practices 0.93, SEO 0.91; LCP 4.06 s, TBT 70 ms, CLS 0.00025. This is one lab run, not field Core Web Vitals.

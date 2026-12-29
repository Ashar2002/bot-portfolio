# Reference and local scope

## Personalization preparation

The [inventory](portfolio-content-inventory.md) describes the unchanged snapshot. The preview now uses neutral image and video placeholders. The Astro completion hook calls scripts/placeholders.mjs to generate same-size assets with Sharp and FFmpeg. It stages files under the original responsive URLs so markup, shader bindings and animation selectors remain stable. The cache lives under artifacts/placeholders. Use src/assets.json to select approved replacements by asset ID and rebuild. The new content types are a proposed model. Only media selection is connected to rendering.

The new two-width audit returned 200 for each of 58 page loads with no failed images, horizontal overflow or console errors. The desktop Contact form shifted by about 0.115 with either media set in the reduced-motion check. It contains no image element. This existing behavior remains open. Reproduce with node tests/contact-layout.mjs. No physical-device testing was performed.

The [live site](https://adamperlis.com/), its [technical account](https://adamperlis.com/how-i-built-this/), [experiments](https://adamperlis.com/playground/) and [sitemap](https://adamperlis.com/sitemap.xml) informed this local study. All 22 sitemap URLs returned 200 in the live browser scan. Seven additional documents are linked inside Playground frames. The repository linked from the article returned 404. The local copy uses the public browser distribution. It does not include the author's original source components or backend.

## Observed in Chrome

- At 1440 × 900 the first section is 1408 × 900 with 16 px outer margins. The shader canvas measures 563 px square at x 438, y 149. The sound selector sits near the lower centre and skip is at the lower right. The first screen uses small type even for its main heading.
- Regular text measures 15 px at weight 400, 22.5 px line height and −0.21 px tracking. Ink is #161615, muted text #8a8a85. The font stack prioritizes system faces and Inter. The terminal uses a monospace face. Intro controls are 13 px. The centred header begins 12 px from the top, with 40 px controls and a 56 px menu button. Button transitions are 200 ms.
- Enter or Run starts the boot sequence. The terminal gives way to a centred chrome guide, followed by a stop near the award ribbon. Skip exists during the terminal and during the spoken introduction. Home reloads replay the intro unless reduced motion or a fragment is active. The upper-right guide moves to reserved spaces and can also sit beside navigation. On a 390 × 844 viewport the portrait sits at x 24, the reply starts around x 92 and the guide occupies the right margin. The menu is inset roughly 12 px.
- The glass project carousel follows the hero. The stacked layout then uses a full-height statement, reel, 3600 px scroll region for the client dial, logo strip, testimonials, exploration links and contact. The carousel declares 3500 ms advancement. Navigation uses normal document loads. The guide is recreated on full page changes.
- The Work index links to 11 case studies. Resources groups tools. Services, About and Contact use the same header and guide. The three long-form pages use larger article headings, comparison controls and annotated images. The privacy page is the original site's text and describes the remote site.

## Runtime and limitations

The creator documents Astro 7, Tailwind 4, GSAP and Lenis, Three.js, Paper Shaders, offline Speechify generation, Web Audio and Playwright. The saved pages use those published bundles, with fonts, masks, stills, compressed clips and video served locally. In the markup, guide seats reserve space, spots specify landing positions and captions store the dialogue. The voice manifest maps each line to an MP3, duration and optional word offsets. Of 85 entries, 83 have word offsets and two rely on duration. Changing a line also requires updating its manifest key and sound file. The original dialogue and guide remain for this reference stage.

No remote analytics, social embed scripts, music track or contact service run here. The Google Store film is represented by its poster because it includes an audio track. All 38 included MP4s are video-only. Social links are preserved visually with ordinary external clicks disabled. The demo copy retains original attributions and third-party names. Replace those assets, text, voice and branding before any public use.

For the next phase, keep the raw capture as the comparison, use the project data in `personal/src/data`, and implement original components and narration separately. Editing the minified bundles directly would make updates difficult. See `artifacts/reference.json` for route and viewport measurements and `artifacts/browser.json` for local results.

## Local verification

The production build, strict Astro check, ESLint and five Node tests passed. Playwright used installed Chrome on loopback with external traffic blocked. All 22 routes and all seven demos returned 200. The home resize run covered 1920 × 1080, 1440 × 900, 1280 × 720, 1024 × 768, 768 × 1024, 430 × 932, 390 × 844 and 360 × 800 without horizontal overflow. Mobile touch, menu and history, sound, outfit changes, carousel controls, scrolling and the contact guard passed. The forced WebGL and audio outage produced expected renderer and aborted-request diagnostics. Navigation remained available. With JavaScript disabled the home heading remained visible.

The 1440 × 900 run recorded 628 ms LCP, 0.014 CLS and a longest observed event duration of 32 ms through the scroll test. Peak concurrent HTML audio playback was one. Local headless timings are a single sample, with an early intro interaction. They cannot establish field INP, sustained frame rate, lip-sync precision or memory stability on physical devices. Compare `artifacts/ref-intro.jpg` with `artifacts/intro.jpg`, and `artifacts/ref-menu.jpg` with `artifacts/mobile-menu.jpg`.

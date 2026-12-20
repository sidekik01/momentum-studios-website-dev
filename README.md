# Momentum Studios — The Bodega

An independent creative studio reimagined as a neighborhood bodega. Built in the existing Vite / vanilla HTML, CSS and JavaScript project. No checkout, payment, inventory or e-commerce integration.

## Development

Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Vite explicitly builds `/` and `/services.html`. All images and fonts are self-hosted. Headlines and package lettering use Knewave, script accents use Yellowtail, and form/navigation details use DM Mono. The seven service packages are original SVG illustrations with outlined display lettering, transparent backgrounds, separate silhouettes, supplied Momentum branding and decorative proprietary barcodes. The exterior, interior and photographic counter package renders are generated environmental concept artwork, **not portfolio or client work**. The counter, Aisle One, service dialogs and static service menu all display the same realistic packaging from one shared transparent WebP sheet. Inline SVG viewports clip each package independently and preserve its proportions at every size. The original editable vector illustrations remain source assets; service names remain real HTML labels.

## Structure

- `index.html`: storefront, service aisle, portfolio inquiry, opening blue payphone booth/contact form, footer, native service dialog.
- `services.html`: static, accessible full service menu; also works without JavaScript.
- `src/services.json`: service names, packaging names and accurate service descriptions. Keep this synchronized with the static service menu when changing copy.
- `src/main.js`: scroll-controlled camera, door hinges, interactive counter products, CRT media lifecycle, service details, selection and email-draft flow.
- `src/studio-media.json`: optional approved studio clip URL and accessible label. `featureVideo` stays `null` until a real clip is supplied; the main CRT shows its branded standby screen without requesting a nonexistent file.
- `styles.css`: shared design, perspective scene, materials, responsive layouts and reduced-motion alternative.
- `public/brand/`: the original user-supplied logos, preserved as uploaded.
- `public/environment/`: optimized storefront/interior concept plates and subtle grain texture.
- `public/products/`: original service packaging.
- `scripts/create-packaging.py`: optional package source generator (Python `fonttools`; installed npm font files). Not required to run or build the site.

## Entrance

The front elevation has a doorway cutout. The original horizontal and stacked Momentum logos retain their exact artwork, with a shared worn-pigment filter and multiply blending into the yellow sign; header logos remain crisp. Two separate glass doors hinge inward while separately projected photographic layers reproduce the original 1100px camera perspective and 1035px room depth. Only the hinges use local CSS 3D; the clipped storefront stays in 2D to avoid stale compositor clipping on repeated slow reversals. A photographic backing covers the doorway edges throughout the transition. The supplied green Momentum Builder Packs daily special, Campaigns Made to Order, Original Ideas 99¢ and Ice Cold B-roll posters are integrated into the photographic window panes with aged paper, warm lighting and glass reflections. Accessible image descriptions preserve their wording; the Lights · Camera · ATM strip retains its original sans lettering with ink wear over aged photographic paper. The hanging Come in, we're OPEN sign uses a weathered red-and-ivory plate, cord and suction cup inside the hinged left door, behind the 25% dark glass tint. Photographic chipped green metal frames, worn kick panels and aged pull handles match the storefront; the right door has no lettering. Its size is 75% of the previous sign, retaining its accessible label and guided-entry interaction. Portrait mobile adds two worn posters to the lower glass of each door: Campaigns and Original Ideas on the left, B-roll and Full Service Websites on the right. They stay behind the tint and move with the hinges; desktop retains the existing window display. No exterior/interior crossfade. Scroll reverses the motion; “Come in” follows the same path. Wheel, touch or navigation keys interrupt the guided entry. Header links and “Skip the entrance” bypass it. Reduced-motion uses a short static storefront and normal anchor navigation.

## Counter and televisions

Desktop retains the full shop and seven service packages in one counter row. Package feet align to a shared contact line on the photographed countertop, with tight contact shadows. Small paper service labels hang just below the counter lip on short attachments; mobile keeps the countertop clear of labels. Portrait mobile keeps the storefront and interior full-screen using a centered crop without stretching the photographic canvas. Its counter display uses one edge-to-edge row of seven packages. Transparent side gutters are cropped so the packages fill their slots with separate contact shadows, and all seven services remain visible and tappable without horizontal swiping or overlap. Counter packages open the same service dialogs as the aisle. The camera arrives before the pinned section ends to allow time to interact. Transparent camera layers do not intercept rear-plane controls; offscreen counter controls are inert.

The large CRT replaces the former yellow welcome sign. Its glass contains a native video element and branded standby screen; the photographed cabinet, speaker, dials and mounting hardware remain in the environment. When the approved clip is supplied, put it in the site and set `featureVideo` in `src/studio-media.json` to its actual URL. The clip is muted, looping and inline, with native playback controls; it pauses when leaving the scene or browser tab. Reduced-motion users are not auto-played the clip. The video is letterboxed as needed to retain its own aspect ratio inside the CRT.

The original smaller TV stays on the right with the supplied Momentum logo, scanlines and restrained static. “TV effects” pauses its noise and flicker. Effects respect reduced-motion preferences. No unprovided video, generated client work, or simulated working play button is displayed.

## The blue contact booth

The contact section is a weathered cobalt-blue payphone booth with a photographed stainless-steel payphone, hinged glass doors and a handwritten notepad beneath the phone. It contains the original form fields and service-interest checkboxes. Scrolling into the booth opens it; the manual opener works by keyboard or pointer and moves focus to the first question. Once opened, it stays open during the inquiry. Direct contact links and service-dialog inquiries open it immediately. Reduced motion and no-JavaScript browsing expose the form without the door animation.

Verified contact details: `hello@momentumstudios.us`, `509-290-4668` (`tel:+15092904668`), “Based in Spokane, WA — Working everywhere.” The phone number was supplied by the user for this contact section. The payphone hardware is decorative; the actual phone and email links are on the notepad. Selecting “Put it on your list” preserves the service checkbox and opens the form inside the booth.

## Content and contact boundaries

The repository contains **no client portfolio photos or video**. The Fresh Inventory furniture therefore offers relevant work on request. It never fabricates client names, case studies or playable videos. Replace that section with approved Momentum assets when available, retaining video controls, muted playback, poster images and lazy loading.

Source copy: prior repository service menu and the approved bodega brief. Access to momentumstudios.us was blocked by the task environment's outbound policy during this implementation. Added website and organic-social descriptions stay within the capabilities explicitly named in the brief; review against current studio offerings before launch.

The booth form validates name, email and project details, collects optional business and service selections, and prepares a correctly encoded email draft to `hello@momentumstudios.us`. It does **not** send mail or store form data. The visitor reviews and sends in their mail app. Copy-to-clipboard has a manual-copy fallback; changing fields invalidates an old draft. Without JavaScript the form uses a plain-text mailto action. A server-side delivery service can be added separately when configured.

## Verification

```sh
npx playwright install chromium
npm test
```

For an existing system Chromium:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm test
```

Tests build and serve the actual production bundle on port 4175. They cover both routes at four widths, assets, anchors, all seven product dialogs, Escape/focus restoration, inquiry validation/encoding, stale-draft invalidation, reversible 3D entry, reduced motion, the no-JavaScript service menu, all seven counter actions, a five-size geometry check proving the product display stays visible without distortion, mobile package size and overlap checks, mobile taps without swiping, booth scroll/manual opening and focus, contact deep links, preserved inquiry values, verified contact links, no-JavaScript/reduced-motion form access, CRT standby/effects controls and WCAG A/AA checks with axe.

## Deployment

The redesign is isolated on `design/momentum-bodega`; `main` retains the previous site. Push this branch to the existing Git-connected Vercel website project for a preview. Do not deploy into Momentum OS, merge automatically, attach custom domains, or modify momentumstudios.us.


Aisle 02 uses an original photographic vintage ATM cabinet with a separate HTML portfolio screen. Set `portfolioVideo` in `src/studio-media.json` to supplied client-work footage to reveal native video controls. The default screen is a black-and-green phosphor terminal with a standalone welcome slide followed by twelve content selections and their supplied descriptions. A gold card bearing only the supplied Momentum icon rests below the reader. Its short edge fits the photographed slot; standard uncompressed card proportions, a slight reader-aligned tilt, a clean metallic finish and a larger high-contrast icon keep it legible. Dragging it halfway into the slot lets the ATM pull it in, stop the insertion prompt’s slow pulse, and unlock the side buttons. Short drags return it to rest; tap/click or Enter provides an equivalent insertion, with reduced-motion support. The lower note has been removed. Physical left/right buttons browse and wrap through the welcome and selections; keyboard arrows provide the same interaction and changes are announced politely. If portfolio footage is supplied, a separate film control opens the native video player and returns to the selections; no sample client work is generated. Clean Sites is represented by a realistic trigger spray bottle in the shared product sheet. The mobile footer stacks the back link, location, copyright, then logo.


Aisle 02 now returns to a photographic store interior. The ATM stays fixed in the aisle while a shared camera zooms the entire composition. Two scroll holds frame the full machine, then the screen with the ATM header, keypad and card reader still visible on mobile and desktop. Scrolling backward reverses both zooms. A skip link jumps to the usable display; keyboard focus also brings the machine forward. Reduced motion and no-JavaScript browsing show the full-size ATM directly without a long pinned journey.

The Aisle 01 service shelving sits over an original worn black-and-white checkerboard floor texture. The ATM approach uses a continuous environment photograph, with a dedicated portrait composition for mobile and a shared camera composition that covers the viewport throughout both zooms. Disconnected foreground strips have been removed.


## Clean Pixieset reference page

`/clean/` reproduces the eight supplied A–H desktop screenshots as native responsive HTML, with isolated `src/clean.css` and `src/clean.js`. It preserves their copy, order, cream/black/teal palette, media arrangements, typography treatment, and one-time section fade-ins. Mobile adapts the same content without horizontal overflow. The bodega and Services footers link to this page, and the clean footer links back. No live Pixieset configuration is changed.

The supplied Vimeo, YouTube, Sirv and toolbox comparison entries are now assigned. Work 02, Work 07 and all four team portraits remain unassigned. Put approved image/video files in `public/clean/` and edit `src/clean-media.json`: `hero-1`–`hero-4` map to the four opening cards, `work-1`–`work-8` follow the reference collage in reading order, and the four `team-...` entries map to the named portraits. For direct files use `type: "image"` or `"video"`, a public `src` such as `/clean/project.mp4`, a descriptive `alt`, and optional video `poster`. Direct videos keep native controls. Provider entries use `vimeo`, `youtube`, `sirv`, or `comparison`. The supplied Vimeo background clips loop muted while visible, with a shared pause/resume button; reduced-motion users start with paused, controlled players. YouTube starts on user play. Video players pause when offscreen or the page is hidden. Empty sources show labeled placeholders rather than fabricated portfolio material.

The clean contact form uses the screenshot's fields and prepares a reviewable email draft to hello@momentumstudios.us. It does not send through a backend or claim successful delivery. Without JavaScript, its mailto action and visible page copy remain available. The replica preserves the reference's white-on-teal text treatment; its automated accessibility test covers semantics and labels rather than asserting color-contrast conformance.


Clean-page embed mapping follows the labeled media list: hero videos 1–4 use Vimeo 1196368527, 1196148534, 1121221539 and 1124060312; Work 01/03/04 use Vimeo 933919894, 933917662 and 1196370108. Work 05 is the supplied Sirv Third Brake Light spin, Work 06 is YouTube Short c1JAIQffkwk, and Work 08 compares the two supplied Pixieset toolbox images. The comparison is operated by a native labeled range input for keyboard, pointer and touch. Provider embed HTML is normalized into typed configuration rather than injected into the page.

Local automated clean-page tests stub third-party responses to test the mappings, layout and controls deterministically. Hosted playback and provider domain-privacy permissions must be checked on the actual preview domain; this workspace’s network proxy does not allow direct requests to those media hosts.


## Instagram shelf display

The homepage uses one original, sharp close-up photograph of a crowded bodega shelf. Four tall cereal cartons occupy the middle shelf; three are live Instagram post faces and the fourth carries @momentumstudios.us. Motion, Content Crunch and Fresh Frames appear on the shelf above, with Paid Heat, Clean Sites spray bottles, Social Pop and Original Blend below and at the edges. The post images are placed as square printed panels inside the carton labels. There is no blurred background, floating product layer or motion effect. On mobile, the complete scene stays proportional and can be scrolled horizontally to keep the cartons legible.

`api/instagram-feed.js` is a Vercel Node function for the Instagram API with Instagram Login. Set `INSTAGRAM_ACCESS_TOKEN` to an authorized Professional-account token with media read access in Vercel’s **Preview** environment; optionally set `INSTAGRAM_USER_ID` (defaults to `me`) and `INSTAGRAM_API_VERSION` (defaults to `v22.0`). Never put the token in a `VITE_` variable, a frontend file, or chat. The server verifies the username is `momentumstudios.us`, sorts by publish time, returns three public post previews, uses reel thumbnails, and caches successful responses at the CDN for 15 minutes. Token renewal and provider permissions remain account setup responsibilities.

No Instagram source is connected yet. The section explicitly shows preview panels and links to the profile until an authorized feed is available; it does not fabricate posts or claim to show live content. The account’s public profile URL alone cannot supply a reliable auto-updating custom three-post feed. An existing feed provider may be adapted instead once its embed/API details are supplied. The Vite development/preview server does not run Vercel API functions; application tests mock the feed endpoint and separately exercise the server adapter.

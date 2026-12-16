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

Vite explicitly builds `/` and `/services.html`. All images and fonts are self-hosted. Headlines and package lettering use Knewave, script accents use Yellowtail, and receipt/navigation details use DM Mono. The seven service packages are original SVG illustrations with outlined display lettering, transparent backgrounds, separate silhouettes, supplied Momentum branding and decorative proprietary barcodes. The exterior and interior are generated environmental concept artwork, **not portfolio or client work**.

## Structure

- `index.html`: storefront, service aisle, portfolio inquiry, receipt form, footer, native service dialog.
- `services.html`: static, accessible full service menu; also works without JavaScript.
- `src/services.json`: service names, packaging names and accurate service descriptions. Keep this synchronized with the static service menu when changing copy.
- `src/main.js`: scroll-controlled camera, door hinges, service details, selection and email-draft flow.
- `styles.css`: shared design, perspective scene, materials, responsive layouts and reduced-motion alternative.
- `public/brand/`: the original user-supplied logos, preserved as uploaded.
- `public/environment/`: optimized storefront/interior concept plates and subtle grain texture.
- `public/products/`: original service packaging.
- `scripts/create-packaging.py`: optional package source generator (Python `fonttools`; installed npm font files). Not required to run or build the site.

## Entrance

The front elevation has a doorway cutout. Two separate glass doors hinge inward while the camera travels in CSS perspective. The room is a rear plane 900px behind the facade, with independent floor/side layers and foreground products. Window posters use an original photographic paper material, translucent torn tape, slight print wear and separately masked glass reflections. They remain live HTML and sit within each pane; the glass does not duplicate the original background poster lettering. No exterior/interior crossfade. Scroll reverses the motion; “Come on in” follows the same path. Wheel, touch or navigation keys interrupt the guided entry. Header links and “Skip the entrance” bypass it. Reduced-motion uses a short static storefront and normal anchor navigation.

## Content and contact boundaries

The repository contains **no client portfolio photos or video**. The Fresh Inventory furniture therefore offers relevant work on request. It never fabricates client names, case studies or playable videos. Replace that section with approved Momentum assets when available, retaining video controls, muted playback, poster images and lazy loading.

Source copy: prior repository service menu and the approved bodega brief. Access to momentumstudios.us was blocked by the task environment's outbound policy during this implementation. Added website and organic-social descriptions stay within the capabilities explicitly named in the brief; review against current studio offerings before launch.

The receipt validates name, email and project details, collects optional business and service selections, and prepares a correctly encoded email draft to `hello@momentumstudios.us`. It does **not** send mail or store form data. The visitor reviews and sends in their mail app. Copy-to-clipboard has a manual-copy fallback; changing fields invalidates an old draft. Without JavaScript the form uses a plain-text mailto action. A server-side delivery service can be added separately when configured.

## Verification

```sh
npx playwright install chromium
npm test
```

For an existing system Chromium:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm test
```

Tests build and serve the actual production bundle on port 4175. They cover both routes at four widths, assets, anchors, all seven product dialogs, Escape/focus restoration, inquiry validation/encoding, stale-draft invalidation, reversible 3D entry, reduced motion, the no-JavaScript service menu and WCAG A/AA checks with axe.

## Deployment

The redesign is isolated on `design/momentum-bodega`; `main` retains the previous site. Push this branch to the existing Git-connected Vercel website project for a preview. Do not deploy into Momentum OS, merge automatically, attach custom domains, or modify momentumstudios.us.

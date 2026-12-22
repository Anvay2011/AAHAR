# AAHAR — website

One-page site for AAHAR, built for the Conrad Challenge 2026–27.
Next.js (App Router), no CSS framework and no UI library.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000

To see it as Vercel will serve it — faster, no hot reload — use
`npm run build && npm start` instead.

### Showing it to someone else before it is deployed

```
npx cloudflared tunnel --url http://localhost:3000
```

Run that in a second terminal while the dev server is running. It prints a
public `*.trycloudflare.com` URL. `next.config.ts` allow-lists that hostname in
`allowedDevOrigins`, which Next 16 requires before it will serve `/_next/*` to
an origin other than localhost; without it the page loads with no CSS or
JavaScript. The setting only affects `next dev` — it has no effect on a build.

The URL dies when you stop the command, and anyone holding it can see the site
while it is running.

## Deploy to Vercel

```
npm i -g vercel
vercel
```

Accept the defaults — Vercel detects Next.js with no configuration. Or push the
repo to GitHub and import it at vercel.com/new.

## Before you deploy

1. **Contact.** The buttons link to the GitHub repo (`REPO_URL` in
   `lib/site.ts`). There is no contact email yet.
2. **The 3D probe.** `components/ProbeViewer.tsx` builds the probe
   procedurally in three.js. It is a render of the intended design, not the
   built prototype, and the figure says so.
3. **The auditor console** (`/console`) is a demo with simulated data. Its key
   is shown on the page and is not real security.

## How it is put together

```
app/
  globals.css   design tokens and every component style, in one file
  layout.tsx    fonts (self-hosted) and page metadata
  page.tsx      all copy and all sections
  fonts/        Bricolage Grotesque, Inter Tight and JetBrains Mono, served from this repo
  portal/       demo kitchen app, simulated data
  console/      demo auditor console, simulated data
components/
  ProbeViewer.tsx     FIG. 01 — the 3D probe, three.js, built procedurally.
                      Dynamically imported, paused off-screen, leans toward the
                      pointer, falls back to a line drawing where WebGL is
                      unavailable (client)
  VesselSection.tsx   FIG. 02 — the vessel cutaway: fresh layer over older food
  VesselScrub.tsx     drives FIG. 02 from scroll position with GSAP (client)
  ProbeAnatomy.tsx    FIG. 03 — probe elevation with the sensing tip enlarged
  AppMock.tsx         FIG. 04 — paired app, example values, live link indicator
  Dashboard.tsx       FIG. 05 — kitchen dashboard, deterministic sparklines
  ChainDiagram.tsx    FIG. 06 — how each reading is linked to the last
  ImpedancePlot.tsx   FIG. 07 — curves generated from fixed functions
  Reveal.tsx          scroll-into-view wrapper, adds .is-in (client)
  Counter.tsx         counts up once in view; final value server-rendered
  ScrollProgress.tsx  the accent bar under the nav (client)
  SmoothScroll.tsx    Lenis inertial scrolling (client)
  Icon.tsx            the line icons on the point cards
```

### The design

Turmeric on graphite: warm neutral surfaces and one warm accent. Green, orange
and red are kept for status. Headings are Bricolage Grotesque, body text is
Inter Tight, and labels and values are JetBrains Mono.
The page is dark only; there is no light theme and no toggle.

Sections alternate between three tones — `--bg`, `--bg-sunk` and, once,
`--bg-stage` for the probe section — so the page is not one flat volume. The
closing call to action inverts to light for a single beat of contrast.

Colours are CSS custom properties on `:root` in `globals.css`. Change a token
there and it changes everywhere.

### The hero

The probe is deliberately not inside a figure card. It is a transparent canvas
sitting on the hero itself (`.hero-stage`), with the caption as a single line
underneath rather than a boxed note — a bordered plate makes the product look
like an illustration in a manual.

Two things that will bite if you change it:

- `.hero-top` needs `grid-template-columns: minmax(0, 1fr)`. The canvas has an
  `aspect-ratio`, so any `min-height` on it sets an implied minimum *width*, and
  without `minmax(0, …)` that pushes the grid column past the viewport.
- `.hero-fig::before` (the glow) must keep a horizontal inset of `0`. It is no
  longer inside an `overflow: hidden` card, so a negative inset widens the whole
  document. The blur still spreads the glow past the box; blur does not affect
  layout.

### Motion

Everything lives inside `@media (prefers-reduced-motion: no-preference)` and
collapses to the finished state otherwise. Two figures are scroll-driven:

- FIG. 02 is scrubbed by GSAP ScrollTrigger — the probe descends, the older food
  is revealed behind it, and the flagged reading appears last. `VesselScrub`
  tags the figure `js-scrub`, which switches off an equivalent CSS-keyframe
  version that runs when JavaScript does not.
- FIG. 01 auto-rotates, can be dragged, and leans a little toward the pointer.
  The lean is applied to a wrapper group, not the camera, so it does not fight
  the orbit controls; it stands down while dragging and under reduced motion.
  The canvas stops rendering entirely when off-screen.

### A note on the content

The copy states the validation status plainly: impedance response in cooked food
is an untested hypothesis, bench validation is in progress, and the device does
not certify food as safe to eat. Letters of intent are described as non-binding,
and the impact section says outright that none of it is demonstrated yet.
This is deliberate. If you soften it, soften it knowingly — judges check.

FIG. 07 is labelled "Illustrative, not measured data" and FIG. 02 "illustrative
values". They show the mechanism being tested, not results. Do not relabel
either without real data behind it.

# site

The public site of **Cuadra**, my small-business automation brand. A dark WebGL stage: a horizontal, endlessly looping ribbon of
cards (animated pictures, one per example) that bends through space as you scroll. The code, shaders, copy and videos are all
written for this project.

Message of the site: "Cuéntame qué necesitas y lo construyo" (not only "what takes your time": a dashboard, automatic emails or a web page are just as welcome). The cards are examples of what can be built,
with invented data and labeled as such; there is no price list and no service menu.

## Run it

```bash
npm run serve            # http://127.0.0.1:4300/  (?plain shows the no-WebGL list, ?gl forces WebGL under reduced motion, ?water=0 switches the water off)
npm test                 # 11 content/safety tests
npm run browser-test     # 28 real-browser checks (Playwright + software WebGL)
npm run shots            # screenshots into tmp/shots/
npm run posters          # re-render the animated card pictures (posters/*.js, drawn on a canvas, frame by frame)
npm run dist              # build dist/ (only what the public site needs); add `-- --url https://your-site` to make the link-preview addresses absolute
npm run icons             # remake the PNG icons and the social preview image
npm run demos            # copy the three sample apps into demos/ and make the sheet pictures from their screenshots
npm run videos           # re-record the real walk-throughs of the sample apps into media/demo/ (needs the apps served)
```

Static files only, no build step. Libraries are copied into `vendor/` (three.js, GSAP) and the font into `fonts/`,
see `vendor/VENDOR.md`. The page makes no request to any other host (a test checks it and the CSP forbids it).

## Layout

| Piece | Where |
|---|---|
| Content: cards, the "coming" list, tags, contact | `data/samples.json` (single source) |
| DOM: row of cards (layout, hit areas, hidden videos), corner controls, full list, profile and contact sheets | `js/ui.js` |
| WebGL stage: camera where 1 world unit = 1 CSS px at z=0, floor grid | `js/stage.js` |
| The ribbon: one plane per card on its element's rectangle, bent by the vertex shader; labels drawn into a canvas texture | `js/ribbon.js`, `js/shaders.js` |
| Scroll physics: wheel, drag, touch, keys; soft snap to the nearest card; velocity drives the twist | `js/input.js` |
| The black-hole lens of the Profile and Contact sheets: a hole opens in the middle of the scene, a perfectly round hole; around it one smooth pull that fades away on its own (no edge, so no halo) takes the picture from what the hole hides and winds it round the rim in spirals (spaghettification), with the colours pulled slightly apart and nothing painted on top, the rest of the scene recedes; the hole is alive inside (a soft glow and little cells drifting up; warmer on the Contact sheet). Scrolling keeps working with the hole open and the picture bends around it live. Part of the same final pass; sized so it always fits the screen (`--hole` tells the CSS how wide it is). Plain black fade when the pass is unavailable | `js/water.js`, `js/shaders.js`, `wireSheets` in `js/ui.js` |
| The pointer effect (still called water in the code): the scene is rendered to a texture, a height field follows the pointer like a finger dragging a taut cloth (it only spreads and fades, no waves), and a final pass lights the picture by its slope and draws it slightly toward the dent. It idles itself off when the pointer rests and when the machine is too slow | `js/water.js`, `js/shaders.js` |
| Opening an example: the card flattens and grows into a white sheet (its own plane), the others dim, text and pictures arrive, the water keeps running over the pictures. Address `#/ejemplo/<id>`, back button and deep links work, Esc closes, focus is managed | `js/detail.js`, `css/site.css` |
| The sample apps, runnable from the site ("Probar el ejemplo") and the pictures of each sheet | `demos/<id>/` (copies, see `demos/VERSIONS.txt`), `media/detail/`, `tools/sync-demos.mjs` |
| Boot, loader, intro, fallback | `js/main.js` |
| Card pictures: animated posters (each its own palette and motion, the problem written in the picture), rendered to MP4 + WebM + JPG | `posters/*.js`, `tools/render-posters.mjs`, `media/` |
| Real walk-throughs of the sample apps, kept for the detail sheets | `media/demo/`, `tools/record-demos.mjs` |

How the ribbon works: the cards live in a normal DOM row that translates with the scroll; every frame each card's
plane is placed on its element's rectangle and the vertex shader moves each vertex by a function of its world x (a smooth S: the
middle comes toward you, the sides sink away, plus a small diagonal and a light twist of the outer cards with scroll
speed), so neighbouring cards form one continuous bent surface; the fragment shader lights that surface (soft key
light, a glint on the bulge, a shadow in the inward fold). The row loops: cards are wrapped around the centre, so there
is no start and no end. `uP` blends between the flat layout and the
bent ribbon (used later by the open/close transition).

Fallback: with no WebGL, with `prefers-reduced-motion`, or with `?plain`, the same cards are a vertical list with the
real videos.

## Quality levels (js/governor.js)

The site watches its own frame time and, only if the machine cannot keep up, steps down one level at a time and does not
step back up: 0 full, 1 lighter pixels (the picture is drawn at a lower resolution), 2 no ripples (the black-hole lens
still works), 3 the plain list. A machine with 4 cores or fewer, or little memory, starts one level lower. `?quality=N`
forces a level. When nothing moves for a couple of seconds it draws every other frame. A video that cannot load shows its
still frame.

## Publishing

**Live at https://cuadra-mx.netlify.app** (static hosting on Netlify).

```bash
npm run dist -- --url https://cuadra-mx.netlify.app      # writes dist/ (about 16 MB), then upload dist/ to the host
```

`dist/_headers` gives the host its security and cache headers and `dist/404.html` is the page for unknown addresses.
Rebuild with `npm run demos` first if a sample app changed. **When a picture or video changes under the same file name,
bump `mediaVersion` in `data/samples.json`** (the addresses carry `?v=`), otherwise returning visitors keep the old copy
for up to a week.

## Phones

The row moves with a swipe along either axis; the corners respect the notch (safe areas); the detail sheet is one
column; the plain list is the fallback.

## Status

All five stages are done and the site is published: loader, floor, looping bent ribbon of animated posters, scroll, lighting, corner controls,
"Todos" list, plain profile and contact sheets, plain fallback, the water over the whole scene, and opening and closing an
example into its detail sheet, the black-hole Profile and Contact, and opening an example from the "Todos" list. Stage 5 added the quality levels, touch behaviour,
icons, social preview, 404 page, deploy files and accessibility passes.

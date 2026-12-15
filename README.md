# Portfolio renovation

A fresh, responsive redesign of Siyi Zhu’s portfolio.

- [Living specification](SPECIFICATIONS.md): requirements, content inventory, decisions, delivery status, and verification.
- [Project page specification](PROJECT_PAGES.md) covers the reading layout, overview cards, and title entrance.
- Local reference library: `reference/README.md`, with preserved code and the original-project location.
- Local asset inventory: `reference/ASSETS.md`, documenting media available for selective reuse.

The `reference/` folder stays local and is excluded from the GitHub repository. Website assets needed to run the portfolio are included under `assets/`.

## Choose which projects to show

Edit `projects.config.js`. Each of the nine projects has a `visible` toggle:

```js
visible: true   // show this project
visible: false  // hide this project
```

Save the file and refresh the local preview. Redeploy the updated file to apply your selection to the published site. Leave the project IDs and paths unchanged.

The homepage Design and Featured Themes sections are currently hidden with `design: false` and `'featured-themes': false` under `PORTFOLIO_HOME_SECTIONS` in the same file. Set either to `true` to restore its section and navigation link. Individual project visibility is controlled separately.

A hidden project disappears from Research/Design cards, Featured Themes, project-linked News cards, Related Projects, and other links to its page. Empty themes, project sections, related sections, and their navigation entries disappear automatically. Direct visits to a hidden project return to Home. Project files and content stay in the repository for later re-enabling; visibility is applied by the site's JavaScript.

Run `node tests/project-visibility.test.cjs` for configuration/route checks. With the local server running, open `http://127.0.0.1:8000/tests/project-visibility.test.html` for checks against the real page markup and carousel runtimes.

## Local preview

The homepage uses CSS and JavaScript for full-screen sticky blocks, a fixed navigation overlay, and scroll-driven card carousels. Project pages use continuous document flow, responsive grids, and project-specific overlay navigation. The immersive case study's cinematic introduction has its own sticky scroll track. Visual refinement is ongoing.

Adjust `--block-height` and `--transition-height` in `layout.css` to change homepage scroll timing. All project pages use the shared `project-page.js` runtime and `project-page.css` reading layouts. Set `--project-section-space` in `project-page.css` to tune ordinary section spacing. These sections scroll natively without holds, translations or idle snapping; navigation uses their real document positions. The local research/design stylesheets supply existing visual styles; their older JavaScript files are retained as legacy references and are no longer loaded by project pages.

Open `index.html` in a browser, or run from this folder:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit <http://127.0.0.1:8000/>. No install or build is required.

The homepage links to five research pages in `research/` and four design pages in `design/`. All nine use content-sized title, overview, content, and Related Projects sections with page scrolling instead of inner vertical scrollbars. The immersive case study's cinematic introduction retains its full-screen sequence. See the living specification for current measurements, interaction states, and remaining verification.

Run the dependency-free project layout regression checks with `node tests/project-layout.test.cjs` when Node.js is available. These logic checks do not replace browser or device testing.

The homepage and cinematic introduction share `wheel-scroll.js`. Coarse wheel ticks glide for 180ms; fine pixel scrolling stays native. Homepage wheel gestures wait 350ms after the glide before settling toward the next stop in the scroll direction. Ordinary project reading sections use native wheel input and never snap. The cinematic introduction retains its 900vh hold and original scene/media timing within a viewport-plus-hold track. Zoom gestures, horizontal input, nested vertical scrollers, and reduced motion use native scrolling. Run `node tests/wheel-scroll.test.cjs` and `node tests/homepage-startup.test.cjs` for input and homepage regression checks.

Scroll-speed blur is currently `0px`, controlled by `--content-scroll-blur` in `overlay.css`. This applies to homepage/project content and the homepage galaxy layers. Navigation hover and keyboard focus use the separate `--content-overlay-focus-blur` setting.

The homepage measures its viewport before enabling sticky positioning and derives section progress from document scroll offsets. Navigation handlers start before optional card effects; a failed card enhancement falls back to native card scrolling. Overlay blur targets individual homepage sections, leaving the sticky stage unfiltered. Run `node tests/homepage-startup.test.cjs` for startup/navigation checks, and open `tests/project-visibility.test.html` through a local server for browser checks. Native Safari rendering still requires verification after deployment.

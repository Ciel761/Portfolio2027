# Project pages

Last updated: 2026-12-15.

## Reading layout

All five research pages and four design pages share the opening and overview structure below. A project’s overlay navigation links to sections by their HTML IDs.

| Section | Content and behavior |
| --- | --- |
| Opening (`#project-opening`) | Show the project title. A subtitle and byline can add context, such as the year, venue, or authors. Allow long titles and credits to wrap. |
| Overview (`#project-overview`) | Lead with the full-width summary card. Use supporting cards for project-specific details such as methods, roles, or a publication. On the Hypertext page, “Read the publication” opens the paper in a new tab. |
| Case study | Use native document scrolling and let each section grow with its text and media. *Metaverse-Based Workspace for Research* and *Synthesis Infrastructure Foundation* go directly from the overview to related projects. *Beyond Paper and Text* has three cinematic sequences: the introduction after its overview (900vh hold), SenseEER (700vh hold), and Build. Explore. Reconsider. (1200vh hold). |
| Related projects | End with a horizontal carousel of white cards with black titles aligned to the bottom. At rest, cards share a width and stretch to a common height, with enough room for long titles. Corners use 9.5% of the card width, like the homepage Research cards. The existing jelly animation still responds to pointer input. Keep the keyboard controls and dot navigation local to this section. |

Case-study content grids and their contents use zero margins, including paragraphs, lists, captions, and media. Narrative text columns and the *Beyond Paper and Text* Methods content wrapper use zero padding. Cards and media have square corners by default. Grid gaps, section padding, and list indentation provide spacing. Set `--project-content-card-margin` or `--project-content-card-radius` on an individual card when the design calls for an exception. Overview cards retain their rounded corners.

### Cinematic sections

Any section with `data-project-intro` becomes a cinematic sequence with its own sticky track. Set its scroll length with `data-project-hold` (in vh), and give each scene and media item `data-start` and `data-end` as fractions of that length. A page can have several.

Add `data-project-snap` to a cinematic section to make it settle after scrolling. As a trackpad swipe fades out, or 80ms after any other scrolling stops, the page glides for 0.6 to 1.2 seconds to a scene’s resting point: the middle of the scene, or the `data-rest` fractions where its drawing is complete. A long scene can list several, separated by spaces, such as `data-rest="0.36 0.42"`. If you change a scene’s `data-start` or `data-end`, or the timing of its drawing, update its `data-rest` too. A quarter of the way to the next scene carries on in the same direction; less than that settles back. A glide never covers more than one screen; when the next scene is farther, the page settles on the closer resting point. Keep neighboring points as close as the drawings allow, ideally within about 130vh. The glide eases in and out and starts at the page’s current speed, so it continues the reader’s scroll without a pause. Any new input stops it, and it does not run with reduced motion, pinch zoom, a finger on the screen, or before the first and after the last resting point when the reader is leaving. All cinematic sections on *Beyond Paper and Text*, *Sense and Sense-ability*, and *Patterns of Hypertext-Augmented Sensemaking* use it.

The SenseEER section presents the title, the card and physical prototypes, an example statement with its entities colored, a SenseEER diagram that draws itself and zooms out to a network, and the closing design need. The diagram is an inline SVG driven by `--intro-media-progress`. Reduced motion shows it complete and switches to the network in one step. Print omits it.

Build. Explore. Reconsider. has three acts. Each act’s word is a scene with `data-intro-persist`, so it stays in place while the copy beside it changes, including with reduced motion. Build draws a hypothesis and extends it to a theory, Explore shows two crops of `prototype-overview.webp` with a recording of the scale change between them, and Reconsider shows entity merging, a hypothesis that sways when its evidence chain is longer, and a recording of that instability in the prototype. The sway stops with reduced motion and while the section is off screen.

The recordings are `video[data-intro-clip]` elements with a poster and no audio track. `project-page.js` loads them once their section is on screen, restarts each one when its scene arrives, and pauses it when the scene leaves. Reduced motion shows the poster with playback controls, which also appear if the browser blocks autoplay. Print omits them. On landscape screens at least 768px wide, the recordings play as full backgrounds: the scale change covers the screen, and the oscillation extends past the top so its entities stay above the copy. Their masks dim them behind the menu and text. Phones, upright tablets, and reduced motion use a smaller framed version that shows every label.

*Sense and Sense-ability* has three, adapted from the Figma design file “C&C2025”: City of Information (1270vh hold), Rusted Text (870vh), and Unshaped Matter (970vh). Conceptual designs use `concept-block` without `data-project-dark`, which keeps the section white to suit the line art. `concept-art-reveal` uncovers a sequence from left to right on wide screens and pans across it on phones. `concept-art-pan` only pans on phones.

City of Information layers `city-block-*.webp` in an inline SVG (`concept-stack`). Its positions use the coordinates of the 1920×1080 Figma frames, and `--intro-media-progress` drives the stack, the fall, and the rebuild. Its last scene uses `data-intro-arrive`: the script sets `data-arrived` while the scene is current, CSS plays the timed bounce, and only the exit follows the scroll. The screen edge crops the lowest third of `city-overview.webp`, which also covers the overshoot. Unshaped Matter uses `concept-words` for the converging “Walk” and “Talk.” The storyboard links open `city-storyboard.webp`, `rusted-storyboard.webp`, and `unshaped-storyboard.webp`, which come from Figma. The older `city-of-information.webp` and `rusted-text.webp` exports have scenes covering one another, so do not reuse them.

*Patterns of Hypertext-Augmented Sensemaking* has three, adapted from the Figma file “UIST24 Hypertext Patterns Presentation” and the published paper: Hubs (850vh hold), Indices (1050vh), and Incubators (1200vh). Each sequence is followed by a reading section that shares its `data-project-part`, so one menu link covers both and opens the sequence. They use `concept-block` with a purple accent (`hypertext-block`), and `research/hypertext-patterns.css` holds their styles.

The note diagrams are inline SVGs driven by `--intro-media-progress`. Elements with `step` start at `--at` and take `--for`, both as fractions of the scene. Each diagram has a wide and a phone version (`note-diagram-wide`, `note-diagram-phone`), so edit both. Reduced motion shows them complete, and print omits them. The screenshots are crops of the paper’s published figures, where names are already blurred. Do not export the original images from Figma, because the blur there may be a separate layer.

### Shared navigation

The homepage and every project page use the same base sidebar rules in `overlay.css`. On narrow screens, the homepage and ordinary project sections use a top bar with no background color and a 20px backdrop blur. Its text is black over white sections and white over dark ones. On project pages the bar starts with Home, and the section links scroll horizontally beside it, keeping the current one in view. Below 768px, cinematic sections keep the sidebar in its own column, with scene text, media, and ambient quotes laid out beside it. Its inactive links stay at 65% opacity without blur because touch has no hover state.

On desktop, the homepage and every project page blur content as it passes under the top, bottom, and left edges, so the fixed labels stay readable. `edge-blur.css` defines this, and each page needs the `.edge-blur` element directly before `.site-overlay`. `--edge-blur-block` and `--edge-blur-inline` set where the blur reaches zero. Using the menu slides the left blur out to `96vw` and fades in a stronger 10px layer, so content is clearly blurred past the center of the screen and eases to sharp at the right. This replaces the full-page focus blur; hovering the current link or the top and bottom labels does not. Those labels always stay sharp. Phones, short screens, and print do not use it. The homepage adds `edge-blur-home`, which also turns it off wherever its narrow top bar is showing. Its extra `edge-blur-lift` layer turns black News cards gray under the black labels; `layout.js` sets its strength in `--home-edge-lift`.

| Property | Value |
| --- | --- |
| Text size | `clamp(0.875rem, min(1.35vw, 2.4vh), 1.05rem)` |
| Vertical gap | `clamp(0.625rem, 2.4vh, 1.25rem)` |
| Current link | Weight 700, full opacity, same size as inactive links |
| Inactive links while reading | Weight 100, 20% opacity, 0.6px blur |
| Sidebar hover or focus | Clear the fade and blur |

## Overview cards

Project pages use light gray cards with rounded corners, compact bold uppercase headings, and padding that grows from 14 px to 24 px at the default text size.

| Card | Content |
| --- | --- |
| Overview | Present the research question, contribution, and scope of the evidence in a full-width card. |
| My role and supporting cards | Place individual contributions in a concise role card when available. Other cards can give methods, keywords, or outcomes. Keyword cards can omit the title. |
| Publication | End with a compact card showing the conference name and year, followed by “Read the publication” beside a paper icon. |

At 768px and wider, paired supporting cards sit side by side beneath Overview. Rows with a publication use a 2:1 column ratio, and the publication card is capped at 20rem. Below 768px, cards stack in reading order. A project with only a summary uses a single card. Every card enters with the shared grid within the Overview anchor.

- *Sense and Sense-ability* uses Overview, My role, and the ACM Creativity & Cognition 2025 publication. Its byline reads “Siyi Zhu and Joel Chan · 2025.”
- *Beyond Paper and Text* uses Overview, a full-width My role card, a title-free card with “Dissertation project” and “Mixed reality prototype,” and the UIST 2026 Demo publication.

## Title and overview entrance

Every project page uses the coordinated title and overview entrance, including pages configured as hidden. Project visibility is controlled by `projects.config.js`.

| Reader action | Expected result |
| --- | --- |
| Open a project at the top | The main title sits near the bottom of the viewport. Any subtitle and byline are initially transparent. The overview starts below the fold. |
| Scroll down or back up | The main title rises and shrinks. The subtitle and byline fade in below it at a steady size. The overview rises underneath, then the title block scrolls away. Reversing scroll reverses the transition. |
| Follow an Overview link, load `#project-overview`, or return via browser history | Show the requested section or restored reading position immediately. Keyboard focus on a publication link brings the link fully into view. |
| Use reduced motion | Document scrolling alone reveals the overview. All text and links are readable as soon as they enter the viewport. |

### Implementation

1. In `project-page.css`, size the outer `[data-project-opening]` to at least the initial viewport height and align the title at the bottom. Place the authors and project year in a small byline below the subtitle.
2. In the existing scroll renderer, scale the main heading from 100% to 68% over the first 65% of a viewport of scrolling. Fade in the subtitle and byline over the first 24% and move them up together as the heading shrinks. Include wrapped text when measuring the title block at the opening section’s trailing edge.
3. Use the resting position for direct navigation, keyboard focus within the overview and reduced motion. Keep the cards fully opaque. Ordinary sections and links stay accessible in the base markup.
4. Limit the effect to the opening and overview. Preserve downstream section anchors and the immersive project’s cinematic track. In print, let the opening size to its contents and place the overview directly after it.

### Acceptance checks

- Open each project at the top. At 1084 × 768 and on a 390 × 844 phone, the overview starts below the visible screen. Check a short landscape viewport and 200% zoom for clipped titles or credits.
- Scroll slowly, reverse direction, then fling past the overview. Check that the title shrinks while the overview enters and clears its path as more metadata comes into view. Check a summary-only overview, a design page with two supporting cards, and a research page with a publication card.
- Open Hypertext directly at `#project-overview`, activate the publication link with the keyboard, and return to the project tab. The paper should open separately and the project should retain its reading position.
- Check a later section link, Back and Forward, orientation changes, reduced motion and print. On *Beyond Paper and Text*, scroll through the overview into the cinematic sequence and back again.
- Verify the active sidebar item keeps the same font size and that inactive items clear on hover and focus. Check light and dark sections.
- Check related cards with both short and long titles. Verify equal resting dimensions, bottom alignment, pointer-driven jelly motion, and carousel controls.

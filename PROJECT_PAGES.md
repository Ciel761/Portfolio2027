# Project pages

## Reading layout

All five research pages and four design pages share the opening and overview structure below. A project’s overlay navigation links to sections by their HTML IDs.

| Section | Content and behavior |
| --- | --- |
| Opening (`#project-opening`) | Show the project title. A subtitle and byline can add context, such as the year, venue, or authors. Allow long titles and credits to wrap. |
| Overview (`#project-overview`) | Lead with the full-width summary card. Use supporting cards for project-specific details such as methods, roles, or a publication. On the Hypertext page, “Read the publication” opens the paper in a new tab. |
| Case study | Let each section grow with its text and media. *Metaverse-based Workspace for Research* and *Synthesis Infrastructure Foundation* go directly from the overview to related projects. *Beyond Paper and Text* has a separate cinematic sequence after its overview. |
| Related projects | End with equal-width, equal-height white cards with black titles aligned to the bottom. Keep the carousel’s controls local to this section. |

Case-study content grids and their contents use zero margins, including paragraphs, lists, captions, and media. Narrative text columns also use zero padding. Cards and media have square corners by default. Grid gaps and section padding provide spacing. Set `--project-content-card-margin` or `--project-content-card-radius` on an individual card when the design calls for an exception. Overview cards retain their rounded corners.

The homepage and project sidebars share compact type that responds to viewport width and height. The current link uses bold weight at the same size as the other links. Inactive links use a light blur, and the navigation clears when hovered or focused. On narrow screens, ordinary project sections use a horizontally scrolling bottom bar.

## Overview cards

Project pages use light gray cards with rounded corners, compact bold uppercase headings, and padding that grows from 14 px to 24 px at the default text size.

| Card | Content |
| --- | --- |
| Overview | Present the research question, contribution, and scope of the evidence in a full-width card. |
| Supporting cards | Use the available project content, such as individual contributions, methods, or the project outcome. |
| Publication | End with a compact card showing the conference name and year, followed by “Read the publication” beside a paper icon. |

On wider screens, supporting cards sit side by side beneath Overview. A publication card uses the narrower column. On narrow screens, the cards stack in reading order. A project with only a summary uses a single card. Every card enters with the shared grid within the Overview anchor.

## Title and overview entrance

Every project page uses the coordinated title and overview entrance, including pages configured as hidden. Project visibility is controlled by `projects.config.js`.

| Reader action | Expected result |
| --- | --- |
| Open a project at the top | The main title sits near the bottom of the viewport. Any subtitle and byline are initially transparent. The overview starts below the fold. |
| Scroll down or back up | The main title rises and shrinks. The subtitle and byline fade in below it at a steady size. The overview rises underneath, then the title block scrolls away. Reversing scroll reverses the transition. |
| Follow an Overview link, load `#project-overview`, or return via browser history | Show the requested section or restored reading position immediately. Keyboard focus on a publication link brings the link fully into view. |
| Use reduced motion | Document scrolling alone reveals the overview. All text and links are readable as soon as they enter the viewport. |

### Implementation

1. In `project-page.css`, size the outer `[data-project-opening]` to at least the initial viewport height and align the title at the bottom, above the mobile navigation. Place the authors and project year in a small byline below the subtitle.
2. In the existing scroll renderer, scale the main heading from 100% to 68% over the first 65% of a viewport of scrolling and fade in the subtitle over the first 24%. Move the subtitle up as the heading shrinks to maintain the gap between them. Measure the wrapped subtitle as part of the title block when releasing it at the opening section’s trailing edge.
3. Use the resting position for direct navigation, keyboard focus within the overview and reduced motion. Keep the cards fully opaque. Ordinary sections and links stay accessible in the base markup.
4. Limit the effect to the opening and overview. Preserve downstream section anchors and the immersive project’s cinematic track. In print, let the opening size to its contents and place the overview directly after it.

### Acceptance checks

- Open each project at the top. At 1084 × 768 and on a 390 × 844 phone, the overview starts below the visible screen. Check a short landscape viewport and 200% zoom for clipped titles or credits.
- Scroll slowly, reverse direction, then fling past the overview. Check that the title shrinks while the overview enters and clears its path as more metadata comes into view. Check a summary-only overview, a design page with two supporting cards, and a research page with a publication card.
- Open Hypertext directly at `#project-overview`, activate the publication link with the keyboard, and return to the project tab. The paper should open separately and the project should retain its reading position.
- Check a later section link, Back and Forward, orientation changes, reduced motion and print. On *Beyond Paper and Text*, scroll through the overview into the cinematic sequence and back again.

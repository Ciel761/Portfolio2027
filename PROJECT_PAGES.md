# Project pages

## Reading layout

All five research pages and four design pages share the opening and overview structure below. A project’s overlay navigation links to sections by their HTML IDs.

| Section | Content and behavior |
| --- | --- |
| Opening (`#project-opening`) | Show the project title and its identifying details, such as year, venue and authors. Allow long titles and credits to wrap. |
| Overview (`#project-overview`) | Lead with the summary. Use the remaining cells for project-specific details such as participants, collaborators or a publication. On narrow screens the summary spans the grid. On the Hypertext page, “Read the publication” opens the paper in a new tab. |
| Case study | Let each section grow with its text and media. *Metaverse-based Workspace for Research* and *Synthesis Infrastructure Foundation* go directly from the overview to related projects. *Beyond Paper and Text* has a separate cinematic sequence after its overview. |
| Related projects | End with links to other projects. Keep the carousel’s controls local to this section. |

## Overview entrance pilot

*Sense and Sense-ability* is the pilot for the overview entrance. On this page, the reader’s first downward scroll brings the overview up from below the opening. The other project pages can still show the title and overview together on arrival.

| Reader action | Expected result |
| --- | --- |
| Open a project at the top | The title, year and credits occupy the opening. The overview begins below the fold. If the opening copy needs more than one screen, it grows to fit. |
| Scroll down or back up | The opening leaves with the document. The overview rises into view as one group. Pausing or reversing the scroll immediately pauses or reverses the entrance. |
| Follow an Overview link, load `#project-overview`, or return via browser history | Show the requested section or restored reading position immediately. Keyboard focus on a publication link brings the link fully into view. |
| Use reduced motion | Document scrolling alone reveals the overview. All text and links are readable as soon as they enter the viewport. |

### Implementation and rollout

1. In `project-page.css`, size the outer `[data-project-opening]` to at least the initial viewport height, including its padding. Use a viewport-height fallback and account for mobile browser chrome. Keep the title’s current alignment and let the opening grow at large text sizes.
2. Keep `#project-overview` in document flow as the scroll and navigation target. Translate only its inner `.project-overview-grid` from 24 px below its resting position on desktop, or 12 px on mobile, to zero as the grid enters the bottom quarter of the viewport. Compute its resting position from the section and the grid’s layout offset in the existing scroll renderer. Native scrolling supplies the rest of the movement.
3. Use the resting position for direct navigation, keyboard focus within the overview and reduced motion. Keep the content fully opaque throughout. The base markup and styles should expose ordinary sections and links even if scripting is unavailable. Several current sections start with `inert` and `aria-hidden` until startup, so address those defaults when implementing the entrance.
4. Limit the effect to the opening and overview. Preserve downstream section anchors and the immersive project’s cinematic track. In print, let the opening size to its contents and place the overview directly after it.
5. Review the pilot before enabling `data-project-overview-entrance` on additional pages. When enabling a page, give its ordinary sections the same continuous layout and accessible markup at load.

### Acceptance checks

- Open each project at the top. At 1084 × 768 and on a 390 × 844 phone, the overview starts below the visible screen. Check a short landscape viewport and 200% zoom for clipped titles or credits.
- Scroll slowly, reverse direction, then fling past the overview. The grid should move together with the document and settle before sustained reading. Check both a summary-only overview and the Hypertext page’s three-column overview.
- Open Hypertext directly at `#project-overview`, activate the publication link with the keyboard, and return to the project tab. The paper should open separately and the project should retain its reading position.
- Check a later section link, Back and Forward, orientation changes, reduced motion and print. On *Beyond Paper and Text*, scroll through the overview into the cinematic sequence and back again.

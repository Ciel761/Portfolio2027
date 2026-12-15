# Project pages

## Reading layout

All five research pages and four design pages share the opening and overview structure below. A project’s overlay navigation links to sections by their HTML IDs.

| Section | Content and behavior |
| --- | --- |
| Opening (`#project-opening`) | Show the project title and its identifying details, such as year, venue and authors. Allow long titles and credits to wrap. |
| Overview (`#project-overview`) | Lead with the summary. Use the remaining cells for project-specific details such as participants, collaborators or a publication. On narrow screens the summary spans the grid. On the Hypertext page, “Read the publication” opens the paper in a new tab. |
| Case study | Let each section grow with its text and media. *Metaverse-based Workspace for Research* and *Synthesis Infrastructure Foundation* go directly from the overview to related projects. *Beyond Paper and Text* has a separate cinematic sequence after its overview. |
| Related projects | End with links to other projects. Keep the carousel’s controls local to this section. |

## Proposed overview cards

*Sense and Sense-ability* previews the card treatment with light gray backgrounds, rounded corners, and padding that grows from 14 px to 24 px at the default text size. The card arrangement below is proposed.

| Card | Content |
| --- | --- |
| Project summary | Keep the venue, format, and authors above the research summary and “My role.” Give this card the most reading space. |
| Research at a glance | Group the three counts with their labels so readers can scan the scope of the work. |
| Publication | Make the card a link with a paper icon and the label “Read the publication.” Give the link a visible keyboard focus state. |

On wider screens, place the summary at left and stack the counts and publication at right, with both columns aligned at the top. On narrow screens, stack the three cards in reading order. Let each card grow with its text. Keep the cards inside the existing overview grid so they enter together during scroll and retain the same Overview anchor. Keep the layout usable for projects with only a summary or with different supporting details.

## Overview entrance pilot

*Sense and Sense-ability* is the pilot for a coordinated title and overview entrance. It pairs a bottom-aligned opening title with an overview that rises into view as the title shrinks.

| Reader action | Expected result |
| --- | --- |
| Open the pilot at the top | The main title sits near the bottom of the viewport. The subtitle is initially transparent. The year, credits and overview content begin below the fold. |
| Scroll down or back up | The main title rises and shrinks. The subtitle fades in directly below it and moves with it at a steady size. The overview rises underneath, then the title and subtitle scroll away together. Reversing scroll reverses the transition. |
| Follow an Overview link, load `#project-overview`, or return via browser history | Show the requested section or restored reading position immediately. Keyboard focus on a publication link brings the link fully into view. |
| Use reduced motion | Document scrolling alone reveals the overview. All text and links are readable as soon as they enter the viewport. |

### Implementation and rollout

1. In `project-page.css`, size the outer `[data-project-opening]` to at least the initial viewport height and align the title at the bottom, above the mobile navigation. Keep the year and credits in the overview.
2. In the existing scroll renderer, scale the main heading from 100% to 68% over the first 65% of a viewport of scrolling and fade in the subtitle over the first 24%. Move the subtitle up as the heading shrinks to maintain the gap between them. Measure the wrapped subtitle as part of the title block when releasing it at the opening section’s trailing edge.
3. Use the resting position for direct navigation, keyboard focus within the overview and reduced motion. Keep the content fully opaque throughout. The base markup and styles should expose ordinary sections and links even if scripting is unavailable. Several current sections start with `inert` and `aria-hidden` until startup, so address those defaults when implementing the entrance.
4. Limit the effect to the opening and overview. Preserve downstream section anchors and the immersive project’s cinematic track. In print, let the opening size to its contents and place the overview directly after it.
5. Review the pilot before enabling `data-project-overview-entrance` on additional pages. When enabling a page, give its ordinary sections the same continuous layout and accessible markup at load.

### Acceptance checks

- Open each project at the top. At 1084 × 768 and on a 390 × 844 phone, the overview starts below the visible screen. Check a short landscape viewport and 200% zoom for clipped titles or credits.
- Scroll slowly, reverse direction, then fling past the overview. Check that the title shrinks while the overview enters and clears its path as more metadata comes into view. During rollout, check both a summary-only overview and the Hypertext page’s three-column overview.
- Open Hypertext directly at `#project-overview`, activate the publication link with the keyboard, and return to the project tab. The paper should open separately and the project should retain its reading position.
- Check a later section link, Back and Forward, orientation changes, reduced motion and print. On *Beyond Paper and Text*, scroll through the overview into the cinematic sequence and back again.

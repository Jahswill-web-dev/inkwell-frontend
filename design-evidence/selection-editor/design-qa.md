# Article selection editor

Implemented against the approved `editor-current-look-v3.png` mockup and the supplied screenshot of the existing consultant article screen. The existing article shell remains authoritative for typography, navigation, document width, and spacing.

## Visual review

Desktop captures use a 1350 × 900 CSS viewport at device scale 1. Mobile captures use the Playwright Pixel 5 viewport (393 × 851 CSS pixels, device scale 2.75). Full-page captures include content below the viewport; mobile PNGs therefore have a higher pixel density. The generated visual reference is scaled to the desktop capture width in `comparison-current-look.png`; its original viewport is different, so the comparison is for design fidelity rather than pixel equality.

Reviewed typography, layout, colors, icons, and copy. Existing Newsreader/Manrope typography, navy/crimson/paper tokens, article column, navigation, details, export, and Markdown controls remain intact. Phosphor icons are reused; no generated bitmap is embedded in the application.

The first implementation capture showed the popover overlapping the selected passage. Placement was revised to use the selected paragraph's lower boundary, measure the actual popover height, and choose space above or below. Subsequent desktop captures show the selected passage and the paragraph unobscured. Mobile uses a bounded bottom panel. Only one selection surface is open at a time, keeping the formatting toolbar hidden while the AI popover is open. The test account's existing owner-only Generation performance link and the Next.js development indicator are not additions to this feature.

Evidence:

- `implemented-selection-chromium.png`: desktop selection toolbar.
- `implemented-request-chromium.png`: desktop request popover.
- `implemented-suggestion-chromium.png`: desktop approval state.
- Corresponding `*-mobile-chromium.png` files: mobile states.
- `comparison-current-look.png`: reference and final implementation side by side.

No remaining actionable P0/P1/P2 visual findings in the reviewed states. The mockup depicts a toolbar and popover simultaneously; showing one at a time is intentional to follow the user's request for a minimal interface. Existing navigation and document typography are retained rather than rescaled to the generated image.

## Behavior and validation

Selection formatting, underline, color, links, headings, saving/reloading, questions, AI replacements, discard, undo, ranges spanning sections, and failed approval preserving the original are covered in `e2e/selection-editor.spec.ts` on desktop and mobile. Existing full-article approval, rejection, export, and change comparison are covered in `e2e/consultant.spec.ts` with the intermediate review step removed.

Frontend unit tests cover direct review, DELETE forwarding, request recovery, preserving failed approvals, formatting exports, and review rendering. Backend unit tests cover exact ranges, repeated text, linked text, paragraph/section boundaries, UTF-16 emoji offsets, invalid ranges, and read-only AI responses. PostgreSQL integration tests exercise ownership, draft versions, provider failure, full-article request/review behavior, and preservation of manual edits.

Provider calls are mocked in automated verification; no live paid model call or user article was used. The frontend and backend changes have not been deployed.

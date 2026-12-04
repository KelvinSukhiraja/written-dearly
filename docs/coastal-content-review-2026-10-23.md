# Invitation content simulation — 23 October 2026

Owner requested populated invitation content matching the supplied Figma for review. The linked node 18:80 is the hero date; inspected its parent hero 17:43 through Figma MCP. Reused the existing complete Coastal reference and supplied assets rather than changing production styling.

Local review: http://localhost:3000/dev/coastal/content

Owner requested hiding the scrollbars: development review and invitation preview now hide their scrollbar tracks while retaining native scrolling, including the compact opening's overflow. Production invitation styles are unchanged.

Hero date correction: the date inherited the invitation's brown text color. Set `.coastal-date` explicitly to Figma node 18:80's cream `#eae2d9`, matching the text over the darker sand. This scoped renderer correction applies to both reference and production previews; local only.

Gallery heading alignment: browser inspection confirmed both the hero and “A moment, forever.” use Awesome Serif at weight 400. The viewer's smaller sentence-case treatment made it look different. Aligned the viewer heading with the invitation's uppercase titles and 0.05em letter spacing, retaining its compact 28px/25px sizes. Local only.

The isolated development page provides a sample input inventory, 402×874 / 390×844 / 320×568 frames, restart, full-screen link and reference/production comparison. Names, descriptions, 7 February 2027 date, three events, original imagery and all ten gallery photos come from the existing design fixture. Public wishes are fictional and the gift account is explicitly a dummy. The reference RSVP submits locally and displays confirmation that nothing was sent.

Added `/dev/coastal?mode=content` to show all ten photos through the current production renderer without reference overrides. The existing three-photo preview, empty and original reference routes remain intact. Full-name overrides, illustrated dress-code block, per-event RSVP, public wishes and bank account card remain reference-only. Production photo crops also differ. This is a populated review simulation, not a claim of pixel-perfect production parity.

Verification: headless Edge checks pass populated date, ten photos, local RSVP confirmation, reference-only section separation, no horizontal overflow at three phone widths and in the mobile review wrapper, no failed completed images and no page errors. Desktop and 402px screenshots visually inspected. Evidence and browser runner: `design-review/coastal-content/`. TypeScript passes. No hosted writes, delivery, deployment or production renderer changes.

Next: owner reviews the local preview and supplies section/screen-size pointers. Preserve existing unrelated work. Notion second brain records the requirement.

## Account invitation populated — 23 October 2026

With the owner's explicit instruction and signed-in browser session, updated their existing published Coastal invitation through the normal editor. Saved uppercase cover names, corrected the main wedding date from 6 to 7 February 2027, corrected the Catholic venue/address split, added Padma map links for the other two events, and populated main venue/address. Retained existing event IDs, times, descriptions, music, story and guest settings. Uploaded web-optimized copies of the existing Figma cover, two portraits, opening photograph and ten gallery photos in reference order. Existing storage objects were retained; the gallery selection was replaced, not the underlying files deleted.

Editor confirms all changes saved. Saved owner preview at `/preview/invite-691ff62d7d` verifies 7 FEBRUARY 2027, both couple descriptions, three event locations and all ten photo controls; phone preview checked. No RSVP submitted. Screenshot: `design-review/coastal-content/account-invitation-saved.png`. Public wishes, dummy bank account, reference full-name overrides and reference-only per-event RSVP were not copied. This was a live content save through the account, not a schema change or application deployment. The local date-color/gallery-heading CSS corrections have not been deployed.

## Supplied original photographs

Owner supplied 14 JPEG originals in `C:/Users/USER/Downloads/Prewed Pics for Digital Inv-20261023T034949Z-1-001/Prewed Pics for Digital Inv/` for use if needed. Existing local Figma exports already cover the preview photos. Visually checked DSC08697 against cover.png: same photograph, but the Figma export has an extended/reframed sky composition. Preserve the export for reference fidelity rather than replacing it with the differently framed original. DSC07876 is a separate portrait composition and does not match the current opening-photo.png.

Filename correspondence: groom TRE04226; bride TRE04278; gallery in existing order TRE04884, DSC08928, TRE04209, TRE05124, DSC08535, DSC09152, TRE05415, DSC09106 copy, TRE04310, DSC08166. The opening export is the same file content as the DSC08166 gallery export (verified SHA-256 below in this checkpoint). Originals remain in the supplied folder; no source files, live media or preview assets were replaced.

# Brand and usability refresh — 2 December 2026

Owner asked for a review of the website and design improvements. Local implementation only: not committed, not deployed, no schema, auth or delivery changes. Invitation templates (Classic, Coastal) are unchanged.

## What the review found

- Landing: value statement and signup action were below the first screen at 1440×900; supporting text was 7–10px; no real invitation was shown.
- The product used the C/M monogram, which belongs to one couple's wedding, as its logo and favicon. The supplied Written Dearly logos in `public/logo` were unused.
- Landing (paper/olive/Awesome Serif) and sign-in/workspace (blue-grey/Georgia) looked like two products.
- Workspace: supporting text rendered at about 8px under the 0.7 desktop zoom; primary buttons resembled disabled ones; RSVP states were not colour-distinguished; the sticky phone header took about 133px.

## Direction

Supplied wordmark and W mark. Palette from the logo and the owner's Palette moodboard: oxblood #4a1b19, olive #5f512b, mauve-grey text #675558, blush #e6b9a4, paper #efece1. The moodboard images are references only and are not in the repository; `public/brand/tulip-emboss.svg` is an original drawing. Awesome Serif (via `src/lib/fonts.ts`) for display text, system sans for interface text.

## Changes

- Landing: title, promise and action fit the first screen; wax seal with the W; both real designs shown in phones with fictional names and non-customer photos; three-step "How it works"; embossed oxblood closing. Supporting text is 13px or larger.
- Sign-in/sign-up: same brand, photo panel, visible password rule. Auth behaviour unchanged.
- Workspace: near-white canvas and 0.7 zoom kept (owner decisions), with larger text inside that scale and a wider content area. Solid primary buttons, distinct RSVP badges, current/complete setup steps, wedding countdown, replies progress, first-guest button, pagination shown only above 25 results, real design previews in the picker, bottom tab bar below 1024px.
- Setup step 3 now completes when the invitation is published and at least one guest is marked sent; step 4 when someone has checked in.
- Branded not-found and error pages. Error "Try again" now uses Next's `retry`, which refetches the page.
- Favicon and app icons regenerated from the W by `scripts/generate-brand-icons.mjs`.

## Verification

Production build, TypeScript, ESLint (0 errors, existing image warnings) and 17 unit tests pass. Edge checks pass for auth layout/height, guest workflow and simple flow; the auth script's old "two C/M marks" assertion was updated to the new logo. Screens reviewed at 1440 and 390px, with spot checks at 320, 768, 1024, 1366 and 1920px. Workspace checks used fictional fixtures. Signed-in pages with live data, real phones, and the settings, seating, messages and email pages were not visually checked.

## Palette confirmed by the owner — 2 December 2026

The Palette folder is the website's colour palette. Shared tokens live in `src/app/globals.css` (`--wd-*`): oxblood #4b1b1a, olive #5f512b, mauve #7e686b, paper #eae6db (the card's own values), plus blush, olive cloth and darker mauve for small text derived from the images. This supersedes the hex values under Direction. Burgundy title, olive "How it works" section, mauve accents, embossed burgundy sign-in and countdown panels. The workspace canvas stays light, as the owner asked in October. Invitation templates keep their own palettes.

## Logo-led identity and rebuilt invitation form — 2 December 2026

Owner feedback: duplicated dress code, nicknames versus full names, weak form UX (gallery could only move earlier, cover slider did nothing), cover before profile, and a website that should look like the supplied logo and the Palette images. Supersedes the Awesome Serif typography and lighter-sidebar notes above. Local only; nothing committed or deployed; no schema change.

- **Typeface:** "Written Dearly Display" (`src/fonts`), built by `scripts/build-display-font.py`. The logo's ten letters are traced; the rest follow its measurements. Capitals only: `W` is the looped W, `w` the plain one. Latin accents included; other scripts fall back to the system font. Body text stays in the system sans.
- **Artwork:** original lilies, leaves and curtain from `scripts/build-brand-art.py`. Reference images are not in the repository.
- **Data (existing theme JSON):** `bride_full_name`, `groom_full_name` (blank falls back to the cover name), `cover_x`, `cover_zoom` beside `cover_position`. `bride_name`/`groom_name` are the cover names.
- **Dress code:** one place for the whole wedding. Per-event values are no longer read or shown; they seed the section when it is empty, and are dropped on the next save. The Classic design now shows this section too. A cleared note stays cleared.
- **Cover:** one framing rule (`src/lib/invitations/cover.ts`) for the editor and both designs. The old slider only moved vertically, which does nothing for portrait photos. Coastal no longer opens at a hidden 120% zoom, so its covers show slightly more of the photo than before.
- **Form:** Cover, Couple, Events, Story, Gallery, Music, Dress code, Gifts, Guest information, Footer, Publish & RSVP. Reorderable cards, undo for removals, warnings for unnamed items that would not be saved, gallery drag plus earlier/later buttons.
- Coastal crest (`coastal-crest.tsx`): each couple's own initials, groom first as on the cover. Initials C then M keep the original interlocked artwork; no names shows no crest. Review at `/dev/coastal/crest`.

Verification: build, TypeScript, ESLint (0 errors), 17 unit tests, event/theme save checks, auth, guest and simple-flow browser checks, and the new `scripts/verify-editor-form.mjs` pass. Fictional data only: uploads, hosted saving, real phones and the owner's live invitation were not tested.

Hero motion restored at the owner's request (3 December 2026): the original tilted line rise, 3D seal spin, and opposing word drift with the seal turning on scroll, alongside the new flowers.

"From first word to first dance" now shows the owner's eight-step process with line icons on paper (`process-steps.tsx`), replacing the three olive steps. Step 4, "Complete payment", follows the owner's reference; the product has no payment step yet.

The eight steps are now joined by one line of ink, written as the page scrolls (`process-steps.tsx`): cursive loops echo the wordmark, rows continue off the page edge, and the line ends in a heart. Icons become burgundy seals with a small movement when the ink arrives. Text is always visible; reduced motion shows the finished drawing.

## Second hero for review — 3 December 2026

Owner prefers the original hero font and an embossed background, wants it animated, and wants to see it first with the option to switch back. Both heroes are kept. `src/lib/landing-hero.ts` sets the public one ("blooms" for now); compare at `/dev/hero`.

"embossed": the original Awesome Serif title over an original tulip relief (`scripts/build-emboss.py`), lit by a small WebGL shader (`embossed-paper.tsx`). The pattern presses up from the stems, light drifts across it, and the pointer carries a lamp. It pauses when out of view. Without WebGL or with reduced motion, a still of the same relief is shown. The title motion is shared by both. Awaiting the owner's choice.

Header (4 December 2026): the owner disliked the solid band. Navigation now sits directly on the artwork with the links gathered around a larger logo. The lilies hero keeps its band below 1101px, where flowers reach the links.

## One card, opened and closed — 4 December 2026

The owner liked the embossed hero but found the moves between sections awkward: a flat illustrated room, then plain paper, then burgundy. The embossed page (`letter-landing.tsx`) is now a single object. Scrolling releases the wax and the cover opens down the middle on "Wait until they open it"; the letter and the eight steps continue on the same ivory paper (a blind-embossed version of the relief); the cover then folds shut over the page, signed "Yours, dearly" and sealed again.

- Two materials only, and one editorial serif for the page's headings. The logo typeface stays for the logo.
- The fold is drawn in the relief shader and the lettering turns with CSS 3D using the same perspective (`foldDepth`).
- Without WebGL the panels fold with a still image. Reduced motion lays the same content out as ordinary pages.
- `src/lib/landing-hero.ts` is now "embossed", so this is the local homepage. The lilies page is kept unchanged as `studio-landing.tsx`; set "blooms" to return to it.
- The wax sits on the join, so "Love" and "of" are balanced around it rather than centred as a line.

The owner rejected the opening-card page the same day: an invitation template already uses that concept. The homepage setting is back to "blooms" while a new direction is agreed. Heavy work now needs a yes first.

## Calm page after the embossed hero — 4 December 2026

Chosen by the owner from three options: keep the embossed hero as it was, then plain cream sections in the same serif with soft fades, and a quiet embossed burgundy ending (`calm-landing.tsx`). The opening-card page is archived in `design-review/landing-opening-card-2026-12-04`. Preview at `/dev/hero`; the public setting stays "blooms" until the owner says to switch.

## Through the archway — 4 December 2026

Owner's choice from three options, after rejecting the gradients and asking for the curtains back. The embossed hero wall continues down to an arched doorway pressed from the same sheet. Olive velvet curtains part, the view moves through the arch, and the cream "Wait until they open it" section is the room behind it (`embossed-wall.tsx`, `calm-landing.tsx`). Wall, frame, curtains and tassels are drawn in one shader; the opening is transparent. The rest is plain cream, and the burgundy ending is uncovered with a light parallax and a clean edge. No gradients between sections.

Without WebGL or with reduced motion the sections are stacked normally, without the doorway. Preview at `/dev/hero`; the public setting is still "blooms".

Footer (4 December 2026): the dark strip is gone. The ending carries a footer that mirrors the header, directly on the embossed paper. Also fixed a name clash that ran the hero seal intro on the eight step icons.

## The beach and a normal footer — 4 December 2026

At the owner's request, "Wait until they open it" and "Some days deserve" are now one section: the arch opens onto the owner's beach photograph, with "Your digital invitation, written dearly." on the left and one tilted phone on the right. The phone shows its cover, then its invitation scrolls as the page scrolls. The steps page slides over the pinned photograph.

- `public/landing-index/shoreline.webp` is the supplied photograph. `invitation-scroll.webp` is a capture of the Coastal template with fictional names, parents, venues and date.
- "Yours, dearly" is replaced by a plain olive footer, three quarters of the screen high, with no embossing.
- With reduced motion or without WebGL the sections stack and the phone stays on its cover.
- Preview at `/dev/hero`; the public setting is still "blooms".

## Sign up and log in rebuilt — 4 December 2026

The owner asked for the sign-up page to be redone entirely. It now uses the landing page's doorway: embossed wall, velvet curtains and the beach beside a plain paper form in the editorial serif. On phones and upright tablets the paper itself is the arch. Log in shares it.

- `public/brand/doorway.webp` is a still of the `EmbossedWall` shader (pan 1, part 1) over `shoreline.webp`, so these pages run no WebGL.
- Added: show/hide password, and typed values are kept after an error.
- When Supabase requires email confirmation, `signUp` now returns `ok: true` and the form shows "Check your email". It used to appear as a red error naming Supabase. Authentication itself is unchanged.
- The wall shader no longer leaves a bright hairline between the frame and the curtains.
- Checked with `scripts/verify-auth-design-browser.mjs`; a real account was not created.

## Dashboard sidebar rebuilt — 4 December 2026

The owner disliked the burgundy sidebar, and "Additional tools" most of all. It is now a paper sidebar (`sidebar.tsx`, `sidebar.module.css`): logo, an embossed arch with the couple's names and date, one list of five sections, and sign out at the foot. The current section is a tab cut from the page beside it.

- "Additional tools" is gone. Seating, messages and email are tabs on Guests (`guest-sections.tsx`); their addresses are unchanged. Their page titles are now plain.
- The sidebar is drawn at full size although the workspace is zoomed to 70%, so it is 236px wide.
- Phones: names in the header, five sections in the bottom bar, and sign out at the end of Settings. The "More" menu is gone.

## Embossed page is the homepage — 7 December 2026

At the owner's request, `src/lib/landing-hero.ts` is now "embossed". The lilies page is kept; set "blooms" to return to it. The beach photograph now loads straight away, as Next.js recommended.

## Olive sidebar — 7 December 2026

The owner still disliked the paper sidebar and chose the recommended direction: a deep olive panel, the colour of the landing page's footer and curtains. The couple's names and date sit at the top in the editorial serif (the burgundy arch is gone); the links are cream with icons, and the current section is a cream pill. The phone header and tab bar use the same olive.

## 8 December 2026 — Wishes, seating, QR choice and guest flow

- **Wishes:** one Wishes tab (replaces Messages) shows public wishes with Show/Hide, plus older private RSVP messages. The duplicate box in the Invitation editor is gone.
- **Seating:** marked "Soon" in the Guests tabs; the page is a friendly coming-soon card.
- **QR check-in choice:** stored as `theme.checkin` (`"qr" | "none" | ""`), so no database change. Asked on Home until answered; changeable in Settings, on the Check-in page and in the editor (Publish & RSVP → Check-in). When off: no pass on invitations (classic and coastal), no pass wording in emails, no Wedding-day QR tab in the Invite window, no Check-in nav item or checked-in metric. An editor opened before the choice keeps the saved choice (`mergeInvitationTheme`).
- **Guest import:** a two-step window. Step 1 gives a downloadable example, a column table in plain words, and a file picker or drop zone. Step 2 checks every row (`checkGuestCsv`), lists rows that will be left out with reasons, flags possible duplicates by WhatsApp number (skipped by default) and imports the rest. Common column names such as "Full name", "WhatsApp" and "people" are accepted. `parseGuestCsv` keeps its strict behaviour for existing callers and tests.
- **Guests page:** progress strip (Add guests → Send invitations → Collect replies) with shortcuts to the not-sent and awaiting lists; a one-line toolbar with search, reply chips with counts, a sent filter and sort; rows with Sent / Not sent yet pills, people invited and coming, and Send / Edit buttons; a two-way empty state.
- **Invite window:** three numbered steps: who can open it, check the message (with restore), send it; then mark as sent. The Business API sits behind an "Advanced" link.
- **QR choice at publish (follow-up):** the editor's Publish & RSVP step now asks "How will guests arrive?" with the same two cards, listed as a third item to finish before publishing. The publish switch stays locked until a choice is made, and the server refuses a first publish without one. Invitations already live are not blocked. The old Check-in toggle in that step is gone. Home still shows the question until it is answered; Settings can change it later.
- **Import window size:** the Import guests window is wider and taller on desktop (`Dialog` takes an optional `className`).
- **QR choice, final placement:** asked once, in the Publish step (required for a first publish). Home no longer shows a question card. Until the couple decides, Home's last step reads "Choose QR check-in or a simple RSVP when you publish" and links to the Publish step, and the checked-in figures are hidden. Settings and the Check-in page can change it later. Invitations published before this existed count as QR on, and Settings now shows them that way.
- **Speed:** `requireCouple` and `requireInvitation` are wrapped in React `cache`, so a dashboard page asks for the user, profile and invitation once per request instead of up to three times. Home goes from about 10 database calls in a row to about 4. The Guests page loads the list and runs its setup check at the same time. All `backdrop-filter` blurs (editor save bar, pop-up backdrops) are replaced with solid colours to keep scrolling smooth.

## Forgotten passwords — 9 December 2026

Couples can now reset their own password. The login page has a "Forgot password?" link to `/forgot-password`, which sends a Supabase reset email. The reply is the same whether or not the email has an account. The link returns through `/auth/callback?next=/reset-password`, where they choose a new password and go straight to the dashboard. An expired or reused link goes back to the form with an explanation.

- Links only work in the browser where they were requested (Supabase's secure code check).
- Production needs `https://written-dearly.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback` for development) in Supabase → Authentication → URL Configuration → Redirect URLs.
- Emails come from Supabase's built-in sender, which allows only a few per hour. Moving to our own sender is a delivery change and needs the owner's approval.

## Calla lily hero and agency-style calls to action — 10 December 2026

The owner's partner disliked the embossed tulip wallpaper. The hero wall is now plain burgundy card, still lit by the slow light band and pointer lamp, and the curtained arch journey is unchanged. Four small calla lily corner sprays from the owner's art nouveau set (`WD_FlowersAsset` 01, 03, 07, 09, rasterised to `public/landing-index/lilies/*.webp`, about 37 KB each) frame the title. They grow in on load, sway very slightly and leave with the wall on scroll. Phones show only the top pair. The tulip relief image is no longer loaded.

The buttons are a hairline pill with small spaced capitals and the arrow in its own disc (cream and solid in the footer). Under the title, between the lilies: a small "Digital wedding invitations" label with a serif line and a short sentence on the left, a scroll cue in the middle (desktop only), and on the right a round button whose ring of text ("Create your invitation") turns slowly around a gold arrow disc. The coin is lowered by .055em so it sits on the middle of the capitals. The footer's call to action is a full-width block: a small "Begin yours" label, a large line with an olive italic second half, then a rule with a short sentence and the button.

## Invitation fixes and event invitations — 11 December 2026

- Coastal cover: the names, ampersand and date keep their original font, size, colour and position. On the cover the photograph now starts below the names (290px down) and fades in from the paper, so the lettering never sits across the couple.
- Every invitation ends with permanent credits (`invitation-credits.tsx`): "Made by" with the Written Dearly logo drawn in the footer's own text colour (linked to writtendearly.com), "Song by …" when music is on and the optional Artist field is filled, and "© year Bride & Groom. All Rights Reserved." There is no setting for it: the editor's Footer step and the vendor logo/links are removed (old `theme.footer` data is left untouched and simply unused).
- Preview opens at phone size; "Fit screen" is gone.
- Focus: typing fields show focus with a line under the text instead of an outline box; pop-ups focus themselves when they open, so the X is only ringed when tabbed to; no tap flash on phones.
- Event invitations, one party: the guest form shows "Invited to" with every event ticked when an invitation has two or more events. Unticking limits the party; ticking all stores an empty list (all events, including ones added later). The guest list shows "Only …" for limited parties.
- Event invitations, many parties: "Set events for guests" on the guest list opens a window: tick the events, then pick guests by side, by family/group, by search ("Select all" / "Select N shown") or one by one, and apply once. `setGuestEvents` updates them in a few queries and bumps each row's version so an open edit form cannot restore the old events. Uses the existing `event_ids` column; no database change.
- Editor cover preview: drawn like the chosen design (Classic: white Georgia names, gold rule, shaded full photo; Coastal: brown names on paper, photo fading in from 290px), as a scale model of a 390px phone. Dragging measures the photo's own area, so framing matches the live cover. The editor page looks up the design's `component_key`; `dev/review?view=editor-coastal` shows the Coastal version.
- Fix: on Coastal invitations with only a few wishes, the Wishes section's paper art (about 480px tall) overflowed the section and painted over the footer. The section now clips its paper, and the footer leaves room below the credits for the floating music button.

## Coastal story section — 11 December 2026

- Coastal now has "the STORY" between the groom & bride and the countdown, built from Coastal's own parts: the italic "the" over the tall serif title, the story photo set under the heading like the groom and bride portraits (with the same scroll parallax), the story text in Gotham, and the moments as a centred timeline of hairlines and small open rings with Gotham date labels and serif titles like the event names. The embossed leaves from the details section sit behind it, mirrored and drifting the opposite way. Every part uses the shared Coastal reveal.
- Shown only when the couple has written a story, added a story photo or added at least one moment; otherwise neither the section nor its menu link ("Our story") appears. Coastal keeps its fixed "the STORY" heading, so the Classic-only story heading setting is not used here.
- Review: `dev/coastal-options?story=full|text|moments|none` (fictional content).

## Coastal colour sets — 15 December 2026

- Couples choose "Invitation colours" in the editor's Cover step (Coastal only): Original (the design as first drawn, the default), Burgundy & olive, Blue, and Monochrome, from the supplied mock-up. Stored as `theme.coastal_colors`; unknown values fall back to Original, so existing invitations are unchanged.
- `coastal.css` now draws every colour through roles set on `.coastal-page[data-colors]`: paper and ink (cover, details, story, wishes), a deep colour (groom & bride, RSVP, gift section, menu, music button), a band colour (countdown), a soft colour (gallery, gift card), and the footer. The gift card, its monogram and the RSVP dropdown/choice marks are drawn as stencils in the current colours; the plain paper images behind the gallery and wishes were replaced by section colours. Monochrome tones the embossed leaves to its lighter paper.
- The editor's cover preview uses the chosen set's lettering and paper colours.
- Review: `dev/coastal-options?colors=original|burgundy|blue|mono` and `?view=editor-cover` (fictional content, including sample gift details).
- Next (agreed 15 December): multiple invitations per account for the same couple's separate events, each with its own guest list and a "copy guests from another invitation" option. The database already allows several invitations per account; the dashboard currently always opens the first.

## Cover, private page and design-specific settings — 16 December 2026

- Coastal cover: the same lettering, set smaller (names 38px instead of 50px) and higher (from 88px instead of 116px), and the photograph now fills the whole cover behind the names, with no paper band. The editor's cover preview matches.
- Private invitations open straight away on a first visit: the page sends the "open" request itself once loaded (link previews don't run scripts, so they still never take a device place), showing only "Opening your invitation…". The "This invitation is private" note appears only when every place is taken, now as plain lettering on the paper with no arch or outline. If a browser keeps no cookies, it stops after one try and asks the guest to allow cookies, with a button.
- Editor: settings a design doesn't show to guests are labelled "Not available in the … design" rather than hidden (Classic: gifts and invitation colours; Coastal: opening message and story heading). Values are kept for a later design switch. The list lives in `src/lib/invitations/design-features.ts`.

## Cover, phone bars, send window and import — 17 December 2026

- Coastal cover names set smaller again (30px, "&" 21px); the editor preview matches.
- The Coastal menu button appears only after the guest opens the invitation (it had nothing to show on the "Dear …" card).
- Phone browser bars follow the invitation: `generateViewport` sets `theme-color`, and Coastal sets the page background behind the invitation to its colour set's paper (Classic already did), which newer iPhone Safari samples instead of theme-color.
- The send window no longer offers "Advanced: send with the WhatsApp Business API" (the component stays in the code base, unused).
- Guest import reads semicolon- and tab-separated files (Excel on Indonesian and European settings) and restores Indonesian numbers that spreadsheets stored without "+62" or the leading 0.

## Sending flow: auto "sent", Send all, and Opened — 17 December 2026

- **Sent automatically.** Tapping "Open WhatsApp" in a guest's send window marks the invitation as sent; a small "Not sent? Undo" link reverses it, and "Sent it another way? Mark as sent" covers copying the message elsewhere.
- **Send all.** "Send all (n)" in the Send invitations step walks through every unsent guest: name, number and the ready message, "Open WhatsApp" (marks as sent and moves on) or "Skip". The queue is fixed when it opens; guests without a usable number can only be skipped. It finishes with a count of sent and skipped.
- **Opened.** `supabase/proposals/guest-opened.sql` adds `guests.opened_at` and `guest_opened(slug, token)`. Applied to live Supabase on 17 December 2026 with the owner's approval, after a rehearsal on a throwaway local PostgreSQL (published only, first open kept, bad links ignored, re-run safe, anonymous role still cannot read guests). Live checks: the anonymous role can call the function (204) and still cannot read `guests` (42501); all 106 guest rows start unopened.
- The guest's page calls it from the browser after loading (`OpenedPing`), so link previews never count, and the couple's own visits while signed in are skipped. The list shows an "Opened" pill (with the time on hover), "n sent · n opened" in the progress step, and "Sent, not opened" / "Opened" filters.

## Coastal cover: names in the middle — 17 December 2026

- "The wedding of", the names and the date now sit together in the centre of the cover, over a light black wash (20%) on the photo, the same in every colour set, so they read in light type on any picture. Fonts and sizes are unchanged; the spacing between the three lines opened up slightly.
- The monogram and menu switch to their light versions on the photo. With no cover photo there is no wash and the names stay in the set's ink.
- The editor's cover preview matches. The fixed design reference (`coastal-reference`) is untouched.
- Fixed in passing: on screens 360px wide or narrower the names were 42px, larger than everywhere else; they are now 28px.
- **Opening card photo.** The Cover step has its own "Opening card photo" upload for the small photo in Coastal's "Dear guest" card (`theme.opening_photo_url`). Empty uses the cover photo; it no longer borrows the story photo. Classic shows a "Not available in the Classic design" note instead.
- **One cream for every set.** Burgundy & olive, Blue and Monochrome now use Original's cream (#eae2d9) as their paper colour and last swatch; Monochrome's was a yellower #f3f1e5.
- **Story section without flowers.** The leaf/flower graphic behind the story and milestones (and its scroll animation) is removed.
- **Bigger photos accepted.** Photo uploads now accept originals up to 25 MB (was 6 MB); they are still shrunk in the browser to 2,200px WebP before upload. A worst-case 48 MP, 46 MB test image came out at 1.6 MB, well under the storage bucket's 6 MB limit, which is unchanged. Music stays at 6 MB.
- **Opening card photo can be framed.** Under "Opening card photo" in the Cover step, a square preview at the card's size lets the couple drag the photo, zoom (100–300%) and reset, saved as `opening_x`, `opening_y`, `opening_zoom` in the theme (no database change). A new photo starts centred. The framing applies only to the card's own photo; when it falls back to the cover photo, that is shown centred. Review with `/dev/coastal-options?opening=1`.

## No publish step: the first send makes it live — 18 December 2026

A couple was confused: her invitation wasn't published, the Send buttons were there but led nowhere, and publishing was a switch at the end of the editor that only took effect after "Save draft". The usual guidance for this (don't offer actions that can't work; let people fix a blocker where they meet it; confirm consequential actions once; one obvious next step per row) led to removing publishing as a separate idea.

- **Private until the first send.** New invitations are private. The first time the couple taps Send invite or Send all, a "Your first send makes your invitation live" panel shows a short checklist (names, date, how guests arrive), asks the arrival question inline if needed, and offers Go live and Preview first. After Go live, Open WhatsApp appears in the same window. (Going live is its own tap because phones block WhatsApp opening after a server call.) `goLive()` in `src/app/dashboard/live-actions.ts` checks the same rules as before.
- **Saving no longer changes live status.** The editor's publish switch is gone; its last section is now "Replies & arrival" with a Live/Private status, and the save bar says Save with "Private until you send your first invitation" or "Your invitation is live".
- **Take offline** lives in Settings ("Who can see your invitation"), with a one-step confirm; "Make it live now" brings it back.
- **Guest rows:** unsent guests get a solid "Send invite" button with a chat icon; sent guests a quieter "Send again"; "Edit" is now "Details". The draft banner on the Guests page is replaced by a quiet note in the Send step with a Preview link.
- Home, the invitations list, the Classic preview banner, email and landing copy now say Live/Private and "your first send" instead of publish.
- No database change: the existing `published` column is what goes live.
- Review: `/dev/review?view=guests-draft` (sample data, nothing saved).

## Invitations page fixes and local testing — 18 December 2026

- **Open shows progress.** "Opening…" with a spinner appears as soon as Open is tapped (the dashboard reloads for the other invitation), and the other cards' buttons wait.
- **Delete.** Each invitation card has Delete, which explains what is removed (design, photos, music, guests, replies, wishes; live links stop working) and needs "delete" typed when there are guests or a live link. Deleting the only invitation starts a blank one. Uploads under `<user>/<invitation>/` are removed too. The live database already allows owners to delete invitations (`invitations_delete_own`), and guests and wishes are removed with them; no schema change.
- **Testing on a computer no longer blocks sending.** Guest links made on localhost point at https://www.writtendearly.com (override with `NEXT_PUBLIC_SITE_URL`), which uses the same database, so they open on a guest's phone; the send window notes this while testing.

## Easier guests, invitations and editor — 21 December 2026

Feedback: the Your invitations page looked too plain, the guest windows were small and inconsistent ("Details" opened a window titled "Edit"), and "Needed before sending" wasn't urgent enough.

- **One guest panel.** Send invite and Details on a guest row open the same panel, titled with the guest's name. It shows their group, places, number and status, with two tabs: Send invitation and Details (to switch without closing). It's a full-screen sheet on phones and a wide panel on the right on desktop, with larger text. Adding a guest uses the same panel, titled "Add a guest". (`guest-panel.tsx`)
- **Your invitations page.** The open invitation is a large card with its cover photo, couple, date, design, Live/Private, "30 of 42 sent · 18 replied" with a bar, and shortcuts to Guests, Edit and Preview. Other invitations are smaller cards with Open. Rename and Delete sit in a "⋯" menu. "+ New invitation" opens a short dialog. With one invitation, a dashed box explains what more are for. The progress comes from `listInvitationCards()`, used only on this page; the layout keeps the lighter `listInvitations()`.
- **Invitation switcher.** The sidebar's top shows "Invitation: <name> ▾" as a clear control. Its menu lists every invitation with a Live/Private dot and Open ✓ on the current one, then "+ New invitation" (opens the dialog via `?new=1`) and "Manage invitations". On phones it's a pill in the top bar.
- **Missing details are urgent.** While something stops the first send, a red "N things to add before you can send invitations" box sits at the top of the editor, listing the missing bride's or groom's name, wedding date, or how guests arrive. Each item opens the right section and puts the cursor on the field. Empty required fields have a red border and a red "Missing · needed to send" tag (otherwise a quiet "Required"), and their sections show a red "!" in the section list.
- Review (sample data, nothing saved): `/dev/review?view=invitations`, `invitations-one`, `guests-sending`, `editor-empty`.

## Guests page rebuilt for casual users — 21 December 2026

The page asked couples to read two statuses per guest, offered a search, four chips and two dropdowns before the first guest, showed a 1-2-3 "steps" panel that was mostly numbers, and gave each guest a ~550px card on phones.

- **One status per guest**, in one colour each: **To send** (amber), **Sent** / **Opened** (no reply yet), **Coming · N** (green), **Can't come** (red). A short note under it says "Not opened yet", "Opened 12 Dec · no reply yet", arrivals, or a private link's phones.
- **One row of filters** matching those statuses, with counts: All · To send · Waiting for reply · Coming · Can't come. The "sent / opened" dropdown is gone; sort stays as one small dropdown.
- **One next step** replaces the steps panel: "N guests haven't got their invitation yet — Send all (N)" (with "your first send makes it live" before going live), then "N guests haven't replied yet — Send reminders (N)", then "Everyone has replied". Beside it: Invited, Coming and Arrived totals.
- **Reminders.** Send reminders uses the same one-after-another WhatsApp queue with a gentler message (`reminderMessage` in `src/lib/guests/whatsapp.ts`). The row button reads Send, Remind or Send again.
- **Compact rows.** About 100px per guest on phones (name, group and places, status, a round send button). Desktop has columns Guest · Status · People and the action. Tapping anywhere on a row opens the guest's panel at Details; the panel shows the same single status.
- **Fewer buttons.** "+ Add guest" stays; Import from a spreadsheet, Copy from another invitation and "Choose who's invited to which event" (was "Set events for guests") are in a "More" menu (`more-menu.tsx`).
- **Header order.** On every guest page the title now comes first, then the Guest list / Wishes / Email / Seating tabs.
- The send queue window is larger on desktop.
- No data or database change. Review: `/dev/review?view=guests-sending`.

## Send dialog: fix missing details in place — 21 December 2026

- The first-send box no longer explains "going live" with a checklist of
  look-alike radio circles and a disabled "Go live" button. It asks only what
  is missing (the missing name, the wedding date, the QR check-in question)
  as real fields, titled "One thing / N things before you send".
- The main button is always pressable: "Save and start sending" (or "Start
  sending" when nothing is missing). Pressing it with gaps marks each empty
  field in red with a short reason and focuses the first one. No trip back to
  the editor.
- `goLive()` now accepts the missing names and date and saves them in the same
  update; details already on the invitation are never overwritten.
- "Preview your invitation" is a quiet link; one small line explains that only
  the couple can see the invitation until the first send.
- No card inside the dialog. Review views: `guests-missing`, `guests-unsent`,
  `guests-draft`.

## Guest window, bulk remove, one message, link picture — 21 December 2026

- **Guest window is centred** (was a side sheet). Same tabs and content, a
  scrolling body under a fixed heading; on phones it is a centred card.
- **Remove many guests:** More → "Remove guests…" (not a generic
  "Select" button, which promised more than it did) turns rows into
  checkboxes (the whole row toggles). A bar says "Tick the guests you want to
  remove" / "N guests to remove", with "Tick all N (shown)", Cancel and a red
  "Remove N guests". The confirmation names the guests
  and says how many sent links will stop working. Server: `deleteGuests(ids)`
  in batches of 200, limited to the current invitation.
- **One WhatsApp message for everyone:** More → "Change the WhatsApp message",
  or "Change the words for everyone" in Send all and in a guest's Send tab.
  Invitation and Reminder tabs, insert buttons for [guest name], [places],
  [your names] and [link], and a live WhatsApp-style preview with a real
  guest. If [link] is left out, the link is added at the end. Stored in the
  invitation theme (`whatsapp_message`, `whatsapp_reminder`; empty = standard
  words). Editor saves no longer carry these keys, so an older editor tab
  can't undo a message change. A guest's own Send tab now offers Reminder
  when they were sent but haven't replied, so the "Remind" button sends one.
- **Link preview picture:** invitation pages now have Open Graph and Twitter
  tags. The image is `/api/share-image/[slug]`, which turns the chosen link
  picture or the cover photo into a 1200 × 630 JPEG with sharp (uploaded
  photos are 350–480 KB WebP, which WhatsApp often skips). Only published
  invitations and only the app's own storage are served. Editor → Cover has
  "Picture when you share the link" with a WhatsApp-style preview card.
  `sharp` is now a direct dependency.
- **Coastal RSVP:** "Thank you. Your reply has been saved." now appears under
  the submit button instead of above the form.

## Sleeker dashboard controls — 21 December 2026

Approved by the user: clean sans buttons across the whole dashboard (the
invitation designs guests see are unchanged). Headings keep the display font.

- **Buttons:** sentence case in the body sans (Aptos / Segoe UI), weight 600,
  10px corners (14px on desktop), 42px tall (60px at the 70% desktop scale).
  Primary has a soft inner highlight and shadow; secondary is white with a
  light border. A press nudges 1px; focus shows a two-tone ring. "Add guest"
  and "New invitation" use a plus icon instead of a "+" character.
- **Inputs:** lighter border, 10px corners, a soft focus ring.
- **Pop-up close:** a quiet round icon button instead of a boxed "×".
- **More menus:** "More ▾" trigger, items with line icons and one-line hints,
  destructive items last after a divider in red, a small open animation. The
  menu opens toward the side with room (it ran off phone screens). Items:
  Edit WhatsApp message, Import from spreadsheet, Copy from another
  invitation, Invite guests to events, Remove guests…. The Invitations page
  "⋯" uses the same look, with a quiet round trigger.
- **Filter chips:** lighter outline, smaller, with each count in its own badge.
- **Editor section list:** sans instead of the display font.

## "Show them" removed — 21 December 2026

The next-step bar's "Show them" link only switched the list filter; the list is
below the bar, so nothing visibly happened and it confused the user. Removed.
The filter chips do the same job in place.

## Guest list buttons and "Bride & Groom" — 22 December 2026

- The More menu is gone from the Guests page. "Edit message", "Choose events"
  (only with several events) and "Remove guests" are visible buttons. On phones
  they share one line under the title.
- "Add guest" is a dropdown: Add one by one, Import a list, and Copy from
  another invitation when there is one. `more-menu` is now `action-menu`.
- "Invited by" has a third choice, Bride & Groom (`both`), in the form, the
  spreadsheet import ("both", "Bride & Groom", "bride and groom") and the event
  picker. Values and labels live in `src/lib/guests/side.ts`.
- `supabase/proposals/guest-side-both.sql` adds `both` to the `GuestSide` enum.
  Approved and applied to the live database on 22 December 2026. A database
  without it shows a message to pick Bride or Groom.
- The guest window now fits its content instead of stretching to full height.

## Short guest links — 23 December 2026

- A guest's link is now `/i/<invitation>/<guest-name>-<code>`, such as
  `/i/amelia-james/tan-family-k7m4q2xp9r`. The name is only there to read: it is
  never checked, so renaming a guest does not break their link. The ten-character
  code opens the invitation. A name alone or a wrong code shows "not found".
- The code leads to the guest's existing 64-character secret, so private links,
  RSVPs, opened marks and QR passes are unchanged. Old `?guest=` links keep working.
- Ten characters rather than eight, so guessing is hopeless without a limit on
  wrong tries. A limit could be abused to lock real guests out.
- `src/lib/guests/link.ts` builds and reads links; `invitationLink` is the one
  place that chooses the form. WhatsApp, reminders, QR passes and email use it.
- `supabase/proposals/guest-link-codes.sql` (column `guests.link_code` and
  function `guest_link`) was approved and applied to the live database on
  23 December 2026. A database without it keeps the long links. Checked by
  `scripts/verify-guest-link-db.mjs`.

## General address hidden by default — 23 December 2026

- `/i/<invitation>` without a guest link now shows only the couple's names and
  "Please open the personal link you were sent." No other detail, and no link
  picture, is sent to the browser. Guests' own links are unchanged.
- Settings → "Who can open your invitation" lets a couple open the general link
  again (theme key `open_link`, off unless chosen). The editor never changes it.
- The couple sees the same note at their general address; Preview shows the
  invitation. The test email now links to Preview.

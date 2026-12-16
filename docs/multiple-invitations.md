# Multiple invitations — plan (16 December 2026)

Agreed scope (15 December): one account, the same couple, several invitations for separate
events (for example a Semarang wedding and a second celebration elsewhere). Each invitation has
its own guest list; guests can be copied from another invitation.

## What already exists

- `invitations.user_id` is not unique and row-level security is per user, so an account can
  already own several invitations. No database or security change is needed.
- Guests, email deliveries, wishes and event replies all hang off `invitation_id`.
- Every dashboard page and server action finds "the" invitation through `requireInvitation()`,
  which today always picks the oldest.

## Behaviour

1. **Current invitation.** `requireInvitation()` reads a `wd_invitation` cookie (an invitation
   id) and loads it only if it belongs to the signed-in account (`user_id` filter plus RLS). If the
   cookie is missing or stale it falls back to the oldest invitation, as today.
2. **Your invitations** (`/dashboard/invitations`). It lists each invitation with its name, date,
   web address, published state and party count. From here you can:
   - **Open** an invitation (sets the cookie and goes to Home);
   - **Rename** it (the name is private, stored as `theme.invitation_label`);
   - create a **New invitation**.
   - Loading, empty and error states are handled.
3. **Sidebar.** It shows the current invitation's name under the couple's names, with a "Switch"
   link to Your invitations. The mobile header gets the same link.
4. **New invitation.** You give it a name and choose how to start:
   - **Copy couple details and design** (the default). This copies the names, full names, parents
     and photos, story, cover, design, colours, music and gift. It does not copy events, the date,
     the venue, RSVP deadline or state, wishes, or guests.
   - **Start blank**, with the Classic design.

   The new invitation is unpublished and gets its own web address
   (`invite-xxxxxxxxxx-yyyy`, which can be changed in Settings). It becomes the current one.
5. **Copy guests** (Guests page, shown when there is more than one invitation). Choose another
   invitation to copy every party from:
   - Copied: name, side, group, seats, email, WhatsApp and notes.
   - Not copied: replies, check-in, table, event access and private-link devices. New guest links
     and QR passes are created.
   - Parties already on this list (same name and the same WhatsApp number) are skipped; families
     sharing one number are still copied, and the result says how many were copied and how many skipped.
6. **Previews** at `/preview/[slug]` work for any invitation the account owns.
7. **Several tabs.** Switching invitations tells other open dashboard tabs (BroadcastChannel), and
   they reload, so a stale tab never edits the wrong invitation.

Out of scope for now: deleting an invitation, and moving guests rather than copying them.

## Slices

1. Current-invitation cookie, `listInvitations`, the switch action and the tab sync.
2. The Your invitations page with rename and New invitation, plus the sidebar link.
3. Copying guests, on the Guests page.
4. Check in the browser with fictional data, then tsc, lint, tests and build.

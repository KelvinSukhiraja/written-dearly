# Private invitations — 7 December 2026

Owner's request: guests may forward their personal link, which causes confusion. When sending, the couple can mark an invitation **private**. A private link opens on as many devices as people invited (one device for one guest, five for a party of five). Any other device sees a kind note instead, and the couple has an **Unlock** button. Messages carry a warm request not to forward.

## Behaviour

- **Invite window:** "Private invitation" switch with a short description, "Opened on X of N devices" and **Unlock**. Switching it on adds the request not to forward to the WhatsApp message; emails to private guests carry it too.
- **Guest list:** private parties show "Private · opened on X of N".
- **Guest, first visit:** a welcome page in an arched frame with the couple's names and **Open my invitation**. Tapping it remembers this browser (an `httpOnly` cookie holding a random secret; the database keeps only its SHA-256 hash). Link previews (WhatsApp, email scanners) never take a place, because only the tap does.
- **Another device once every place is taken:** "This invitation is private", with a suggestion to contact the couple. No guest details are shown.
- **Replies** from a device that is not allowed are refused.
- **Unlock** clears the remembered devices. Replies and the QR pass are kept.
- Check-in at the venue is unchanged.

## Limits (explained to the owner)

- Not watertight: a guest can still screenshot their QR pass. It stops casual forwarding.
- A real guest who switches browser, phone or private mode counts as a new device; Unlock fixes it.
- The device check runs in the website's server. Someone who copied a link and called the database directly could still read that one guest's invitation, as today.

## Database checkpoint — NOT APPLIED

`supabase/proposals/private-invitations.sql` adds `guests.private_link` (default off, so nothing changes for existing links) and `guests.device_keys`, plus `invitation_device()`. Owners change both through the existing owner update policy. Until it is applied, every link stays open exactly as before and the switch explains that a database update is needed.

Tested against a throwaway local PostgreSQL 18 copy of the relevant tables: open links, link previews, first tap, the same device again, a forwarded device turned away, a party of two with a third device turned away, unknown links and malformed device values, hashing, Unlock, switching off, unpublished invitations, re-running the script, and guests still unable to read the guest table directly.

Previews with fictional data: `/dev/review?view=private-open`, `?view=private-full`, `?view=invite`, `?view=guests`.

## Applied live — 8 December 2026

With the owner's approval, `supabase/proposals/private-invitations.sql` was applied to live Supabase in one transaction (through the ap-southeast-1 session pooler, since the direct database host is IPv6-only). Checks afterwards:

- All 53 existing guests have `private_link = false`, so every link opens exactly as before.
- A rehearsal on a real published guest, inside a transaction that was rolled back: a link preview did not claim a place, the first tap claimed one, the same device reopened, another device was refused once all places were taken, and a wrong link returned nothing. Nothing was left behind.
- Through the public API, the anonymous role can call `invitation_device` but still cannot read the `guests` table.

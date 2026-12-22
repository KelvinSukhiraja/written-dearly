-- APPLIED to the live database on 22 December 2026, with approval.
-- Lets "Invited by" be Bride & Groom. Adds one allowed value; no existing guest
-- changes. PostgreSQL cannot remove an enum value later without rebuilding the type.
alter type public."GuestSide" add value if not exists 'both';

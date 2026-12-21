import { GuestSections } from "@/components/dashboard/guest-sections";
import { PageHeader } from "@/components/page-header";
import { GuestsTable } from "@/components/dashboard/guests-table";
import { getGuests, listInvitations, requireInvitation } from "@/lib/dashboard/session";
import { parseInvitationTheme, usesQrCheckin } from "@/lib/invitations/theme";
import {
  isMissingGuestUpgrade,
  GUEST_UPGRADE_MESSAGE,
} from "@/lib/guests/errors";

export default async function GuestsPage() {
  const { invitation, supabase } = await requireInvitation();
  // Load the list and run the setup check at the same time.
  const [guests, { error }, invitations] = await Promise.all([
    getGuests(invitation.id),
    supabase
      .from("guests")
      .select(
        "phone,email,table_name,notes,dietary,event_ids,version,public_token,checkin_token,checked_in_count,extra_seats,invitation_sent_at",
      )
      .limit(0),
    listInvitations().catch(() => []),
  ]);
  if (error && !isMissingGuestUpgrade(error))
    throw new Error(
      "Could not check guest setup. Please refresh and try again.",
    );

  return (
    <div className="space-y-6">
      <PageHeader
        divider={false}
        title="Guests"
        description="Everyone you’re inviting, and where each invitation stands."
      />
      <GuestSections />
      <GuestsTable
        setupIssue={error ? GUEST_UPGRADE_MESSAGE : ""}
        guests={guests}
        slug={invitation.slug}
        published={invitation.published}
        liveReady={{
          names: !!(invitation.bride_name?.trim() && invitation.groom_name?.trim()),
          bride: !!invitation.bride_name?.trim(),
          groom: !!invitation.groom_name?.trim(),
          date: !!invitation.wedding_date,
          checkin: parseInvitationTheme(invitation.theme).checkin,
        }}
        coupleName={
          [invitation.bride_name, invitation.groom_name]
            .filter(Boolean)
            .join(" & ") || "Our wedding"
        }
        events={parseInvitationTheme(invitation.theme).events}
        messages={{
          invitation: parseInvitationTheme(invitation.theme).whatsapp_message,
          reminder: parseInvitationTheme(invitation.theme).whatsapp_reminder,
        }}
        eventRsvp={parseInvitationTheme(invitation.theme).rsvp_events_enabled}
        qrCheckin={usesQrCheckin(invitation.theme)}
        otherInvitations={invitations
          .filter((i) => i.id !== invitation.id)
          .map(({ id, label, guests }) => ({ id, label, guests }))}
      />
    </div>
  );
}

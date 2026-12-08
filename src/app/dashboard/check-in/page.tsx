import { PageHeader } from "@/components/page-header";
import { CheckInView } from "@/components/dashboard/check-in";
import { CheckinChoice } from "@/components/dashboard/checkin-choice";
import { getGuests, requireInvitation } from "@/lib/dashboard/session";
import { usesQrCheckin } from "@/lib/invitations/theme";

export default async function CheckInPage() {
  const { invitation } = await requireInvitation();
  if (!usesQrCheckin(invitation.theme))
    return (
      <div className="space-y-6">
        <PageHeader
          title="Check-in"
          description="QR check-in is switched off, so guests do not receive a pass and there is nothing to scan."
        />
        <CheckinChoice
          current="none"
          heading="Want QR check-in after all?"
          intro="Switch it on and every guest who accepts gets a QR pass in their invitation."
        />
      </div>
    );
  const guests = await getGuests(invitation.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Check-in"
        description="Scan a QR pass or search by name, then confirm how many people have arrived."
      />
      <CheckInView guests={guests} />
    </div>
  );
}

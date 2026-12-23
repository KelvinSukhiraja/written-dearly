import { headers } from "next/headers";
import { PageHeader } from "@/components/page-header";
import { BuildLabel, SignOut } from "@/components/dashboard/sidebar";
import { buildLabel } from "@/lib/build-info";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { requireInvitation } from "@/lib/dashboard/session";
import { CheckinChoice } from "@/components/dashboard/checkin-choice";
import { LinkAccess } from "@/components/dashboard/link-access";
import { InvitationVisibility } from "@/components/dashboard/invitation-visibility";
import { parseInvitationTheme } from "@/lib/invitations/theme";

export default async function SettingsPage() {
  const { profile, invitation } = await requireInvitation();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const protocol = headerList.get("x-forwarded-proto") ?? "http";
  const publicUrl = host
    ? `${protocol}://${host}/i/${invitation.slug}`
    : `/i/${invitation.slug}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Your account, the address of your invitation and how guests arrive on the day."
      />
      <SettingsForm
        profile={profile}
        invitation={invitation}
        publicUrl={publicUrl}
      />
      <InvitationVisibility live={invitation.published} />
      <LinkAccess
        open={parseInvitationTheme(invitation.theme).open_link}
        generalUrl={publicUrl}
      />
      <CheckinChoice
        current={
          // Invitations published before this choice existed already use QR.
          parseInvitationTheme(invitation.theme).checkin ||
          (invitation.published ? "qr" : "")
        }
        heading="QR check-in at the venue"
        intro="Choose whether guests receive a QR pass to show at the door. You can change this any time."
      />
      {/* On larger screens this sits in the sidebar. */}
      <SignOut className="-ml-4 lg:hidden" />
      <BuildLabel build={buildLabel()} className="-ml-4 -mt-4 text-muted lg:hidden" />
    </div>
  );
}

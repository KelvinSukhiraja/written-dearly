import { Sidebar } from "@/components/dashboard/sidebar";
import { dearlyDisplay } from "@/lib/fonts";
import { invitationLabel, listInvitations, requireInvitation } from "@/lib/dashboard/session";
import { InvitationSync } from "@/components/dashboard/invitation-sync";
import { buildLabel } from "@/lib/build-info";
import { usesQrCheckin } from "@/lib/invitations/theme";
import "@/components/dashboard/workspace.css";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, supabase, invitation } = await requireInvitation();
  const invitations = await listInvitations().catch(() => []);
  const label =
    invitations.find((i) => i.id === invitation.id)?.label ??
    invitationLabel(invitation.theme);
  const { error: setupError } = await supabase
    .from("guests")
    .select("public_token")
    .limit(0);
  const couple = [invitation.bride_name, invitation.groom_name].filter(
    (name): name is string => !!name,
  );
  return (
    <div className={`${dearlyDisplay.variable} workspace min-h-dvh bg-background text-foreground`}>
      <Sidebar
        names={couple.length ? couple : [profile.name]}
        date={invitation.wedding_date}
        checkin={usesQrCheckin(invitation.theme)}
        label={label}
        invitations={invitations.map(({ id, label, published }) => ({ id, label, published }))}
        currentId={invitation.id}
        build={buildLabel()}
      />
      <InvitationSync id={invitation.id} />
      <div className="workspace-main">
        <main
          id="workspace-content"
          tabIndex={-1}
          className="workspace-content mx-auto w-full px-4 py-6 sm:px-6 lg:px-10 lg:py-10"
        >
          {setupError && (
            <p className="notice notice-error mb-6" role="status">
              Guest invitations and check-in are not ready yet. Please contact
              your administrator before sharing links.
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

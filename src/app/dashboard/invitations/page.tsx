import { PageHeader } from "@/components/page-header";
import { listInvitations, requireInvitation } from "@/lib/dashboard/session";
import { InvitationList, NewInvitationForm } from "@/components/dashboard/invitation-list";

export default async function InvitationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ invitation }, invitations, { error }] = await Promise.all([
    requireInvitation(),
    listInvitations(),
    searchParams,
  ]);
  const current = invitations.find((i) => i.id === invitation.id);
  return (
    <div className="space-y-8">
      <PageHeader
        title="Your invitations"
        description="One invitation for each celebration, such as the wedding in Semarang and a reception elsewhere. Each has its own events, guests and link."
      />
      {error === "missing" && (
        <p className="notice notice-error" role="alert">
          That invitation could not be found. Choose one below.
        </p>
      )}
      <InvitationList invitations={invitations} currentId={invitation.id} />
      <NewInvitationForm currentLabel={current?.label ?? "this invitation"} />
    </div>
  );
}

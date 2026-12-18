import { PageHeader } from "@/components/page-header";
import { listInvitationCards, requireInvitation } from "@/lib/dashboard/session";
import { InvitationsView } from "@/components/dashboard/invitation-list";

export default async function InvitationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; deleted?: string; new?: string }>;
}) {
  const [{ invitation }, invitations, { error, deleted, new: creating }] = await Promise.all([
    requireInvitation(),
    listInvitationCards(),
    searchParams,
  ]);
  return (
    <div className="space-y-8">
      <PageHeader
        title="Your invitations"
        description="Switch between your celebrations, add another, or tidy up ones you no longer need."
      />
      {error === "missing" && (
        <p className="notice notice-error" role="alert">
          That invitation could not be found. Choose one below.
        </p>
      )}
      {deleted && (
        <p className="notice" role="status">
          The invitation was deleted.
        </p>
      )}
      <InvitationsView invitations={invitations} currentId={invitation.id} startCreating={!!creating} />
    </div>
  );
}

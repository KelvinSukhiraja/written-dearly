import { getGuests, requireInvitation } from "@/lib/dashboard/session";
import { GuestSections } from "@/components/dashboard/guest-sections";
import { PageHeader } from "@/components/page-header";
import { WishesManager } from "@/components/dashboard/wishes-manager";
import { editorialItalic } from "@/lib/fonts";
import { formatDateTime } from "@/lib/invitations/display";
import s from "@/components/dashboard/wishes.module.css";

/** Guests' wishes, in one place: everything left with an RSVP. */
export default async function Wishes() {
  const { invitation, supabase } = await requireInvitation();
  const wishes = await supabase
    .from("invitation_wish_messages")
    .select("id,name,message,hidden,created_at,guest_id")
    .eq("invitation_id", invitation.id)
    .neq("message", "")
    .order("created_at", { ascending: false });
  const ready = !wishes.error;
  if (wishes.error && !["42P01", "PGRST205"].includes(wishes.error.code))
    throw new Error("Your wishes could not be loaded. Please try again.");
  // Messages from before wishes could be shown publicly. They stay private.
  const withWish = new Set((wishes.data ?? []).map((w) => w.guest_id));
  const older = (await getGuests(invitation.id))
    .filter((g) => g.rsvp_message?.trim() && !withWish.has(g.id))
    .sort((a, b) => (b.responded_at || "").localeCompare(a.responded_at || ""));
  return (
    <div className={`${editorialItalic.variable} space-y-6`}>
      <PageHeader
        divider={false}
        title="Wishes"
        description="Every wish your guests leave with their reply. Choose which ones appear on your invitation."
      />
      <GuestSections />
      <WishesManager items={wishes.data ?? []} ready={ready} />
      {older.length > 0 && (
        <section className="space-y-4" aria-labelledby="older-title">
          <h2 id="older-title" className="text-lg">Private messages</h2>
          <p className="text-sm text-muted">
            Left before wishes could be shown on the invitation. Only you can see these.
          </p>
          <div className={s.grid}>
            {older.map((g) => (
              <article className={`${s.wish} ${s.private}`} key={g.id}>
                <p className={s.message}>“{g.rsvp_message}”</p>
                <div className={s.foot}>
                  <div>
                    <p className={s.name}>{g.name}</p>
                    <p className={s.meta}>{formatDateTime(g.responded_at)}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

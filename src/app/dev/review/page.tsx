import { notFound } from "next/navigation";
import { sampleInvitation, sampleGuests } from "@/lib/testing/fixture";
import { ClassicInvitation } from "@/components/templates/classic";
import { InvitationEditor } from "@/components/dashboard/invitation-editor";
import { GuestsTable } from "@/components/dashboard/guests-table";
import { CheckInView } from "@/components/dashboard/check-in";
import { Sidebar } from "@/components/dashboard/sidebar";
import { PrivateInvitation } from "@/components/invitation/private-invitation";
import { InvitePreview } from "./invite-preview";
import { GuestSections } from "@/components/dashboard/guest-sections";
import { parseInvitationTheme } from "@/lib/invitations/theme";
import { dearlyDisplay } from "@/lib/fonts";
import { DashboardHome } from "@/components/dashboard/home";
import { DesignPicker } from "@/components/dashboard/design-picker";
import "@/components/dashboard/workspace.css";
import WorkspaceLoading from "@/app/dashboard/loading";
import { InvitationsView } from "@/components/dashboard/invitation-list";
import type { InvitationCard } from "@/lib/dashboard/session";

// Fictional invitations for the same sample couple.
const sampleInvitations: InvitationCard[] = [
  { id: "00000000-0000-4000-8000-000000000001", slug: "amelia-james", bride_name: "Amelia", groom_name: "James", wedding_date: "2027-02-07", published: true, created_at: "2026-09-01T00:00:00Z", label: "Semarang wedding", guests: 42, sent: 30, replied: 18, cover: "/invitation-art/coastal/23-481-imgDsc085351.png", design: "coastal" },
  { id: "00000000-0000-4000-8000-000000000002", slug: "amelia-james-jakarta", bride_name: "Amelia", groom_name: "James", wedding_date: "2027-03-13", published: false, created_at: "2026-12-16T00:00:00Z", label: "Jakarta reception", guests: 0, sent: 0, replied: 0, cover: null, design: "classic" },
];
export const dynamic = "force-dynamic";
export default async function Review({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { view } = await searchParams;
  if (view === "youtube")
    return <ClassicInvitation invitation={{ ...sampleInvitation, theme: { ...sampleInvitation.theme, music_source: "youtube", youtube_url: "https://www.youtube.com/watch?v=M7lc1UVf-VE", music_title: "YouTube player preview" } }} preview />;
  if (view === "cm-logo")
    return (
      <ClassicInvitation
        invitation={{
          ...sampleInvitation,
          bride_name: "C",
          groom_name: "M",
          slug: "cm-logo-preview",
          theme: { ...sampleInvitation.theme, wedding_mark: "cm" },
        }}
        preview
      />
    );
  if (view === "private-open" || view === "private-full" || view === "private-retry")
    return (
      <PrivateInvitation
        state={view === "private-open" ? "unclaimed" : view === "private-retry" ? "retry" : "full"}
        names={["Amelia", "James"]}
        slug={sampleInvitation.slug}
        token={"1".repeat(64)}
      />
    );
  if (view === "invitation")
    return <ClassicInvitation invitation={sampleInvitation} preview />;
  return (
    <div className={`${dearlyDisplay.variable} workspace`}>
      <Sidebar
        names={view === "long" ? ["Maximiliana", "Christopher"] : ["Amelia", "James"]}
        date={sampleInvitation.wedding_date}
        label={view?.startsWith("invitations") || view === "guests-copy" ? "Semarang wedding" : undefined}
        invitations={
          view?.startsWith("invitations") && view !== "invitations-one"
            ? sampleInvitations.map(({ id, label, published }) => ({ id, label, published }))
            : [{ id: sampleInvitations[0].id, label: sampleInvitations[0].label, published: true }]
        }
        currentId={sampleInvitations[0].id}
        build="Build 554b6ce"
      />
      <main id="workspace-content" tabIndex={-1} className="workspace-main">
        <div className="workspace-content mx-auto w-full px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <p className="notice mb-5">
            Local design fixture · Sample data only · Saving requires
            authentication
          </p>
          {view !== "home" && view !== "empty" && !view?.startsWith("invitations") && (
            <h1 className="studio-heading mb-7">
              {view?.startsWith("guests")
                ? "Guests"
                : view === "reception"
                  ? "Check-in"
                  : "Your invitation"}
            </h1>
          )}
          {view?.startsWith("guests") && <GuestSections />}
          {view === "invite" && (
            <InvitePreview />
          )}
          {view === "loading" ? <WorkspaceLoading /> : view?.startsWith("invitations") ? (
            <div className="space-y-8">
              <h1 className="studio-heading">Your invitations</h1>
              <InvitationsView
                invitations={view === "invitations-one" ? sampleInvitations.slice(0, 1) : sampleInvitations}
                currentId={sampleInvitations[0].id}
              />
            </div>
          ) : view === "home" ? (
            <DashboardHome
              invitation={sampleInvitation}
              guests={sampleGuests}
            />
          ) : view === "empty" ? (
            <DashboardHome
              invitation={{
                ...sampleInvitation,
                bride_name: null,
                groom_name: null,
                wedding_date: null,
              }}
              guests={[]}
            />
          ) : view === "designs" ? (
            <DesignPicker
              slug={sampleInvitation.slug}
              designs={[
                { id: sampleInvitation.template_id, component_key: "classic" },
              ]}
              selected={sampleInvitation.template_id}
            />
          ) : view?.startsWith("guests") ? (
            <GuestsTable
              setupIssue={view === "guests-error" ? "Guest setup is temporarily unavailable. Please try again later." : ""}
              guests={view === "guests-many" ? Array.from({ length: 125 }, (_, i) => ({
                ...sampleGuests[i % sampleGuests.length],
                id: `fixture-${i}`,
                name: `Guest ${String(i + 1).padStart(3, "0")}`,
                phone: "+447700900123",
                invitation_sent_at: i % 2 === 0 ? "2026-10-09T00:00:00Z" : null,
              })) : view === "guests-empty" ? [] : view === "guests-sending" ? sampleGuests.map((g, i) => ({
                ...g,
                phone: `+62812000000${i}`,
                invitation_sent_at: i < 2 ? "2026-12-10T09:00:00Z" : null,
                opened_at: i === 0 ? "2026-12-10T12:30:00Z" : null,
              })) : sampleGuests}
              slug={sampleInvitation.slug}
              published={view !== "guests-draft" && view !== "guests-missing" && view !== "guests-unsent"}
              liveReady={view === "guests-missing" ? { names: false, bride: true, groom: false, date: false, checkin: "" } : { names: true, date: true, checkin: view === "guests-draft" ? "" : "qr" }}
              coupleName="Amelia & James"
              events={parseInvitationTheme(sampleInvitation.theme).events}
              previewOnly={view === "guests-copy" || view === "guests-sending" || view === "guests-draft" || view === "guests-missing" || view === "guests-unsent"}
              otherInvitations={view === "guests-copy" ? [{ id: sampleInvitations[1].id, label: "Jakarta reception", guests: 0 }, { id: "00000000-0000-4000-8000-000000000003", label: "Bali dinner", guests: 18 }] : []}
            />
          ) : view === "reception" ? (
            <CheckInView guests={sampleGuests} />
          ) : (
            <InvitationEditor
              invitation={
                view === "editor-empty"
                  ? { ...sampleInvitation, groom_name: "", wedding_date: null, published: false, theme: { ...sampleInvitation.theme, checkin: "" } }
                  : sampleInvitation
              }
              design={view === "editor-coastal" ? "coastal" : "classic"}
              userId={sampleInvitation.user_id}
            />
          )}
        </div>
      </main>
    </div>
  );
}

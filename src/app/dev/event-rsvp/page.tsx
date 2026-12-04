import { notFound } from "next/navigation";
import Link from "next/link";
import { CoastalInvitation } from "@/components/templates/coastal";
import { ClassicInvitation } from "@/components/templates/classic";
import { ClassicRsvp } from "@/components/templates/classic-rsvp";
import { InvitationEditor } from "@/components/dashboard/invitation-editor";
import { GuestsTable } from "@/components/dashboard/guests-table";
import { coastalFixture } from "@/lib/testing/coastal-fixture";
import { sampleGuests } from "@/lib/testing/fixture";
import { parseInvitationTheme } from "@/lib/invitations/theme";
import type { GuestContext, Guest, EventResponses } from "@/lib/supabase/types";
import "@/components/dashboard/workspace.css";
import { WishesManager } from "@/components/dashboard/wishes-manager";

export default async function EventRsvpReview({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { view = "invitation" } = await searchParams;
  const invitation = {
    ...coastalFixture,
    venue_name: "Candi Ballroom",
    venue_address: "Hotel Padma, Semarang",
    theme: {
      ...coastalFixture.theme,
      rsvp_events_enabled: true,
      dress_code: {
        enabled: true,
        title: "Strictly no batik",
        note: "OR BLACK SUIT FOR MEN\n\nWe invite you to incorporate our\nwedding colors into your attire",
      },
      gift: {
        enabled: true,
        bank: "DEMO BANK",
        account_holder: "FICTIONAL COUPLE",
        account_number: "0000 0000 00",
      },
      events: coastalFixture.theme.events.map((e, index) => ({
        ...e,
        time: ["11:00", "16:00", "18:00"][index],
      })),
    },
  };
  const events = parseInvitationTheme(invitation.theme).events;
  const guest: GuestContext = {
    name: "Alex & family",
    invited_count: 3,
    rsvp_status: "pending",
    rsvp_attending_count: null,
    rsvp_message: null,
    dietary: null,
    table_name: null,
    checkin_token: "",
    event_ids: [],
    version: 0,
    event_responses: {},
    event_rsvp_available: true,
  };
  if (view === "invitation")
    return (
      <CoastalInvitation
        invitation={invitation}
        guest={guest}
        preview
        publicWishes={{
          ready: true,
          items: [
            { name: "Alex", message: "Wishing you a lifetime of happiness!" },
            { name: "Jamie", message: "So happy to celebrate with you both." },
          ],
        }}
      />
    );
  if (view === "classic")
    return <ClassicInvitation invitation={invitation} guest={guest} preview />;
  const guests = sampleGuests.map<Guest>((g, index) => ({
    ...g,
    name: ["Alex & family", "Jamie", "Taylor & family", "Morgan"][index],
    phone: "+447700900123",
    event_ids: index === 3 ? ["dinner"] : [],
    event_responses: (index === 0
      ? { catholic: "attending", christian: "declined", dinner: "attending" }
      : {}) as EventResponses,
  }));
  return (
    <main className="workspace min-h-screen p-5 sm:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="studio-heading">Per-event RSVP review</h1>
        <p className="notice">
          Fictional local sample. No uploads, RSVP replies or dashboard changes
          are saved.
        </p>
        <nav className="flex gap-4 flex-wrap" aria-label="Review views">
          {[
            "invitation",
            "editor",
            "wishes",
            "guests",
            "restricted",
            "returning",
            "closed",
            "not-ready",
            "empty",
            "classic",
          ].map((v) => (
            <Link
              className="underline"
              key={v}
              href={`/dev/event-rsvp?view=${v}`}
            >
              {v}
            </Link>
          ))}
        </nav>
        {view === "wishes" ? (
          <>
            <InvitationEditor
              invitation={invitation}
              userId={invitation.user_id}
              initialTab={7}
              eventSetupReady
              previewOnly
            />
            <WishesManager
              ready
              previewOnly
              items={[
                {
                  id: "00000000-0000-4000-8000-000000000001",
                  name: "Alex",
                  message: "Wishing you a lifetime of happiness!",
                  hidden: false,
                },
              ]}
            />
          </>
        ) : view === "editor" ? (
          <InvitationEditor
            invitation={invitation}
            userId={invitation.user_id}
            initialTab={1}
            eventSetupReady
            previewOnly
          />
        ) : view === "guests" ? (
          <GuestsTable
            guests={guests}
            slug={invitation.slug}
            events={events}
            published
            eventRsvp
            previewOnly
          />
        ) : (
          <div className="coastal-page">
            <div className="coastal-invitation">
              <section className="coastal-rsvp">
                <h2>RSVP</h2>
                <p>
                  We’d love to know if you can
                  <br />
                  join us on our special day
                </p>
                <ClassicRsvp
                  key={view}
                  slug={invitation.slug}
                  published
                  events={view === "empty" ? [] : events}
                  eventRsvp
                  variant={view === "classic" ? "classic" : "coastal"}
                  closed={view === "closed"}
                  guest={{
                    ...guest,
                    event_ids: view === "restricted" ? ["dinner"] : [],
                    rsvp_status: view === "returning" ? "attending" : "pending",
                    rsvp_attending_count: view === "returning" ? 2 : null,
                    event_responses:
                      view === "returning"
                        ? {
                            catholic: "declined",
                            christian: "attending",
                            dinner: "attending",
                          }
                        : {},
                    event_rsvp_available: view !== "not-ready",
                  }}
                  preview={!["closed", "not-ready"].includes(view)}
                />
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

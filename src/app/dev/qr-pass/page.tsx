import { notFound } from "next/navigation";
import { CoastalInvitation } from "@/components/templates/coastal";
import { ClassicInvitation } from "@/components/templates/classic";
import { coastalFixture } from "@/lib/testing/coastal-fixture";
import type { GuestContext } from "@/lib/supabase/types";

export default async function QrPassReview({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { template } = await searchParams;
  const guest: GuestContext = {
    name: "Fictional reception guest & family",
    invited_count: 3,
    rsvp_status: "attending",
    rsvp_attending_count: 3,
    rsvp_message: null,
    dietary: null,
    table_name: "Orchid 12",
    checkin_token: "a".repeat(64),
    event_ids: [],
    version: 0,
  };
  return template === "classic" ? (
    <ClassicInvitation invitation={coastalFixture} guest={guest} preview />
  ) : (
    <CoastalInvitation invitation={coastalFixture} guest={guest} preview />
  );
}

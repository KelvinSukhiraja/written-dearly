"use client";
import { WhatsAppShare } from "@/components/dashboard/whatsapp-share";
import { sampleGuests, sampleInvitation } from "@/lib/testing/fixture";

/** Development-only: the Invite window for a guest with a private link. */
export function InvitePreview() {
  return (
    <WhatsAppShare
      guest={sampleGuests[0]}
      slug={sampleInvitation.slug}
      coupleName="Amelia & James"
      published
      onClose={() => {}}
      onUpdated={() => {}}
    />
  );
}

import { BrandMessage } from "@/components/brand-message";

export default function MissingInvitation() {
  return (
    <BrandMessage title="We can’t find this invitation">
      The link may be incomplete or no longer in use. Check the message you
      received, or ask the couple to send your personal link again.
    </BrandMessage>
  );
}

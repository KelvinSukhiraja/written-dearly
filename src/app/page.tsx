import type { Metadata } from "next";
import { landingHero } from "@/lib/landing-hero";
import { CalmLanding } from "@/components/landing/calm-landing";
import { StudioLanding } from "@/components/landing/studio-landing";

export const metadata: Metadata = {
  title: "Written Dearly",
  description: "Thoughtfully composed digital wedding invitations. A beautiful online home for your story, your celebration, and the people you love.",
};

export default function Home() {
  return landingHero === "embossed" ? <CalmLanding /> : <StudioLanding />;
}

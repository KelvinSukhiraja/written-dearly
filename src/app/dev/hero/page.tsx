import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalmLanding } from "@/components/landing/calm-landing";
import { StudioLanding } from "@/components/landing/studio-landing";
import type { LandingHero } from "@/lib/landing-hero";

export const metadata: Metadata = { title: "Hero preview" };

const styles: [LandingHero, string][] = [
  ["embossed", "Embossed"],
  ["blooms", "Lilies"],
];

/** Development-only comparison of the two landing pages. */
export default async function HeroPreview({
  searchParams,
}: {
  searchParams: Promise<{ style?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { style } = await searchParams;
  const hero: LandingHero = style === "blooms" ? "blooms" : "embossed";
  return (
    <>
      {hero === "embossed" ? <CalmLanding /> : <StudioLanding />}
      <nav
        aria-label="Hero style"
        style={{ position: "fixed", right: 16, top: 96, zIndex: 50, display: "flex", gap: 4, padding: 4, borderRadius: 24, background: "#fffdf8", boxShadow: "0 6px 24px #0006", font: "600 14px system-ui" }}
      >
        {styles.map(([id, label]) => (
          <Link
            key={id}
            href={`/dev/hero?style=${id}`}
            aria-current={id === hero ? "page" : undefined}
            style={{ padding: "10px 16px", borderRadius: 20, color: id === hero ? "#fffdf8" : "#4b1b1a", background: id === hero ? "#4b1b1a" : "transparent" }}
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

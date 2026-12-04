import { notFound } from "next/navigation";
import { CoastalInvitation } from "@/components/templates/coastal";
import { InvitationEditor } from "@/components/dashboard/invitation-editor";
import { coastalFixture } from "@/lib/testing/coastal-fixture";
import { coastalPalettes } from "@/lib/invitations/coastal-options";
import "@/components/dashboard/workspace.css";

export default async function CoastalOptionsReview({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    palette?: string;
    wishes?: string;
    footer?: string;
  }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { view, palette, wishes = "100", footer = "text" } = await searchParams;
  const invitation = {
    ...coastalFixture,
    theme: {
      ...coastalFixture.theme,
      dress_code: {
        enabled: true,
        title: "Garden formal",
        colors: coastalPalettes[palette === "garden" ? 1 : 0].colors,
      },
      footer: {
        enabled: footer !== "none",
        vendor_name: "LOGO VENDOR",
        logo_url:
          footer === "logo"
            ? "/invitation-art/coastal/19-166-imgEllipse3.svg"
            : footer === "broken"
              ? "/missing-fictional-vendor.png"
              : "",
        whatsapp_url: footer === "ig" ? "" : "https://wa.me/628123456789",
        instagram_url:
          footer === "wa" ? "" : "https://www.instagram.com/example/",
      },
    },
  };
  if (view === "editor")
    return (
      <main className="workspace min-h-screen p-5 sm:p-10">
        <div className="mx-auto max-w-4xl">
          <p className="notice">
            Fictional settings review. No uploads or changes are saved.
          </p>
          <InvitationEditor
            invitation={invitation}
            userId={invitation.user_id}
            initialTab={7}
            previewOnly
          />
        </div>
      </main>
    );
  const count = wishes === "0" ? 0 : wishes === "2" ? 2 : 100;
  return (
    <CoastalInvitation
      invitation={invitation}
      preview
      publicWishes={{
        ready: true,
        items: Array.from({ length: count }, (_, i) => ({
          name: `Sample guest ${i + 1}`,
          message:
            i === count - 1
              ? "Final wish — thank you for celebrating with us!"
              : `Fictional wish ${i + 1}: ` +
                "Wishing you happiness and wonderful memories together. ".repeat(
                  count > 2 && i % 10 === 0 ? 12 : 1,
                ),
        })),
      }}
    />
  );
}

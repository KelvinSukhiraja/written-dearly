import { notFound } from "next/navigation";
import { CoastalInvitation } from "@/components/templates/coastal";
import { InvitationEditor } from "@/components/dashboard/invitation-editor";
import { coastalFixture } from "@/lib/testing/coastal-fixture";
import { coastalColorSet, coastalPalettes } from "@/lib/invitations/coastal-options";
import "@/components/dashboard/workspace.css";

export default async function CoastalOptionsReview({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    palette?: string;
    wishes?: string;
    footer?: string;
    story?: string;
    colors?: string;
    opening?: string;
  }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const {
    view,
    palette,
    wishes = "100",
    footer = "text",
    story = "full",
    colors,
    opening,
  } = await searchParams;
  const invitation = {
    ...coastalFixture,
    // Fictional story content: full (text, photo, moments), text, moments or none.
    story:
      story === "full" || story === "text"
        ? "We met on a rainy Saturday at a friend’s birthday, both hiding from the crowd in the kitchen.\n\nSeven years, two cities and one very patient dog later, we are making it official."
        : "",
    theme: {
      ...coastalFixture.theme,
      coastal_colors: coastalColorSet(colors),
      // ?opening=1: a fictional opening card photo, framed off-centre.
      ...(opening
        ? {
            opening_photo_url: "/invitation-art/coastal/23-481-imgDsc085351.png",
            opening_x: 30,
            opening_y: 60,
            opening_zoom: 1.6,
          }
        : {}),
      // Fictional bank details so the gift card can be reviewed.
      gift: {
        enabled: true,
        bank: "BCA",
        account_holder: "Sample Couple",
        account_number: "0000000000",
      },
      story_photo_url:
        story === "full" ? "/invitation-art/coastal/23-481-imgDsc085351.png" : null,
      milestones:
        story === "full" || story === "moments"
          ? [
              { date: "March 2019", title: "A chance meeting", description: "A kitchen, a birthday cake and a conversation that never quite ended." },
              { date: "June 2022", title: "Our first home", description: "A small flat by the sea, and far too many plants." },
              { date: "December 2025", title: "The question", description: "At sunset on the same beach where we first said ‘I love you’." },
            ]
          : [],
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
  if (view === "editor" || view === "editor-cover")
    return (
      <main className="workspace min-h-screen p-5 sm:p-10">
        <div className="mx-auto max-w-4xl">
          <p className="notice">
            Fictional settings review. No uploads or changes are saved.
          </p>
          <InvitationEditor
            invitation={invitation}
            design="coastal"
            userId={invitation.user_id}
            initialTab={view === "editor-cover" ? 0 : 7}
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

import { notFound } from "next/navigation";
import "@/lib/testing/coastal-review-scrollbars.css";
import { CoastalInvitation } from "@/components/templates/coastal";
import {
  coastalFixture,
  coastalReference,
} from "@/lib/testing/coastal-fixture";
export default async function CoastalReview({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { mode } = await searchParams;
  const invitation =
    mode === "empty"
      ? {
          ...coastalFixture,
          groom_name: null,
          bride_name: null,
          wedding_date: null,
          cover_photo_url: null,
          theme: { music_source: "none" },
        }
      : mode === "preview"
        ? {
            ...coastalFixture,
            theme: {
              ...coastalFixture.theme,
              gallery: coastalFixture.theme.gallery.slice(0, 3),
            },
          }
        : mode === "content"
          ? {
              ...coastalFixture,
              theme: {
                ...coastalFixture.theme,
                gift: {
                  enabled: true,
                  bank: "DEMO BANK",
                  account_holder: "SAMPLE ACCOUNT",
                  account_number: "0000 0000 00",
                },
                dress_code: {
                  enabled: true,
                  title: "Strictly no batik",
                  note: "Please incorporate our wedding colors into your attire.",
                },
              },
            }
          : coastalFixture;
  return (
    <CoastalInvitation
      invitation={invitation}
      publicWishes={
        mode === "content"
          ? { ready: true, items: coastalReference.wishes }
          : undefined
      }
      reference={
        mode === "preview" || mode === "empty" || mode === "content"
          ? undefined
          : coastalReference
      }
      preview
    />
  );
}

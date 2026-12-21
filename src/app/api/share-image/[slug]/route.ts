import sharp from "sharp";
import { createClient } from "@/lib/supabase/server";
import { parseInvitationTheme } from "@/lib/invitations/theme";

export const runtime = "nodejs";

/** Only the app's own photo storage is ever fetched. */
function storagePhoto(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const base = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    return url.protocol === "https:" &&
      url.host === base.host &&
      url.pathname.startsWith("/storage/v1/object/public/invitation-media/")
      ? url
      : null;
  } catch {
    return null;
  }
}

/**
 * The picture shown with a shared invitation link: the couple's chosen one,
 * otherwise their cover photo, as a 1200 × 630 JPEG. WhatsApp and most apps
 * skip large or WebP pictures, which uploaded photos usually are.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("invitations")
    .select("cover_photo_url, theme, published")
    .eq("slug", slug)
    .maybeSingle();
  const source = data?.published
    ? storagePhoto(parseInvitationTheme(data.theme).share_image_url) ??
      storagePhoto(data.cover_photo_url)
    : null;
  if (!source) return new Response("Not found", { status: 404 });
  try {
    const photo = await fetch(source, { redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!photo.ok) throw new Error("photo");
    const jpeg = await sharp(Buffer.from(await photo.arrayBuffer()), { limitInputPixels: 60_000_000 })
      .rotate()
      .resize(1200, 630, { fit: "cover", position: "attention" })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 78, mozjpeg: true })
      .toBuffer();
    return new Response(new Uint8Array(jpeg), {
      headers: {
        "Content-Type": "image/jpeg",
        // The address carries a version, so it can be kept for a long time.
        "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not available", { status: 502 });
  }
}

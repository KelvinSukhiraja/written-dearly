import { createClient } from "@/lib/supabase/client";

export async function uploadMedia(
  file: File,
  userId: string,
  invitationId: string,
  audio = false,
  imagePurpose: "photo" | "logo" | "share" = "photo",
): Promise<string> {
  const allowed = audio
    ? ["audio/mpeg", "audio/mp4", "audio/ogg"]
    : ["image/jpeg", "image/png", "image/webp"];
  // Photos are shrunk below before upload (2200px WebP, well under the
  // storage bucket's 6 MB), so large originals are fine. Audio is uploaded as is.
  const limit = (audio ? 6 : 25) * 1024 * 1024;
  if (!allowed.includes(file.type) || file.size > limit) {
    throw new Error(
      audio
        ? "Choose an MP3, M4A or OGG file under 6 MB."
        : "Choose a JPG, PNG or WebP image under 25 MB.",
    );
  }
  let blob: Blob = file;
  let type = file.type;
  if (!audio) {
    const bitmap = await createImageBitmap(file);
    const minimum = imagePurpose === "logo" ? 16 : 300;
    if (bitmap.width < minimum || bitmap.height < minimum) {
      bitmap.close();
      throw new Error(
        `Choose an image at least ${minimum} × ${minimum} pixels.`,
      );
    }
    const canvas = document.createElement("canvas");
    const share = imagePurpose === "share";
    if (share) {
      // Link previews: a 1200 × 630 JPEG, cropped from the middle. Small and
      // in the format every messaging app shows.
      // The largest 1200:630 area of the photo, never enlarged.
      const crop = Math.min(bitmap.width / 1200, bitmap.height / 630);
      canvas.width = Math.round(1200 * Math.min(1, crop));
      canvas.height = Math.round(630 * Math.min(1, crop));
      const sw = 1200 * crop,
        sh = 630 * crop;
      const context = canvas.getContext("2d")!;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(
        bitmap,
        (bitmap.width - sw) / 2,
        (bitmap.height - sh) / 2,
        sw,
        sh,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    } else {
      const ratio = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.round(bitmap.width * ratio);
      canvas.height = Math.round(bitmap.height * ratio);
      canvas
        .getContext("2d")!
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    }
    bitmap.close();
    type = share ? "image/jpeg" : "image/webp";
    blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b ? resolve(b) : reject(new Error("Could not prepare this image.")),
        type,
        share ? 0.84 : 0.86,
      ),
    );
  }
  const ext =
    type === "image/jpeg"
      ? "jpg"
      : type === "image/webp"
      ? "webp"
      : type === "audio/mpeg"
        ? "mp3"
        : type === "audio/mp4"
          ? "m4a"
          : "ogg";
  const path = `${userId}/${invitationId}/${crypto.randomUUID()}.${ext}`;
  const client = createClient();
  const { error } = await client.storage
    .from("invitation-media")
    .upload(path, blob, {
      contentType: type,
      cacheControl: "31536000",
      upsert: false,
    });
  if (error)
    throw new Error(
      error.message.includes("Bucket")
        ? "Media storage is not configured yet. Please contact your administrator."
        : `Upload failed: ${error.message}`,
    );
  return client.storage.from("invitation-media").getPublicUrl(path).data
    .publicUrl;
}

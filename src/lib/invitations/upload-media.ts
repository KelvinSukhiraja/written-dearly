import { createClient } from "@/lib/supabase/client";

export async function uploadMedia(
  file: File,
  userId: string,
  invitationId: string,
  audio = false,
  imagePurpose: "photo" | "logo" = "photo",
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
    const ratio = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b ? resolve(b) : reject(new Error("Could not prepare this image.")),
        "image/webp",
        0.86,
      ),
    );
    type = "image/webp";
  }
  const ext =
    type === "image/webp"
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
